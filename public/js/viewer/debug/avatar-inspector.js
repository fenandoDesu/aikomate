/** Debug selection is independent of focus; model edits always enter the selected avatar's scope. */
export function createAvatarInspector({ roster, bound, scope, prepareTarget, rotations, panel, hitboxes,
  resetPoseFrame, resetPropVersion, refreshOverlays, sendProps, reapplyBook,
  api, interval, now = () => performance.now() }) {
  let selectedAvatarId = null;
  let selectedBone = null;
  let lastBonesSent = 0;
  let lastHitboxesSent = 0;

  const version = instance => String(instance.version || '').toUpperCase() === 'VRM0' ? 'VRM0' : 'VRM1';

  function label(instance) {
    if (!instance?.id) return 'Avatar';
    const entry = roster().entries.find(avatar => String(avatar?.id || '') === String(instance.id));
    const name = String(entry?.name || entry?.avatarName || '').trim();
    return `${name || String(instance.id)} (${version(instance)})`;
  }

  function options() {
    const { instances, primaryId, activeId } = roster();
    return [...instances.values()]
      .filter(instance => instance?.vrm?.scene?.visible !== false)
      .map(instance => ({
        id: String(instance.id), label: label(instance), vrmVersion: version(instance),
        isPrimary: String(instance.id) === String(primaryId || ''),
        isActive: String(instance.id) === String(activeId || primaryId || ''),
      }));
  }

  function target() {
    const { instances, primaryId, activeId } = roster();
    if (selectedAvatarId && instances.has(selectedAvatarId)) return instances.get(selectedAvatarId);
    const fallbackId = primaryId || activeId;
    if (fallbackId && instances.has(fallbackId)) {
      selectedAvatarId = String(fallbackId);
      return instances.get(fallbackId);
    }
    const first = instances.values().next().value;
    if (first?.id) selectedAvatarId = String(first.id);
    return first || null;
  }

  function withTarget(fn) {
    const instance = target();
    if (!instance?.vrm) return fn(null);
    prepareTarget(instance);
    return scope(instance, () => fn(instance));
  }

  function updateControls(force = false) {
    const instance = target();
    if (instance?.vrm && instance.vrm !== bound().model) {
      scope(instance, () => panel.update(force));
      return;
    }
    panel.update(force);
  }

  function selectAvatar(id) {
    const requested = typeof id === 'string' && id.trim() ? id.trim() : null;
    const resolved = requested && roster().instances.has(requested) ? requested : null;
    const changed = resolved !== selectedAvatarId;
    selectedAvatarId = resolved;
    // Prop calibration follows a holder change, while selecting the same holder still resets the bone panel.
    if (changed) resetPropVersion();
    selectedBone = null;
    panel.resetPosition();
    updateControls(true);
    refreshOverlays();
    sendBones(true);
    sendHitboxes(true);
    sendProps();
    if (changed) reapplyBook();
  }

  function selection(instance) {
    return {
      selectedAvatarId: instance?.id ? String(instance.id) : null,
      selectedAvatarLabel: instance ? label(instance) : null,
      avatars: options(),
    };
  }

  function boneState() {
    return withTarget(instance => {
      const bones = Object.entries(bound().body || {})
        .filter(([, bone]) => bone?.quaternion)
        .map(([name, bone]) => {
          const euler = rotations.getEuler(name) || { x: 0, y: 0, z: 0 };
          return { name, nodeName: bone.name || name, x: euler.x, y: euler.y, z: euler.z,
            hasOverride: rotations.hasOverride(name) };
        });
      return { modelLoaded: Boolean(instance?.vrm && bones.length), bonesPaused: rotations.paused,
        selectedBone, ...selection(instance), bones };
    });
  }

  function hitboxState() {
    return withTarget(instance => {
      const body = bound().body;
      const profile = hitboxes.profile();
      const bones = hitboxes.names.map(name => {
        const hitbox = profile[name];
        const meta = body ? hitboxes.meta(name) : null;
        return { name, worldW: Number(hitbox?.w) || 0, worldH: Number(hitbox?.h) || 0,
          visible: Boolean(meta), screenX: meta?.screen?.x ?? null, screenY: meta?.screen?.y ?? null,
          halfWidthPx: meta?.halfWidthPx ?? null, halfHeightPx: meta?.halfHeightPx ?? null,
          depthCenter: meta?.depthCenter ?? null };
      });
      return { modelLoaded: Boolean(instance?.vrm && body), overlayEnabled: hitboxes.enabled(),
        boundsOverlayEnabled: hitboxes.boundsEnabled(), ...selection(instance), bones };
    });
  }

  // Independent clocks keep a bone update from suppressing a hitbox update in the same frame.
  // Resolve the API before advancing a clock: absent IPC must not consume a future update.
  function sendBones(force = false) {
    const bridge = api();
    if (!bridge?.sendViewerBoneDebugState) return;
    const at = now();
    if (!force && at - lastBonesSent < interval) return;
    lastBonesSent = at;
    bridge.sendViewerBoneDebugState(boneState());
  }

  function sendHitboxes(force = false) {
    const bridge = api();
    if (!bridge?.sendViewerHitboxDebugState) return;
    const at = now();
    if (!force && at - lastHitboxesSent < interval) return;
    lastHitboxesSent = at;
    bridge.sendViewerHitboxDebugState(hitboxState());
  }

  function setEuler(name, euler, { select = true } = {}) {
    return withTarget(() => {
      if (!rotations.setEuler(name, euler)) return;
      if (select) selectedBone = name;
      updateControls(true);
      sendBones(true);
    });
  }

  function clear(name) {
    if (!name) return;
    rotations.clear(name);
    updateControls(true);
    sendBones(true);
  }

  function clearAll() {
    rotations.clearAll();
    updateControls(true);
    sendBones(true);
  }

  function pause(value) {
    if (!rotations.setPaused(value)) return;
    resetPoseFrame();
    sendBones(true);
  }

  function selectBone(name) {
    withTarget(() => {
      selectedBone = typeof name === 'string' && rotations.getBone(name)?.quaternion ? name : null;
      updateControls(true);
      sendBones(true);
    });
  }

  function resetBone() {
    selectedBone = null;
    updateControls(true);
    sendBones(true);
  }

  return { label, options, target, withTarget, selectAvatar, boneState, hitboxState,
    sendBones, sendHitboxes, setEuler, clear, clearAll, pause, selectBone, updateControls, resetBone,
    get selectedBone() { return selectedBone; } };
}
