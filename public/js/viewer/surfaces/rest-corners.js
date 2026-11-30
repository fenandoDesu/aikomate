import { chooseAvailableCornerSide } from '../../avatar-anim/animation-catalog.js';

// Keep destinations peripheral while leaving a little room before the walk wall.
const CORNER_INSET_RATIO = 0.035;
const CORNER_INSET_MAX_WORLD = 0.24;

/** Select a free corner from live reservations and the avatar's current geometry.
 * This query does not reserve a corner or move the avatar. The rest activity
 * owns its target, so cancelled activities release their reservation there.
 */
export function createRestCorners({ instances, multiMonitor, display, bounds, choose = chooseAvailableCornerSide }) {
  function select(instance) {
    if (!instance?.vrm?.scene) return null;
    const currentDisplay = multiMonitor() ? display(instance) : null;
    const displayId = currentDisplay?.id ?? 'single';
    const occupied = new Set();
    for (const other of instances.values()) {
      if (other === instance) continue;
      const target = other?.runtime?.autonomousRest?.cornerTarget;
      // Native display identifiers can arrive as either numbers or strings.
      if (target && String(target.displayId) === String(displayId)) occupied.add(target.side);
    }
    const side = choose([...occupied]);
    if (!side) return null;
    const z = instance.vrm.scene.position.z;
    const { minX, maxX } = bounds(instance, z);
    const inset = Math.min(CORNER_INSET_MAX_WORLD, Math.max(0, maxX - minX) * CORNER_INSET_RATIO);
    return { displayId, side, x: side === 'left' ? minX + inset : maxX - inset, z };
  }

  return { select };
}
