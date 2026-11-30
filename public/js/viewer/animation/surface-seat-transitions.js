/** Seat clips retain exact model/runtime ownership across asynchronous completion. */
export function createSurfaceSeatTransitions({ getContext, getPublishedInstance, withInstance,
  play, stopClip, layer, flags, motion, props, locomotion, foot,
  clearIntent, clearSeat, softBlend, faceCorner, lowerClip, cornerClip, mirror, isDragging,
  onError = error => console.warn('[surface-seat]', error) }) {
  const lowering = new Map(), standing = new Map(), corners = new Map();
  let disposed = false;
  function owner(instance) { return { instance, model: instance.vrm, runtime: instance.runtime }; }
  function current(request) {
    return !disposed && getPublishedInstance(request.instance.id) === request.instance
      && request.instance.vrm === request.model && request.instance.runtime === request.runtime;
  }
  function playOwned(instance, file, finished, options, canceled) {
    try { play(instance, file, finished, options, canceled); }
    catch (error) { canceled(); onError(error); }
  }
  function resolveLowering(request) {
    if (lowering.get(request.instance) === request) lowering.delete(request.instance);
    if (request.runtime.seatLoweringResolve === request.resolve) request.runtime.seatLoweringResolve = null;
    request.resolve();
  }
  function cancelLowering(instance) {
    const runtime = instance?.runtime;
    if (!runtime) return;
    runtime.seatLoweringGeneration = (Number(runtime.seatLoweringGeneration) || 0) + 1;
    const resolve = runtime.seatLoweringResolve;
    Object.assign(runtime, { seatLowering: false, seatLoweringPromise: null, seatLoweringResolve: null });
    const request = lowering.get(instance);
    if (request) resolveLowering(request);
    resolve?.();
  }
  function lower(instance) {
    if (lowering.has(instance)) cancelLowering(instance);
    const request = owner(instance), runtime = request.runtime;
    lowering.set(instance, request);
    foot.remember(instance); motion.stopYaw(); stopClip();
    runtime.seatLowering = true;
    request.generation = runtime.seatLoweringGeneration = (Number(runtime.seatLoweringGeneration) || 0) + 1;
    runtime.standUpFootAnchor = foot.resolve(instance);
    runtime.standConstraintSuspended = true;
    flags({ animationLocked: true, isIdlePause: false }); layer.claim(instance.id);
    runtime.seatLoweringPromise = new Promise(resolve => { request.resolve = resolve; });
    runtime.seatLoweringResolve = request.resolve;
    playOwned(instance, lowerClip, () => {
      if (lowering.get(instance) !== request) return;
      try {
        if (current(request) && runtime.seatLoweringGeneration === request.generation) {
          withInstance(instance, () => {
            Object.assign(runtime, { seatLowering: false, seatLowered: true,
              standUpFootAnchor: null, standConstraintSuspended: false });
            flags({ animationLocked: false });
          });
        }
      } finally { resolveLowering(request); }
    }, { mode: 'once', rootMotion: 'vertical-only', playImmediately: true }, () => {
      if (lowering.get(instance) !== request) return;
      try {
        if (current(request) && runtime.seatLoweringGeneration === request.generation) {
          withInstance(instance, () => {
            Object.assign(runtime, { seatLowering: false, standUpFootAnchor: null, standConstraintSuspended: false });
            flags({ animationLocked: false });
          });
        }
      } finally { resolveLowering(request); }
    });
  }
  function claim() {
    const context = getContext(), { instance, sitting, blocked, match, currentAction, activeIdle } = context;
    if (disposed || !instance?.runtime || !instance.vrm || getPublishedInstance(instance.id) !== instance || !sitting || blocked) return;
    const runtime = instance.runtime;
    if (runtime.seatLowering) return;
    if (!runtime.seatLowered) { lower(instance); return; }
    const corner = Boolean(match?.cornerSide);
    if ((corner && runtime.sitVrmaFile === cornerClip) || (!corner && !runtime.sitVrmaFile && layer.has(instance.id))) {
      layer.claim(instance.id); return;
    }
    if (currentAction) stopClip();
    Object.assign(runtime, { sitVrmaFile: null, sitCornerSide: null });
    if (activeIdle) props.clearIdle();
    props.removeBook();
    // Retire locomotion writers before the seated pose claims the body.
    if (locomotion.busy()) locomotion.clear();
    flags({ animationLocked: false, isIdlePause: false }); layer.claim(instance.id);
    if (!corner) return;
    const request = owner(instance); corners.set(instance, request);
    faceCorner();
    runtime.sitVrmaFile = cornerClip; runtime.sitCornerSide = match.cornerSide || null;
    flags({ animationLocked: true });
    const finishCorner = () => {
      if (corners.get(instance) !== request) return;
      corners.delete(instance);
      if (!current(request) || runtime.sitVrmaFile !== cornerClip) return;
      withInstance(instance, () => {
        runtime.sitVrmaFile = null; runtime.sitCornerSide = null;
        flags({ animationLocked: false });
      });
    };
    playOwned(instance, cornerClip, finishCorner,
      { mode: 'loop', rootMotion: 'suppress', lateralMirror: mirror(cornerClip, match.cornerSide) }, finishCorner);
  }
  function standUp(instance) {
    if (disposed || !instance?.runtime || !instance.vrm || getPublishedInstance(instance.id) !== instance
      || isDragging(instance)) return Promise.resolve();
    const runtime = instance.runtime;
    if (runtime.seatLowering) {
      const model = instance.vrm;
      return Promise.resolve(runtime.seatLoweringPromise).then(() => {
        if (getPublishedInstance(instance.id) !== instance || instance.runtime !== runtime || instance.vrm !== model || !runtime.seatLowered) return;
        return standUp(instance);
      });
    }
    if (runtime.consumableStandUpPromise) return runtime.consumableStandUpPromise;
    standing.get(instance)?.cancel();
    const request = owner(instance); standing.set(instance, request);
    request.generation = runtime.osSeatStandUpGeneration = (Number(runtime.osSeatStandUpGeneration) || 0) + 1;
    // Publish the promise before playback: synchronous failure/completion is valid.
    const promise = new Promise(resolve => { request.resolve = resolve; });
    runtime.consumableStandUpPromise = promise;
    function finish(canceled = false) {
      if (standing.get(instance) !== request) return;
      standing.delete(instance);
      if (runtime.consumableStandUpPromise === promise) {
        runtime.consumableStandUpPromise = null; runtime.cancelOsSeatStandUp = null;
      }
      // Removing ownership must never strand a waiter when a scene adapter fails.
      try {
        if (!canceled && current(request) && runtime.osSeatStandUpGeneration === request.generation) {
          withInstance(instance, () => {
            clearSeat({ afterStandUp: true }); flags({ animationLocked: false }); softBlend();
          });
          foot.finish(instance);
        } else if (canceled && current(request)) {
          withInstance(instance, () => {
            runtime.standUpFootAnchor = null; runtime.standConstraintSuspended = false;
            flags({ animationLocked: false });
          });
        }
      } finally { request.resolve(); }
    }
    request.cancel = () => {
      if (standing.get(instance) !== request) return;
      runtime.osSeatStandUpGeneration += 1; finish(true);
    };
    runtime.cancelOsSeatStandUp = request.cancel;
    withInstance(instance, () => {
      motion.stopYaw(); stopClip();
      runtime.standUpFootAnchor = foot.resolve(instance); runtime.standConstraintSuspended = true;
      clearIntent();
      runtime.sitVrmaFile = null; runtime.sitCornerSide = null; layer.release(instance.id);
      flags({ animationLocked: true });
      playOwned(instance, lowerClip, () => finish(),
        { mode: 'reverse-once', rootMotion: 'vertical-only', playImmediately: true }, () => finish(true));
    });
    return promise;
  }
  function cancel(instance) {
    try {
      cancelLowering(instance);
      standing.get(instance)?.cancel();
    } finally { corners.delete(instance); }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const instance of new Set([...lowering.keys(), ...standing.keys(), ...corners.keys()])) cancel(instance);
  }
  return { claim, standUp, cancelLowering, cancel, dispose };
}


/** Clear the bound avatar's seat after its lowering/stand-up lifecycle permits it.
 * Readers remain live across callbacks. The viewer owns bound flags and snap
 * geometry; the transition owner owns any requested stand-up animation.
 */
export function createSeatReset({ instance, id, runtime, rise, stopClip, unlock,
  resetIntent, clearSnap, release }) {
  return function clearSeat({ afterStandUp = false } = {}) {
    const actor = instance();
    if (!afterStandUp && (actor?.runtime?.seatLowered || actor?.runtime?.seatLowering)) {
      void rise(actor);
      return;
    }
    if (actor?.runtime) actor.runtime.seatLowered = false;
    const avatarId = id(), state = runtime();
    if (state?.sitVrmaFile) {
      stopClip();
      state.sitVrmaFile = null;
      state.sitCornerSide = null;
      unlock();
    }
    resetIntent();
    if (state) state.lastLoggedSitSupportKey = null;
    clearSnap();
    if (avatarId) release(avatarId);
  };
}
