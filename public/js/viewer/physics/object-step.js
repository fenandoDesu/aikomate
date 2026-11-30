/** One fixed simulation step for the currently bound physics object.
 * Scripted volleyball paths take priority over free flight. Scene/velocity reads
 * stay live across callbacks; the owner retains no object between ticks.
 */
export function createObjectPhysicsStep({ read, isConsumable, teamPass, userReturn, integrate,
  writeFlight, depthLimits, radiusFactor, throwGravity, boundary, contact, settle, rotate, discard }) {
  function tick() {
    const initial = read();
    if (!initial.object || initial.grabbed || (initial.attached && !initial.throwing.active)) return;
    if (!isConsumable() && (initial.placed || initial.dragOwner)) return;
    if (!isConsumable() && teamPass()) return;
    if (!isConsumable() && userReturn()) return;

    // A scripted-path callback can change the object or activate a consumable.
    const consumable = isConsumable();
    const current = read();
    const state = {
      px: current.object.position.x, py: current.object.position.y, pz: current.object.position.z,
      vx: current.velocity.x, vy: current.velocity.y, vz: current.velocity.z,
      ballInFlight: current.inFlight, ballPlaneZ: current.planeZ,
    };
    integrate(state, {
      gravity: current.throwing.active ? (current.throwing.gravity ?? throwGravity) : 0.002,
      preserveScreenDepth: !consumable,
      retireDepth: !current.throwing.active,
      depthLimits: consumable ? depthLimits((current.radius || 0) * radiusFactor) : undefined,
    });
    Object.assign(read().object.position, { x: state.px, y: state.py, z: state.pz });
    Object.assign(read().velocity, { x: state.vx, y: state.vy, z: state.vz });
    writeFlight(state);

    // Avatar response can push the object back across a room boundary. Preserve
    // this order rather than grouping the two boundary passes ahead of contacts.
    for (let pass = 0; pass < 2; pass++) {
      boundary();
      contact();
    }
    if (!read().throwing.active) settle();
    rotate();
    discard();
  }
  return { tick };
}
