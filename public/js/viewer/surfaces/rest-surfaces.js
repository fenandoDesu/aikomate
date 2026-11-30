import { pickFallLandingSurface } from '../../avatar-anim/surface-fall.js';
import { makeFallSurfaceMatch } from './fall-landing.js';

/** Validate a new rest target while retaining its surface identity and metadata. */
export function normalizeRestSurfaceMatch(match) {
  const surface = match?.surface;
  if (!surface || !Number.isFinite(Number(surface.topY))) return null;
  const seatY = Number(match.seatY);
  return { ...match, surface, seatY: Number.isFinite(seatY) ? seatY : Number(surface.topY) };
}

/** Rest-target selection reads the caller's avatar binding synchronously.
 * Existing planted matches take priority over global probes. Assistance yields
 * to stand-up ownership and otherwise preserves the held match without copying.
 */
export function createRestSurfaces({ binding, contact, hipContact, surfaces, fallback }) {
  function isSeated(instance) {
    if (binding.sitting()) return true;
    if (instance?.runtime?.sitVrmaFile) return true;
    const rest = instance?.runtime?.autonomousRest;
    return Boolean(rest && rest.kind === 'sit' && (rest.phase === 'resting' || rest.phase === 'lowering'));
  }

  function nearest(instance) {
    const point = contact(instance) || hipContact();
    if (!point || !Number.isFinite(Number(point.globalX)) || !Number.isFinite(Number(point.globalY))) return null;
    const surface = pickFallLandingSurface({
      footGlobalX: point.globalX, footGlobalY: point.globalY,
      surfaces: surfaces(), fallbackTaskbar: fallback(instance),
    });
    return surface ? makeFallSurfaceMatch(surface, point) : null;
  }

  function capture(instance) {
    const runtime = instance?.runtime;
    if (runtime?.isStandingOnSurface && runtime.standSnapMatch?.surface) {
      const match = normalizeRestSurfaceMatch(runtime.standSnapMatch);
      if (match) return match;
    }
    if (runtime?.sitSnapMatch?.surface) {
      const match = normalizeRestSurfaceMatch(runtime.sitSnapMatch);
      if (match) return match;
    }
    const boundId = binding.id();
    if ((!instance || instance.id === boundId) && binding.surface()) {
      const match = normalizeRestSurfaceMatch(binding.surface());
      if (match) return match;
    }
    return nearest(instance);
  }

  function assist(instance) {
    const runtime = instance?.runtime;
    // Reverse get-down owns the feet; hip assistance must not re-seat them.
    if (runtime?.standUpFootAnchor) return null;
    const rest = runtime?.autonomousRest;
    if (rest?.phase === 'rising') return null;
    if (rest?.surfaceMatch) return rest.surfaceMatch;
    if (runtime?.sitSnapMatch) return runtime.sitSnapMatch;
    if (runtime?.isStandingOnSurface && runtime.standSnapMatch) return runtime.standSnapMatch;
    const boundId = binding.id();
    return !instance || instance.id === boundId ? binding.surface() : null;
  }

  return { isSeated, capture, assist };
}
