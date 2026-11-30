/**
 * Taskbar sit_corner assist points: per-display insets from the lateral screen
 * bounds. Near or past these points, hips snap to the point and use sit_corner;
 * mid-taskbar sits remain allowed between the assist points.
 */

export const SIT_CORNER_ASSIST_STORAGE_KEY = "sit-corner.v1";

/** Default inward offset from each display's left/right edge (global px). */
export const DEFAULT_SIT_CORNER_INSET_PX = 88;

/** Approach from center: start corner assist within this reach of the point. */
export const SIT_CORNER_CAPTURE_RADIUS_PX = 56;

/** Clamp editable insets so markers stay on-screen and usable. */
export const SIT_CORNER_INSET_MIN_PX = 24;
export const SIT_CORNER_INSET_MAX_PX = 240;

export function clampSitCornerInsetPx(value, fallback = DEFAULT_SIT_CORNER_INSET_PX) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(SIT_CORNER_INSET_MAX_PX, Math.max(SIT_CORNER_INSET_MIN_PX, Math.round(n)));
}

/**
 * @param {unknown} raw
 * @returns {{ defaultLeftInsetPx: number, defaultRightInsetPx: number, byDisplayId: Record<string, { leftInsetPx: number, rightInsetPx: number }> }}
 */
export function sanitizeSitCornerAssistSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const byDisplayId = {};
  const rawMap = src.byDisplayId && typeof src.byDisplayId === "object" ? src.byDisplayId : {};
  for (const [id, entry] of Object.entries(rawMap)) {
    if (id == null || id === "") continue;
    const row = entry && typeof entry === "object" ? entry : {};
    byDisplayId[String(id)] = {
      leftInsetPx: clampSitCornerInsetPx(row.leftInsetPx, DEFAULT_SIT_CORNER_INSET_PX),
      rightInsetPx: clampSitCornerInsetPx(row.rightInsetPx, DEFAULT_SIT_CORNER_INSET_PX),
    };
  }
  return {
    defaultLeftInsetPx: clampSitCornerInsetPx(src.defaultLeftInsetPx, DEFAULT_SIT_CORNER_INSET_PX),
    defaultRightInsetPx: clampSitCornerInsetPx(src.defaultRightInsetPx, DEFAULT_SIT_CORNER_INSET_PX),
    byDisplayId,
  };
}

export function loadSitCornerAssistSettings() {
  try {
    const raw = globalThis.localStorage?.getItem?.(SIT_CORNER_ASSIST_STORAGE_KEY);
    if (!raw) return sanitizeSitCornerAssistSettings(null);
    return sanitizeSitCornerAssistSettings(JSON.parse(raw));
  } catch {
    return sanitizeSitCornerAssistSettings(null);
  }
}

export function persistSitCornerAssistSettings(raw) {
  const next = sanitizeSitCornerAssistSettings(raw);
  try {
    globalThis.localStorage?.setItem?.(SIT_CORNER_ASSIST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota / private-mode failures; runtime still uses `next`.
  }
  return next;
}

export function getSitCornerInsetsForDisplay(settings, displayId) {
  const safe = sanitizeSitCornerAssistSettings(settings);
  const key = displayId == null ? null : String(displayId);
  const row = key != null ? safe.byDisplayId[key] : null;
  return {
    leftInsetPx: row?.leftInsetPx ?? safe.defaultLeftInsetPx,
    rightInsetPx: row?.rightInsetPx ?? safe.defaultRightInsetPx,
  };
}

/**
 * Global desktop X for a corner seat: screen edge + inward inset.
 * Left: bounds.x + leftInset. Right: bounds.x + bounds.width - rightInset.
 */
export function resolveCornerSitGlobalX(bounds, side, insetPx = DEFAULT_SIT_CORNER_INSET_PX) {
  const x = Number(bounds?.x);
  const width = Number(bounds?.width);
  const inset = clampSitCornerInsetPx(insetPx);
  if (![x, width].every(Number.isFinite) || width <= 0) return null;
  if (side === "right") return x + width - inset;
  return x + inset;
}

/**
 * Decide whether hips should use sit_corner on a bottom taskbar, and where.
 * Past the assist point toward the wall still maps to that same point (last seat).
 *
 * @returns {{ cornerSide: "left"|"right", assistGlobalX: number, pastEnd: boolean } | null}
 */
export function resolveTaskbarCornerSeat({
  hipGlobalX,
  displayBounds,
  insets,
  captureRadiusPx = SIT_CORNER_CAPTURE_RADIUS_PX,
} = {}) {
  if (!Number.isFinite(Number(hipGlobalX)) || !displayBounds) return null;
  const leftInset = clampSitCornerInsetPx(insets?.leftInsetPx);
  const rightInset = clampSitCornerInsetPx(insets?.rightInsetPx);
  const leftX = resolveCornerSitGlobalX(displayBounds, "left", leftInset);
  const rightX = resolveCornerSitGlobalX(displayBounds, "right", rightInset);
  if (!Number.isFinite(leftX) || !Number.isFinite(rightX) || leftX >= rightX) return null;

  const capture = Math.max(0, Number(captureRadiusPx) || 0);
  const hipX = Number(hipGlobalX);

  if (hipX <= leftX + capture) {
    return {
      cornerSide: "left",
      assistGlobalX: leftX,
      pastEnd: hipX < leftX,
    };
  }
  if (hipX >= rightX - capture) {
    return {
      cornerSide: "right",
      assistGlobalX: rightX,
      pastEnd: hipX > rightX,
    };
  }
  return null;
}

/**
 * Horizontal range for a non-corner taskbar sit: between the two assist points,
 * outside the capture bands. Past either point is corner-only.
 */
export function isTaskbarMidSitRange(hipGlobalX, leftAssistX, rightAssistX, captureRadiusPx = SIT_CORNER_CAPTURE_RADIUS_PX) {
  if (![hipGlobalX, leftAssistX, rightAssistX].every(Number.isFinite)) return false;
  const capture = Math.max(0, Number(captureRadiusPx) || 0);
  return hipGlobalX > leftAssistX + capture && hipGlobalX < rightAssistX - capture;
}
