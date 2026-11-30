import { pickFallLandingSurface, remainingFallPx, surfaceOverlapsX } from '../../avatar-anim/surface-fall.js';
import { shouldCaptureFootMagnet } from '../../avatar-anim/foot-surface-magnet.js';

/** Support-loss admission and landing selection; the falling owner advances motion/clips. */
export function createFallAdmission({ getInstance, withInstance, ensureRuntime, state,
  activity, geometry, landing, prepare, claim, start, abort, activate, play, log }) {
  const published = instance => getInstance(instance?.id) === instance && Boolean(instance?.vrm?.scene);
  const held = instance => activity.volleyMotion(instance) || instance.runtime?.dragRecoveryActive
    || instance.runtime?.standUpFootAnchor || activity.rest(instance);

  function begin(instance) {
    if (!published(instance) || instance.dragging || held(instance) || instance.runtime?.fall || activity.entry(instance)) return false;
    let started = false;
    withInstance(instance, () => {
      const runtime = ensureRuntime(instance);
      const model = instance.vrm;
      const current = () => published(instance) && instance.runtime === runtime && instance.vrm === model;
      if (!current()) return;
      if (!runtime.shouldSit?.isSitting && !state().sitting) runtime.sitSnapMatch = null;
      if (runtime.isStandingOnSurface || runtime.shouldSit?.isSitting || state().sitting || state().match) return;
      model.scene.updateMatrixWorld(true);
      const contact = geometry.contact(runtime);
      if (!contact) return;
      const surface = pickFallLandingSurface({ footGlobalX: contact.globalX, footGlobalY: contact.globalY,
        surfaces: geometry.surfaces(), fallbackTaskbar: geometry.fallback(instance) });
      const remaining = surface ? remainingFallPx(contact.globalY, surface.topY, geometry.lift(surface.type)) : null;
      const mode = activity.consumable(instance.id) ? 'stand' : (surface ? landing.mode(surface.type) : 'stand');
      if (surface && shouldCaptureFootMagnet({ remainingPx: remaining, captured: false,
        inHorizontalRange: surfaceOverlapsX(contact.globalX, surface) })) {
        if (mode === 'sit') landing.sit(instance, surface);
        else landing.stand(instance, surface);
        return;
      }
      // Open air remains a valid fall: motion will resample newly available ledges.
      prepare(instance, runtime);
      if (!current() || !claim(instance.id)) return;
      if (!current()) return;
      try {
        activate(instance, runtime);
        if (!start(instance, { surface, landingMode: mode })) {
          if (current()) abort(instance);
          return;
        }
        log(instance, surface, mode, contact, remaining);
        play(instance);
        started = true;
      } catch (error) {
        if (current()) abort(instance);
        throw error;
      }
    });
    return started;
  }

  function ensure(instance) {
    if (!published(instance) || instance.dragging || activity.volleyMotion(instance) || activity.dragOwner(instance.id)) return false;
    const runtime = instance.runtime;
    if (!runtime || runtime.fall || runtime.dragRecoveryActive || runtime.isStandingOnSurface || runtime.shouldSit?.isSitting) return false;
    const bound = state();
    if ((bound.id === instance.id || bound.primaryId === instance.id) && (bound.sitting || bound.match)) return false;
    if (activity.entry(instance)) return false;
    if (!runtime.shouldSit?.isSitting) runtime.sitSnapMatch = null;
    runtime.surfaceSupportLost = true;
    return begin(instance);
  }

  function unsupported(instance) {
    if (!published(instance) || !instance.runtime || activity.volleyMotion(instance)) return false;
    const runtime = instance.runtime;
    const bound = state();
    if (runtime.fall || instance.dragging || runtime.dragRecoveryActive || runtime.isStandingOnSurface
      || runtime.shouldSit?.isSitting || bound.sitting || bound.match) {
      runtime.surfaceSupportLost = false;
      return false;
    }
    runtime.surfaceSupportLost = false;
    return ensure(instance);
  }

  return { begin, ensure, unsupported };
}
