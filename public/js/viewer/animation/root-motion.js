import { ease } from './easing.js';

function createAxisMotion() {
  return { from: 0, target: 0, elapsed: 0, duration: 0.2, easing: 'linear', offset: 0, appliedOffset: 0 };
}

/** Motion belongs to one avatar; stopping/rebinding must retain zero durations and pending holds. */
export function createAvatarRootMotionState() {
  return {
    x: { ...createAxisMotion(), pendingHold: 0, holdRemaining: 0 },
    y: createAxisMotion(),
    z: createAxisMotion(),
    yaw: { from: 0, delta: 0, elapsed: 0, duration: 0, easing: 'easeOut' },
  };
}

/** Scene policy stays in the viewer; this controller only advances the bound avatar's motion. */
export function createAvatarRootMotionController({ getState, getVrm, isRootLocked, canMoveVertically }) {
  function isAvatarXAtTarget(targetX) {
    const motion = getState();
    return Math.abs(targetX - motion.x.target) < 1e-6;
  }

  function extendAvatarXHold(holdSeconds) {
    const motion = getState();
    const hold = Number(holdSeconds);
    if (!Number.isFinite(hold) || hold <= 0) return;
    const moveDone = motion.x.duration <= 0 || motion.x.elapsed >= motion.x.duration;
    if (moveDone) {
      motion.x.offset = motion.x.target;
      motion.x.holdRemaining = Math.max(motion.x.holdRemaining, hold);
    } else {
      motion.x.pendingHold = Math.max(motion.x.pendingHold, hold);
    }
  }

  function stopAvatarXMovement() {
    const motion = getState();
    motion.x.holdRemaining = 0;
    motion.x.pendingHold = 0;
    motion.x.from = motion.x.offset;
    motion.x.target = motion.x.offset;
    motion.x.elapsed = 0;
    motion.x.duration = 0;
  }

  function setAvatarXTarget(targetX, duration = 0.2, easeType = "easeOut") {
    const motion = getState();
    if (isRootLocked()) return;
    const moveDuration = Number(duration);
    if (!Number.isFinite(moveDuration) || moveDuration < 0) return;

    // duration 0 = freeze at current offset (targetX is ignored).
    if (moveDuration === 0) {
      stopAvatarXMovement();
      return;
    }

    // Same target again: duration is hold time at the extreme (not a new tween).
    if (isAvatarXAtTarget(targetX) && (motion.x.duration > 0 || motion.x.holdRemaining > 0)) {
      extendAvatarXHold(moveDuration);
      return;
    }

    motion.x.holdRemaining = 0;
    motion.x.pendingHold = 0;
    motion.x.from = motion.x.offset;
    motion.x.target = targetX;
    motion.x.elapsed = 0;
    motion.x.duration = moveDuration;
    motion.x.easing = easeType;
  }

  /** Separate travel time from dwell time before the next target. */
  function setAvatarXSegment(targetX, moveSeconds, holdSeconds = 0, easeType = "easeInOut") {
    const motion = getState();
    setAvatarXTarget(targetX, moveSeconds, easeType);
    if (Number(holdSeconds) > 0) motion.x.pendingHold = Number(holdSeconds);
  }

  function commitAvatarXOffset() {
    const motion = getState();
    // The scene position already includes appliedAvatarXOffset. Reset only the
    // temporary offset state so the next loop starts from the current world X.
    motion.x.offset = 0;
    motion.x.appliedOffset = 0;
    motion.x.from = 0;
    motion.x.target = 0;
    motion.x.elapsed = 0;
    motion.x.duration = 0;
    motion.x.pendingHold = 0;
    motion.x.holdRemaining = 0;
  }

  function setAvatarYTarget(targetY, duration = 0.2, easeType = "easeOut") {
    const motion = getState();
    if (isRootLocked()) return;
    // The current volleyball hit owns its authored squat/jump even on a ledge.
    if (!canMoveVertically()) return;

    motion.y.from = motion.y.offset;
    motion.y.target = targetY;

    motion.y.elapsed = 0;
    motion.y.duration = duration;

    motion.y.easing = easeType;
  }

  function setAvatarZTarget(targetZ, duration = 0.2, easeType = "easeOut") {
    const motion = getState();
    if (isRootLocked()) return;
    motion.z.from = motion.z.offset;
    motion.z.target = targetZ;

    motion.z.elapsed = 0;
    motion.z.duration = duration;

    motion.z.easing = easeType;
  }

  function setAvatarYawTarget(targetYaw, duration = 0.2, easeType = "easeOut") {
    const motion = getState();
    const vrm = getVrm();
    if (!vrm) return;
    if (isRootLocked()) return;
    motion.yaw.from = vrm.scene.rotation.y;
    const d = targetYaw - motion.yaw.from;
    motion.yaw.delta = Math.atan2(Math.sin(d), Math.cos(d));
    motion.yaw.elapsed = 0;
    motion.yaw.duration = duration;
    motion.yaw.easing = easeType;
    if (!Number.isFinite(duration) || duration <= 0) {
      vrm.scene.rotation.y = motion.yaw.from + motion.yaw.delta;
      motion.yaw.duration = 0;
    }
  }

  function smoothAvatarYaw(dt) {
    const motion = getState();
    const vrm = getVrm();
    if (!vrm) return;
    if (isRootLocked()) return;
    if (motion.yaw.duration <= 0 || motion.yaw.elapsed >= motion.yaw.duration) return;

    motion.yaw.elapsed += dt;
    let u = motion.yaw.elapsed / motion.yaw.duration;
    u = Math.min(u, 1);
    const eased = ease(u, motion.yaw.easing);
    vrm.scene.rotation.y = motion.yaw.from + motion.yaw.delta * eased;
  }

  function smoothAvatarXOffset(dt) {
    const motion = getState();
    if (isRootLocked()) return;
    if (motion.x.holdRemaining > 0) {
      motion.x.holdRemaining = Math.max(0, motion.x.holdRemaining - dt);
      motion.x.offset = motion.x.target;
      return;
    }

    if (motion.x.duration <= 0 || motion.x.elapsed >= motion.x.duration) {
      motion.x.offset = motion.x.target;
      if (motion.x.pendingHold > 0) {
        motion.x.holdRemaining = motion.x.pendingHold;
        motion.x.pendingHold = 0;
      }
      return;
    }

    motion.x.elapsed += dt;

    let t = motion.x.elapsed / motion.x.duration;
    t = Math.min(t, 1);

    const eased = ease(t, motion.x.easing);

    motion.x.offset = motion.x.from + (motion.x.target - motion.x.from) * eased;
  }

  function smoothAvatarY(dt) {
    const motion = getState();
    if (isRootLocked()) return;
    if (motion.y.elapsed >= motion.y.duration) return;

    motion.y.elapsed += dt;

    let t = motion.y.elapsed / motion.y.duration;
    t = Math.min(t, 1);

    const eased = ease(t, motion.y.easing);

    motion.y.offset = motion.y.from + (motion.y.target - motion.y.from) * eased;
  }

  function smoothAvatarZOffset(dt) {
    const motion = getState();
    if (isRootLocked()) return;
    if (motion.z.elapsed >= motion.z.duration) return;

    motion.z.elapsed += dt;

    let t = motion.z.elapsed / motion.z.duration;
    t = Math.min(t, 1);

    const eased = ease(t, motion.z.easing);

    motion.z.offset = motion.z.from + (motion.z.target - motion.z.from) * eased;
  }
  return {
    stopAvatarXMovement, setAvatarXTarget, setAvatarXSegment, commitAvatarXOffset,
    setAvatarYTarget, setAvatarZTarget, setAvatarYawTarget,
    smoothAvatarYaw, smoothAvatarXOffset, smoothAvatarY, smoothAvatarZOffset,
  };
}
