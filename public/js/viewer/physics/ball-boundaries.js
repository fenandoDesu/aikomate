import { MathUtils } from 'three';

/** Resolve prop boundaries without retaining a scene object or owning its integration clock. */
export function createBallBoundaries({ read, isConsumable, restitution, measureBox, viewBounds,
  depthHalf, volleyDepth, screenBoundary, setPlane, radiusFactor, depthMin, depthMax,
  planarDamping, restVelocityY }) {
  function consumableBoundary() {
    const { ready, object, velocity, inFlight, planeZ, discarding } = read();
    if (!ready || discarding) return;
    const bounce = restitution();
    const consumable = isConsumable();

    // Visible-mesh bounds exclude oversized helper nodes in imported consumable models.
    let box = measureBox();
    let bounds = viewBounds();
    if (box.min.x < bounds.left) {
      object.position.x += bounds.left - box.min.x;
      if (velocity.x < 0) velocity.x *= -bounce;
    } else if (box.max.x > bounds.right) {
      object.position.x -= box.max.x - bounds.right;
      if (velocity.x > 0) velocity.x *= -bounce;
    }

    // Perspective makes floor Y depend on screen X. Resample after the side-wall correction.
    box = measureBox();
    bounds = viewBounds();
    if (box.min.y < bounds.bottom) {
      object.position.y += bounds.bottom - box.min.y;
      if (velocity.y < 0) {
        velocity.y *= -bounce;
        if (consumable) {
          velocity.x *= planarDamping;
          velocity.z *= planarDamping;
          if (Math.abs(velocity.y) < restVelocityY) velocity.y = 0;
        }
      }
    } else if (box.max.y > bounds.top && velocity.y > 0) {
      object.position.y -= box.max.y - bounds.top;
      velocity.y *= -bounce;
    }

    measureBox();
    const margin = depthHalf() * radiusFactor;
    const minZ = depthMin + margin, maxZ = depthMax - margin;
    if (inFlight) {
      if (object.position.z < minZ) {
        object.position.z = minZ;
        velocity.z *= -bounce;
      } else if (object.position.z > maxZ) {
        object.position.z = maxZ;
        velocity.z *= -bounce;
      }
    } else {
      const clamped = MathUtils.clamp(planeZ, minZ, maxZ);
      object.position.z = clamped;
      if (clamped !== planeZ) setPlane(clamped);
    }
  }

  function resolve() {
    const { ready, object, velocity, inFlight, planeZ } = read();
    if (!ready) return;
    if (isConsumable()) {
      consumableBoundary();
      return;
    }

    // Volleyball uses its projected radius, not the imported hierarchy's world AABB.
    const bounce = restitution();
    const screenState = { px: object.position.x, py: object.position.y, pz: object.position.z,
      vx: velocity.x, vy: velocity.y };
    screenBoundary(screenState, bounce);
    object.position.x = screenState.px;
    object.position.y = screenState.py;
    velocity.x = screenState.vx;
    velocity.y = screenState.vy;

    const { minZ, maxZ } = volleyDepth();
    if (inFlight) {
      // Unlike consumable AABB depth correction, reflect only an outward-moving sphere.
      if (object.position.z < minZ) {
        object.position.z = minZ;
        if (velocity.z < 0) velocity.z *= -bounce;
      } else if (object.position.z > maxZ) {
        object.position.z = maxZ;
        if (velocity.z > 0) velocity.z *= -bounce;
      }
    } else {
      const clamped = MathUtils.clamp(planeZ, minZ, maxZ);
      object.position.z = clamped;
      if (clamped !== planeZ) setPlane(clamped);
    }
  }

  return { resolve };
}
