import { FACE_TURN_PHASE as PHASE, resetFaceTurnState } from '../runtime/face-turn-state.js';

const rounded = value => Number.isFinite(value) ? Number(value.toFixed(3)) : null;

/** Turn phase/claim transitions; geometry and authored clip timing keep their own owners. */
export function createRootLockedTurn({ read, root, forwardYaw, yawDelta, stopClip,
  clearClip, stopWalking, swayOrigin, claim, release, recovery, cooldown,
  idlePose, seated, timeline, settleSeconds, minYaw, now = () => performance.now(), log = () => {} }) {
  const active = state => state.phase === PHASE.SETTLE || state.phase === PHASE.TURN;
  function locked() {
    const { state } = read();
    return Boolean(state.pinnedBase) || state.phase !== PHASE.IDLE;
  }

  function finish(explicitYaw = null) {
    const { model, state } = read();
    const hadTurn = state.phase !== PHASE.IDLE || state.pinnedBase;
    const target = Number.isFinite(explicitYaw) ? explicitYaw
      : Number.isFinite(state.targetYaw) ? state.targetYaw : forwardYaw();
    if (hadTurn && model && Number.isFinite(target)) model.scene.rotation.y = target;
    if (hadTurn && Number.isFinite(state.pinnedBase?.pivotX) && Number.isFinite(state.pinnedBase?.pivotZ)) root.enforce();
    const pinX = state.pinnedBase?.x, pinZ = state.pinnedBase?.z;
    const x = model?.scene?.position.x, y = model?.scene?.position.y, z = model?.scene?.position.z;
    // Mutate the bound runtime's turn object; replacing it breaks saved bindings.
    resetFaceTurnState(state);
    if (hadTurn && model && [x, y, z].every(Number.isFinite)) {
      if (model.scene && Number.isFinite(target)) model.scene.rotation.y = target;
      root.writeHome(x, y, z);
    }
    const id = read().id;
    if (hadTurn && id) release(id);
    if (!hadTurn) return;
    const at = now();
    stopWalking();
    const walking = read().walking;
    walking.targetX = x; walking.targetZ = z;
    recovery.drag();
    if (recovery.boundaryActive()) recovery.boundary(at);
    cooldown.scheduleIdle(at);
    cooldown.finish(at);
    log('finalize', { targetYaw: rounded(target), pinX: rounded(pinX), pinZ: rounded(pinZ),
      homeX: rounded(x), homeZ: rounded(z), idleCheckIn: Math.round(read().idleNextCheck - at) });
  }

  function queue(targetYaw = null, explicit = null) {
    const { model, state } = read();
    if (!model) return false;
    state.targetYaw = Number.isFinite(targetYaw) ? targetYaw : forwardYaw();
    state.entryPose = root.snapshotPose();
    // Retire active/deferred walking VRMA before the procedural turn takes the body.
    stopClip(); clearClip(); stopWalking();
    if (explicit && [explicit.x, explicit.y, explicit.z].every(Number.isFinite)) {
      state.pinnedBase = { x: explicit.x, y: explicit.y, z: explicit.z };
    } else {
      root.bakeOffsets();
      const { x, y, z } = model.scene.position;
      state.pinnedBase = { x, y, z };
    }
    root.resetOffsets();
    const base = state.pinnedBase;
    model.scene.position.set(base.x, base.y, base.z);
    swayOrigin(base.x, base.z);
    Object.assign(state, { phase: PHASE.SETTLE, settleUntil: read().time + settleSeconds,
      segments: [], segmentIndex: 0, crossfadeFromPose: null, crossfadeUntil: 0, crossfadeDuration: 0 });
    root.enforce();
    const id = read().id;
    if (id) claim(id);
    log('queue', { targetYaw: rounded(state.targetYaw), pinX: Number(base.x.toFixed(3)),
      pinZ: Number(base.z.toFixed(3)), hasEntryPose: Boolean(state.entryPose) });
    return true;
  }

  function tick(delta, time) {
    const { model, state, action, clip } = read();
    if (!model) return;
    if (active(state) && (action || clip)) { stopClip(); clearClip(); stopWalking(); }
    if (seated()) {
      if (state.phase !== PHASE.IDLE || state.pinnedBase) finish();
      return;
    }
    if (state.phase === PHASE.SETTLE) {
      root.enforce(); idlePose(time, delta); root.bakePose();
      if (time < state.settleUntil) return;
      const base = state.pinnedBase;
      root.lock(base ? { x: base.x, y: base.y, z: base.z } : null);
      const target = Number.isFinite(state.targetYaw) ? state.targetYaw : forwardYaw();
      const difference = yawDelta(model.scene.rotation.y, target);
      if (Math.abs(difference) <= minYaw) { finish(target); return; }
      const player = timeline();
      player.begin(time, target, difference);
      if (!state.segments.length) { finish(target); return; }
      player.beginEntryCrossfade(time);
      state.phase = PHASE.TURN;
      log('turn-start', { dy: Number(difference.toFixed(3)), direction: state.direction,
        segments: state.segments.map(value => Number(value.toFixed(3))), targetYaw: Number(target.toFixed(3)) });
      player.step(target);
      return;
    }
    if (state.phase !== PHASE.TURN) return;
    const target = Number.isFinite(state.targetYaw) ? state.targetYaw : forwardYaw();
    if (timeline().step(target)) finish(target);
  }

  return { queue, finish, tick, locked };
}
