const OPEN_OVERLAYS = '.avatar-island-home-voices-overlay:not(.is-hidden),'
  + '.avatar-island-home-store-catalog-overlay:not(.is-hidden),'
  + '.avatar-island-home-store-image-preview:not(.is-hidden),'
  + '.avatar-island-home-avatars-list__dropdown.is-open,'
  + '.avatar-island-home-select-picker__menu.is-open';
const UI_TARGETS = '.avatar-island-sub-panel,.avatar-island-home-fab,.avatar-island-home-drop-zone,'
  + '.avatar-island-home-voices-overlay,.avatar-island-home-store-catalog-overlay,'
  + '.avatar-island-home-store-image-preview,.avatar-island-home-avatars-list__dropdown,'
  + '.avatar-island-home-select-picker__menu,.island-tour';

/** Query current Home DOM: portals/menus may change without a viewer frame. */
export function createHomeHitTest({ parent, canvasRect, panelTarget, dropVisible,
  visible, dragging, mode, toWindowPoint }) {
  function nodes() {
    const root = parent();
    if (!root) return [];
    const hits = [...root.querySelectorAll('.avatar-island-sub-panel.is-open'),
      ...root.querySelectorAll('.avatar-island-sub-panel.is-open .avatar-island-sub__shell'),
      ...root.querySelectorAll('.avatar-island-home-fab.is-visible'), ...root.querySelectorAll(OPEN_OVERLAYS)];
    if (dropVisible()) {
      const drop = root.querySelector('.avatar-island-home-drop-zone.is-visible');
      if (drop) hits.push(drop);
    }
    return hits;
  }

  function event(event) {
    if (!event) return false;
    return Boolean(panelTarget(event.target) || event.target?.closest?.(UI_TARGETS));
  }

  function point(event) {
    if (panelTarget(event?.target)) return true;
    const canvas = canvasRect();
    if (!canvas) return false;
    const x = (event?.clientX ?? 0) - canvas.left, y = (event?.clientY ?? 0) - canvas.top;
    return nodes().some(node => {
      const rect = node.getBoundingClientRect();
      const left = rect.left - canvas.left, top = rect.top - canvas.top;
      return x >= left && x <= left + rect.width && y >= top && y <= top + rect.height;
    });
  }

  function hover(mouse, bounds) {
    if (!visible()) return false;
    if (dragging()) return true;
    const point = toWindowPoint(mouse, bounds);
    if (!point) return false;
    const fabPad = mode() === 'shrunk' ? 28 : 0;
    return nodes().some(node => {
      const rect = node.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return false;
      const pad = node.classList?.contains('avatar-island-home-fab') ? fabPad : 0;
      return point.x >= rect.left - pad && point.x <= rect.right + pad
        && point.y >= rect.top - pad && point.y <= rect.bottom + pad;
    });
  }

  return { event, point, hover };
}

/** Context-menu focus and Home visibility policy; owns only its two DOM listeners. */
export function bindHomeContextMenu({ document, window, overHome, pick, focus, tutorial, home }) {
  let disposed = false;
  function menu(event) {
    if (disposed) return;
    event.preventDefault();
    if (overHome(event)) return;
    const hit = pick(event);
    if (hit?.id) focus(hit.id);
    // During the tour, right-click may open Home but must not close it.
    if (tutorial()) {
      if (!home.visible()) home.open({ centered: true });
      return;
    }
    home.toggle();
  }
  const prevent = event => { if (!disposed) event.preventDefault(); };
  document.addEventListener('contextmenu', menu);
  window.addEventListener('contextmenu', prevent);
  return { dispose() {
    if (disposed) return;
    disposed = true;
    document.removeEventListener('contextmenu', menu);
    window.removeEventListener('contextmenu', prevent);
  } };
}
