import * as THREE from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Procedural rest poses share the same degree-based writer as speech gestures. */
export function createRestingPoses({ getContext, writePose, hipSwing, setFingerToIdle, defineExpression, playBreathing }) {
  const pose = createDegreePoseWriter(writePose);
  function posingAnimation(vrm, t, body, direction, dt = 1 / 60) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);

    hipSwing(vrm, t, body, 0.5, 0.24, true, dt);

    pose("head", [(pitch * 45 + Math.cos(t) * 6) * vrmFactor, yaw * 45 - Math.cos(t) * 3, Math.sin(t * 2) * 10], { weight: 1, priority: 20, animationId: 13 });
    pose("neck", [(pitch * 30 + Math.cos(t) * 3) * vrmFactor, yaw * 25 - Math.cos(t) * 1.5, -10 + Math.sin(t * 2) * 5], { weight: 1, priority: 20, animationId: 13 });
    pose("hips", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    pose("spine", [(pitch * 20 + Math.cos(t) * 2) * vrmFactor, yaw * 20, Math.sin(t) * 2], { weight: 1, priority: 20, animationId: 13 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 13 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 13 });

    if (direction === 1) {
      pose("rightUpperArm", [Math.cos(t * 0.8) * 2, 0, (75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLowerArm", [0, 0, 5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("leftUpperArm", [0, 10 * vrmFactor, -35 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLowerArm", [-70 * vrmFactor, -85, -150 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("leftHand", [-20 * vrmFactor, -30 - pitch * 25, (40 - yaw * 20) * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightHand", [-0, -0, 20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("rightUpperLeg", [(-25 - Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 2) * vrmFactor, -20, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftUpperLeg", [0, 0, -0], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLowerLeg", [(35 - Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 1) * vrmFactor, -10, 0], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLowerLeg", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

      pose("leftFoot", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
      pose("rightFoot", [(-30 + Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 18) * vrmFactor, -0, 0 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("leftIndexDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftIndexIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftIndexProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftThumbDistal", [0, -40, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftThumbProximal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

      pose("rightIndexDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightIndexIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightIndexProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightThumbDistal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
      pose("rightThumbProximal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    } else {
      pose("rightUpperArm", [0, -10 * vrmFactor, 35 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLowerArm", [-70 * vrmFactor, 85, 150 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("leftUpperArm", [Math.cos(t * 0.8) * 2, 0, (-75 + Math.sin(t * 0.7) * 2) * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLowerArm", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("leftHand", [-0, -0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightHand", [-20 * vrmFactor, 30 + pitch * 25, (-40 - yaw * 20) * vrmFactor], { weight: 1, priority: 20, animationId: 13 });

      pose("rightUpperLeg", [0, 0, -0], { weight: 1, priority: 20, animationId: 13 });
      pose("leftUpperLeg", [(-25 - Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 2) * vrmFactor, 20, 10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLowerLeg", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLowerLeg", [(35 - Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 1) * vrmFactor, 10, 0], { weight: 1, priority: 20, animationId: 13 });

      pose("leftFoot", [(-30 + Math.cos(t * Math.pow(2, Math.cos(t * 0.5))) * 18) * vrmFactor, -0, 0 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightFoot", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

      pose("leftIndexDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftIndexIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftIndexProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftMiddleProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftRingProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleDistal", [0, 0, -10 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleIntermediate", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftLittleProximal", [0, 0, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftThumbDistal", [0, -40 * vrmFactor, -20 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("leftThumbProximal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });

      pose("rightIndexDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightIndexIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightIndexProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightMiddleProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightRingProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleDistal", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleIntermediate", [0, 0, 25 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightLittleProximal", [0, 0, -5 * vrmFactor], { weight: 1, priority: 20, animationId: 13 });
      pose("rightThumbDistal", [0, 40, 20], { weight: 1, priority: 20, animationId: 13 });
      pose("rightThumbProximal", [0, 0, 0], { weight: 1, priority: 20, animationId: 13 });
    }
    playBreathing(t);

  }

  function layingDownPosition(vrm, t, body, side = 2) {
    const { mouse, vrmFactor } = getContext();
    const yawLimit = 0.6, pitchLimit = 0.4;

    let yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    let pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 17 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 17 });

    if (side === 1) {

    } else {
      pose("head", [(- yaw * 35 + Math.sin(t) * 2) * vrmFactor, -5 + pitch * 65 + Math.cos(t) * 1.8, 30 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("neck", [0, 0, 20 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });

      pose("spine", [(Math.sin(t) * 1.2) * vrmFactor, Math.cos(t), 30 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("hips", [-15 * vrmFactor, -0, -115 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });

      pose("rightUpperArm", [40 * vrmFactor, 0, 85 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("rightLowerArm", [0, 90, -2 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("leftUpperArm", [0, 0, 85 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("leftLowerArm", [(20 - pitch * 35) * vrmFactor, -70 + pitch * 35 * yaw, (130 + Math.abs(pitch) * 35) * vrmFactor], { weight: 1, priority: 90, animationId: 17 });

      pose("rightHand", [0, -40, (-30 + Math.sin(t * 4.8) * 3) * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("leftHand", [-30 * vrmFactor, 0, 30 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });

      pose("rightUpperLeg", [-90 * vrmFactor, -85 + Math.sin(t * 4.5) / 4, (-90 + Math.cos(t * 4.5)) * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("rightLowerLeg", [(80 + Math.cos(t * 4.5) / 3) * vrmFactor, Math.sin(t * 4.5) / 2, 0], { weight: 1, priority: 90, animationId: 17 });
      pose("leftUpperLeg", [-7 * vrmFactor, 10, 30 * vrmFactor], { weight: 1, priority: 90, animationId: 17 });
      pose("leftLowerLeg", [30 * vrmFactor, Math.cos(t * 4), -5], { weight: 1, priority: 90, animationId: 17 });

      pose("rightFoot", [(38 + Math.cos(t * 4.5) * 5) * vrmFactor, Math.sin(t * 4.5) * 2, 0], { weight: 1, priority: 90, animationId: 17 });
      pose("leftFoot", [0, -10 + Math.cos(t * 4) * 3, 0], { weight: 1, priority: 90, animationId: 17 });
    }
    setFingerToIdle(t, 1, 90, 17);

    defineExpression('happy2', t);
  }
  return { posingAnimation, layingDownPosition };
}
