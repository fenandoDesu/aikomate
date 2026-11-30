/** Stable room-local formation. Walking does not move assigned marks; only a
 * change in visible eligible membership invalidates readiness and placement.
 */
export function createVolleyFormation({ instances, rally, inRoom, walkBounds, release, markDepth }) {
  function sync() {
    const players = [...instances.values()].filter(instance => instance.vrm?.scene?.visible && inRoom(instance))
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const ids = players.map(instance => instance.id);
    if (JSON.stringify(ids) === JSON.stringify(rally.formationIds)) return;
    rally.formationIds = ids;
    rally.marks.clear(); rally.readyIds.clear(); rally.settledIds.clear();
    for (const id of [...rally.participantIds]) {
      if (!ids.includes(id)) { release(id); rally.participantIds.delete(id); }
    }
    if (players.length < 2) return;
    const bounds = players.map(instance => walkBounds(instance));
    const back = Math.max(markDepth, ...bounds.map(bound => bound.minZ));
    const front = Math.max(back, Math.min(-1, ...bounds.map(bound => bound.maxZ)));
    const centerZ = (back + front) / 2, radiusZ = (front - back) / 2;
    const edges = players.flatMap(instance => [walkBounds(instance, back), walkBounds(instance, front)]);
    const left = Math.max(...edges.map(bound => bound.minX));
    const right = Math.max(left, Math.min(...edges.map(bound => bound.maxX)));
    const centerX = (left + right) / 2, radiusX = (right - left) * .42;
    players.forEach((instance, index) => {
      const angle = 2 * Math.PI * index / players.length;
      rally.marks.set(instance.id, { x: centerX + Math.cos(angle) * radiusX,
        z: centerZ + Math.sin(angle) * radiusZ });
    });
  }
  return { sync };
}

/** Scene-wide session idle policy. The timestamp is owned here and sampled
 * by the existing simulation loop; no timer or avatar binding is retained.
 */
export function createVolleyIdleSession({ rally, session, formation, participants,
  held, hovering, clearOwnerRoot, clearBoundAnimation, timeoutMs, now = () => performance.now() }) {
  let lastInteraction = 0;
  function touch() { if (session.active()) lastInteraction = now(); }
  function end() {
    if (!session.active()) return;
    clearOwnerRoot(rally.ownerId);
    session.set(false);
    Object.assign(rally, { active: false, phase: 'walk', returnLaunched: false,
      alignYawToForward: false, settledAtMark: false, targetY: null, approachY: null });
    participants.release();
    rally.ownerId = null;
    clearBoundAnimation();
  }
  function tick() {
    if (!session.active()) return;
    formation.sync(); participants.start();
    const at = now();
    if (held()) { lastInteraction = at; return; }
    if (hovering()) lastInteraction = at;
    if (at - lastInteraction >= timeoutMs) end();
  }
  return { touch, end, tick };
}
