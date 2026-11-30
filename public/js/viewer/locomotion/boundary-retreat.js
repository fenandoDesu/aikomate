/** Complete an edge retreat and keep idle roaming away from its danger edge.
 * State stays in the active avatar's bound locomotion view. Root/drag-pin writes
 * and persistence remain scene capabilities and are sampled after each callback.
 */
export function createBoundaryRetreat({
  rig,
  locomotion,
  instances,
  activeId,
  primaryId,
  clearDragPin,
  resetSway,
  persist,
  cooldownMs,
  suppressIdleMs,
  now = () => performance.now(),
}) {
  function finish(at = now()) {
    locomotion.retreatActive = false;
    locomotion.retreatCooldownUntil = at + cooldownMs;
    locomotion.idleNextCheck = Math.max(
      locomotion.idleNextCheck,
      at + suppressIdleMs,
    );
    if (locomotion.avoidUntil < locomotion.idleNextCheck)
      locomotion.avoidUntil = locomotion.idleNextCheck;
    // The destination becomes home; a stale drag pin/sway origin would snap back.
    clearDragPin();
    resetSway(rig.model);
    const inst = activeId()
      ? instances.get(activeId())
      : primaryId()
        ? instances.get(primaryId())
        : null;
    if (inst?.vrm?.scene) persist(inst);
  }

  function allowsTarget(tx, tz) {
    if (!rig.model) return false;
    const pos = rig.model.scene.position;
    const moveX = tx - pos.x;
    const moveZ = tz - pos.z;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen < 1e-5) return false;
    if (
      now() < locomotion.avoidUntil &&
      (Math.abs(locomotion.avoidX) > 1e-5 || Math.abs(locomotion.avoidZ) > 1e-5)
    ) {
      const outwardDot =
        (moveX * locomotion.avoidX + moveZ * locomotion.avoidZ) / moveLen;
      if (outwardDot > 0.25) return false;
    }
    return true;
  }
  return { finish, allowsTarget };
}
