import { Vector3, MathUtils } from 'three';

/**
 * Choose eligible avatar contacts and resolve the deepest overlap. Geometry stays
 * with the bone query; room admission, scoped bindings and volley launch stay with
 * their owners. Only the scratch center and last successful repel time live here.
 */
export function createAvatarBallContacts({ instances, read, rally, withAvatar, inRoom, query, center,
  consumable, volley, restitution, setPlane, repelCooldownMs, planarDamping, now = () => performance.now() }) {
  const contactCenter = new Vector3();
  let lastRepelTime = 0;

  function travelingToUser() {
    const state = read();
    return Boolean(state.session && rally.returnLaunched && !state.grabbed
      && !consumable.active() && state.inFlight && state.velocity.z > 0);
  }

  function findBest(worldPosition, velocity, inFlight) {
    let best = null, bestInstance = null;
    const consider = (instance, hit) => {
      if (hit && (!best || hit.bestDisp > best.bestDisp)) {
        best = hit;
        bestInstance = instance;
      }
    };
    if (instances.size) {
      for (const instance of instances.values()) {
        if (!instance?.runtime?.body || instance.dragging || !inRoom(instance)) continue;
        // An outgoing return cannot hit its own hitter again. During wind-up,
        // only the selected hitter may contact the incoming ball.
        if (instance.id === rally.ownerId && travelingToUser()) continue;
        const state = read();
        if (state.session && rally.phase === 'playingHit' && !rally.returnLaunched
          && !state.grabbed && instance.id !== rally.ownerId) continue;
        withAvatar(instance, () => consider(instance, query(worldPosition, velocity, inFlight)));
      }
    } else if (read().body) {
      consider(null, query(worldPosition, velocity, inFlight));
    }
    return best ? { hit: best, instance: bestInstance } : null;
  }

  function resolve() {
    const state = read();
    if (!state.ball || state.discarding) return;
    center(contactCenter);
    const found = findBest(contactCenter, state.velocity, state.inFlight);
    if (!found) return;
    const { hit, instance } = found;
    const { bestNx, bestNy, bestNz, bestDisp } = hit;
    const velocity = state.velocity;
    const planarSpeed = Math.hypot(velocity.x, velocity.y);
    if (consumable.active() && consumable.resting() && planarSpeed < 0.02 && bestNy > 0.55) return;

    const timestamp = now();
    const moving = state.inFlight || planarSpeed > 0.0025 || Math.abs(velocity.z) > 0.0008;
    const emotion = instance?.runtime?.currentEmotion || state.emotion;
    const intentionalHit = state.session && rally.active && rally.phase === 'playingHit'
      && !rally.returnLaunched && emotion === 'playVolley';
    // A geometric overlap during wind-up must not bounce the incoming ball early.
    if (intentionalHit && rally.hitContactTime != null && state.time < rally.hitContactTime) return;
    if (intentionalHit && !state.grabbed && moving && timestamp - lastRepelTime >= repelCooldownMs) {
      const launched = instance ? withAvatar(instance, volley.launch) : volley.launch();
      if (launched) {
        lastRepelTime = timestamp;
        rally.returnLaunched = true;
        return;
      }
    }

    const position = state.ball.position;
    position.x += bestNx * bestDisp;
    position.y += bestNy * bestDisp;
    position.z += bestNz * bestDisp;
    const bounce = restitution();
    const alongNormal = velocity.x * bestNx + velocity.y * bestNy + velocity.z * bestNz;
    if (alongNormal < 0) {
      const impulse = (1 + bounce) * alongNormal;
      velocity.x -= impulse * bestNx;
      velocity.y -= impulse * bestNy;
      velocity.z -= impulse * bestNz;
      if (consumable.active() && Math.abs(bestNy) > 0.5) {
        velocity.x *= planarDamping;
        velocity.z *= planarDamping;
      }
    }
    if (!state.inFlight) {
      const { minZ, maxZ } = consumable.active() ? consumable.depthLimits() : volley.depthLimits();
      const plane = MathUtils.clamp(position.z, minZ, maxZ);
      setPlane(plane);
      position.z = plane;
    }
  }

  return { findBest, resolve, travelingToUser };
}
