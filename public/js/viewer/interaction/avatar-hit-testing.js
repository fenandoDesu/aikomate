/** Test an animated screen-space bone rectangle, including its rotated edges. */
export function containsBonePoint(point, meta) {
  const dx = point.x - meta.screen.x;
  const dy = point.y - meta.screen.y;
  const right = dx * meta.axisScreenRightDir.x + dy * meta.axisScreenRightDir.y;
  const up = dx * meta.axisScreenUpDir.x + dy * meta.axisScreenUpDir.y;
  return Math.abs(right) <= meta.halfWidthPx && Math.abs(up) <= meta.halfHeightPx;
}

/** Animated hit queries use the current avatar binding. Native cursor queries
 * clamp to the canvas; explicit DOM press points retain their exact coordinates.
 * Picking can suppress petting without disabling the hit test itself.
 */
export function createAvatarHitTesting({ toWindow, canvasRect, canvasSize, ensureCamera,
  names, metadata, petting }) {
  function canvasPoint(mouse, bounds) {
    if (!mouse) return null;
    const point = toWindow(mouse, bounds);
    if (!point) return null;
    const rect = canvasRect();
    const size = canvasSize();
    const width = size?.width ?? rect?.width ?? 0;
    const height = size?.height ?? rect?.height ?? 0;
    const x = point.x - (rect?.left ?? 0);
    const y = point.y - (rect?.top ?? 0);
    if (width <= 0 || height <= 0) return { x, y };
    return { x: Math.max(0, Math.min(width, x)), y: Math.max(0, Math.min(height, y)) };
  }

  function near(mouse, body, bounds, pressPoint = null) {
    if (!body) return false;
    ensureCamera();
    const rect = pressPoint ? canvasRect() : null;
    const point = pressPoint
      ? { x: pressPoint.x - (rect?.left ?? 0), y: pressPoint.y - (rect?.top ?? 0) }
      : canvasPoint(mouse, bounds);
    if (!point) return false;
    for (const name of names) {
      const meta = metadata(name);
      if (!meta || !containsBonePoint(point, meta)) continue;
      const mayPet = !petting.suppressed() && !petting.blocked();
      if (name === 'head' && mayPet) petting.hit(point);
      return true;
    }
    if (!petting.suppressed()) petting.clear();
    return false;
  }

  return { canvasPoint, near };
}
