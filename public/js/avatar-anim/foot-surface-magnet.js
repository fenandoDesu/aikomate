import { remainingFallPx } from "./surface-fall.js";

/** Slightly above the plane still counts as hitting the magnet. */
export const FOOT_MAGNET_CAPTURE_ABOVE_PX = 4;
/** Small penetration still belongs to this magnet; farther below is a miss. */
export const FOOT_MAGNET_CAPTURE_BELOW_PX = 48;
/** Dragged this far above the plane → magnet releases. */
export const FOOT_MAGNET_RELEASE_ABOVE_PX = 140;
/** Skip sub-pixel projection noise; anything larger hard-snaps. */
export const FOOT_MAGNET_ALIGN_EPS_PX = 0.75;
export const FOOT_MAGNET_ALIGN_EPS_WORLD = 1e-5;

/**
 * Screen-space remaining to the visual sole line (positive = feet still above).
 * `remainingFallPx` already uses this sign.
 */
export function remainingFootMagnetPx(footGlobalY, surfaceTopY, liftPx = 0) {
  return remainingFallPx(footGlobalY, surfaceTopY, liftPx);
}

/**
 * One-way magnet: no pull from far above. Capture only when the feet are at
 * the plane or have just passed through it.
 */
export function shouldCaptureFootMagnet({
  remainingPx,
  captured = false,
  inHorizontalRange = true,
  captureAbovePx = FOOT_MAGNET_CAPTURE_ABOVE_PX,
  captureBelowPx = FOOT_MAGNET_CAPTURE_BELOW_PX,
} = {}) {
  if (!inHorizontalRange || !Number.isFinite(Number(remainingPx))) return false;
  if (captured) return true;
  const remaining = Number(remainingPx);
  return remaining <= captureAbovePx && remaining >= -captureBelowPx;
}

/** Release when the feet leave horizontal reach or are dragged far above. */
export function shouldReleaseFootMagnet({
  remainingPx,
  captured = false,
  inHorizontalRange = true,
  releaseAbovePx = FOOT_MAGNET_RELEASE_ABOVE_PX,
} = {}) {
  if (!captured) return false;
  if (!inHorizontalRange) return true;
  if (!Number.isFinite(Number(remainingPx))) return true;
  return Number(remainingPx) > releaseAbovePx;
}

/**
 * Full snap to the plane — never an ease that overshoots then creeps back.
 * Returns 0 when already aligned.
 */
export function footMagnetSnapDelta(worldDeltaY, {
  eps = FOOT_MAGNET_ALIGN_EPS_WORLD,
} = {}) {
  const delta = Number(worldDeltaY);
  if (!Number.isFinite(delta)) return 0;
  if (Math.abs(delta) <= eps) return 0;
  return delta;
}

/** True when a fall step would hit or pass the magnet this frame. */
export function shouldSnapFallToMagnet(remainingPx, captureAbovePx = FOOT_MAGNET_CAPTURE_ABOVE_PX) {
  if (!Number.isFinite(Number(remainingPx))) return false;
  return Number(remainingPx) <= captureAbovePx;
}
