import { MathUtils, Plane, Raycaster, Vector3 } from 'three';

/** Screen-space prop picking. Overlapping hits choose the nearest projected
 * center; an exact tie keeps volleyball priority. Queries retain no prop.
 */
export function createObjectPicker({ object, volley, consumable, ensureCamera, pointer,
  projectObject, projectPoint, geometry, hitboxScale, minimumRadius }) {
  function near(mouse, target, bounds, forceVolley = false) {
    if (!target) return false;
    ensureCamera();
    const point = pointer(mouse, bounds);
    if (!point) return false;
    const food = !forceVolley && consumable() && target === object();
    const screen = food ? projectPoint(geometry.center()) : projectObject(target);
    if (screen.z < -1 || screen.z > 1) return false;
    const radius = food ? geometry.screenRadius() : forceVolley
      ? Math.max(geometry.sphereRadius(target) * hitboxScale, minimumRadius) : geometry.collisionRadius();
    const dx = point.x - screen.x, dy = point.y - screen.y;
    return dx * dx + dy * dy <= radius * radius;
  }
  function any(mouse, bounds) {
    const ball = volley();
    if (ball && near(mouse, ball, bounds, true)) return true;
    if (!object() || (ball && object() === ball)) return false;
    return near(mouse, object(), bounds);
  }
  function pick(mouse, bounds) {
    const ball = volley(), foodActive = consumable(), food = foodActive ? object() : null;
    const ballHit = Boolean(ball && near(mouse, ball, bounds, true));
    const foodHit = Boolean(food && near(mouse, food, bounds));
    if (ballHit && foodHit) {
      const point = pointer(mouse, bounds);
      if (!point) return null;
      const ballPoint = projectObject(ball), foodPoint = projectPoint(geometry.center());
      return Math.hypot(point.x - ballPoint.x, point.y - ballPoint.y)
        <= Math.hypot(point.x - foodPoint.x, point.y - foodPoint.y)
        ? { kind: 'volley', object: ball } : { kind: 'consumable', object: food };
    }
    if (ballHit) return { kind: 'volley', object: ball };
    if (foodHit) return { kind: 'consumable', object: food };
    if (object() && !foodActive && near(mouse, object(), bounds)) return { kind: 'volley', object: object() };
    return null;
  }
  return { any, pick };
}

/** Ray/plane dragging and rolling own their scratch math, not the prop or
 * renderer. The press/grab/release lifecycle stays with the input owner.
 */
export function createObjectPointerMotion({ object, camera, canvasRect, grab, roll }) {
  const raycaster = new Raycaster(), plane = new Plane(), normal = new Vector3(0, 0, 1);
  const intersection = new Vector3(), axis = new Vector3();
  function move(event) {
    const target = object();
    if (!event || !target) return;
    const rect = canvasRect();
    if (!rect.width || !rect.height) return;
    const x = MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const y = MathUtils.clamp(-((event.clientY - rect.top) / rect.height) * 2 + 1, -1, 1);
    raycaster.setFromCamera({ x, y }, camera());
    plane.set(normal, -target.position.z);
    if (raycaster.ray.intersectPlane(plane, intersection)) {
      target.position.copy(intersection);
      const state = grab();
      if (state.enabled) { target.position.x += state.offset.x; target.position.y += state.offset.y; }
      target.position.z = state.depth;
    }
  }
  function rotate() {
    const target = object(), state = roll();
    if (!target || !state.radius) return;
    const { x, y } = state.velocity, speed = Math.hypot(x, y);
    if (speed < 1e-5) return;
    axis.set(-y, x, 0).normalize();
    target.rotateOnWorldAxis(axis, speed / state.radius);
  }
  return { move, rotate };
}
