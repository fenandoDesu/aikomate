import * as THREE from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Running mean avoids frame-to-frame noise; the correction remains symmetric and bounded. */
export function updateSeatedHandCorrection(state, distance, minimum = 0.04, maximum = 0.07) {
  state.samples += 1;
  state.meanDistance += (distance - state.meanDistance) / state.samples;
  if (state.meanDistance <= minimum) state.correction = Math.min(20, state.correction + distance * 7);
  else if (state.meanDistance >= maximum) state.correction = Math.max(-20, state.correction - distance * 7);
  return state.correction;
}

/** Seated variants write bones; seat/stand anchor controllers own surface alignment. */
export function createSeatedPoses({ getContext, writePose, getPoseBaseQuat, followMouse, setFingerToIdle, distanceBetweenBones, layingDownPosition, playBreathing }) {
  const pose = createDegreePoseWriter(writePose);

  const hands = new WeakMap();
  function getHandState(model) {
    if (!hands.has(model)) hands.set(model, { samples: 0, meanDistance: 0, correction: 0 });
    return hands.get(model);
  }
  function sittingAnimation(vrm, body, t, variant) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.6;
    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit) * 45;
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit) * 60;
    const sitAnimId = 9 + variant;

    // Ensure shoulders reset after vroidpose (sitting doesn't touch shoulders)
    writePose("leftShoulder", getPoseBaseQuat("leftShoulder"), { weight: 1, priority: 90, animationId: sitAnimId });
    writePose("rightShoulder", getPoseBaseQuat("rightShoulder"), { weight: 1, priority: 90, animationId: sitAnimId });

    switch (variant) {
      case 0: {
        followMouse(vrm, t, body);
        pose("head", [(20 + pitch + Math.sin(t) * 10) * vrmFactor, yaw + Math.sin(t) * 2, (Math.cos(t * 2) * 15) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("neck", [Math.sin(t) * 3, Math.sin(t) * 1, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 9 });

        pose("spine", [(-20 + Math.cos(t) * 1) * vrmFactor, 0, (Math.sin(t) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 9 });

        pose("rightUpperArm", [0, -60, 50 * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("leftUpperArm", [0, 60, -50 * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("rightLowerArm", [0, 0, 0], { weight: 1, priority: 90, animationId: 9 });
        pose("leftLowerArm", [Math.sin(t) * 4, 0, Math.cos(t) * 4], { weight: 1, priority: 90, animationId: 9 });

        pose("rightHand", [10, 0, -55 * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("leftHand", [10 + Math.cos(t) * 10, 0, (55 + Math.sin(t * 2) * 5) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });

        pose("rightUpperLeg", [(-90 + Math.sin(t * 2 + 80) * 2) * vrmFactor, 0, (Math.sin(t * 1.4 + 40) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("leftUpperLeg", [(-90 + Math.cos(t * 2 + 80) * 2) * vrmFactor, 0, (Math.cos(t * 1.4 + 40) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("rightLowerLeg", [(90 + Math.sin(t * 2 + 80) * 25) * vrmFactor, 0, (Math.cos(t * 1.4 + 40) * 3) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });
        pose("leftLowerLeg", [(90 + Math.cos(t * 2 + 80) * 25) * vrmFactor, 0, (Math.sin(t * 1.4 + 40) * 3) * vrmFactor], { weight: 1, priority: 90, animationId: 9 });

        pose("rightFoot", [(50 + Math.cos(t * 2 + 80) * 25) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 9 });
        pose("leftFoot", [(50 + Math.sin(t * 2 + 80) * 25) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 9 });

        setFingerToIdle(t, 1, 90, 9);
        break;
      }
      case 1: {
        followMouse(vrm, t, body);
        pose("head", [(-20 + pitch + Math.sin(t) * 5) * vrmFactor, yaw - Math.sin(t) * 2, Math.cos(t * 2) * 8], { weight: 1, priority: 90, animationId: 10 });
        pose("neck", [Math.sin(t) * 3, Math.sin(t) * 1, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 10 });

        pose("spine", [(20 + Math.cos(t) * 1) * vrmFactor, 0, Math.sin(t) * 2], { weight: 1, priority: 90, animationId: 10 });
        pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 10 });

        pose("rightUpperArm", [-35 * vrmFactor, 0, 100 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftUpperArm", [-35 * vrmFactor, 0, -100 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightLowerArm", [0, 0, 0], { weight: 1, priority: 90, animationId: 10 });
        pose("leftLowerArm", [0, 0, 0], { weight: 1, priority: 90, animationId: 10 });

        pose("rightHand", [90 * vrmFactor, 0, -60 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftHand", [90 * vrmFactor, 0, 60 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });

        pose("rightUpperLeg", [-75 * vrmFactor, 60, -10 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftUpperLeg", [-75 * vrmFactor, -60, 10 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightLowerLeg", [150 * vrmFactor, 60, 5 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftLowerLeg", [150 * vrmFactor, -60, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });

        pose("rightFoot", [40 * vrmFactor, -50 + Math.sin(t * 2) * 5, 0], { weight: 1, priority: 90, animationId: 10 });
        pose("leftFoot", [40 * vrmFactor, 50 + Math.cos(t * 1.9) * 6, 0], { weight: 1, priority: 90, animationId: 10 });

        pose("rightIndexDistal", [0, 0, (30 + Math.sin(t * 1.2) * 4) * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightIndexIntermediate", [0, 0, (50 + Math.sin(t * 1.5) * 12) * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightIndexProximal", [(Math.cos(t) * 15) * vrmFactor, 0, (20 + Math.sin(t * 2) * 20) * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightMiddleIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightMiddleDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightMiddleProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightRingDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightRingIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightRingProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightLittleDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightLittleIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightLittleProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("rightThumbDistal", [0, -90 * vrmFactor, 0], { weight: 1, priority: 90, animationId: 10 });
        pose("rightThumbProximal", [0, -90 * vrmFactor, 0], { weight: 1, priority: 90, animationId: 10 });

        pose("leftIndexDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftIndexIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftIndexProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftMiddleDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftMiddleIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftMiddleProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftRingDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftRingIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftRingProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftLittleDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftLittleIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftLittleProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 10 });
        pose("leftThumbDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 10 });
        pose("leftThumbProximal", [0, -30, 0], { weight: 1, priority: 90, animationId: 10 });
        break;
      }
      case 2: {
        followMouse(vrm, t, body);
        pose("head", [(pitch + Math.sin(t) * 5) * vrmFactor, yaw - Math.sin(t) * 2, Math.cos(t * 2) * 8], { weight: 1, priority: 90, animationId: 11 });
        pose("neck", [Math.sin(t) * 3, Math.sin(t) * 1, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 11 });

        pose("spine", [Math.cos(t) * 1, 0, Math.sin(t) * 2], { weight: 1, priority: 90, animationId: 11 });
        pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 11 });

        pose("rightUpperArm", [-15 * vrmFactor, 0, 80 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftUpperArm", [-35 * vrmFactor, -10 * vrmFactor, -80 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("rightLowerArm", [0, 20, 0], { weight: 1, priority: 90, animationId: 11 });
        pose("leftLowerArm", [(Math.sin(t * 1.4 + 40) * 2) * vrmFactor, -45 + Math.cos(t * 1.4 + 40) * 2, -30 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });

        pose("rightHand", [70 * vrmFactor, 0, (-50 + Math.sin(t * 2.2 + 40) * 8) * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftHand", [(60 + Math.sin(t * 1.4 + 40) * 5) * vrmFactor, 20 * vrmFactor, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });

        pose("rightUpperLeg", [-100 * vrmFactor, 0, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftUpperLeg", [(-115 + Math.cos(t * 1.4 + 40) * 2) * vrmFactor, 0, -12 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("rightLowerLeg", [(90 + Math.cos(t * 2 + 80) * 25) * vrmFactor, -10, (5 + Math.sin(t * 1.4 + 40) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftLowerLeg", [(90 + Math.sin(t * 1.4 + 40) * 2) * vrmFactor, 0, (-35 + Math.cos(t * 2 + 80) * 4) * vrmFactor], { weight: 1, priority: 90, animationId: 11 });

        pose("rightFoot", [(20 + Math.sin(t * 2 + 80) * 25) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 11 });
        pose("leftFoot", [(30 + Math.cos(t * 1.4 + 40) * 10) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 11 });

        pose("leftIndexDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftIndexIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftIndexProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftMiddleDistal", [0, 0, -40 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftMiddleIntermediate", [0, 0, -30 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftMiddleProximal", [0, 0, -30 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftRingDistal", [0, 0, -50 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftRingIntermediate", [0, 0, -40 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftRingProximal", [0, 0, -30 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftLittleDistal", [0, 0, -50 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftLittleIntermediate", [0, 0, -40 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftLittleProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 11 });
        pose("leftThumbDistal", [0, 20 * vrmFactor, 0], { weight: 1, priority: 90, animationId: 11 });
        pose("leftThumbProximal", [0, 40 * vrmFactor, 0], { weight: 1, priority: 90, animationId: 11 });
        break;
      }
      case 3: {
        const distBetweenHands = distanceBetweenBones(body.rightIndexDistal, body.leftIndexDistal);
        const minDis = 0.04;
        const maxDis = 0.07;

        const handCorrection = updateSeatedHandCorrection(getHandState(vrm), distBetweenHands, minDis, maxDis);

        pose("head", [(pitch + Math.cos(t) * 6) * vrmFactor, yaw - Math.cos(t) * 3, Math.sin(t * 2) * 10], { weight: 1, priority: 90, animationId: 12 });
        pose("neck", [Math.sin(t) * 3, Math.sin(t) * 1, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 12 });

        pose("spine", [Math.sin(t) * 1 + pitch / 4 * vrmFactor, yaw / 4, Math.cos(t) * 2], { weight: 1, priority: 90, animationId: 12 });
        pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 10 });

        pose("rightUpperArm", [-15 * vrmFactor, 60, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftUpperArm", [-15 * vrmFactor, -60, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightLowerArm", [(-13 - handCorrection + Math.sin(t * 5) * 3) * vrmFactor, 35, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftLowerArm", [(-13 - handCorrection + Math.sin(t * 5) * 3) * vrmFactor, -35, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });

        pose("rightHand", [(-35 + Math.cos(t * 2) * 2) * vrmFactor, 50, 60 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftHand", [(-35 + Math.cos(t * 2) * 2) * vrmFactor, -50, -60 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });

        pose("rightUpperLeg", [-90 * vrmFactor, 0, Math.cos(t * 2.4) * 2], { weight: 1, priority: 90, animationId: 12 });
        pose("leftUpperLeg", [-90 * vrmFactor, 0, Math.sin(t * 2.2) * 2], { weight: 1, priority: 90, animationId: 12 });
        pose("rightLowerLeg", [(90 + Math.sin(t * 2.4) * 26) * vrmFactor, 0, Math.cos(t * 1.4) * 6], { weight: 1, priority: 90, animationId: 12 });
        pose("leftLowerLeg", [(90 + Math.cos(t * 2.2) * 23) * vrmFactor, 0, Math.sin(t * 1.5) * 5], { weight: 1, priority: 90, animationId: 12 });

        pose("rightFoot", [(30 + Math.cos(t * 2.4) * 15) * vrmFactor, 0, Math.sin(t * 2.4) * 2], { weight: 1, priority: 90, animationId: 12 });
        pose("leftFoot", [(30 + Math.sin(t * 2.4) * 15) * vrmFactor, 0, Math.cos(t * 2.4) * 2], { weight: 1, priority: 90, animationId: 12 });

        pose("rightIndexDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 12 });
        pose("rightIndexIntermediate", [0, 0, 0], { weight: 1, priority: 90, animationId: 12 });
        pose("rightIndexProximal", [Math.sin(t) * 2, 0, Math.cos(t) * 2], { weight: 1, priority: 90, animationId: 12 });
        pose("rightMiddleIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightMiddleDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightMiddleProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightRingDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightRingIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightRingProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightLittleDistal", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightLittleIntermediate", [0, 0, 95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightLittleProximal", [0, 0, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("rightThumbDistal", [0, 0, 70], { weight: 1, priority: 90, animationId: 12 });
        pose("rightThumbProximal", [30, 0, 0], { weight: 1, priority: 90, animationId: 12 });

        pose("leftIndexDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 12 });
        pose("leftIndexIntermediate", [0, 0, 0], { weight: 1, priority: 90, animationId: 12 });
        pose("leftIndexProximal", [Math.sin(t) * 2, 0, (-0 + Math.cos(t) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftMiddleDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftMiddleIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftMiddleProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftRingDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftRingIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftRingProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftLittleDistal", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftLittleIntermediate", [0, 0, -95 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftLittleProximal", [0, 0, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 12 });
        pose("leftThumbDistal", [0, 0, 70], { weight: 1, priority: 90, animationId: 12 });
        pose("leftThumbProximal", [30, 0, 0], { weight: 1, priority: 90, animationId: 12 });
        break;
      }
      case 4: {
        layingDownPosition(vrm, t, body);
        break;
      }
    }
    playBreathing(t);

  }
  return { sittingAnimation };
}
