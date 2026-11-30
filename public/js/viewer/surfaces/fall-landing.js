import { remainingFallPx, FALL_SETTLE_PX } from '../../avatar-anim/surface-fall.js';
import { shouldSnapFallToMagnet } from '../../avatar-anim/foot-surface-magnet.js';

/** A fall match uses the same desktop contact coordinates as ordinary support. */
export function makeFallSurfaceMatch(surface, contact) {
  return { surface, seatY: surface.topY, aikomateX: contact?.globalX,
    aikomateY: contact?.globalY,
    signedVDistance: Number(contact?.globalY) - Number(surface.topY), score: 0 };
}

/** Contact/landing policy; motion and clip lifetime remain with the falling owner.
 * Callers enter the target avatar's binding before contact/clip completion. The
 * stand/seat operations also scope themselves because admission can call them directly.
 */
export function createFallLanding({ activeInstance, withInstance, ensureRuntime, state, consumable,
  geometry, stand, seat, motion, animation, fall, persist, diagnostics, magnet }) {
  function asSit(currentFall, surface) {
    if (consumable()) return false;
    return currentFall?.landingMode === 'sit' || (!currentFall?.landingMode && surface?.type === 'taskbar');
  }

  function plant(instance, surface) {
    if (!instance?.vrm?.scene || !surface) return false;
    // Keep the chosen ledge during brief catalog blips while a fall is active.
    const live = geometry.resolve(surface) || (instance.runtime?.fall ? surface : null);
    if (!live) return false;
    let planted = false;
    withInstance(instance, () => {
      const runtime = instance.runtime || state().runtime;
      if (!runtime) return;
      const match = makeFallSurfaceMatch(live, geometry.contact(runtime));
      runtime.standFromFall = true;
      runtime.isStandingOnSurface = true;
      runtime.standSnapMatch = match;
      runtime.surfaceSupportLost = false;
      runtime.standSnapLockedZ = Number(state().model.scene.position.z);
      runtime.locomotionLockedZ = runtime.standSnapLockedZ;
      runtime.standVolleyZFree = false;
      runtime.standZRestoreActive = false;
      runtime.standEngageScans = stand.goodScans();
      runtime.sitDisabledUntil = 0;
      motion.resetY();
      seat.disable();
      // Retain the clamped contact Y; the ordinary stand assist settles the feet.
      const lift = geometry.lift(live.type);
      runtime.standSnapSurfaceKey = stand.key(match);
      runtime.standSnapTargetGlobalY = Number(match.seatY) - lift;
      runtime.standSnapTargetLiftPx = lift;
      runtime.standSnapSettled = false;
      stand.cacheContact(runtime);
      stand.enforce();
      animation.resetHipOrigin();
      persist(instance);
      diagnostics.support(instance.id, 'stand', match, 'fall-plant');
      planted = true;
    });
    return planted;
  }

  function sit(instance, surface) {
    const target = instance || activeInstance();
    if (!target?.runtime || !surface) return false;
    fall.clear(target);
    let seated = false;
    withInstance(target, () => {
      const runtime = target.runtime;
      stand.clear();
      runtime.surfaceSupportLost = false;
      // Admission disabled sit while OVERRIDE owned the body. Rearm it now.
      runtime.sitDisabledUntil = 0;
      state().model.scene.updateMatrixWorld(true);
      const hip = geometry.hipContact(runtime);
      if (!hip) { animation.idleBlend(); return; }
      const live = geometry.resolve(surface) || surface;
      const match = makeFallSurfaceMatch(live, hip);
      seat.select(match);
      runtime.sitSnapMatch = match;
      runtime.sitSnapLostFrames = 0;
      runtime.sitSnapSettled = false;
      runtime.sitSnapSurfaceKey = null;
      seat.normalize(live.type);
      seat.claim();
      // Ease onto the seat over subsequent frames rather than teleporting.
      seat.assist(match);
      persist(target);
      diagnostics.support(target.id, 'sit', match, 'fall-land');
      animation.idleBlend();
      seated = true;
    });
    return seated;
  }

  function playLanding(instance) {
    fall.play(instance, 'landing', { onFinish: () => {
      if (instance.runtime?.fall) instance.runtime.fall.landingClipDone = true;
      finish(instance);
    } });
  }

  function beginStand(instance, surface) {
    if (!instance?.vrm?.scene || !surface) return false;
    const runtime = ensureRuntime(instance);
    animation.prepareLanding(instance, runtime);
    if (!animation.claimFall(instance.id)) return plant(instance, surface);
    animation.lock();
    motion.clearYOffset();
    motion.lockZ(instance);
    runtime.surfaceSupportLost = false;
    if (!fall.start(instance, { phase: 'landing', surface, landingMode: 'stand' })) return false;
    if (!plant(instance, surface)) { fall.clear(instance); return false; }
    runtime.fall.planted = true;
    diagnostics.fall(`[fall] ${instance.id} landing.vrma → stand on ${diagnostics.describe({
      surface, seatY: surface.topY,
    }, { mode: 'fall' })}`);
    playLanding(instance);
    return true;
  }

  function complete(instance, surface, { startLandingIfNeeded = false } = {}) {
    if (!instance || !surface) return false;
    const currentFall = instance.runtime?.fall;
    if (asSit(currentFall, surface)) return sit(instance, surface);
    if (!plant(instance, surface)) return false;
    if (currentFall) {
      currentFall.planted = true;
      if (startLandingIfNeeded && currentFall.phase === 'falling') {
        currentFall.phase = 'landing';
        playLanding(instance);
      } else if (currentFall.landingClipDone) finish(instance);
    }
    return true;
  }

  function snap(instance, { startLandingIfNeeded = false } = {}) {
    const runtime = instance?.runtime, currentFall = runtime?.fall;
    if (!currentFall?.surface || currentFall.planted || !state().model?.scene) return false;
    state().model.scene.updateMatrixWorld(true);
    const contact = geometry.contact(runtime), lift = geometry.lift(currentFall.surface.type);
    const remaining = contact ? remainingFallPx(contact.globalY, currentFall.surface.topY, lift) : null;
    // Only plant once the clamped fall reaches the contact plane.
    if (!shouldSnapFallToMagnet(remaining, FALL_SETTLE_PX)) return false;
    currentFall.velocityY = 0;
    if (!complete(instance, currentFall.surface, { startLandingIfNeeded })) {
      currentFall.surface = null; // The ledge vanished; motion must resample.
      return false;
    }
    return true;
  }

  function finish(instance) {
    const target = instance || activeInstance();
    if (!target?.runtime) return;
    const currentFall = target.runtime.fall, surface = currentFall?.surface;
    if (surface && !currentFall.planted) {
      if (asSit(currentFall, surface)) { sit(target, surface); return; }
      if (plant(target, surface)) currentFall.planted = true;
    }
    fall.clear(target);
    withInstance(target, () => { animation.resetHipOrigin(); animation.idleBlend(); });
  }

  /** Run after pose writers so current foot contact owns the support decision. */
  function afterPose(instance = null) {
    const target = instance || magnet.instance();
    const runtime = target?.runtime || state().runtime;
    if (!runtime || magnet.dragging()) return;
    if (magnet.volley(target)) return;
    if (runtime.fall && !runtime.fall.planted) {
      magnet.snap(target, { startLandingIfNeeded: true });
    }
    // Snapping can plant the fall in this call, so inspect standing state again.
    if (runtime.isStandingOnSurface) {
      const match = magnet.refresh(runtime.standSnapMatch);
      if (!match) {
        withInstance(target, () => {
          stand.clear();
          magnet.lost(runtime, 'stand-magnet-collapsed');
        });
        magnet.unsupported(target);
        return;
      }
      runtime.standSnapMatch = match;
      magnet.assist(match);
      stand.enforce();
    }
  }

  return { plant, sit, beginStand, complete, snap, finish, afterPose };
}
