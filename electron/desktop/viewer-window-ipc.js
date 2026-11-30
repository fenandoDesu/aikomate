/** Register through the existing trusted-document IPC gate supplied by main. */
export function registerViewerWindowIpc({ ipc, viewer, tracking, screen }) {
  function getDisplaysSnapshot() {
    const primaryId = screen.getPrimaryDisplay().id;
    return screen.getAllDisplays().map((d) => ({
      id: d.id,
      primary: d.id === primaryId,
      scaleFactor: d.scaleFactor ?? 1,
      bounds: {
        x: d.bounds.x,
        y: d.bounds.y,
        width: d.bounds.width,
        height: d.bounds.height,
      },
      workArea: {
        x: d.workArea.x,
        y: d.workArea.y,
        width: d.workArea.width,
        height: d.workArea.height,
      },
    }));
  }
  ipc.on('get-displays', event => { event.returnValue = getDisplaysSnapshot(); });
  ipc.handle('get-displays-async', getDisplaysSnapshot);
  const owns = event => event.sender === viewer.get()?.webContents;
  const keepDesktopBounds = event => { if (owns(event)) viewer.fit(); };
  const finishLegacyDrag = event => {
    if (!owns(event)) return;
    viewer.fit();
    viewer.get()?.webContents.send('drag-state', false);
  };
  // Legacy window-drag commands keep the overlay pinned. Avatar/panel dragging
  // belongs to the renderer, independently of native window positioning.
  ipc.on('start-drag', finishLegacyDrag);
  ipc.on('end-drag', finishLegacyDrag);
  for (const channel of ['move-drag', 'move-window-by', 'nudge-window-y', 'set-window-position']) {
    ipc.on(channel, keepDesktopBounds);
  }
  ipc.handle('get-window-position', () => viewer.get()?.getPosition() ?? null);
  ipc.on('get-window-bounds', event => { event.returnValue = viewer.get() ? viewer.bounds() : null; });
  ipc.handle('get-window-bounds-async', () => viewer.get() ? viewer.bounds() : null);
  ipc.on('get-global-mouse', event => { event.returnValue = screen.getCursorScreenPoint(); });
  ipc.on('start-global-tracking', event => { if (owns(event)) tracking.start(event.sender); });
  ipc.on('stop-global-tracking', event => tracking.stop(event.sender));
  ipc.on('set-global-tracking-active', (event, active) => {
    if (owns(event)) tracking.setActive(active, event.sender);
  });
  ipc.handle('set-click-lock', (event, locked) => { if (owns(event)) viewer.setClickLock(Boolean(locked)); });
  ipc.on('restart-render-window', event => { if (owns(event)) viewer.restart(); });
  ipc.on('focus', event => { if (owns(event)) viewer.get()?.webContents.send('window-focus'); });
}
