export const ENTRY_PRESENTATION = Object.freeze({
  file: 'VRMA_02.vrma',
  clipStart: 1,
  riseSeconds: 3.2,
  expressions: Object.freeze({ happy: 0.3, angry: 0, sad: 0, relaxed: 0, surprised: 0,
    aa: 0.4, ih: 0.3, ee: 0.15, oh: 0.45, ou: 0, blinkLeft: 0, blinkRight: 0 }),
});

/**
 * Entry owns a claim, a play token and one watchdog. Completion callbacks and
 * polling share the same close path, so a lost callback cannot strand entry.
 * No delayed completion can unlock a replacement model or a later animation.
 */
export function createAvatarEntryController({
  getPublishedInstance,
  begin,
  play,
  release,
  cancelMotion,
  isClaimed,
  playbackState,
  notifyStarted = () => {},
  notifyFinished = () => {},
  now = () => performance.now(),
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  pollIntervalMs = 250,
  loadTimeoutMs = 12000,
}) {
  const records = new WeakMap();
  const active = new Set();
  let greetingOwner = null;
  let disposed = false;
  const published = record => getPublishedInstance(record.instance.id) === record.instance
    && record.instance.vrm === record.model;
  const current = record => records.get(record.instance) === record;

  function close(record, reason, notify = true) {
    if (!current(record)) return;
    records.delete(record.instance);
    active.delete(record);
    if (record.timer != null) clearTimer(record.timer);
    record.timer = null;
    // Cancel the captured model, even if the registry now contains a replacement.
    try {
      try {
        cancelMotion(record.model);
      } finally {
        if (published(record) && isClaimed(record.instance)) {
          release(record.instance, { reason, token: record.token });
        }
      }
    } finally {
      if (greetingOwner === record) {
        greetingOwner = null;
        if (notify) notifyFinished();
      }
    }
  }

  function schedule(record) {
    if (!current(record) || disposed) return;
    record.timer = setTimer(() => {
      if (!current(record)) return;
      record.timer = null;
      if (!published(record)) { close(record, 'removed'); return; }
      if (!isClaimed(record.instance)) { close(record, 'interrupted'); return; }
      const state = playbackState(record.instance);
      if (state.token !== record.token) { close(record, 'superseded'); return; }
      if (record.phase === 'playing' && !state.active) { close(record, 'finished'); return; }
      if (record.phase === 'loading' && now() - record.startedAt >= loadTimeoutMs) {
        close(record, 'load-timeout'); return;
      }
      schedule(record);
    }, pollIntervalMs);
  }

  function cancel(instance, { notify = true } = {}) {
    const record = instance && records.get(instance);
    if (record) close(record, 'interrupted', notify);
  }

  function start(instance, { focused = false } = {}) {
    if (disposed || !instance?.vrm || getPublishedInstance(instance.id) !== instance) return false;
    cancel(instance, { notify: false });
    const record = { instance, model: instance.vrm, startedAt: now(), phase: 'loading', timer: null, token: null };
    records.set(instance, record);
    active.add(record);
    let requesting = true;
    let finishedSynchronously = false;
    try {
      if (focused) { greetingOwner = record; notifyStarted(); }
      begin(instance, ENTRY_PRESENTATION);
      record.token = play(instance, {
        started: () => { if (current(record) && published(record)) record.phase = 'playing'; },
        finished: () => {
          if (requesting) finishedSynchronously = true;
          else if (current(record)) close(record, 'finished');
        },
      }, ENTRY_PRESENTATION);
      requesting = false;
      if (finishedSynchronously) close(record, 'finished');
      else schedule(record);
    } catch (error) {
      close(record, 'failed');
      throw error;
    }
    return true;
  }

  function snapshot(instance) {
    const record = instance && records.get(instance);
    return record ? { phase: record.phase, token: record.token, elapsedMs: Math.max(0, now() - record.startedAt) } : null;
  }

  function dispose() {
    disposed = true;
    for (const record of [...active]) close(record, 'removed', false);
  }

  return { start, cancel, snapshot, dispose };
}
