import { prepareVrmaPlaybackClip, startVrmaMixerAction, releaseVrmaAction } from './clip-playback.js';
import { createVrmaActionReleases } from './action-release.js';

/** Owns asynchronous requests, mixer listeners, cutoffs and deferred starts per model/session. */
export function createVrmaPlayer({
  getPublishedInstance, withInstance, loadClip, getAction, setAction, getOverlay, setOverlay,
  prepareIncoming, onPrepared, onActivated, onCompleted, refreshOriginals, shouldStartImmediately,
  requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  setTimer = setTimeout, clearTimer = clearTimeout, logger = console,
}) {
  const epochs = new Map();
  const primary = new WeakMap();
  const overlays = new WeakMap();
  const records = new Set();
  const invalidating = new Set();
  let disposed = false;
  let nextRequestId = 0;
  const epoch = id => epochs.get(id) || 0;
  const bump = id => { if (!id) return 0; const next = epoch(id) + 1; epochs.set(id, next); return next; };
  const published = record => getPublishedInstance(record.instance.id) === record.instance
    && record.instance.vrm === record.model && record.instance.mixer === record.mixer;
  const slot = record => record.overlay ? overlays.get(record.session) : primary.get(record.instance);
  const current = (record, checkEpoch = true, checkSession = true) => !disposed && slot(record) === record && published(record)
    && (!checkEpoch || epoch(record.instance.id) === record.epoch)
    && (!checkSession || !record.session || getOverlay(record.instance.id) === record.session);
  const notify = (record, callback, value) => callback && withInstance(record.instance, () => callback(value));
  const fades = createVrmaActionReleases({ setTimer, clearTimer, logger,
    isRetained: (instance, action) => Boolean(instance && getPublishedInstance(instance.id) === instance
      && (getAction(instance) === action || getOverlay(instance.id)?.action === action)),
  });

  function clearResources(record) {
    if (record.frame !== null) cancelFrame(record.frame);
    if (record.timer !== null) clearTimer(record.timer);
    if (record.listener) record.mixer.removeEventListener('finished', record.listener);
    if (record.session?.finishedHandler === record.listener) record.session.finishedHandler = null;
    record.frame = record.timer = record.listener = null;
  }
  function drop(record) {
    clearResources(record);
    if (slot(record) === record) {
      if (record.overlay) overlays.delete(record.session);
      else primary.delete(record.instance);
    }
    records.delete(record);
  }
  function abort(record, reason) {
    if (!records.has(record)) return;
    drop(record);
    if (record.completed) return;
    try { record.onCancel?.(reason); }
    catch (error) { logger.warn('[vrma] cancellation callback failed:', error?.message || error); }
  }
  function release(instance, action) {
    try { refreshOriginals(instance, action); }
    finally { releaseVrmaAction(action); }
  }

  function finish(record, cutOverlay = false) {
    if (record.completed) return;
    if (!current(record, !record.overlay, record.overlay)) {
      abort(record, 'superseded');
      return;
    }
    const action = record.action;
    if (record.overlay ? record.session.action !== action : getAction(record.instance) !== action) return;
    record.completed = true;
    clearResources(record);
    try {
      if (record.overlay && cutOverlay) {
        releaseVrmaAction(action);
        record.session.action = null;
      }
      notify(record, record.onFinish);
    } finally {
      // Starting an async successor synchronously takes the request slot. Its
      // outgoing pose must survive until the successor can crossfade from it.
      try {
        if (!record.overlay && current(record, true, false) && getAction(record.instance) === action) {
          release(record.instance, action);
          setAction(record.instance, null);
          onCompleted(record.instance);
        }
      } finally { drop(record); }
    }
  }

  function failed(record, error) {
    if (!current(record)) { abort(record, 'superseded'); return; }
    record.completed = true;
    if (error) logger.warn(`[vrma] load failed: ${record.path}`, error.message || error);
    const outgoing = getAction(record.instance);
    try { notify(record, record.onFinish); }
    catch (callbackError) { logger.warn('[vrma] completion callback failed:', callbackError?.message || callbackError); }
    finally {
      try {
        if (!record.overlay && current(record) && outgoing && getAction(record.instance) === outgoing) {
          release(record.instance, outgoing);
          setAction(record.instance, null);
          onCompleted(record.instance);
        }
      } finally { drop(record); }
    }
  }

  function start(record, cachedClip) {
    if (!current(record)) { abort(record, 'superseded'); return; }
    record.frame = null;
    const clip = prepareVrmaPlaybackClip(cachedClip, record.options);
    if (!clip.tracks.length) { failed(record, new Error('Prepared clip has no bindable tracks')); return; }
    if (!record.overlay) onPrepared(record.instance, record.path, record.options);
    notify(record, record.onStart, clip.duration);
    // onStart may cancel this request or start another one.
    if (!current(record)) { abort(record, 'superseded'); return; }
    const previousAction = record.overlay ? record.session.action : getAction(record.instance);
    if (!record.overlay) {
      prepareIncoming(record.instance, record.options);
      fades.cancelOwner(record.instance, { incoming: true });
      if (!current(record)) { abort(record, 'superseded'); return; }
    }
    const { action, looping, reversing } = startVrmaMixerAction(record.mixer, clip, {
      startTime: record.startTime, mode: record.options.mode, fadeInSec: record.options.fadeInSec, previousAction,
      scheduleRelease: (outgoing, seconds) => fades.schedule(outgoing, seconds, record.instance),
      refreshOriginals: outgoing => refreshOriginals(record.instance, outgoing),
    });
    record.action = action;
    action.aikomateVrmaPath = record.path;
    if (record.overlay) { record.session.action = action; record.session.mixer = record.mixer; }
    else { setAction(record.instance, action); onActivated(record.instance); }
    if (!looping) {
      record.listener = event => { if (event.action === action) finish(record); };
      record.mixer.addEventListener('finished', record.listener);
      if (record.overlay) record.session.finishedHandler = record.listener;
    }
    const end = Number(record.endTime), begin = Number(record.startTime);
    if (!looping && !reversing && record.endTime != null && Number.isFinite(end)
      && Number.isFinite(begin) && end > begin && end < clip.duration) {
      record.timer = setTimer(() => finish(record, true), (end - begin) * 1000);
    }
  }

  function play(instance, { path, startTime = 0, endTime = null, onStart, onFinish, onCancel, options = {} }) {
    if (disposed || !instance?.vrm || !instance.mixer || invalidating.has(instance.id) || getPublishedInstance(instance.id) !== instance) return;
    const overlay = Boolean(options.asOverlay);
    const token = overlay || options.skipEpochBump ? epoch(instance.id) : bump(instance.id);
    let session = options.readingSession || null;
    if (overlay) {
      session ||= getOverlay(instance.id) || {};
      if (!getOverlay(instance.id)) setOverlay(instance.id, session);
    }
    const old = overlay ? overlays.get(session) : primary.get(instance);
    const record = { requestId: ++nextRequestId, instance, model: instance.vrm, mixer: instance.mixer, epoch: token, overlay, session,
      path, startTime, endTime, onStart, onFinish, onCancel, options: { ...options },
      action: null, frame: null, timer: null, listener: null, completed: false };
    if (overlay) overlays.set(session, record); else primary.set(instance, record);
    records.add(record);
    if (old) abort(old, 'superseded');
    if (!current(record)) { abort(record, 'superseded'); return token; }
    let loading;
    try { loading = path ? loadClip(path, instance) : null; }
    catch (error) { loading = Promise.reject(error); }
    Promise.resolve(loading).then(clip => {
      if (!current(record)) { abort(record, 'superseded'); return; }
      if (!clip) { failed(record); return; }
      if (overlay || record.options.playImmediately || shouldStartImmediately(instance)) start(record, clip);
      else record.frame = requestFrame(() => start(record, clip));
    }).catch(error => failed(record, error));
    return token;
  }

  function cancelPrimary(instance) {
    const record = instance && primary.get(instance);
    if (record) abort(record, 'interrupted');
  }
  function cancelOverlay(session) {
    const record = session && overlays.get(session);
    if (record) abort(record, 'interrupted');
  }
  function cancelInstance(instance) {
    if (!instance) return;
    for (const record of [...records]) if (record.instance === instance) abort(record, 'removed');
    fades.cancelOwner(instance);
  }
  function invalidate(id) {
    invalidating.add(id);
    try {
      bump(id);
      for (const record of [...records]) if (record.instance.id === id) abort(record, 'removed');
      fades.cancelOwner(id);
    } finally { epochs.delete(id); invalidating.delete(id); }
  }
  function dispose() {
    disposed = true;
    const actions = new Set();
    for (const record of [...records]) {
      const owned = record.action || (published(record)
        ? (record.overlay ? record.session.action : getAction(record.instance)) : null);
      if (owned) actions.add(owned);
      abort(record, 'disposed');
      if (published(record) && !record.overlay && getAction(record.instance) === owned) setAction(record.instance, null);
      if (record.overlay && record.session.action === owned) record.session.action = null;
    }
    for (const action of actions) {
      try { releaseVrmaAction(action); }
      catch (error) { logger.warn('[vrma] shutdown action cleanup failed:', error?.message || error); }
    }
    fades.dispose();
    epochs.clear();
  }
  return { play, epoch, bump, cancelPrimary, cancelOverlay, cancelInstance, invalidate, dispose, stopFades: fades.cancelOwner,
    releaseAfter: (instance, action, seconds, options) => fades.schedule(action, seconds, instance, options),
    snapshot: instance => {
      const record = instance && primary.get(instance);
      return record ? { requestId: record.requestId, token: record.epoch, path: record.path, loading: !record.action,
        listenerPending: Boolean(record.listener), timerPending: record.timer !== null, framePending: record.frame !== null } : null;
    },
  };
}
