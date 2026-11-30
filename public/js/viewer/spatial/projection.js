import * as THREE from 'three';

export function getWorldSizeFromOrthoCamera(camera) {
  return { width: camera.right - camera.left, height: camera.top - camera.bottom };
}
export function getWorldSizeAtDepth(camera, depth) {
  const height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.abs(depth);
  return { width: height * camera.aspect, height };
}

/** Owns scratch geometry and per-node projections; callers choose frame/pose invalidation. */
export function createSceneProjection({ getContext, getFrame, getPoseVersion, viewport }) {
  let matrixFrames = new WeakMap();
  let canvasCache = new WeakMap(), boneCache = new WeakMap();
  const point = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const raycaster = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const forward = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  let basisCamera = null, basisFrame = -1;
  function ensureMatrix(camera = getContext().camera) {
    const frame = getFrame();
    if (matrixFrames.get(camera) !== frame) { camera.updateWorldMatrix(true, false); matrixFrames.set(camera, frame); }
  }
  function ensureBasis() {
    const camera = getContext().camera, frame = getFrame();
    ensureMatrix(camera);
    if (basisCamera === camera && basisFrame === frame) return;
    camera.getWorldDirection(forward).normalize();
    camera.getWorldQuaternion(rotation);
    right.set(1, 0, 0).applyQuaternion(rotation).normalize();
    up.set(0, 1, 0).applyQuaternion(rotation).normalize();
    basisCamera = camera; basisFrame = frame;
  }
  function nodePoint(node, camera, renderer, cache) {
    const frame = getFrame(), version = getPoseVersion();
    const width = renderer.domElement.clientWidth, height = renderer.domElement.clientHeight;
    const cached = cache?.get(node);
    if (cached && cached.frame === frame && cached.version === version && cached.camera === camera
      && cached.renderer === renderer && cached.width === width && cached.height === height) return { ...cached.value };
    ensureMatrix(camera);
    node.getWorldPosition(point); point.project(camera);
    const value = { x: (point.x * 0.5 + 0.5) * width, y: (-point.y * 0.5 + 0.5) * height, z: point.z };
    cache?.set(node, { frame, version, camera, renderer, width, height, value });
    return { ...value };
  }
  function worldToCanvas(node, camera = getContext().camera, renderer = getContext().renderer) {
    return nodePoint(node, camera, renderer, canvasCache);
  }
  function projectBoneToScreen(node, camera = getContext().camera, renderer = getContext().renderer) {
    return nodePoint(node, camera, renderer, boneCache);
  }
  function getScreenPosition(node, camera, renderer) {
    const { x, y } = nodePoint(node, camera, renderer); return { x, y };
  }
  function worldPointToCanvas(world) {
    const { camera } = getContext(), rect = viewport.getCanvasRect();
    ensureMatrix(camera); point.copy(world).project(camera);
    return { x: (point.x * 0.5 + 0.5) * rect.width, y: (-point.y * 0.5 + 0.5) * rect.height, z: point.z };
  }
  function worldToGlobal(world, camera = getContext().camera, _renderer = getContext().renderer, { desktop, depthClip = false, round = true } = {}) {
    const rect = viewport.getCanvasRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    ensureMatrix(camera); point.copy(world).project(camera);
    if (![point.x, point.y, point.z].every(Number.isFinite) || (depthClip && (point.z < -1 || point.z > 1))) return null;
    const global = viewport.toGlobal(rect.left + (point.x * 0.5 + 0.5) * rect.width,
      rect.top + (-point.y * 0.5 + 0.5) * rect.height, desktop);
    return global && round ? { x: Math.round(global.x), y: Math.round(global.y) } : global;
  }
  function nodeToGlobal(node, camera = getContext().camera, renderer = getContext().renderer, options) {
    node.getWorldPosition(point);
    return worldToGlobal(point, camera, renderer, options);
  }
  function screenPointToWorldOnPlane(x, y, depth) {
    const { camera } = getContext(), rect = viewport.getCanvasRect();
    if (!(rect.width > 0) || !(rect.height > 0) || ![x, y, depth].every(Number.isFinite)) return null;
    ensureMatrix(camera);
    const ndcX = THREE.MathUtils.clamp((x - rect.left) / rect.width * 2 - 1, -1, 1);
    const ndcY = THREE.MathUtils.clamp(-(y - rect.top) / rect.height * 2 + 1, -1, 1);
    raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera); plane.constant = -depth;
    const result = new THREE.Vector3();
    return raycaster.ray.intersectPlane(plane, result) ? result : null;
  }
  function invalidate() {
    matrixFrames = new WeakMap(); canvasCache = new WeakMap(); boneCache = new WeakMap();
    basisCamera = null; basisFrame = -1;
  }
  return { invalidate, ensureMatrix, ensureBasis, forward, right, up, worldToCanvas, projectBoneToScreen, getScreenPosition,
    worldPointToCanvas, worldToGlobal, nodeToGlobal, screenPointToWorldOnPlane };
}
