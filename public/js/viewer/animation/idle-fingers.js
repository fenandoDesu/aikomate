import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Baseline finger curls participate in pose priorities just like the body. */
export function createIdleFingers({ getContext, writePose }) {
  const pose = createDegreePoseWriter(writePose);
  function setFingerToIdle(t, weight = 1, priority, animationId) {
    const { vrmFactor } = getContext();
    pose("rightIndexDistal", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightIndexIntermediate", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightIndexProximal", [0, 0, -5 * vrmFactor], { weight, priority, animationId });
    pose("rightMiddleDistal", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightMiddleIntermediate", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightMiddleProximal", [0, 0, -5 * vrmFactor], { weight, priority, animationId });
    pose("rightRingDistal", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightRingIntermediate", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightRingProximal", [0, 0, -5 * vrmFactor], { weight, priority, animationId });
    pose("rightLittleDistal", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightLittleIntermediate", [0, 0, 25 * vrmFactor], { weight, priority, animationId });
    pose("rightLittleProximal", [0, 0, -5 * vrmFactor], { weight, priority, animationId });
    pose("rightThumbDistal", [0, 0, 0], { weight, priority, animationId });
    pose("rightThumbProximal", [0, 0, 0], { weight, priority, animationId });

    pose("leftIndexDistal", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftIndexIntermediate", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftIndexProximal", [0, 0, 5 * vrmFactor], { weight, priority, animationId });
    pose("leftMiddleDistal", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftMiddleIntermediate", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftMiddleProximal", [0, 0, 5 * vrmFactor], { weight, priority, animationId });
    pose("leftRingDistal", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftRingIntermediate", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftRingProximal", [0, 0, 5 * vrmFactor], { weight, priority, animationId });
    pose("leftLittleDistal", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftLittleIntermediate", [0, 0, -25 * vrmFactor], { weight, priority, animationId });
    pose("leftLittleProximal", [0, 0, 5 * vrmFactor], { weight, priority, animationId });
    pose("leftThumbDistal", [0, 0, 0], { weight, priority, animationId });
    pose("leftThumbProximal", [0, 0, 0], { weight, priority, animationId });

  }
  return { setFingerToIdle };
}
