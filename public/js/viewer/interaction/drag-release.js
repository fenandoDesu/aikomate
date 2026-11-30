import { Vector3 } from 'three';

const HIP_LOCK_MS = 550;

/** Keep a dropped avatar's hips steady while its pose settles. The pin lives
 * on the avatar runtime, so switching the bound avatar cannot transfer it.
 * This owner starts no timer: the pose loop expires the pin on its next tick.
 */
export function createDragReleaseLock({ avatars, ids, hips, blocked, now }) {
  const hipWorld = new Vector3();
  function instanceFor(explicit, includeDrag, includePrimary) {
    if (explicit) return explicit;
    const { drag, active, primary } = ids();
    return (includeDrag && drag ? avatars().get(drag) : null)
      || (active ? avatars().get(active) : null)
      || (includePrimary && primary ? avatars().get(primary) : null);
  }
  function capture(explicit = null) {
    const instance = instanceFor(explicit, true, false);
    const bone = hips();
    if (!instance?.runtime || !instance.vrm || !bone) {
      if (instance?.runtime) instance.runtime.dragReleaseHipLock = null;
      return;
    }
    instance.vrm.scene.updateMatrixWorld(true);
    bone.getWorldPosition(hipWorld);
    instance.runtime.dragReleaseHipLock = {
      x: hipWorld.x, y: hipWorld.y, z: hipWorld.z, untilMs: now() + HIP_LOCK_MS,
    };
  }
  function clear(explicit = null) {
    const instance = instanceFor(explicit, false, false);
    if (instance?.runtime) instance.runtime.dragReleaseHipLock = null;
  }
  function apply(explicit = null) {
    // Activity owners take precedence over the temporary drop pin.
    if (blocked()) return;
    const instance = instanceFor(explicit, false, true);
    const lock = instance?.runtime?.dragReleaseHipLock;
    const bone = hips();
    if (!lock || !instance?.vrm || !bone) return;
    if (instance.dragging || (ids().drag && ids().drag === instance.id)) return;
    if (instance.runtime?.fall) return;
    if (now() >= lock.untilMs) {
      instance.runtime.dragReleaseHipLock = null;
      return;
    }
    instance.vrm.scene.updateMatrixWorld(true);
    bone.getWorldPosition(hipWorld);
    const dx = lock.x - hipWorld.x, dy = lock.y - hipWorld.y, dz = lock.z - hipWorld.z;
    if (Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5 && Math.abs(dz) < 1e-5) return;
    instance.vrm.scene.position.x += dx;
    instance.vrm.scene.position.y += dy;
    instance.vrm.scene.position.z += dz;
  }
  return { capture, clear, apply };
}
