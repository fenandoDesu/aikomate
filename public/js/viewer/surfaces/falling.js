import { FALL_ANIMATIONS } from '../../avatar-anim/animation-catalog.js';
import { FALL_DEFAULT_LANDING_DURATION_SEC, FALL_LANDING_PX_THRESHOLD, FALL_SETTLE_PX,
  clampFallStepToRemaining, hasFallenThroughSurface, pickFallLandingSurface, remainingFallPx,
  shouldHardStopFallOnSurface, shouldStartLandingClip, stepFallVelocity } from '../../avatar-anim/surface-fall.js';
import { FOOT_MAGNET_CAPTURE_ABOVE_PX, FOOT_MAGNET_CAPTURE_BELOW_PX } from '../../avatar-anim/foot-surface-magnet.js';

/** Fall motion and asynchronous ownership; seat/stand planting remains viewer policy. */
export function createAvatarFalling({ getInstance, withInstance, sampleContact, surfaceLift, worldYDelta,
  listSurfaces, resolveSurface, fallbackSurface, chooseMode, playClip, snapToSurface, finish,
  log, describeSurface, isDragging = instance => instance.dragging,
  setTimer = setTimeout, clearTimer = clearTimeout, safetyMs = 8000 }) {
  const records = new Map();
  let disposed = false;

  function current(record) {
    return !disposed && !record.cancelled && getInstance(record.instance.id) === record.instance
      && record.instance.vrm === record.model && record.instance.runtime === record.runtime
      && record.runtime.fall === record.fall;
  }
  function cancel(record) {
    record.cancelled = true;
    if (record.timer != null) clearTimer(record.timer);
    record.timer = null; record.fall.safetyTimer = 0;
  }
  function capture(instance) {
    if (disposed || !instance?.vrm?.scene || !instance.runtime?.fall || getInstance(instance.id) !== instance) return null;
    const previous = records.get(instance);
    if (previous && current(previous)) return previous;
    if (previous) {
      cancel(previous); records.delete(instance);
      // A new model must not inherit the previous model's in-flight fall.
      if (instance.vrm !== previous.model && instance.runtime.fall === previous.fall) {
        instance.runtime.fall = null;
        return null;
      }
    }
    const record = { instance, model: instance.vrm, runtime: instance.runtime, fall: instance.runtime.fall,
      timer: instance.runtime.fall.safetyTimer || null, clipRevision: 0, cancelled: false };
    records.set(instance, record);
    return record;
  }

  function start(instance, { phase = 'falling', surface = null, landingMode = 'stand' } = {}) {
    if (disposed || !instance?.vrm?.scene || !instance.runtime || getInstance(instance.id) !== instance) return null;
    clear(instance);
    instance.runtime.fall = { phase, surface, landingMode, velocityY: 0,
      landingDurationSec: FALL_DEFAULT_LANDING_DURATION_SEC, planted: false, landingClipDone: false, safetyTimer: 0 };
    const record = capture(instance);
    if (phase === 'falling') {
      record.timer = setTimer(() => {
        record.timer = null; record.fall.safetyTimer = 0;
        if (current(record)) withInstance(instance, () => finish(instance));
        else {
          cancel(record);
          if (records.get(instance) === record) records.delete(instance);
          if (record.runtime.fall === record.fall) record.runtime.fall = null;
        }
      }, safetyMs);
      record.fall.safetyTimer = record.timer;
    }
    return record.fall;
  }

  function clear(instance) {
    if (!instance) return false;
    const record = records.get(instance);
    if (record) {
      cancel(record); records.delete(instance);
      if (record.runtime.fall === record.fall) record.runtime.fall = null;
    } else if (instance.runtime?.fall) {
      const fall = instance.runtime.fall;
      if (fall.safetyTimer) clearTimer(fall.safetyTimer);
      fall.safetyTimer = 0; instance.runtime.fall = null;
    }
    // Only a currently published owner may release the viewer's animation claim.
    return getInstance(instance.id) === instance && (!record || record.model === instance.vrm
      && record.runtime === instance.runtime);
  }

  function play(instance, kind, { onFinish = null } = {}) {
    const record = capture(instance);
    if (!record) return;
    const revision = ++record.clipRevision;
    let completed = false;
    const valid = () => !completed && current(record) && record.clipRevision === revision;
    const completedClip = () => {
      if (!valid()) return;
      completed = true;
      if (onFinish) withInstance(instance, onFinish);
    };
    const spec = FALL_ANIMATIONS[kind];
    if (!spec?.file) { completedClip(); return; }
    playClip(instance, spec.file, {
      started: kind === 'landing' ? duration => {
        if (valid() && Number.isFinite(duration) && duration > 0) record.fall.landingDurationSec = duration;
      } : null,
      finished: completedClip,
    }, { mode: spec.mode, rootMotion: spec.rootMotion, fadeInSec: kind === 'landing' ? 0.08 : 0.12 });
  }

  function refreshSurface(instance, runtime, fall, contact) {
    if (!fall) return null;
    const live = resolveSurface(fall.surface);
    if (live) {
      const remaining = contact ? remainingFallPx(contact.globalY, live.topY, surfaceLift(live.type)) : null;
      const throughSlop = fall.phase === 'landing' || fall.planted
        ? Math.max(FOOT_MAGNET_CAPTURE_BELOW_PX * 3, FALL_LANDING_PX_THRESHOLD) : FOOT_MAGNET_CAPTURE_BELOW_PX;
      if (!hasFallenThroughSurface(remaining, throughSlop) || fall.phase === 'landing' && !fall.planted) {
        fall.surface = live;
        return live;
      }
    }
    const next = pickFallLandingSurface({ footGlobalX: contact?.globalX, footGlobalY: contact?.globalY,
      surfaces: listSurfaces(), fallbackTaskbar: fallbackSurface(instance) });
    if (next && fall.surface !== next) {
      log(`[fall] ${instance.id || 'avatar'} retarget landing -> ${describeSurface({ surface: next,
        seatY: next.topY, aikomateX: contact?.globalX, aikomateY: contact?.globalY,
        signedVDistance: Number(contact?.globalY) - Number(next.topY) }, { mode: 'fall' })}`);
      fall.landingMode = chooseMode(instance, next);
      if (fall.phase === 'landing' && !fall.planted) {
        fall.phase = 'falling'; fall.landingClipDone = false;
        play(instance, 'falling');
      }
    }
    fall.surface = next;
    return next;
  }

  function tick(instance, dt) {
    const record = capture(instance);
    if (!record || isDragging(instance)) return;
    const { runtime, fall, model } = record;
    const delta = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    withInstance(instance, () => {
      if (!current(record)) return;
      model.scene.updateMatrixWorld(true);
      const contact = sampleContact(runtime);
      refreshSurface(instance, runtime, fall, contact);
      if (!fall.surface) {
        fall.velocityY = stepFallVelocity(fall.velocityY, delta);
        const step = fall.velocityY * delta;
        if (step > 1e-6) { model.scene.position.y -= step; model.scene.updateMatrixWorld(true); }
        return;
      }
      const lift = surfaceLift(fall.surface.type), targetY = Number(fall.surface.topY) - lift;
      const remaining = contact ? remainingFallPx(contact.globalY, fall.surface.topY, lift) : null;
      const windowCaptureAbovePx = fall.landingMode === 'stand' || fall.landingMode === 'sit' || fall.phase === 'landing'
        ? FALL_LANDING_PX_THRESHOLD : FOOT_MAGNET_CAPTURE_ABOVE_PX;
      const hardStop = shouldHardStopFallOnSurface(fall.surface, remaining, { windowCaptureAbovePx });
      if (!fall.planted) {
        const worldDelta = worldYDelta(targetY, runtime);
        const worldPerPx = Number.isFinite(worldDelta) && Number.isFinite(remaining) && Math.abs(remaining) > 1e-3
          ? Math.abs(worldDelta) / Math.abs(remaining) : null;
        if (fall.landingMode === 'stand' && fall.phase === 'falling' && shouldStartLandingClip({
          remainingPx: remaining, velocityWorld: fall.velocityY, worldPerPx, landingDurationSec: fall.landingDurationSec,
        })) {
          fall.phase = 'landing';
          play(instance, 'landing', { onFinish: () => {
            fall.landingClipDone = true;
            if (fall.planted) finish(instance);
          } });
        }
        if (Number.isFinite(remaining) && remaining <= FALL_SETTLE_PX) {
          fall.velocityY = 0;
          if (snapToSurface(instance)) return;
        }
        fall.velocityY = stepFallVelocity(fall.velocityY, delta);
        const step = fall.velocityY * delta;
        let applied = -step;
        if (hardStop && Number.isFinite(worldDelta)) {
          applied = clampFallStepToRemaining(worldDelta, step);
          if (Math.abs(worldDelta) <= Math.abs(step) || remaining <= FALL_SETTLE_PX) fall.velocityY = 0;
        }
        if (Number.isFinite(applied) && Math.abs(applied) > 1e-6) {
          model.scene.position.y += applied; model.scene.updateMatrixWorld(true);
        }
        if (hardStop) snapToSurface(instance);
      } else if (fall.landingClipDone) finish(instance);
    });
  }

  return { start, clear, play, tick, dispose() {
    disposed = true;
    for (const record of [...records.values()]) clear(record.instance);
  } };
}
