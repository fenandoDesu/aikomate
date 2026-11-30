import * as THREE from "three";

/** Shared portrait/desktop appearance; capture size and runtime quality stay local. */
export function applyAvatarRendererAppearance(renderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
}

export function createAvatarStudioLighting() {
  const ambient = new THREE.AmbientLight(0xfff6ee, 0.82);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x7a6a5c, 0.48);
  hemi.position.set(0, 2.2, 0);
  const key = new THREE.DirectionalLight(0xfff8f2, 1.15);
  key.position.set(1.1, 2.2, 2.4);
  const fill = new THREE.DirectionalLight(0xd9e7ff, 0.48);
  fill.position.set(-1.6, 1.4, 1.2);
  const rim = new THREE.DirectionalLight(0xffe4d2, 0.36);
  rim.position.set(0.2, 1.6, -1.8);
  return { ambient, hemi, key, fill, rim };
}

export function prepareAvatarMaterials(root) {
  root?.traverse((obj) => {
    if (!obj.isMesh) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const material of materials) {
      if (!material) continue;
      // Match portraits without hiding meshes: VRoid face/body can share outline passes.
      if (material.outlineWidthMode != null && material.outlineWidthMode !== "none") {
        material.outlineWidthMode = "none";
        material.needsUpdate = true;
      }
      if (typeof material.outlineWidthFactor === "number") material.outlineWidthFactor = 0;
    }
  });
}
