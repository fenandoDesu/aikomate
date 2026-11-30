import * as THREE from 'three';

// Null/blank means no lock. Numeric zero is a valid user-selected depth.
function readDepth(value) {
  return value == null || value === '' ? NaN : Number(value);
}

export function getIdleWalkLockedZ(runtime, pos) {
  if (runtime?.standVolleyZFree) return null;
  const locked = readDepth(runtime?.locomotionLockedZ);
  if (Number.isFinite(locked)) return locked;
  const standZ = readDepth(runtime?.standSnapLockedZ);
  if (runtime?.isStandingOnSurface && Number.isFinite(standZ)) return standZ;
  const z = readDepth(pos?.z);
  return Number.isFinite(z) ? z : null;
}

export function constrainWalkTarget(tx, tz, { runtime, walking: walkingState, position, surfaceBounds }) {
  const keepUserZ = walkingState.keepUserZ !== false
    && !runtime?.standVolleyZFree
    && !runtime?.standConstraintSuspended;
  const lockedZ = readDepth(runtime?.locomotionLockedZ);
  const standZ = readDepth(runtime?.standSnapLockedZ);
  let z = tz;
  if (keepUserZ) {
    if (Number.isFinite(lockedZ)) z = lockedZ;
    else if (runtime?.isStandingOnSurface && Number.isFinite(standZ)) z = standZ;
    else if (Number.isFinite(readDepth(position?.z))) z = position.z;
  }
  let x = tx;
  if (runtime?.isStandingOnSurface && !runtime.standConstraintSuspended) {
    const bounds = surfaceBounds(runtime, z);
    if (bounds) {
      x = THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX);
    }
  }
  return { x, z };
}

/** Own bounded target sampling; callers decide when to roam and publish the chosen target. */
export function createRoamTargets({ getContext, getBounds, getSurfaceBounds, constrainTarget, isAllowed,
  config, random = () => Math.random(), now = () => performance.now() }) {
  const between = (min, max) => min + (max - min) * random();
  const EMOTION_ROAM_MIN_PLANAR_DIST = 0.22;
  const EMOTION_ROAM_TARGET_ATTEMPTS = 14;
  function pickIdle() {
    const { model: vrm, runtime: standRt, avoid = {} } = getContext();
    if (!vrm) return null;
    const pos = vrm.scene.position;
    const b = getBounds();
    const minDist = config.minPlanarDist ?? 0.28;
    const lockedZ = getIdleWalkLockedZ(standRt, pos);
    const zLocked = Number.isFinite(lockedZ);
    const standXBounds = standRt?.isStandingOnSurface
      ? getSurfaceBounds(standRt, zLocked ? lockedZ : pos.z)
      : null;

    for (let i = 0; i < 18; i++) {
      const tz = zLocked
        ? lockedZ
        : THREE.MathUtils.clamp(
          pos.z + between(-config.zRadius, config.zRadius),
          b.minZ,
          b.maxZ,
        );
      const targetBounds = getBounds(null, tz);
      let minX = targetBounds.minX;
      let maxX = targetBounds.maxX;
      if (standXBounds) {
        minX = Math.max(minX, standXBounds.minX);
        maxX = Math.min(maxX, standXBounds.maxX);
        if (!(maxX > minX)) continue;
      }
      const tx = THREE.MathUtils.clamp(
        pos.x + between(-config.xRadius, config.xRadius),
        minX,
        maxX,
      );
      if (Math.hypot(tx - pos.x, tz - pos.z) < minDist) continue;
      if (!isAllowed(tx, tz)) continue;
      const constrained = constrainTarget(tx, tz);
      return { x: constrained.x, y: pos.y, z: constrained.z };
    }

    const spanX = b.maxX - b.minX;
    const spanZ = b.maxZ - b.minZ;
    const stepX = Math.min(0.45, Math.max(minDist, spanX * 0.12));
    const stepZ = zLocked ? 0 : Math.min(0.55, Math.max(minDist, spanZ * 0.12));
    // Prefer a step away from the danger edge when avoid is active.
    let sx = random() < 0.5 ? -stepX : stepX;
    let sz = random() < 0.5 ? -stepZ : stepZ;
    if (
      now() < avoid.until
      && (Math.abs(avoid.dx) > 1e-5 || Math.abs(avoid.dz) > 1e-5)
    ) {
      // Step opposite the danger direction (same side as the recovery walk).
      sx = -avoid.dx * stepX;
      sz = zLocked ? 0 : -avoid.dz * stepZ;
    }
    let minX = b.minX;
    let maxX = b.maxX;
    if (standXBounds) {
      minX = Math.max(minX, standXBounds.minX);
      maxX = Math.min(maxX, standXBounds.maxX);
    }
    if (maxX < minX) return null;
    const tx = THREE.MathUtils.clamp(pos.x + sx, minX, maxX);
    const tz = zLocked
      ? lockedZ
      : THREE.MathUtils.clamp(pos.z + sz, b.minZ, b.maxZ);
    if (
      Math.hypot(tx - pos.x, tz - pos.z) >= minDist * 0.5
      && isAllowed(tx, tz)
    ) {
      const constrained = constrainTarget(tx, tz);
      return { x: constrained.x, y: pos.y, z: constrained.z };
    }
    return null;
  }

  function pickEmotion() {
    const { model: vrm, runtime: standRt } = getContext();
    if (!vrm) return null;
    const pos = vrm.scene.position;
    const b = getBounds();
    const lockedZ = getIdleWalkLockedZ(standRt, pos);
    const zLocked = Number.isFinite(lockedZ);
    const standXBounds = standRt?.isStandingOnSurface
      ? getSurfaceBounds(standRt, zLocked ? lockedZ : pos.z)
      : null;

    for (let i = 0; i < EMOTION_ROAM_TARGET_ATTEMPTS; i++) {
      const tz = zLocked
        ? lockedZ
        : THREE.MathUtils.clamp(
          pos.z + between(-config.zRadius, config.zRadius),
          b.minZ,
          b.maxZ
        );
      const targetBounds = getBounds(null, tz);
      let minX = targetBounds.minX;
      let maxX = targetBounds.maxX;
      if (standXBounds) {
        minX = Math.max(minX, standXBounds.minX);
        maxX = Math.min(maxX, standXBounds.maxX);
        if (!(maxX > minX)) continue;
      }
      const tx = THREE.MathUtils.clamp(
        pos.x + between(-config.xRadius, config.xRadius),
        minX,
        maxX
      );
      if (Math.hypot(tx - pos.x, tz - pos.z) >= EMOTION_ROAM_MIN_PLANAR_DIST) {
        const constrained = constrainTarget(tx, tz);
        return { x: constrained.x, y: pos.y, z: constrained.z };
      }
    }
    const spanX = b.maxX - b.minX;
    const spanZ = b.maxZ - b.minZ;
    const stepX = Math.min(0.45, Math.max(0.2, spanX * 0.12));
    const stepZ = zLocked ? 0 : Math.min(0.55, Math.max(0.22, spanZ * 0.12));
    let minX = b.minX;
    let maxX = b.maxX;
    if (standXBounds) {
      minX = Math.max(minX, standXBounds.minX);
      maxX = Math.min(maxX, standXBounds.maxX);
    }
    if (maxX < minX) return null;
    const rawX = THREE.MathUtils.clamp(
      pos.x + (random() < 0.5 ? -stepX : stepX),
      minX,
      maxX
    );
    const rawZ = zLocked
      ? lockedZ
      : THREE.MathUtils.clamp(
        pos.z + (random() < 0.5 ? -stepZ : stepZ),
        b.minZ,
        b.maxZ
      );
    const constrained = constrainTarget(rawX, rawZ);
    return { x: constrained.x, y: pos.y, z: constrained.z };
  }
  return { pickIdle, pickEmotion };
}
