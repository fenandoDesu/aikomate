import * as THREE from 'three';

/** One reusable axis overlay; geometry/material ownership ends at dispose(). */
export function createBoneAxisRings({ getScene }) {
  let boneDebugAxisRings = null;
  const _boneDebugWorldPos = new THREE.Vector3();
  const _boneDebugWorldQuat = new THREE.Quaternion();

  function ensureBoneDebugAxisRings() {
    const scene = getScene();
    if (boneDebugAxisRings) return boneDebugAxisRings;
    if (!scene) return null;

    const group = new THREE.Group();
    group.name = "BoneDebugAxisRings";
    group.visible = false;
    group.renderOrder = 999;

    const geometry = new THREE.TorusGeometry(1, 0.018, 12, 96);
    const ringDefs = [
      { axis: "x", color: 0xff5252, rotation: [0, Math.PI / 2, 0] },
      { axis: "y", color: 0x52ff7a, rotation: [Math.PI / 2, 0, 0] },
      { axis: "z", color: 0x5294ff, rotation: [0, 0, 0] },
    ];

    const rings = {};
    for (const def of ringDefs) {
      const material = new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.86,
        depthTest: false,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(geometry, material);
      ring.name = `BoneDebugAxisRing_${def.axis}`;
      ring.rotation.set(...def.rotation);
      ring.renderOrder = 1000;
      group.add(ring);
      rings[def.axis] = ring;
    }

    scene.add(group);
    boneDebugAxisRings = { group, geometry, rings };
    return boneDebugAxisRings;
  }

  function hideBoneDebugAxisRings() {
    if (boneDebugAxisRings?.group) {
      boneDebugAxisRings.group.visible = false;
    }
  }

  function updateBoneDebugAxisRings(bone, sizeCm) {
    const rings = ensureBoneDebugAxisRings();
    if (!rings || !bone?.quaternion) {
      hideBoneDebugAxisRings();
      return;
    }

    bone.getWorldPosition(_boneDebugWorldPos);
    bone.getWorldQuaternion(_boneDebugWorldQuat);
    rings.group.position.copy(_boneDebugWorldPos);
    rings.group.quaternion.copy(_boneDebugWorldQuat);

    const avatarHeightMeters = Number(sizeCm?.heightCm) / 100;
    const radius = THREE.MathUtils.clamp(
      Number.isFinite(avatarHeightMeters) ? avatarHeightMeters * 0.085 : 0.14,
      0.08,
      0.24
    );
    rings.group.scale.setScalar(radius);
    rings.group.visible = true;
  }

  function dispose() {
    if (!boneDebugAxisRings) return;
    const { group, geometry, rings } = boneDebugAxisRings;
    group.removeFromParent();
    geometry.dispose();
    for (const ring of Object.values(rings)) ring.material.dispose();
    boneDebugAxisRings = null;
  }
  return { update: updateBoneDebugAxisRings, hide: hideBoneDebugAxisRings, dispose };
}
