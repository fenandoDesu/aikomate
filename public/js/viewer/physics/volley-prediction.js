import * as THREE from 'three';

/** Max steps for volley trajectory prediction (slow throws need more). */
const VOLLEY_PREDICT_MAX_STEPS = 960;
/** Subsamples each integrated step so we do not tunnel through the rig between frames. */
const VOLLEY_PREDICT_SEGMENT_SUBSTEPS = 7;
/**
 * World-space catch volume (prediction): AABB around VRM root — single hit test for the whole throw.
 * (Runtime collision still uses bone OBBs in handleAvatarCollision.)
 */
export const VOLLEY_CATCH_AABB_Y_CENTER_OFF = 1.18;
const VOLLEY_CATCH_AABB_HALF_X = 0.88;
const VOLLEY_CATCH_AABB_HALF_Y = 0.2;
const VOLLEY_CATCH_AABB_HALF_Z = 0.65;
/** Extra clearance beyond ball radius for AABB hit test (m). */
const VOLLEY_CATCH_AABB_SURFACE_PAD = 0.07;
/** Reject catches when ball Y is this far below head bone (ground / short roll). */
const VOLLEY_CATCH_MAX_DROP_BELOW_HEAD = 0.82;
/** Style 2 (jump) if ball meets the catch volume at least this far above the head bone (m). */
const VOLLEY_JUMP_CONTACT_ABOVE_HEAD = 0.12;
/**
 * Style 2 when the throw is a real lob: path rises this much after release (m) and apex clears head.
 * Ignores “hands already above head” at release so dumps do not always count as jump.
 */
const VOLLEY_JUMP_MIN_LOFT_FROM_RELEASE = 0.82;
/** Used with loft rule: max Y along path must be this far above head (m). */
const VOLLEY_JUMP_APEX_CLEAR_HEAD = 0.86;

/**
 * Catch queries never move the ball or mutate avatar animation state.
 * getBall returns the current ball, its depth plane, world radius and fallback avatar.
 * advanceFrame uses the same free-flight integration as the viewer projection model.
 */
export function createVolleyPrediction({ getBall, advanceFrame }) {
  const catchCenter = new THREE.Vector3();
  const headWorld = new THREE.Vector3();
  const ballWorld = new THREE.Vector3();
  function distanceToCatch(px, py, pz, targetVrm = getBall().avatar) {
    if (!targetVrm?.scene) return Infinity;
    targetVrm.scene.updateWorldMatrix(true, false);
    targetVrm.scene.getWorldPosition(catchCenter);
    const cx = catchCenter.x;
    const cy = catchCenter.y + VOLLEY_CATCH_AABB_Y_CENTER_OFF;
    const cz = catchCenter.z;
    const ox = Math.max(Math.abs(px - cx) - VOLLEY_CATCH_AABB_HALF_X, 0);
    const oy = Math.max(Math.abs(py - cy) - VOLLEY_CATCH_AABB_HALF_Y, 0);
    const oz = Math.max(Math.abs(pz - cz) - VOLLEY_CATCH_AABB_HALF_Z, 0);
    return Math.hypot(ox, oy, oz);
  }

  function predictInstance(instance, vx, vy, vz0, inFlight) {
    const { ball: beachBall, planeZ: ballPlaneZ, radius: ballRadiusWorld } = getBall();
    const miss = () => ({ hitsAvatar: false, style: 1, instance: null });
    if (!beachBall || !instance?.vrm) return miss();
    const head = instance.runtime?.body?.head;
    if (!head) return miss();
    head.getWorldPosition(headWorld);
    const headY0 = headWorld.y;

    beachBall.updateWorldMatrix(true, false);
    beachBall.getWorldPosition(ballWorld);

    const state = {
      px: ballWorld.x,
      py: ballWorld.y,
      pz: ballWorld.z,
      vx,
      vy,
      vz: vz0,
      ballInFlight: inFlight,
      ballPlaneZ: ballPlaneZ,
    };

    const hitMax = (ballRadiusWorld || 0.2) * 1.02 + VOLLEY_CATCH_AABB_SURFACE_PAD;
    const minBallY = headY0 - VOLLEY_CATCH_MAX_DROP_BELOW_HEAD;
    const releasePy = state.py;
    let maxPyAlongPath = releasePy;

    const tryContact = (px, py, pz, contactFrame) => {
      maxPyAlongPath = Math.max(maxPyAlongPath, py);
      if (py < minBallY) return null;
      if (distanceToCatch(px, py, pz, instance.vrm) > hitMax) return null;
      const contactDistanceSq =
        (px - catchCenter.x) ** 2
        + (py - (catchCenter.y + VOLLEY_CATCH_AABB_Y_CENTER_OFF)) ** 2
        + (pz - catchCenter.z) ** 2;
      const riseFromRelease = maxPyAlongPath - releasePy;
      const jumpByContact = py > headY0 + VOLLEY_JUMP_CONTACT_ABOVE_HEAD;
      const jumpByLob =
        riseFromRelease >= VOLLEY_JUMP_MIN_LOFT_FROM_RELEASE &&
        maxPyAlongPath > headY0 + VOLLEY_JUMP_APEX_CLEAR_HEAD;
      const style = jumpByContact || jumpByLob ? 2 : 1;
      return { hitsAvatar: true, style, instance, contactDistanceSq, contactFrame };
    };

    for (let s = 0; s < VOLLEY_PREDICT_MAX_STEPS; s++) {
      let hit = tryContact(state.px, state.py, state.pz, s);
      if (hit) return hit;

      const p0x = state.px;
      const p0y = state.py;
      const p0z = state.pz;
      advanceFrame(state);
      const p1x = state.px;
      const p1y = state.py;
      const p1z = state.pz;

      for (let k = 1; k <= VOLLEY_PREDICT_SEGMENT_SUBSTEPS; k++) {
        const t = k / (VOLLEY_PREDICT_SEGMENT_SUBSTEPS + 1);
        const qx = p0x + (p1x - p0x) * t;
        const qy = p0y + (p1y - p0y) * t;
        const qz = p0z + (p1z - p0z) * t;
        hit = tryContact(qx, qy, qz, s + t);
        if (hit) return hit;
      }

      if (state.py < -4 || state.py > 10) break;
    }

    return miss();
  }
  return { distanceToCatch, predictInstance };
}
