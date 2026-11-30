import { Vector2, Vector3, MathUtils } from "three";
import { readConfigAvatarPosition } from "../avatars/placement.js";

const VISUAL_CENTER_Y = 0.85;
const EDGE_INSET_PX = 96;
const MAX_SLOT_SPACING_PX = 180;
const finite = (value, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;
const validAxis = (bounds, axis) =>
  Number.isFinite(bounds?.[`min${axis}`]) &&
  Number.isFinite(bounds?.[`max${axis}`]) &&
  bounds[`min${axis}`] <= bounds[`max${axis}`];
const clampAxis = (value, bounds, axis) =>
  validAxis(bounds, axis)
    ? MathUtils.clamp(value, bounds[`min${axis}`], bounds[`max${axis}`])
    : value;
function usableRect(rect) {
  return (
    rect &&
    [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) &&
    rect.width > 0 &&
    rect.height > 0
  );
}

/** Camera/room geometry for spawning and persisted positions, without scene mutations. */
export function createAvatarSpawn({
  instances,
  getCamera,
  getFocused,
  standY,
  spawnZ,
  rooms,
  projection,
}) {
  const projected = new Vector3(),
    point = new Vector3(),
    globalPoint = new Vector2();

  function visible(position, margin = 0.12) {
    const camera = getCamera();
    if (
      !position ||
      !camera ||
      !Number.isFinite(Number(position.x)) ||
      !Number.isFinite(Number(position.z))
    )
      return false;
    projected
      .set(Number(position.x), standY + VISUAL_CENTER_Y, Number(position.z))
      .project(camera);
    if (
      ![projected.x, projected.y, projected.z].every(Number.isFinite) ||
      projected.z < -1 ||
      projected.z > 1
    )
      return false;
    const limit = Math.max(0, 1 - margin);
    return Math.abs(projected.x) <= limit && Math.abs(projected.y) <= limit;
  }

  function contains(instance, position) {
    if (
      !position ||
      !Number.isFinite(Number(position.x)) ||
      !Number.isFinite(Number(position.z))
    )
      return false;
    const bounds = rooms.bounds(instance);
    const hasX = validAxis(bounds, "X"),
      hasZ = validAxis(bounds, "Z");
    if (!hasX && !hasZ) return visible(position);
    const pad = 0.05;
    return (
      (!hasX ||
        (position.x >= bounds.minX - pad && position.x <= bounds.maxX + pad)) &&
      (!hasZ ||
        (position.z >= bounds.minZ - pad && position.z <= bounds.maxZ + pad))
    );
  }

  function clamp(instance, position) {
    const bounds = rooms.bounds(instance);
    return {
      x: clampAxis(finite(position?.x), bounds, "X"),
      y: finite(position?.y),
      z: clampAxis(finite(position?.z), bounds, "Z"),
    };
  }

  function room(instance, display = null) {
    const target =
      display || (rooms.multiple() ? rooms.display(instance) : null);
    return {
      display: target,
      rect: target ? rooms.rect(target) : rooms.defaultRect(instance),
    };
  }

  function centerY(instance, depth) {
    const actor = instance || getFocused(),
      { rect } = room(actor);
    if (!usableRect(rect)) return finite(actor?.offsetY);
    const world = projection.unproject(
      rect.left + rect.width * 0.5,
      rect.top + rect.height * 0.5,
      depth,
    );
    return Number.isFinite(world?.y)
      ? world.y - VISUAL_CENTER_Y
      : finite(actor?.offsetY);
  }

  function secondaryOffset(index, total) {
    const camera = getCamera();
    const rank = Math.floor(index / 2) + 1;
    const maxRank = Math.max(1, Math.ceil(Math.max(1, total) / 2));
    let halfWidth = 0.5;
    if (camera?.isOrthographicCamera)
      halfWidth =
        Math.abs(camera.right - camera.left) / (2 * (camera.zoom || 1));
    else if (camera) {
      const depth = Math.max(0.5, Math.abs(camera.position.z));
      halfWidth =
        Math.tan(MathUtils.degToRad(camera.fov) / 2) * depth * camera.aspect;
    }
    const usable = Math.max(0.5, finite(halfWidth, 0.5) * 0.62);
    const spacing = Math.min(1.6, usable / maxRank);
    return (index % 2 === 0 ? 1 : -1) * rank * spacing;
  }

  function spawn({
    slotIndex = -1,
    slotTotal = 1,
    instance = null,
    display = null,
  } = {}) {
    const actor = instance || getFocused(),
      target = room(actor, display);
    const bounds = target.display
      ? rooms.boundsForRect(target.rect)
      : rooms.bounds(actor);
    const depth = clampAxis(spawnZ, bounds, "Z");
    const y = centerY(actor, depth),
      rect = target.rect;
    if (usableRect(rect)) {
      const inset = Math.min(EDGE_INSET_PX, rect.width * 0.2);
      const edge =
        Number.isFinite(rect.right) && rect.right >= rect.left
          ? rect.right
          : rect.left + rect.width;
      const left = rect.left + inset,
        right = edge - inset;
      const center = rect.left + rect.width * 0.5;
      let x = center;
      if (slotIndex >= 0) {
        const rank = Math.floor(slotIndex / 2) + 1;
        const maxRank = Math.max(1, Math.ceil(Math.max(1, slotTotal) / 2));
        const spacing = Math.min(
          MAX_SLOT_SPACING_PX,
          Math.max(0, (right - left) * 0.5) / maxRank,
        );
        x = MathUtils.clamp(
          center + (slotIndex % 2 === 0 ? 1 : -1) * rank * spacing,
          left,
          right,
        );
      }
      const world = projection.unproject(
        x,
        rect.top + rect.height * 0.5,
        depth,
      );
      return Number.isFinite(world?.x) && Number.isFinite(world?.y)
        ? { x: world.x, y: world.y - VISUAL_CENTER_Y, z: depth }
        : { x: clampAxis(0, bounds, "X"), y, z: depth };
    }
    // Startup can precede Electron's display inventory. Keep canvas fallback
    // spacing bounded at the camera depth, including orthographic cameras.
    const x =
      slotIndex >= 0 ? secondaryOffset(slotIndex, Math.max(1, slotTotal)) : 0;
    return { x: clampAxis(x, bounds, "X"), y, z: depth };
  }

  function displayFor(position) {
    if (!rooms.multiple() || !position || !getCamera() || !projection.ready())
      return rooms.primary();
    point.set(
      finite(position.x),
      standY + finite(position.y) + VISUAL_CENTER_Y,
      finite(position.z, spawnZ),
    );
    const global = projection.toGlobal(point, globalPoint);
    return global && Number.isFinite(global.x) && Number.isFinite(global.y)
      ? rooms.find(global.x, global.y)
      : rooms.primary();
  }

  function slot(entry, index, total) {
    const position = readConfigAvatarPosition(entry);
    if (position && contains(instances.get(entry?.id), position))
      return { offsetX: position.x, offsetY: position.y, offsetZ: position.z };
    const fallback = spawn({ slotIndex: index, slotTotal: total });
    return { offsetX: fallback.x, offsetY: 0, offsetZ: fallback.z };
  }

  /** Saved coordinates select a room; entry uses that room's assigned spawn slot. */
  function entrySpawn(
    entry,
    { isFocused = false, secondaryIndex = 0, secondaryTotal = 1 } = {},
  ) {
    const configPosition = readConfigAvatarPosition(entry);
    let probe;
    if (isFocused) {
      if (configPosition && visible(configPosition)) {
        probe = configPosition;
      } else {
        const fallback = spawn({
          slotIndex: 0,
          slotTotal: 1,
        });
        probe = { x: fallback.x, y: 0, z: fallback.z };
      }
    } else {
      const { offsetX, offsetY, offsetZ } = slot(
        entry,
        secondaryIndex,
        secondaryTotal,
      );
      probe = { x: offsetX, y: offsetY, z: offsetZ };
    }
    const display = displayFor(probe);
    const position = spawn({
      slotIndex: isFocused ? -1 : secondaryIndex,
      slotTotal: isFocused ? 1 : secondaryTotal,
      display,
    });
    return { position, configPosition, display };
  }

  return {
    visible,
    contains,
    clamp,
    centerY,
    spawn,
    displayFor,
    slot,
    entry: entrySpawn,
  };
}
