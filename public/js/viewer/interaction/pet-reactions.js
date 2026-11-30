import { createPetReactionState } from '../runtime/activity-state.js';
import { PET_REACTION_ANIMATIONS, chooseWithoutImmediateRepeat } from '../../avatar-anim/animation-catalog.js';

export const PET_REACTION_IDLE_MS = 1000;
export const PET_REACTION_ACTIVE_GRACE_MS = 2000;

/** Owns petting waits and clip callbacks; scene/seat policy stays with the viewer. */
export function createPetReactions({
  getPublishedInstance, isBlocked, getTransition, shouldPreserveSeat,
  prepare, prepareClip, isTurning, finishTurn, play, restore,
  now = () => performance.now(), setTimer = setTimeout, clearTimer = clearTimeout,
  choose = last => chooseWithoutImmediateRepeat(PET_REACTION_ANIMATIONS, last),
  logger = console,
}) {
  const owners = new Map();
  let disposed = false;

  function current(owner) {
    return !disposed && owners.get(owner.instance) === owner
      && getPublishedInstance(owner.instance.id) === owner.instance
      && owner.instance.vrm === owner.model && owner.instance.runtime === owner.runtime
      && owner.runtime.petReaction === owner.state
      && owner.state.generation === owner.generation;
  }

  function clear(owner, field) {
    const timer = owner.timers.get(field);
    if (!timer) return;
    owner.timers.delete(field);
    clearTimer(timer.handle);
    if (owner.state[field] === timer.handle) owner.state[field] = null;
  }

  function schedule(owner, field, delay, callback) {
    clear(owner, field);
    const timer = { handle: null };
    owner.timers.set(field, timer);
    timer.handle = setTimer(() => {
      // A queued callback may survive clearTimeout, including a reused handle.
      if (owner.timers.get(field) !== timer) return;
      clear(owner, field);
      if (current(owner)) callback();
      else retire(owner, { restorePose: false });
    }, delay);
    owner.state[field] = timer.handle;
  }

  function retire(owner, { stopAnimation = true, restorePose = true } = {}) {
    if (owners.get(owner.instance) !== owner) return false;
    const owned = current(owner);
    owners.delete(owner.instance);
    for (const field of [...owner.timers.keys()]) clear(owner, field);
    const state = owner.state;
    const previous = { preserveSit: Boolean(state.preserveSit),
      sitOverlayFile: state.sitOverlayFile, sitOverlaySide: state.sitOverlaySide };
    state.generation++;
    state.phase = 'idle';
    state.firstReactionPending = false;
    state.preserveSit = false;
    state.sitOverlayFile = state.sitOverlaySide = null;
    // Removed/replaced models must not restore poses through an ID-bound port.
    if (owned && owner.started) restore(owner.instance, previous, { stopAnimation, restorePose });
    return true;
  }

  function scheduleStop(owner) {
    const state = owner.state;
    const remaining = Math.max(0, state.lastActivityAt + PET_REACTION_ACTIVE_GRACE_MS - now());
    schedule(owner, 'stopTimer', remaining + 20, () => {
      if (now() - state.lastActivityAt < PET_REACTION_ACTIVE_GRACE_MS - 20) scheduleStop(owner);
      else retire(owner);
    });
  }

  function next(owner) {
    if (!current(owner)) { retire(owner, { restorePose: false }); return; }
    const state = owner.state;
    const first = state.firstReactionPending;
    state.firstReactionPending = false;
    if (!first && now() - state.lastActivityAt > PET_REACTION_ACTIVE_GRACE_MS) {
      retire(owner, { stopAnimation: false });
      return;
    }
    const file = choose(state.lastFile);
    if (!file) { retire(owner); return; }
    state.phase = 'playing';
    state.lastFile = file;
    prepareClip(owner.instance, state);
    if (!current(owner)) return;
    // The watchdog and native completion race for one terminal callback per clip.
    const clip = { started: false };
    owner.clip = clip;
    const advance = () => {
      if (!current(owner) || owner.clip !== clip) return;
      owner.clip = null;
      clear(owner, 'safetyTimer');
      next(owner);
    };
    play(owner.instance, file, {
      started: duration => {
        if (!current(owner) || owner.clip !== clip) return;
        clip.started = true;
        const seconds = Number.isFinite(duration) ? Math.max(0.1, duration) : 0.1;
        schedule(owner, 'safetyTimer', (seconds + 1) * 1000, advance);
      },
      finished: () => {
        if (!current(owner) || owner.clip !== clip) return;
        // A loader failure also completes the request, without onStart. Retrying
        // here can spin through rejected promises and starve the grace timer.
        if (!clip.started) retire(owner, { stopAnimation: false });
        else advance();
      },
      canceled: () => {
        if (current(owner) && owner.clip === clip) retire(owner, { stopAnimation: false, restorePose: false });
      },
    }, state.preserveSit ? {
      mode: 'once', boneMask: 'upper', asOverlay: true, playImmediately: true,
      rootMotion: 'suppress', preserveReadingOverlay: true, fadeInSec: 0,
    } : { mode: 'once' });
  }

  function afterTurn(owner, deadline) {
    if (!current(owner) || owner.state.phase !== 'waiting') return;
    if (isTurning(owner.instance, owner.state)) {
      if (now() < deadline) {
        schedule(owner, 'delayTimer', 80, () => afterTurn(owner, deadline));
        return;
      }
      finishTurn(owner.instance, owner.state);
    }
    next(owner);
  }

  function begin(avatarId) {
    const instance = getPublishedInstance(avatarId);
    if (disposed || !instance?.vrm || !instance.runtime || isBlocked(instance)) return false;
    let owner = owners.get(instance);
    if (owner && !current(owner)) { retire(owner, { restorePose: false }); owner = null; }
    if (!instance.runtime.petReaction) instance.runtime.petReaction = createPetReactionState();
    const state = instance.runtime.petReaction;
    state.lastActivityAt = now();
    if (owner) { if (owner.started) scheduleStop(owner); return true; }
    owner = { instance, model: instance.vrm, runtime: instance.runtime, state,
      generation: state.generation, timers: new Map(), started: false, clip: null };
    owners.set(instance, owner);
    const transition = getTransition(instance);
    if (transition) {
      // One continuation per transition; repeated pointer samples only refresh activity.
      Promise.resolve(transition).then(() => {
        if (!current(owner)) { retire(owner, { restorePose: false }); return; }
        owners.delete(instance);
        begin(instance.id);
      }, error => {
        retire(owner, { restorePose: false });
        logger.warn('[pet-reaction] posture transition failed:', error?.message || error);
      });
      return true;
    }
    owner.generation = ++state.generation;
    state.preserveSit = Boolean(shouldPreserveSeat(instance));
    state.phase = 'waiting';
    state.firstReactionPending = true;
    owner.started = true;
    scheduleStop(owner);
    prepare(instance, state);
    if (!current(owner)) return true;
    if (state.preserveSit) next(owner);
    else schedule(owner, 'delayTimer', PET_REACTION_IDLE_MS, () => afterTurn(owner, now() + 1500));
    return true;
  }

  function noteActivity(id) {
    const instance = getPublishedInstance(id);
    if (disposed || !instance?.runtime) return;
    const owner = owners.get(instance);
    if (owner) {
      if (!current(owner)) { retire(owner, { restorePose: false }); return; }
      owner.state.lastActivityAt = now();
      if (owner.started) scheduleStop(owner);
    } else if (instance.runtime.seatLowering || instance.runtime.consumableStandUpPromise) {
      return begin(id);
    } else {
      instance.runtime.petReaction ||= createPetReactionState();
      instance.runtime.petReaction.lastActivityAt = now();
    }
  }

  return {
    begin, noteActivity,
    cancel: (instance, options) => {
      const owner = owners.get(instance);
      return owner ? retire(owner, options) : false;
    },
    dispose() {
      disposed = true;
      for (const owner of [...owners.values()]) retire(owner, { restorePose: false });
    },
  };
}
