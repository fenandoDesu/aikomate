import { MathUtils, Vector3 } from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Authored hanging pose, driven by the selected avatar's drag spring velocity. */
export function createDraggingPose({ getContext, getCanvasMouse, projectBone, writePose, idleFingers }) {
  const pose = createDegreePoseWriter(writePose);
  const leftWorld = new Vector3(), rightWorld = new Vector3();
  const options = { weight: 1, priority: 100, animationId: 1 };
  const shoulders = { ...options, priority: 90 };

  return function draggingPose(t) {
    const { body, state, size, factor } = getContext();
    if (!body?.leftHand || !body?.rightHand) return;
    const pointer = getCanvasMouse();
    if (!pointer) return;
    const left = projectBone(body.leftHand), right = projectBone(body.rightHand);
    if (![left?.x, right?.x, pointer.x].every(Number.isFinite)) return;

    body.leftHand.getWorldPosition(leftWorld);
    body.rightHand.getWorldPosition(rightWorld);
    const handDistance = leftWorld.distanceTo(rightWorld);
    const motion = state.pose;
    // Preserve the grasp calibration used by the authored arm pose.
    if (handDistance >= 0 && handDistance <= 1.5 && handDistance !== 0.04) {
      motion.handsOffset = handDistance * 25;
      if (handDistance > 0.04 && motion.handsOffset >= 15) motion.handsOffset = -15;
    }

    // Both hands must be on the same side of the pointer before shifting the
    // arms. Sampling the right hand twice used to treat a straddling grip as one side.
    const leftDistance = pointer.x - left.x, rightDistance = pointer.x - right.x;
    const average = (leftDistance + rightDistance) / 2;
    if (leftDistance <= 0.04 && rightDistance <= 0.04) motion.armsOffset = Math.max(-30, average);
    else if (leftDistance >= 0.04 && rightDistance >= 0.04) motion.armsOffset = Math.min(30, average);

    const divisor = 2.5 + Math.pow(Math.abs(size - 70) / 70, 2);
    const velocityScale = Math.max(Math.max(size, 1) / divisor, 10) * 30;
    motion.roll = MathUtils.clamp(-state.pointer.velocity.x / velocityScale, -100, 100);
    motion.pitch = MathUtils.clamp(-state.pointer.velocity.y / velocityScale, -100, 100);
    const { roll, pitch, handsOffset, armsOffset } = motion;

    pose('head', [(10 + pitch * 1.4) * factor, 0, -roll * 1.2 * factor], options);
    pose('neck', [(5 + pitch * 1.2) * factor, 0, -roll * 1.1 * factor], options);
    pose('spine', [pitch * 1.2 * factor, 0, roll * 1.1 * factor], options);
    pose('hips', [pitch * 1.4 * factor, 0, roll * 1.2 * factor], options);
    pose('leftShoulder', [0, 0, 0], shoulders);
    pose('rightShoulder', [0, 0, 0], shoulders);
    pose('leftUpperArm', [0, 0, (100 + handsOffset - armsOffset / 5 + roll * 1.3) * factor], options);
    pose('rightUpperArm', [0, 0, (-100 - handsOffset - armsOffset / 5 + roll * 1.3) * factor], options);
    pose('leftLowerArm', [-40, 0, 0], options);
    pose('rightLowerArm', [40, 0, 0], options);
    pose('leftHand', [-120, 0, -5 * factor], options);
    pose('rightHand', [120, 0, 5 * factor], options);
    for (const side of ['left', 'right']) {
      pose(`${side}UpperLeg`, [pitch * 1.6 * factor, 0, roll * 1.3 * factor], options);
      pose(`${side}LowerLeg`, [pitch * 1.8 * factor, 0, roll * 1.4 * factor], options);
      pose(`${side}Foot`, [45 * factor + pitch * 1.2, 0, roll * 1.2 * factor], options);
    }
    idleFingers(t, 1, 100, 1);
  };
}
