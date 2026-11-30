import { readConfigAvatarPosition } from './placement.js';

/** Identity/layout inputs; appearance and statistics still refresh on an echo. */
export function avatarRosterFingerprint(roster, focusedId) {
  return JSON.stringify([focusedId || null, ...roster.filter(entry => entry?.id).map(entry => [
    entry.id, entry.onScene !== false, String(entry.avatarPath || '').trim(),
    String(entry.name || ''), Number(entry.worldX) || 0, Number(entry.worldZ) || 0,
    readConfigAvatarPosition(entry),
  ])]);
}

/**
 * Owns one serialized roster drain. Requests may arrive before the viewer has
 * finished evaluating or while GLTF loading yields; only the latest may finish
 * layout, focus and persistence. Model parsing itself is not cancellable.
 */
export function createAvatarRosterSync({ instances, refreshDisplays,
  models, appearance, placement, selection, config, onReady, onJoined, logger = console }) {
  let ready = false, disposed = false, queued = null, draining = null, revision = 0;
  let fingerprint = '', completed = instances.size > 0;
  const staged = new Map(), joined = new Set();
  const pathFor = entry => String(entry.avatarPath || '').trim();
  const current = request => !disposed && request.revision === revision;

  function discardStaged(id) {
    const pending = staged.get(id);
    staged.delete(id);
    if (pending) models.dispose(pending.instance);
  }

  function retainPending(entry, instance) {
    const next = queued?.roster.find(candidate => candidate.id === entry.id && candidate.onScene !== false);
    if (!disposed && next && pathFor(next) === pathFor(entry)) {
      // Repository preparation attaches the parsed scene. Keep obsolete work
      // invisible until the newest request applies its layout and appearance.
      if (instance.vrm?.scene) instance.vrm.scene.visible = false;
      discardStaged(entry.id);
      staged.set(entry.id, { path: pathFor(entry), instance });
    } else models.dispose(instance);
  }

  function placeJoined(list, secondaries) {
    for (const id of joined) {
      const instance = instances.get(id);
      if (!instance?.vrm?.scene) continue;
      const entry = list.find(candidate => candidate.id === id);
      const position = placement.spawn({
        slotIndex: secondaries.findIndex(candidate => candidate.id === id),
        slotTotal: Math.max(1, secondaries.length), instance,
      });
      instance.hasBeenLaidOut = false;
      placement.apply(instance, position, { respectEntry: true });
      entry.position = { x: position.x, y: position.y, z: position.z };
      instance.lastAppliedConfigPosition = { ...entry.position };
    }
  }

  function bindFocus(focusId) {
    const state = selection.read();
    // A group speaker owns animation binding while hub focus still owns slots.
    const bindId = state.performerId && instances.has(state.performerId) ? state.performerId : focusId;
    const instance = instances.get(bindId);
    if (instance) {
      if (state.id !== bindId || state.model !== instance.vrm) {
        selection.bind(instance, { resetPosition: false, playEntry: state.lastFocusedId === null && !state.performerId });
        if (focusId) selection.loadStats(focusId);
      } else appearance.show(instance);
    } else if (state.model) selection.unbind();
    selection.setFocus(focusId);
  }

  async function reconcile(request) {
    await refreshDisplays();
    if (!current(request)) return;
    const { roster, focusedId } = request;
    const nextFingerprint = avatarRosterFingerprint(roster, focusedId);
    if (nextFingerprint === fingerprint && instances.size > 0) {
      appearance.refresh(roster);
      return;
    }
    // A superseded pass may already have published some models. Invalidate the
    // echo shortcut until this entire roster has completed reconciliation.
    fingerprint = '';
    const list = roster.filter(entry => entry.onScene !== false);
    const focusId = list.some(entry => entry.id === focusedId) ? focusedId : list[0]?.id || null;
    const desired = new Map(list.map(entry => [entry.id, pathFor(entry)]));
    for (const [id, pending] of staged) {
      if (desired.get(id) !== pending.path) discardStaged(id);
    }
    for (const id of instances.keys()) {
      if (!desired.has(id)) { models.replace(id, null); joined.delete(id); }
    }
    const secondaries = list.filter(entry => entry.id !== focusId);
    for (const entry of list) {
      const existing = instances.get(entry.id);
      if (existing && existing.avatarPath === pathFor(entry) && existing.vrm?.scene) {
        discardStaged(entry.id);
        appearance.show(existing);
        appearance.apply(existing, entry);
        continue;
      }
      const pending = staged.get(entry.id);
      staged.delete(entry.id);
      const instance = pending?.instance || await models.load(entry, {
        isFocused: entry.id === focusId,
        secondaryIndex: Math.max(0, secondaries.findIndex(candidate => candidate.id === entry.id)),
        secondaryTotal: Math.max(1, secondaries.length),
      });
      if (!current(request)) {
        if (instance) retainPending(entry, instance);
        return;
      }
      // Keep the previous model visible until its replacement has loaded.
      if (instance) {
        models.replace(entry.id, instance);
        appearance.show(instance);
        appearance.apply(instance, entry);
        if (completed && !existing) joined.add(entry.id);
      }
    }
    placement.layout(list, focusId);
    placeJoined(list, secondaries);
    if (joined.size) {
      const next = roster.map(entry => {
        const instance = joined.has(entry.id) && instances.get(entry.id);
        return instance?.vrm?.scene ? { ...entry, position: {
          x: instance.offsetX, y: instance.offsetY, z: instance.offsetZ,
        } } : entry;
      });
      config.remember(next);
      try { config.persist(next); } catch (error) { logger.warn('[multi-avatar] position persistence failed:', error); }
    }
    bindFocus(focusId);
    appearance.refresh(list);
    fingerprint = list.every(entry => {
      const instance = instances.get(entry.id);
      return instance?.vrm?.scene && instance.avatarPath === pathFor(entry);
    }) ? nextFingerprint : ''; // Retry unavailable models on the next config update.
    completed = true;
    const notifications = [...joined];
    joined.clear();
    for (const id of notifications) {
      try { onJoined(id); } catch (error) { logger.warn('[multi-avatar] join notification failed:', error); }
    }
  }

  function drain() {
    if (!ready || disposed) return Promise.resolve();
    if (draining) return draining;
    // Publish ownership before any callback can throw or reenter request().
    draining = Promise.resolve().then(async () => {
      try {
        while (queued && !disposed) {
          const request = queued;
          queued = null;
          try { await reconcile(request); }
          catch (error) {
            fingerprint = '';
            logger.error('[multi-avatar] failed to restore avatar scene:', error);
          }
        }
      } finally { draining = null; }
    });
    return draining;
  }

  return {
    request(roster, focusedId) {
      if (disposed) return Promise.resolve();
      // IPC configs are plain data. Detach nested positions from later edits.
      const snapshot = structuredClone(Array.isArray(roster) ? roster.filter(entry => entry?.id) : []);
      queued = { roster: snapshot, focusedId: focusedId || null, revision: ++revision };
      // Frames may persist positions while display refresh/model loading yields.
      // Their roster must already include accepted additions and hidden entries.
      config.remember(snapshot);
      return drain();
    },
    start() {
      if (ready || disposed) return drain();
      ready = true;
      onReady(); // Empty-scene input must run before the first model finishes.
      return drain();
    },
    dispose() {
      disposed = true;
      revision++;
      queued = null;
      for (const id of staged.keys()) discardStaged(id);
      joined.clear();
    },
  };
}
