/** Native cursor/window subscriptions and the renderer's tracking lease.
 * Coordinate calibration and frame scheduling remain with pointerTracking;
 * initial/streamed bounds share the viewport owner's revision guard.
 */
export function createNativeTracking({ api, displays, initialBounds, bounds, mouse, logger = console }) {
  let bound = false, disposed = false, epoch = 0;
  const cleanups = [];

  function detach() {
    for (const cleanup of cleanups.splice(0)) {
      try { cleanup(); } catch (error) { logger.warn('[native-tracking] cleanup failed:', error); }
    }
  }

  function bind() {
    if (bound || disposed) return;
    const bridge = api();
    if (!bridge || disposed) return;
    bound = true;
    const token = ++epoch, current = () => bound && !disposed && token === epoch;
    try {
      try {
        const list = bridge.getDisplays?.();
        if (Array.isArray(list) && list.length) displays.accept(list);
      } catch { /* Async refresh can recover a temporarily unavailable sync catalog. */ }
      if (!current()) return;
      const refreshing = displays.refresh(true);
      if (refreshing?.catch) void refreshing.catch(error => {
        if (current()) logger.warn('[native-tracking] display refresh failed:', error);
      });
      if (!current()) return;
      const offBounds = bridge.onWindowBounds?.(value => { if (current()) bounds(value); });
      if (typeof offBounds === 'function') cleanups.push(offBounds);
      if (!current()) { detach(); return; }
      const initial = initialBounds(current);
      if (initial?.catch) void initial.catch(() => {});
      if (!current()) return;
      // Retire a partially established lease as well if later setup throws.
      cleanups.push(() => bridge.stopGlobalTracking?.());
      bridge.startGlobalTracking();
      if (!current()) return;
      const offMouse = bridge.onGlobalMouse(value => { if (current()) mouse(value); });
      if (typeof offMouse === 'function') cleanups.push(offMouse);
      if (!current()) detach();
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
