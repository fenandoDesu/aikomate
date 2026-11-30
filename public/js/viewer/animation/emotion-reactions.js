import * as THREE from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Speech-reaction gestures write through the pose composer, respecting its layer policy. */
export function createEmotionReactions({ getContext, writePose, hipSwing, defineExpression, setFingerToIdle, setBlinkRhythm }) {
  const pose = createDegreePoseWriter(writePose);
  function laughingReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);
    pose("head", [(pitch * 55 + Math.cos(t) * 6) * vrmFactor, yaw * 45 - Math.cos(t) * 3, Math.sin(t * 2) * 10], { weight: 1, priority: 20, animationId: 13 });
    pose("neck", [(pitch * 30 + Math.cos(t) * 3) * vrmFactor, yaw * 25 - Math.cos(t) * 1.5, -10 + Math.sin(t * 2) * 5], { weight: 1, priority: 20, animationId: 13 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    pose("spine", [(pitch * 30 + Math.cos(t) * 2) * vrmFactor, yaw * 25, Math.sin(t) * 2], { weight: 1, priority: 20, animationId: 13 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 13 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 13 });

    pose("rightUpperArm", [Math.cos(t * 0.8) * 2, 0, (75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 1, animationId: 13 });
    pose("rightLowerArm", [0, 0, 5 * vrmFactor], { weight: 2, priority: 1, animationId: 0 });
    pose("leftUpperArm", [0, 20, -50 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
    pose("leftLowerArm", [-70, -85, -130 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

    pose("leftHand", [-30, -30, -35], { weight: 1, priority: 20, animationId: 13 });
    pose("rightHand", [-0, -0, 20], { weight: 1, priority: 20, animationId: 13 });

    pose("rightUpperLeg", [-25 * vrmFactor, -20 * vrmFactor, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
    pose("leftUpperLeg", [0, 0, -0], { weight: 1, priority: 20, animationId: 13 });

    pose("rightLowerLeg", [35 * vrmFactor, -10, 0], { weight: 1, priority: 20, animationId: 13 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    pose("rightFoot", [0 * vrmFactor, -0, 0 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

    pose("rightIndexDistal", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightIndexIntermediate", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightIndexProximal", [0, 0, 60], { weight: 1, priority: 20, animationId: 13 });
    pose("rightMiddleIntermediate", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightMiddleDistal", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightMiddleProximal", [0, 0, 60], { weight: 1, priority: 20, animationId: 13 });
    pose("rightRingDistal", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightRingIntermediate", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightRingProximal", [0, 0, 60], { weight: 1, priority: 20, animationId: 13 });
    pose("rightLittleDistal", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightLittleIntermediate", [0, 0, 40], { weight: 1, priority: 20, animationId: 13 });
    pose("rightLittleProximal", [0, 0, 60], { weight: 1, priority: 20, animationId: 13 });
    pose("rightThumbDistal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    pose("rightThumbProximal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

  }

  function hearingReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);
    pose("head", [(pitch * 55 + Math.sin(t) * 5) * vrmFactor, yaw * 55 - Math.sin(t) * 2, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 2 });
    pose("neck", [(pitch * 20) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 2 });

    pose("spine", [10, 35 + yaw * 10, 0], { weight: 1, priority: 90, animationId: 2 });
    pose("hips", [0, 10, 0], { weight: 1, priority: 90, animationId: 2 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 2 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 2 });

    pose("rightUpperArm", [-75 * vrmFactor, -10 + Math.abs(pitch) * 50, (10 + yaw * 40) * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 5, Math.cos(t * 0.6) * 3, (-55 + Math.cos(t * 1.2) * 6) * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("rightLowerArm", [(-40 + yaw * 25) * vrmFactor, 155 - Math.abs(pitch) * 23, 0], { weight: 1, priority: 90, animationId: 2 });
    pose("leftLowerArm", [Math.sin(t * 1) * 4, 0, (-10 + Math.cos(t * 0.9) * 5) * vrmFactor], { weight: 1, priority: 90, animationId: 2 });

    pose("rightHand", [(-40 - pitch * 35) * vrmFactor, -80 + Math.abs(yaw) * 35, (pitch * 25) * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 2 });

    pose("rightUpperLeg", [-30 * vrmFactor, 15, 0 * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("leftUpperLeg", [10 * vrmFactor, -0, 0 * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("rightLowerLeg", [40 * vrmFactor, 0, 0 * vrmFactor], { weight: 1, priority: 90, animationId: 2 });
    pose("leftLowerLeg", [0 * vrmFactor, 10, 0 * vrmFactor], { weight: 1, priority: 90, animationId: 2 });

    pose("leftFoot", [-15 * vrmFactor, 20, -10], { weight: 1, priority: 90, animationId: 2 });
    pose("rightFoot", [-25 * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 2 });

    pose("rightThumbDistal", [60 * vrmFactor, -10, 10], { weight: 1, priority: 90, animationId: 2 });
    pose("rightThumbProximal", [0, 0, 0], { weight: 1, priority: 90, animationId: 2 });

    defineExpression("happy", t);
  }

  function surprisedReaction(vrm, t, body, dt = 1 / 60) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    hipSwing(vrm, t, body, 0.5, 0.24, true, dt);

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);
    pose("head", [(pitch * 65 + Math.sin(t) * 5) * vrmFactor, yaw * 55 - Math.sin(t) * 2, Math.cos(t * 2) * 5], { weight: 1, priority: 90, animationId: 3 });
    pose("neck", [(pitch * 20) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 3 });

    pose("rightIndexDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightIndexIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightIndexProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 3 });
    pose("rightMiddleIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightMiddleDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightMiddleProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 3 });
    pose("rightRingDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightRingIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightRingProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 3 });
    pose("rightLittleDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightLittleIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 3 });
    pose("rightLittleProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 3 });

    pose("rightThumbDistal", [0, -20, 0], { weight: 1, priority: 90, animationId: 3 });
    pose("rightThumbProximal", [0, -30, -0], { weight: 1, priority: 90, animationId: 3 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 3 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 3 });

    pose("rightUpperArm", [(-20 + pitch * 30) * vrmFactor, 40, 55 * vrmFactor], { weight: 1, priority: 90, animationId: 3 });
    pose("rightLowerArm", [75 * vrmFactor, 170, -50 * vrmFactor], { weight: 1, priority: 90, animationId: 3 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 2, 0, (-75 + Math.cos(t * 0.78) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 3 });
    pose("leftLowerArm", [0, 0, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 3 });

    pose("rightHand", [-0, 10, 0], { weight: 1, priority: 90, animationId: 3 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 3 });

    defineExpression("surprised", t);

    setFingerToIdle(t, 1, 90, 3);
  }

  function disappointedReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    pose("head", [(30 + Math.abs(Math.sin(t * 2) * 5)) * vrmFactor, Math.cos(t * 3) * 25, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("neck", [15 * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 4 });

    pose("spine", [0 * vrmFactor, -20, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });

    pose("rightIndexDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightIndexIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightIndexProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 4 });
    pose("rightMiddleIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightMiddleDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightMiddleProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 4 });
    pose("rightRingDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightRingIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightRingProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 4 });
    pose("rightLittleDistal", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightLittleIntermediate", [0, 0, 15], { weight: 1, priority: 90, animationId: 4 });
    pose("rightLittleProximal", [0, 0, 5], { weight: 1, priority: 90, animationId: 4 });

    pose("rightThumbDistal", [0, -20, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("rightThumbProximal", [0, -30, -0], { weight: 1, priority: 90, animationId: 4 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });

    pose("rightUpperArm", [-40 * vrmFactor, 40, 55 * vrmFactor], { weight: 1, priority: 90, animationId: 4 });
    pose("rightLowerArm", [(65 + Math.sin(t * 2.2) * 1) * vrmFactor, 155 + Math.cos(t * 3) * 2, (-60 + Math.cos(t * 2.34) * 3) * vrmFactor], { weight: 1, priority: 90, animationId: 4 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 2, 0, (-75 + Math.cos(t * 0.78) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 4 });
    pose("leftLowerArm", [0, 0, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 4 });

    pose("rightHand", [-10, -20, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 4 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 4 });

    pose("rightUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("leftUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });

    pose("rightFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });
    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 4 });

    defineExpression("disappointed", t);

    setFingerToIdle(t, 1, 90, 4);
  }

  function angryReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    defineExpression("angry", t);

    pose("head", [Math.sin(t * 10) * 2, Math.cos(t * 10) * 20, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("neck", [0, Math.cos(t * 6) * 4, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("spine", [(Math.cos(t) * 1) * vrmFactor, 0, (Math.sin(t) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("rightUpperArm", [Math.cos(t * 0.8) * 2, 0, (75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("rightLowerArm", [0, 0, 5 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 2, 0, (-75 + Math.cos(t * 0.78) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftLowerArm", [0, 0, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });

    pose("rightHand", [0, 0, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });

    pose("rightUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("rightFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

  }

  function takingPhotoReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);

    defineExpression("alternateBlink", t);

    pose("head", [(-25 + pitch * 65 + Math.sin(t) * 8) * vrmFactor, yaw * 55 - Math.sin(t) * 4, Math.cos(t * 2) * 8], { weight: 1, priority: 90, animationId: 5 });
    pose("neck", [(- 5 + pitch * 20) * vrmFactor, 0, 0], { weight: 1, priority: 90, animationId: 5 });

    pose("spine", [pitch * 10, yaw * 65, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });

    if (vrmFactor === -1) {
      pose("rightUpperArm", [15 - pitch * 65, 90, 0], { weight: 1, priority: 90, animationId: 5 });
      pose("leftUpperArm", [40 - pitch * 65, -90, 0], { weight: 1, priority: 90, animationId: 5 });

      pose("rightHand", [30 + Math.cos(t * 1.1) * 3, -30, -90 + Math.sin(t) * 2], { weight: 1, priority: 90, animationId: 5 });
      pose("leftHand", [-40 + Math.sin(t) * 2, -30, -90 + Math.cos(t * 1.1) * 2], { weight: 1, priority: 90, animationId: 5 });
    } else {
      pose("rightUpperArm", [-37 + pitch * 65, 93, 0], { weight: 1, priority: 90, animationId: 5 });
      pose("leftUpperArm", [-12 + pitch * 65, -93, 0], { weight: 1, priority: 90, animationId: 5 });

      pose("rightHand", [30 + Math.cos(t * 1.1) * 3, 50, -60 + Math.sin(t) * 2], { weight: 1, priority: 90, animationId: 5 });
      pose("leftHand", [-40 + Math.sin(t) * 2, 20, -110 + Math.cos(t * 1.1) * 2], { weight: 1, priority: 90, animationId: 5 });
    }
    pose("rightLowerArm", [60, -0, -5], { weight: 1, priority: 90, animationId: 5 });
    pose("leftLowerArm", [-60, 0, 5], { weight: 1, priority: 90, animationId: 5 });

    pose("rightIndexDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightIndexIntermediate", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightIndexProximal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightMiddleIntermediate", [0, 0, 90], { weight: 1, priority: 90, animationId: 5 });
    pose("rightMiddleDistal", [0, 0, 40], { weight: 1, priority: 90, animationId: 5 });
    pose("rightMiddleProximal", [0, 0, 80], { weight: 1, priority: 90, animationId: 5 });
    pose("rightRingDistal", [0, 0, 40], { weight: 1, priority: 90, animationId: 5 });
    pose("rightRingIntermediate", [0, 0, 90], { weight: 1, priority: 90, animationId: 5 });
    pose("rightRingProximal", [0, 0, 80], { weight: 1, priority: 90, animationId: 5 });
    pose("rightLittleDistal", [0, 0, 40], { weight: 1, priority: 90, animationId: 5 });
    pose("rightLittleIntermediate", [0, 0, 90], { weight: 1, priority: 90, animationId: 5 });
    pose("rightLittleProximal", [0, 0, 80], { weight: 1, priority: 90, animationId: 5 });
    pose("rightThumbDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightThumbProximal", [0, 30, 0], { weight: 1, priority: 90, animationId: 5 });

    pose("leftIndexDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftIndexIntermediate", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftIndexProximal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftMiddleDistal", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftMiddleIntermediate", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftMiddleProximal", [0, 0, -75], { weight: 1, priority: 90, animationId: 5 });
    pose("leftRingDistal", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftRingIntermediate", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftRingProximal", [0, 0, -75], { weight: 1, priority: 90, animationId: 5 });
    pose("leftLittleDistal", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftLittleIntermediate", [0, 0, -50], { weight: 1, priority: 90, animationId: 5 });
    pose("leftLittleProximal", [0, 0, -75], { weight: 1, priority: 90, animationId: 5 });
    pose("leftThumbDistal", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftThumbProximal", [0, -30, 0], { weight: 1, priority: 90, animationId: 5 });

    pose("rightUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });

    pose("rightFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 5 });
  }

  function positiveReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    setBlinkRhythm(0.01);

    defineExpression("positive", t);

    pose("head", [Math.sin(t * 10) * 20, Math.sin(t * 10) * 2, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("neck", [Math.cos(t * 6) * 3, 0, 0], { weight: 1, priority: 90, animationId: 6 });

    pose("spine", [(Math.cos(t * 6) * 1) * vrmFactor, 0, (Math.sin(t) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 6 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });

    pose("rightUpperArm", [Math.cos(t * 0.8) * 2, 0, (75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 6 });
    pose("rightLowerArm", [0, 0, 5 * vrmFactor], { weight: 1, priority: 90, animationId: 5 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 2, 0, (-75 + Math.cos(t * 0.78) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 6 });
    pose("leftLowerArm", [-0, 0, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 5 });

    pose("rightHand", [0, 0, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 6 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 6 });

    pose("rightUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("leftUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });

    pose("rightFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 6 });
  }

  function negativeReaction(vrm, t, body) {
    const { mouse, vrmFactor } = getContext();
    setBlinkRhythm(0.01);

    defineExpression("negative", t);

    pose("head", [Math.sin(t * 10) * 2, Math.cos(t * 10) * 20, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("neck", [0, Math.cos(t * 6) * 4, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("spine", [(Math.cos(t) * 1) * vrmFactor, 0, (Math.sin(t) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("rightUpperArm", [Math.cos(t * 0.8) * 2, 0, (75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("rightLowerArm", [0, 0, 5 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftUpperArm", [Math.sin(t * 0.85) * 2, 0, (-75 + Math.cos(t * 0.78) * 2) * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftLowerArm", [0, 0, -5 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });

    pose("rightHand", [0, 0, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });
    pose("leftHand", [0, 0, -20 * vrmFactor], { weight: 1, priority: 90, animationId: 7 });

    pose("rightUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftUpperLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });

    pose("rightFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
    pose("leftFoot", [0, 0, 0], { weight: 1, priority: 90, animationId: 7 });
  }
  return { laughingReaction, hearingReaction, surprisedReaction, disappointedReaction, angryReaction, takingPhotoReaction, positiveReaction, negativeReaction };
}
