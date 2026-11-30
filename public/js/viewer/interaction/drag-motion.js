/** Drag springs and alignment state belong to one avatar, including while unbound. */
export function createDragMotionState() {
  return {
    pointer: {
      anchor: { x: 0, y: 0 }, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 }, initialized: false,
    },
    canvas: {
      target: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, goal: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 }, lastPointer: null,
    },
    pose: { handsOffset: 0, armsOffset: 0, roll: 0, pitch: 0 },
  };
}

const isPoint = point => Number.isFinite(point?.x) && Number.isFinite(point?.y);
const validStep = dt => Number.isFinite(dt) && dt > 0;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Repair incomplete/nonfinite numeric state at the avatar binding boundary. */
export function normalizeDragMotionState(state) {
  if (!state || typeof state !== 'object') return createDragMotionState();
  for (const [groupName, keys] of [['pointer', ['anchor', 'position', 'velocity']],
    ['canvas', ['target', 'offset', 'goal', 'velocity']]]) {
    if (!state[groupName] || typeof state[groupName] !== 'object') state[groupName] = {};
    for (const key of keys) {
      let point = state[groupName][key];
      if (!point || typeof point !== 'object') point = state[groupName][key] = {};
      for (const axis of ['x', 'y']) {
        const value = Number(point[axis]);
        point[axis] = Number.isFinite(value) ? value : 0;
      }
    }
  }
  state.pointer.initialized = Boolean(state.pointer.initialized);
  if (!isPoint(state.canvas.lastPointer)) state.canvas.lastPointer = null;
  if (!state.pose || typeof state.pose !== 'object') state.pose = {};
  for (const key of ['handsOffset', 'armsOffset', 'roll', 'pitch']) {
    const value = Number(state.pose[key]);
    state.pose[key] = Number.isFinite(value) ? value : 0;
  }
  return state;
}

/**
 * Advances drag motion without owning pointer listeners, avatar selection or the
 * animation layers. Context is read per operation; state-only startup resets do
 * not require a scene. Secondary updates never retain the previously selected model.
 */
export function createDragMotion({ getContext, getState = () => getContext().state, getCanvasRect, projectHand, pixelDeltaToWorld,
  onCommit = () => {}, alignmentThreshold = 9, alignmentGain = 0.9,
  alignmentSpring = 1200, alignmentDamping = 38 }) {
  function trackPointer(point) {
    if (!isPoint(point)) return;
    const { pointer } = getState();
    Object.assign(pointer.anchor, point);
    if (!pointer.initialized) {
      Object.assign(pointer.position, point);
      pointer.velocity.x = pointer.velocity.y = 0;
      pointer.initialized = true;
    }
  }

  function stepPointer(dt) {
    if (!validStep(dt)) return;
    const { pointer } = getState();
    for (const axis of ['x', 'y']) {
      const force = (pointer.anchor[axis] - pointer.position[axis]) * 50 - pointer.velocity[axis] * 2;
      pointer.velocity[axis] += force * dt;
      pointer.position[axis] += pointer.velocity[axis] * dt;
    }
  }

  function updateCanvasPointer(point) {
    const { state, root } = getContext();
    const rect = getCanvasRect();
    if (!root || !isPoint(point) || !(rect?.width > 0) || !(rect?.height > 0)) return;
    const canvas = state.canvas;
    if (canvas.lastPointer) {
      const delta = pixelDeltaToWorld(point.x - canvas.lastPointer.x, point.y - canvas.lastPointer.y, rect);
      if (!isPoint(delta)) return;
      canvas.goal.x += delta.x;
      canvas.goal.y += delta.y;
    }
    canvas.lastPointer = { x: point.x, y: point.y };
  }

  function alignHand(clientX, clientY) {
    const { state, root, hand } = getContext();
    const rect = getCanvasRect();
    if (!root || !hand || ![clientX, clientY].every(Number.isFinite)
      || !(rect?.width > 0) || !(rect?.height > 0)) return false;
    const screen = projectHand(hand);
    if (!isPoint(screen)) return false;
    const dx = clientX - rect.left - screen.x;
    const dy = clientY - rect.top - screen.y;
    if (Math.hypot(dx, dy) < alignmentThreshold) return false;
    const delta = pixelDeltaToWorld(dx * alignmentGain, dy * alignmentGain, rect);
    if (!isPoint(delta)) return false;
    state.canvas.goal.x = state.canvas.target.x + clamp(delta.x, -0.5, 0.5);
    state.canvas.goal.y = state.canvas.target.y + clamp(delta.y, -0.5, 0.5);
    return true;
  }

  function resetAlignment() {
    const { canvas } = getState();
    Object.assign(canvas.goal, canvas.target);
    canvas.velocity.x = canvas.velocity.y = 0;
  }

  function hasPendingCanvas(canvas) {
    return Boolean(canvas.lastPointer) || ['offset', 'target', 'goal', 'velocity']
      .some(key => Math.abs(canvas[key].x) > 1e-5 || Math.abs(canvas[key].y) > 1e-5);
  }

  function commitCanvas() {
    const { state, root } = getContext();
    if (!root || !hasPendingCanvas(state.canvas)) return;
    // The visible root already includes offset. Clear bookkeeping without
    // advancing unfinished spring travel: release must not jump to the goal.
    for (const key of ['offset', 'target', 'goal', 'velocity']) {
      state.canvas[key].x = state.canvas[key].y = 0;
    }
    onCommit();
  }

  function stepCanvas(dt) {
    const { state, root, dragging, turnLocked } = getContext();
    if (!root || turnLocked || !validStep(dt)) return;
    const canvas = state.canvas;
    if (dragging && canvas.lastPointer) alignHand(canvas.lastPointer.x, canvas.lastPointer.y);
    for (const axis of ['x', 'y']) {
      const force = (canvas.goal[axis] - canvas.target[axis]) * alignmentSpring
        - canvas.velocity[axis] * alignmentDamping;
      canvas.velocity[axis] += force * dt;
      canvas.target[axis] += canvas.velocity[axis] * dt;
      const base = root.position[axis] - canvas.offset[axis];
      canvas.offset[axis] = canvas.target[axis];
      root.position[axis] = base + canvas.offset[axis];
    }
  }

  return { trackPointer, stepPointer, updateCanvasPointer, alignHand, resetAlignment, commitCanvas, stepCanvas };
}
