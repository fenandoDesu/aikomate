const live = window => window && !window.isDestroyed();

/** Union display rectangles in Electron DIPs, including monitors left/above primary. */
export function virtualDesktopBounds(displays) {
  const valid = displays.map(display => display?.bounds).filter(bounds => bounds
    && [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)
    && bounds.width > 0 && bounds.height > 0);
  if (!valid.length) return null;
  const x = Math.min(...valid.map(b => b.x)), y = Math.min(...valid.map(b => b.y));
  return { x, y, width: Math.max(...valid.map(b => b.x + b.width)) - x,
    height: Math.max(...valid.map(b => b.y + b.height)) - y };
}

/**
 * Own the transparent desktop-sized viewer and its native event/timer lifetime.
 * Callbacks retain their original window; closing/restarting it cannot affect a
 * replacement. Content bounds define the renderer's coordinate space on every OS.
 */
export function createViewerWindow({ BrowserWindow, screen, platform = process.platform,
  isDev, devUrl, rendererFile, webPreferences, getIcon, onWindow = () => {},
  onCreated = () => {}, onLoaded = () => {}, onConsole = () => {}, onInvalidLaunch = () => {},
  onBeforeRestart = () => {}, setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout,
  logger = console }) {
  let current = null, disposed = false, watching = false, restarting = false;
  let createTimer = null, fallbackTimer = null, restartGeneration = 0;
  const bounds = () => virtualDesktopBounds(screen.getAllDisplays());
  const get = () => !disposed && live(current?.window) ? current.window : null;

  function sendBounds(target = get()?.webContents) {
    const value = bounds();
    if (value && target && !target.isDestroyed()) target.send('window-bounds', value);
  }

  function fit(record = current) {
    if (disposed || !record || record !== current || !live(record.window) || record.fitting) return;
    const value = bounds();
    if (!value) return;
    record.fitting = true;
    try {
      const window = record.window;
      // Unlock outer constraints temporarily so a changed desktop can expand.
      window.setResizable(true);
      window.setMinimumSize(0, 0);
      window.setMaximumSize(100000, 100000);
      window.setBounds(value, false);
      // Windows' invisible frame metrics must not shrink the content rectangle.
      window.setContentBounds(value, false);
      if (platform === 'darwin') window.setPosition(value.x, value.y, false);
      const outer = window.getBounds();
      window.setMinimumSize(outer.width, outer.height);
      window.setMaximumSize(outer.width, outer.height);
      window.setResizable(false);
      window.setMovable(false);
    } finally {
      record.fitting = false;
    }
    sendBounds(record.window.webContents);
  }

  function setClickLock(locked) {
    const window = get();
    if (!window) return;
    if (locked) window.setIgnoreMouseEvents(false);
    else window.setIgnoreMouseEvents(true, { forward: true });
  }

  function finishRestart() {
    if (fallbackTimer !== null) clearTimeoutFn(fallbackTimer);
    fallbackTimer = null;
    restarting = false;
  }

  function listen(record, emitter, event, callback, once = false) {
    emitter[once ? 'once' : 'on'](event, callback);
    record.listeners.push(() => emitter.removeListener(event, callback));
  }

  function detach(record) { for (const remove of record.listeners.splice(0)) remove(); }

  function create() {
    if (disposed) return null;
    if (get()) return get();
    if (isDev && (typeof devUrl !== 'string' || !devUrl)) {
      logger.error('[app] APP_UI_URL is not set. In development, run `npm start` so the Vite URL is passed to Electron.');
      onInvalidLaunch();
      return null;
    }
    const window = new BrowserWindow({ width: 100, height: 100, x: 0, y: 0,
      frame: false, transparent: true, resizable: false, movable: false,
      maximizable: false, fullscreenable: false, hasShadow: false, alwaysOnTop: true,
      skipTaskbar: true, focusable: true, enableLargerThanScreen: platform === 'darwin',
      icon: getIcon(), webPreferences });
    const record = { window, fitting: false, listeners: [] };
    current = record;
    onWindow(window);
    listen(record, window, 'will-resize', event => { event.preventDefault(); fit(record); });
    listen(record, window, 'resize', () => fit(record));
    listen(record, window, 'ready-to-show', () => fit(record), true);
    listen(record, window, 'closed', () => {
      detach(record);
      if (current !== record) return;
      if (restarting && !record.restartClose) {
        restartGeneration++;
        if (createTimer !== null) clearTimeoutFn(createTimer);
        createTimer = null;
        finishRestart();
      }
      current = null;
      onWindow(null);
    });
    listen(record, window.webContents, 'did-finish-load', () => {
      if (disposed || current !== record) return;
      sendBounds(window.webContents);
      onLoaded(window);
      if (current === record && restarting) finishRestart();
    });
    listen(record, window.webContents, 'did-fail-load', (_event, code, description) => {
      logger.error('DID FAIL LOAD:', code, description);
    });
    listen(record, window.webContents, 'render-process-gone', (_event, details) => {
      logger.error('RENDERER CRASHED:', details);
    });
    listen(record, window.webContents, 'console-message', (_event, _level, message) => {
      logger.log('RENDERER:', message);
      onConsole(message);
    });
    fit(record);
    window.setAlwaysOnTop(true, 'screen-saver');
    setClickLock(false);
    onCreated(window);
    if (isDev) window.loadURL(devUrl);
    else window.loadFile(rendererFile);
    return window;
  }

  function restart() {
    const window = get();
    if (!window || restarting) return;
    onBeforeRestart();
    restarting = true;
    const version = ++restartGeneration;
    // Mark the intentional close before Electron emits window-all-closed.
    current.restartClose = true;
    window.destroy();
    createTimer = setTimeoutFn(() => {
      if (disposed || version !== restartGeneration) return;
      createTimer = null;
      fallbackTimer = setTimeoutFn(() => {
        if (!disposed && version === restartGeneration) finishRestart();
      }, 5000);
      create();
    }, 0);
  }

  const displayChanged = () => fit();
  function watchDisplays() {
    if (disposed || watching) return;
    watching = true;
    for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(event, displayChanged);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    restartGeneration++;
    if (createTimer !== null) clearTimeoutFn(createTimer);
    createTimer = null;
    finishRestart();
    if (watching) for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) screen.removeListener(event, displayChanged);
    watching = false;
    if (current) detach(current);
    current = null;
    onWindow(null);
  }

  return { get, create, fit: () => fit(), bounds, sendBounds, setClickLock, restart,
    watchDisplays, dispose, isRestarting: () => restarting };
}
