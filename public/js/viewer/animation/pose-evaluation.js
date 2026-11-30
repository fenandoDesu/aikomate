import * as THREE from 'three';

/** Resolve the authored degree values into quaternions for one sample. */
function resolve(v, t, vars) {
  if (typeof v === "function") return v(t, vars);
  return v ?? 0;
}

export function evaluatePose(poseDef, t, vars = {}) {

  const pose = {};
  // Partial turns scale authored Euler angles so the side-step and hip twist
  // stay proportional to the root spin.
  const turnSc =
    vars.turnEulerScale != null && vars.turnEulerScale > 0 ? vars.turnEulerScale : 1;

  for (const [bone, rot] of Object.entries(poseDef)) {

    let x = resolve(rot.x, t, vars);
    let y = resolve(rot.y, t, vars);
    let z = resolve(rot.z, t, vars);
    if (turnSc !== 1) {
      x *= turnSc;
      y *= turnSc;
      z *= turnSc;
    }

    pose[bone] = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(THREE.MathUtils.degToRad(x), THREE.MathUtils.degToRad(y), THREE.MathUtils.degToRad(z))
    );
  }

  return pose;
}
