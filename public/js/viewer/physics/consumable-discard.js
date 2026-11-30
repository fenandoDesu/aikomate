/** Downward pull per simulation step (approximately 1/60 second). */
export const CONSUMABLE_THROW_GRAVITY = 0.002;

// Speeds are per simulation step, matching ball-flight integration.
const DISCARD_PRESETS = Object.freeze({
  discardScreenRight: Object.freeze({ planarSpeed: 0.071, loft: 0.1, speed: 0.53,
    gravity: CONSUMABLE_THROW_GRAVITY, depthBoost: 0.022, offScreenMarginPx: 96 }),
});

/** Scripted meal discards own one exact prop until it leaves its viewport/room. */
export function createConsumableDiscard({ getContext, attachAtRelease, releaseGrab,
  writeMotion, getCameraRight, measureExit, removeObject }) {
  const state = { active: false, offScreenMarginPx: 96, gravity: CONSUMABLE_THROW_GRAVITY };
  let owner = null;

  function current(context) {
    return owner && context.object === owner.object && context.key === owner.key;
  }

  function launch(options = {}) {
    const context = getContext();
    const { object, key, offer } = context;
    if (!object || !context.consumable || !context.cameraReady) return false;
    const preset = { ...DISCARD_PRESETS.discardScreenRight,
      ...(typeof options.preset === 'string' ? DISCARD_PRESETS[options.preset] : null), ...options };
    if (offer.attachedToHands) attachAtRelease();
    // The attachment adapter is synchronous, but must not transfer a throw to
    // a successor if it removes/replaces the active prop as a side effect.
    const attached = getContext();
    if (attached.object !== object || attached.key !== key) return false;

    offer.attachedToHands = false;
    offer.consumableHidden = false;
    object.visible = true;
    releaseGrab();
    const right = getCameraRight();
    const speed = preset.speed ?? 1;
    const planar = (preset.planarSpeed ?? 0.12) * speed;
    writeMotion({ velocity: { x: right.x * planar,
      y: right.y * planar + (preset.loft ?? 0.072) * speed,
      z: right.z * planar * 0.4 + (preset.depthBoost ?? 0.022) },
    inFlight: true, planeZ: object.position.z });
    owner = { object, key };
    state.active = true;
    state.offScreenMarginPx = preset.offScreenMarginPx ?? 96;
    state.gravity = preset.gravity ?? CONSUMABLE_THROW_GRAVITY;
    return true;
  }

  function offScreen(context) {
    const exit = measureExit(context.object);
    if (!exit) return false;
    const { center, screen, canvasRect, roomRect, worldRight } = exit;
    // Projection is canvas-local; display-room edges use client coordinates.
    if (roomRect && canvasRect.left + screen.x >= roomRect.right) return true;
    return screen.x > canvasRect.width + state.offScreenMarginPx || center.x > worldRight + 0.35;
  }

  function tick() {
    if (!state.active) { owner = null; return; }
    const context = getContext();
    if (!current(context)) {
      // External cancellation/replacement must not zero a successor's velocity
      // or remove a new singleton that happens to have the same object key.
      state.active = false;
      owner = null;
      return;
    }
    if (!offScreen(context)) return;
    state.active = false;
    owner = null;
    context.offer.attachedToHands = false;
    writeMotion({ velocity: { x: 0, y: 0, z: 0 }, inFlight: false });
    removeObject(context.key, { force: true });
  }

  return { state, launch, tick };
}
