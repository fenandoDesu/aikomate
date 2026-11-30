import { BALL_FRAME_GRAVITY } from './constants.js';
import * as THREE from 'three';

export const RELEASE_SCALE = 0.02;
export const BALL_THROW_VELOCITY_SCALE = 0.7;
const VOLLEY_USER_THROW_GAIN = 4;
const VOLLEY_USER_DEPTH_GAIN = 2;
const VOLLEY_USER_LIFT_BASE = 0.04;
const VOLLEY_USER_LIFT_PER_DEPTH_SPEED = 0.1;
const VOLLEY_USER_LIFT_MAX = 0.095;
const VOLLEY_USER_MAX_DEPTH_SPEED = 0.6;
const BALL_SCREEN_HIT_RADIUS = 5;
const BOUNDARY_BOUNCE = 0.7;

/** Convert pointer/depth intent into one shared launch used by playback and prediction. */
export function deriveVolleyThrowKinematics(releaseVelocity, zVelocity) {
  const vz = THREE.MathUtils.clamp(
    (Number(zVelocity) || 0) * BALL_THROW_VELOCITY_SCALE * VOLLEY_USER_DEPTH_GAIN,
    -VOLLEY_USER_MAX_DEPTH_SPEED,
    VOLLEY_USER_MAX_DEPTH_SPEED
  );
  const depthThrow = Math.abs(vz) > 0.0001;
  // Ordinary mouse drops retain a gentle planar impulse with no added loft.
  const vScale = RELEASE_SCALE * BALL_THROW_VELOCITY_SCALE * (depthThrow ? VOLLEY_USER_THROW_GAIN : 1);
  const vx = releaseVelocity.x * vScale;
  const launchSpeed = Math.hypot(vx, vz);
  const lift = depthThrow && launchSpeed > 0.0001
    ? Math.min(VOLLEY_USER_LIFT_MAX, VOLLEY_USER_LIFT_BASE + launchSpeed * VOLLEY_USER_LIFT_PER_DEPTH_SPEED)
    : 0;
  const vy = -releaseVelocity.y * vScale + lift;
  return { vx, vy, vz, inFlight: Math.abs(vz) > 0.0001 };
}

/**
 * Owns projection-aware free flight. Each operation mutates only its supplied state.
 * Geometry is read live so room/camera changes also reach ongoing predictions.
 * Velocities and gravity use the viewer fixed simulation step, not seconds.
 * getGeometry returns ready, canvasRect, roomRect, radius and { minZ, maxZ } depthLimits.
 * projectPoint uses canvas-local pixels; unprojectPoint accepts viewport pixels.
 */
export function createBallFlight({ getGeometry, projectPoint, unprojectPoint }) {
  function resolveScreenBoundary(state, restitution, geometry = getGeometry()) {
    const { canvasRect, roomRect: rect, radius: ballRadiusWorld } = geometry;
    if (!rect?.width || !rect?.height || !canvasRect?.width || !canvasRect?.height) return;

    const point = { x: state.px, y: state.py, z: state.pz };
    const screen = projectPoint(point);
    const x = canvasRect.left + screen.x;
    const y = canvasRect.top + screen.y;
    const radiusX = Math.max(BALL_SCREEN_HIT_RADIUS,
      Math.abs(projectPoint({ x: state.px + ballRadiusWorld, y: state.py, z: state.pz }).x - screen.x));
    const radiusY = Math.max(BALL_SCREEN_HIT_RADIUS,
      Math.abs(projectPoint({ x: state.px, y: state.py + ballRadiusWorld, z: state.pz }).y - screen.y));
    const minX = rect.left + radiusX;
    const maxX = (rect.right ?? rect.left + rect.width) - radiusX;
    const minY = rect.top + radiusY;
    const maxY = (rect.bottom ?? rect.top + rect.height) - radiusY;
    const boundedX = THREE.MathUtils.clamp(x, Math.min(minX, maxX), Math.max(minX, maxX));
    const boundedY = THREE.MathUtils.clamp(y, Math.min(minY, maxY), Math.max(minY, maxY));
    if (boundedX === x && boundedY === y) return;

    const projectedNext = projectPoint({
      x: state.px + state.vx, y: state.py + state.vy, z: state.pz,
    });
    let dx = projectedNext.x - screen.x;
    let dy = projectedNext.y - screen.y;
    const hitX = boundedX !== x && ((x < minX && dx < 0) || (x > maxX && dx > 0));
    const hitY = boundedY !== y && ((y < minY && dy < 0) || (y > maxY && dy > 0));
    if (hitX) dx *= -restitution;
    if (hitY) dy *= -restitution;

    const corrected = unprojectPoint(boundedX, boundedY, state.pz);
    if (!corrected) return;
    state.px = corrected.x;
    state.py = corrected.y;
    if (!hitX && !hitY) return;
    const next = unprojectPoint(boundedX + dx, boundedY + dy, state.pz);
    if (!next) return;
    const oldSpeed = Math.hypot(state.vx, state.vy);
    state.vx = next.x - corrected.x;
    state.vy = next.y - corrected.y;
    const newSpeed = Math.hypot(state.vx, state.vy);
    if (newSpeed > oldSpeed && newSpeed > 0) {
      state.vx *= oldSpeed / newSpeed;
      state.vy *= oldSpeed / newSpeed;
    }
  }

  function resolveBoundary(state, geometry = getGeometry()) {
    if (!geometry.ready) return;
    resolveScreenBoundary(state, BOUNDARY_BOUNCE, geometry);

    const { minZ, maxZ } = geometry.depthLimits;

    if (state.ballInFlight) {
      if (state.pz < minZ) {
        state.pz = minZ;
        if (state.vz < 0) state.vz *= -BOUNDARY_BOUNCE;
      } else if (state.pz > maxZ) {
        state.pz = maxZ;
        if (state.vz > 0) state.vz *= -BOUNDARY_BOUNCE;
      }
    }

    if (!state.ballInFlight) {
      const clampedPlaneZ = THREE.MathUtils.clamp(state.ballPlaneZ, minZ, maxZ);
      state.pz = clampedPlaneZ;
      if (clampedPlaneZ !== state.ballPlaneZ) {
        state.ballPlaneZ = clampedPlaneZ;
      }
    }
  }

  function positionAtDepth(x, y, z, nextZ, geometry = getGeometry()) {
    if (nextZ === z || !geometry.ready) return { x, y };
    const rect = geometry.canvasRect;
    if (!rect?.width || !rect?.height) return { x, y };
    const screen = projectPoint({ x, y, z });
    const world = unprojectPoint(rect.left + screen.x, rect.top + screen.y, nextZ);
    return world ? { x: world.x, y: world.y } : { x, y };
  }

  /** One shared motion step; consumable throws can opt out of depth projection/retirement. */
  function integrate(state, { gravity = BALL_FRAME_GRAVITY, preserveScreenDepth = true, retireDepth = true, depthLimits } = {}, geometry = getGeometry()) {
    state.vy -= gravity;

    state.px += state.vx;
    state.py += state.vy;
    if (state.ballInFlight) {
      const nextZ = state.pz + state.vz;
      if (preserveScreenDepth) {
        const planar = positionAtDepth(state.px, state.py, state.pz, nextZ, geometry);
        state.px = planar.x;
        state.py = planar.y;
      }
      state.pz = nextZ;
      state.vz *= 0.997;
      if (Math.abs(state.vz) < 0.0005 && retireDepth) {
        state.vz = 0;
        state.ballInFlight = false;
        const { minZ, maxZ } = depthLimits || geometry.depthLimits;
        state.ballPlaneZ = THREE.MathUtils.clamp(
          state.pz,
          minZ,
          maxZ
        );
        state.pz = state.ballPlaneZ;
      }
    }

  }

  function advanceFrame(state) {
    // Prediction owns its boundary passes; live playback interleaves avatar response.
    const geometry = getGeometry();
    integrate(state, {}, geometry);

    for (let pass = 0; pass < 2; pass++) {
      resolveBoundary(state, geometry);
    }
  }
  return { resolveScreenBoundary, resolveBoundary, positionAtDepth, integrate, advanceFrame };
}
