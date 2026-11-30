import { releaseVrmaAction } from './clip-playback.js';

/** Each delayed release owns its timer and captured action, independent of viewer binding. */
export function createVrmaActionReleases({ isRetained, setTimer = setTimeout, clearTimer = clearTimeout, logger = console }) {
  const pending = new Map();
  let disposed = false;
  function forget(record) {
    if (pending.get(record.action) !== record) return;
    pending.delete(record.action);
    if (record.timer !== null) clearTimer(record.timer);
    record.timer = null;
  }
  function release(action) {
    try { releaseVrmaAction(action); }
    catch (error) { logger.warn('[vrma] action release failed:', error?.message || error); }
  }
  function schedule(action, seconds, owner, { settleMs = 48, cancelOnIncoming = true } = {}) {
    if (!action || disposed) return;
    const old = pending.get(action);
    if (old) forget(old);
    if (!(seconds > 0) || !Number.isFinite(seconds)) { release(action); return; }
    const record = { action, owner, cancelOnIncoming, timer: null };
    pending.set(action, record);
    record.timer = setTimer(() => {
      if (pending.get(action) !== record) return;
      forget(record);
      if (!isRetained(owner, action)) release(action);
    }, seconds * 1000 + Math.max(0, Number(settleMs) || 0));
  }
  function cancelOwner(owner, { incoming = false } = {}) {
    for (const record of [...pending.values()]) {
      if (record.owner !== owner && !(typeof owner === 'string' && record.owner?.id === owner)) continue;
      if (incoming && !record.cancelOnIncoming) continue;
      forget(record);
      release(record.action);
    }
  }
  function dispose() {
    disposed = true;
    for (const record of [...pending.values()]) { forget(record); release(record.action); }
  }
  return { schedule, cancelOwner, dispose, get size() { return pending.size; } };
}
