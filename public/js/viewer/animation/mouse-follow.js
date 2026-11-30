import { MathUtils } from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Pointer-follow poses update the caller's avatar-owned hand smoothing state. */
export function createMouseFollow({ getContext, isNearHead, getCanvasMouse, projectBone, writePose,
  minimumRadius = 80, maximumRadius = 600, smoothing = 0.22 }) {
  const pose = createDegreePoseWriter(writePose);
  return function followMouse(_model, t, body) {
    const { state, size, heading, mouse, factor, petting } = getContext();
    if (!state || !body?.head || petting) return;
    if (!isNearHead(body.head, MathUtils.clamp(50 * size, minimumRadius, maximumRadius))) return;
    const pointer = getCanvasMouse();
    if (!pointer) return;
    const right = heading >= 90 && heading <= 270;
    const side = right ? 'right' : 'left', sign = right ? 1 : -1;
    const hand = body[`${side}Hand`];
    if (!hand) return;
    const yaw = MathUtils.clamp(mouse.x * 0.6, -0.6, 0.6);
    const pitch = MathUtils.clamp(-mouse.y * 0.4, -0.4, 0.4);
    pose('spine', [(pitch * 10 + Math.cos(t * 1.1) * 3) * factor, yaw * 60, Math.sin(t) * 3 * factor],
      { weight: 1, priority: 1, animationId: 14 });
    for (const shoulder of ['leftShoulder', 'rightShoulder']) {
      pose(shoulder, [0, 0, 0], { weight: 1, priority: 90, animationId: 14 });
    }

    const handPosition = projectBone(hand);
    const gain = 3 / Math.max(1, size / 10);
    const xKey = `${side}SideXOffset`, yKey = `${side}SideYOffset`;
    const desiredX = MathUtils.clamp((pointer.x - handPosition.x) * gain, right ? -20 : -150, right ? 150 : 20);
    const desiredY = MathUtils.clamp((pointer.y - handPosition.y) * gain, -100, 100);
    const x = state[xKey] = MathUtils.lerp(Number(state[xKey]) || 0, desiredX, smoothing);
    const y = state[yKey] = MathUtils.lerp(Number(state[yKey]) || 0, desiredY, smoothing);
    const fineTune = y > 0 ? 0.7 : 0.6;
    const armOptions = { weight: 0.4, priority: 95, animationId: 14 };
    pose(`${side}UpperArm`, [MathUtils.clamp(y * 0.5, -20, 0) * factor,
      sign * MathUtils.clamp(Math.abs(x) * 0.9, 0, 100), sign * y * fineTune * factor], armOptions);
    pose(`${side}LowerArm`, [MathUtils.clamp(y * 0.5, -50, 50) * factor,
      MathUtils.clamp(x * 0.7, right ? 5 : -150, right ? 150 : -5), sign * 5 * factor], armOptions);
    pose(`${side}Hand`, [0, 0, sign * MathUtils.clamp(-Math.abs(y * 0.8) - y * 0.8, -60, 0) * factor],
      { weight: 0.5, priority: 95, animationId: 14 });
    const fingerOptions = { weight: 1, priority: 95, animationId: 14 };
    for (const finger of ['Index', 'Middle', 'Ring', 'Little']) {
      pose(`${side}${finger}Distal`, [0, 0, sign * 25 * factor], fingerOptions);
      pose(`${side}${finger}Intermediate`, [0, 0, sign * 25 * factor], fingerOptions);
      pose(`${side}${finger}Proximal`, [0, 0, -sign * 5 * factor], fingerOptions);
    }
    pose(`${side}ThumbDistal`, [0, 0, 0], fingerOptions);
    pose(`${side}ThumbProximal`, [0, 0, 0], fingerOptions);
  };
}
