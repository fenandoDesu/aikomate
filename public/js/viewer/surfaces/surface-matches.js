import { hasUsableWindowBounds } from '../spatial/viewport.js';
import { doesSurfaceOverlapDisplay as doesSitSurfaceOverlapDisplay } from './catalog.js';
import { SIT_CORNER_CAPTURE_RADIUS_PX, resolveTaskbarCornerSeat } from '../../avatar-anim/sit-corner-assist.js';
import { FOOT_MAGNET_CAPTURE_ABOVE_PX, remainingFootMagnetPx, shouldCaptureFootMagnet, shouldReleaseFootMagnet } from '../../avatar-anim/foot-surface-magnet.js';

const validPoint = point => Number.isFinite(point?.globalX) && Number.isFinite(point?.globalY);
const validSurface = surface => Number.isFinite(surface?.topY) && Number.isFinite(surface?.leftX)
  && Number.isFinite(surface?.rightX) && surface.rightX >= surface.leftX;
const finiteCoordinate = value => value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;

/** Screen-pixel tolerances; acquisition is narrower than retained support. */
const SITTABLE_VERTICAL_THRESHOLD_PX = { taskbar: 140, window: 110 };
const SITTABLE_HORIZONTAL_MARGIN_PX = { taskbar: 56, window: 36 };
const SITTABLE_VIEWPORT_EDGE_GUARD_PX = 36;
const CORNER_SEAT_ENDPOINT_RADIUS_PX = 105;
const SIT_RETAIN_VERTICAL_THRESHOLD_PX = { taskbar: 130, window: 170 };
const SIT_RETAIN_HORIZONTAL_MARGIN_PX = { taskbar: 72, window: 56 };
const STANDABLE_VERTICAL_THRESHOLD_PX = { window: 88, taskbar: 88 };
const STANDABLE_HORIZONTAL_MARGIN_PX = { window: 32, taskbar: 48 };
const STAND_RETAIN_HORIZONTAL_MARGIN_PX = { window: 48, taskbar: 56 };
const STAND_BLOCKED_BY_HIP_SIT_BAND_PX = 36;
const SURFACE_LOST_GRACE_SCANS = 12;

/**
 * Select and retain sit/stand ledges from cached desktop snapshots.
 * Geometry ports read the current avatar synchronously. Queries never manufacture
 * a match by moving its root or changing its sit/stand animation ownership.
 */
export function createSurfaceMatches({ getContext, catalog, geometry, cornerPoints, markSupportLost,
  isSitDisabled, logger = console }) {
  function refresh(match) {
    if (!match?.surface) return null;
    const live = catalog.resolve(match.surface);
    if (!validSurface(live)) return null;
    match.surface = live;
    // Always use the live ledge Y (same plane standing uses). Corner X may still freeze.
    match.seatY = live.topY;
    const { runtime } = getContext();
    if (live.type === "taskbar") {
      const points = cornerPoints(live);
      if (!points) {
        delete match.cornerSide;
        delete match.cornerAssistGlobalX;
        delete match.cornerPastEnd;
        return match;
      }
      // Once a corner point is locked, keep that exact assist X (DevTool marker).
      const frozenX = runtime?.sitSnapFrozenAssistX;
      const frozenSide = runtime?.sitSnapFrozenCornerSide;
      if (
        finiteCoordinate(frozenX) !== null
        && (frozenSide === "left" || frozenSide === "right")
      ) {
        match.cornerSide = frozenSide;
        match.cornerAssistGlobalX = Number(frozenX);
        const hipX = finiteCoordinate(match.aikomateX);
        match.cornerPastEnd = hipX !== null
          ? (frozenSide === "left" ? hipX < Number(frozenX) : hipX > Number(frozenX))
          : false;
        return match;
      }

      const liveHip = geometry.hip();
      const hipX = finiteCoordinate(liveHip?.globalX) !== null
        ? Number(liveHip.globalX)
        : finiteCoordinate(match.aikomateX);
      if (hipX !== null) match.aikomateX = hipX;
      const seat = hipX !== null
        ? resolveTaskbarCornerSeat({
          hipGlobalX: hipX,
          displayBounds: points.bounds,
          insets: points.insets,
          captureRadiusPx: SIT_CORNER_CAPTURE_RADIUS_PX,
        })
        : null;
      if (seat) {
        match.cornerSide = seat.cornerSide;
        match.cornerAssistGlobalX = seat.assistGlobalX;
        match.cornerPastEnd = seat.pastEnd;
      } else {
        delete match.cornerSide;
        delete match.cornerAssistGlobalX;
        delete match.cornerPastEnd;
      }
    }
    return match;
  }

  function nearSeat(match) {
    const surface = match?.surface;
    if (!surface) return false;
    const hip = geometry.hip();
    if (!validPoint(hip)) return false;
    const isTaskbar = surface.type === "taskbar";
    const verticalThreshold = isTaskbar
      ? SIT_RETAIN_VERTICAL_THRESHOLD_PX.taskbar
      : SIT_RETAIN_VERTICAL_THRESHOLD_PX.window;
    const seatYRaw = match.seatY;
    const seatY = (seatYRaw != null && Number.isFinite(Number(seatYRaw)) && Number(seatYRaw) > 1)
      ? Number(seatYRaw)
      : Number(surface.topY);
    if (!Number.isFinite(seatY) || Math.abs(hip.globalY - seatY) > verticalThreshold) return false;

    if (isTaskbar && finiteCoordinate(match.cornerAssistGlobalX) !== null) {
      // Corner dock seats: stay near the fixed assist X, not the whole taskbar span.
      return Math.abs(hip.globalX - Number(match.cornerAssistGlobalX))
        <= SIT_CORNER_CAPTURE_RADIUS_PX + SIT_RETAIN_HORIZONTAL_MARGIN_PX.taskbar;
    }

    const horizontalMargin = isTaskbar
      ? SIT_RETAIN_HORIZONTAL_MARGIN_PX.taskbar
      : SIT_RETAIN_HORIZONTAL_MARGIN_PX.window;
    if (
      hip.globalX < surface.leftX - horizontalMargin
      || hip.globalX > surface.rightX + horizontalMargin
    ) {
      return false;
    }
    return true;
  }

  function findSeat() {
    const surfaces = catalog.list();
    const avatarRoom = geometry.room();

    const hip = geometry.hip();
    if (!validPoint(hip)) {
      logger.log("[sit]", "no hip projection available");
      return null;
    }

    // Eligibility is deliberately based on this avatar's actual hips. Do not use
    // animated leg offsets and never move the root to manufacture a seat match.
    // Do NOT toggle shouldSit.isSitting here — the caller owns that flag so idle
    // / boundary logic never sees a mid-scan "standing" blip.
    const aikomateX = hip.globalX;
    const aikomateHipY = hip.globalY;
    const winBounds = geometry.viewport();
    const hasViewerBounds = hasUsableWindowBounds(winBounds);
    const viewerSeatBounds = hasViewerBounds
      ? {
        left: winBounds.x + SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        right: winBounds.x + winBounds.width - SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        top: winBounds.y + SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        bottom: winBounds.y + winBounds.height - SITTABLE_VIEWPORT_EDGE_GUARD_PX,
      }
      : null;

    let bestMatch = null;

    for (const s of surfaces) {
      if (!validSurface(s)) continue;
      if (avatarRoom && !doesSitSurfaceOverlapDisplay(s, avatarRoom)) continue;
      const isTaskbar = s.type === "taskbar";
      const verticalThreshold = isTaskbar
        ? SITTABLE_VERTICAL_THRESHOLD_PX.taskbar
        : SITTABLE_VERTICAL_THRESHOLD_PX.window;
      const horizontalMargin = isTaskbar
        ? SITTABLE_HORIZONTAL_MARGIN_PX.taskbar
        : SITTABLE_HORIZONTAL_MARGIN_PX.window;
      const hipDistanceY = aikomateHipY - s.topY;
      const taskbarCorners = isTaskbar ? cornerPoints(s) : null;
      const taskbarCornerSeat = taskbarCorners
        ? resolveTaskbarCornerSeat({
          hipGlobalX: aikomateX,
          displayBounds: taskbarCorners.bounds,
          insets: taskbarCorners.insets,
          captureRadiusPx: SIT_CORNER_CAPTURE_RADIUS_PX,
        })
        : null;
      // Mid-taskbar sits are allowed; corners still lock to the assist markers.

      if (viewerSeatBounds) {
        // Dock/taskbar lives on the screen bottom edge — never reject it for the
        // viewport edge guard (short docks sit inside the bottom 36px band).
        if (!isTaskbar) {
          if (s.topY < viewerSeatBounds.top || s.topY > viewerSeatBounds.bottom) continue;
        }
        // Taskbar corner assist may sit inside the outer viewer edge guard; still
        // allow those seats so sit_corner can lock to the configured point.
        const insideViewerX = aikomateX >= viewerSeatBounds.left && aikomateX <= viewerSeatBounds.right;
        if (!insideViewerX && !taskbarCornerSeat) continue;
      }

      if (Math.abs(hipDistanceY) > verticalThreshold) continue;

      if (
        aikomateX < s.leftX - horizontalMargin ||
        aikomateX > s.rightX + horizontalMargin
      ) continue;

      const horizontalOverflow =
        aikomateX < s.leftX ? (s.leftX - aikomateX)
          : aikomateX > s.rightX ? (aikomateX - s.rightX)
            : 0;

      // Prefer real window/tab tops over the dock/taskbar when both are in range.
      const score = Math.abs(hipDistanceY) + horizontalOverflow * 0.25 + (isTaskbar ? 8 : 0);

      if (!bestMatch || score < bestMatch.score) {
        bestMatch = {
          surface: s,
          seatY: s.topY,
          aikomateX,
          aikomateY: aikomateHipY,
          signedVDistance: hipDistanceY,
          score,
        };
        if (taskbarCornerSeat) {
          bestMatch.cornerSide = taskbarCornerSeat.cornerSide;
          bestMatch.cornerAssistGlobalX = taskbarCornerSeat.assistGlobalX;
          bestMatch.cornerPastEnd = taskbarCornerSeat.pastEnd;
        }
      }
    }

    if (!bestMatch) return null;

    // Window tops keep the legacy endpoint-radius corner heuristic.
    if (!bestMatch.cornerSide && bestMatch.surface?.type !== "taskbar") {
      const distanceToLeftCorner = Math.abs(aikomateX - bestMatch.surface.leftX);
      const distanceToRightCorner = Math.abs(aikomateX - bestMatch.surface.rightX);
      if (Math.min(distanceToLeftCorner, distanceToRightCorner) <= CORNER_SEAT_ENDPOINT_RADIUS_PX) {
        bestMatch.cornerSide = distanceToLeftCorner <= distanceToRightCorner ? "left" : "right";
      }
    }

    return bestMatch;
  }

  function seatKey(match) {
    const surface = match?.surface;
    if (!surface) return null;
    // Taskbar seats are fixed corner points — never key on live dock topY/width
    // (workArea jitter was rewriting the snap target every refresh).
    if (surface.type === "taskbar") {
      return [
        "taskbar",
        surface.displayId ?? "display",
        surface.side || "bottom",
        match.cornerSide || "",
        finiteCoordinate(match.cornerAssistGlobalX) !== null
          ? Math.round(Number(match.cornerAssistGlobalX))
          : "",
      ].join("|");
    }
    return [
      surface.type,
      surface.displayId,
      surface.side,
      surface.title,
      surface.topY,
      surface.leftX,
      surface.rightX,
      match.cornerSide || "",
      finiteCoordinate(match.cornerAssistGlobalX) !== null
        ? Math.round(Number(match.cornerAssistGlobalX))
        : "",
    ].join("|");
  }

  function nearHipSeat(surface) {
    if (!surface) return false;
    const hip = geometry.hip();
    if (!validPoint(hip)) return false;
    const isTaskbar = surface.type === "taskbar";
    const verticalThreshold = (isTaskbar
      ? SITTABLE_VERTICAL_THRESHOLD_PX.taskbar
      : SITTABLE_VERTICAL_THRESHOLD_PX.window) + STAND_BLOCKED_BY_HIP_SIT_BAND_PX;
    const horizontalMargin = isTaskbar
      ? SITTABLE_HORIZONTAL_MARGIN_PX.taskbar
      : SITTABLE_HORIZONTAL_MARGIN_PX.window;
    if (Math.abs(hip.globalY - surface.topY) > verticalThreshold) return false;
    if (
      hip.globalX < surface.leftX - horizontalMargin
      || hip.globalX > surface.rightX + horizontalMargin
    ) {
      return false;
    }
    return true;
  }

  function nearStand(match) {
    const surface = match?.surface;
    const { runtime } = getContext();
    if (!surface || !runtime || !Boolean(surface)) return false;
    const contact = geometry.foot(runtime, { forAssist: runtime.isStandingOnSurface });
    if (!validPoint(contact)) return false;
    const liftPx = geometry.standLift(surface.type);
    const remainingPx = remainingFootMagnetPx(contact.globalY, surface.topY, liftPx);
    const horizontalMargin = STAND_RETAIN_HORIZONTAL_MARGIN_PX[surface.type]
      || STAND_RETAIN_HORIZONTAL_MARGIN_PX.window;
    const inHorizontalRange = contact.globalX >= surface.leftX - horizontalMargin
      && contact.globalX <= surface.rightX + horizontalMargin;
    if (shouldReleaseFootMagnet({ remainingPx, captured: true, inHorizontalRange })) return false;
    return true;
  }

  function findStand() {
    const surfaces = catalog.list();
    const avatarRoom = geometry.room();
    const { runtime } = getContext();

    const contact = geometry.foot(runtime, { forAssist: false });
    if (!validPoint(contact)) return null;

    const aikomateX = contact.globalX;
    const aikomateFootY = contact.globalY;
    const winBounds = geometry.viewport();
    const hasViewerBounds = hasUsableWindowBounds(winBounds);
    const viewerSeatBounds = hasViewerBounds
      ? {
        left: winBounds.x + SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        right: winBounds.x + winBounds.width - SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        top: winBounds.y + SITTABLE_VIEWPORT_EDGE_GUARD_PX,
        bottom: winBounds.y + winBounds.height - SITTABLE_VIEWPORT_EDGE_GUARD_PX,
      }
      : null;

    let bestMatch = null;

    for (const s of surfaces) {
      if (!validSurface(s)) continue;
      if (avatarRoom && !doesSitSurfaceOverlapDisplay(s, avatarRoom)) continue;
      // Hips already on/near this edge → sit placement; do not foot-plant upward.
      if (nearHipSeat(s)) continue;
      const isTaskbar = s.type === "taskbar";
      const verticalThreshold = STANDABLE_VERTICAL_THRESHOLD_PX[s.type]
        || STANDABLE_VERTICAL_THRESHOLD_PX.window;
      const horizontalMargin = STANDABLE_HORIZONTAL_MARGIN_PX[s.type]
        || STANDABLE_HORIZONTAL_MARGIN_PX.window;
      const footDistanceY = aikomateFootY - s.topY;
      const liftPx = geometry.standLift(s.type);
      const remainingPx = remainingFootMagnetPx(aikomateFootY, s.topY, liftPx);
      const inHorizontalRange = aikomateX >= s.leftX - horizontalMargin
        && aikomateX <= s.rightX + horizontalMargin;
      // Dock stand: allow approach from farther above than the sole-contact magnet.
      const captureAbovePx = isTaskbar
        ? verticalThreshold
        : FOOT_MAGNET_CAPTURE_ABOVE_PX;

      if (viewerSeatBounds) {
        if (!isTaskbar) {
          if (s.topY < viewerSeatBounds.top || s.topY > viewerSeatBounds.bottom) continue;
        }
        if (aikomateX < viewerSeatBounds.left || aikomateX > viewerSeatBounds.right) continue;
      }

      if (
        aikomateX < s.leftX - horizontalMargin
        || aikomateX > s.rightX + horizontalMargin
      ) continue;

      if (runtime?.isStandingOnSurface) {
        if (shouldReleaseFootMagnet({
          remainingPx,
          captured: true,
          inHorizontalRange,
        })) continue;
      } else if (!shouldCaptureFootMagnet({
        remainingPx,
        captured: false,
        inHorizontalRange,
        captureAbovePx,
      })) {
        continue;
      }

      // Entering stand requires both feet near the edge (not one mid-stride).
      if (!runtime?.isStandingOnSurface && !geometry.feetNear(s, verticalThreshold, horizontalMargin)) {
        continue;
      }

      const horizontalOverflow =
        aikomateX < s.leftX ? (s.leftX - aikomateX)
          : aikomateX > s.rightX ? (aikomateX - s.rightX)
            : 0;

      const score = Math.abs(footDistanceY) + horizontalOverflow * 0.25;
      if (!bestMatch || score < bestMatch.score) {
        bestMatch = {
          surface: s,
          seatY: s.topY,
          aikomateX,
          aikomateY: aikomateFootY,
          signedVDistance: footDistanceY,
          score,
        };
      }
    }

    return bestMatch;
  }

  function standKey(match) {
    const surface = match?.surface;
    if (!surface) return null;
    return [
      surface.type,
      surface.displayId,
      surface.side,
      surface.title,
      surface.topY,
      surface.leftX,
      surface.rightX,
    ].join("|");
  }

  function retain(kind, nextMatch) {
    const { runtime, dragging } = getContext();
    const field = kind === 'sit' ? 'sitSnapMatch' : 'standSnapMatch';
    const lost = kind === 'sit' ? 'sitSnapLostFrames' : 'standSnapLostFrames';
    if (!runtime || dragging) {
      if (runtime) { runtime[field] = nextMatch || null; runtime[lost] = 0; }
      return nextMatch;
    }
    if (nextMatch) {
      runtime[field] = refresh(nextMatch) || nextMatch;
      runtime[lost] = 0;
      return runtime[field];
    }
    const retained = runtime[field];
    if (!retained || (kind === 'stand' && !runtime.isStandingOnSurface)) return null;
    const live = refresh(retained);
    if (!live) {
      runtime[field] = null; runtime[lost] = 0;
      markSupportLost(runtime, `${kind}-surface-gone`);
      return null;
    }
    if (kind === 'sit' ? nearSeat(live) : nearStand(live)) {
      if (kind === 'stand' && nearHipSeat(live.surface) && !(runtime.standFromFall && isSitDisabled())) {
        runtime[field] = null; runtime[lost] = 0;
        return null;
      }
      runtime[lost] = 0; runtime[field] = live;
      return live;
    }
    runtime[lost] = (Number(runtime[lost]) || 0) + 1;
    if (runtime[lost] > SURFACE_LOST_GRACE_SCANS) {
      runtime[field] = null; runtime[lost] = 0;
      markSupportLost(runtime, `${kind}-left-edge`);
      return null;
    }
    return live;
  }

  return { refresh, findSeat, findStand, seatKey, standKey, nearSeat, nearHipSeat, nearStand,
    retainSeat: match => retain('sit', match), retainStand: match => retain('stand', match) };
}
