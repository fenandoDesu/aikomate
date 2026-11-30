import { eulerAngles, createVrmAngle } from './pose-syntax.js';

/** Volleyball poses; root motion and ball release are supplied as scene effects. */
export function createVolleyballPoses({ getVrmFactor, setAvatarYTarget, launchVolleyReturnBall }) {
  const vrmAngle = createVrmAngle(getVrmFactor);

  const VOLLEY_JUMPING_CLIP = {
    loop: false,
    duration: 3,
    speed: 1.,
    vars: {
      yaw: 0,
      pitch: 0,
      weight: 0,
    },
    keyframes: [
      { t: 0.0, pose: "volleyReady", ease: "easeOut" },
      { t: 0.35, pose: "volleyReadyAndSquat", ease: "easeOut" },
      { t: 0.5, pose: "volleySquat", ease: "easeOut" },
      { t: 0.7, pose: "volleyHit", ease: "easeOut" },
      { t: 1.0, pose: "volleyFall", ease: "easeIn" },
      { t: 1.4, pose: "volleyReady", ease: "easeOut" }
    ],
    events: [
      { t: 0.0, fn: () => setAvatarYTarget(0.0, 0.25, "easeOut") },
      { t: 0.3, fn: () => setAvatarYTarget(-0.15, 0.3, "easeOut") },
      { t: 0.65, fn: () => setAvatarYTarget(0.25, 0.25, "easeInOut") },
      { t: 0.65, fn: () => launchVolleyReturnBall() },
      { t: 1.1, fn: () => setAvatarYTarget(-0.1, 0.25, "easeOut") },
      { t: 1.4, fn: () => setAvatarYTarget(0.0, 0.2, "easeOut") },
    ]
  };

  const VOLLEY_JUMPING_POSES = {
    volleyReady: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles((t, v) => - Math.cos(t) * 1.8 * getVrmFactor(), 0, (t, v) => Math.sin(t) * 2 + 75 * getVrmFactor()),
      rightLowerArm: eulerAngles(0, (t, v) => Math.cos(t * 3) * 4 + 25, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 10 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => - Math.sin(t) * 1.7 * getVrmFactor(), -0, (t, v) => Math.cos(t) * 2 - 75 * getVrmFactor()),
      leftLowerArm: eulerAngles(0, (t, v) => Math.sin(t * 2.6) * 4 - 25, (t, v) => Math.cos(t) * 2 + 10 * getVrmFactor()),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, -0),
      leftHand: eulerAngles(0, 0, (t, v) => - Math.cos(t * 2.6) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => - Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20 * getVrmFactor()),
    },
    volleyReadyAndSquat: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(vrmAngle(15), (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() + 5 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-60), 0, vrmAngle(20)),
      rightUpperLeg: eulerAngles(vrmAngle(-60), 0, vrmAngle(-20)),
      leftLowerLeg: eulerAngles(vrmAngle(60), -15, 0),
      rightLowerLeg: eulerAngles(vrmAngle(60), 15, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 15, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -15, vrmAngle(10)),
      rightUpperArm: eulerAngles((t, v) => -Math.cos(t) * 1.8 * getVrmFactor(), 10, (t, v) => -Math.sin(t) * 2 * getVrmFactor() + 65 * getVrmFactor()),
      rightLowerArm: eulerAngles(vrmAngle(30), (t, v) => Math.cos(t * 3) * 4 + 45, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 55 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => -Math.sin(t) * 1.7 * getVrmFactor(), -10, (t, v) => - Math.cos(t) * 2 * getVrmFactor() - 65 * getVrmFactor()),
      leftLowerArm: eulerAngles(vrmAngle(30), (t, v) => Math.sin(t * 2.6) * 4 - 45, (t, v) => - Math.cos(t) * 2 * getVrmFactor() + 55 * getVrmFactor()),
      leftHand: eulerAngles(0, 0, (t, v) => -Math.cos(t * 2.6) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => -Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20 * getVrmFactor()),
    },
    volleySquat: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() - 15 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(vrmAngle(15), (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() + 25 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-60), 0, vrmAngle(20)),
      rightUpperLeg: eulerAngles(vrmAngle(-60), 0, vrmAngle(-20)),
      leftLowerLeg: eulerAngles(vrmAngle(60), -15, 0),
      rightLowerLeg: eulerAngles(vrmAngle(60), 15, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 15, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -15, vrmAngle(10)),
      rightUpperArm: eulerAngles((t, v) => - Math.cos(t) * 1.8 * getVrmFactor(), 50, (t, v) => -Math.sin(t) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightLowerArm: eulerAngles(vrmAngle(25), (t, v) => Math.cos(t * 3) * 4 + 45, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 70 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => -Math.sin(t) * 1.7 * getVrmFactor(), -50, (t, v) => - Math.cos(t) * 2 * getVrmFactor() - 20 * getVrmFactor()),
      leftLowerArm: eulerAngles(vrmAngle(25), (t, v) => Math.sin(t * 2.6) * 4 - 45, (t, v) => -Math.cos(t) * 2 * getVrmFactor() + 70 * getVrmFactor()),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20 * getVrmFactor()),
    },
    volleyHit: {
      head: eulerAngles((t, v) => v.pitch * 0.4 - 25 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-5), 0, vrmAngle(5)),
      rightUpperLeg: eulerAngles(vrmAngle(-5), 0, vrmAngle(-5)),
      leftLowerLeg: eulerAngles(vrmAngle(5), 10, 0),
      rightLowerLeg: eulerAngles(vrmAngle(5), -10, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 10, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -10, vrmAngle(10)),
      rightUpperArm: eulerAngles((t, v) => -Math.cos(t) * 1.8 * getVrmFactor() - 10 * getVrmFactor(), 45, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 90 * getVrmFactor()),
      rightLowerArm: eulerAngles(vrmAngle(-10), 10, vrmAngle(-5)),
      leftUpperArm: eulerAngles((t, v) => -Math.sin(t) * 1.7 * getVrmFactor() - 10 * getVrmFactor(), -45, (t, v) => - Math.cos(t) * 2 * getVrmFactor() + 90 * getVrmFactor()),
      leftLowerArm: eulerAngles(vrmAngle(-10), -10, vrmAngle(5)),
      leftHand: eulerAngles(0, 0, (t, v) => -Math.cos(t * 2.6) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => -Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20 * getVrmFactor()),
    },
    volleyFall: {
      head: eulerAngles((t, v) => v.pitch * 0.4 + 5 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(vrmAngle(15), (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() + 25 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-70), -10, vrmAngle(5)),
      rightUpperLeg: eulerAngles(vrmAngle(-70), 10, vrmAngle(-5)),
      leftLowerLeg: eulerAngles(vrmAngle(70), -0, 0),
      rightLowerLeg: eulerAngles(vrmAngle(70), 0, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 0, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -0, vrmAngle(10)),
      rightUpperArm: eulerAngles((t, v) => - Math.cos(t) * 1.8 * getVrmFactor(), 50, (t, v) => -Math.sin(t) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightLowerArm: eulerAngles(vrmAngle(25), (t, v) => Math.cos(t * 3) * 4 + 45, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 45 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => -Math.sin(t) * 1.7 * getVrmFactor(), -50, (t, v) => - Math.cos(t) * 2 * getVrmFactor() - 20 * getVrmFactor()),
      leftLowerArm: eulerAngles(vrmAngle(25), (t, v) => Math.sin(t * 2.6) * 4 - 45, (t, v) => -Math.cos(t) * 2 * getVrmFactor() + 45 * getVrmFactor()),
      leftHand: eulerAngles(0, 0, (t, v) => -Math.cos(t * 2.6) * 2 * getVrmFactor() + 20),
      rightHand: eulerAngles(0, 0, (t, v) => -Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20),
    }

  };

  const VOLLEY_CLIP = {
    loop: false,
    duration: 3,
    speed: .85,
    vars: {
      yaw: 0,
      pitch: 0,
      weight: 0,
    },
    keyframes: [
      { t: 0.0, pose: "volleyReady", ease: "easeOut" },
      { t: 0.35, pose: "volleyReadyAndSquat", ease: "easeOut" },
      { t: 0.6, pose: "volleySquat", ease: "easeOut" },
      { t: 0.8, pose: "volleyHit", ease: "easeOut" },
      { t: 1.4, pose: "volleyReady", ease: "easeOut" }
    ],
    events: [
      { t: 0.3, fn: () => setAvatarYTarget(-0.2, 0.35, "easeOut") },
      { t: 0.75, fn: () => setAvatarYTarget(0.0, 0.35, "easeOut") },
      { t: 0.75, fn: () => launchVolleyReturnBall() },
    ]
  };

  const VOLLEY_WAIT_CLIP = {
    loop: true,
    duration: 1,
    speed: 1,
    vars: { yaw: 0, pitch: 0, weight: 0 },
    keyframes: [
      { t: 0.0, pose: "volleyReady", ease: "linear" },
      { t: 1.0, pose: "volleyReady", ease: "linear" }
    ],
    events: []
  };

  const VOLLEY_POSES = {
    volleyReady: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles((t, v) => - Math.cos(t) * 1.8 * getVrmFactor(), 0, (t, v) => Math.sin(t) * 2 + 75 * getVrmFactor()),
      rightLowerArm: eulerAngles(0, (t, v) => Math.cos(t * 3) * 4 + 25, (t, v) => -Math.sin(t) * 2 * getVrmFactor() - 10 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => - Math.sin(t) * 1.7 * getVrmFactor(), -0, (t, v) => Math.cos(t) * 2 - 75 * getVrmFactor()),
      leftLowerArm: eulerAngles(0, (t, v) => Math.sin(t * 2.6) * 4 - 25, (t, v) => Math.cos(t) * 2 + 10 * getVrmFactor()),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      leftHand: eulerAngles(0, 0, (t, v) => Math.cos(t * 2.6) * 2 + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => Math.sin(t * 2.6) * 1.9 - 20 * getVrmFactor()),
    },
    volleyReadyAndSquat: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(vrmAngle(15), (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() + 5 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-80), 0, vrmAngle(30)),
      rightUpperLeg: eulerAngles(vrmAngle(-80), 0, vrmAngle(-30)),
      leftLowerLeg: eulerAngles(vrmAngle(80), -15, 0),
      rightLowerLeg: eulerAngles(vrmAngle(80), 15, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 15, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -15, vrmAngle(10)),
      rightUpperArm: eulerAngles((t, v) => -Math.cos(t) * 1.8 * getVrmFactor(), 0, (t, v) => - Math.sin(t) * 2 * getVrmFactor() + 65 * getVrmFactor()),
      rightLowerArm: eulerAngles(0, (t, v) => Math.cos(t * 3) * 4 + 25, (t, v) => Math.sin(t) * 2 - 10 * getVrmFactor()),
      leftUpperArm: eulerAngles((t, v) => -Math.sin(t) * 1.7 * getVrmFactor(), -0, (t, v) => - Math.cos(t) * 2 * getVrmFactor() - 65 * getVrmFactor()),
      leftLowerArm: eulerAngles(0, (t, v) => Math.sin(t * 2.6) * 4 - 25, (t, v) => -Math.cos(t) * 2 * getVrmFactor() + 10 * getVrmFactor()),
      leftHand: eulerAngles(0, 0, (t, v) => - Math.cos(t * 2.6) * 2 * getVrmFactor() + 20 * getVrmFactor()),
      rightHand: eulerAngles(0, 0, (t, v) => - Math.sin(t * 2.6) * 1.9 * getVrmFactor() - 20 * getVrmFactor()),
    },
    volleySquat: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(vrmAngle(15), (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() - 5 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(vrmAngle(-80), 0, vrmAngle(30)),
      rightUpperLeg: eulerAngles(vrmAngle(-80), 0, vrmAngle(-30)),
      leftLowerLeg: eulerAngles(vrmAngle(80), -15, 0),
      rightLowerLeg: eulerAngles(vrmAngle(80), 15, 0),
      leftFoot: eulerAngles(vrmAngle(-10), 15, vrmAngle(-10)),
      rightFoot: eulerAngles(vrmAngle(-10), -15, vrmAngle(10)),
      rightUpperArm: eulerAngles(0, 90, vrmAngle(45)),
      rightLowerArm: eulerAngles(vrmAngle(-90), 0, vrmAngle(5)),
      leftUpperArm: eulerAngles(0, -90, vrmAngle(-45)),
      leftLowerArm: eulerAngles(vrmAngle(-90), 0, vrmAngle(-5)),
      leftHand: eulerAngles(vrmAngle(70), 0, 0),
      rightHand: eulerAngles(vrmAngle(70), 0, 0),
    },
    volleyHit: {
      head: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      neck: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      hips: eulerAngles(0, (t, v) => v.yaw * 0.4, 0),
      spine: eulerAngles((t, v) => v.pitch * 0.4 * getVrmFactor() - 15 * getVrmFactor(), (t, v) => v.yaw * 0.8, 0),
      leftUpperLeg: eulerAngles(0, 0, 0),
      rightUpperLeg: eulerAngles(0, 0, 0),
      leftLowerLeg: eulerAngles(0, 0, 0),
      rightLowerLeg: eulerAngles(0, 0, 0),
      leftFoot: eulerAngles(0, 0, 0),
      rightFoot: eulerAngles(0, 0, 0),
      rightUpperArm: eulerAngles(0, 95, 20),
      rightLowerArm: eulerAngles(vrmAngle(-90), 0, vrmAngle(5)),
      leftUpperArm: eulerAngles(0, -95, -20),
      leftLowerArm: eulerAngles(vrmAngle(-90), 0, vrmAngle(-5)),
      leftHand: eulerAngles(-0, 0, 0),
      rightHand: eulerAngles(-0, 0, 0),
    }
  };

  return { VOLLEY_JUMPING_CLIP, VOLLEY_JUMPING_POSES, VOLLEY_CLIP, VOLLEY_WAIT_CLIP, VOLLEY_POSES };
}
