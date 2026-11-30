/** Owns post-meal clips and their deadline without resetting a successor activity. */
export function createPostMealReactions({ instances, withInstance, claim, release,
  prepare, resetPose, play, stop, epoch, snapshot, choose, config,
  setTimer = setTimeout, clearTimer = clearTimeout, logger = console }) {
  const active = new Map();
  const batches = new Set();
  let disposed = false;

  function live(record) {
    const { instance } = record;
    return instances.get(instance.id) === instance && instance.vrm === record.model
      && instance.mixer === record.mixer && instance.runtime === record.runtime;
  }

  function ownsPlayback(record, allowEmpty = false) {
    if (!live(record) || !record.armed || epoch(record.instance.id) !== record.token) return false;
    const requestId = snapshot(record.instance)?.requestId;
    return requestId === record.requestId || (allowEmpty && requestId == null);
  }

  function finish(record, { stopClip = false, cancelled = false } = {}) {
    if (record.settled) return;
    const current = active.get(record.instance.id) === record;
    const owned = current && ownsPlayback(record, cancelled);
    record.settled = true;
    if (current) active.delete(record.instance.id);
    try {
      if (owned) withInstance(record.instance, () => {
        if (stopClip) stop();
        resetPose();
      });
    } catch (error) {
      logger.warn('[post-meal] pose cleanup failed:', error);
    } finally {
      try {
        // A replacement model may have a new controller under the same ID.
        // Release only this live record; the coordinator also checks the reason.
        if (current && record.claimed && live(record)) release(record.instance.id);
      } catch (error) {
        logger.warn('[post-meal] claim cleanup failed:', error);
      } finally { record.resolve(); }
    }
  }

  function start(id, file) {
    const instance = instances.get(id);
    if (disposed || !instance?.vrm?.scene?.visible) return null;
    const previous = active.get(id);
    if (previous) finish(previous, { stopClip: true });
    const record = { instance, model: instance.vrm, mixer: instance.mixer, runtime: instance.runtime,
      armed: false, claimed: false, settled: false, pending: null, token: null, requestId: null };
    record.promise = new Promise(resolve => { record.resolve = resolve; });
    active.set(id, record);
    try {
      record.claimed = claim(id);
      if (!record.claimed) {
        active.delete(id);
        record.settled = true;
        record.resolve();
        return record;
      }
      const complete = cancelled => {
        if (!record.armed) { record.pending = { cancelled }; return; }
        finish(record, { cancelled });
      };
      withInstance(instance, () => {
        prepare();
        record.preparedEpoch = epoch(id);
        record.token = play(file, { onFinish: () => complete(false), onCancel: () => complete(true) });
        record.requestId = snapshot(instance)?.requestId ?? null;
        if (record.token == null && !record.pending) throw new Error('No post-meal playback request');
        record.armed = true;
      });
      if (record.pending) finish(record, record.pending);
    } catch (error) {
      logger.warn('[post-meal] play failed:', error);
      // Setup can fail after taking the preparation lock, before a request exists.
      if (live(record) && !record.armed && record.preparedEpoch === epoch(id)
        && snapshot(instance)?.requestId == null) {
        try { withInstance(instance, resetPose); }
        catch (cleanupError) { logger.warn('[post-meal] setup cleanup failed:', cleanupError); }
      }
      finish(record, { stopClip: true });
    }
    return record;
  }

  async function beat(eaterId, observerIds) {
    if (disposed) return;
    const observers = [...new Set(observerIds || [])].filter(id => id !== eaterId
      && instances.get(id)?.vrm?.scene?.visible);
    const records = [];
    const eaterFile = choose(config.eater, null);
    if (eaterId && eaterFile) {
      const record = start(eaterId, eaterFile);
      if (record) records.push(record);
    }
    for (const id of observers) {
      const file = choose(config.observer, null);
      if (file) {
        const record = start(id, file);
        if (record) records.push(record);
      }
    }
    if (!records.length) return;
    const batch = { timer: null, finish: null };
    const deadline = new Promise(resolve => { batch.finish = resolve; });
    batches.add(batch);
    try {
      batch.timer = setTimer(batch.finish, config.timeoutMs);
      await Promise.race([Promise.allSettled(records.map(record => record.promise)), deadline]);
    } finally {
      if (batch.timer !== null) clearTimer(batch.timer);
      batches.delete(batch);
      // The deadline only retires this beat's records, never a newer beat.
      for (const record of records) finish(record, { stopClip: true });
    }
  }

  function dispose() {
    disposed = true;
    for (const record of [...active.values()]) finish(record, { stopClip: true });
    for (const batch of batches) {
      if (batch.timer !== null) clearTimer(batch.timer);
      batch.finish();
    }
  }

  return { beat, dispose };
}
