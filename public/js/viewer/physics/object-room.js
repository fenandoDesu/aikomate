import { Vector3, MathUtils } from 'three';

/** Resolve the active prop's monitor and sample its walls at world depth.
 * Geometry and bindings stay live: a discarded/replaced prop must not leave
 * the next object using its old box, monitor, or screen position.
 */
export function createPhysicsObjectRoom({ object, ready, roomId, multiMonitor, consumable,
  setHomeDisplay, box, project, canvasRect, displays, geometry, insetPx = 0 }) {
  const center = new Vector3();
  function display() {
    if (!multiMonitor()) return null;
    return displays.byId(roomId()) || displays.primary();
  }
  function selectedDisplay() { return multiMonitor() ? display() : displays.primary(); }
  function bounds(depth = 0, screenX = null) {
    const target = selectedDisplay();
    return target
      ? geometry.physicsBounds(displays.rect(target), depth, screenX)
      : geometry.viewportBounds(canvasRect(), depth, screenX);
  }
  function clientPoint() {
    if (!object() || !ready()) return null;
    box().getCenter(center);
    const rect = canvasRect(), point = project(center);
    return { x: (rect?.left ?? 0) + point.x, y: (rect?.top ?? 0) + point.y };
  }
  function screenX() {
    const point = clientPoint();
    if (!point) return null;
    const target = selectedDisplay(), rect = target ? displays.rect(target) : canvasRect();
    if (!rect?.width) return point.x;
    return MathUtils.clamp(point.x, rect.left + insetPx, rect.right - insetPx);
  }
  function viewBounds() {
    box().getCenter(center);
    // Projection Z is normalized device depth; physics needs world-space Z.
    const depth = Number.isFinite(center.z) ? center.z
      : (Number.isFinite(object()?.position?.z) ? object().position.z : 0);
    let x = null;
    if (object()) {
      x = screenX();
      if (multiMonitor() && consumable()) {
        const target = display();
        if (target) setHomeDisplay(target.id);
      }
    }
    return bounds(depth, x);
  }
  return { display, bounds, clientPoint, screenX, viewBounds };
}
