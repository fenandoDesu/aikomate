import * as THREE from 'three';

const EDGE_TRIGGER_PX = 12;
const MAX_STEP_WORLD = 0.85;
const ROOM_EPSILON = 0.02;
const MIN_SAFE_PAD_PX = 72;
const SAFE_PAD_PER_SIZE = 4;
const MAX_SIDE_GAP_FRACTION = 0.16;

const axis = (bounds, min, max) => Number.isFinite(bounds?.[min]) && Number.isFinite(bounds?.[max])
  && bounds[min] <= bounds[max] ? { min: bounds[min], max: bounds[max] } : null;
const clamp = THREE.MathUtils.clamp;

/** Detached recovery targets and diagnostics; room/root mutation stays in scene adapters. */
export function createBoundaryRecovery({ getContext, getBounds, lockRoom, unproject,
  getCameraRight, getHipWorld }) {
  const projected = new THREE.Vector3();

  function safePad(rect, size) {
    const raw = MIN_SAFE_PAD_PX + Math.max(0, Number.isFinite(size) ? size : 5) * SAFE_PAD_PER_SIZE;
    const span = Math.min(rect.width, rect.height);
    return Math.max(EDGE_TRIGGER_PX + 24, Math.min(raw,
      Math.max(EDGE_TRIGGER_PX + 24, span > 0 ? span * MAX_SIDE_GAP_FRACTION : raw)));
  }
  function sides(position, x, z) {
    const result = [];
    if (position.x < x.min - ROOM_EPSILON) result.push('left');
    if (position.x > x.max + ROOM_EPSILON) result.push('right');
    if (z && (position.z < z.min - ROOM_EPSILON || position.z > z.max + ROOM_EPSILON)) result.push('depth');
    return result;
  }
  function limitStep(position, target, x, z) {
    const dx = target.x - position.x, dz = target.z - position.z;
    const length = Math.hypot(dx, dz);
    if (length > MAX_STEP_WORLD) {
      const scale = MAX_STEP_WORLD / length;
      target.x = position.x + dx * scale;
      target.z = position.z + dz * scale;
    }
    // An authoritative wall/depth lock wins even when a root starts farther out.
    if (x) target.x = clamp(target.x, x.min, x.max);
    if (z) target.z = clamp(target.z, z.min, z.max);
    return Number.isFinite(target.x) && Number.isFinite(target.z) ? target : null;
  }
  function usable(context) {
    const rect = context.rect;
    return context.ready && context.camera && rect && Number.isFinite(rect.width)
      && Number.isFinite(rect.height) && rect.width > 0 && rect.height > 0;
  }

  function resolve(position, hipWorld, instance = null) {
    const context = getContext();
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z) || !usable(context)) return null;
    const avatar = instance || context.instance;
    if (context.multiMonitor && avatar) lockRoom(avatar);
    const bounds = getBounds(avatar), x = axis(bounds, 'minX', 'maxX'), z = axis(bounds, 'minZ', 'maxZ');
    if (x) {
      const outside = sides(position, x, z);
      if (!outside.length) return null;
      const inset = Math.min(Math.max(0.01, x.max - x.min) * 0.22, 0.55);
      const target = { x: clamp(position.x, x.min, x.max), z: z ? clamp(position.z, z.min, z.max) : position.z,
        side: outside.includes('left') ? 'left' : outside.includes('right') ? 'right' : 'depth' };
      if (target.side === 'left') target.x = Math.min(x.min + inset, (x.min + x.max) * 0.5);
      if (target.side === 'right') target.x = Math.max(x.max - inset, (x.min + x.max) * 0.5);
      return limitStep(position, target, x, z);
    }
    if (!hipWorld) return null;
    const { camera, rect } = context;
    projected.copy(hipWorld).project(camera);
    if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y)) return null;
    const left = rect.left, right = rect.right ?? left + rect.width;
    const top = rect.top, bottom = rect.bottom ?? top + rect.height;
    const clientX = left + (projected.x * 0.5 + 0.5) * rect.width;
    const clientY = top + (-projected.y * 0.5 + 0.5) * rect.height;
    const overflowLeft = left + EDGE_TRIGGER_PX - clientX;
    const overflowRight = clientX - (right - EDGE_TRIGGER_PX);
    const outsideFrustum = Math.abs(projected.x) > 1;
    if (!outsideFrustum && Math.max(overflowLeft, overflowRight) < 0.5) return null;
    let side;
    if (overflowLeft >= overflowRight && overflowLeft > 0) side = 'left';
    else if (overflowRight > 0) side = 'right';
    else if (outsideFrustum) side = projected.x < 0 ? 'left' : 'right';
    else return null;
    const gap = safePad(rect, context.size);
    const targetX = side === 'left' ? left + gap : right - gap;
    const targetY = clamp(clientY, top + 1, bottom - 1);
    const planeZ = z ? clamp(position.z, z.min, z.max) : position.z;
    const world = unproject(targetX, targetY, planeZ);
    const target = { x: Number.isFinite(world?.x) ? world.x : position.x, z: planeZ, side };
    if (!Number.isFinite(world?.x)) {
      const inward = side === 'left' ? 1 : -1, cameraRight = getCameraRight();
      target.x = position.x + cameraRight.x * inward * 0.45;
      target.z = position.z + cameraRight.z * inward * 0.45;
    }
    const center = unproject(left + rect.width * 0.5, targetY, planeZ);
    if (Number.isFinite(center?.x)) {
      target.x = side === 'left' ? Math.min(target.x, center.x) : Math.max(target.x, center.x);
    }
    return limitStep(position, target, null, z);
  }

  function describe(position) {
    const result = { outOfBounds: false, sides: [],
      fromX: Number.isFinite(position?.x) ? Number(position.x.toFixed(3)) : null,
      fromZ: Number.isFinite(position?.z) ? Number(position.z.toFixed(3)) : null };
    if (!position) return result;
    const context = getContext(), bounds = getBounds(context.instance);
    const x = axis(bounds, 'minX', 'maxX'), z = axis(bounds, 'minZ', 'maxZ');
    if (x) result.sides = sides(position, x, z);
    else if (usable(context)) {
      projected.copy(getHipWorld(position)).project(context.camera);
      const clientX = context.rect.left + (projected.x * 0.5 + 0.5) * context.rect.width;
      if (clientX <= context.rect.left + EDGE_TRIGGER_PX) result.sides.push('left');
      if (clientX >= context.rect.left + context.rect.width - EDGE_TRIGGER_PX) result.sides.push('right');
      if (!result.sides.length && Number.isFinite(projected.x) && Math.abs(projected.x) > 1) {
        result.sides.push(projected.x < 0 ? 'left' : 'right');
      }
    }
    result.outOfBounds = result.sides.length > 0;
    return result;
  }

  return { resolve, describe };
}
