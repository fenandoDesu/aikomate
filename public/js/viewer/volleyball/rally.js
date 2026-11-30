/** Retire only the hit's vertical motion; ground support can replant on the next rig pass. */
export function clearVolleyHitRootMotion({ model, motion }, getRuntime, replant) {
  if (model?.scene && Number.isFinite(motion.y.appliedOffset)) model.scene.position.y -= motion.y.appliedOffset;
  Object.assign(motion.y, { offset: 0, appliedOffset: 0, from: 0, target: 0, elapsed: 0, duration: 0 });
  const runtime = getRuntime();
  if (runtime?.isStandingOnSurface) replant(runtime);
}

/** Rally phases share one scene state; each participant keeps its own approach, turn and clip clock. */
export function createVolleyRally({ rally, read, runtime, instances, scope, session, participants,
  preferred, syncFormation, freeDepth, mark, nearMark, move, stopClip, setInMotion, setWalkReason,
  setReacting, setRandom, emotion, setEmotion, interrupt, replant, poses, turn,
  runDistance, skipWalkRadius, faceDoneYaw }) {
  function clearRoot() {
    const { model, motion } = read();
    clearVolleyHitRootMotion({ model, motion }, runtime, replant);
  }

  function stopApproach() {
    const { inMotion, file } = read();
    if (inMotion || file) stopClip({ force: true });
    const walking = read().walking;
    walking.shouldWalk = false;
    walking.isWalking = false;
    setInMotion(false);
  }

  function start() {
    rally.userReturn = null;
    if (!preferred()) {
      rally.active = false;
      participants.release();
      rally.ownerId = null;
      session.set(false);
      return false;
    }
    const previousHitId = rally.phase === 'playingHit' ? rally.ownerId : null;
    rally.active = true;
    session.set(true);
    session.touch();
    rally.teamPass = null;
    syncFormation();
    participants.start();
    if (previousHitId) {
      const previous = instances.get(previousHitId);
      if (previous?.vrm) scope(previous, () => { clearRoot(); interrupt(); });
    }
    Object.assign(rally, { ownerId: null, phase: rally.readyIds.size ? 'waitThrow' : 'walk',
      returnLaunched: false, hitStartTime: 0, hitContactTime: null, hitTimelineSeeded: false });
    return true;
  }

  function end() {
    session.set(false);
    Object.assign(rally, { active: false, phase: 'walk', returnLaunched: false,
      alignYawToForward: false, settledAtMark: false, targetY: null, approachY: null });
    const owner = rally.ownerId ? instances.get(rally.ownerId) : null;
    participants.release();
    if (owner?.vrm) scope(owner, clearRoot);
    rally.ownerId = null;
    if (emotion() === 'playVolley') setEmotion('neutral');
    poses.resetAll();
    setInMotion(false);
    turn.finish();
  }

  function hit(id, deltaTime, time) {
    if (time < rally.hitStartTime) { stopApproach(); poses.wait(time); return; }
    if (!rally.hitTimelineSeeded) {
      const style = read().style;
      const speed = (style === 2 ? poses.jumpClip() : poses.hitClip()).speed;
      poses.seed(id, style, Math.max(0, time - rally.hitStartTime) * speed);
      rally.hitTimelineSeeded = true;
    }
    const walking = read().walking;
    walking.shouldWalk = false;
    walking.isWalking = false;
    setReacting(true);
    setRandom(false);
    poses.hit(time);
    // A clip callback can transfer the ball to another actor while sampling.
    if (rally.ownerId !== id) return;
    const clip = read().style === 1 ? poses.hitClip() : poses.jumpClip();
    if (!(poses.localTime(clip) >= clip.duration - 1e-3)) return;
    clearRoot();
    setEmotion('neutral');
    setReacting(false);
    poses.resetHit(id);
    if (session.active()) {
      Object.assign(rally, { active: true, phase: 'waitThrow', ownerId: null });
      const walking = read().walking;
      walking.shouldWalk = false;
      walking.isWalking = false;
      setInMotion(false);
      poses.resetWait(id);
    } else {
      rally.phase = 'walk';
      rally.active = false;
      participants.release();
      rally.ownerId = null;
    }
  }

  function approach(id, instance, deltaTime, time) {
    if (rally.readyIds.has(id)) {
      stopApproach();
      poses.wait(time);
      poses.normal(time);
      return;
    }
    if (rally.settledIds.has(id) || nearMark(instance)) {
      rally.settledIds.add(id);
      stopApproach();
      const model = read().model;
      if (Math.abs(turn.delta(model.scene.rotation.y, turn.forward())) > faceDoneYaw && turn.cooldown()) turn.clearCooldown();
      if (turn.faceCamera(deltaTime)) {
        rally.readyIds.add(id);
        if (rally.phase === 'walk') rally.phase = 'waitThrow';
        poses.resetWait(id);
      }
      return;
    }
    const target = mark(instance);
    setWalkReason('volley');
    const { walking, body } = read();
    walking.keepUserZ = false;
    walking.isWalking = true;
    const status = move(time, deltaTime, body, target.x, target.z, {
      gait: 'auto', faceCameraOnArrive: true, autoRunDistance: runDistance,
      arriveRadius: rally.marks?.size > 1 ? 0.12 : skipWalkRadius,
    });
    if (status !== 'moving') { read().walking.isWalking = false; rally.settledIds.add(id); }
  }

  function tick(deltaTime, time) {
    const { model, ball, id } = read();
    if (!model || !ball || !rally.participantIds.has(id)) return;
    const instance = instances.get(id);
    freeDepth(instance);
    if (rally.phase === 'playingHit' && id === rally.ownerId) hit(id, deltaTime, time);
    else approach(id, instance, deltaTime, time);
  }

  return { start, end, tick, stopApproach, clearRoot,
    canReceive: () => Boolean(session.active() && rally.active && rally.readyIds.size) };
}
