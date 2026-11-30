import { ANIM_LAYER } from '../../avatar-anim/anim-layers.js';

/** Consumable approach observes ground support; it never takes ownership of root height. */
export function syncApproachHeight(instance, state) {
  if (!instance?.vrm?.scene) return;
  state.approachY = instance.vrm.scene.position.y;
  state.targetY = state.approachY;
}

/** Prepare or release an avatar's consumable posture inside its binding.
 * Surface/rest transitions and root settling retain their own owners.
 */
export function createConsumablePosture({ states, binding, scope, restExit, seatExit, preparation, release }) {
  function needsStandUp(instance) {
    if (!instance?.runtime) return false;
    if (states().get(instance.id)?.phase === 'standup') return true;
    if (instance.runtime.standUpFootAnchor) return true;
    const rest = instance.runtime.autonomousRest;
    if (rest?.phase && rest.phase !== 'idle') return true;
    if (instance.runtime.sitVrmaFile || instance.runtime.shouldSit?.isSitting
      || instance.runtime.lastMatchedSurface || instance.runtime.sitSnapMatch) return true;
    // Bound globals can be ahead of the last runtime capture.
    if (instance.id === binding.activeId()) {
      if (binding.read().sitting || binding.read().surface) return true;
    }
    return false;
  }

  function standUp(instance) {
    if (!instance) return Promise.resolve();
    const rest = instance.runtime?.autonomousRest;
    if (rest?.phase && rest.phase !== 'idle') return restExit(instance, { immediate: false });
    if (instance.runtime?.consumableStandUpPromise) return instance.runtime.consumableStandUpPromise;
    return seatExit(instance);
  }

  function prepareWalk(instance) {
    if (!instance?.vrm || instance.runtime?.fall) return;
    scope(instance, () => {
      preparation.stopClip(true, true);
      preparation.clearRoam();
      preparation.clearY();
      // Clearing roam may arm a turn cooldown. Arrival must still face forward.
      preparation.clearTurnCooldown();
      preparation.stopWalking();
      preparation.anchorSway();
      preparation.setReachPose();
      preparation.clearSitSnap();
      if (instance.runtime) {
        instance.runtime.sitVrmaFile = null;
        instance.runtime.sitCornerSide = null;
      }
      preparation.resetClips();
      preparation.resetMouth();
    });
  }

  function releaseParticipant(id) {
    const instance = release.instance(id);
    if (!instance?.vrm) return;
    const controller = release.controller(id);
    if (controller) {
      controller.release(ANIM_LAYER.ACTIVITY);
      controller.release(ANIM_LAYER.LOCOMOTION);
    }
    scope(instance, () => {
      preparation.stopClip(true, true);
      preparation.clearRoam();
      const emotion = release.reaction().emotion;
      if (emotion === 'extendingArms' || emotion === 'consuming') {
        release.neutral();
        if (release.reaction().source === 'python') release.clearSource();
      }
      release.unlock();
      // Retire horizontal tweens so a non-recipient stops approaching the offer.
      const motion = release.motion();
      motion.x.elapsed = Math.max(motion.x.elapsed, motion.x.duration);
      motion.z.elapsed = Math.max(motion.z.elapsed, motion.z.duration);
    });
    // Root settling accepts the explicit actor after the temporary scope restores.
    release.settle(instance);
  }

  return { needsStandUp, standUp, prepareWalk, release: releaseParticipant };
}

/** Per-participant stand-up/walk/face/wait policy; the offer owner retains roster and handoff. */
export function createConsumableApproach({ states, instance, read, supported, prepare, expression,
  turn, prepareWalk, move, waitingPose, edgeBlend, runDistance, arriveRadius }) {
  function store(id, state) { states().set(id, state); }

  function allowTurn() {
    if (turn.facingLocked()) turn.clearCooldown();
  }

  function cancelSidewaysTurn() {
    if (!turn.active()) return;
    const forward = turn.forward();
    const target = Number.isFinite(turn.target()) ? turn.target() : null;
    if (target != null && Math.abs(turn.delta(target, forward)) <= turn.minYaw) return;
    turn.finish(forward);
    // Finalizing a sideways plan must not put the later arrival turn on cooldown.
    turn.clearCooldown();
  }

  function walk(id, state, deltaTime, time) {
    expression(time);
    const position = read().model.scene.position;
    const heightReady = Math.abs(state.approachY - state.targetY) <= 0.002;
    if (heightReady) state.approachY = state.targetY;
    allowTurn();
    prepareWalk();
    // Do not clear idle locomotion here: finalizing its turn pin can reopen the
    // walk every frame, producing a teleport/walk/arrive loop near room bounds.
    const status = move(time, deltaTime, read().body, state.targetX, state.targetZ, {
      gait: 'auto', faceCameraOnArrive: heightReady,
      autoRunDistance: runDistance, arriveRadius,
    });
    if (status === 'moving' || status === 'turning' || turn.active()) {
      if (status === 'turning' || turn.active()) {
        // Keep the live root as the mark while its face-forward turn finishes.
        state.targetX = position.x;
        state.targetZ = position.z;
        store(id, state);
        turn.step(deltaTime, time);
      }
      return;
    }
    if (!heightReady) return;
    state.phase = 'wait';
    state.targetX = position.x;
    state.targetZ = position.z;
    allowTurn();
    state.alignYawToForward = !turn.faceCamera(deltaTime);
    store(id, state);
    edgeBlend();
  }

  function wait(id, state, deltaTime, time) {
    if (turn.active()) {
      turn.step(deltaTime, time);
      state.alignYawToForward = true;
      store(id, state);
      return;
    }
    const model = read().model;
    if (!state.alignYawToForward && model
      && Math.abs(turn.delta(model.scene.rotation.y, turn.forward())) > turn.doneYaw) {
      state.alignYawToForward = true;
      store(id, state);
    }
    if (state.alignYawToForward) {
      allowTurn();
      if (turn.faceCamera(deltaTime)) {
        state.alignYawToForward = false;
        store(id, state);
      } else if (turn.active()) turn.step(deltaTime, time);
      return;
    }
    waitingPose(time);
    expression(time);
  }

  function tick(id, deltaTime, time) {
    const state = states().get(id);
    if (!state) return;
    // Reverse get_down retains its body/clip until stand-up completes.
    if (state.phase === 'standup') { expression(time); return; }
    const participant = instance(id);
    if (participant?.runtime?.fall || !supported(participant)) return;
    prepare();
    cancelSidewaysTurn();
    if (state.phase === 'walk') {
      syncApproachHeight(instance(id), state);
      walk(id, state, deltaTime, time);
    } else if (state.phase === 'wait') wait(id, state, deltaTime, time);
  }

  return { tick };
}
