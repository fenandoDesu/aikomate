import { Vector2, Vector3 } from 'three';

/** Own the active prop's monitor assignment. Only spawn and user-drop paths
 * reassign it; a release in a monitor gap keeps the previous room's walls.
 */
export function createPropRoomMembership({ multiMonitor, object, consumable, offer,
  currentRoom, displays, avatars, box, project, activeKey, activateOffer, startVolley }) {
  let roomId = null;
  const center = new Vector3(), screen = new Vector2();

  function set(display) {
    roomId = display?.id ?? null;
    if (consumable()) offer.homeDisplayId = roomId;
    return display || null;
  }

  function assign(instance = null) {
    if (!multiMonitor()) return set(null);
    const avatar = instance || avatars.focused();
    return set(avatars.display(avatar) || displays.primary());
  }

  function containing() {
    if (!multiMonitor() || !object()) return null;
    box().getCenter(center);
    const point = project(center, screen);
    return point ? displays.containing(point.x, point.y) : null;
  }

  function commitDrop() {
    if (!multiMonitor() || !object()) return currentRoom();
    const previous = roomId;
    const next = containing();
    const room = next ? set(next) : currentRoom();
    if (room && room.id !== previous && consumable() && offer.active && offer.phase !== 'consuming') {
      activateOffer(activeKey());
    } else if (room && room.id !== previous && activeKey() === 'beach-ball') {
      startVolley();
    }
    return room;
  }

  function clear() {
    roomId = null;
    offer.homeDisplayId = null;
  }

  function includes(instance) {
    if (!multiMonitor()) return true;
    const room = currentRoom(), avatarRoom = avatars.display(instance);
    return Boolean(room && avatarRoom && room.id === avatarRoom.id);
  }

  function preferred() {
    const focused = avatars.focused();
    if (focused && includes(focused)) return focused;
    for (const instance of avatars.all()) {
      if (instance?.vrm?.scene && includes(instance)) return instance;
    }
    return null;
  }

  return { get id() { return roomId; }, set, assign, containing, commitDrop, clear, includes, preferred };
}
