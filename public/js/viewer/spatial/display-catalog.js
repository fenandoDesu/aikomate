import { hasUsableWindowBounds } from './viewport.js';

/** Squared distance to the closest point on a display, including bezel gaps. */
export function displayEdgeDistanceSquared(display, x, y) {
  const bounds = display?.bounds;
  if (!hasUsableWindowBounds(bounds)) return Infinity;
  const edgeX = Math.max(bounds.x, Math.min(x, bounds.x + bounds.width));
  const edgeY = Math.max(bounds.y, Math.min(y, bounds.y + bounds.height));
  return (x - edgeX) ** 2 + (y - edgeY) ** 2;
}

/** Desktop snapshots and point selection; asynchronous replies cannot undo newer input. */
export function createDisplayCatalog({ getApi, onChanged = () => {}, now = () => performance.now(),
  ttlMs = 4000, gapTiePx = 24 }) {
  let displays = [], acceptedAt = -Infinity, revision = 0, pending = null, disposed = false;

  function accept(list) {
    if (disposed || !Array.isArray(list)) return false;
    const valid = list.filter(display => display?.id != null && hasUsableWindowBounds(display.bounds));
    // Enumeration can be temporarily unavailable. Retain the last usable layout.
    if (!valid.length) return false;
    displays = valid.map(display => Object.freeze({ ...display, bounds: Object.freeze({ ...display.bounds }) }));
    acceptedAt = now();
    revision++;
    onChanged();
    return true;
  }

  function refresh(force = false) {
    if (disposed) return Promise.resolve(displays.slice());
    if (!force && displays.length && now() - acceptedAt < ttlMs) return Promise.resolve(displays.slice());
    if (pending) return pending;
    const requestedRevision = revision;
    // Enter the promise chain before calling the bridge so synchronous throws
    // release the same pending latch as rejected IPC requests.
    const request = Promise.resolve().then(() => disposed ? undefined : getApi()?.getDisplaysAsync?.())
      .then(list => { if (!disposed && revision === requestedRevision) accept(list); })
      .catch(() => {})
      .then(() => displays.slice())
      .finally(() => { if (pending === request) pending = null; });
    pending = request;
    return request;
  }

  const primary = () => displays.find(display => display.primary) || displays[0] || null;
  const byId = id => id == null ? null : displays.find(display => display.id === id) || null;

  function containing(x, y) {
    if (![x, y].every(Number.isFinite)) return null;
    return displays.find(({ bounds: b }) => x >= b.x && x < b.x + b.width
      && y >= b.y && y < b.y + b.height) || null;
  }

  function nearest(x, y, { preferDisplayId = null } = {}) {
    if (![x, y].every(Number.isFinite)) return null;
    const inside = containing(x, y);
    if (inside) return inside;
    let selected = null, bestDistance = Infinity, secondDistance = Infinity;
    for (const display of displays) {
      const distance = displayEdgeDistanceSquared(display, x, y);
      if (distance < bestDistance) {
        secondDistance = bestDistance;
        bestDistance = distance;
        selected = display;
      } else if (distance < secondDistance) {
        secondDistance = distance;
      }
    }
    if (!selected) return primary();
    // Preserve a stable room near the middle of a bezel instead of oscillating.
    if (secondDistance - bestDistance <= gapTiePx * gapTiePx) {
      return byId(preferDisplayId) || primary() || selected;
    }
    return selected;
  }

  return { accept, refresh, primary, byId, containing, nearest,
    list: () => displays.slice(), isMultiMonitor: () => displays.length > 1,
    dispose() { disposed = true; revision++; },
  };
}
