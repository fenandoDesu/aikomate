import { MathUtils } from 'three';
import { FOOT_MAGNET_ALIGN_EPS_PX, footMagnetSnapDelta } from '../../avatar-anim/foot-surface-magnet.js';
import { surfaceOverlapsX } from '../../avatar-anim/surface-fall.js';
import { surfaceCoordinate } from './anchor-geometry.js';

/** Sole attachment and user-depth constraints read the currently bound model on each call. */
export function createStandAnchor({ getContext, contact, surfaceKey, surfaceLift,
  globalToClient, screenToWorld, getRoomMode, zEase = 0.22, zEpsilon = 0.012 }) {
  function clearSnap() {
    const { runtime } = getContext();
    if (!runtime) return;
    Object.assign(runtime, {
      standSnapSurfaceKey: null, standSnapTargetGlobalY: null, standSnapTargetLiftPx: 0,
      standSnapSettled: false, standSnapMatch: null, standSnapLostFrames: 0, standEngageScans: 0,
      standContactOffsetX: null, standContactOffsetY: null, standContactOffsetZ: null, standReplantAfter: 0,
    });
  }
  function clear() {
    const { runtime } = getContext();
    if (!runtime) return;
    Object.assign(runtime, { isStandingOnSurface: false, standSnapLockedZ: null,
      standVolleyZFree: false, standZRestoreActive: false, standFromFall: false, lastLoggedStandSupportKey: null });
    clearSnap();
  }

  function bounds(runtime, planeZ = null) {
    const { root } = getContext(), surface = runtime?.standSnapMatch?.surface;
    if (!surface || !root) return null;
    const z = Number.isFinite(planeZ) ? planeZ : (surfaceCoordinate(runtime.standSnapLockedZ) ?? root.position.z);
    if (!Number.isFinite(z)) return null;
    const left = globalToClient(surface.leftX, surface.topY), right = globalToClient(surface.rightX, surface.topY);
    if (!left || !right) return null;
    const worldLeft = screenToWorld(left.x, left.y, z), worldRight = screenToWorld(right.x, right.y, z);
    if (![worldLeft?.x, worldRight?.x].every(Number.isFinite)) return null;
    return { minX: Math.min(worldLeft.x, worldRight.x), maxX: Math.max(worldLeft.x, worldRight.x) };
  }

  function cacheIfIdle(runtime) { if (!contact.gaitBusy()) contact.cache(runtime); }

  function assist(match) {
    const { runtime, root, dragging, turnLocked, volleyRootMotion, verticalMotion } = getContext();
    if (turnLocked || volleyRootMotion || !runtime?.isStandingOnSurface || !match || dragging || !root) return;
    if (runtime.standConstraintSuspended || (runtime.dragReleaseHipLock && !runtime.standFromFall && !runtime.fall)) return;
    if (verticalMotion?.offset || verticalMotion?.appliedOffset) {
      Object.assign(verticalMotion, { offset: 0, appliedOffset: 0, from: 0, target: 0, elapsed: 0, duration: 0 });
    }
    runtime.standSnapMatch = match;
    if (contact.gaitBusy() && !Number.isFinite(runtime.standContactOffsetY)) contact.cache(runtime);
    root.updateMatrixWorld(true);
    const before = contact.global(runtime, { forAssist: true });
    if (![before?.globalX, before?.globalY].every(Number.isFinite)) return;
    const key = surfaceKey(match), lift = surfaceLift(match.surface?.type);
    const seatY = surfaceCoordinate(match.seatY) ?? surfaceCoordinate(match.surface?.topY);
    if (seatY === null || !Number.isFinite(lift)) return;
    if (runtime.standSnapSurfaceKey !== key || Math.abs((Number(runtime.standSnapTargetLiftPx) || 0) - lift) > 0.5) {
      Object.assign(runtime, { standSnapSurfaceKey: key, standSnapTargetGlobalY: seatY - lift,
        standSnapTargetLiftPx: lift, standSnapSettled: false });
    }
    const remaining = runtime.standSnapTargetGlobalY - before.globalY;
    if (Math.abs(remaining) <= FOOT_MAGNET_ALIGN_EPS_PX) {
      runtime.standSnapSettled = true; cacheIfIdle(runtime); return;
    }
    const delta = contact.worldYDelta(runtime.standSnapTargetGlobalY, runtime);
    if (!Number.isFinite(delta)) { runtime.standSnapSettled = true; cacheIfIdle(runtime); return; }
    // Fall contact already clamped on the ledge; only ease its remaining pose offset.
    if (runtime.standFromFall) {
      const ease = 0.28;
      root.position.y += delta * ease;
      root.updateMatrixWorld(true);
      if (Math.abs(remaining) * (1 - ease) <= FOOT_MAGNET_ALIGN_EPS_PX) runtime.standSnapSettled = true;
      cacheIfIdle(runtime); return;
    }
    const snap = footMagnetSnapDelta(delta);
    if (snap) { root.position.y += snap; root.updateMatrixWorld(true); }
    runtime.standSnapSettled = true;
    cacheIfIdle(runtime);
  }

  function enforce() {
    const { runtime, root, dragging, turnLocked } = getContext();
    if (!runtime?.isStandingOnSurface || !root || dragging || runtime.standConstraintSuspended
      || runtime.dragReleaseHipLock || turnLocked) return;
    const lockedZ = surfaceCoordinate(runtime.standSnapLockedZ);
    if (!runtime.standVolleyZFree && lockedZ !== null) {
      const dz = lockedZ - root.position.z;
      if (runtime.standZRestoreActive || Math.abs(dz) > zEpsilon) {
        if (Math.abs(dz) <= zEpsilon) { root.position.z = lockedZ; runtime.standZRestoreActive = false; }
        else { runtime.standZRestoreActive = true; root.position.z += dz * zEase; }
      } else root.position.z = lockedZ;
    }
    const limits = bounds(runtime);
    if (limits) {
      const foot = contact.global(runtime, { forAssist: false }), surface = runtime.standSnapMatch?.surface;
      if (foot && surface && surfaceOverlapsX(foot.globalX, surface) && getRoomMode() !== 'off') {
        root.position.x = MathUtils.clamp(root.position.x, limits.minX, limits.maxX);
      }
    }
  }
  return { clearSnap, clear, bounds, assist, enforce };
}
