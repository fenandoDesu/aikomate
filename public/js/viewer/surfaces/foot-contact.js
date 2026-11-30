import { Vector3 } from 'three';
import { hasUsableWindowBounds } from '../spatial/viewport.js';

const STAND_REPLANT_FOOT_LEVEL_EPS = 0.028;
const STAND_REPLANT_OFFSET_DELTA = 0.018;
const STAND_REPLANT_COOLDOWN_SEC = 0.85;
const finitePoint = point => [point?.x, point?.y, point?.z].every(Number.isFinite);
const usableRect = rect => [rect?.left, rect?.top, rect?.width, rect?.height].every(Number.isFinite)
  && rect.width > 0 && rect.height > 0;

/** Sole samples and contact projections read the currently bound avatar on each call. */
export function createFootContact({ getContext, getCanvasRect, getWindowBounds,
  clientToGlobal, getBoneGlobal, isActivityOwned, now = () => performance.now() }) {
  const leftFootPosition = new Vector3(), rightFootPosition = new Vector3();
  const contactWorld = new Vector3(), contactNdc = new Vector3();
  const targetWorld = new Vector3();
  function getLiveFootContactWorld() {
    const { body } = getContext();
    if (!body?.leftFoot || !body?.rightFoot) return null;
    body.leftFoot.getWorldPosition(leftFootPosition);
    body.rightFoot.getWorldPosition(rightFootPosition);
    if (!finitePoint(leftFootPosition) || !finitePoint(rightFootPosition)) return null;
    return {
      x: (leftFootPosition.x + rightFootPosition.x) * 0.5,
      y: Math.min(leftFootPosition.y, rightFootPosition.y),
      z: (leftFootPosition.z + rightFootPosition.z) * 0.5,
      leftY: leftFootPosition.y,
      rightY: rightFootPosition.y,
    };
  }

  function cacheStandContactOffset(runtime) {
    const { vrm } = getContext();
    if (!runtime || !vrm?.scene) return;
    const live = getLiveFootContactWorld();
    if (!live) return;
    // Only latch vertical contact. Lateral follows the root so pose sway / arm
    // anims cannot walk the lock sideways over time.
    runtime.standContactOffsetX = 0;
    runtime.standContactOffsetY = live.y - vrm.scene.position.y;
    runtime.standContactOffsetZ = 0;
  }

  function requestStandContactReplant(runtime) {
    if (!runtime?.isStandingOnSurface) return;
    // Next idle planted frame may re-sample contact; do not keep a stale offset.
    runtime.standReplantAfter = 0;
    runtime.standContactOffsetY = null;
    runtime.standSnapSettled = false;
  }

  function maybeReplantStandContact(runtime) {
    const { vrm, walkingState, dragging } = getContext();
    if (!runtime?.isStandingOnSurface || !vrm?.scene) return false;
    if (runtime.standConstraintSuspended) return false;
    if (walkingState?.isWalking || walkingState?.shouldWalk) return false;
    if (dragging || isActivityOwned()) return false;

    const nowSec = now() * 0.001;
    if (nowSec < (Number(runtime.standReplantAfter) || 0)) return false;

    const live = getLiveFootContactWorld();
    if (!live) return false;
    // Feet must be planted (level) — not mid pose / one foot raised.
    if (Math.abs(live.leftY - live.rightY) > STAND_REPLANT_FOOT_LEVEL_EPS) return false;

    const needsInitial = !Number.isFinite(runtime.standContactOffsetY);
    const liveOffsetY = live.y - vrm.scene.position.y;
    if (
      !needsInitial
      && Math.abs(liveOffsetY - runtime.standContactOffsetY) < STAND_REPLANT_OFFSET_DELTA
    ) {
      return false;
    }

    cacheStandContactOffset(runtime);
    runtime.standSnapSettled = false;
    runtime.standReplantAfter = nowSec + STAND_REPLANT_COOLDOWN_SEC;
    return true;
  }

  function isStandGaitBusy() {
    const { walkingState } = getContext();
    return Boolean(walkingState?.isWalking || walkingState?.shouldWalk);
  }

  function getStandContactWorldPoint(runtime, { forAssist = false } = {}) {
    const { vrm } = getContext();
    if (!vrm?.scene) return null;
    const gaitBusy = isStandGaitBusy();
    const magnetLive = Boolean(runtime?.fall) || (forAssist && !gaitBusy);
    if (magnetLive) return getLiveFootContactWorld();
    const useCache = Number.isFinite(runtime?.standContactOffsetY)
      && (forAssist || gaitBusy || runtime?.standSnapSettled);
    if (useCache) {
      return {
        x: vrm.scene.position.x + (Number(runtime.standContactOffsetX) || 0),
        y: vrm.scene.position.y + runtime.standContactOffsetY,
        z: vrm.scene.position.z + (Number(runtime.standContactOffsetZ) || 0),
      };
    }
    return getLiveFootContactWorld();
  }

  function projectWorldPointToGlobalXY(worldPoint) {
    const { camera } = getContext();
    if (!finitePoint(worldPoint) || !camera) return null;
    contactWorld.set(worldPoint.x, worldPoint.y, worldPoint.z);
    const canvasRect = getCanvasRect();
    const winBounds = getWindowBounds();
    if (!hasUsableWindowBounds(winBounds) || !usableRect(canvasRect)) return null;
    contactNdc.copy(contactWorld).project(camera);
    const localX = ((contactNdc.x + 1) * 0.5) * canvasRect.width;
    const localY = ((1 - contactNdc.y) * 0.5) * canvasRect.height;
    const global = clientToGlobal(canvasRect.left + localX, canvasRect.top + localY);
    return global && [global.x, global.y].every(Number.isFinite)
      ? { globalX: global.x, globalY: global.y } : null;
  }

  function getStandContactGlobalXY(runtime, opts = {}) {
    const world = getStandContactWorldPoint(runtime, opts);
    if (!world) return null;
    return projectWorldPointToGlobalXY(world);
  }

  function bothFeetNearSurface(surface, verticalThreshold, horizontalMargin) {
    const { body, camera } = getContext();
    if (!surface || !body?.leftFoot || !body?.rightFoot || !camera) return false;
    if (![surface.topY, surface.leftX, surface.rightX, verticalThreshold, horizontalMargin].every(Number.isFinite)) return false;
    const left = getBoneGlobal(body.leftFoot, camera);
    const right = getBoneGlobal(body.rightFoot, camera);
    if (!left || !right) return false;
    for (const foot of [left, right]) {
      if (![foot.globalX, foot.globalY].every(Number.isFinite)) return false;
      if (Math.abs(foot.globalY - surface.topY) > verticalThreshold) return false;
      if (
        foot.globalX < surface.leftX - horizontalMargin
        || foot.globalX > surface.rightX + horizontalMargin
      ) {
        return false;
      }
    }
    return true;
  }

  function getFootContactWorldYDeltaForGlobalTarget(targetGlobalY, runtime) {
    const { camera } = getContext();
    const contact = getStandContactWorldPoint(runtime, { forAssist: true });
    if (!contact || !camera || !Number.isFinite(targetGlobalY)) return null;
    const canvasRect = getCanvasRect();
    const winBounds = getWindowBounds();
    if (!usableRect(canvasRect) || !hasUsableWindowBounds(winBounds)) return null;

    contactWorld.set(contact.x, contact.y, contact.z);
    contactNdc.copy(contactWorld).project(camera);
    // The viewport maps the full canvas to desktop DIPs. Normalize in that
    // same desktop rectangle so canvas offsets/scales cancel in both directions.
    const targetNdcY = 1 - ((targetGlobalY - winBounds.y) / winBounds.height) * 2;
    targetWorld
      .set(contactNdc.x, targetNdcY, contactNdc.z)
      .unproject(camera);

    const deltaY = targetWorld.y - contactWorld.y;
    return Number.isFinite(deltaY) ? deltaY : null;
  }

  return { live: getLiveFootContactWorld, cache: cacheStandContactOffset,
    requestReplant: requestStandContactReplant, replant: maybeReplantStandContact,
    gaitBusy: isStandGaitBusy, world: getStandContactWorldPoint,
    project: projectWorldPointToGlobalXY, global: getStandContactGlobalXY,
    bothNear: bothFeetNearSurface, worldYDelta: getFootContactWorldYDeltaForGlobalTarget };
}
