import { MathUtils } from 'three';

export function normalizeShadowStrength(value) {
  if (value == null || !Number.isFinite(Number(value))) return 0.8;
  const strength = Number(value);
  // Existing settings contain both 0..1 fractions and 0..100 slider values.
  return MathUtils.clamp(strength > 1.5 ? strength / 100 : strength, 0, 1);
}

export function brightnessToMaterialFactor(value) {
  const normalized = MathUtils.clamp(Number(value) || 0, -5, 5) / 5;
  const curve = Math.sign(normalized) * Math.pow(Math.abs(normalized), 0.9);
  return Math.max(0.12, 1 + curve * 0.95);
}

/** Snapshot original colors once; repeated appearance edits never compound tint. */
export function createAvatarAppearance() {
  const bases = new WeakMap();
  function applyMaterial(material, factor) {
    if (!material) return;
    let base = bases.get(material);
    if (!base) {
      base = {
        color: material.color?.isColor ? material.color.clone() : null,
        emissive: material.emissive?.isColor ? material.emissive.clone() : null,
        shade: material.shadeColorFactor?.isColor ? material.shadeColorFactor.clone() : null,
        emissiveIntensity: material.emissiveIntensity,
      };
      bases.set(material, base);
    }
    if (base.color && material.color?.isColor) material.color.copy(base.color).multiplyScalar(factor);
    if (base.emissive && material.emissive?.isColor) material.emissive.copy(base.emissive).multiplyScalar(factor);
    if (base.shade && material.shadeColorFactor?.isColor) material.shadeColorFactor.copy(base.shade).multiplyScalar(factor);
    if (base.emissiveIntensity != null && material.emissiveIntensity != null) {
      material.emissiveIntensity = base.emissiveIntensity * factor;
    }
    material.needsUpdate = true;
  }

  function applyBrightness(instance, value) {
    const root = instance?.vrm?.scene;
    if (!root) return;
    const brightness = Number.isFinite(Number(value)) ? Number(value) : 0.7;
    const factor = brightnessToMaterialFactor(brightness);
    const seen = new Set();
    root.traverse(node => {
      if (!node.isMesh) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material && !seen.has(material)) { seen.add(material); applyMaterial(material, factor); }
      }
    });
    instance.brightness = brightness;
  }

  return { applyBrightness };
}

/** Skinned-mesh bind-pose bounds can clip posed VRM heads at otherwise visible positions. */
export function disableVrmFrustumCulling(root) {
  root?.traverse?.(node => { if (node.isMesh || node.isSkinnedMesh) node.frustumCulled = false; });
}

const disposedShadows = new WeakSet();

/** Legacy shadow meshes own their resources; a failed cleanup cannot skip the rest. */
export function disposeOwnedShadow(mesh, logger = console) {
  if (!mesh || disposedShadows.has(mesh)) return;
  disposedShadows.add(mesh);
  const attempt = cleanup => { try { cleanup(); } catch (error) { logger.warn('[rendering] Shadow cleanup failed:', error); } };
  attempt(() => mesh.removeFromParent?.());
  attempt(() => mesh.geometry?.dispose?.());
  for (const material of new Set(Array.isArray(mesh.material) ? mesh.material : [mesh.material])) {
    attempt(() => material?.dispose?.());
  }
}

export function disposeContactShadow(instance) {
  if (!instance) return;
  const mesh = instance.contactShadow;
  instance.contactShadow = null;
  disposeOwnedShadow(mesh);
}
