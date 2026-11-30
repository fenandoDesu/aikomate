/** Commit live placement and config-echo stamps together. This owner retains
 * no avatar or roster: each call resolves the current binding and configuration.
 */
export function createAvatarPosition({ active, fallback, depth, standingY, roster, persist }) {
  function lockDepth(instance = null, override = null) {
    const avatar = instance || active() || fallback();
    if (!avatar?.runtime) return;
    const z = Number.isFinite(override) ? Number(override) : Number(avatar.vrm?.scene?.position?.z);
    if (!Number.isFinite(z)) return;
    avatar.runtime.locomotionLockedZ = z;
    if (avatar.runtime.isStandingOnSurface) avatar.runtime.standSnapLockedZ = z;
    const bound = depth();
    if (bound.model && avatar.vrm === bound.model) {
      bound.state.targetZ = Math.max(bound.min, Math.min(bound.max, z));
    }
  }

  function save(instance, override = null) {
    if (!instance?.vrm?.scene) return;
    const position = override || instance.vrm.scene.position;
    const x = Number(position.x);
    // Explicit positions already use config-relative Y; scene Y includes the
    // standing baseline. Preserve this distinction for drag and landing callers.
    const y = override ? Number(position.y) || 0 : Number(position.y) - standingY();
    const z = Number(position.z);
    instance.offsetX = x;
    instance.offsetY = y;
    instance.offsetZ = z;
    if (instance.runtime) {
      instance.runtime.locomotionLockedZ = z;
      if (instance.runtime.isStandingOnSurface) instance.runtime.standSnapLockedZ = z;
    }
    // Independent stamps prevent a normal config echo from becoming an external
    // placement edit that teleports a secondary or interrupts its fall.
    instance.lastAppliedConfigPosition = { x, y, z };
    instance.lastSeenConfigPosition = { x, y, z };
    const avatars = roster.read().map(entry => entry?.id === instance.id
      ? { ...entry, position: { x, y, z } } : entry);
    roster.write(avatars);
    persist({ avatars });
  }

  return { lockDepth, save };
}
