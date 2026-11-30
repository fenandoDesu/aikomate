import {
  AUTONOMOUS_REST, SLEEP_HARD_CAP_MS, autonomousRestEligibleDelayMs,
  autonomousRestDurationMs, autonomousSleepEnterFiles, autonomousSleepExitFiles,
  capAutonomousRestDelayRemaining, chooseAutonomousSitVariant, shouldStayAsleep,
  shouldForceSleepFromEnergy, shouldPreferSleepOverSit,
} from '../../avatar-anim/animation-catalog.js';
import { createAutonomousRestState } from '../runtime/activity-state.js';

export function isAutonomousRestActive(instance) {
  const rest = instance?.runtime?.autonomousRest;
  return Boolean(rest && rest.phase && rest.phase !== 'idle');
}

export function isAutonomousSleeping(instance) {
  const rest = instance?.runtime?.autonomousRest;
  return Boolean(rest && rest.kind === 'sleep' && rest.phase && rest.phase !== 'idle');
}

/**
 * Owns per-avatar sit/sleep deadlines, transitions and wake promises.
 * Scene adapters act on the supplied instance; no renderer globals are rebound here.
 * A continuation retains the exact model, runtime and rest state that started it.
 */
export function createAutonomousRest({ roster, energy, activity, placement, animation, clips,
  now = () => performance.now(), random = () => Math.random() }) {
  let disposed = false;
  const pending = new Map();

  function trackWait(instance, state, settle) {
    const waits = pending.get(instance) || new Set();
    const wait = { state, settle };
    waits.add(wait);
    pending.set(instance, waits);
    return () => {
      waits.delete(wait);
      if (!waits.size) pending.delete(instance);
    };
  }

  function ownerFor(instance, state, generation = state.generation) {
    const model = instance.vrm, runtime = instance.runtime;
    return () => !disposed && roster.get(instance.id) === instance
      && instance.vrm === model && instance.runtime === runtime
      && runtime.autonomousRest === state && state.generation === generation;
  }

  function schedule(runtime, at = now(), options = {}) {
    const level = Number.isFinite(Number(options.energy))
      ? Math.max(0, Math.min(100, Number(options.energy))) : 80;
    const state = runtime.autonomousRest || createAutonomousRestState(at, level, random);
    const previousSleepAt = Number(state.sleepEligibleAt) || 0;
    Object.assign(state, {
      phase: 'idle', kind: null, idleSince: at,
      sitEligibleAt: at + autonomousRestEligibleDelayMs('sit', level, random),
      // A sit cycle must not erase a pending or already-due sleep deadline.
      sleepEligibleAt: options.preserveSleep && previousSleepAt
        ? previousSleepAt : at + autonomousRestEligibleDelayMs('sleep', level, random),
      restUntil: 0, restStartedAt: 0, restLimitAt: 0,
      surfaceMatch: null, fromSeated: false, sleepFacingApplied: false,
      wakePromise: null, wakeResolve: null, pendingExitPromise: null, pendingExit: null,
      variant: null, cornerTarget: null, cornerFacingYaw: null, resumeStandConstraint: false,
    });
    runtime.autonomousRest = state;
  }

  function beginHold(instance, state, config) {
    state.phase = 'resting';
    const duration = autonomousRestDurationMs(state.kind, energy.get(instance.id), random);
    state.restStartedAt = now();
    state.restUntil = state.restStartedAt + duration;
    state.restLimitAt = state.kind === 'sleep' ? state.restStartedAt + SLEEP_HARD_CAP_MS : state.restUntil;
    const file = state.kind === 'sleep' ? AUTONOMOUS_REST.sleep.file
      : state.variant === 'corner' ? AUTONOMOUS_REST.corner.file : config.file;
    placement.markHipDirty(instance);
    if (state.kind === 'sleep') placement.setSleepFacing(instance, true);
    animation.loop(instance, file, { cornerSide: state.variant === 'corner' ? state.cornerTarget?.side : null });
  }

  function lower(instance, generation) {
    const runtime = instance?.runtime, state = runtime?.autonomousRest;
    const config = state ? AUTONOMOUS_REST[state.kind] : null;
    if (disposed || !state || !config || state.generation !== generation) return;
    const current = ownerFor(instance, state, generation);
    if (!current()) return;
    state.phase = 'lowering';
    state.resumeStandConstraint = Boolean(runtime.isStandingOnSurface);
    runtime.standConstraintSuspended = Boolean(state.resumeStandConstraint || state.surfaceMatch);
    if (!state.fromSeated) placement.rememberFootprint(instance);
    runtime.standUpFootAnchor = state.fromSeated ? null : placement.resolveFootAnchor(instance);
    placement.markHipDirty(instance);
    const cornerSide = state.variant === 'corner' ? state.cornerTarget?.side : null;
    const files = state.kind === 'sleep'
      ? autonomousSleepEnterFiles({ alreadySeated: Boolean(state.fromSeated), onSurface: Boolean(state.surfaceMatch) })
      : [AUTONOMOUS_REST.transition];
    animation.stop(instance, { lock: true });
    clips.start(instance, generation, files, {
      loopLast: false, cornerSide,
      onComplete() {
        if (!current() || state.phase !== 'lowering') return;
        runtime.standUpFootAnchor = null;
        state.phase = 'resting';
        const pendingExit = state.pendingExit;
        state.pendingExit = null;
        if (pendingExit) { exit(instance).then(() => pendingExit(), error => pendingExit(error)); return; }
        beginHold(instance, state, config);
      },
    });
  }

  function finish(instance, generation) {
    const state = instance?.runtime?.autonomousRest;
    if (!state || !ownerFor(instance, state, generation)()) return;
    const kind = state.kind;
    animation.clearSeat(instance);
    placement.setSleepFacing(instance, false);
    placement.restoreStand(instance, state);
    activity.release(instance.id);
    animation.finish(instance);
    placement.finishFootAnchor(instance);
    schedule(instance.runtime, now(), { energy: energy.get(instance.id), preserveSleep: kind === 'sit' });
  }

  function exit(instance) {
    const state = instance?.runtime?.autonomousRest;
    if (disposed || !state || state.phase === 'idle' || roster.get(instance.id) !== instance) return Promise.resolve();
    // Even an urgent wake waits for the complete lower/rise cycle.
    if (state.phase === 'lowering') {
      if (!state.pendingExitPromise) {
        state.pendingExitPromise = new Promise((resolve, reject) => {
          let retire;
          const settle = error => { retire(); if (error) reject(error); else resolve(); };
          retire = trackWait(instance, state, settle);
          state.pendingExit = settle;
        });
      }
      return state.pendingExitPromise;
    }
    if (state.wakePromise) return state.wakePromise;
    const immediate = state.phase === 'approaching_corner' || state.phase === 'turning_from_corner';
    const generation = ++state.generation;
    const current = ownerFor(instance, state, generation);
    state.phase = 'rising';
    let resolveWake, rejectWake;
    const wakePromise = new Promise((resolve, reject) => { resolveWake = resolve; rejectWake = reject; });
    // Publish before scene callbacks: cancelling playback can synchronously
    // request another wake, which must reuse this same operation.
    state.wakePromise = wakePromise;
    let settled = false, retire;
    const settle = error => {
      if (settled) return;
      settled = true;
      state.wakeResolve = null;
      retire();
      if (state.wakePromise === wakePromise) state.wakePromise = null;
      if (error) rejectWake(error);
      else resolveWake();
    };
    retire = trackWait(instance, state, settle);
    state.wakeResolve = () => settle();
    const complete = () => {
      if (settled) return;
      try { if (current()) finish(instance, generation); }
      catch (error) { settle(error); return; }
      settle();
    };
    try {
      instance.runtime.standUpFootAnchor = placement.resolveFootAnchor(instance);
      instance.runtime.standConstraintSuspended = true;
      animation.stop(instance);
      if (!current() || settled) settle();
      else if (immediate) complete();
      else {
        const files = autonomousSleepExitFiles({ onSurface: Boolean(state.surfaceMatch) });
        if (state.kind === 'sleep') placement.setSleepFacing(instance, false);
        placement.markHipDirty(instance);
        clips.start(instance, generation, files, {
          loopLast: false, reverse: true,
          cornerSide: state.variant === 'corner' ? state.cornerTarget?.side : null,
          onComplete: complete,
        });
      }
    } catch (error) { settle(error); }

    return wakePromise;
  }

  function convertSitToSleep(instance) {
    const runtime = instance?.runtime, state = runtime?.autonomousRest;
    if (disposed || !runtime || !state || roster.get(instance.id) !== instance || state.kind !== 'sit' || state.phase !== 'resting') return false;
    if (!activity.claim(instance.id)) return false;
    state.generation++;
    Object.assign(state, { kind: 'sleep', fromSeated: true, variant: 'floor', cornerTarget: null,
      surfaceMatch: state.surfaceMatch || placement.captureSurface(instance), wakePromise: null });
    runtime.standConstraintSuspended = Boolean(runtime.isStandingOnSurface || state.surfaceMatch);
    // Switching from a seated hold needs no second lowering sequence.
    animation.lock(instance);
    beginHold(instance, state, AUTONOMOUS_REST.sleep);
    return true;
  }

  function start(instance, kind) {
    const runtime = instance?.runtime, config = AUTONOMOUS_REST[kind];
    if (disposed || !runtime || !config || roster.get(instance.id) !== instance) return false;
    if (kind === 'sleep' && runtime.autonomousRest?.kind === 'sit' && runtime.autonomousRest.phase === 'resting') {
      return convertSitToSleep(instance);
    }
    if (!activity.claim(instance.id)) return false;
    const state = runtime.autonomousRest || createAutonomousRestState(now(), 80, random);
    const generation = ++state.generation;
    state.phase = 'lowering'; state.kind = kind;
    state.fromSeated = kind === 'sleep' && placement.isSeated(instance);
    state.surfaceMatch = placement.captureSurface(instance);
    state.variant = kind === 'sit' ? chooseAutonomousSitVariant(random) : 'floor';
    state.cornerTarget = state.variant === 'corner' ? placement.chooseCorner(instance) : null;
    if (state.variant === 'corner' && !state.cornerTarget) state.variant = 'floor';
    state.wakePromise = null;
    runtime.autonomousRest = state;
    animation.prepareStart(instance, state.variant !== 'corner');
    if (state.variant === 'corner') state.phase = 'approaching_corner';
    else lower(instance, generation);
    return true;
  }

  function tick(instance, delta = 1 / 60, time = 0) {
    const state = instance?.runtime?.autonomousRest;
    if (disposed || !state || roster.get(instance.id) !== instance || state.phase === 'idle' || state.dragPaused || state.phase === 'drag-paused') return;
    if (state.phase === 'approaching_corner') {
      if (!state.cornerTarget) { state.variant = 'floor'; lower(instance, state.generation); return; }
      if (animation.walk(instance, delta, time, state.cornerTarget) !== 'done') return;
      state.cornerFacingYaw = animation.prepareCornerTurn(instance);
      state.phase = 'turning_from_corner';
      animation.turn(instance, state.cornerFacingYaw);
      return;
    }
    if (state.phase === 'turning_from_corner') {
      if (!animation.isTurning(instance)) lower(instance, state.generation);
      return;
    }
    if (state.phase === 'resting' && state.kind === 'sit') {
      activity.maybeRead(instance);
      const level = energy.get(instance.id), at = now();
      state.sleepEligibleAt = at + capAutonomousRestDelayRemaining('sleep', state.sleepEligibleAt - at, level);
      if (at >= state.sleepEligibleAt || shouldForceSleepFromEnergy(level)) { convertSitToSleep(instance); return; }
    }
    if (state.phase === 'resting' && state.kind === 'sleep') {
      energy.recover(instance, delta);
      const level = energy.get(instance.id);
      if (!shouldStayAsleep({ energy: level, now: now(), restUntil: state.restUntil,
        restStartedAt: state.restStartedAt, restLimitAt: state.restLimitAt })) {
        energy.persist(instance, level);
        void exit(instance);
      }
      return;
    }
    if (state.phase === 'resting' && now() >= state.restUntil) void exit(instance);
  }

  function maybeStart(instance = roster.active()) {
    const runtime = instance?.runtime;
    if (disposed || !instance || !runtime || roster.get(instance.id) !== instance) return false;
    const level = energy.get(instance.id);
    runtime.autonomousRest ||= createAutonomousRestState(now(), level, random);
    const state = runtime.autonomousRest;
    if (state.phase !== 'idle') return true;
    const flags = activity.snapshot(instance);
    if (flags.emotion !== 'neutral' || flags.dragging || flags.chasing || flags.consuming || flags.volleying
      || runtime.petReaction?.phase !== 'idle' || flags.speaking || flags.blockingLayer || flags.explicitLock) return false;
    const at = now();
    state.sleepEligibleAt = at + capAutonomousRestDelayRemaining('sleep', state.sleepEligibleAt - at, level);
    const sleepDue = at >= state.sleepEligibleAt, sitDue = at >= state.sitEligibleAt;
    const exhausted = shouldForceSleepFromEnergy(level), musicBusy = flags.musicPlaying || flags.musicDance;
    if (musicBusy && !exhausted && !sleepDue) return false;
    if (sleepDue || (exhausted && (sitDue || flags.osSitting))) {
      if (flags.musicDance) activity.stopMusic(instance);
      return start(instance, 'sleep');
    }
    if (flags.osSitting) return false;
    if (sitDue) {
      if (shouldPreferSleepOverSit(level, random)) {
        if (flags.musicDance) activity.stopMusic(instance);
        return start(instance, 'sleep');
      }
      if (musicBusy) return false;
      return start(instance, 'sit');
    }
    return false;
  }

  function wake(avatarId) {
    const instance = roster.get(String(avatarId || '').trim());
    return instance ? exit(instance) : Promise.resolve();
  }

  function wakeAll(options = {}) {
    const includeSleep = options.includeSleep !== false;
    const jobs = [];
    for (const instance of roster.list()) {
      const state = instance?.runtime?.autonomousRest;
      if (!state || state.phase === 'idle' || (!includeSleep && state.kind === 'sleep')) continue;
      jobs.push(exit(instance));
    }
    return Promise.allSettled(jobs);
  }

  function resetIdleTimers() {
    for (const instance of roster.list()) {
      if (instance?.runtime?.autonomousRest?.phase !== 'idle') continue;
      const level = energy.get(instance.id);
      schedule(instance.runtime, now(), { energy: level, preserveSleep: shouldForceSleepFromEnergy(level) });
    }
  }

  function retirePromises(instance) {
    // The runtime/state may already have been replaced. Settle the captured
    // waits as well as current fields so no caller is stranded on the old owner.
    const states = new Set([instance?.runtime?.autonomousRest]);
    for (const wait of [...(pending.get(instance) || [])]) {
      states.add(wait.state);
      wait.settle();
    }
    for (const state of states) {
      if (!state) continue;
      state.wakeResolve?.();
      state.pendingExit?.();
      state.wakeResolve = null; state.wakePromise = null;
      state.pendingExit = null; state.pendingExitPromise = null;
    }
  }

  function pauseForDrag(instance) {
    const state = instance?.runtime?.autonomousRest;
    if (!state) return;
    state.generation++;
    state.phase = 'drag-paused';
    state.dragPaused = true;
    retirePromises(instance);
    clips.cancel(instance);
  }

  function cancel(instance) {
    const state = instance?.runtime?.autonomousRest;
    if (state) state.generation++;
    retirePromises(instance);
    clips.cancel(instance);
  }

  return { schedule, lower, finish, exit, convertSitToSleep, start, tick, maybeStart,
    wake, wakeAll, resetIdleTimers, pauseForDrag, cancel,
    dispose() { disposed = true; for (const instance of [...pending.keys()]) cancel(instance); },
  };
}
