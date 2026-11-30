import { Box3, Vector3 } from 'three';
import { getMeshWorldBox, computeBallRadiusFromInstance } from '../props/consumable-models.js';

/**
 * Live physics-object bounds and projected footprints. Scratch geometry belongs
 * here; returned bounds are temporary until the next measurement. Measuring a
 * separate volleyball never replaces the active food/drink object or its radius.
 */
export function createPhysicsObjectGeometry({ read, projectObject, projectPoint, cameraBasis,
  minimumScreenRadius, hitboxScale }) {
  const box = new Box3(), size = new Vector3(), center = new Vector3();
  const rightPoint = new Vector3(), upPoint = new Vector3();

  function worldBox() {
    const { object, consumable } = read();
    object.updateMatrixWorld(true);
    return consumable ? getMeshWorldBox(object, box) : box.setFromObject(object);
  }

  function collisionCenter(target) {
    if (!read().object) return target.set(0, 0, 0);
    return worldBox().getCenter(target);
  }

  function depthHalf() {
    const state = read();
    if (!state.object || !state.consumable) return state.radius;
    worldBox().getSize(size);
    return Math.max(size.z * .5, .08);
  }

  function sphereMetrics(object = read().object, radius = read().radius) {
    if (!object || !radius || !read().ready) {
      return { radius: minimumScreenRadius, radiusX: minimumScreenRadius, radiusY: minimumScreenRadius };
    }
    const projected = projectObject(object);
    const basis = cameraBasis();
    rightPoint.copy(object.position).addScaledVector(basis.right, radius);
    const right = projectPoint(rightPoint);
    upPoint.copy(object.position).addScaledVector(basis.up, radius);
    const up = projectPoint(upPoint);
    const radiusX = Math.max(0, Math.abs(right.x - projected.x));
    const radiusY = Math.max(0, Math.abs(up.y - projected.y));
    return { radius: Math.max(radiusX, radiusY, minimumScreenRadius), radiusX, radiusY };
  }

  function collisionRadius() {
    return Math.max(sphereMetrics().radius * hitboxScale, minimumScreenRadius);
  }

  function sphereRadiusFor(object) {
    if (!object || !read().ready) return minimumScreenRadius;
    return sphereMetrics(object, computeBallRadiusFromInstance(object)).radius;
  }

  function screenRadius() {
    const state = read();
    if (!state.object || !state.ready) return minimumScreenRadius;
    if (!state.consumable) return collisionRadius();
    worldBox().getCenter(center);
    const projected = projectPoint(center);
    box.getSize(size);
    const basis = cameraBasis();
    rightPoint.copy(center).addScaledVector(basis.right, size.x * .5);
    const right = projectPoint(rightPoint);
    upPoint.copy(center).addScaledVector(basis.up, size.y * .5);
    const up = projectPoint(upPoint);
    return Math.max(Math.abs(right.x - projected.x), Math.abs(up.y - projected.y), minimumScreenRadius);
  }

  return { worldBox, collisionCenter, depthHalf, sphereMetrics, collisionRadius, sphereRadiusFor, screenRadius };
}
