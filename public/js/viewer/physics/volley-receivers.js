/** Select the ready room participant closest to predicted contact. An earlier
 * contact wins distance ties; otherwise existing roster order remains stable.
 * The query retains no chosen actor and never changes animation/focus state.
 */
export function createVolleyReceivers({ ball, instances, rally, inRoom, primaryId, legacy, predict }) {
  function select(vx, vy, vz, inFlight) {
    const miss = () => ({ hitsAvatar: false, style: 1, instance: null });
    if (!ball()) return miss();
    let best = miss();
    const candidates = instances.size
      ? [...instances.values()].filter(instance => (
        rally.participantIds.has(instance.id) && rally.readyIds.has(instance.id)
        && instance?.vrm?.scene?.visible && !instance?.runtime?.fall
        && !instance?.dragging && inRoom(instance)
      ))
      : (primaryId() && instances.get(primaryId()) ? [instances.get(primaryId())] : []);
    if (!candidates.length && !instances.size) {
      const source = legacy();
      if (source.vrm) return predict({ vrm: source.vrm, runtime: { body: source.body } }, vx, vy, vz, inFlight);
    }
    for (const instance of candidates) {
      const result = predict(instance, vx, vy, vz, inFlight);
      if (result.hitsAvatar && (!best.hitsAvatar
        || result.contactDistanceSq < best.contactDistanceSq - 1e-6
        || Math.abs(result.contactDistanceSq - best.contactDistanceSq) <= 1e-6
          && result.contactFrame < best.contactFrame)) {
        best = result;
      }
    }
    return best;
  }
  return { select };
}
