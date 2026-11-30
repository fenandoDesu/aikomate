/** Diagnostic/UI command subscriptions and their renderer lifetime.
 * Scene owners retain validation, transforms and resource ownership. This layer
 * only decodes the existing wire shapes and prevents retired callbacks running.
 */
export function createViewerControlBindings({ api, target, gizmo, avatar, overlays,
  props, settings, music, logger = console }) {
  let bound = false, disposed = false, epoch = 0, musicVersion = 0;
  const cleanups = [];
  const selectAvatar = payload => {
    if (typeof payload?.avatarId === 'string') avatar.select(payload.avatarId);
  };
  const handlers = {
    onViewerBoneDebugSelect(payload) {
      if (payload && typeof payload === 'object') {
        if ('avatarId' in payload) avatar.select(payload.avatarId);
        avatar.bone(payload.boneName ?? payload.selectedBone ?? null);
      } else avatar.bone(payload);
    },
    onViewerDebugAvatarSelect: id => avatar.select(id),
    onViewerBoneDebugSetEuler(payload) {
      selectAvatar(payload);
      const name = typeof payload?.boneName === 'string' ? payload.boneName : '';
      if (name) avatar.euler(name, payload.euler);
    },
    onViewerBoneDebugSetMotionPaused: paused => avatar.pause(paused),
    onViewerHitboxOverlaySet: enabled => overlays.hitboxes(enabled),
    onViewerBoundsOverlaySet: enabled => overlays.bounds(enabled),
    onViewerPropDebugSetTransform(payload) {
      selectAvatar(payload);
      const id = typeof payload?.propId === 'string' ? payload.propId : '';
      if (id) props.transform(id, { position: payload?.position, rotation: payload?.rotation }, { vrmVersion: payload?.vrmVersion });
    },
    onViewerPropDebugReset(payload) {
      selectAvatar(payload);
      const id = typeof payload === 'string' ? payload : payload?.propId;
      if (id) props.reset(id, payload?.vrmVersion);
    },
    onViewerPropDebugPreview(payload) {
      selectAvatar(payload);
      const id = typeof payload?.propId === 'string' ? payload.propId : '';
      if (id) props.preview(id, payload?.attached !== false);
    },
    onViewerPropDebugSelect(payload) {
      selectAvatar(payload);
      props.select(typeof payload === 'string' ? payload : payload?.propId);
    },
    onViewerPropDebugSetMode: payload => props.mode(typeof payload === 'string' ? payload : payload?.mode),
    onViewerPropDebugSetGizmoVisible: payload => props.visible(typeof payload === 'boolean' ? payload : payload?.visible),
    onViewerPropDebugSetVrmVersion: payload => props.version(typeof payload === 'string' ? payload : payload?.vrmVersion),
    onNowPlayingChanged(state) { musicVersion++; music.changed(state); },
    onViewerIkDebugSetSettings: payload => settings.ik(payload),
    onViewerSitCornerDebugSetSettings: payload => settings.corner(payload),
    onViewerSitCornerOverlaySet: enabled => overlays.corner(enabled),
  };

  function keydown(event) {
    const current = gizmo();
    if (!current.visible || !current.controls?.object) return;
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/i.test(event.target.tagName)) return;
    if (event.key === 'w' || event.key === 'W') {
      event.preventDefault(); props.mode('translate');
    } else if (event.key === 'e' || event.key === 'E') {
      event.preventDefault(); props.mode('rotate');
    }
  }

  function detach() {
    for (const cleanup of cleanups.splice(0)) {
      try { cleanup(); } catch (error) { logger.warn('[viewer-controls] cleanup failed:', error); }
    }
  }

  function bind() {
    if (bound || disposed) return;
    bound = true;
    const token = ++epoch;
    const current = () => bound && !disposed && token === epoch;
    try {
      const bridge = api();
      for (const [name, handler] of Object.entries(handlers)) {
        if (!bridge?.[name]) continue;
        const unsubscribe = bridge[name]((...args) => { if (current()) handler(...args); });
        if (typeof unsubscribe === 'function') cleanups.push(unsubscribe);
      }
      const version = musicVersion;
      // A newer streamed event owns music state even if this older read resolves later.
      void bridge?.getNowPlayingState?.().then(state => {
        if (current() && musicVersion === version) music.initial(state);
      }).catch(() => {});
      const onKey = event => { if (current()) keydown(event); };
      target.addEventListener('keydown', onKey);
      cleanups.push(() => target.removeEventListener('keydown', onKey));
    } catch (error) {
      bound = false; epoch++; detach();
      throw error;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true; bound = false; epoch++; detach();
  }

  return { bind, dispose };
}
