const OFFSET_EPSILON = 1e-5;

/** Commit bound-avatar root offsets without fighting stronger position owners.
 * The motion controller advances offsets; this owner applies their unapplied
 * delta to the scene. Model, motion and anchors are sampled on every call.
 */
export function createRootPlacement({ model, motion, runtime, turning, seated, moving, verticalLocked, setOrigin }) {
  function smooth(x, z, delta, speed = 8) {
    const current = model();
    if (!current || turning.locked() || moving()) return;
    const alpha = 1 - Math.exp(-speed * delta), position = current.scene.position;
    position.x += (x - position.x) * alpha;
    position.z += (z - position.z) * alpha;
  }
  function resetOrigin(current = model()) {
    const position = current?.scene?.position;
    setOrigin(position ? position.x : null, position ? position.z : null);
  }
  function applyAxis(position, axis, state) {
    const delta = state.offset - state.appliedOffset;
    if (Math.abs(delta) >= OFFSET_EPSILON) {
      position[axis] += delta;
      state.appliedOffset = state.offset;
    }
  }
  function applyOffsets() {
    const current = model();
    if (!current) return;
    if (turning.locked()) { turning.enforce(); return; }
    const state = motion();
    if (seated() || runtime()?.sitSnapMatch || runtime()?.standUpFootAnchor) {
      // Consume offsets under a seat/foot plant so they cannot kick the root
      // sideways when that position owner later releases it.
      for (const axis of ['x', 'y', 'z']) state[axis].appliedOffset = state[axis].offset;
      return;
    }
    const position = current.scene.position;
    applyAxis(position, 'x', state.x);
    // A consumable approach holds only Y; preserve its pending delta until release.
    if (!verticalLocked()) applyAxis(position, 'y', state.y);
    applyAxis(position, 'z', state.z);
  }
  return { smooth, resetOrigin, applyOffsets };
}
