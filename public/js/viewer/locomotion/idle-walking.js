const RECOVERY_ARRIVAL_RADIUS = 0.15;

/** Coordinates random roam and directed drag recovery through the same walk/turn driver. */
export function createIdleWalking({ state, tutorial, turn, recovery, targets, move,
  cooldown, chance, random = Math.random, log }) {
  function queue(now) {
    if (!state.model() || tutorial.blocked() || turn.cooldown(now)) return;
    if (state.nextCheck() === 0) state.setNextCheck(now);
    if (now < state.nextCheck()) return;
    cooldown(now);
    const walking = state.walking();
    if (walking.shouldWalk || walking.isWalking || turn.active() || random() >= chance()) return;
    walking.keepUserZ = true;
    if (!targets.pickIdle()) return;
    walking.shouldWalk = true;
    state.setReason('idle-roam');
  }

  function resumeRecovery() {
    const walking = state.walking();
    const target = state.runtime()?.dragRecoveryTarget;
    const position = state.model()?.scene?.position;
    // A saved target must be complete before it can become a movement command.
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)
      || !Number.isFinite(target?.x) || !Number.isFinite(target?.z)) {
      walking.shouldWalk = false;
      walking.isWalking = false;
      state.stopMotion();
      recovery.finishDrag();
      return;
    }
    const closeEnough = Math.hypot(target.x - position.x, target.z - position.z) <= RECOVERY_ARRIVAL_RADIUS;
    if (closeEnough || turn.active()) {
      if (!turn.active()) recovery.finishDrag();
    } else if (!walking.shouldWalk && !walking.isWalking) {
      walking.targetX = target.x;
      walking.targetZ = target.z;
      walking.targetY = Number.isFinite(target.y) ? target.y : position.y;
      walking.shouldWalk = true;
      state.setReason('drag-recovery');
    }
  }

  function tick(now, step, time, body) {
    if (tutorial.blocked()) {
      if (tutorial.locomotionBusy()) tutorial.clear();
      return false;
    }
    const walking = state.walking();
    if (recovery.boundaryActive() && !walking.shouldWalk && !walking.isWalking && !turn.active()) {
      recovery.finishBoundary(now);
    }
    const recovering = Boolean(state.runtime()?.dragRecoveryActive);
    // A completed turn's cooldown must also prevent drag recovery from requeueing.
    if (turn.cooldown(now) && !turn.active()) {
      walking.shouldWalk = false;
      walking.isWalking = false;
      state.stopMotion();
      if (recovering) recovery.finishDrag();
      if (recovery.boundaryActive()) recovery.finishBoundary(now);
      return false;
    }
    if (recovering) resumeRecovery();
    else {
      targets.queueBoundary(body);
      queue(now);
    }
    if (!walking.shouldWalk) {
      walking.isWalking = false;
      return turn.active();
    }
    const status = move(time, step, body, walking.targetX, walking.targetZ, {
      gait: 'auto', autoRunDistance: recovering ? 0.7 : 1.2, faceCameraOnArrive: true,
    });
    const moving = status === 'moving';
    const turning = status === 'turning' || turn.active();
    walking.shouldWalk = moving;
    walking.isWalking = moving;
    if (!moving && !turning) {
      recovery.finishDrag();
      if (recovery.boundaryActive()) recovery.finishBoundary(now);
      else if (!recovering) cooldown(now);
      log('walk-session-done', { status });
    }
    return moving || turning;
  }

  return { tick };
}
