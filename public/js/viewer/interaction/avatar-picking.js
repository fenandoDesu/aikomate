import { Vector3 } from 'three';

export function isPointInViewportRect(point, rect) {
  return Boolean(point && rect
    && [point.x, point.y, rect.left, rect.right, rect.top, rect.bottom].every(Number.isFinite)
    && point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom);
}

/**
 * Selects an avatar from a window-space query without changing permanent focus.
 * Direct interaction requires animated bone hits. Consumable drags may use the
 * coarse body rectangle, preferring bone hits and then horizontal proximity.
 */
export function createAvatarPicking({ instances, getContext, toWindowPoint, boneHit, screenRect, petting }) {
  const projected = new Vector3();
  const usable = instance => instance?.vrm?.scene && instance.vrm.scene.visible !== false;

  function query(suppress, run) {
    const previous = petting.getSuppressed();
    if (suppress) petting.setSuppressed(true);
    try { return run(); }
    finally { petting.setSuppressed(previous); }
  }

  function distance(instance, point) {
    const { camera, canvas } = getContext();
    if (!usable(instance) || !camera || !canvas || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return Infinity;
    const rect = canvas.getBoundingClientRect();
    const width = canvas.clientWidth || rect?.width || 1;
    const height = canvas.clientHeight || rect?.height || 1;
    if (![rect?.left, rect?.top, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return Infinity;
    projected.copy(instance.vrm.scene.position);
    projected.y += 0.9; // Stable mid-torso reference for overlapping animated bone hits.
    projected.project(camera);
    if (![projected.x, projected.y, projected.z].every(Number.isFinite) || projected.z < -1 || projected.z > 1) return Infinity;
    const x = rect.left + (projected.x * .5 + .5) * width;
    const y = rect.top + (-projected.y * .5 + .5) * height;
    return Math.hypot(point.x - x, point.y - y);
  }

  return {
    distance,
    pick(mouse, bounds, { forPetting = false, windowPoint = null } = {}) {
      const point = windowPoint || toWindowPoint(mouse, bounds);
      if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
      return query(!forPetting, () => {
        let best = null, bestScore = Infinity;
        for (const instance of instances.values()) {
          if (!usable(instance) || !instance.runtime?.body || !boneHit(instance, mouse, bounds, point)) continue;
          const score = distance(instance, point);
          if (score < bestScore) { best = instance; bestScore = score; }
        }
        // Never substitute a standing rectangle for a sleeping/transitioning pose.
        return best;
      });
    },
    pickConsumable(mouse, bounds) {
      const point = toWindowPoint(mouse, bounds);
      if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
      return query(true, () => {
        let bestBone = null, bestRect = null, boneDistance = Infinity, rectDistance = Infinity;
        for (const instance of instances.values()) {
          if (!usable(instance)) continue;
          const rect = screenRect(instance);
          if (!isPointInViewportRect(point, rect)) continue;
          const distance = Math.abs(point.x - (rect.left + rect.right) * .5);
          if (distance < rectDistance) { bestRect = instance; rectDistance = distance; }
          if (instance.runtime?.body && distance < boneDistance && boneHit(instance, mouse, bounds, point)) {
            bestBone = instance;
            boneDistance = distance;
          }
        }
        return bestBone || bestRect;
      });
    },
  };
}
