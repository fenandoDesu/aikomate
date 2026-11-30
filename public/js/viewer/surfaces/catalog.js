const number = value => typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
const list = value => Array.isArray(value) ? value : [];

/** Shared desktop-surface cache; frame updates consume snapshots instead of querying the OS. */
export function createSurfaceCatalog({
  getApi, getDisplays, setDisplays, getPrimaryDisplay, getWindowBounds,
  platform = globalThis.navigator?.platform || '', now = () => performance.now(), logger = console,
  fallbackDockHeightPx = /mac|darwin/i.test(platform) ? 80 : 48,
  stabilizationPx = 10, emptyWindowGraceMs = 450, retainedTopTolerancePx = 48, retainedXTolerancePx = 48,
}) {
  let taskbars = [], windowTops = [];
  let lastNonEmptyWindowsAt = -Infinity;
  let pending = null, queued = false, bootstrapped = false, disposed = false;
  const stableTopByDisplay = new Map();

  function accept(nextTaskbars, nextTops) {
    if (disposed) return;
    taskbars = list(nextTaskbars); windowTops = list(nextTops);
    if (windowTops.length) lastNonEmptyWindowsAt = now();
  }

  function refresh() {
    if (disposed) return Promise.resolve();
    const api = getApi();
    if (!api) return Promise.resolve();
    if (pending) { queued = true; return pending; }
    if (typeof api.getTaskbarsAsync !== 'function' || typeof api.getWindowTopsAsync !== 'function') {
      try { accept(api.getTaskbars?.() || [], api.getWindowTops?.() || []); }
      catch (error) { logger.warn('[surfaces] synchronous cache refresh failed:', error?.message || String(error)); }
      return Promise.resolve();
    }
    // Start inside the chain: a synchronous adapter throw must release the in-flight latch too.
    pending = Promise.resolve().then(() => Promise.all([api.getTaskbarsAsync(), api.getWindowTopsAsync()]))
      .then(([bars, tops]) => accept(bars, tops))
      .catch(error => { if (!disposed) logger.warn('[surfaces] refresh failed:', error?.message || String(error)); })
      .finally(() => {
        pending = null;
        if (queued && !disposed) { queued = false; void refresh(); }
      });
    return pending;
  }

  function bootstrap() {
    if (bootstrapped || disposed) return;
    const api = getApi();
    if (!api) return;
    bootstrapped = true;
    try { if (!taskbars.length && api.getTaskbars) taskbars = list(api.getTaskbars()); }
    catch (error) { logger.warn('[surfaces] taskbar bootstrap failed:', error?.message || String(error)); }
    try {
      if (!list(getDisplays()).length && api.getDisplays) {
        const displays = list(api.getDisplays());
        if (displays.length) setDisplays(displays);
      }
    } catch (error) { logger.warn('[surfaces] display bootstrap failed:', error?.message || String(error)); }
  }

  function stableTop(displayId, topY) {
    const key = displayId == null ? 'default' : String(displayId);
    const previous = stableTopByDisplay.get(key);
    if (!Number.isFinite(previous) || Math.abs(previous - topY) >= stabilizationPx) {
      stableTopByDisplay.set(key, topY); return topY;
    }
    return previous;
  }

  function syntheticDock(displayId, bounds) {
    const { x, y, width, height } = bounds || {};
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height < fallbackDockHeightPx + 8) return null;
    return { type: 'taskbar', side: 'bottom', displayId,
      topY: stableTop(displayId, y + height - fallbackDockHeightPx), leftX: x, rightX: x + width };
  }

  function surfaces() {
    if (disposed) return [];
    bootstrap();
    const result = [];
    for (const window of windowTops) {
      const title = typeof window?.title === 'string' ? window.title.trim() : '';
      const [width, height, topY, leftX, rightX] = [window?.width, window?.height, window?.top, window?.left, window?.right].map(number);
      if (!title || /^Window \d+$/i.test(title) || ![width, height, topY, leftX, rightX].every(Number.isFinite)) continue;
      if (width < 120 || height < 60 || rightX <= leftX) continue;
      result.push({ type: 'window', title: window.title, displayId: window.displayId, topY, leftX, rightX });
    }
    const primary = getPrimaryDisplay();
    for (const bar of taskbars) {
      const areas = list(bar?.taskbars).length ? bar.taskbars : bar?.taskbar ? [bar.taskbar] : [];
      for (const area of areas) {
        if (area?.side !== 'bottom' || !area.rect) continue;
        const [leftX, topY, width] = [area.rect.x, area.rect.y, area.rect.width].map(number);
        if (![leftX, topY, width].every(Number.isFinite) || width <= 0) continue;
        const displayId = bar.displayId ?? primary?.id ?? null;
        result.push({ type: 'taskbar', side: 'bottom', displayId, topY: stableTop(displayId, topY), leftX, rightX: leftX + width });
      }
    }
    const displays = list(getDisplays()).length ? getDisplays() : primary ? [primary] : [];
    for (const display of displays) {
      if (result.some(surface => surface.type === 'taskbar' && String(surface.displayId) === String(display.id))) continue;
      const dock = syntheticDock(display.id, display.bounds);
      if (dock) result.push(dock);
    }
    if (!result.some(surface => surface.type === 'taskbar')) {
      const dock = syntheticDock(primary?.id ?? null, getWindowBounds());
      if (dock) result.push(dock);
    }
    return result;
  }

  function resolve(surface) {
    if (!surface || disposed) return null;
    const current = surfaces();
    // Window enumeration may briefly be empty while taskbars remain available.
    // Track the window snapshot separately so a real closure still expires the grace period.
    if (surface.type === 'window' && !windowTops.length && now() - lastNonEmptyWindowsAt < emptyWindowGraceMs) return surface;
    for (const candidate of current) {
      if (candidate.type !== surface.type) continue;
      if (surface.displayId != null && candidate.displayId != null && String(surface.displayId) !== String(candidate.displayId)) continue;
      if (surface.type === 'taskbar') {
        if (candidate.side === surface.side) return candidate;
        continue;
      }
      if (candidate.title !== surface.title) continue;
      if (Math.abs(candidate.topY - number(surface.topY)) > retainedTopTolerancePx) continue;
      if (Math.abs(candidate.leftX - number(surface.leftX)) > retainedXTolerancePx) continue;
      if (Math.abs(candidate.rightX - number(surface.rightX)) > retainedXTolerancePx) continue;
      return candidate;
    }
    return null;
  }

  return { refresh, list: surfaces, resolve, dispose: () => { disposed = true; queued = false; stableTopByDisplay.clear(); } };
}

/** A window spanning monitors supports each actual desktop segment it intersects. */
export function doesSurfaceOverlapDisplay(surface, display) {
  const bounds = display?.bounds;
  if (!surface || !bounds) return false;
  const [top, left, right] = [surface.topY, surface.leftX, surface.rightX].map(number);
  if (![top, left, right].every(Number.isFinite)) return false;
  return top >= bounds.y && top < bounds.y + bounds.height && right > bounds.x && left < bounds.x + bounds.width;
}
