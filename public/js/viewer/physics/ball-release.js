import { RELEASE_SCALE, BALL_THROW_VELOCITY_SCALE } from './ball-flight.js';

export const MIN_MOMENTUM_SPEED = 0.02; // Screen pixels per millisecond.
const MOMENTUM_TIMEOUT_MS = 250;
const POINTER_STALE_MS = 100;
const MAX_RELEASE_SPEED = 16;
const MIN_PLANAR_THROW_SPEED = 0.055;
const MIN_ASSISTED_DEPTH_SPEED = 0.003;

/** Volleyball ignores stale pointer motion; consumables retain their ordinary drop momentum. */
export function getReleasePointerVelocity(pointer, now, recentOnly = false) {
  const { velocity, momentum, moveTime, flickTime } = pointer;
  const recentMove = moveTime && now - moveTime <= POINTER_STALE_MS;
  let result = recentOnly
    ? (recentMove ? { x: velocity.x, y: velocity.y } : { x: 0, y: 0 })
    : { ...velocity };
  const recentFlick = (!recentOnly || flickTime) && now - flickTime <= MOMENTUM_TIMEOUT_MS;
  if (Math.hypot(result.x, result.y) < MIN_MOMENTUM_SPEED && recentFlick) {
    result = recentOnly ? { x: momentum.x, y: momentum.y } : { ...momentum };
  }
  const magnitude = Math.hypot(result.x, result.y);
  if (magnitude && magnitude > MAX_RELEASE_SPEED) {
    const scale = MAX_RELEASE_SPEED / magnitude;
    result.x *= scale;
    result.y *= scale;
  }
  return result;
}

/** Decide drops and rally admission; scene adapters commit motion and avatar-local effects. */
export function createBallRelease({ getContext, readPointer, commitRoom, clearMomentum,
  consumable, volley, rally, now = () => performance.now() }) {
  function releaseConsumable(time = now()) {
    const context = getContext();
    if (!context.grabbed || !context.consumable) return false;
    commitRoom();
    if (getContext().offerActive && consumable.nearHand()) {
      consumable.accept();
      return true;
    }
    const velocity = getReleasePointerVelocity(readPointer(), time);
    const scale = RELEASE_SCALE * BALL_THROW_VELOCITY_SCALE * 0.85;
    consumable.finish({ x: velocity.x * scale, y: -velocity.y * scale, z: 0 });
    return true;
  }

  function beginHit(prediction) {
    volley.setStyle(prediction.style);
    const ownerId = prediction.instance?.id || getContext().primaryId;
    volley.resetHit(ownerId);
    rally.active = true;
    rally.phase = 'playingHit';
    rally.returnLaunched = false;
    const contactOffset = prediction.style === 2 ? 0.65 : 0.75;
    const speed = volley.clipSpeed(prediction.style);
    rally.hitContactTime = getContext().simulationTime + (Number(prediction.contactFrame) || 0) / 60;
    rally.hitStartTime = rally.hitContactTime - contactOffset / speed;
    rally.hitTimelineSeeded = false;
    if (ownerId) {
      rally.ownerId = ownerId;
      if (volley.claim(ownerId)) rally.participantIds.add(ownerId);
      rally.settledIds.add(ownerId);
    }
    volley.applyHit(prediction.instance);
  }

  function releaseVolley(zVelocity, time = now(), depthAssisted = false) {
    if (!getContext().grabbed) return false;
    commitRoom();
    const velocity = getReleasePointerVelocity(readPointer(), time, true);
    // Only wheel/keyboard assistance may add depth to a pointer release.
    const depth = depthAssisted && Math.abs(zVelocity) >= MIN_ASSISTED_DEPTH_SPEED ? zVelocity : 0;
    const waiting = volley.prepare();
    const throwIntent = Math.hypot(velocity.x, velocity.y) >= MIN_PLANAR_THROW_SPEED
      || (depthAssisted && Math.abs(depth) >= MIN_ASSISTED_DEPTH_SPEED);
    if (waiting && !throwIntent) clearMomentum();
    if (waiting && throwIntent) {
      const prediction = volley.predict(velocity, depth);
      if (prediction.hitsAvatar) beginHit(prediction);
    }
    volley.finish(velocity, depth, time);
    return true;
  }

  return { releaseConsumable, releaseVolley };
}
