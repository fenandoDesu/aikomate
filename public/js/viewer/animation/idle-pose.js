import { MathUtils } from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Standing baseline shared by normal idle, speech holds and turn settling. */
export function createIdlePose({ getContext, writePose, isRootLocked, hipSwing, playBreathing, setFingerToIdle, defineExpression }) {
  const pose = createDegreePoseWriter(writePose);

  function apply(vrm, time, body, deltaTime = 1 / 60) {
    // Read the current binding on each call so secondary avatars use their own gaze/convention.
    const { mouse, vrmFactor } = getContext();
    const yaw = MathUtils.clamp(mouse.x * 0.6, -0.6, 0.6);
    const pitch = MathUtils.clamp(-mouse.y * 0.4, -0.4, 0.4);
    const baseline = { weight: 1, priority: 1, animationId: 0 };

    // Hip sway translates the root; the turn owner exclusively controls XYZ while pinned.
    if (!isRootLocked()) hipSwing(vrm, time, body, 1, 0.24, true, deltaTime);

    pose('head', [
      (pitch * 65 + Math.sin(time) * 5) * vrmFactor,
      yaw * 55 - Math.sin(time) * 2,
      Math.cos(time * 2) * 5,
    ], baseline);
    pose('neck', [
      (pitch * 20 + Math.sin(time) * 3) * vrmFactor,
      Math.sin(time),
      Math.cos(time * 2) * 5,
    ], baseline);
    pose('hips', [0, 0, 0], baseline);
    pose('spine', [
      (pitch * 10 + Math.cos(time * 1.1) * 3) * vrmFactor,
      yaw * 60,
      Math.sin(time) * 3 * vrmFactor,
    ], baseline);

    // Shoulders keep the established higher priority; the right elbow retains its extra weight.
    pose('leftShoulder', [0, 0, 0], { ...baseline, priority: 90 });
    pose('rightShoulder', [0, 0, 0], { ...baseline, priority: 90 });
    pose('rightUpperArm', [Math.cos(time * 0.8) * 2, 0, (75 + Math.sin(time * 0.7) * 2) * vrmFactor], baseline);
    pose('rightLowerArm', [0, 0, 5 * vrmFactor], { ...baseline, weight: 2 });
    pose('leftUpperArm', [Math.sin(time * 0.85) * 2, 0, (-75 + Math.cos(time * 0.78) * 2) * vrmFactor], baseline);
    pose('leftLowerArm', [0, 0, -5 * vrmFactor], baseline);
    pose('rightHand', [0, 0, 20 * vrmFactor], baseline);
    pose('leftHand', [0, 0, -20 * vrmFactor], baseline);

    pose('leftUpperLeg', [0, 0, 0], baseline);
    pose('rightUpperLeg', [0, 0, 0], baseline);
    pose('rightLowerLeg', [0, 0, 0], baseline);
    pose('leftLowerLeg', [0, 0, 0], baseline);
    pose('leftFoot', [0, 0, 0], baseline);
    pose('rightFoot', [0, 0, 0], baseline);

    playBreathing(time);
    setFingerToIdle(time, 1, 1, 0);
    defineExpression('normal', time);
  }

  return { apply };
}
