import * as THREE from 'three';

export const MOVE_AUTO_RUN_DISTANCE = 0.85;
export const MOVE_ARRIVE_RADIUS = 0.01;
export const MOVE_FACE_CAMERA_DONE_RAD = 0.03;

export function shortestYawDelta(fromYaw, toYaw) {
  const delta = toYaw - fromYaw;
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}

export function resolveMoveGaitStyle(gait, distance, autoRunDistance = MOVE_AUTO_RUN_DISTANCE) {
  if (gait === "walk" || gait === 1) return 1;
  if (gait === "run" || gait === 2) return 2;
  return distance > autoRunDistance ? 2 : 1;
}

export function chooseLocomotionFile(currentYaw, targetYaw) {
  const delta = shortestYawDelta(currentYaw, targetYaw);
  if (Math.abs(delta) > Math.PI * 0.75) return "walking_backwards.vrma";
  if (delta > Math.PI * 0.25) return "walk_left.vrma";
  if (delta < -Math.PI * 0.25) return "walk_right.vrma";
  return "walking.vrma";
}

/**
 * Move the currently bound avatar, select gait playback and hand arrival to turning.
 * `state` exposes bind-local file/inMotion/reason markers; walking targets remain
 * with the runtime supplied by getContext. Calls are synchronous; no actor is
 * retained across a frame or asynchronous clip load.
 */
export function createAvatarLocomotion({ getContext, state, constrainTarget, getWalkBounds, getLiveBounds,
  turning, playback, setSwayOrigin, resetAlignment, minTurnYaw = 0.12, log }) {
  const POST_WALK_TURN_MIN_YAW = minTurnYaw;
  const walkTarget = new THREE.Vector3(), direction = new THREE.Vector3();
  /** Move toward an X/Z setpoint and optionally finish facing the camera.
   * @param {object} options
   * @param {number} options.time Simulation time.
   * @param {number} options.delta Fixed simulation step in seconds.
   * @param {object} options.body Bound avatar bones.
   * @param {number} options.targetX
   * @param {number} options.targetZ
   * @param {"walk"|"run"|"auto"|1|2} [options.gait="auto"] Auto runs while far and walks near arrival.
   * @param {boolean} [options.faceCameraOnArrive=true] Finish with the turn clip.
   * @param {number} [options.arriveRadius=MOVE_ARRIVE_RADIUS]
   * @param {number} [options.autoRunDistance=MOVE_AUTO_RUN_DISTANCE]
   * @returns {"moving"|"turning"|"done"}
   */
  function moveTo({ time, delta, body, targetX, targetZ, gait = "auto",
    faceCameraOnArrive = true, arriveRadius = MOVE_ARRIVE_RADIUS, autoRunDistance = MOVE_AUTO_RUN_DISTANCE }) {
    const { model: vrm, walking: walkingState } = getContext();
    if (!vrm) return "done";

    if (turning.active()) return "turning";

    const constrained = constrainTarget(targetX, targetZ);
    targetX = constrained.x;
    targetZ = constrained.z;

    const pos = vrm.scene.position;
    const dist = Math.hypot(targetX - pos.x, targetZ - pos.z);

    if (dist > arriveRadius) {
      walkingState.walkingStyle = resolveMoveGaitStyle(gait, dist, autoRunDistance);
      const stillMoving = walk({ time, delta, model: vrm, body, targetX, targetZ,
        turnOnArrive: faceCameraOnArrive });
      if (stillMoving) return "moving";
      if (turning.active()) return "turning";
      // walk already requested the post-walk turn when there was real motion.
      return "done";
    }

    // Inside arrive radius. Do not snap back onto a stale go-to after a turn
    // already chose a new home (that yaws them off forward and looks like a twitch).
    if (state.inMotion || state.file) stopClip({ force: true });
    if (!turning.cooldown()) {
      pos.x = targetX;
      pos.z = targetZ;
      setSwayOrigin(targetX, targetZ);
    }
    state.inMotion = false;
    if (faceCameraOnArrive) {
      if (turning.active()) return "turning";
      if (turning.cooldown()) {
        if (turning.facingLocked()) {
          turning.clearCooldown();
        } else {
          return "done";
        }
      }
      const forwardYaw = turning.forwardYaw();
      if (Math.abs(shortestYawDelta(vrm.scene.rotation.y, forwardYaw)) <= POST_WALK_TURN_MIN_YAW) {
        return "done";
      }
      if (turning.queue(forwardYaw, { x: pos.x, y: pos.y, z: pos.z })) {
        return "turning";
      }
    }
    return "done";
  }

  function faceCamera(targetYaw = turning.forwardYaw()) {
    const { model: vrm } = getContext();
    if (!vrm) return true;
    if (turning.active()) return false;

    const yawErr = shortestYawDelta(vrm.scene.rotation.y, targetYaw);
    if (Math.abs(yawErr) <= MOVE_FACE_CAMERA_DONE_RAD) {
      vrm.scene.rotation.y = targetYaw;
      return true;
    }
    // Cooldown must not report "settled" while still facing the wrong way during
    // snack reach — that skipped the face-forward turn and left arms extended sideways.
    if (turning.cooldown()) {
      if (turning.facingLocked()) {
        turning.clearCooldown();
      } else {
        return true;
      }
    }
    turning.request(targetYaw);
    return false;
  }

  function restoreFacing(deltaTime, targetYaw = turning.forwardYaw(), speed = 2.8) {
    const { model: vrm } = getContext();
    if (!vrm) return;
    // Post-walk turn owns scene.rotation.y exclusively while pending/playing.
    if (turning.locked()) return;
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) deltaTime = 1 / 60;

    const currentYaw = vrm.scene.rotation.y;
    let delta = targetYaw - currentYaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));

    const alpha = 1 - Math.exp(-speed * deltaTime);
    vrm.scene.rotation.y = currentYaw + delta * alpha;
  }

  function ensureClip(file) {
    if (!file || state.file === file) return;
    state.file = file;
    playback.play(file, { mode: 'loop', rootMotion: 'suppress', fadeInSec: 0.18 });
  }

  function stopClip({ force = false } = {}) {
    const hadLocomotion = Boolean(state.file || state.inMotion);
    state.file = null;
    // At arrival the filename marker may already have been cleared by a layer
    // handoff while the mixer action is still looping. Force-cut that orphan so
    // it cannot hide the turn clip or keep walking in place forever.
    if (playback.hasAction() && (force || hadLocomotion)) playback.stop();
  }

  function walk({ time, delta: deltaTime, model: vrm, body, targetX = 0, targetZ = 1,
    speed = 0.4, turnSpeed = 6, turnOnArrive = true }) {
    const { version: vrmVersion, walking: walkingState, canvas } = getContext();
    const constrained = constrainTarget(targetX, targetZ);
    targetX = constrained.x;
    targetZ = constrained.z;
    const walkingStyle = walkingState.walkingStyle;

    const wb = getWalkBounds();
    const tz = walkingState.keepUserZ !== false
      ? targetZ
      : THREE.MathUtils.clamp(targetZ, wb.minZ, wb.maxZ);
    const targetDepthBounds = getWalkBounds(null, tz);
    const tx = THREE.MathUtils.clamp(targetX, targetDepthBounds.minX, targetDepthBounds.maxX);

    const preserveCanvasDragX = canvas.offset.x;
    const pos = vrm.scene.position;
    // Keep walking strictly on XZ plane; never drive scene Y from walk targets.

    const dx = tx - pos.x;
    const dz = tz - pos.z;

    const distance = Math.sqrt(dx * dx + dz * dz);
    const arrived = distance < 0.01; // tweak threshold

    if (!arrived && !state.inMotion) {
      log.walk(state.reason || "move-to", tx, tz);
      state.reason = "move-to";
    }

    if (arrived) {
      const completedMovement = state.inMotion;
      stopClip({ force: true });
      walkingState.shouldWalk = false;
      walkingState.isWalking = false;
      // Snap to the walk target first — this is the turn pivot.
      pos.x = tx;
      pos.z = tz;
      canvas.target.x = preserveCanvasDragX;
      resetAlignment();
      // Anchor sway to the destination now — leaving the pre-walk origin alive
      // lets idle/hip-swing teleport the avatar back to the walk start.
      setSwayOrigin(tx, tz);

      if (turnOnArrive && completedMovement) {
        // Post-walk always faces the camera unless a conversation retargets later.
        // Save root at arrive so pending→clip gap cannot drift the pivot.
        log.event("walk-arrive", {
          tx: Number(tx.toFixed(3)),
          tz: Number(tz.toFixed(3)),
        });
        turning.queue(turning.forwardYaw(), { x: tx, y: pos.y, z: tz });
      }
      state.inMotion = false;
      return false;
    }

    const targetYaw = vrmVersion === "VRM0" ? Math.atan2(dx, dz) + Math.PI : Math.atan2(dx, dz);

    const currentYaw = vrm.scene.rotation.y;

    if (!state.inMotion) {
      state.file = null;
    }

    let delta = targetYaw - currentYaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // shortest path

    const alpha = 1 - Math.exp(-turnSpeed * deltaTime);

    vrm.scene.rotation.y = currentYaw + delta * alpha;

    if (walkingStyle === 1) {
      ensureClip(chooseLocomotionFile(currentYaw, targetYaw));
      moveRoot(walkTarget.set(tx, pos.y, tz), deltaTime, speed);
    } else {
      stopClip();
      playback.jump(time, vrm, body, deltaTime);
      moveRoot(walkTarget.set(tx, pos.y, tz), deltaTime, 0.9);
    }

    // Autonomous locomotion may approach a room wall while also changing Z.
    // Re-evaluate the wall after the step so perspective can never carry the
    // root across monitors between frames. User dragging does not use this path.
    const liveDepthBounds = getLiveBounds(null, pos.z);
    pos.x = THREE.MathUtils.clamp(pos.x, liveDepthBounds.minX, liveDepthBounds.maxX);

    canvas.target.x = preserveCanvasDragX;
    resetAlignment();
    // Keep sway home on the live root while walking so any accidental idle sway
    // cannot yank back toward the pre-walk point.
    setSwayOrigin(pos.x, pos.z);
    state.inMotion = true;
    return true;
  }

  function moveRoot(target, dt, speed = 2) {
    const { model: vrm } = getContext();
    if (!vrm) return;
    if (turning.locked()) return;

    const pos = vrm.scene.position;
    direction.subVectors(target, pos);

    const distance = direction.length();

    if (distance < 0.001) return;

    direction.normalize();

    const step = speed * dt;

    if (distance <= step) {
      pos.copy(target);
    } else {
      pos.addScaledVector(direction, step);
    }
  }
  return { moveTo, faceCamera, restoreFacing, ensureClip, stopClip, walk, moveRoot };
}
