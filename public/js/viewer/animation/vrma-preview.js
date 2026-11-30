const PREVIEW_DEADLINE_MS = 180000;

/** Owns user-picked clip previews and their deadlines, independently of hub focus. */
export function createVrmaPreview({ focused, published, resolveUrl, withInstance,
  epoch, snapshot, invalidate, prepare, play, stop, lock, idle, stopSpeech,
  setTimer = setTimeout, clearTimer = clearTimeout, defer = queueMicrotask, logger = console }) {
  const requests = new Set();
  let disposed = false;

  function live(record) {
    const { instance } = record;
    return published(instance.id) === instance && instance.vrm === record.model
      && instance.mixer === record.mixer && instance.runtime === record.runtime;
  }

  function owns(record) {
    return live(record) && record.armed && epoch(record.instance.id) === record.token
      && snapshot(record.instance)?.requestId === record.requestId;
  }

  function finish(record, result) {
    if (record.settled) return;
    record.settled = true;
    if (record.timer !== null) clearTimer(record.timer);
    record.timer = null;
    requests.delete(record);
    record.resolve(result);
  }

  function stopOwned(record) {
    if (owns(record)) withInstance(record.instance, () => { stop(); lock(false); });
  }

  function preview(filePath) {
    const raw = String(filePath || '').trim();
    if (!raw) return Promise.resolve({ ok: false, error: 'no_path' });
    if (disposed) return Promise.resolve({ ok: false, error: 'interrupted' });
    const url = resolveUrl(raw);
    const instance = focused();
    if (!instance?.vrm || !instance?.mixer) return Promise.resolve({ ok: false, error: 'no_avatar' });
    try { stopSpeech(); } catch { /* Speech teardown is optional for preview. */ }
    return new Promise(resolve => {
      const record = { instance, model: instance.vrm, mixer: instance.mixer, runtime: instance.runtime,
        url, resolve, timer: null, token: null, requestId: null, started: false, armed: false, settled: false };
      requests.add(record);
      try {
        withInstance(instance, () => {
          invalidate(url, instance);
          prepare();
          record.preparedEpoch = epoch(instance.id);
          record.token = play(url, {
            onStart(duration) {
              record.started = true;
              defer(() => {
                if (!record.settled && owns(record)) withInstance(instance, () => lock(true));
              });
              logger.log(`[vrma-preview] playing on ${instance.id} (${Number(duration).toFixed(2)}s)`, url);
            },
            onFinish() {
              if (!owns(record)) { finish(record, { ok: false, error: 'interrupted' }); return; }
              withInstance(instance, () => {
                lock(false);
                if (!record.started) {
                  logger.warn('[vrma-preview] load/play failed', url);
                  finish(record, { ok: false, error: 'load_failed' });
                } else {
                  idle();
                  logger.log('[vrma-preview] finished — returning to idle');
                  finish(record, { ok: true });
                }
              });
            },
            onCancel: () => finish(record, { ok: false, error: 'interrupted' }),
          });
          record.requestId = snapshot(instance)?.requestId ?? null;
          record.armed = true;
        });
        // Cancellation can run synchronously inside play(), before it returns.
        if (!record.settled) record.timer = setTimer(() => {
          const owned = owns(record);
          finish(record, { ok: false, error: owned ? 'timeout' : 'interrupted' });
          if (owned) stopOwned(record);
        }, PREVIEW_DEADLINE_MS);
      } catch (error) {
        try {
          if (owns(record)) stopOwned(record);
          else if (live(record) && record.preparedEpoch === epoch(instance.id)
            && snapshot(instance)?.requestId == null) {
            // A setup failure before playback must not strand its preparation lock.
            withInstance(instance, () => lock(false));
          }
        }
        catch (cleanupError) { logger.warn('[vrma-preview] cleanup failed:', cleanupError); }
        logger.warn('[vrma-preview] preview failed:', error);
        finish(record, { ok: false, error: 'play_failed' });
      }
    });
  }

  return {
    preview,
    dispose() {
      disposed = true;
      for (const record of [...requests]) {
        try { stopOwned(record); }
        catch (error) { logger.warn('[vrma-preview] disposal failed:', error); }
        finally { finish(record, { ok: false, error: 'interrupted' }); }
      }
    },
  };
}
