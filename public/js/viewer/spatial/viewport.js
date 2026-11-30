const alwaysAccept = () => true;

/** Electron uses desktop DIPs; the renderer uses the live canvas CSS rectangle. */
export function hasUsableWindowBounds(bounds) {
  return [bounds?.x, bounds?.y, bounds?.width, bounds?.height].every(Number.isFinite)
    && bounds.width > 0 && bounds.height > 0;
}

export function createViewportState({ getElement, getFrame, getApi, getWindow = () => globalThis.window,
  onBoundsChanged = () => {}, now = () => performance.now(), rectMaxAgeMs = 16, boundsRefreshMs = 1200 }) {
  let bounds = null, revision = 0, disposed = false;
  let rect = null, rectFrame = -1, rectAt = -Infinity;
  let refreshedAt = -Infinity, refresh = null, refreshGuards = null;
  function invalidateRect() { rect = null; }
  function setBounds(next) {
    if (disposed || !hasUsableWindowBounds(next)) return false;
    bounds = Object.freeze({ x: next.x, y: next.y, width: next.width, height: next.height });
    revision++; invalidateRect(); onBoundsChanged(bounds);
    return true;
  }
  function fallbackBounds() {
    const window = getWindow();
    return { x: window?.screenX ?? window?.screenLeft ?? 0, y: window?.screenY ?? window?.screenTop ?? 0,
      width: Math.max(1, window?.outerWidth || window?.innerWidth || 1),
      height: Math.max(1, window?.outerHeight || window?.innerHeight || 1) };
  }
  function requestBounds(api, immediate = false, isCurrent = alwaysAccept) {
    refreshedAt = now();
    const requestedRevision = revision;
    const guards = new Set([isCurrent]);
    refreshGuards = guards;
    let pending;
    try { pending = immediate ? api.getInitialWindowBounds() : Promise.resolve().then(() => api.getInitialWindowBounds()); }
    catch { refreshGuards = null; return Promise.resolve(); }
    // Both startup and frame refreshes share authority: a pushed move wins.
    refresh = Promise.resolve(pending)
      .then(next => { if (!disposed && revision === requestedRevision && [...guards].some(current => current())) setBounds(next); })
      .catch(() => {}).finally(() => { refresh = null; refreshGuards = null; });
    return refresh;
  }
  function initializeBounds(isCurrent = alwaysAccept) {
    if (disposed) return Promise.resolve();
    if (refresh) { refreshGuards.add(isCurrent); return refresh; }
    const api = getApi();
    return api?.getInitialWindowBounds ? requestBounds(api, true, isCurrent) : Promise.resolve();
  }
  function getBounds(force = false) {
    const api = getApi();
    if (!disposed && force && refresh) refreshGuards.add(alwaysAccept);
    if (!disposed && force && !refresh && api?.getInitialWindowBounds && now() - refreshedAt > boundsRefreshMs) {
      void requestBounds(api);
    }
    return bounds || fallbackBounds();
  }
  function getCanvasRect(force = false) {
    const time = now(), frame = getFrame();
    if (force || !rect || frame !== rectFrame || time - rectAt > rectMaxAgeMs) {
      const current = getElement().getBoundingClientRect();
      rect = Object.freeze({ left: current.left, top: current.top, width: current.width, height: current.height,
        right: current.right ?? current.left + current.width, bottom: current.bottom ?? current.top + current.height });
      rectAt = time; rectFrame = frame;
    }
    return rect;
  }
  function toClient(x, y, desktop = getBounds()) {
    const canvas = getCanvasRect();
    if (!hasUsableWindowBounds(desktop) || !(canvas.width > 0) || !(canvas.height > 0) || ![x, y].every(Number.isFinite)) return null;
    return { x: canvas.left + (x - desktop.x) * canvas.width / desktop.width,
      y: canvas.top + (y - desktop.y) * canvas.height / desktop.height };
  }
  function toGlobal(x, y, desktop = getBounds()) {
    const canvas = getCanvasRect();
    if (!hasUsableWindowBounds(desktop) || !(canvas.width > 0) || !(canvas.height > 0) || ![x, y].every(Number.isFinite)) return null;
    return { x: desktop.x + (x - canvas.left) * desktop.width / canvas.width,
      y: desktop.y + (y - canvas.top) * desktop.height / canvas.height };
  }
  function getDisplayRect(display, { snapToCanvas = false } = {}) {
    if (!display?.bounds) return null;
    const canvas = getCanvasRect();
    if (snapToCanvas && canvas.width > 0 && canvas.height > 0) return { ...canvas };
    const first = toClient(display.bounds.x, display.bounds.y);
    const last = toClient(display.bounds.x + display.bounds.width, display.bounds.y + display.bounds.height);
    return first && last ? { left: first.x, top: first.y, right: last.x, bottom: last.y,
      width: last.x - first.x, height: last.y - first.y } : null;
  }
  return { initializeBounds, getBounds, setBounds, getCanvasRect, invalidateRect, toClient, toGlobal, getDisplayRect,
    dispose() { disposed = true; revision++; } };
}
