const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** DOM wheel delta modes: pixels, lines, and pages. */
const PIXEL = 0, LINE = 1, PAGE = 2;

export function normalizeWheelDelta(event, pageHeight = 800) {
  if (!Number.isFinite(event?.deltaY)) return 0;
  let delta = event.deltaY;
  if (event.deltaMode === LINE) delta *= 16;
  else if (event.deltaMode === PAGE) delta *= pageHeight > 0 && Number.isFinite(pageHeight) ? pageHeight : 800;
  // Small pixel samples are trackpad-like; preserve the existing input response.
  if (event.deltaMode === PIXEL && Math.abs(delta) < 48) delta *= 2.5;
  return delta;
}

export function normalizeAvatarWheelDelta(event, pageHeight = 800) {
  const delta = normalizeWheelDelta(event, pageHeight);
  // A discrete ~100px mouse-wheel notch should match the trackpad gain.
  return event?.deltaMode === PIXEL && Math.abs(event.deltaY) >= 48 ? delta * 2.5 : delta;
}

export function createAvatarDepthState() {
  return { targetZ: null, size: 5 };
}

/** Restore the selected avatar's depth settings while preserving its state object. */
export function normalizeAvatarDepthState(state, { sceneZ, min, max }) {
  if (!state || typeof state !== 'object') state = createAvatarDepthState();
  const fallback = Number.isFinite(sceneZ) ? sceneZ : 0;
  state.targetZ = clamp(Number.isFinite(state.targetZ) ? state.targetZ : fallback, min, max);
  const size = Number(state.size);
  state.size = Number.isFinite(size) && size !== 0 ? size : 5;
  return state;
}

/** Distance-based presentation scale used by pointer-follow and drag poses. */
export function getDepthPresentationSize(cameraZ, sceneZ, { referenceZ = 0, referenceSize = 5, minSize = 0.25 } = {}) {
  const referenceDistance = Math.max(Math.abs(cameraZ - referenceZ), 0.001);
  const currentDistance = Math.max(Math.abs(cameraZ - sceneZ), 0.001);
  return Math.max(minSize, referenceSize * referenceDistance / currentDistance);
}

/** Depth changes read the active runtime at call time; turn pinning keeps priority. */
export function createAvatarDepthController({ getContext, min, max, response = 18, onDepthChanged = () => {},
  referenceZ = 0, referenceSize = 5, minSize = 0.25 }) {
  function sync(force = false) {
    const { state, root } = getContext();
    if (!root || !Number.isFinite(root.position.z)) return;
    if (force || !Number.isFinite(state.targetZ)) state.targetZ = clamp(root.position.z, min, max);
  }

  function addWorldDelta(delta) {
    const { state, root } = getContext();
    if (!root || !Number.isFinite(root.position.z) || !Number.isFinite(delta) || delta === 0) return;
    sync();
    state.targetZ = clamp(state.targetZ + delta, min, max);
  }

  function addLogDelta(delta) {
    const { state, root, camera } = getContext();
    if (!root || !camera || ![root.position.z, camera.position.z, delta].every(Number.isFinite) || delta === 0) return;
    sync();
    const nearDistance = Math.max(camera.position.z - max, 0.001);
    const farDistance = Math.max(camera.position.z - min, nearDistance);
    const distance = camera.position.z - state.targetZ;
    // Avoid 0 * Infinity producing NaN for an extreme, but finite, wheel delta.
    const scaled = distance === 0 ? 0 : distance * Math.exp(-delta);
    state.targetZ = camera.position.z - clamp(scaled, nearDistance, farDistance);
  }

  function refreshSize() {
    const { state, root, camera } = getContext();
    if (!root || !camera || ![root.position.z, camera.position.z].every(Number.isFinite)) return;
    state.size = getDepthPresentationSize(camera.position.z, root.position.z, { referenceZ, referenceSize, minSize });
  }

  function tick(dt) {
    const { state, root, camera, turnLocked } = getContext();
    if (!root || !camera || turnLocked || !Number.isFinite(dt) || dt < 0
      || ![root.position.z, camera.position.z].every(Number.isFinite)) return;
    sync();
    const previous = root.position.z;
    const alpha = 1 - Math.exp(-response * dt);
    root.position.z = clamp(previous + (state.targetZ - previous) * alpha, min, max);
    if (Math.abs(root.position.z - previous) > 0.0001) onDepthChanged();
    refreshSize();
  }

  return { sync, addWorldDelta, addLogDelta, refreshSize, tick };
}
