import { MathUtils, Vector3 } from 'three';
import { createDegreePoseWriter } from './degree-pose-writer.js';

/** Idle root sway and stance corrections use the avatar's lateral axis, not world X. */
export function createHipSway({ getContext, isTurning, getOrigin, setOrigin, smoothRoot, writePose }) {
  const states = new WeakMap();
  const firstFoot = new Vector3(), secondFoot = new Vector3();
  const pose = createDegreePoseWriter(writePose);
  function update(model, t, body, speed = 1, distance = 0.24, allowYawPitch = false, dt = 1 / 60) {
    const { walking, moving, retreating, mouse, version, factor } = getContext();
    if (!model?.scene || walking.isWalking || walking.shouldWalk || isTurning()) return;
    let state = states.get(model);
    if (!state) { state = { right: 0, left: 0, extraSpace: 0 }; states.set(model, state); }
    const yaw = allowYawPitch ? MathUtils.clamp(mouse.x * 0.6, -0.6, 0.6) : 0;
    const pitch = allowYawPitch ? MathUtils.clamp(-mouse.y * 0.4, -0.4, 0.4) : 0;
    const weight = Math.sin(t * speed) * 5;
    const hipYaw = weight, hipRoll = weight * 6, hipPitch = -Math.abs(weight) * 2;
    const lateralYaw = model.scene.rotation.y - (version === 'VRM0' ? Math.PI : 0);
    const rightX = Math.cos(lateralYaw), rightZ = -Math.sin(lateralYaw);
    const position = model.scene.position;
    let origin = getOrigin();
    if (moving || retreating || origin.x === null || origin.z === null
      || Math.hypot(position.x - origin.x, position.z - origin.z) > 0.08) {
      origin = { x: position.x, z: position.z }; setOrigin(origin.x, origin.z);
    }
    const sway = 0.016 * weight;
    smoothRoot(origin.x + rightX * sway, origin.z + rightZ * sway, dt, speed * 8);

    let width = 0, heightDifference = 0;
    if (body.rightFoot && body.leftFoot) {
      body.rightFoot.getWorldPosition(firstFoot); body.leftFoot.getWorldPosition(secondFoot);
      width = Math.abs((secondFoot.x - firstFoot.x) * rightX + (secondFoot.z - firstFoot.z) * rightZ);
      heightDifference = secondFoot.y - firstFoot.y;
    }
    const targetWidth = distance + state.extraSpace;
    const correction = width > targetWidth ? Math.abs(width * 30) : width < targetWidth ? -Math.abs(width * 30) : 0;
    state.right = MathUtils.clamp(MathUtils.lerp(state.right, state.right + correction, 0.02), -15, 15);
    state.left = MathUtils.clamp(MathUtils.lerp(state.left, state.left - correction, 0.02), -15, 15);
    if (Number(heightDifference.toFixed(3)) >= 0.001 && width <= targetWidth) {
      state.extraSpace = MathUtils.lerp(state.extraSpace, heightDifference, 0.01);
    }
    const rightStance = weight > 0, leftStance = weight < 0;
    const hipOptions = { weight: 1, priority: 30, animationId: 15 };
    const legOptions = { weight: 0.9, priority: 30, animationId: 15 };
    pose('hips', [hipPitch * factor, 0, hipRoll / 2 * factor], hipOptions);
    pose('spine', [(-hipPitch * 1.2 + pitch * 30) * factor, -hipYaw + yaw * 35, -hipRoll * 0.2 * factor], hipOptions);
    pose('rightUpperLeg', [(rightStance ? -hipPitch * 1.2 : -hipPitch) * factor,
      rightStance ? -hipYaw : hipYaw * 0.8, ((rightStance ? -hipRoll * 1.1 : -hipRoll * 0.5) + state.right) * factor], legOptions);
    pose('leftUpperLeg', [(leftStance ? -hipPitch * 1.2 : -hipPitch) * factor,
      leftStance ? -hipYaw : hipYaw * 0.8, ((leftStance ? -hipRoll * 1.1 : -hipRoll * 0.5) + state.left) * factor], legOptions);
    pose('leftLowerLeg', [0, 0, (leftStance ? hipRoll * 0.2 : 0) * factor], legOptions);
    pose('rightLowerLeg', [0, 0, (rightStance ? hipRoll * 0.2 : 0) * factor], legOptions);
    pose('rightFoot', [-10, rightStance ? -hipYaw : -hipYaw * 0.8, (rightStance ? hipRoll * 0.4 : 0) * factor], legOptions);
    pose('leftFoot', [-10, leftStance ? -hipYaw : -hipYaw * 0.8, (leftStance ? hipRoll * 0.4 : 0) * factor], legOptions);
  }
  return { update, forget: model => states.delete(model) };
}
