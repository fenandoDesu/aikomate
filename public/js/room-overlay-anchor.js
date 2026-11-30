/** @typedef {{ left: number, top: number, width: number, height: number, right?: number, bottom?: number }} ClientRectLike */

/** @type {null | (() => ClientRectLike | null)} */
let roomRectProvider = null;

/** @type {Set<(reason?: string) => void>} */
const layoutListeners = new Set();

export function registerRoomOverlayProvider(fn) {
  roomRectProvider = typeof fn === "function" ? fn : null;
}

export function notifyRoomOverlayLayoutChanged(reason = "") {
  for (const listener of layoutListeners) {
    try {
      listener(reason);
    } catch {
      /* ignore */
    }
  }
}

export function subscribeRoomOverlayLayout(fn) {
  if (typeof fn !== "function") return () => {};
  layoutListeners.add(fn);
  return () => layoutListeners.delete(fn);
}

function normalizeRect(rect) {
  const left = rect.left ?? 0;
  const top = rect.top ?? 0;
  const width = rect.width ?? 0;
  const height = rect.height ?? 0;
  return {
    left,
    top,
    width,
    height,
    right: rect.right ?? left + width,
    bottom: rect.bottom ?? top + height,
  };
}

export function getRoomOverlayTargetRect() {
  const fromProvider = roomRectProvider?.();
  if (fromProvider?.width > 0 && fromProvider?.height > 0) {
    return normalizeRect(fromProvider);
  }
  const width = Math.max(1, window.innerWidth || 1);
  const height = Math.max(1, window.innerHeight || 1);
  return {
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
  };
}

export function applyRoomBounds(el, rect = getRoomOverlayTargetRect()) {
  if (!el || !rect) return;
  el.style.position = "fixed";
  el.style.left = `${rect.left}px`;
  el.style.top = `${rect.top}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;
  el.style.right = "auto";
  el.style.bottom = "auto";
}

export function applyRoomAnchoredPosition(
  el,
  {
    roomX = 0.5,
    roomY = 0.72,
    anchorX = 0.5,
    anchorY = 1,
    maxWidthPct = 0.92,
    maxWidthPx = 980,
  } = {},
  rect = getRoomOverlayTargetRect(),
) {
  if (!el || !rect) return;
  const maxWidth = Math.min(rect.width * maxWidthPct, maxWidthPx);
  el.style.position = "fixed";
  el.style.left = `${rect.left + rect.width * roomX}px`;
  el.style.top = `${rect.top + rect.height * roomY}px`;
  el.style.width = `${maxWidth}px`;
  el.style.transform = `translate(${-anchorX * 100}%, ${-anchorY * 100}%)`;
  el.style.right = "auto";
  el.style.bottom = "auto";
}

export function clampRoomAnchor(x, y) {
  return {
    x: Math.min(0.95, Math.max(0.05, Number(x) || 0.5)),
    y: Math.min(0.95, Math.max(0.05, Number(y) || 0.72)),
  };
}

export function clientPointToRoomAnchor(clientX, clientY, rect = getRoomOverlayTargetRect()) {
  if (!rect?.width || !rect?.height) return clampRoomAnchor(0.5, 0.72);
  return clampRoomAnchor(
    (clientX - rect.left) / rect.width,
    (clientY - rect.top) / rect.height,
  );
}
