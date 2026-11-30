import * as THREE from 'three';
import { applyConsumableHandVrmAxisScale, getConsumableHandRotation } from '../../consumable-config.js';

const DEFAULT_OFFSET = Object.freeze({ x: 0, y: 0.04, z: 0.02 });
const DEFAULT_ROTATION = Object.freeze({ x: 0, y: 0, z: 0 });

/**
 * Synchronous attachment geometry for the currently bound meal recipient.
 * The prop stays in scene space: wrist scale must not resize its authored offset.
 * Placement and gizmo persistence therefore share a rigid, unit-scale frame.
 */
export function createConsumableAttachment({ getContext, getDefinition, getStoredTransform }) {
  const origin = new THREE.Vector3(), rightPosition = new THREE.Vector3();
  const orientation = new THREE.Quaternion(), rightOrientation = new THREE.Quaternion();
  const localPosition = new THREE.Vector3(), localRotation = new THREE.Quaternion();
  const frame = new THREE.Matrix4(), unitScale = new THREE.Vector3(1, 1, 1);
  const euler = new THREE.Euler();

  function bone(context, name) {
    return context.body?.[name] || context.model?.humanoid?.getRawBoneNode?.(name) || null;
  }

  function isLeftHand() { return getDefinition()?.attach === 'leftHand'; }

  function offset() {
    const context = getContext();
    const stored = getStoredTransform(context.key, context.version);
    if (stored) return stored.position;
    const definition = getDefinition();
    return applyConsumableHandVrmAxisScale(
      definition?.handOffset ?? DEFAULT_OFFSET, 'position', context.factor, definition,
    );
  }

  function rotation() {
    const context = getContext();
    const stored = getStoredTransform(context.key, context.version);
    return stored ? stored.rotation : getConsumableHandRotation(getDefinition(), context.version) ?? DEFAULT_ROTATION;
  }

  function readFrame(context) {
    const left = bone(context, 'leftHand');
    const singleHand = isLeftHand();
    const right = singleHand ? null : bone(context, 'rightHand');
    if (!left || (!singleHand && !right)) return false;
    left.updateWorldMatrix(true, false);
    left.getWorldPosition(origin);
    left.getWorldQuaternion(orientation);
    if (right) {
      right.updateWorldMatrix(true, false);
      right.getWorldPosition(rightPosition);
      right.getWorldQuaternion(rightOrientation);
      origin.add(rightPosition).multiplyScalar(0.5);
      orientation.slerp(rightOrientation, 0.5);
    }
    return true;
  }

  function shouldTrack() {
    const { object, offer, throwing } = getContext();
    return Boolean(object && !throwing && !offer.consumableHidden && offer.attachedToHands
      && (offer.consumeStep !== 'ending' || isLeftHand()));
  }

  function update(position = offset()) {
    const context = getContext(), { object, offer } = context;
    if (!object || offer.consumableHidden || !offer.attachedToHands || !readFrame(context)) return false;
    const angles = rotation();
    localPosition.set(position.x, position.y, position.z).applyQuaternion(orientation);
    object.position.copy(origin).add(localPosition);
    euler.set(THREE.MathUtils.degToRad(angles.x), THREE.MathUtils.degToRad(angles.y),
      THREE.MathUtils.degToRad(angles.z));
    localRotation.setFromEuler(euler);
    object.quaternion.copy(orientation).multiply(localRotation);
    object.updateMatrixWorld(true);
    return true;
  }

  /** Inverse of update, including on scaled rigs and the two-hand midpoint. */
  function readTransform(object) {
    if (!object || !readFrame(getContext())) return null;
    frame.compose(origin, orientation, unitScale).invert();
    localPosition.copy(object.position).applyMatrix4(frame);
    localRotation.copy(orientation).invert().multiply(object.quaternion);
    euler.setFromQuaternion(localRotation, 'XYZ');
    return {
      position: { x: localPosition.x, y: localPosition.y, z: localPosition.z },
      rotation: { x: THREE.MathUtils.radToDeg(euler.x), y: THREE.MathUtils.radToDeg(euler.y),
        z: THREE.MathUtils.radToDeg(euler.z) },
    };
  }

  return { offset, isLeftHand, shouldTrack, update, readTransform };
}
