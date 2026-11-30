import * as THREE from 'three';
import { createAvatarStudioLighting, prepareAvatarMaterials } from '../../avatar-rendering.js';
import { createAvatarAppearance, normalizeShadowStrength, disposeContactShadow, disposeOwnedShadow } from './appearance.js';
import { getQualityPreset, getBaseShadowOpacity, normalizeQualityLevel } from './quality.js';

/** Fixed desktop stage; fitting it never depends on an individual avatar's position. */
const SHADOW_LAYOUT = Object.freeze({
  centerY: 1.2, wallDistance: 3.5, lightDistance: 4.5, lightHeight: 1.5,
  targetYOffset: 0.4, padding: 1.08, opacityScale: 0.85, near: 0.1, far: 50,
});
const MIN_SHADOW_STRENGTH = 0.001;
const FALLBACK_SHADOW_MAP_LIMIT = 4096;

/** Owns the fixed portrait lights, one shared shadow wall, quality state and cleanup. */
export function createViewerStage({ getRenderer, getCamera, getInstances, getQualityMode,
  getPixelRatio = () => 1, logger = console }) {
  const appearance = createAvatarAppearance();
  const lights = Object.values(createAvatarStudioLighting());
  // ShadowMaterial uses the mask independently of light intensity. Fitting this
  // shadow-only light must not move the visible portrait lights.
  const shadowLight = new THREE.DirectionalLight(0xffffff, 0);
  const receiver = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({
    opacity: getBaseShadowOpacity(getQualityMode()), depthWrite: false, depthTest: true, side: THREE.FrontSide,
  }));
  receiver.name = 'viewerShadowWall';
  receiver.renderOrder = -2;
  receiver.frustumCulled = false;
  receiver.receiveShadow = true;
  receiver.position.set(0, SHADOW_LAYOUT.centerY, -SHADOW_LAYOUT.wallDistance);
  const direction = new THREE.Vector3(), center = new THREE.Vector3(), lightPosition = new THREE.Vector3();
  const cameraWorld = new THREE.Vector3();
  let disposed = false, shadowType = null, shadowStrength = 0.8;
  let previousInputs = [], previousQuality = null;
  let fittedCamera = null, worldMatrix = null, projectionMatrix = null, fittedSize = '';

  const qualityPreset = (level = getQualityMode()) => getQualityPreset(level, getPixelRatio());
  const attempt = cleanup => { try { cleanup(); } catch (error) { logger.warn('[rendering] Cleanup failed:', error); } };

  function attach(scene) {
    if (disposed) return;
    for (const node of [...lights, shadowLight, shadowLight.target, receiver]) {
      if (node.parent !== scene) scene.add(node);
    }
  }

  function invalidateShadowMap() {
    const shadow = shadowLight.shadow;
    const targets = new Set([shadow.map, shadow.mapPass]);
    shadow.map = null; shadow.mapPass = null;
    for (const target of targets) attempt(() => target?.dispose());
    shadow.needsUpdate = true;
  }

  function setCasterFlags(instance, enabled) {
    const strength = normalizeShadowStrength(instance.shadowStrength ?? 0.8);
    instance.vrm.scene.traverse(node => {
      if (!node.isMesh || node === receiver) return;
      node.castShadow = enabled && strength > MIN_SHADOW_STRENGTH;
      node.receiveShadow = false;
    });
  }

  function syncShadows(force = false) {
    if (disposed) return;
    const inputs = [];
    for (const instance of getInstances().values()) {
      if (instance?.vrm?.scene) inputs.push({ instance, root: instance.vrm.scene,
        strength: normalizeShadowStrength(instance.shadowStrength ?? 0.8) });
    }
    const quality = normalizeQualityLevel(getQualityMode());
    const changed = quality !== previousQuality || inputs.length !== previousInputs.length
      || inputs.some((item, index) => item.root !== previousInputs[index]?.root
        || item.strength !== previousInputs[index]?.strength);
    if (!force && !changed) return;
    previousInputs = inputs; previousQuality = quality;
    const enabled = qualityPreset().shadows;
    for (const { instance } of inputs) setCasterFlags(instance, enabled);
    shadowStrength = inputs.length ? inputs.reduce((sum, item) => sum + item.strength, 0) / inputs.length : 0.8;
    receiver.material.opacity = getBaseShadowOpacity(quality) * SHADOW_LAYOUT.opacityScale * shadowStrength;
    receiver.material.needsUpdate = true;
    receiver.visible = enabled && shadowStrength > MIN_SHADOW_STRENGTH;
    receiver.receiveShadow = receiver.visible;
    receiver.castShadow = false;
    shadowLight.shadow.needsUpdate = true;
  }

  function setLook(instance, entry) {
    if (!instance?.vrm?.scene) return;
    appearance.applyBrightness(instance, entry?.brightness ?? instance.brightness ?? 0.7);
    disposeContactShadow(instance);
    instance.shadowStrength = normalizeShadowStrength(entry?.shadowStrength ?? instance.shadowStrength ?? 0.8);
  }

  function applyAvatarLook(instance, entry = null) {
    if (disposed || !instance?.vrm?.scene) return;
    setLook(instance, entry);
    // Initialization can precede publication in the roster map.
    setCasterFlags(instance, qualityPreset().shadows);
    syncShadows(true);
  }

  function syncAppearance(entries = []) {
    if (disposed) return;
    const instances = getInstances();
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!entry?.id || entry.onScene === false) continue;
      const instance = instances.get(entry.id);
      if (instance) setLook(instance, entry);
    }
    syncShadows(true);
  }

  function applyRendererQuality() {
    if (disposed) return;
    const renderer = getRenderer(), preset = qualityPreset();
    renderer.setPixelRatio(preset.pixelRatio);
    renderer.shadowMap.enabled = preset.shadows;
    if (shadowType !== preset.shadowType) {
      invalidateShadowMap();
      shadowType = preset.shadowType;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.shadowMap.type = preset.shadowType;
    syncShadows();
  }

  function applyShadowQuality() {
    if (disposed) return;
    const renderer = getRenderer(), preset = qualityPreset();
    const limit = renderer.capabilities.maxTextureSize;
    const maximum = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : FALLBACK_SHADOW_MAP_LIMIT;
    const size = preset.shadows ? Math.max(1, Math.min(preset.shadowMapSize, maximum)) : 1;
    const shadow = shadowLight.shadow;
    const changed = shadow.mapSize.x !== size || shadow.mapSize.y !== size;
    shadowLight.castShadow = preset.shadows;
    shadow.bias = preset.shadowBias;
    shadow.normalBias = preset.normalBias;
    shadow.mapSize.set(size, size);
    if (changed) invalidateShadowMap();
    syncShadows(true);
  }

  function optimizeMaterials(root) {
    if (disposed || !root) return;
    prepareAvatarMaterials(root);
    const preset = qualityPreset(), textures = new Set();
    root.traverse(node => {
      if (!node.isMesh) return;
      const isReceiver = node === receiver;
      node.castShadow = preset.shadows && !isReceiver;
      node.receiveShadow = preset.shadows && isReceiver;
      if (!isReceiver) node.frustumCulled = false;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!material) continue;
        if (!isReceiver && material.userData) material.userData.receiveShadow = false;
        const texture = material.map;
        if (!texture || textures.has(texture)) continue;
        textures.add(texture);
        texture.anisotropy = preset.anisotropy;
        texture.minFilter = preset.anisotropy > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.needsUpdate = true;
      }
    });
    // General scene optimization must not override an avatar's explicit zero strength.
    syncShadows(true);
  }

  function resetFit() { fittedCamera = null; }

  function fit(force = false) {
    if (disposed) return;
    if (force) {
      for (const instance of getInstances().values()) {
        const mesh = instance?.shadowPlane;
        if (!mesh) continue;
        instance.shadowPlane = null;
        disposeOwnedShadow(mesh);
      }
    }
    syncShadows();
    if (!getRenderer().shadowMap.enabled || !shadowLight.castShadow || shadowStrength <= MIN_SHADOW_STRENGTH) {
      receiver.visible = receiver.receiveShadow = false;
      return;
    }
    receiver.visible = receiver.receiveShadow = true;
    const camera = getCamera();
    camera.updateWorldMatrix(true, false);
    const world = camera.matrixWorld.elements, projection = camera.projectionMatrix.elements;
    if (!force && fittedCamera === camera && world.every((v, i) => v === worldMatrix[i])
      && projection.every((v, i) => v === projectionMatrix[i])) return;
    camera.getWorldDirection(direction).normalize();
    camera.getWorldPosition(cameraWorld);
    center.set(0, SHADOW_LAYOUT.centerY, 0);
    receiver.position.copy(center).addScaledVector(direction, SHADOW_LAYOUT.wallDistance);
    receiver.lookAt(cameraWorld);
    receiver.updateMatrixWorld();
    const depth = lightPosition.copy(receiver.position).sub(cameraWorld).dot(direction);
    if (!(depth > 0.01)) return;
    const zoom = Number.isFinite(camera.zoom) && camera.zoom > 0 ? camera.zoom : 1;
    const height = camera.isPerspectiveCamera
      ? 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * depth / zoom
      : (camera.top - camera.bottom) / zoom;
    const width = camera.isPerspectiveCamera ? height * camera.aspect : (camera.right - camera.left) / zoom;
    if (![width, height].every(value => Number.isFinite(value) && value > 0)) return;
    const targetW = width * SHADOW_LAYOUT.padding, targetH = height * SHADOW_LAYOUT.padding;
    const size = `${targetW.toFixed(3)}x${targetH.toFixed(3)}`;
    if (size !== fittedSize) {
      const old = receiver.geometry;
      receiver.geometry = new THREE.PlaneGeometry(targetW, targetH);
      fittedSize = size;
      old.dispose();
    }
    lightPosition.copy(center).addScaledVector(direction, -SHADOW_LAYOUT.lightDistance);
    lightPosition.y += SHADOW_LAYOUT.lightHeight;
    shadowLight.position.copy(lightPosition);
    shadowLight.target.position.copy(center); shadowLight.target.position.y += SHADOW_LAYOUT.targetYOffset;
    shadowLight.target.updateMatrixWorld(); shadowLight.updateMatrixWorld();
    const shadowCamera = shadowLight.shadow.camera;
    Object.assign(shadowCamera, { left: -targetW / 2, right: targetW / 2, top: targetH / 2,
      bottom: -targetH / 2, near: SHADOW_LAYOUT.near, far: SHADOW_LAYOUT.far });
    shadowCamera.updateProjectionMatrix();
    shadowLight.shadow.needsUpdate = true;
    fittedCamera = camera; worldMatrix = world.slice(); projectionMatrix = projection.slice();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    attempt(() => receiver.removeFromParent());
    attempt(() => receiver.geometry.dispose());
    attempt(() => receiver.material.dispose());
    invalidateShadowMap();
    attempt(() => shadowLight.removeFromParent());
    attempt(() => shadowLight.target.removeFromParent());
    attempt(() => shadowLight.dispose());
    for (const light of lights) { attempt(() => light.removeFromParent()); attempt(() => light.dispose?.()); }
    previousInputs = [];
  }

  return { attach, qualityPreset, applyRendererQuality, applyShadowQuality, applyAvatarLook,
    syncAppearance, syncShadows, optimizeMaterials, resetFit, fit, dispose };
}
