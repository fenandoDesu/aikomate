import { normalizeWheelDelta, normalizeAvatarWheelDelta } from './avatar-depth.js';
import { MIN_MOMENTUM_SPEED } from '../physics/ball-release.js';

const MAX_MOMENTUM_STALE_MS = 1000;

/** Pointer gestures for held props and avatar depth. Motion belongs to this
 * input session; scene adapters retain prop placement and throw physics.
 * Construction is inert so listeners can be attached at the viewer's input stage.
 */
export function createHeldObjectInput({ target, pointer, blocked, pick, physics,
  consumable, volley, depth, avatar, viewportHeight, depthSensitivity,
  now = () => performance.now() }) {
  const lastMouse = { x: 0, y: 0 };
  const velocity = { x: 0, y: 0 };
  const momentum = { x: 0, y: 0 };
  let moveTime = 0;
  let flickTime = 0;
  let attached = false;
  let disposed = false;

  function clearMomentum({ resetTime = false } = {}) {
    momentum.x = momentum.y = 0;
    if (resetTime) flickTime = 0;
  }

  function setMomentum(value, time) {
    momentum.x = value.x;
    momentum.y = value.y;
    flickTime = time;
  }

  function down(event) {
    if (disposed || blocked(event)) return;
    pointer.update(event);
    const mouse = pointer.read();
    const hit = pick(mouse, pointer.bounds());
    if (hit?.kind === 'consumable') {
      physics.hold();
      consumable.prepare(event);
      moveTime = now();
      consumable.easeDepth();
    } else if (hit?.kind === 'volley') {
      volley.prepare();
      clearMomentum({ resetTime: true });
      velocity.x = velocity.y = 0;
      moveTime = now();
      physics.hold();
      volley.place();
      depth.resetWheel();
      depth.refresh();
      volley.start();
    } else return;
    lastMouse.x = mouse.x;
    lastMouse.y = mouse.y;
  }

  function move(event) {
    if (disposed) return;
    pointer.update(event);
    if (!physics.read().grabbed) return;
    const mouse = pointer.read();
    const time = now();
    const elapsed = moveTime ? time - moveTime : 16;
    velocity.x = elapsed > 0 ? (mouse.x - lastMouse.x) / elapsed : 0;
    velocity.y = elapsed > 0 ? (mouse.y - lastMouse.y) / elapsed : 0;
    lastMouse.x = mouse.x;
    lastMouse.y = mouse.y;
    moveTime = time;
    if (Math.hypot(velocity.x, velocity.y) >= MIN_MOMENTUM_SPEED) {
      setMomentum(velocity, time);
    } else if (flickTime && time - flickTime > MAX_MOMENTUM_STALE_MS) {
      clearMomentum({ resetTime: true });
    }
    if (consumable.grabActive()) consumable.move();
    else volley.move(event);
  }

  function wheel(event) {
    if (disposed) return;
    const state = physics.read();
    if (state.grabbed && state.object) {
      if (consumable.physicsActive()) consumable.release(now());
      else depth.addWheel(event);
      event.preventDefault();
      return;
    }
    const height = viewportHeight();
    if (!normalizeWheelDelta(event, height) || state.grabbed) return;
    const instance = avatar.dragged();
    if (!instance) return;
    avatar.adjustDepth(instance, normalizeAvatarWheelDelta(event, height) * depthSensitivity);
    event.preventDefault();
  }

  function up(event) {
    if (disposed || (event.button != null && event.button !== 0)) return;
    pointer.update(event);
    if (!physics.read().grabbed) return;
    if (consumable.grabActive()) {
      consumable.release(now());
      return;
    }
    const time = now();
    const intent = depth.releaseIntent(time);
    depth.resetWheel();
    volley.release(intent.velocity, time, intent.assisted);
  }

  const listeners = [
    ['mousedown', down], ['mousemove', move], ['wheel', wheel, { passive: false }],
    ['mouseup', up], ['pointerup', up],
  ];
  return {
    // Return copies so readers cannot accidentally change the next throw.
    snapshot: () => ({ velocity: { ...velocity }, momentum: { ...momentum }, moveTime, flickTime }),
    clearMomentum, setMomentum,
    attach() {
      if (attached || disposed) return;
      attached = true;
      for (const [name, listener, options] of listeners) target.addEventListener(name, listener, options);
    },
    dispose() {
      disposed = true;
      if (!attached) return;
      attached = false;
      for (const [name, listener, options] of listeners) target.removeEventListener(name, listener, options);
    },
  };
}
