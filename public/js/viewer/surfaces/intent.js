import { surfaceCoordinate } from './anchor-geometry.js';

const SCAN_INTERVAL = 0.1;

/** Support acquisition policy; geometry, anchoring and authored transitions have separate owners. */
export function createSurfaceIntent({ state, activity, surfaces, seat, stand, hip, heading, log, goodScans }) {
  function refreshSeat() {
    const runtime = state.runtime();
    const retained = runtime?.sitSnapMatch || state.match;
    if (retained && !surfaces.refresh(retained)) {
      seat.clear();
      surfaces.lost(runtime, 'sit-surface-collapsed');
    } else if (retained) {
      const point = hip();
      if (point) {
        retained.aikomateX = point.globalX;
        retained.aikomateY = point.globalY;
        retained.signedVDistance = point.globalY - Number(retained.seatY ?? retained.surface?.topY);
      }
      state.match = retained;
      if (runtime) runtime.sitSnapMatch = retained;
    }
  }

  function sit(step, { blockForConsumable = false, refreshSurfaces = false } = {}) {
    const id = state.avatarId();
    if (state.runtime()?.standUpFootAnchor || activity.restActive(id)) return;
    const hardBlock = blockForConsumable || activity.volleyBlocks(id) || activity.entry() || activity.fall();
    const disabled = activity.sitDisabled();
    if (hardBlock && (state.seated || state.match) && !activity.petKeepsSeat(state.runtime())) {
      seat.clear();
      if (state.runtime()?.standUpFootAnchor) return;
    }
    // Validate retained ledges every step, independently of the slower acquisition scan.
    if (!hardBlock && (state.seated || state.match || state.runtime()?.sitSnapMatch)) refreshSeat();
    state.sitTimer -= step;
    if (state.sitTimer <= 0) {
      state.sitTimer = SCAN_INTERVAL;
      if (refreshSurfaces) surfaces.requestRefresh();
      if (hardBlock) state.match = null;
      else if (disabled) state.match = seat.retain(state.runtime()?.sitSnapMatch || state.match || null);
      else state.match = seat.retain(seat.find());
      heading();
    }
    const wasSeated = state.seated;
    state.seated = !hardBlock && Boolean(state.match);
    if (!wasSeated && state.seated) seat.rememberFootprint(id);
    if (!state.seated) {
      const runtime = state.runtime();
      if (runtime?.seatLowered || runtime?.seatLowering) {
        void seat.rise(id);
        return;
      }
      if (runtime?.sitVrmaFile) seat.stopClip(runtime, id);
      seat.clearSnap();
    } else {
      seat.claim();
      if (state.match) log(id, 'sit', state.match, 'sitting');
    }
  }

  function engage(runtime) {
    runtime.standEngageScans = goodScans;
    runtime.isStandingOnSurface = true;
    runtime.surfaceSupportLost = false;
    const liveZ = Number(state.position()?.z);
    const keptZ = surfaceCoordinate(runtime.locomotionLockedZ);
    runtime.standSnapLockedZ = Number.isFinite(keptZ) ? keptZ : liveZ;
    if (Number.isFinite(runtime.standSnapLockedZ)) runtime.locomotionLockedZ = runtime.standSnapLockedZ;
    runtime.standVolleyZFree = false;
    runtime.standZRestoreActive = false;
    stand.cacheContact(runtime);
    stand.clearYMotion();
  }

  function updateStand(step) {
    const runtime = state.runtime();
    if (!runtime || activity.volleyRootMotion() || runtime.standConstraintSuspended || runtime.standUpFootAnchor) return;
    const hasSupport = () => runtime.isStandingOnSurface || runtime.standSnapMatch;
    if (state.seated || state.match) {
      if (hasSupport()) stand.clear();
      return;
    }
    if (hasSupport() && !surfaces.allowsStand(runtime.standSnapMatch?.surface, runtime)) {
      stand.clear();
      surfaces.lost(runtime, 'stand-not-allowed');
      return;
    }
    if (state.dragging() || activity.entry()) {
      if (hasSupport()) stand.clear();
      return;
    }
    if (activity.fall()) {
      if (!runtime.standFromFall && hasSupport()) stand.clear();
      return;
    }
    if (runtime.isStandingOnSurface && runtime.standSnapMatch) {
      const live = surfaces.refresh(runtime.standSnapMatch);
      if (!live) {
        stand.clear();
        surfaces.lost(runtime, 'stand-surface-collapsed');
        return;
      }
      runtime.standSnapMatch = live;
    }
    runtime.standCheckTimer = (Number(runtime.standCheckTimer) || 0) - step;
    if (runtime.standCheckTimer > 0) return;
    runtime.standCheckTimer = SCAN_INTERVAL;
    const match = stand.retain(stand.find());
    if (!match || !surfaces.allowsStand(match.surface, runtime)) {
      runtime.standEngageScans = 0;
      if (runtime.isStandingOnSurface) {
        stand.clear();
        surfaces.lost(runtime, 'stand-no-match');
      }
      return;
    }
    if (!runtime.isStandingOnSurface) engage(runtime);
    runtime.standSnapMatch = match;
    log(state.avatarId(), 'stand', match, 'standing');
  }

  return { sit, stand: updateStand };
}
