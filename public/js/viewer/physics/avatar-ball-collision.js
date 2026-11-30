import * as THREE from 'three';

import { INTERACTIVE_BONE_NAMES } from '../spatial/hitbox-profile.js';

const AVATAR_BALL_Z_DEPTH_HALF = 0.44;

/**
 * Resolve projected bone OBB overlap into a world-space normal and penetration.
 * The viewer chooses eligible avatars and applies response; this query changes neither.
 */
export function createAvatarBallCollision({ isReady, ensureCameraBasis, projectPoint, getScreenRadius, getDepthHalf, getHitbox }) {
  const normal = new THREE.Vector3();
  function findHit(worldPos, vel, inFlightFlag) {
    if (!isReady()) return null;

    ensureCameraBasis();

    const ballScreen = projectPoint(worldPos);
    // Do not frustum-cull here: NDC z conventions vary; OBB test already rejects off-screen balls.

    const ballScreenRadius = getScreenRadius();
    const ballDepth = worldPos.z;
    const zSlabHalf = AVATAR_BALL_Z_DEPTH_HALF + getDepthHalf();

    let bestScore = 0;
    let bestNx = 0;
    let bestNy = 0;
    let bestNz = 0;
    let bestDisp = 0;
    let bestHit = false;
    let bestBone = "";

    const planarSpeed = Math.hypot(vel.x, vel.y);
    const zDominant =
      inFlightFlag &&
      Math.abs(vel.z) > planarSpeed * 0.2 + 0.0006;

    for (const name of INTERACTIVE_BONE_NAMES) {
      const meta = getHitbox(name);
      if (!meta) continue;

      const {
        screen,
        axisScreenRightDir,
        axisScreenUpDir,
        axisWorldRight,
        axisWorldUp,
        halfWidthPx,
        halfHeightPx,
        halfWidthWorld,
        halfHeightWorld,
        depthCenter
      } = meta;

      if (!Number.isFinite(depthCenter)) continue;

      const dx = ballScreen.x - screen.x;
      const dy = ballScreen.y - screen.y;
      const coordRight = dx * axisScreenRightDir.x + dy * axisScreenRightDir.y;
      const coordUp = dx * axisScreenUpDir.x + dy * axisScreenUpDir.y;

      const halfW = halfWidthPx + ballScreenRadius;
      const halfH = halfHeightPx + ballScreenRadius;

      if (Math.abs(coordRight) > halfW || Math.abs(coordUp) > halfH) continue;

      const overlapRight = halfW - Math.abs(coordRight);
      const overlapUp = halfH - Math.abs(coordUp);
      if (overlapRight <= 0 && overlapUp <= 0) continue;

      const dz = ballDepth - depthCenter;
      if (Math.abs(dz) > zSlabHalf) continue;

      const penetrationZ = zSlabHalf - Math.abs(dz);

      const axis = overlapRight < overlapUp ? "right" : "up";
      const axisSign = Math.sign(axis === "right" ? coordRight : coordUp) || 1;
      const axisWorld = axis === "right" ? axisWorldRight : axisWorldUp;
      const halfPx = axis === "right" ? halfWidthPx : halfHeightPx;
      const halfWorld = axis === "right" ? halfWidthWorld : halfHeightWorld;
      const penetration = axis === "right" ? overlapRight : overlapUp;
      if (penetration <= 0) continue;

      normal.copy(axisWorld).multiplyScalar(axisSign);
      const nLen = normal.length();
      if (nLen < 1e-8) continue;
      normal.divideScalar(nLen);

      const screenWorldDisp = halfPx > 1e-6
        ? (penetration + 0.5) * halfWorld / halfPx
        : 0;
      const preferZ =
        penetrationZ > 0 &&
        (zDominant || penetrationZ >= screenWorldDisp * 0.92);

      let nx;
      let ny;
      let nz;
      let disp;
      if (preferZ) {
        nz = Math.sign(dz) || 1;
        nx = 0;
        ny = 0;
        disp = penetrationZ;
      } else {
        nx = normal.x;
        ny = normal.y;
        nz = normal.z;
        disp = screenWorldDisp;
      }

      if (!bestHit || disp > bestScore) {
        bestHit = true;
        bestScore = disp;
        bestNx = nx;
        bestNy = ny;
        bestNz = nz;
        bestDisp = disp;
        bestBone = name;
      }
    }

    if (!bestHit) return null;
    return { bone: bestBone, bestNx, bestNy, bestNz, bestDisp };
  }
  return { findHit };
}
