import { eulerAngles, createVrmAngle } from './pose-syntax.js';

/** Eating and recovery poses; prop visibility is owned by the scene. */
export function createBurgerPoses({ getVrmFactor, hideActiveConsumableDuringConsume }) {
  const vrmAngle = createVrmAngle(getVrmFactor);

  const CONSUME_BURGER_POSES = {
    consumePlaceholder: {
      head: eulerAngles(vrmAngle(35), 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(0, 0, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(-40), -32, vrmAngle(72)),
      rightLowerArm: eulerAngles(vrmAngle(-25), 2, vrmAngle(81)),
      leftUpperArm: eulerAngles(vrmAngle(-40), 32, vrmAngle(-72)),
      leftLowerArm: eulerAngles(vrmAngle(-25), -2, vrmAngle(-81)),

      leftHand: eulerAngles(vrmAngle(-20), 3, 0),
      rightHand: eulerAngles(vrmAngle(-20), -3, 0),

      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),

    },
    consumePlaceholder2: {
      head: eulerAngles(vrmAngle(20), 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(vrmAngle(-5), 0, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(-40), -32, vrmAngle(72)),
      rightLowerArm: eulerAngles(vrmAngle(-21), 2, vrmAngle(71)),
      leftUpperArm: eulerAngles(vrmAngle(-40), 32, vrmAngle(-72)),
      leftLowerArm: eulerAngles(vrmAngle(-21), -2, vrmAngle(-71)),

      leftHand: eulerAngles(vrmAngle(-20), 3, 0),
      rightHand: eulerAngles(vrmAngle(-20), -3, 0),

      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),

    },
    consumePlaceholder3: {
      head: eulerAngles(vrmAngle(20), 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(vrmAngle(5), 0, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(-73), -47, vrmAngle(51)),
      rightLowerArm: eulerAngles(vrmAngle(-10), 9, vrmAngle(112)),
      leftUpperArm: eulerAngles(vrmAngle(-73), 47, vrmAngle(-51)),
      leftLowerArm: eulerAngles(vrmAngle(-9), -9, vrmAngle(-112)),

      leftHand: eulerAngles(vrmAngle(-20), 3, 0),
      rightHand: eulerAngles(vrmAngle(-20), -3, 0),

      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),

    },
  };

  const CONSUME_BURGER_END_POSES = {
    consumeBurgerEnd1: {
      head: eulerAngles(vrmAngle(25), 0, 0),
      neck: eulerAngles(vrmAngle(5), 0, 0),
      spine: eulerAngles(vrmAngle(0), -1, vrmAngle(1)),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(0), -0, vrmAngle(75)),
      rightLowerArm: eulerAngles(vrmAngle(-0), 0, vrmAngle(7)),
      leftUpperArm: eulerAngles(vrmAngle(-3), 2, vrmAngle(-60)),
      leftLowerArm: eulerAngles(vrmAngle(-65), -60, vrmAngle(-121)),
      leftHand: eulerAngles(vrmAngle(-0), 0, vrmAngle(-43)),
      rightHand: eulerAngles(vrmAngle(-0), -0, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
    },
    consumeBurgerEnd2: {
      head: eulerAngles(vrmAngle(0), 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(vrmAngle(0), 1, vrmAngle(1)),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(0), -0, vrmAngle(75)),
      rightLowerArm: eulerAngles(vrmAngle(-0), 0, vrmAngle(7)),
      leftUpperArm: eulerAngles(vrmAngle(-3), 2, vrmAngle(-60)),
      leftLowerArm: eulerAngles(vrmAngle(-65), -47, vrmAngle(-121)),
      leftHand: eulerAngles(vrmAngle(-0), 0, vrmAngle(-43)),
      rightHand: eulerAngles(vrmAngle(-0), -0, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
    },
    consumeBurgerEnd3: {
      head: eulerAngles(vrmAngle(25), 0, 0),
      neck: eulerAngles(vrmAngle(5), 0, 0),
      spine: eulerAngles(vrmAngle(0), -1, vrmAngle(-1)),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(0), -0, vrmAngle(75)),
      rightLowerArm: eulerAngles(vrmAngle(-0), 0, vrmAngle(7)),
      leftUpperArm: eulerAngles(vrmAngle(-3), 2, vrmAngle(-53)),
      leftLowerArm: eulerAngles(vrmAngle(-65), -47, vrmAngle(-121)),
      leftHand: eulerAngles(vrmAngle(-0), 0, vrmAngle(-43)),
      rightHand: eulerAngles(vrmAngle(-0), -0, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
    },
    consumeBurgerEnd4: {
      head: eulerAngles(vrmAngle(0), 0, 0),
      neck: eulerAngles(0, 0, 0),
      spine: eulerAngles(vrmAngle(0), 1, vrmAngle(-1)),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(0), -0, vrmAngle(75)),
      rightLowerArm: eulerAngles(vrmAngle(-0), 0, vrmAngle(7)),
      leftUpperArm: eulerAngles(vrmAngle(-3), 37, vrmAngle(-53)),
      leftLowerArm: eulerAngles(vrmAngle(-65), -64, vrmAngle(-133)),
      leftHand: eulerAngles(vrmAngle(-0), 0, vrmAngle(-43)),
      rightHand: eulerAngles(vrmAngle(-0), -0, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
    },
    consumeBurgerEnd5: {
      head: eulerAngles(vrmAngle(25), 0, 0),
      neck: eulerAngles(vrmAngle(5), 0, 0),
      spine: eulerAngles(vrmAngle(0), -1, vrmAngle(1)),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(vrmAngle(0), -0, vrmAngle(75)),
      rightLowerArm: eulerAngles(vrmAngle(-0), 0, vrmAngle(7)),
      leftUpperArm: eulerAngles(vrmAngle(-3), 20, vrmAngle(-60)),
      leftLowerArm: eulerAngles(vrmAngle(-70), -70, vrmAngle(-128)),
      leftHand: eulerAngles(vrmAngle(-0), 0, vrmAngle(-43)),
      rightHand: eulerAngles(vrmAngle(-0), -0, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
    },
  };

  const CONSUME_BURGER_CLIP = {
    name: "consumeBurger",
    loop: false,
    duration: 1.25,
    speed: 0.7,
    vars: { yaw: 0, pitch: 0 },
    keyframes: [
      { t: 0, pose: "consumePlaceholder", ease: "easeInOut" },
      { t: 0.55, pose: "consumePlaceholder2", ease: "easeInOut" },
      { t: 1.25, pose: "consumePlaceholder3", ease: "easeInOut" },
    ],
    events: [
      { t: 0.35, expression: "openMouthEating" },
      { t: 0.75, fn: () => hideActiveConsumableDuringConsume() },
      { t: 1.1, expression: "relaxed" },
    ],
  };

  const CONSUME_BURGER_END_CLIP = {
    name: "consumeBurgerEnd",
    loop: false,
    duration: 2.2,
    speed: .9,
    vars: { yaw: 0, pitch: 0 },
    keyframes: [
      { t: 0.0, pose: "consumeBurgerEnd1", ease: "easeInOut" },
      { t: 0.25, pose: "consumeBurgerEnd2", ease: "easeInOut" },
      { t: 0.5, pose: "consumeBurgerEnd3", ease: "easeInOut" },
      { t: 0.75, pose: "consumeBurgerEnd4", ease: "easeInOut" },
      { t: 1.0, pose: "consumeBurgerEnd5", ease: "easeInOut" },
      { t: 1.2, pose: "consumeBurgerEnd1", ease: "easeInOut" },
      { t: 1.4, pose: "consumeBurgerEnd2", ease: "easeInOut" },
      { t: 1.6, pose: "consumeBurgerEnd3", ease: "easeInOut" },
      { t: 1.8, pose: "consumeBurgerEnd4", ease: "easeInOut" },
      { t: 2.0, pose: "consumeBurgerEnd5", ease: "easeInOut" },
      { t: 2.2, pose: "consumeBurgerEnd1", ease: "easeInOut" },
    ],
    events: [

    ]
  };

  return { CONSUME_BURGER_POSES, CONSUME_BURGER_END_POSES, CONSUME_BURGER_CLIP, CONSUME_BURGER_END_CLIP };
}
