const SITTING_POSE_IDS = [0, 1, 2, 3, 4];
// Variation 4 uses the lying-down pose; taskbars only use seated variants.
const TASKBAR_SITTING_POSE_IDS = [0, 1, 2, 3];
const SIZE_LIFT_MAX_PX = 20;
const SIZE_LIFT_START = 5;
const SIZE_LIFT_FULL = 28;
const SURFACE_LIFT_PX = { taskbar: 20, window: 20 };

/** Surface-specific authored pose choices and screen-space seat lift.
 * Sitting state and size belong to the current avatar binding. Resolve them
 * per call so secondary avatars do not inherit the focused avatar's settings.
 */
export function createSeatedPolicy({ sitting, size, random = () => Math.random() }) {
  function allowed(surfaceType) {
    return surfaceType === 'taskbar' ? TASKBAR_SITTING_POSE_IDS : SITTING_POSE_IDS;
  }

  function choose(surfaceType = null, exclude = null) {
    const choices = allowed(surfaceType);
    const pool = choices.length > 1 && choices.includes(exclude)
      ? choices.filter(id => id !== exclude) : choices;
    return pool[Math.floor(random() * pool.length)] ?? 0;
  }

  function normalize(surfaceType = null) {
    const state = sitting();
    if (allowed(surfaceType).includes(state.random)) return;
    state.random = choose(surfaceType);
  }

  function lift(surfaceType = null) {
    const value = Number(size());
    const base = Number(SURFACE_LIFT_PX[surfaceType]) || 0;
    if (!Number.isFinite(value) || value <= SIZE_LIFT_START) return base;
    const range = Math.max(1, SIZE_LIFT_FULL - SIZE_LIFT_START);
    const t = Math.max(0, Math.min(1, (value - SIZE_LIFT_START) / range));
    // Larger avatars need extra clearance, easing toward a capped pixel lift.
    return base + (1 - Math.pow(1 - t, 2)) * SIZE_LIFT_MAX_PX;
  }

  return { choose, normalize, lift };
}
