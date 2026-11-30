/** Standing-foot anchors and root correction; surface/scene policy is injected. */
export function createStandingFootPlant({
  withInstance, getFloorRootY, sampleFeet, allowsStanding, surfaceLift, worldYDelta,
  getMotion, syncHipOrigin, refreshSurface, cacheContact, assistSurface,
  enforceSurface, clearStand, resetHipOrigin, persist, isDragging, standY,
  isCurrent = () => true,
}) {
  function capture(instance) {
    if (!instance?.vrm?.scene || !isCurrent(instance)) return null;
    const pos = instance.vrm.scene.position;
    if (![pos.x, pos.y, pos.z].every(Number.isFinite)) return null;
    const z = Number(pos.z);
    const rootX = Number(pos.x);
    const rootZ = z;
    const floorRootY = getFloorRootY(instance, z);
    let footX = rootX;
    let footZ = rootZ;
    let footY = null;
    withInstance(instance, () => {
      instance.vrm.scene.updateMatrixWorld(true);
      const feet = sampleFeet();
      if (!feet) return;
      // Only trust live soles when they still sit under the body (upright).
      if (Number.isFinite(feet.x) && Number.isFinite(feet.z)) {
        const lateral = Math.hypot(feet.x - rootX, feet.z - rootZ);
        if (lateral <= 0.45) {
          footX = feet.x;
          footZ = feet.z;
          if (Number.isFinite(feet.y)) footY = feet.y;
        }
      }
    });
    const runtime = instance.runtime;
    const rest = runtime?.autonomousRest;
    const surfaceCandidate = rest?.surfaceMatch
      || runtime?.sitSnapMatch
      || (runtime?.isStandingOnSurface ? runtime.standSnapMatch : null)
      || null;
    const standable = Boolean(
      surfaceCandidate?.surface
      && allowsStanding(surfaceCandidate.surface, runtime),
    );
    if (!Number.isFinite(footY)) {
      footY = estimateY(instance, floorRootY, standable ? surfaceCandidate : null);
    }
    return {
      footX,
      footY,
      footZ,
      rootX,
      rootZ,
      floorRootY,
      surfaceMatch: standable ? surfaceCandidate : null,
      finalize: false,
    };
  }

  function estimateY(instance, floorRootY, surfaceMatch) {
    if (!instance || !isCurrent(instance)) return null;
    const runtime = instance?.runtime;
    if (surfaceMatch?.surface && Number.isFinite(surfaceMatch.seatY)) {
      let estimated = null;
      withInstance(instance, () => {
        if (!instance.vrm?.scene) return;
        const liftPx = surfaceLift(surfaceMatch.surface?.type);
        const targetGlobalY = Number(surfaceMatch.seatY) - liftPx;
        instance.vrm.scene.updateMatrixWorld(true);
        const live = sampleFeet();
        if (!live || !Number.isFinite(live.y)) return;
        const delta = worldYDelta(targetGlobalY, runtime);
        if (Number.isFinite(delta)) estimated = live.y + delta;
      });
      if (Number.isFinite(estimated)) return estimated;
    }
    if (Number.isFinite(runtime?.standContactOffsetY) && Number.isFinite(floorRootY)) {
      return floorRootY + runtime.standContactOffsetY;
    }
    return Number.isFinite(floorRootY) ? floorRootY : null;
  }

  function remember(instance) {
    if (!instance?.runtime) return;
    const anchor = capture(instance);
    if (anchor) instance.runtime.standingFootprint = anchor;
  }

  function resolve(instance) {
    if (!instance || !isCurrent(instance)) return null;
    const remembered = instance?.runtime?.standingFootprint;
    const live = capture(instance);
    if (
      remembered
      && Number.isFinite(remembered.footX)
      && Number.isFinite(remembered.footZ)
    ) {
      const floorRootY = live?.floorRootY ?? remembered.floorRootY;
      const surfaceMatch = live?.surfaceMatch ?? remembered.surfaceMatch ?? null;
      const footY = Number.isFinite(remembered.footY)
        ? remembered.footY
        : estimateY(instance, floorRootY, surfaceMatch);
      return {
        footX: remembered.footX,
        footY,
        footZ: remembered.footZ,
        rootX: Number.isFinite(remembered.rootX) ? remembered.rootX : remembered.footX,
        rootZ: Number.isFinite(remembered.rootZ) ? remembered.rootZ : remembered.footZ,
        floorRootY,
        surfaceMatch,
        finalize: false,
      };
    }
    return live;
  }

  function align(instance, anchor = null, { finalize = false } = {}) {
    const plant = anchor || instance?.runtime?.standUpFootAnchor;
    if (!instance?.vrm?.scene || !plant || !isCurrent(instance)) return;
    withInstance(instance, () => {
      if (!instance.vrm?.scene) return;

      const motion = getMotion();
      // Zero walk/jump offsets so they cannot fight the root plant.
      motion.y.offset = 0;
      motion.y.appliedOffset = 0;
      motion.y.from = 0;
      motion.y.target = 0;
      motion.y.elapsed = 0;
      motion.y.duration = 0;
      motion.x.appliedOffset = motion.x.offset;
      motion.z.appliedOffset = motion.z.offset;

      const targetY = Number.isFinite(plant.footY)
        ? plant.footY
        : estimateY(instance, plant.floorRootY, plant.surfaceMatch);

      // Iterate: changing root Y changes sole XZ (and vice versa) as legs unfold.
      for (let i = 0; i < 5; i += 1) {
        instance.vrm.scene.updateMatrixWorld(true);
        const feet = sampleFeet();
        if (!feet) {
          if (Number.isFinite(plant.rootX)) instance.vrm.scene.position.x = plant.rootX;
          if (Number.isFinite(plant.rootZ)) instance.vrm.scene.position.z = plant.rootZ;
          if (Number.isFinite(plant.floorRootY)) instance.vrm.scene.position.y = plant.floorRootY;
          break;
        }
        let dx = 0;
        let dy = 0;
        let dz = 0;
        if (Number.isFinite(plant.footX) && Number.isFinite(feet.x)) dx = plant.footX - feet.x;
        if (Number.isFinite(targetY) && Number.isFinite(feet.y)) dy = targetY - feet.y;
        if (Number.isFinite(plant.footZ) && Number.isFinite(feet.z)) dz = plant.footZ - feet.z;
        if (Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5 && Math.abs(dz) < 1e-5) break;
        instance.vrm.scene.position.x += dx;
        instance.vrm.scene.position.y += dy;
        instance.vrm.scene.position.z += dz;
      }

      syncHipOrigin(instance.vrm.scene.position);
      instance.offsetX = instance.vrm.scene.position.x;
      instance.offsetY = instance.vrm.scene.position.y - standY;
      instance.offsetZ = instance.vrm.scene.position.z;

      if (finalize) {
        const runtime = instance.runtime;
        if (plant.surfaceMatch?.surface && runtime) {
          const live = refreshSurface(plant.surfaceMatch) || plant.surfaceMatch;
          runtime.isStandingOnSurface = true;
          runtime.standSnapMatch = live;
          runtime.standSnapLockedZ = Number.isFinite(plant.rootZ) ? plant.rootZ : instance.vrm.scene.position.z;
          runtime.locomotionLockedZ = runtime.standSnapLockedZ;
          runtime.standConstraintSuspended = false;
          runtime.standFromFall = false;
          cacheContact(runtime);
          assistSurface(live);
          enforceSurface();
          // Re-stick after surface assist (it may nudge Y).
          instance.vrm.scene.updateMatrixWorld(true);
          const planted = sampleFeet();
          if (planted) {
            if (Number.isFinite(plant.footX) && Number.isFinite(planted.x)) {
              instance.vrm.scene.position.x += plant.footX - planted.x;
            }
            if (Number.isFinite(targetY) && Number.isFinite(planted.y)) {
              instance.vrm.scene.position.y += targetY - planted.y;
            }
            if (Number.isFinite(plant.footZ) && Number.isFinite(planted.z)) {
              instance.vrm.scene.position.z += plant.footZ - planted.z;
            }
            cacheContact(runtime);
          }
        } else if (runtime) {
          if (runtime.isStandingOnSurface) clearStand();
          runtime.standConstraintSuspended = false;
        }
        resetHipOrigin(instance.vrm);
        persist(instance);
        if (runtime) runtime.standingFootprint = null;
      }
    });
  }

  function tick(instance = null) {
    if (!instance || !isCurrent(instance)) return;
    if (instance && isDragging(instance)) return;
    const anchor = instance?.runtime?.standUpFootAnchor;
    if (!anchor) return;
    align(instance, anchor, { finalize: Boolean(anchor.finalize) });
    if (anchor.finalize) instance.runtime.standUpFootAnchor = null;
  }

  function finish(instance) {
    const runtime = instance?.runtime;
    if (!runtime || !isCurrent(instance)) return;
    if (instance && isDragging(instance)) {
      if (runtime) runtime.standUpFootAnchor = null;
      return;
    }
    if (!runtime?.standUpFootAnchor) {
      const fallback = resolve(instance) || capture(instance);
      if (!fallback) return;
      runtime.standUpFootAnchor = fallback;
    }
    runtime.standUpFootAnchor.finalize = true;
    align(instance, runtime.standUpFootAnchor, { finalize: true });
    runtime.standUpFootAnchor = null;
  }

  return { capture, estimateY, remember, resolve, align, tick, finish };
}
