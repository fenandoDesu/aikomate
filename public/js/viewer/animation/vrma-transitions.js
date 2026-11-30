const SOFT_BLEND_MS = 350;
const BLEND_START_SPEED = 10;
const BLEND_END_SPEED = 22;
const MEAL_BLEND_SPEED = 6.5;
const MEAL_EDGE_MS = 550;
const MEAL_EDGE_SPEED = 5.5;
const FADE_SECONDS = 0.2;

/** Bound-avatar VRMA interruption and procedural-pose transition policy.
 * The player owns clip/fade lifetimes; deadlines stay in their existing bound/consumable state.
 */
export function createVrmaTransitions({ read, write, runtime, instance, player,
  stopReading, isReading, refreshOriginals, clearIdleProps, pose, blend,
  now = () => performance.now() }) {
  function prepare(options, ownerId) {
    if (!options.preserveLocomotion) write.clearLocomotion();
    if (!options.preserveReadingOverlay && ownerId) stopReading(ownerId, { keepBook: false });
  }

  function clearBlend() { blend.soft(0); }
  function beginBlend() { blend.soft(now() + SOFT_BLEND_MS); }
  function blending() { return blend.read().softUntil > 0 && now() < blend.read().softUntil; }
  function beginMealEdge() { blend.edge(now() + MEAL_EDGE_MS); }

  function speed() {
    const time = now(), state = blend.read();
    if (state.edgeUntil > 0) {
      if (time < state.edgeUntil) return MEAL_EDGE_SPEED;
      blend.edge(0);
    }
    if (state.emotion === 'extendingArms' || state.emotion === 'consuming') return MEAL_BLEND_SPEED;
    if (state.softUntil <= 0) return BLEND_END_SPEED;
    if (time >= state.softUntil) { clearBlend(); return BLEND_END_SPEED; }
    const progress = 1 - (state.softUntil - time) / SOFT_BLEND_MS;
    const eased = progress * progress * (3 - 2 * progress);
    return BLEND_START_SPEED + (BLEND_END_SPEED - BLEND_START_SPEED) * eased;
  }

  function stop(immediate = true, skipIdlePause = false, options = {}) {
    if (!options.skipEpochBump) {
      const id = read().id;
      if (id) player.bump(id);
    }
    if (!options.preserveLocomotion) write.clearLocomotion();
    const face = runtime();
    if (face) face.vrmaFaceMode = null;
    const ownerId = read().id;
    player.stopFades(ownerId);
    if (!options.preserveReadingOverlay && ownerId) stopReading(ownerId, { keepBook: false });
    player.cancelPrimary(instance(ownerId));
    // Reading/player cancellation can retire the primary action. Observe it afterward.
    if (!read().action) {
      write.unlock();
      if (skipIdlePause) write.pause(false);
      return;
    }
    if (!isReading(read().action)) refreshOriginals(read().mixer);
    const action = read().action;
    if (immediate) { action.stop(); action.reset(); }
    else {
      action.fadeOut(FADE_SECONDS);
      player.releaseAfter(instance(ownerId), action, FADE_SECONDS, { settleMs: 0, cancelOnIncoming: false });
    }
    write.action(null);
    if (read().idle && !options.preserveActiveIdle) {
      read().queue.shift();
      write.idle(null);
      clearIdleProps();
    }
    // Omitted procedural bones need a bind baseline; absolute pose snapshots double look offsets.
    beginBlend();
    pose.baseline(1, -2);
    if (!skipIdlePause) write.pause(true, now() + 5000);
    else write.pause(false);
    write.unlock();
  }

  return { prepare, stop, clearBlend, beginBlend, blending, beginMealEdge, speed };
}
