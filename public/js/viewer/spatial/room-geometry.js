const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Project CSS display edges at the object's world depth, never its NDC depth. */
export function createRoomGeometry({ projectToPlane, getStaticWalkBounds, getCameraBounds,
  walkInsetPx = 0, physicsInsetPx = 0, fallbackInsetPx = 12 }) {
  function walkBounds(rect, depth = null) {
    const bounds = getStaticWalkBounds();
    if (!rect?.width || !rect?.height) return bounds;
    const midY = rect.top + rect.height * 0.55;
    const z = Number.isFinite(depth) ? clamp(depth, bounds.minZ, bounds.maxZ) : 0;
    const left = projectToPlane(rect.left + walkInsetPx, midY, z);
    const right = projectToPlane(rect.right - walkInsetPx, midY, z);
    if (!Number.isFinite(left?.x) || !Number.isFinite(right?.x)) return bounds;
    const minX = Math.min(left.x, right.x), maxX = Math.max(left.x, right.x);
    return maxX > minX ? { minX, maxX, minZ: bounds.minZ, maxZ: bounds.maxZ } : bounds;
  }

  function cornerBounds(rect, depth = 0) {
    if (!rect) return getCameraBounds(depth);
    const corners = [
      projectToPlane(rect.left + fallbackInsetPx, rect.top + fallbackInsetPx, depth),
      projectToPlane(rect.right - fallbackInsetPx, rect.top + fallbackInsetPx, depth),
      projectToPlane(rect.left + fallbackInsetPx, rect.bottom - fallbackInsetPx, depth),
      projectToPlane(rect.right - fallbackInsetPx, rect.bottom - fallbackInsetPx, depth),
    ].filter(Boolean);
    if (corners.length < 2) return getCameraBounds(depth);
    return { left: Math.min(...corners.map(point => point.x)), right: Math.max(...corners.map(point => point.x)),
      top: Math.max(...corners.map(point => point.y)), bottom: Math.min(...corners.map(point => point.y)) };
  }

  function edgeBounds(rect, depth, screenClientX, fallback) {
    if (!rect?.width || !rect?.height) return fallback();
    const left = rect.left + physicsInsetPx, right = rect.right - physicsInsetPx;
    const top = rect.top + physicsInsetPx, bottom = rect.bottom - physicsInsetPx;
    // Y must be sampled at the ball's X for perspective cameras: using the
    // centerline can put the floor below the visible display near an edge.
    const x = Number.isFinite(screenClientX) ? clamp(screenClientX, left, right) : (left + right) * 0.5;
    const y = (top + bottom) * 0.5;
    const bottomPoint = projectToPlane(x, bottom, depth), topPoint = projectToPlane(x, top, depth);
    const leftPoint = projectToPlane(left, y, depth), rightPoint = projectToPlane(right, y, depth);
    if (!bottomPoint || !topPoint || !leftPoint || !rightPoint) return fallback();
    return { left: Math.min(leftPoint.x, rightPoint.x), right: Math.max(leftPoint.x, rightPoint.x),
      top: Math.max(topPoint.y, bottomPoint.y), bottom: Math.min(topPoint.y, bottomPoint.y) };
  }

  function physicsBounds(rect, depth, screenClientX = null) {
    return edgeBounds(rect, depth, screenClientX,
      () => !rect?.width || !rect?.height ? getCameraBounds(depth) : cornerBounds(rect, depth));
  }

  function viewportBounds(rect, depth, screenClientX = null) {
    // Without a usable ray/plane intersection, retain the original safe box.
    return edgeBounds(rect, depth, screenClientX, () => ({ left: -1, right: 1, top: 1, bottom: -1 }));
  }

  return { walkBounds, cornerBounds, physicsBounds, viewportBounds };
}
