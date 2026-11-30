/** Authored rotations are in degrees; values may be functions of clip time/vars. */
export function eulerAngles(x = 0, y = 0, z = 0) {
  return { x, y, z };
}

/** Clip-local VRM convention wins when avatars of different versions share a frame. */
export function createVrmAngle(getVrmFactor) {
  return (angle = 0) => (_time, vars) => {
    const factor = Number.isFinite(vars?.vrmFactor) ? vars.vrmFactor : getVrmFactor();
    return angle * factor;
  };
}
