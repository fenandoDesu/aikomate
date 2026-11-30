/** Stable body-map shape, including optional bones that may resolve to null. */
const BODY_BONE_NAMES = Object.freeze([
  "head", "neck", "spine", "hips",
  "chest", "upperChest", "leftShoulder", "rightShoulder",
  "leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm",
  "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
  "leftFoot", "rightFoot", "leftHand", "rightHand",
  "leftThumbProximal", "leftThumbIntermediate", "leftThumbDistal", "leftThumbTip",
  "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal", "leftIndexTip",
  "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal", "leftMiddleTip",
  "leftRingProximal", "leftRingIntermediate", "leftRingDistal", "leftRingTip",
  "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal", "leftLittleTip",
  "rightThumbProximal", "rightThumbIntermediate", "rightThumbDistal", "rightThumbTip",
  "rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal", "rightIndexTip",
  "rightMiddleProximal", "rightMiddleIntermediate", "rightMiddleDistal", "rightMiddleTip",
  "rightRingProximal", "rightRingIntermediate", "rightRingDistal", "rightRingTip",
  "rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal", "rightLittleTip",
]);

export function getAvatarBodyBones(vrm) {
  return Object.fromEntries(BODY_BONE_NAMES.map(name => [name, vrm.humanoid.getNormalizedBoneNode(name)]));
}
