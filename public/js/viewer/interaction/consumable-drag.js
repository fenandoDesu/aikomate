import { ease } from '../animation/easing.js';

/** Depth easing and pointer placement for the currently held snack. The shared
 * tween state lets existing throw/handoff/cleanup paths cancel it immediately.
 * Queries resolve the current prop, focused surface and hovered actor each time.
 */
export function createConsumableDrag({ state, object, held, focused, standing, lockedDepth,
  depth, pointer, hovered, move, grabDepth, offerDepth }) {
  function begin() {
    const target = object();
    if (!target) return;
    state.active = true;
    state.from = target.position.z;
    const avatar = focused();
    const lock = lockedDepth(avatar);
    state.to = standing(avatar) && Number.isFinite(lock) ? lock : grabDepth;
    state.time = 0;
    depth.write(target.position.z);
  }

  function tick(delta) {
    if (!state.active || !held()) return;
    const target = object();
    if (!target) return;
    state.time += delta;
    const fraction = Math.min(state.time / state.duration, 1);
    const eased = ease(fraction, state.ease);
    const value = state.from + (state.to - state.from) * eased;
    depth.write(value);
    target.position.z = value;
    if (fraction >= 1) state.active = false;
  }

  function place() {
    if (!held()) return;
    const target = object();
    if (!target) return;
    const mouse = pointer.read();
    const bounds = pointer.bounds();
    const point = pointer.toWindow(mouse, bounds);
    if (!point) return;
    const avatar = hovered(mouse, bounds);
    if (avatar) {
      const z = Number(avatar.vrm.scene.position.z);
      if (Number.isFinite(z)) {
        state.active = false;
        depth.write(z + (grabDepth - offerDepth));
      }
    }
    target.position.z = depth.read();
    move({ clientX: point.x, clientY: point.y });
  }

  return { begin, tick, place };
}
