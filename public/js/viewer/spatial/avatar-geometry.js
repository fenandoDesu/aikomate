import * as THREE from 'three';
import { createHitboxProfiles } from './hitbox-profile.js';
import { getWorldSizeAtDepth, getWorldSizeFromOrthoCamera } from './projection.js';

/** Owns avatar measurements and oriented hitboxes; scene selection stays with the viewer. */
export function createAvatarGeometry({ getContext, projection, getCanvasRect, getVersion, getFrame, minHalfExtentPx = 4 }) {
  const profileForModel = createHitboxProfiles();
  const hitboxesByBone = new WeakMap();
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  const boneWorld = new THREE.Vector3(), hipWorld = new THREE.Vector3(), projectedPoint = new THREE.Vector3();
  const boneQuaternion = new THREE.Quaternion();
  const boneUp = new THREE.Vector3(), projectedUp = new THREE.Vector3(), boneRight = new THREE.Vector3();
  const rightEnd = new THREE.Vector3(), upEnd = new THREE.Vector3(), screenAxis = new THREE.Vector2();
  const leftPos = new THREE.Vector3(), rightPos = new THREE.Vector3(), midPos = new THREE.Vector3(), shoulderOffset = new THREE.Vector3();
  const firstBoneWorld = new THREE.Vector3(), secondBoneWorld = new THREE.Vector3();

  function profile() {
    const { model, heightMeters, hitboxes } = getContext();
    return hitboxes || profileForModel(model, heightMeters);
  }

  function hitbox(boneName) {
    const { body, camera, renderer, model, heightMeters, hitboxes } = getContext();
    const profile = hitboxes || profileForModel(model, heightMeters);
    const rect = getCanvasRect(), version = getVersion(), frame = getFrame();
    if (!body || !(rect?.width > 0) || !(rect?.height > 0)) return null;
    const bone = body[boneName];
    if (!bone || typeof bone.getWorldPosition !== "function" || !camera || !renderer) return null;
    const cached = hitboxesByBone.get(bone);
    const dimensions = profile[boneName];
    const halfWidthWorld = (dimensions?.w ?? 0.1) * 0.5;
    const halfHeightWorld = (dimensions?.h ?? 0.1) * 0.5;
    if (![halfWidthWorld, halfHeightWorld].every(value => Number.isFinite(value) && value > 0)) return null;
    if (cached && cached.version === version && cached.frame === frame && cached.camera === camera
      && cached.renderer === renderer && cached.width === rect.width && cached.height === rect.height
      && cached.name === boneName && cached.halfWidthWorld === halfWidthWorld && cached.halfHeightWorld === halfHeightWorld) return cached.value;

    projection.ensureBasis();

    bone.updateWorldMatrix(true, false);
    bone.getWorldPosition(boneWorld);

    const screen = projection.worldPointToCanvas(boneWorld);
    if (!Number.isFinite(screen.x) || !Number.isFinite(screen.y) || !Number.isFinite(screen.z)) {
      return null;
    }
    if (screen.z < -1 || screen.z > 1) {
      return null;
    }

    bone.getWorldQuaternion(boneQuaternion);
    boneUp.copy(WORLD_UP).applyQuaternion(boneQuaternion);
    projectedUp.copy(boneUp).projectOnPlane(projection.forward);
    if (projectedUp.lengthSq() < 1e-4) {
      projectedUp.copy(projection.up);
    } else {
      projectedUp.normalize();
    }

    boneRight.copy(projectedUp).cross(projection.forward).normalize();
    if (boneRight.lengthSq() < 1e-4) {
      boneRight.copy(projection.right);
    }

    rightEnd.copy(boneWorld).addScaledVector(boneRight, halfWidthWorld);
    upEnd.copy(boneWorld).addScaledVector(projectedUp, halfHeightWorld);

    const axisRightScreenEnd = projection.worldPointToCanvas(rightEnd);
    const axisUpScreenEnd = projection.worldPointToCanvas(upEnd);
    if (![axisRightScreenEnd.x, axisRightScreenEnd.y, axisUpScreenEnd.x, axisUpScreenEnd.y].every(Number.isFinite)) return null;

    screenAxis.set(
      axisRightScreenEnd.x - screen.x,
      axisRightScreenEnd.y - screen.y
    );
    const axisRightScreenLen = screenAxis.length();
    const axisRightDir = axisRightScreenLen > 1e-4
      ? screenAxis.clone().divideScalar(axisRightScreenLen)
      : new THREE.Vector2(1, 0);

    screenAxis.set(
      axisUpScreenEnd.x - screen.x,
      axisUpScreenEnd.y - screen.y
    );
    const axisUpScreenLen = screenAxis.length();
    const axisUpDir = axisUpScreenLen > 1e-4
      ? screenAxis.clone().divideScalar(axisUpScreenLen)
      : new THREE.Vector2(0, 1);

    const halfWidthPx = Math.max(axisRightScreenLen, minHalfExtentPx);
    const halfHeightPx = Math.max(axisUpScreenLen, minHalfExtentPx);
    const rotation = Math.atan2(axisUpDir.y, axisUpDir.x);

    const value = {
      screen,
      rotation,
      depthCenter: boneWorld.z,
      halfWidthPx,
      halfHeightPx,
      halfWidthWorld,
      halfHeightWorld,
      axisWorldRight: boneRight.clone(),
      axisWorldUp: projectedUp.clone(),
      axisScreenRightDir: axisRightDir,
      axisScreenUpDir: axisUpDir,
      axisScreenRightLen: axisRightScreenLen,
      axisScreenUpLen: axisUpScreenLen
    };

    hitboxesByBone.set(bone, { version, frame, camera, renderer, width: rect.width, height: rect.height,
      name: boneName, halfWidthWorld, halfHeightWorld, value });
    return value;
  }

  function dragDepth() {
    const { camera, body } = getContext();
    if (!camera) return 1;
    projection.ensureMatrix(camera);
    if (body && body.hips) {
      body.hips.getWorldPosition(hipWorld);
      projectedPoint.copy(hipWorld);
      camera.worldToLocal(projectedPoint);
      return Math.max(Math.abs(projectedPoint.z), 0.5);
    }
    return Math.max(Math.abs(camera.position.z), 0.5);
  }

  function pixelDeltaToWorld(deltaX, deltaY, canvasRect = null) {
    const { camera } = getContext();
    if (![deltaX, deltaY].every(Number.isFinite)) return { x: 0, y: 0 };
    const rect = canvasRect || getCanvasRect();
    if (!(rect?.width > 0) || !(rect?.height > 0) || !camera) {
      return { x: 0, y: 0 };
    }

    const depth = dragDepth();
    const worldSize = camera.isPerspectiveCamera
      ? getWorldSizeAtDepth(camera, depth)
      : getWorldSizeFromOrthoCamera(camera);

    return {
      x: (deltaX / rect.width) * worldSize.width,
      y: -(deltaY / rect.height) * worldSize.height
    };
  }

  function shoulderPointerAngle(mouseX, mouseY) {
    const { body, camera, renderer } = getContext();
    if (!camera || !renderer || ![mouseX, mouseY].every(Number.isFinite)) return null;
    projection.ensureMatrix(camera);
    if (!body?.leftShoulder || !body?.rightShoulder) return null;

    body.leftShoulder.getWorldPosition(leftPos);
    body.rightShoulder.getWorldPosition(rightPos);

    // Midpoint between shoulders
    midPos.copy(leftPos).add(rightPos).multiplyScalar(0.5);

    // Sample slightly in front of the shoulder midpoint.
    shoulderOffset.set(0, 0, -0.1);
    shoulderOffset.applyQuaternion(body.leftShoulder.quaternion);
    midPos.add(shoulderOffset);

    // Project to screen space
    const projected = midPos.project(camera);
    const screenX = (projected.x * 0.5 + 0.5) * renderer.domElement.clientWidth;
    const screenY = (-projected.y * 0.5 + 0.5) * renderer.domElement.clientHeight;

    // Mouse delta from midpoint
    const dx = mouseX - screenX;
    const dy = mouseY - screenY;

    // Calculate angle
    let angle = Math.atan2(-dy, dx) * (180 / Math.PI); // invert Y for screen space
    if (angle < 0) angle += 360;

    return angle;
  }

  function distanceBetweenBones(bone1, bone2) {
    if (!bone1 || !bone2) return null;

    bone1.getWorldPosition(firstBoneWorld);
    bone2.getWorldPosition(secondBoneWorld);

    return firstBoneWorld.distanceTo(secondBoneWorld);
  }

  return { profile, hitbox, dragDepth, pixelDeltaToWorld, shoulderPointerAngle, distanceBetweenBones };
}
