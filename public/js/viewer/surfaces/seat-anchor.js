import { surfaceCoordinate } from './anchor-geometry.js';

/** Hip-to-ledge attachment; matching and animation ownership stay with their callers. */
export function createSeatAnchor({ getContext, geometry, projectHip, refreshMatch,
  surfaceKey, surfaceLift, onSupportLost, standY, ease = 0.18, settlePx = 3 }) {
  function clear() {
    const { runtime } = getContext();
    if (!runtime) return;
    Object.assign(runtime, {
      sitSnapSurfaceKey: null, sitSnapTargetRootY: null, sitSnapTargetGlobalX: null,
      sitSnapTargetGlobalY: null, sitSnapTargetLiftPx: 0, sitSnapAssistX: false,
      sitSnapSettled: false, sitSnapMatch: null, sitSnapLostFrames: 0,
      sitSnapFrozenSeatY: null, sitSnapFrozenAssistX: null, sitSnapFrozenCornerSide: null,
    });
  }

  function assist(match) {
    const { instance, runtime, root, hip, camera, sitting, dragging, turnLocked, verticalMotion } = getContext();
    if (turnLocked || runtime?.standUpFootAnchor || !runtime || !match || dragging || !root || !hip) return;
    if (!sitting && runtime.autonomousRest?.phase !== 'resting') return;
    if (runtime.dragReleaseHipLock) runtime.dragReleaseHipLock = null;
    if (verticalMotion?.offset || verticalMotion?.appliedOffset) {
      Object.assign(verticalMotion, { offset: 0, appliedOffset: 0, from: 0, target: 0, elapsed: 0, duration: 0 });
    }
    match = refreshMatch(match);
    if (!match) { onSupportLost(instance, runtime); return; }
    runtime.sitSnapMatch = match;
    root.updateMatrixWorld(true);
    const before = projectHip(hip, camera);
    if (![before?.globalX, before?.globalY].every(Number.isFinite)) return;
    const key = surfaceKey(match), lift = surfaceLift(match.surface?.type);
    const seatY = surfaceCoordinate(match.surface?.topY) ?? surfaceCoordinate(match.seatY);
    if (seatY === null || !Number.isFinite(lift)) return;
    const cornerX = surfaceCoordinate(match.cornerAssistGlobalX);
    const wantsCorner = Boolean(match.cornerSide && cornerX !== null);
    const targetX = wantsCorner ? cornerX : before.globalX;
    runtime.sitSnapTargetGlobalY = seatY - lift;
    runtime.sitSnapTargetLiftPx = lift;
    match.seatY = seatY;

    if (runtime.sitSnapSurfaceKey !== key) {
      Object.assign(runtime, {
        sitSnapSurfaceKey: key, sitSnapTargetRootY: null, sitSnapTargetGlobalX: targetX,
        sitSnapAssistX: wantsCorner, sitSnapSettled: false,
        sitSnapFrozenAssistX: match.surface?.type === 'taskbar' && wantsCorner ? targetX : null,
        sitSnapFrozenCornerSide: match.surface?.type === 'taskbar' && wantsCorner ? match.cornerSide : null,
        sitSnapFrozenSeatY: match.surface?.type === 'taskbar' && wantsCorner ? seatY : null,
      });
    } else if (wantsCorner) {
      runtime.sitSnapTargetGlobalX = surfaceCoordinate(runtime.sitSnapFrozenAssistX) ?? targetX;
      runtime.sitSnapAssistX = true;
    }
    if (!Number.isFinite(runtime.sitSnapTargetRootY)) runtime.sitSnapTargetRootY = root.position.y;
    const dy = runtime.sitSnapTargetGlobalY - before.globalY;
    const dx = runtime.sitSnapAssistX ? runtime.sitSnapTargetGlobalX - before.globalX : 0;
    const ySettled = Math.abs(dy) <= settlePx;
    const xSettled = !runtime.sitSnapAssistX || Math.abs(dx) <= settlePx;
    if (runtime.sitSnapSettled && ySettled && xSettled) return;
    runtime.sitSnapSettled = ySettled && xSettled;
    if (runtime.sitSnapSettled) return;
    if (!ySettled) {
      const delta = geometry.worldYDelta(runtime.sitSnapTargetGlobalY);
      if (Number.isFinite(delta) && Math.abs(delta * ease) > 1e-6) {
        root.position.y += delta * ease;
        if (instance) instance.offsetY = root.position.y - standY;
        root.updateMatrixWorld(true);
      }
    }
    if (runtime.sitSnapAssistX && !xSettled) {
      const delta = geometry.worldXDelta(runtime.sitSnapTargetGlobalX);
      if (Number.isFinite(delta) && Math.abs(delta * ease) > 1e-6) {
        root.position.x += delta * ease;
        if (instance) instance.offsetX = root.position.x;
        root.updateMatrixWorld(true);
      }
    }
  }
  return { clear, assist };
}
