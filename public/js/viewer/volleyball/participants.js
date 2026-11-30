/** Standing players may use rally depth without losing their saved platform depth. */
export function freeVolleyStandingDepth(instance) {
  const runtime = instance?.runtime;
  if (!runtime?.isStandingOnSurface) return;
  const depth = Number(instance.vrm?.scene?.position?.z);
  if (!Number.isFinite(runtime.standSnapLockedZ) && Number.isFinite(depth)) runtime.standSnapLockedZ = depth;
  runtime.standVolleyZFree = true;
  runtime.standZRestoreActive = false;
}

/**
 * Owns recruitment, deferred stand-up admission, drag reentry and group release.
 * Animation adapters bind the supplied avatar synchronously; this owner never
 * changes the viewer's active avatar or advances the rally's ball choreography.
 */
export function createVolleyParticipants({ instances, rally, sessionActive, inRoom, nearMark,
  standUp, activity, animation, replant, touch, logger = console }) {
  let generation = 0, releasing = false, disposed = false;
  let dragged = new WeakMap(), failedRise = new WeakMap();
  // Each deferred admission belongs to one session and one model/runtime pair.
  // Retiring it must not clear a newer promise stored on the same runtime.
  const pending = new Map();
  const playing = () => !disposed && !releasing && sessionActive() && rally.active;
  const eligible = instance => instances.get(instance?.id) === instance && instance?.vrm?.scene?.visible
    && !instance.dragging && !instance.runtime?.fall && inRoom(instance);
  const needsStand = runtime => (runtime?.autonomousRest?.phase && runtime.autonomousRest.phase !== 'idle')
    || runtime?.seatLowered || runtime?.seatLowering || runtime?.shouldSit?.isSitting;

  function attempt(label, run) {
    try { run(); } catch (error) { logger.warn(`[volley] ${label} cleanup failed:`, error); }
  }

  function restoreDepth(instance) {
    const runtime = instance?.runtime;
    if (!runtime?.isStandingOnSurface) return;
    runtime.standVolleyZFree = false;
    runtime.standZRestoreActive = true;
    replant(runtime);
  }

  function claim(instance, afterDrag = false) {
    if (!playing() || !eligible(instance) || (!afterDrag && rally.participantIds.has(instance.id))) return false;
    if (!activity.claim(instance.id)) return false;
    rally.participantIds.add(instance.id);
    try {
      if (afterDrag) {
        rally.readyIds.delete(instance.id);
        rally.settledIds.delete(instance.id);
      } else {
        freeVolleyStandingDepth(instance);
      }
      animation.prepare(instance, afterDrag);
      if (afterDrag) freeVolleyStandingDepth(instance);
      if (!afterDrag && nearMark(instance)) rally.settledIds.add(instance.id);
      return true;
    } catch (error) {
      rally.participantIds.delete(instance.id);
      attempt('activity rollback', () => activity.release(instance.id));
      attempt('depth rollback', () => restoreDepth(instance));
      throw error;
    }
  }

  function retire(token) {
    if (pending.get(token.instance) === token) pending.delete(token.instance);
    if (token.runtime.volleyEntryPromise === token.promise) token.runtime.volleyEntryPromise = null;
  }

  function owns(token) {
    return pending.get(token.instance) === token && token.generation === generation
      && instances.get(token.instance.id) === token.instance
      && token.instance.vrm === token.model && token.instance.runtime === token.runtime;
  }

  function beginRise(instance) {
    const token = { instance, runtime: instance.runtime, model: instance.vrm, generation, promise: null };
    pending.set(instance, token); // Publish before a stand callback can reenter.
    try { token.promise = Promise.resolve(standUp(instance)); }
    catch (error) { token.promise = Promise.reject(error); }
    if (owns(token)) token.runtime.volleyEntryPromise = token.promise;
    void token.promise.then(() => {
      const current = owns(token);
      retire(token);
      if (current && playing() && eligible(instance) && !needsStand(instance.runtime)) claim(instance);
    }, error => {
      const current = owns(token);
      retire(token);
      if (current) {
        failedRise.set(instance, generation);
        logger.warn('[volley] participant stand-up failed:', error);
      }
    }).catch(error => {
      if (token.generation === generation) logger.warn('[volley] participant admission failed:', error);
    });
  }

  function release() {
    generation++;
    releasing = true;
    for (const token of pending.values()) retire(token);
    for (const instance of instances.values()) if (dragged.has(instance) && instance.runtime) instance.runtime.dragVolleyResume = false;
    dragged = new WeakMap();
    failedRise = new WeakMap();
    rally.userReturn = null;
    rally.hitContactTime = null;
    rally.hitTimelineSeeded = false;
    rally.teamPass = null;
    rally.marks.clear();
    rally.formationIds = [];
    const ids = [...rally.participantIds];
    // Retire membership before external cleanup can reenter recruitment.
    rally.participantIds.clear();
    rally.settledIds.clear();
    rally.readyIds.clear();
    try {
      for (const id of ids) {
        const instance = instances.get(id);
        attempt('activity', () => activity.release(id));
        if (instance?.vrm) attempt('walking', () => animation.stopWalk(instance));
        attempt('standing depth', () => restoreDepth(instance));
      }
    } finally { releasing = false; }
  }

  return {
    start() {
      if (!playing()) return;
      for (const token of pending.values()) if (!owns(token) || !eligible(token.instance)) retire(token);
      for (const instance of instances.values()) {
        if (!eligible(instance) || rally.participantIds.has(instance.id) || pending.has(instance)) continue;
        if (needsStand(instance.runtime)) {
          if (failedRise.get(instance) !== generation) beginRise(instance);
        } else claim(instance);
      }
    },
    suspend(instance) {
      const id = instance?.id;
      if (disposed || releasing || !instance?.runtime || instances.get(id) !== instance || !sessionActive() || !rally.participantIds.has(id)) return false;
      instance.runtime.dragVolleyResume = true;
      dragged.set(instance, { generation, model: instance.vrm, runtime: instance.runtime });
      if (rally.teamPass) rally.teamPass.receiverPrepared = false;
      rally.readyIds.delete(id);
      rally.settledIds.delete(id);
      if (rally.ownerId === id) {
        animation.clearHit(instance);
        rally.ownerId = null;
        rally.phase = rally.readyIds.size ? 'waitThrow' : 'walk';
        rally.returnLaunched = false;
      }
      animation.resetHit(id);
      animation.resetWait(id);
      return true;
    },
    restore(instance) {
      const runtime = instance?.runtime;
      if (!runtime?.dragVolleyResume) return false;
      runtime.dragVolleyResume = false;
      const token = dragged.get(instance);
      dragged.delete(instance);
      if (!token || token.generation !== generation || token.model !== instance.vrm || token.runtime !== runtime
        || !playing() || !eligible(instance)) return false;
      runtime.dragResume = null;
      activity.releaseDrag(instance.id);
      activity.releaseSpeech(instance.id);
      if (!claim(instance, true)) {
        rally.participantIds.delete(instance.id);
        return false;
      }
      touch();
      return true;
    },
    release,
    dispose() { disposed = true; release(); },
  };
}
