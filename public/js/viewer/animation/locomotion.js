import { eulerAngles, createVrmAngle } from './pose-syntax.js';

/** Walk, lateral-step, and turn poses. Each viewer owns its mutable clip timelines. */
export function createLocomotionPoses({ getVrmFactor, setAvatarYTarget, setAvatarXTarget, commitAvatarXOffset }) {
  const vrmAngle = createVrmAngle(getVrmFactor);

  const WALKINGJUMPING_POSES = {
    jumpigRight: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 10, (t, v) => v.weight * 0.9 * getVrmFactor()),
      hips: eulerAngles(vrmAngle(10), (t, v) => v.weight * 0.5, (t, v) => -v.weight * getVrmFactor()),
      rightUpperArm: eulerAngles(0, -50, vrmAngle(70)),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, -40, vrmAngle(-40)),
      leftLowerArm: eulerAngles(vrmAngle(-20), -90, 0),

      leftUpperLeg: eulerAngles(vrmAngle(30), 0, (t, v) => v.weight * getVrmFactor()),
      rightUpperLeg: eulerAngles(vrmAngle(-55), 0, (t, v) => v.weight * getVrmFactor()),
      leftLowerLeg: eulerAngles(vrmAngle(55), 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(5), 0, 0),
      leftFoot: eulerAngles(vrmAngle(40), 0, 0),
      rightFoot: eulerAngles(vrmAngle(-5), 0, -0),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 - 20 * getVrmFactor()),
    },
    jumpigLeft: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 + 10, (t, v) => v.weight * 0.9 * getVrmFactor()),
      hips: eulerAngles(vrmAngle(10), (t, v) => v.weight * 0.5, (t, v) => -v.weight * getVrmFactor()),
      rightUpperArm: eulerAngles(0, 40, vrmAngle(40)),
      rightLowerArm: eulerAngles(vrmAngle(-20), 90, 0),
      leftUpperArm: eulerAngles(0, 50, vrmAngle(-70)),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-55), 0, (t, v) => v.weight * getVrmFactor()),
      rightUpperLeg: eulerAngles(vrmAngle(30), 0, (t, v) => v.weight * getVrmFactor()),
      leftLowerLeg: eulerAngles(vrmAngle(5), 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(55), 0, 0),
      leftFoot: eulerAngles(vrmAngle(-5), 0, 0),
      rightFoot: eulerAngles(vrmAngle(40), 0, -0),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 - 20 * getVrmFactor()),
    }
  }

  const WALKINGJUMPING_CLIP = {
    duration: 1.7,
    speed: 1.7,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "jumpigRight", ease: "easeOut" },
      { t: 0.7, pose: "jumpigLeft", ease: "easeOut" },
      { t: 1.7, pose: "jumpigRight", ease: "easeOut" },
    ],
    events: [
      { t: 0.4, fn: () => setAvatarYTarget(0.65, .30, "easeIn") },
      { t: .6, fn: () => setAvatarYTarget(0.0, .5, "easeOut") },
      { t: 1.4, fn: () => setAvatarYTarget(0.65, .30, "easeIn") },
      { t: 1.6, fn: () => setAvatarYTarget(0.0, .5, "easeOut") },
    ]
  };

  const NORMALWALKING_POSES = {
    walkingRight: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 15, (t, v) => v.weight * 0.9 * getVrmFactor()),
      hips: eulerAngles(0, (t, v) => v.weight * 0.5, (t, v) => -v.weight * getVrmFactor()),
      rightUpperArm: eulerAngles(0, -25, vrmAngle(70)),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, -20, vrmAngle(-70)),
      leftLowerArm: eulerAngles(vrmAngle(-5), -20, 0),

      leftUpperLeg: eulerAngles(vrmAngle(20), 0, (t, v) => v.weight * getVrmFactor()),
      rightUpperLeg: eulerAngles(vrmAngle(-40), 0, (t, v) => v.weight * getVrmFactor()),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(35), 0, 0),
      leftFoot: eulerAngles(-5, 0, 0),
      rightFoot: eulerAngles(15, 0, -0),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 - 20 * getVrmFactor()),
    },
    walkingLeft: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 + 15, (t, v) => v.weight * 0.9 * getVrmFactor()),
      hips: eulerAngles(0, (t, v) => v.weight * 0.5, (t, v) => -v.weight * getVrmFactor()),
      rightUpperArm: eulerAngles(0, 20, vrmAngle(70)),
      rightLowerArm: eulerAngles(vrmAngle(-5), 20, 0),
      leftUpperArm: eulerAngles(0, 25, vrmAngle(-70)),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-40), 0, (t, v) => v.weight * getVrmFactor()),
      rightUpperLeg: eulerAngles(vrmAngle(20), 0, (t, v) => v.weight * getVrmFactor()),
      leftLowerLeg: eulerAngles(vrmAngle(35), 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(15, 0, 0),
      rightFoot: eulerAngles(-5, 0, -0),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 - 20 * getVrmFactor()),
    }
  }

  const NORMALWALKING_CLIP = {
    duration: 1.,
    speed: .6,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "walkingLeft", ease: "easeOut" },
      { t: 0.5, pose: "walkingRight", ease: "easeOut" },
      { t: 1.0, pose: "walkingLeft", ease: "easeOut" },
    ],
    events: [
      { t: 0.0, fn: () => setAvatarYTarget(0.02, .3, "easeIn") },
      { t: 0.2, fn: () => setAvatarYTarget(0.0, .2, "easeOut") },

      { t: 0.3, fn: () => setAvatarYTarget(0.02, .3, "easeIn") },
      { t: 0.6, fn: () => setAvatarYTarget(0.0, .2, "easeOut") },

      { t: 0.7, fn: () => setAvatarYTarget(0.02, .3, "easeIn") },
      { t: 0.9, fn: () => setAvatarYTarget(0.0, .2, "easeOut") },
    ]
  };

  const RIGHT_SIDEWALKING_POSES = {
    leftStep1: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(4)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-2)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 + 5, vrmAngle(2)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-15), 10, vrmAngle(18)),
      rightUpperLeg: eulerAngles(vrmAngle(-4), -15, vrmAngle(-10)),
      leftLowerLeg: eulerAngles(vrmAngle(15), 15, vrmAngle(0)),
      rightLowerLeg: eulerAngles(vrmAngle(8), 0, vrmAngle(0)),
      leftFoot: eulerAngles(vrmAngle(15), 15, vrmAngle(-15)),
      rightFoot: eulerAngles(0, 0, vrmAngle(10)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    leftStep2: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-4)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(2)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 2, vrmAngle(-2)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-2), 6, vrmAngle(12)),
      rightUpperLeg: eulerAngles(vrmAngle(-20), -10, vrmAngle(-15)),
      leftLowerLeg: eulerAngles(vrmAngle(8), 5, vrmAngle(-0)),
      rightLowerLeg: eulerAngles(vrmAngle(20), 0, vrmAngle(0)),
      leftFoot: eulerAngles(0, 0, vrmAngle(-10)),
      rightFoot: eulerAngles(0, -10, vrmAngle(10)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    leftStep3: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-2)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(1)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 2, vrmAngle(-1)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-4), 3, vrmAngle(7)),
      rightUpperLeg: eulerAngles(vrmAngle(-7), -5, vrmAngle(-4)),
      leftLowerLeg: eulerAngles(vrmAngle(8), 0, vrmAngle(-0)),
      rightLowerLeg: eulerAngles(vrmAngle(9), 0, vrmAngle(0)),
      leftFoot: eulerAngles(0, 0, vrmAngle(-5)),
      rightFoot: eulerAngles(0, 0, vrmAngle(5)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    standingStep: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(2)),
      rightUpperLeg: eulerAngles(0, 0, vrmAngle(-2)),
      leftLowerLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, vrmAngle(-3)),
      rightFoot: eulerAngles(0, 0, vrmAngle(3)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    }
  }

  const RIGHT_SIDEWALKING_CLIP = {
    duration: 1.1,
    speed: 0.6,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "standingStep", ease: "easeOut" },
      { t: 0.3, pose: "leftStep1", ease: "easeOut" },
      { t: .5, pose: "leftStep2", ease: "easeOut" },
      { t: .8, pose: "leftStep3", ease: "easeOut" },
      { t: 1.1, pose: "standingStep", ease: "easeOut" },

    ],
    events: [
      { t: 0.0, fn: () => setAvatarXTarget(0.0, .5, "easeOut") },
      { t: 0.3, fn: () => setAvatarXTarget(0.21, 1.5, "cubicOut") },
      { t: 0.6, fn: () => setAvatarXTarget(0.21, 2, "cubicOut") },
      { t: 0.8, fn: () => setAvatarXTarget(0.21, 1.5, "cubicOut") },
      { t: 1.0, fn: () => commitAvatarXOffset() },
    ]
  };

  const LEFT_SIDEWALKING_POSES = {
    rightStep1: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-4)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(2)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 + 5, vrmAngle(-2)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-4), 15, vrmAngle(10)),
      rightUpperLeg: eulerAngles(vrmAngle(-15), -10, vrmAngle(-18)),
      leftLowerLeg: eulerAngles(vrmAngle(8), 15, vrmAngle(0)),
      rightLowerLeg: eulerAngles(vrmAngle(15), 0, vrmAngle(0)),
      leftFoot: eulerAngles(0, 0, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(15), -15, vrmAngle(15)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    rightStep2: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(4)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-2)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 2, vrmAngle(2)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-20), 10, vrmAngle(15)),
      rightUpperLeg: eulerAngles(vrmAngle(-2), -6, vrmAngle(-12)),
      leftLowerLeg: eulerAngles(vrmAngle(20), 0, vrmAngle(-0)),
      rightLowerLeg: eulerAngles(vrmAngle(8), -5, vrmAngle(0)),
      leftFoot: eulerAngles(0, 10, vrmAngle(-10)),
      rightFoot: eulerAngles(0, 0, vrmAngle(10)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    rightStep3: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(-2)),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, vrmAngle(1)),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8 - 2, vrmAngle(-1)),
      hips: eulerAngles(0, 0, vrmAngle(0)),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-7), 5, vrmAngle(4)),
      rightUpperLeg: eulerAngles(vrmAngle(-4), -3, vrmAngle(-7)),
      leftLowerLeg: eulerAngles(vrmAngle(9), 0, vrmAngle(-0)),
      rightLowerLeg: eulerAngles(vrmAngle(8), 0, vrmAngle(0)),
      leftFoot: eulerAngles(0, 0, vrmAngle(-5)),
      rightFoot: eulerAngles(0, 0, vrmAngle(5)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    },
    standingStep: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(0, 0, 0),
      rightLowerArm: eulerAngles(0, 0, 0),
      leftUpperArm: eulerAngles(0, 0, 0),
      leftLowerArm: eulerAngles(0, 0, 0),

      leftUpperLeg: eulerAngles(0, 0, vrmAngle(2)),
      rightUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(-2)),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      leftFoot: eulerAngles(0, 0, vrmAngle(3)),
      rightFoot: eulerAngles(0, 0, vrmAngle(-3)),
      leftHand: eulerAngles(0, 0, 0),
      rightHand: eulerAngles(0, 0, 0),
    }
  }

  const LEFT_SIDEWALKING_CLIP = {
    duration: 1.1,
    speed: 0.6,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "standingStep", ease: "easeOut" },
      { t: 0.3, pose: "rightStep1", ease: "easeOut" },
      { t: .5, pose: "rightStep2", ease: "easeOut" },
      { t: .8, pose: "rightStep3", ease: "easeOut" },
      { t: 1.1, pose: "standingStep", ease: "easeOut" },

    ],
    events: [
      { t: 0.0, fn: () => setAvatarXTarget(0.0, .5, "easeOut") },
      { t: 0.3, fn: () => setAvatarXTarget(-0.21, 1.5, "cubicOut") },
      { t: 0.6, fn: () => setAvatarXTarget(-0.21, 2, "cubicOut") },
      { t: 0.8, fn: () => setAvatarXTarget(-0.21, 1.5, "cubicOut") },
      { t: 1.0, fn: () => commitAvatarXOffset() },
    ]
  };

  const TURNING_LEFT_CLIP = {
    duration: 1.2,
    speed: 1,
    loop: false,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "turningHold", ease: "cubicInOut" },
      { t: 0.3, pose: "turningLeftStep1", ease: "cubicInOut" },
      { t: 0.6, pose: "turningLeftStep2", ease: "cubicInOut" },
      { t: 0.9, pose: "turningLeftStep3", ease: "cubicInOut" },
      { t: 1.2, pose: "turningHold", ease: "cubicInOut" },
    ],
    events: [
      // {t: 0.0, fn: () => setAvatarYawTarget(deg(0), 0.35, "easeOut")},
      // {t: 0.3, fn: () => setAvatarYawTarget(deg(0), 0.35, "easeOut")},
      // {t: 0.6, fn: () => setAvatarYawTarget(deg(0), 0.35, "easeOut")},
      // {t: 0.9, fn: () => setAvatarYawTarget(deg(0), 0.35, "easeOut")},
      // {t: 1.2, fn: () => setAvatarYawTarget(deg(0), 0.35, "easeOut")},
    ]
  };

  const TURNING_RIGHT_CLIP = {
    duration: 1.2,
    speed: 1,
    loop: false,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "turningHold", ease: "cubicInOut" },
      { t: 0.3, pose: "turningRightStep1", ease: "cubicInOut" },
      { t: 0.6, pose: "turningRightStep2", ease: "cubicInOut" },
      { t: 0.9, pose: "turningRightStep3", ease: "cubicInOut" },
      { t: 1.2, pose: "turningHold", ease: "cubicInOut" },
    ],
    events: [
    ]
  };

  const TURNING_POSES = {
    turningLeftStep1: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => 30 + v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => 10 + v.yaw * 0.8, 0),
      spine: eulerAngles(0, 20, 0),
      hips: eulerAngles(0, 30, 0),

      rightUpperArm: eulerAngles(0, 25, vrmAngle(70)),
      rightLowerArm: eulerAngles(vrmAngle(-10), 15, 0),
      leftUpperArm: eulerAngles(0, 55, vrmAngle(-55)),
      leftLowerArm: eulerAngles(vrmAngle(10), -20, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-40), 30, vrmAngle(20)),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(vrmAngle(35), 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, -15, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
    turningLeftStep2: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => 15 + v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => 5 + v.yaw * 0.8, 0),
      spine: eulerAngles(0, 40, 0),
      hips: eulerAngles(0, 45, 0),

      rightUpperArm: eulerAngles(0, 30, vrmAngle(60)),
      rightLowerArm: eulerAngles(vrmAngle(5), 10, 0),
      leftUpperArm: eulerAngles(0, 50, vrmAngle(-55)),
      leftLowerArm: eulerAngles(vrmAngle(10), -15, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-20), 60, vrmAngle(30)),
      rightUpperLeg: eulerAngles(0, -45, vrmAngle(-5)),
      leftLowerLeg: eulerAngles(vrmAngle(10), 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
    turningLeftStep3: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles(0, 15, 0),
      hips: eulerAngles(0, 30, 0),

      rightUpperArm: eulerAngles(vrmAngle(-10), -20, vrmAngle(70)),
      rightLowerArm: eulerAngles(vrmAngle(0), 5, 0),
      leftUpperArm: eulerAngles(0, 50, vrmAngle(-55)),
      leftLowerArm: eulerAngles(vrmAngle(10), -25, 0),

      leftUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      rightUpperLeg: eulerAngles(vrmAngle(-25), 10, vrmAngle(-5)),
      leftLowerLeg: eulerAngles(vrmAngle(0), 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(25), 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },

    turningRightStep1: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => -30 + v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => -10 + v.yaw * 0.8, 0),
      spine: eulerAngles(0, -20, 0),
      hips: eulerAngles(0, 0, 0),

      rightUpperArm: eulerAngles(0, -55, vrmAngle(55)),
      rightLowerArm: eulerAngles(vrmAngle(10), 20, 0),
      leftUpperArm: eulerAngles(0, -25, vrmAngle(-70)),
      leftLowerArm: eulerAngles(vrmAngle(-10), -15, 0),

      leftUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      rightUpperLeg: eulerAngles(vrmAngle(-40), -30, vrmAngle(-20)),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(35), 0, 0),
      leftFoot: eulerAngles(0, 15, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
    turningRightStep2: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => - 15 + v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => - 5 + v.yaw * 0.8, 0),
      spine: eulerAngles(0, -40, 0),
      hips: eulerAngles(0, -45, 0),

      rightUpperArm: eulerAngles(0, -50, vrmAngle(55)),
      rightLowerArm: eulerAngles(vrmAngle(10), 15, 0),
      leftUpperArm: eulerAngles(0, -30, vrmAngle(-60)),
      leftLowerArm: eulerAngles(vrmAngle(5), -10, 0),

      leftUpperLeg: eulerAngles(0, 45, vrmAngle(5)),
      rightUpperLeg: eulerAngles(vrmAngle(-20), -60, vrmAngle(-30)),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(10), 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
    turningRightStep3: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles(0, - 15, 0),
      hips: eulerAngles(0, -55, 0),

      rightUpperArm: eulerAngles(0, -50, vrmAngle(55)),
      rightLowerArm: eulerAngles(vrmAngle(10), 25, 0),
      leftUpperArm: eulerAngles(vrmAngle(-10), -20, vrmAngle(-70)),
      leftLowerArm: eulerAngles(vrmAngle(0), -5, 0),

      leftUpperLeg: eulerAngles(vrmAngle(-25), -10, vrmAngle(-5)),
      rightUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      leftLowerLeg: eulerAngles(vrmAngle(25), 0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(0), 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
    turningHold: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles(0, 0, 0),
      hips: eulerAngles(0, 0, 0),

      rightUpperArm: eulerAngles(0, 0, vrmAngle(70)),
      rightLowerArm: eulerAngles(vrmAngle(0), 0, vrmAngle(10)),
      leftUpperArm: eulerAngles(0, 0, vrmAngle(-70)),
      leftLowerArm: eulerAngles(vrmAngle(0), -0, vrmAngle(-10)),

      leftUpperLeg: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(vrmAngle(0), 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, 0 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, 0 * getVrmFactor()),
    },
  };

  return { WALKINGJUMPING_POSES, WALKINGJUMPING_CLIP, NORMALWALKING_POSES, NORMALWALKING_CLIP, RIGHT_SIDEWALKING_POSES, RIGHT_SIDEWALKING_CLIP, LEFT_SIDEWALKING_POSES, LEFT_SIDEWALKING_CLIP, TURNING_LEFT_CLIP, TURNING_RIGHT_CLIP, TURNING_POSES };
}
