import { autonomousRestDurationMs, SLEEP_HARD_CAP_MS } from '../../avatar-anim/animation-catalog.js';

/** Pause and resume an avatar's seated/resting posture across a direct pickup. */
export function createDragPostureRecovery({ withAvatar, binding, seat, rest, animation, now = () => performance.now(), random = Math.random }) {
  function clearAnchors(runtime) {
    runtime.standUpFootAnchor = null;
    runtime.standingFootprint = null;
    runtime.standConstraintSuspended = false;
  }

  function setSurface(runtime, match) {
    runtime.sitSnapMatch = match;
    runtime.lastMatchedSurface = match;
    binding.setSurface(match);
  }

  function sit(instance, match, resume = null) {
    const runtime = instance.runtime;
    runtime.seatLowering = false;
    runtime.seatLoweringPromise = null;
    runtime.seatLoweringResolve = null;
    runtime.seatLowered = true;
    runtime.shouldSit ||= { isSitting: false, random: 0 };
    runtime.shouldSit.isSitting = true;
    if (resume) {
      runtime.shouldSit.random = resume.random;
      runtime.sitVrmaFile = null;
      runtime.sitCornerSide = resume.cornerSide;
    }
    binding.setSitting(true, resume?.random);
    setSurface(runtime, match);
    seat.claim(instance.id);
    if (resume) binding.setLocked(false);
    seat.animate();
  }

  function capture(instance) {
    const runtime = instance?.runtime;
    if (!runtime || runtime.dragPostureResume) return Boolean(runtime?.dragPostureResume);
    const state = binding.read();
    const bound = state.model === instance.vrm && (state.activeId === instance.id || state.primaryId === instance.id);
    const autonomous = runtime.autonomousRest?.phase && runtime.autonomousRest.phase !== 'idle';
    if (!autonomous && !runtime.seatLowered && !runtime.seatLowering
      && !runtime.shouldSit?.isSitting && !(bound && state.sit?.isSitting)) return false;
    const posture = runtime.autonomousRest;
    runtime.dragPostureResume = autonomous ? {
      type: 'autonomous', pausedAt: now(), phase: posture.phase, kind: posture.kind, variant: posture.variant,
      cornerSide: posture.cornerTarget?.side || runtime.sitCornerSide || null,
    } : {
      type: 'surface-sit', pausedAt: now(),
      random: Number(runtime.shouldSit?.random ?? (bound ? state.sit?.random : 0)) || 0,
      sitVrmaFile: runtime.sitVrmaFile || null, cornerSide: runtime.sitCornerSide || null,
      surfaceMatch: runtime.sitSnapMatch || runtime.lastMatchedSurface || (bound ? state.surface : null) || null,
    };
    if (runtime.seatLoweringResolve) seat.cancelLowering(instance);
    if (autonomous) rest.pause(instance);
    return true;
  }

  function settle(instance) {
    if (!instance?.runtime) return false;
    return withAvatar(instance, () => {
      const match = seat.find();
      if (!match) return false;
      clearAnchors(instance.runtime);
      sit(instance, match);
      return true;
    });
  }

  function resumeRest(instance, resume, match, moved, clock) {
    const posture = instance.runtime.autonomousRest;
    if (!posture) return false;
    const pausedAt = resume.pausedAt;
    const pausedFor = Number.isFinite(pausedAt) ? Math.max(0, clock - pausedAt) : 0;
    Object.assign(posture, { dragPaused: false, phase: 'resting', kind: resume.kind,
      variant: moved ? 'floor' : resume.variant, cornerTarget: moved ? null : posture.cornerTarget, surfaceMatch: match });
    const holdStarted = Number.isFinite(posture.restUntil) && posture.restUntil > 0;
    for (const key of ['restStartedAt', 'restUntil', 'restLimitAt', 'sleepEligibleAt']) {
      posture[key] = Number.isFinite(posture[key]) ? posture[key] + pausedFor : clock;
    }
    if (!holdStarted) {
      // Pickup can interrupt get_down before beginHold sets its deadlines.
      // Enter the saved loop directly with the same duration policy as a normal hold.
      posture.restStartedAt = clock;
      posture.restUntil = clock + autonomousRestDurationMs(posture.kind, rest.energy(instance.id), random);
      posture.restLimitAt = posture.kind === 'sleep' ? clock + SLEEP_HARD_CAP_MS : posture.restUntil;
    }
    instance.runtime.sitSnapMatch = match;
    rest.claim(instance.id);
    binding.setLocked(true);
    if (posture.kind === 'sleep') rest.sleepFacing(instance, true);
    const clips = rest.clips();
    const file = posture.kind === 'sleep' ? clips.sleep.file : posture.variant === 'corner' ? clips.corner.file : clips.sit.file;
    rest.loop(file, resume.cornerSide);
    return true;
  }

  function restore(instance, { moved = false } = {}) {
    const runtime = instance?.runtime, resume = runtime?.dragPostureResume;
    if (!resume) return false;
    runtime.dragPostureResume = null; // Consume before callbacks can reenter.
    return withAvatar(instance, () => {
      animation.releaseDrag(instance.id);
      animation.reset();
      // A moved avatar uses only the seat beneath the drop, never the old ledge.
      const dropSeat = moved ? seat.find() : resume.type === 'autonomous'
        ? runtime.autonomousRest?.surfaceMatch || null : resume.surfaceMatch;
      clearAnchors(runtime);
      setSurface(runtime, null);
      if (moved && !dropSeat) {
        if (resume.type === 'autonomous') {
          rest.sleepFacing(instance, false);
          rest.release(instance.id);
          rest.schedule(runtime, now(), instance.id);
          if (runtime.autonomousRest) runtime.autonomousRest.dragPaused = false;
        }
        seat.clear();
        return false;
      }
      if (resume.type === 'autonomous') return resumeRest(instance, resume, dropSeat, moved, now());
      sit(instance, dropSeat, resume);
      return true;
    });
  }

  return { capture, settle, restore };
}
