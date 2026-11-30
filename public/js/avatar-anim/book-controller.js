/** For a Three.js GLTF scene: createBookController(root). */
export function createBookController(root) {
  const left = root.getObjectByName("LeftHinge");
  const right = root.getObjectByName("RightHinge");
  if (!left || !right) return null;
  const openAngle = Math.PI / 9;
  return {
    left,
    right,
    /** 0 = closed, 1 = fully open (exported rest pose). */
    setOpenRatio(value) {
      const ratio = Math.min(1, Math.max(0, Number(value) || 0));
      const angle = Math.PI / 2 + (openAngle - Math.PI / 2) * ratio;
      left.rotation.z = -angle;
      right.rotation.z = angle;
    },
  };
}
