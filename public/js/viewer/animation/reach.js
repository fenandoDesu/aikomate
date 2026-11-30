import { eulerAngles, createVrmAngle } from './pose-syntax.js';

/** The reaching sequence used when a companion accepts a consumable. */
export function createReachPoses({ getVrmFactor }) {
  const vrmAngle = createVrmAngle(getVrmFactor);

  const EXTENDING_ARMS_POSES = {
    extendingArms1: {
      head: eulerAngles(0, 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(0, 0, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(-80), -32, vrmAngle(77)),
      rightLowerArm: eulerAngles(vrmAngle(-8), 0, vrmAngle(16)),
      leftUpperArm: eulerAngles(vrmAngle(-80), 32, vrmAngle(-77)),
      leftLowerArm: eulerAngles(vrmAngle(-8), 0, vrmAngle(-16)),

      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(vrmAngle(-20), 0, 0),
      rightHand: eulerAngles(vrmAngle(-20), 0, 0),
    },
    extendingArms2: {
      head: eulerAngles(0, 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(0, 0, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(-80), -32, vrmAngle(77)),
      rightLowerArm: eulerAngles(vrmAngle(-8), 0, vrmAngle(16)),
      leftUpperArm: eulerAngles(vrmAngle(-80), 32, vrmAngle(-77)),
      leftLowerArm: eulerAngles(vrmAngle(-8), 0, vrmAngle(-16)),

      leftHand: eulerAngles(vrmAngle(-20), 0, vrmAngle(-25)),
      rightHand: eulerAngles(vrmAngle(-20), 0, vrmAngle(25)),

      rightIndexDistal: eulerAngles(0, 0, vrmAngle(48)),
      rightIndexIntermediate: eulerAngles(0, 0, vrmAngle(50)),
      rightIndexProximal: eulerAngles(0, 0, vrmAngle(50)),
      rightMiddleDistal: eulerAngles(0, 0, vrmAngle(48)),
      rightMiddleIntermediate: eulerAngles(0, 0, vrmAngle(50)),
      rightMiddleProximal: eulerAngles(0, 0, vrmAngle(50)),
      rightRingDistal: eulerAngles(0, 0, vrmAngle(48)),
      rightRingIntermediate: eulerAngles(0, 0, vrmAngle(50)),
      rightRingProximal: eulerAngles(0, 0, vrmAngle(50)),
      rightLittleDistal: eulerAngles(0, 0, vrmAngle(48)),
      rightLittleIntermediate: eulerAngles(0, 0, vrmAngle(50)),
      rightLittleProximal: eulerAngles(0, 0, vrmAngle(50)),
      rightThumbDistal: eulerAngles(0, -50, vrmAngle(45)),
      rightThumbProximal: eulerAngles(0, 0, 0),

      leftIndexDistal: eulerAngles(0, 0, vrmAngle(-48)),
      leftIndexIntermediate: eulerAngles(0, 0, vrmAngle(-50)),
      leftIndexProximal: eulerAngles(0, 0, vrmAngle(-50)),
      leftMiddleDistal: eulerAngles(0, 0, vrmAngle(-48)),
      leftMiddleIntermediate: eulerAngles(0, 0, vrmAngle(-50)),
      leftMiddleProximal: eulerAngles(0, 0, vrmAngle(-50)),
      leftRingDistal: eulerAngles(0, 0, vrmAngle(-48)),
      leftRingIntermediate: eulerAngles(0, 0, vrmAngle(-50)),
      leftRingProximal: eulerAngles(0, 0, vrmAngle(-50)),
      leftLittleDistal: eulerAngles(0, 0, vrmAngle(-48)),
      leftLittleIntermediate: eulerAngles(0, 0, vrmAngle(-50)),
      leftLittleProximal: eulerAngles(0, 0, vrmAngle(-50)),
      leftThumbDistal: eulerAngles(0, 50, vrmAngle(-45)),
      leftThumbProximal: eulerAngles(0, 0, 0),
    },

  }

  const EXTENDING_ARMS_CLIP = {
    duration: 1.1,
    speed: 1,
    vars: {
      yaw: 0,
      pitch: 0
    },
    keyframes: [
      { t: 0.0, pose: "extendingArms1", ease: "easeInOut" },
      { t: 0.55, pose: "extendingArms2", ease: "easeInOut" },
      { t: 1.1, pose: "extendingArms1", ease: "easeInOut" },
    ],
    events: [
      { t: 0.0, expression: "relaxed" },
    ]
  };

  return { EXTENDING_ARMS_POSES, EXTENDING_ARMS_CLIP };
}
