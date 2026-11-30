import { Euler, Quaternion, MathUtils } from 'three';

/** Keep procedural poses in degrees, converting only at the shared quaternion boundary. */
export function createDegreePoseWriter(writePose) {
  return (bone, [x, y, z], options) => writePose(
    bone,
    new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z))),
    options,
  );
}
