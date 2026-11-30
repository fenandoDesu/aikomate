import { MathUtils } from 'three';

/**
 * Room-aware spawn/approach coordinates. These queries retain no avatar or mark;
 * room assignment is explicit, and assigned volley marks keep their identity.
 */
export function createInteractionPlacement({ avatars, rooms, projection, marks, tuning, random = () => Math.random() }) {
  function spawnConsumable() {
    const avatar = avatars.focused();
    const standingZ = avatars.lockedDepth(avatar);
    const depth = Number.isFinite(standingZ) && avatars.standing(avatar) ? standingZ + 1 : tuning.spawnDepth;
    const display = rooms.assign(avatar);
    const room = display ? rooms.displayRect(display) : rooms.avatarRect(avatar);
    const hasRoom = Boolean(room?.width && room?.height);
    const rect = hasRoom ? room : rooms.canvasRect();
    const screenX = rect.left + rect.width * MathUtils.lerp(.32, .68, random());
    const screenY = rect.top - tuning.spawnScreenOffset;
    const world = projection.unproject(screenX, screenY, depth);
    if (world) {
      const bounds = projection.worldBounds(depth, screenX);
      return { x: MathUtils.clamp(world.x, bounds.left, bounds.right), y: world.y, z: depth };
    }
    // A real room can select perspective bounds at its midpoint; the legacy
    // canvas fallback deliberately asks for the default world bounds instead.
    const bounds = hasRoom ? projection.worldBounds(depth, room.left + room.width * .5) : projection.worldBounds(depth);
    return { x: MathUtils.lerp(bounds.left, bounds.right, .5), y: bounds.top + .45, z: depth };
  }

  function spawnVolley() {
    const depth = tuning.volleySpawnDepth;
    const fallback = () => ({ x: .3, y: .35, z: depth });
    if (!rooms.multi()) return fallback();
    const avatar = avatars.focused();
    const display = rooms.assign(avatar);
    const rect = display ? rooms.displayRect(display) : rooms.avatarRect(avatar);
    if (!rect?.width || !rect?.height) return fallback();
    const screenX = rect.left + rect.width * .5;
    const screenY = rect.top + rect.height * .45;
    const world = projection.unproject(screenX, screenY, depth);
    const bounds = projection.worldBounds(depth, screenX);
    return world
      ? { x: MathUtils.clamp(world.x, bounds.left, bounds.right), y: world.y, z: depth }
      : { x: MathUtils.lerp(bounds.left, bounds.right, .5), y: bounds.top - .2, z: depth };
  }

  /** Preserve the primary room's relative vertical position on unequal monitors.
   * All inputs/outputs share one world; canvas offsets apply only at projection.
   */
  function consumableTargetY(instance, depth) {
    const avatar = instance || avatars.focused();
    if (!rooms.multi()) return avatars.standingY(avatar, depth);
    const room = rooms.avatarDisplay(avatar);
    const reference = rooms.primary();
    const rect = room ? rooms.displayRect(room) : null;
    const referenceRect = reference ? rooms.displayRect(reference) : null;
    const canvas = rooms.cachedCanvasRect();
    if (!rect?.height || !referenceRect?.height || !canvas) return avatars.standingY(avatar, depth);
    const referenceY = avatars.standingY(avatars.reference(avatar), depth);
    const screen = projection.project({ x: 0, y: referenceY, z: depth });
    const fraction = (canvas.top + screen.y - referenceRect.top) / referenceRect.height;
    const clientY = MathUtils.clamp(rect.top + fraction * rect.height,
      rect.top + tuning.roomEdgeInsetPx, rect.bottom - tuning.roomEdgeInsetPx);
    const world = projection.unproject(rect.left + rect.width * .5, clientY, depth);
    return Number.isFinite(world?.y) ? world.y : avatars.standingY(avatar, depth);
  }

  function consumableTarget(instance = null) {
    const avatar = instance || avatars.focused();
    const bounds = avatars.walkBounds(avatar);
    const positionX = Number(avatar?.vrm?.scene?.position?.x);
    const lane = Number.isFinite(positionX) ? positionX : MathUtils.lerp(bounds.minX, bounds.maxX, .5);
    if (avatars.standing(avatar)) {
      const locked = avatars.lockedDepth(avatar);
      const depth = Number.isFinite(locked) ? locked : Number(avatar?.vrm?.scene?.position?.z);
      const surface = avatar?.runtime ? avatars.surfaceBounds(avatar.runtime, depth) : null;
      const x = surface ? MathUtils.clamp(lane, surface.minX, surface.maxX) : MathUtils.clamp(lane, bounds.minX, bounds.maxX);
      return { x, z: Number.isFinite(depth) ? depth : tuning.consumableDepth };
    }
    let depth = MathUtils.clamp(tuning.consumableDepth, bounds.minZ, bounds.maxZ);
    const x = MathUtils.clamp(lane, bounds.minX, bounds.maxX);
    if (!avatars.visible({ x, y: 0, z: depth }, 0)) {
      for (let candidate = depth; candidate >= tuning.minimumConsumableDepth; candidate -= .25) {
        if (avatars.visible({ x, y: 0, z: candidate }, 0)) { depth = candidate; break; }
      }
    }
    return { x, z: depth };
  }

  function volleyTarget(instance = null) {
    const avatar = instance || avatars.active();
    const assigned = marks().get(avatar?.id);
    if (assigned) return assigned;
    const bounds = avatars.walkBounds(avatar);
    const depth = MathUtils.clamp(tuning.volleyDepth, bounds.minZ, bounds.maxZ);
    const laneBounds = avatars.walkBounds(avatar, depth);
    const lane = Number(avatar?.vrm?.scene?.position?.x);
    return { x: MathUtils.clamp(Number.isFinite(lane) ? lane : tuning.volleyX, laneBounds.minX, laneBounds.maxX), z: depth };
  }

  return { spawnConsumable, spawnVolley, consumableTarget, consumableTargetY, volleyTarget };
}
