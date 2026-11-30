import * as THREE from 'three';
import { getAvatarBodyBones } from '../animation/body-bones.js';
import { createPoseBuffer } from '../animation/pose-composer.js';
import { createAvatarRuntimeState } from '../runtime/avatar-state.js';

/** Build model-owned buffers without rebinding the viewer's active model or pose state. */
export function initializeAvatarSkeleton(instance) {
  if (!instance?.vrm) return;
  const runtime = instance.runtime || createAvatarRuntimeState();
  if (runtime.body && Object.keys(runtime.body).length) return;
  const body = getAvatarBodyBones(instance.vrm);
  const poseBuffer = createPoseBuffer(body);
  const activeBones = Object.fromEntries(Object.entries(body).filter(([, bone]) => bone?.quaternion));
  const size = new THREE.Box3().setFromObject(instance.vrm.scene).getSize(new THREE.Vector3());
  // Publish together: failed geometry/skeleton access leaves the previous runtime intact.
  Object.assign(runtime, { body, poseBuffer, activeBones,
    sizeCm: { widthCm: size.x * 100, heightCm: size.y * 100, depthCm: size.z * 100 } });
  instance.runtime = runtime;
}
