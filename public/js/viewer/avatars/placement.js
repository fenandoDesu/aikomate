import { FACE_TURN_PHASE } from '../runtime/face-turn-state.js';

/** Config offsets are optional; a partial finite position fills missing axes with zero. */
export function readConfigAvatarPosition(entry) {
  const position = entry?.position;
  if (![position?.x, position?.y, position?.z].some(Number.isFinite)) return null;
  return {
    x: Number.isFinite(position.x) ? position.x : 0,
    y: Number.isFinite(position.y) ? position.y : 0,
    z: Number.isFinite(position.z) ? position.z : 0,
  };
}

export function configPositionsNearlyEqual(a, b, epsilon = 1e-4) {
  return Boolean(a && b
    && Math.abs((a.x || 0) - (b.x || 0)) <= epsilon
    && Math.abs((a.y || 0) - (b.y || 0)) <= epsilon
    && Math.abs((a.z || 0) - (b.z || 0)) <= epsilon);
}

/** Config echoes must not compete with a live transform owner. */
export function isAvatarTransformBusy(instance, { consumables, volley, now }) {
  if (!instance) return false;
  const runtime = instance.runtime;
  if (instance.dragging || instance.entryPending || runtime?.dragRecoveryActive
    || runtime?.fall || runtime?.boundaryRetreatActive) return true;
  if (consumables?.active && (consumables.recipientId === instance.id
    || (consumables.phase !== 'consuming' && consumables.participantIds?.includes(instance.id)))) return true;
  if (volley?.active && volley.participantIds.has(instance.id)) return true;
  return Boolean(runtime && (runtime.animationLocked || runtime.shouldSit?.isSitting
    || runtime.walkingState?.shouldWalk || runtime.walkingState?.isWalking
    || runtime.walkingAnimInMotion || runtime.faceTurn?.pinnedBase
    || (runtime.faceTurn?.phase && runtime.faceTurn.phase !== FACE_TURN_PHASE.IDLE)
    || Number(runtime.postWalkTurnCooldownUntil) > now || runtime.chasing));
}

/**
 * Applies offset-space positions to model roots and observes saved positions.
 * Focused roots belong to animation/interaction; secondaries accept explicit
 * config edits only while no live activity owns their transform.
 */
export function createAvatarPlacement({ instances, scene, standY, spawnZ,
  resolveSlot, isInsideRoom, clampToRoom, isBusy, assignRooms }) {
  function show(instance) {
    if (instance.vrm.scene.parent !== scene) scene.add(instance.vrm.scene);
    instance.vrm.scene.visible = true;
  }

  function apply(instance, position, { respectEntry = true } = {}) {
    if (!instance?.vrm?.scene || ![position?.x, position?.y, position?.z].every(Number.isFinite)) return false;
    const { x, y, z } = position;
    instance.offsetX = x;
    instance.offsetY = y;
    instance.offsetZ = z;
    const root = instance.vrm.scene.position;
    root.x = x;
    root.z = z;
    if (!(respectEntry && instance.entryPending)) root.y = standY + y;
    instance.lastAppliedConfigPosition = { x, y, z };
    instance.hasBeenLaidOut = true;
    if (instance.runtime) instance.runtime.locomotionLockedZ = z;
    return true;
  }

  function roomPosition(instance, position) {
    return isInsideRoom(instance, position) ? position : clampToRoom(instance, position);
  }

  function placeSecondary(entry, index, total) {
    const instance = instances.get(entry.id);
    if (!instance?.vrm?.scene || instance.dragging) return;
    show(instance);
    const position = readConfigAvatarPosition(entry);
    if (!instance.hasBeenLaidOut) {
      let desired;
      if (instance.entryPending) desired = { x: instance.offsetX, y: instance.offsetY, z: spawnZ };
      else if (position) desired = roomPosition(instance, position);
      else {
        const slot = resolveSlot(entry, index, total);
        desired = { x: slot.offsetX, y: slot.offsetY, z: slot.offsetZ || 0 };
      }
      apply(instance, desired);
      if (position) instance.lastSeenConfigPosition = { ...position };
      return;
    }

    // Compare with the last disk/config observation, not the live root: opening
    // another avatar's island must not undo walking, dragging or entry placement.
    const previous = instance.lastSeenConfigPosition;
    if (position) instance.lastSeenConfigPosition = { ...position };
    const edited = position && previous && !configPositionsNearlyEqual(position, previous);
    const alreadyApplied = configPositionsNearlyEqual(position, instance.lastAppliedConfigPosition);
    if (edited && !alreadyApplied && !isBusy(instance)) apply(instance, roomPosition(instance, position));
  }

  function observeFocused(entry) {
    const instance = instances.get(entry?.id);
    if (!instance?.vrm?.scene) return;
    show(instance);
    instance.hasBeenLaidOut = true;
    const position = readConfigAvatarPosition(entry);
    if (!position) return;
    instance.lastSeenConfigPosition ||= position;
    if (!instance.lastAppliedConfigPosition) {
      const root = instance.vrm.scene.position;
      instance.lastAppliedConfigPosition = { x: root.x, y: root.y - standY, z: root.z };
    }
  }

  return {
    apply,
    layout(roster, focusedId) {
      const secondaries = roster.filter(entry => entry?.id && entry.id !== focusedId);
      secondaries.forEach((entry, index) => placeSecondary(entry, index, secondaries.length));
      observeFocused(roster.find(entry => entry?.id === focusedId));
      assignRooms();
    },
  };
}
