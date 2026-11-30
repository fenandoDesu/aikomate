import { mergeMicrophoneRightGripEdit, persistMicrophoneIkSettings,
  resolveMicrophoneRightGrip, sanitizeMicrophoneIkSettings } from '../../avatar-anim/microphone-ik.js';
import { DEFAULT_SIT_CORNER_INSET_PX, SIT_CORNER_CAPTURE_RADIUS_PX,
  getSitCornerInsetsForDisplay, persistSitCornerAssistSettings,
  resolveCornerSitGlobalX, sanitizeSitCornerAssistSettings } from '../../avatar-anim/sit-corner-assist.js';

/** Debug state is sampled on demand; neither publisher retains a model or display. */
function createPublisher({ api, method, snapshot, interval, now }) {
  let lastSent = 0, disposed = false;
  return {
    get disposed() { return disposed; },
    send(force = false) {
      if (disposed) return;
      const target = api();
      if (!target?.[method]) return;
      const at = now();
      if (!force && at - lastSent < interval) return;
      lastSent = at;
      target[method](snapshot());
    },
    dispose() { disposed = true; },
  };
}

export function createMicrophoneCalibration({ read, instances, api, interval, now = () => performance.now() }) {
  function snapshot() {
    const { ik, version, musicPlaying, danceActive } = read();
    const settings = sanitizeMicrophoneIkSettings(ik.settings);
    settings.rightGrip = resolveMicrophoneRightGrip(settings, ik.vrmVersion || version);
    return { enabled: ik.enabled, bound: ik.isBound(), musicPlaying: Boolean(musicPlaying),
      musicDanceActive: danceActive, vrmVersion: ik.vrmVersion || version || 'VRM1', settings };
  }
  const publisher = createPublisher({ api, method: 'sendViewerIkDebugState', snapshot, interval, now });
  function apply(payload) {
    if (publisher.disposed) return;
    const { ik, version } = read();
    let next = { ...ik.settings, ...payload };
    if (payload?.rightGrip) next = mergeMicrophoneRightGripEdit(next, payload.rightGrip, ik.vrmVersion || version || 'VRM1');
    next = persistMicrophoneIkSettings(next);
    ik.setSettings(next);
    // Existing per-avatar controllers share calibration, not their bind state.
    for (const instance of instances()) instance?.microphoneIk?.setSettings(next);
    publisher.send(true);
  }
  return { snapshot, send: publisher.send, apply, dispose: publisher.dispose };
}

export function createSeatCalibration({ settings, displays, overlays, api, interval, now = () => performance.now() }) {
  function snapshot() {
    void displays.refresh();
    const config = sanitizeSitCornerAssistSettings(settings.read());
    const monitors = displays.list().map(display => {
      const insets = getSitCornerInsetsForDisplay(config, display?.id), bounds = display?.bounds;
      return { id: display?.id ?? null, primary: Boolean(display?.primary),
        bounds: bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null,
        leftInsetPx: insets.leftInsetPx, rightInsetPx: insets.rightInsetPx,
        leftAssistGlobalX: resolveCornerSitGlobalX(bounds, 'left', insets.leftInsetPx),
        rightAssistGlobalX: resolveCornerSitGlobalX(bounds, 'right', insets.rightInsetPx) };
    });
    return { overlayEnabled: overlays.read().sitCornerEnabled,
      defaultLeftInsetPx: config.defaultLeftInsetPx, defaultRightInsetPx: config.defaultRightInsetPx,
      captureRadiusPx: SIT_CORNER_CAPTURE_RADIUS_PX, defaultInsetPx: DEFAULT_SIT_CORNER_INSET_PX,
      settings: config, displays: monitors };
  }
  const publisher = createPublisher({ api, method: 'sendViewerSitCornerDebugState', snapshot, interval, now });
  function apply(payload) {
    if (publisher.disposed) return;
    const src = payload && typeof payload === 'object' ? payload : {};
    const next = sanitizeSitCornerAssistSettings(settings.read());
    if (src.defaultLeftInsetPx != null) next.defaultLeftInsetPx = src.defaultLeftInsetPx;
    if (src.defaultRightInsetPx != null) next.defaultRightInsetPx = src.defaultRightInsetPx;
    if (src.byDisplayId && typeof src.byDisplayId === 'object') next.byDisplayId = { ...next.byDisplayId, ...src.byDisplayId };
    if (src.displayId != null) {
      const id = String(src.displayId), previous = next.byDisplayId[id]
        || { leftInsetPx: next.defaultLeftInsetPx, rightInsetPx: next.defaultRightInsetPx };
      next.byDisplayId[id] = { leftInsetPx: src.leftInsetPx != null ? src.leftInsetPx : previous.leftInsetPx,
        rightInsetPx: src.rightInsetPx != null ? src.rightInsetPx : previous.rightInsetPx };
    }
    settings.write(persistSitCornerAssistSettings(next));
    const overlay = overlays.read();
    if (overlay.sitCornerEnabled || overlay.boundsEnabled) overlays.update();
    publisher.send(true);
  }
  return { snapshot, send: publisher.send, apply, dispose: publisher.dispose };
}
