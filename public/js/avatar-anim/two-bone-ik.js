const EPS = 1e-8;

function setVec(out, x, y, z) {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}

function copyVec(out, src) {
  out.x = src.x;
  out.y = src.y;
  out.z = src.z;
  return out;
}

function subVec(out, a, b) {
  out.x = a.x - b.x;
  out.y = a.y - b.y;
  out.z = a.z - b.z;
  return out;
}

function addScaled(out, origin, dir, scale) {
  out.x = origin.x + dir.x * scale;
  out.y = origin.y + dir.y * scale;
  out.z = origin.z + dir.z * scale;
  return out;
}

function lengthVec(v) {
  return Math.hypot(v.x, v.y, v.z);
}

function lengthSqVec(v) {
  return v.x * v.x + v.y * v.y + v.z * v.z;
}

function normalizeVec(v) {
  const len = lengthVec(v);
  if (!(len > EPS)) return false;
  v.x /= len;
  v.y /= len;
  v.z /= len;
  return true;
}

function dotVec(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function isFiniteVec(v) {
  return Number.isFinite(v?.x) && Number.isFinite(v?.y) && Number.isFinite(v?.z);
}

export function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function clampReach(distance, length1, length2, epsilon = 0.012) {
  const l1 = Math.max(0, Number(length1) || 0);
  const l2 = Math.max(0, Number(length2) || 0);
  const eps = Math.max(EPS, Number(epsilon) || 0);
  const minReach = Math.abs(l1 - l2) + eps;
  const maxReach = Math.max(minReach, l1 + l2 - eps);
  return clamp(distance, minReach, maxReach);
}

export function lawOfCosinesTheta(length1, distance, length2) {
  const l1 = Math.max(EPS, Number(length1) || 0);
  const d = Math.max(EPS, Number(distance) || 0);
  const l2 = Math.max(EPS, Number(length2) || 0);
  const denom = 2 * l1 * d;
  const cosTheta = clamp((l1 * l1 + d * d - l2 * l2) / denom, -1, 1);
  return Math.acos(cosTheta);
}

export function projectOffAxis(out, vector, axis) {
  const parallel = dotVec(vector, axis);
  out.x = vector.x - axis.x * parallel;
  out.y = vector.y - axis.y * parallel;
  out.z = vector.z - axis.z * parallel;
  return out;
}

function pickBendDirection(
  out,
  axis,
  animatedElbowDir,
  previousBendDir,
  fallbackBendDir,
  degenerateLength,
) {
  projectOffAxis(out, animatedElbowDir, axis);
  if (lengthSqVec(out) >= degenerateLength * degenerateLength && normalizeVec(out)) {
    return { bend: out, degenerate: false };
  }
  if (previousBendDir && isFiniteVec(previousBendDir) && lengthSqVec(previousBendDir) > EPS) {
    projectOffAxis(out, previousBendDir, axis);
    if (lengthSqVec(out) >= degenerateLength * degenerateLength && normalizeVec(out)) {
      return { bend: out, degenerate: true };
    }
  }
  if (fallbackBendDir && isFiniteVec(fallbackBendDir)) {
    copyVec(out, fallbackBendDir);
    projectOffAxis(out, out, axis);
    if (normalizeVec(out)) return { bend: out, degenerate: true };
  }
  setVec(out, 0, -1, 0);
  projectOffAxis(out, out, axis);
  if (!normalizeVec(out)) setVec(out, 0, -1, 0);
  return { bend: out, degenerate: true };
}

/**
 * Analytical 2-bone IK. Mutates outElbow / outUpperDir / outLowerDir / outBendDir.
 * All vectors are { x, y, z }.
 */
export function solveTwoBoneIk({
  shoulder,
  target,
  animatedElbow,
  length1,
  length2,
  previousBendDir = null,
  fallbackBendDir = null,
  epsilon = 0.012,
  degenerateLength = 1e-4,
  outElbow,
  outUpperDir,
  outLowerDir,
  outBendDir,
} = {}) {
  const result = {
    ok: false,
    clamped: false,
    degenerate: false,
    distance: 0,
    theta: 0,
  };
  if (!isFiniteVec(shoulder) || !isFiniteVec(target) || !outElbow || !outUpperDir || !outLowerDir || !outBendDir) {
    return result;
  }

  const l1 = Math.max(EPS, Number(length1) || 0);
  const l2 = Math.max(EPS, Number(length2) || 0);
  const toTarget = { x: 0, y: 0, z: 0 };
  subVec(toTarget, target, shoulder);
  const rawDistance = lengthVec(toTarget);
  if (!(rawDistance > EPS) || !normalizeVec(toTarget)) {
    return result;
  }

  const distance = clampReach(rawDistance, l1, l2, epsilon);
  result.distance = distance;
  result.clamped = Math.abs(distance - rawDistance) > 1e-8;

  const theta = lawOfCosinesTheta(l1, distance, l2);
  result.theta = theta;
  if (!Number.isFinite(theta)) return result;

  const along = Math.cos(theta) * l1;
  const height = Math.sin(theta) * l1;
  const elbowDir = { x: 0, y: 0, z: 0 };
  if (isFiniteVec(animatedElbow)) subVec(elbowDir, animatedElbow, shoulder);
  else copyVec(elbowDir, fallbackBendDir || { x: 0, y: -1, z: 0 });

  const bend = pickBendDirection(
    outBendDir,
    toTarget,
    elbowDir,
    previousBendDir,
    fallbackBendDir,
    Math.max(EPS, Number(degenerateLength) || 0),
  );
  result.degenerate = bend.degenerate;

  addScaled(outElbow, shoulder, toTarget, along);
  outElbow.x += outBendDir.x * height;
  outElbow.y += outBendDir.y * height;
  outElbow.z += outBendDir.z * height;

  const clampedTarget = { x: 0, y: 0, z: 0 };
  addScaled(clampedTarget, shoulder, toTarget, distance);

  subVec(outUpperDir, outElbow, shoulder);
  subVec(outLowerDir, clampedTarget, outElbow);
  if (!normalizeVec(outUpperDir) || !normalizeVec(outLowerDir)) return result;
  if (!isFiniteVec(outElbow) || !isFiniteVec(outUpperDir) || !isFiniteVec(outLowerDir)) return result;

  result.ok = true;
  return result;
}

export class TwoBoneIKSolver {
  constructor() {
    this._elbow = { x: 0, y: 0, z: 0 };
    this._upper = { x: 0, y: 1, z: 0 };
    this._lower = { x: 0, y: 1, z: 0 };
    this._bend = { x: 0, y: -1, z: 0 };
  }

  solve(args) {
    return solveTwoBoneIk({
      ...args,
      outElbow: args.outElbow || this._elbow,
      outUpperDir: args.outUpperDir || this._upper,
      outLowerDir: args.outLowerDir || this._lower,
      outBendDir: args.outBendDir || this._bend,
    });
  }
}
