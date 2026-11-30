import * as THREE from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Conversation sway is keyed by the model, so one speaker cannot advance another's gesture. */
export function createConversationGesture({ getContext, writePose, hipSwing, defineExpression, setFingerToIdle, now = () => performance.now(), random = Math.random }) {
  const pose = createDegreePoseWriter(writePose);

  const sways = new WeakMap();
  function getSway(model) {
    if (!sways.has(model)) sways.set(model, { primary: 0, secondary: 0, target: random() * 2 - 1, changedAt: now() });
    return sways.get(model);
  }
  function advanceSway(sway) {
    const time = now();
    sway.primary = THREE.MathUtils.lerp(sway.primary, sway.target, 0.02);
    sway.secondary = THREE.MathUtils.lerp(sway.primary, sway.target, 0.02);
    if (time - sway.changedAt >= 250 || Math.abs(sway.primary - sway.target) < 0.01) {
      sway.target = random() * 2 - 1;
      sway.changedAt = time;
    }
  }
  function talkativeReaction(vrm, t, deltaTime, body) {
    const { mouse, vrmFactor } = getContext();
    const sway = getSway(vrm);
    defineExpression("happy", t);

    hipSwing(vrm, t, body, 0.5, 0.24, true, 1 / 60);

    const randomPitch = Math.sin(sway.primary * 3) * 13;   // Slowly changing sway shifts the gesture phase.
    const randomYaw = Math.cos(sway.primary * 3) * 13;
    const randomPitch2 = Math.sin(sway.secondary * 5) * 13;   // Slowly changing sway shifts the gesture phase.
    const randomYaw2 = Math.cos(sway.secondary * 10) * 13;

    const yawLimit = 0.6, pitchLimit = 0.4;

    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit);
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit);

    pose("head", [(pitch * 65 + Math.sin(t * 3) * 5) * vrmFactor, yaw * 55 - Math.sin(t) * 2, Math.cos(t * 4) * 5], { weight: 1, priority: 90, animationId: 8 });
    pose("neck", [pitch * 20, 0, 0], { weight: 1, priority: 90, animationId: 8 });

    pose("leftShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 8 });
    pose("rightShoulder", [0, 0, 0], { weight: 1, priority: 90, animationId: 8 });

    advanceSway(sway);

    pose("rightUpperArm", [randomPitch, randomYaw / 5, 70 * vrmFactor], { weight: 1, priority: 90, animationId: 8 });
    pose("rightLowerArm", [randomPitch, 100 + randomYaw, 0], { weight: 1, priority: 90, animationId: 8 });
    pose("leftUpperArm", [randomPitch, randomYaw / 5, -70 * vrmFactor], { weight: 1, priority: 90, animationId: 8 });
    pose("leftLowerArm", [randomYaw, -100 + randomPitch, 0], { weight: 1, priority: 90, animationId: 8 });

    pose("rightHand", [(-60 + randomPitch2) * vrmFactor, 30 + randomYaw2, 0], { weight: 1, priority: 90, animationId: 8 });
    pose("leftHand", [(-60 + randomYaw2) * vrmFactor, -30 + randomPitch2, 0], { weight: 1, priority: 90, animationId: 8 });

    setFingerToIdle(t, 1, 90, 8);
  }
  return { talkativeReaction };
}
