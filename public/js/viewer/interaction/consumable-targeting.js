import * as THREE from 'three';

const GIVE_BONES = ['leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm'];
// Snack handoffs deliberately accept a wider screen/depth region than volleyball.
const SCREEN_PAD_PX = 96;
const DEPTH_SLAB_HALF = 1.35;
const MIDPOINT_PAD_PX = 110;
const DEPTH_SCORE_WEIGHT = 8;
const MIDPOINT_DISTANCE_WEIGHT = 0.92;
const FOREARM_SCORE_PENALTY = 18;

function boneScore(prop, meta, name, depthSlab) {
  if (!meta) return Infinity;
  const { screen, axisScreenRightDir: right, axisScreenUpDir: up } = meta;
  if (![screen?.x, screen?.y, right?.x, right?.y, up?.x, up?.y,
    meta.depthCenter, meta.halfWidthPx, meta.halfHeightPx].every(Number.isFinite)) return Infinity;
  if (meta.halfWidthPx < 0 || meta.halfHeightPx < 0) return Infinity;
  const dz = Math.abs(prop.depth - meta.depthCenter);
  if (dz > depthSlab) return Infinity;
  const dx = prop.screen.x - screen.x, dy = prop.screen.y - screen.y;
  const pad = prop.radius + SCREEN_PAD_PX;
  if (Math.abs(dx * right.x + dy * right.y) > meta.halfWidthPx + pad
    || Math.abs(dx * up.x + dy * up.y) > meta.halfHeightPx + pad) return Infinity;
  const hand = name === 'leftHand' || name === 'rightHand';
  return Math.hypot(dx, dy) + dz * DEPTH_SCORE_WEIGHT + (hand ? 0 : FOREARM_SCORE_PENALTY);
}

/** Synchronous recipient queries; selection never changes focus or offer state. */
export function createConsumableTargeting({ getContext, getPropGeometry, inRoom,
  withAvatar, getBody, project, hitbox }) {
  const leftPosition = new THREE.Vector3(), midpoint = new THREE.Vector3();

  function candidates({ avatars, offer, body, multiMonitor }) {
    const eligible = instance => instance?.runtime?.body && inRoom(instance);
    let result = offer.active && offer.participantIds?.length
      ? offer.participantIds.map(id => avatars.get(id)).filter(eligible) : [];
    if (!result.length) result = [...avatars.values()].filter(eligible);
    // Single-avatar initialization can precede publication into the roster.
    if (!result.length && body && !multiMonitor) result = [null];
    return result;
  }

  function midpointScore(prop, depthSlab) {
    const body = getBody(), left = body?.leftHand, right = body?.rightHand;
    if (!left || !right) return Infinity;
    left.updateWorldMatrix(true, false);
    right.updateWorldMatrix(true, false);
    left.getWorldPosition(leftPosition);
    right.getWorldPosition(midpoint);
    midpoint.add(leftPosition).multiplyScalar(0.5);
    const screen = project(midpoint), dz = Math.abs(prop.depth - midpoint.z);
    if (![screen.x, screen.y, dz].every(Number.isFinite) || dz > depthSlab) return Infinity;
    const distance = Math.hypot(prop.screen.x - screen.x, prop.screen.y - screen.y);
    // Favor the natural two-hand drop zone over an equally close single bone.
    return distance <= prop.radius + MIDPOINT_PAD_PX ? distance * MIDPOINT_DISTANCE_WEIGHT + dz * DEPTH_SCORE_WEIGHT : Infinity;
  }

  function find(worldPosition = null) {
    const context = getContext();
    if (!context.ready) return null;
    const geometry = getPropGeometry(worldPosition);
    const screen = project(geometry.position);
    const prop = { screen, depth: geometry.position.z, radius: geometry.screenRadius };
    if (![screen.x, screen.y, prop.depth, prop.radius, geometry.depthHalf].every(Number.isFinite)
      || prop.radius < 0 || geometry.depthHalf < 0) return null;
    const depthSlab = DEPTH_SLAB_HALF + geometry.depthHalf;
    let best = null, bestScore = Infinity;
    for (const instance of candidates(context)) {
      withAvatar(instance, () => {
        let score = midpointScore(prop, depthSlab);
        for (const name of GIVE_BONES) score = Math.min(score, boneScore(prop, hitbox(name), name, depthSlab));
        // Strict comparison preserves stable roster order for equal scores.
        if (score < bestScore) { best = instance; bestScore = score; }
      });
    }
    return bestScore < Infinity ? { instance: best, score: bestScore } : null;
  }

  return { find };
}
