/** Initial avatar configuration and local services share the viewer lifetime.
 * Deferred work reads no scene state after retirement. Model parsing and existing
 * global services retain their own cleanup; this owner keeps startup authority.
 */
export function createViewerStartup({ readConfig, syncAvatars, proactive, voice,
  dialog, subscribeErrors, showError, speech, logger = console }) {
  let disposed = false, ready = null, unsubscribeError = null;

  async function loadAvatars() {
    try {
      const config = await readConfig() || {};
      if (disposed) return;
      await syncAvatars(config.avatars, config.focusedAvatarId);
    } catch (error) {
      if (!disposed) logger.error('Failed to synchronize avatar configuration', error);
    }
  }

  function detachError() {
    const cleanup = unsubscribeError;
    unsubscribeError = null;
    try { cleanup?.(); }
    catch (error) { logger.warn('[viewer-startup] error subscription cleanup failed:', error); }
  }

  async function services() {
    for (const initialize of [proactive, voice, dialog]) {
      if (disposed) return;
      initialize();
    }
    if (disposed) return;
    const cleanup = subscribeErrors(payload => { if (!disposed) showError(payload); });
    if (typeof cleanup === 'function') unsubscribeError = cleanup;
    // A subscription adapter can synchronously retire the viewer while binding.
    if (disposed) { detachError(); return; }
    speech();
  }

  function start() {
    if (ready) return ready;
    if (disposed) return Promise.resolve();
    // Publish before invoking ports so a reentrant start joins the same work.
    let resolve, reject;
    ready = new Promise((done, fail) => { resolve = done; reject = fail; });
    Promise.all([loadAvatars(), services()]).then(resolve, reject);
    return ready;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    detachError();
  }

  return { start, dispose };
}
