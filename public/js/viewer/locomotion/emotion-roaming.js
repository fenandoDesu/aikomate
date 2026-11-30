/** Drive authored walking/running emotions through the shared movement owner.
 * State readers resolve the bound avatar on each call. Target geometry and
 * movement/clip lifetime remain with their existing controllers.
 */
export function createEmotionRoaming({ model, walking, pickTarget, setReason, expression, move }) {
  function pick() {
    if (!model()) return;
    walking().keepUserZ = true;
    const target = pickTarget();
    if (!target) return false;
    Object.assign(walking(), { targetX: target.x, targetY: target.y, targetZ: target.z });
    setReason('emotion-roam');
    return true;
  }

  function tick(avatar, time, body, delta, style) {
    if (!avatar) return;
    expression('normal', time);
    if (!Number.isFinite(walking().targetX) || !Number.isFinite(walking().targetZ)) {
      if (!pick()) return;
    }
    const status = move(time, delta, body, walking().targetX, walking().targetZ, {
      gait: style === 2 ? 'run' : 'walk',
      faceCameraOnArrive: false,
      allowYawPitch: true,
    });
    if (status === 'done') pick();
  }

  return { pick, tick };
}
