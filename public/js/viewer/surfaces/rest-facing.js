import { Vector3 } from 'three';

/** Absolute sleep/forward facing in the requested avatar's synchronous binding.
 * A private scratch vector keeps hip-pivot geometry separate from main's other
 * spatial queries. Rest state remains owned by the supplied runtime.
 */
export function createRestFacing({ read, scope, yaw, markDirty }) {
  const hipWorld = new Vector3();

  function rotate({ model, hips, motion }, delta) {
    if (!model?.scene || !Number.isFinite(delta) || delta === 0) return;
    const root = model.scene;
    root.updateMatrixWorld(true);
    const pivotX = hips ? (hips.getWorldPosition(hipWorld), hipWorld.x) : null;
    const pivotZ = hips ? hipWorld.z : null;
    motion.yaw.duration = 0;
    root.rotation.y += delta;
    if (!Number.isFinite(pivotX) || !Number.isFinite(pivotZ)) return;
    root.updateMatrixWorld(true);
    if (!hips) return;
    hips.getWorldPosition(hipWorld);
    root.position.x += pivotX - hipWorld.x;
    root.position.z += pivotZ - hipWorld.z;
  }

  function set(instance, enabled) {
    const state = instance?.runtime?.autonomousRest;
    if (!state || !instance?.vrm?.scene) return;
    scope(instance, () => {
      const target = enabled ? yaw.sleep(instance.version) : yaw.forward(instance.version);
      const context = read();
      // An absolute target prevents repeated sleep/drag transitions stacking turns.
      rotate(context, yaw.delta(context.model.scene.rotation.y, target));
    });
    state.sleepFacingApplied = Boolean(enabled);
    markDirty(instance);
  }

  return { set };
}
