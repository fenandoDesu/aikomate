import * as THREE from 'three';
import { CONSUMABLE_DEFAULT_LIGHT_FACTOR } from '../../consumable-config.js';

const boundsBuffer = new THREE.Box3();
const meshBoundsBuffer = new THREE.Box3();
const sizeBuffer = new THREE.Vector3();

export function getMeshWorldBox(object, target = boundsBuffer) {
  target.makeEmpty();
  let hasMesh = false;
  object.traverse((child) => {
    if (!child.isMesh || !child.visible) return;
    child.updateWorldMatrix(true, false);
    // setFromObject also includes descendants, letting a hidden nested mesh
    // enlarge its visible parent's bounds. Measure only this mesh, retaining
    // Three.js's object-level bounds for skinned/instanced meshes.
    if (child.boundingBox !== undefined) {
      if (child.boundingBox === null) child.computeBoundingBox();
      meshBoundsBuffer.copy(child.boundingBox);
    } else {
      if (child.geometry.boundingBox === null) child.geometry.computeBoundingBox();
      meshBoundsBuffer.copy(child.geometry.boundingBox);
    }
    meshBoundsBuffer.applyMatrix4(child.matrixWorld);
    if (!hasMesh) {
      target.copy(meshBoundsBuffer);
      hasMesh = true;
    } else {
      target.union(meshBoundsBuffer);
    }
  });
  if (!hasMesh) target.setFromObject(object);
  return target;
}

export function scalePhysicsObjectToSize(instance, targetSize) {
  getMeshWorldBox(instance, boundsBuffer);
  boundsBuffer.getSize(sizeBuffer);
  const maxDim = Math.max(sizeBuffer.x, sizeBuffer.y, sizeBuffer.z, 0.001);
  const scale = targetSize / maxDim;
  instance.scale.setScalar(scale);
  instance.updateMatrixWorld(true);
}

/** Strip common Sketchfab/export cruft (lights, cameras) from consumable GLBs. */
export function sanitizeConsumableGltfExport(root) {
  if (!root) return;
  const removeTypes = new Set([
    "AmbientLight",
    "DirectionalLight",
    "PointLight",
    "SpotLight",
    "HemisphereLight",
    "PerspectiveCamera",
    "OrthographicCamera",
  ]);
  const toRemove = [];
  root.traverse((obj) => {
    if (removeTypes.has(obj.type)) toRemove.push(obj);
  });
  for (const obj of toRemove) {
    obj.parent?.remove(obj);
  }
}

/** Older coffee Sketchfab exports had lights/camera and a duplicate skinned cup; no-op if layout differs. */
export function sanitizeCoffeeModel(root) {
  const rootNode = root?.getObjectByName?.("RootNode");
  if (!rootNode) return;

  const keepNames = new Set(["Cylinder", "Circle"]);
  const children = [...rootNode.children];
  if (!children.some((child) => keepNames.has(child.name))) return;

  for (const child of children) {
    if (keepNames.has(child.name)) continue;
    child.parent?.remove(child);
  }
}

export function sanitizeConsumableInstance(instance, key) {
  sanitizeConsumableGltfExport(instance);
  if (key === "coffee") sanitizeCoffeeModel(instance);
}

/** Brighten/dim consumable response to scene lights without washing out albedo (1 = unchanged). */
export function applyConsumableLightFactor(object3d, lightFactor = CONSUMABLE_DEFAULT_LIGHT_FACTOR) {
  const factor = Number.isFinite(lightFactor) && lightFactor > 0
    ? lightFactor
    : CONSUMABLE_DEFAULT_LIGHT_FACTOR;

  object3d.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;

    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      if (!mat) continue;
      if (mat.color && !mat.userData._consumableBaseColor) {
        mat.userData._consumableBaseColor = mat.color.clone();
      }
      if (mat.roughness != null && mat.userData._consumableBaseRoughness == null) {
        mat.userData._consumableBaseRoughness = mat.roughness;
      }
      if (mat.metalness != null && mat.userData._consumableBaseMetalness == null) {
        mat.userData._consumableBaseMetalness = mat.metalness;
      }
      if (mat.emissive && !mat.userData._consumableBaseEmissive) {
        mat.userData._consumableBaseEmissive = mat.emissive.clone();
      }
      if (mat.emissiveIntensity != null && mat.userData._consumableBaseEmissiveIntensity == null) {
        mat.userData._consumableBaseEmissiveIntensity = mat.emissiveIntensity;
      }

      const baseColor = mat.userData._consumableBaseColor;
      const usesTextureAlbedo = Boolean(mat.map);

      if (baseColor && mat.color && !usesTextureAlbedo) {
        if (factor === 1) {
          mat.color.copy(baseColor);
        } else if (factor > 1) {
          const invGamma = 1 / factor;
          mat.color.setRGB(
            Math.pow(baseColor.r, invGamma),
            Math.pow(baseColor.g, invGamma),
            Math.pow(baseColor.b, invGamma),
          );
        } else {
          mat.color.copy(baseColor).multiplyScalar(factor);
        }
      } else if (baseColor && mat.color) {
        mat.color.copy(baseColor);
      }

      const baseRoughness = mat.userData._consumableBaseRoughness;
      if (mat.roughness != null && baseRoughness != null) {
        mat.roughness = factor >= 1
          ? THREE.MathUtils.clamp(baseRoughness / factor, 0.12, 1)
          : THREE.MathUtils.clamp(baseRoughness * (2 - factor), 0.12, 1);
      }

      const baseMetalness = mat.userData._consumableBaseMetalness;
      if (mat.metalness != null && baseMetalness != null) {
        mat.metalness = factor >= 1
          ? THREE.MathUtils.clamp(baseMetalness / Math.sqrt(factor), 0, 1)
          : THREE.MathUtils.clamp(baseMetalness * factor, 0, 1);
      }

      if (mat.emissive && mat.userData._consumableBaseEmissive) {
        mat.emissive.copy(mat.userData._consumableBaseEmissive);
      }
      if (mat.emissiveIntensity != null && mat.userData._consumableBaseEmissiveIntensity != null) {
        mat.emissiveIntensity = mat.userData._consumableBaseEmissiveIntensity;
      }

      mat.needsUpdate = true;
    }
  });
}

export function computeBallRadiusFromInstance(instance) {
  getMeshWorldBox(instance, boundsBuffer);
  boundsBuffer.getSize(sizeBuffer);
  // A sphere's AABB diagonal is sqrt(3) times its diameter. Using its
  // bounding-sphere radius made the ball rebound well before the visible edge.
  return Math.max(sizeBuffer.x, sizeBuffer.y, sizeBuffer.z, 0.16) * 0.5;
}

export function buildCenteredConsumablePivot(mesh) {
  const pivot = new THREE.Group();
  pivot.add(mesh);
  mesh.position.set(0, 0, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.quaternion.identity();

  pivot.updateMatrixWorld(true);
  getMeshWorldBox(mesh, boundsBuffer);
  const center = boundsBuffer.getCenter(new THREE.Vector3());
  const localCenter = pivot.worldToLocal(center);
  mesh.position.sub(localCenter);
  pivot.updateMatrixWorld(true);
  return pivot;
}
