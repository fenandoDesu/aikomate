import * as THREE from "three";

const _rawWorldQ = new THREE.Quaternion();
const _normWorldQ = new THREE.Quaternion();
const _deltaQ = new THREE.Quaternion();
const _localQ = new THREE.Quaternion();
const _outQ = new THREE.Quaternion();
const _localP = new THREE.Vector3();
const _outEuler = new THREE.Euler();

const cloneVec = (value = {}) => ({
  x: Number(value.x) || 0,
  y: Number(value.y) || 0,
  z: Number(value.z) || 0,
});

const cloneTransform = (value = {}) => ({
  position: cloneVec(value.position),
  rotation: cloneVec(value.rotation),
});

/**
 * Parent a frame to the skinned wrist while matching the normalized hand's
 * world rotation. Raw VRM wrists have model-specific axes, so a single local
 * book offset/rotation only looks the same when the frame itself is canonical.
 */
export function syncBookAttachFrame(frame, rawHand, normalizedHand = null) {
  if (!frame || !rawHand) return frame;
  if (frame.parent !== rawHand) rawHand.add(frame);
  frame.position.set(0, 0, 0);
  const axes = normalizedHand || rawHand;
  if (axes === rawHand) {
    frame.quaternion.identity();
    return frame;
  }
  rawHand.updateWorldMatrix(true, false);
  axes.updateWorldMatrix(true, false);
  rawHand.getWorldQuaternion(_rawWorldQ);
  axes.getWorldQuaternion(_normWorldQ);
  frame.quaternion.copy(_rawWorldQ).invert().multiply(_normWorldQ);
  return frame;
}

export function createBookAttachFrame() {
  const frame = new THREE.Group();
  frame.name = "bookAttachFrame";
  frame.userData.bookAttachFrame = true;
  return frame;
}

/**
 * Convert a book pivot authored in raw-hand local space into the local space of
 * a normalized attach frame (see {@link syncBookAttachFrame}).
 *
 * Preserves the world pose that `rawHand * transform` would have produced, so a
 * VRM1 grip tuned without remapping can be replayed on every model once the
 * attach frame matches the normalized hand.
 */
export function convertRawHandLocalToNormalizedLocal(rawHand, normalizedHand, transform) {
  const stored = cloneTransform(transform);
  if (!rawHand || !normalizedHand || normalizedHand === rawHand) return stored;

  rawHand.updateWorldMatrix(true, false);
  normalizedHand.updateWorldMatrix(true, false);
  rawHand.getWorldQuaternion(_rawWorldQ);
  normalizedHand.getWorldQuaternion(_normWorldQ);
  _deltaQ.copy(_normWorldQ).invert().multiply(_rawWorldQ);

  _localP.set(stored.position.x, stored.position.y, stored.position.z).applyQuaternion(_deltaQ);
  _localQ.setFromEuler(new THREE.Euler(
    THREE.MathUtils.degToRad(stored.rotation.x),
    THREE.MathUtils.degToRad(stored.rotation.y),
    THREE.MathUtils.degToRad(stored.rotation.z),
    "XYZ",
  ));
  _outQ.copy(_deltaQ).multiply(_localQ);
  _outEuler.setFromQuaternion(_outQ, "XYZ");

  return {
    position: { x: _localP.x, y: _localP.y, z: _localP.z },
    rotation: {
      x: THREE.MathUtils.radToDeg(_outEuler.x),
      y: THREE.MathUtils.radToDeg(_outEuler.y),
      z: THREE.MathUtils.radToDeg(_outEuler.z),
    },
  };
}
