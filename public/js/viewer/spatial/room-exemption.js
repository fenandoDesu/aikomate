/** Let drag/seat owners position their own avatar without room correction.
 * Persisted intent belongs to the explicit instance. Live seat fields apply
 * only to the avatar currently bound to the viewer, even when focus differs.
 */
export function createRoomBoundsExemption({ isDragOwner, boundId, hasBoundSeat }) {
  return function exempt(instance) {
    if (!instance) return false;
    if (isDragOwner(instance.id) || instance.dragging) return true;
    const runtime = instance.runtime;
    if (runtime?.shouldSit?.isSitting || runtime?.sitSnapMatch || runtime?.sitVrmaFile
      || (runtime?.autonomousRest?.kind === 'sit' && runtime.autonomousRest.phase
        && runtime.autonomousRest.phase !== 'idle')) return true;
    return boundId() === instance.id && Boolean(hasBoundSeat());
  };
}
