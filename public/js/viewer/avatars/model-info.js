import { Box3, Vector3 } from 'three';

/** Prefer the VRM 1 extension when a file declares both generations. */
export function detectVrmVersion(gltf) {
  const extensions = gltf.parser.json.extensionsUsed || [];
  if (extensions.includes('VRMC_vrm')) return 'VRM1';
  if (extensions.includes('VRM')) return 'VRM0';
  throw new Error('Not a VRM file');
}

/** Scene yaw facing the camera, preserving each generation's authored axes. */
export function vrmForwardYaw(version) {
  return version === 'VRM0' ? Math.PI : 0;
}

export function vrmSleepYaw(version) {
  return vrmForwardYaw(version) + Math.PI;
}

/** Sign used by procedural poses; it is separate from the scene's facing yaw. */
export function vrmPoseFactor(version) {
  return version === 'VRM0' ? -1 : 1;
}

/** World-space bounds, including current transforms, expressed in centimeters.
 * Scratch objects are local so separate loads cannot retain another model's box.
 */
export function measureVrmInCentimeters(model) {
  const box = new Box3().setFromObject(model.scene);
  const size = box.getSize(new Vector3());
  return { widthCm: size.x * 100, heightCm: size.y * 100, depthCm: size.z * 100 };
}
