/** A room follows the avatar root on arrival and explicit drag release only. */
export function createAvatarRooms({ displays, viewport, projectRoot, createRuntime,
  getInstances, getFocused, getElement, snapSingleDisplayToCanvas = false }) {
  function displayRect(display) {
    return viewport.getDisplayRect(display, {
      snapToCanvas: snapSingleDisplayToCanvas && !displays.isMultiMonitor(),
    });
  }

  function assign(instance, { force = false } = {}) {
    if (!displays.isMultiMonitor() || !instance?.vrm?.scene) return null;
    if (!instance.runtime) instance.runtime = createRuntime();
    const previous = displays.byId(instance.runtime.homeDisplayId);
    if (!force && previous) return previous;
    const root = projectRoot(instance, viewport.getBounds(true));
    // Dropping in a bezel keeps the previous room. Ordinary initial assignment
    // may use the nearest display, with the same stable tie-break as the catalog.
    const display = root
      ? (force ? displays.containing(root.x, root.y) || previous
        : displays.nearest(root.x, root.y, { preferDisplayId: instance.runtime.homeDisplayId }))
      : previous || displays.primary();
    if (display) instance.runtime.homeDisplayId = display.id;
    return display;
  }

  function forAvatar(instance) {
    if (!displays.isMultiMonitor()) return null;
    return assign(instance) || displays.primary();
  }

  function atRoot(instance) {
    if (!displays.isMultiMonitor() || !instance?.vrm?.scene) return null;
    return assign(instance) || displays.primary();
  }

  function assignAll() {
    if (!displays.isMultiMonitor()) return;
    for (const instance of getInstances()) {
      if (instance?.vrm?.scene) assign(instance);
    }
  }

  function clientRect(instance) {
    if (!displays.isMultiMonitor()) return getElement()?.getBoundingClientRect?.() || null;
    const display = forAvatar(instance || getFocused());
    return display ? displayRect(display) : getElement()?.getBoundingClientRect?.();
  }

  function focusedRect() {
    const display = displays.isMultiMonitor() ? forAvatar(getFocused()) || displays.primary() : null;
    return display ? displayRect(display) : viewport.getCanvasRect();
  }

  function center(instance) {
    const display = atRoot(instance);
    const rect = display ? displayRect(display) : clientRect(instance);
    if (!rect?.width || !rect?.height) return null;
    return { screenX: rect.left + rect.width * 0.5, screenY: rect.top + rect.height * 0.55, rect, display };
  }

  return { displayRect, assign, forAvatar, atRoot, assignAll, clientRect, focusedRect, center };
}
