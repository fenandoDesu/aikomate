/** One room-confinement owner. Seat/drag policy is supplied by the viewer. */
export function createRoomBounds({ getWalkBounds, getClientRect, projectToPlane, getMode, isExempt,
  getStandY, onXCorrected, verticalInsetPx = 0 }) {
  function verticalBand(instance, depth = null) {
    const rect = getClientRect(instance);
    if (!rect?.width || !rect?.height) return null;
    const z = Number.isFinite(depth) ? depth : Number(instance?.vrm?.scene?.position?.z);
    if (!Number.isFinite(z)) return null;
    const midX = rect.left + rect.width * 0.5;
    // A root may hang below the screen while the hips sit on a dock/taskbar.
    const bottomSlackPx = Math.max(160, Math.round(rect.height * 0.18));
    const top = projectToPlane(midX, rect.top + verticalInsetPx, z);
    const bottom = projectToPlane(midX, rect.bottom - verticalInsetPx + bottomSlackPx, z);
    if (!Number.isFinite(top?.y) || !Number.isFinite(bottom?.y)) return null;
    return { minY: Math.min(top.y, bottom.y), maxY: Math.max(top.y, bottom.y) };
  }

  function contains(instance, position = null) {
    const point = position || instance?.vrm?.scene?.position;
    if (!point) return true;
    const bounds = getWalkBounds(instance);
    if (!Number.isFinite(bounds?.minX) || !Number.isFinite(bounds?.maxX)) return true;
    const epsilon = 0.02;
    if (!(point.x >= bounds.minX - epsilon && point.x <= bounds.maxX + epsilon
      && point.z >= bounds.minZ - epsilon && point.z <= bounds.maxZ + epsilon)) return false;
    const band = verticalBand(instance, point.z);
    return !band || point.y >= band.minY - epsilon && point.y <= band.maxY + epsilon;
  }

  function enforce(instance) {
    if (!instance?.vrm?.scene || getMode() === 'off' || isExempt(instance)) return false;
    const position = instance.vrm.scene.position;
    const bounds = getWalkBounds(instance);
    let moved = false;
    if (Number.isFinite(bounds?.minX) && Number.isFinite(bounds?.maxX)) {
      const x = Math.max(bounds.minX, Math.min(bounds.maxX, position.x));
      if (Math.abs(x - position.x) >= 1e-6) {
        position.x = x;
        instance.offsetX = x;
        onXCorrected(instance, x);
        moved = true;
      }
    }
    const band = verticalBand(instance, position.z);
    // Correct top overflow only. Lifting a low root breaks dock/taskbar seats.
    if (band && band.maxY > band.minY && position.y > band.maxY + 1e-6) {
      position.y = band.maxY;
      instance.offsetY = band.maxY - getStandY();
      moved = true;
    }
    return moved;
  }

  return { verticalBand, contains, enforce };
}
