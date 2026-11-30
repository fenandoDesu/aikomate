/** Screen-space remaining distance before switching from falling to landing. */
export const FALL_LANDING_PX_THRESHOLD = 110;
/** Treat a drop this close to an edge as already on the surface (no fall). */
export const FALL_SKIP_NEAR_SURFACE_PX = 92;
export const FALL_SETTLE_PX = 4;
export const FALL_GRAVITY_WORLD = 6.5;
export const FALL_TERMINAL_WORLD = 8;
export const FALL_DEFAULT_LANDING_DURATION_SEC = 0.85;
export const FALL_HORIZONTAL_MARGIN_PX = 36;
export const FALL_TASKBAR_SCORE_PENALTY = 8;

export function surfaceOverlapsX(footGlobalX, surface, horizontalMargin = FALL_HORIZONTAL_MARGIN_PX) {
  const x = Number(footGlobalX);
  const left = Number(surface?.leftX);
  const right = Number(surface?.rightX);
  if (![x, left, right].every(Number.isFinite)) return false;
  return x >= left - horizontalMargin && x <= right + horizontalMargin;
}

/** Positive when the foot is above the surface (screen Y grows downward). */
export function remainingFallPx(footGlobalY, surfaceTopY, liftPx = 0) {
  const footY = Number(footGlobalY);
  const topY = Number(surfaceTopY);
  if (![footY, topY].every(Number.isFinite)) return null;
  return topY - Number(liftPx || 0) - footY;
}

/**
 * Closest surface below the feet at this X. Window tops beat the dock when
 * remaining distances are similar. If nothing overlaps, use fallbackTaskbar.
 */
export function pickFallLandingSurface({
  footGlobalX,
  footGlobalY,
  surfaces = [],
  fallbackTaskbar = null,
  horizontalMargin = FALL_HORIZONTAL_MARGIN_PX,
  taskbarPenalty = FALL_TASKBAR_SCORE_PENALTY,
} = {}) {
  const below = [];
  for (const surface of surfaces) {
    if (!surface || !Number.isFinite(Number(surface.topY))) continue;
    if (!surfaceOverlapsX(footGlobalX, surface, horizontalMargin)) continue;
    const remaining = remainingFallPx(footGlobalY, surface.topY, 0);
    if (!(remaining > 0)) continue;
    const score = remaining + (surface.type === "taskbar" ? taskbarPenalty : 0);
    below.push({ surface, score });
  }
  below.sort((a, b) => a.score - b.score);
  if (below.length) return below[0].surface;

  if (fallbackTaskbar && Number.isFinite(Number(fallbackTaskbar.topY))) {
    return fallbackTaskbar;
  }

  const docks = surfaces.filter((s) => s?.type === "taskbar" && Number.isFinite(Number(s.topY)));
  if (!docks.length) return null;
  docks.sort((a, b) => Math.abs(Number(a.topY) - Number(footGlobalY)) - Math.abs(Number(b.topY) - Number(footGlobalY)));
  return docks[0];
}

export function shouldSkipFallForNearbySurface(remainingPx, nearPx = FALL_SKIP_NEAR_SURFACE_PX) {
  if (!Number.isFinite(remainingPx)) return false;
  return remainingPx <= nearPx;
}

export function shouldStartLandingClip({
  remainingPx,
  velocityWorld,
  worldPerPx,
  landingDurationSec = FALL_DEFAULT_LANDING_DURATION_SEC,
  landingPxThreshold = FALL_LANDING_PX_THRESHOLD,
} = {}) {
  if (!Number.isFinite(remainingPx) || remainingPx <= 0) return true;
  if (remainingPx <= landingPxThreshold) return true;
  const duration = Number(landingDurationSec);
  const pxPerSec = Number.isFinite(worldPerPx) && worldPerPx > 1e-8 && Number.isFinite(velocityWorld)
    ? Math.abs(velocityWorld) / worldPerPx
    : 0;
  if (duration > 0 && pxPerSec > 0) {
    return remainingPx / pxPerSec <= duration;
  }
  return false;
}

/**
 * Clamp fall motion once inside the capture band. Taskbar used to hard-stop from
 * any height (felt like tunneling then snapping back). Both ledges clamp only
 * near contact; plant uses the same band so we do not pause mid-air and then fall through.
 */
export function shouldHardStopFallOnSurface(surface, remainingPx, {
  windowCaptureAbovePx = 4,
  taskbarCaptureAbovePx = FALL_LANDING_PX_THRESHOLD,
} = {}) {
  if (!surface || !Number.isFinite(Number(remainingPx))) return false;
  const remaining = Number(remainingPx);
  if (surface.type === "taskbar") {
    return remaining <= taskbarCaptureAbovePx;
  }
  if (surface.type === "window") {
    return remaining <= windowCaptureAbovePx;
  }
  return remaining <= windowCaptureAbovePx;
}

/** Feet already passed through a ledge without planting — retarget below. */
export function hasFallenThroughSurface(remainingPx, belowPx = 48) {
  return Number.isFinite(Number(remainingPx)) && Number(remainingPx) < -Math.abs(Number(belowPx) || 0);
}

/**
 * How a fall ends on contact.
 * Tab tops and dock / taskbar both roll 50/50 sit vs landing.vrma → stand.
 */
export function chooseFallLandingMode(surfaceType, random = Math.random) {
  const roll = typeof random === "function" ? random() : Number(random);
  return roll < 0.5 ? "sit" : "stand";
}

export function stepFallVelocity(vy, dt, gravity = FALL_GRAVITY_WORLD, terminal = FALL_TERMINAL_WORLD) {
  const next = Number(vy) + gravity * Math.max(0, Number(dt) || 0);
  if (!Number.isFinite(next)) return 0;
  return Math.min(terminal, Math.max(0, next));
}

export function clampFallStepToRemaining(worldDelta, step) {
  if (!Number.isFinite(worldDelta) || !Number.isFinite(step)) return 0;
  if (Math.abs(worldDelta) <= Math.abs(step)) return worldDelta;
  return Math.sign(worldDelta) * Math.abs(step);
}
