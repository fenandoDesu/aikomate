const normalizeId = value => String(value || '').trim();
const hasSpeechHold = state => state && (
  state.currentEmotion === 'reflecting' || state.currentEmotion === 'talkative'
  || state.activeReactionSource === 'turn' || state.activeReactionSource === 'speech'
);

/**
 * Coordinates speaker selection and visual thinking holds across the roster.
 * Scene adapters bind their supplied avatar synchronously. Deferred restoration
 * retains exact instances/models and is retired by a newer selection or focus.
 */
export function createSpeechPerformer({ roster, focus, playback, animation,
  onSelection = () => {}, now = () => performance.now(), maxReflectingMs = 40_000,
  requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  logger = console }) {
  let performerId = null, restoreId = null, pendingFrame = null, generation = 0, disposed = false;
  const background = new Map(), thinking = new Map();

  function invalidateRestore() {
    generation++;
    if (pendingFrame !== null) cancelFrame(pendingFrame);
    pendingFrame = null;
  }

  function publish() { onSelection(performerId); }
  function isPlaying() { return playback.isSpeaking() || playback.isLipSyncPlaying(); }
  function recordOwner(id) {
    const instance = roster.get(id);
    return instance?.vrm ? { instance, model: instance.vrm, runtime: instance.runtime } : null;
  }

  function hasRecord(records, id) {
    const record = records.get(id), instance = roster.get(id);
    if (record && record.instance === instance && record.model === instance?.vrm && record.runtime === instance?.runtime) return true;
    records.delete(id);
    return false;
  }

  function noteThinking(value) {
    const id = normalizeId(value), owner = recordOwner(id);
    if (!disposed && owner) thinking.set(id, { ...owner, startedAt: now() });
  }
  function clearTracking(id) { thinking.delete(normalizeId(id)); }
  function trackBackground(value) {
    const id = normalizeId(value), owner = recordOwner(id);
    if (!disposed && owner) background.set(id, owner);
  }
  function forgetBackground(id) { background.delete(normalizeId(id)); }
  const hasBackground = id => hasRecord(background, id);
  const hasThinking = id => hasRecord(thinking, id);

  function hasAny() {
    for (const id of background.keys()) hasBackground(id);
    for (const id of thinking.keys()) hasThinking(id);
    return background.size > 0 || thinking.size > 0;
  }

  function clearHold(avatarId, { force = false } = {}) {
    const id = normalizeId(avatarId);
    if (!id || (!force && id === performerId && playback.isSpeaking())) return;
    const instance = roster.get(id);
    // A protected microphone hold keeps its tracking and animation ownership.
    if (instance?.vrm && animation.clearHold(instance, { force }) === false) return;
    background.delete(id);
    thinking.delete(id);
    animation.release(id);
  }

  function clearBackground(id) {
    clearHold(id, { force: true });
    if ((id = normalizeId(id))) logger.log(`[multi-avatar] background thinking cleared "${id.slice(0, 8)}"`);
  }

  function clearOthers(speakerId = performerId) {
    const id = normalizeId(speakerId || performerId);
    if (!id) return;
    for (const [otherId, instance] of roster.entries()) {
      if (otherId === id || !instance?.vrm || hasBackground(otherId) || hasThinking(otherId)) continue;
      const state = instance.runtime;
      if (state?.currentEmotion === 'reflecting' && (state.activeReactionSource === 'turn' || state.IsReacting)) continue;
      if (state?.currentEmotion === 'talkative' || state?.activeReactionSource === 'speech') {
        clearHold(otherId, { force: true });
      }
    }
  }

  function resolveModel() {
    const model = roster.get(performerId)?.vrm;
    if (model?.expressionManager) return model;
    const current = focus.current().model;
    return current?.expressionManager ? current : null;
  }

  function select(avatarId, { startThinking = false } = {}) {
    const id = normalizeId(avatarId), instance = roster.get(id);
    if (disposed || !id) return false;
    if (!instance?.vrm) {
      logger.warn(`[multi-avatar] speech performer "${id}" not loaded`);
      return false;
    }
    invalidateRestore();
    const current = focus.current();
    const alreadyBound = performerId === id && current.id === id && current.model === instance.vrm;
    if (!alreadyBound) {
      const previousMouth = resolveModel();
      if ((current.emotion === 'reflecting' || current.source === 'turn') && current.id && current.id !== id) {
        animation.clearPreviousThinking();
      }
      if (!performerId) restoreId = current.id || current.lastFocusedId || null;
      performerId = id;
      publish();
      clearOthers(id);
      if (current.id !== id || current.model !== instance.vrm) {
        if (previousMouth && previousMouth !== instance.vrm) playback.settleMouth(previousMouth);
        focus.bind(instance);
      }
      background.delete(id);
      logger.log(`[multi-avatar] speech performer -> "${id}" (restore=${restoreId || 'none'})`);
    }
    if (startThinking === true && !playback.isComposeRecording()) {
      noteThinking(id);
      animation.beginThinking();
    }
    return true;
  }

  function startBackground(avatarId) {
    const id = normalizeId(avatarId), instance = roster.get(id);
    if (disposed || !id) return false;
    if (!instance?.vrm) {
      logger.warn(`[multi-avatar] background thinking "${id}" not loaded`);
      return false;
    }
    if (performerId === id) return select(id, { startThinking: true });
    trackBackground(id);
    noteThinking(id);
    animation.beginBackground(instance);
    logger.log(`[multi-avatar] background thinking -> "${id}"`);
    return true;
  }

  function tick() {
    const at = now();
    for (const [id, record] of [...thinking]) {
      if (!hasThinking(id)) continue;
      const started = record.startedAt;
      if (at - started < maxReflectingMs) continue;
      if (id === performerId && playback.isSpeaking()) {
        record.startedAt = at;
        continue;
      }
      logger.warn(`[multi-avatar] reflecting hold timed out for "${id.slice(0, 8)}" after `
        + `${Math.round((at - started) / 1000)}s — returning to idle`);
      clearBackground(id);
    }
  }

  function clearAll({ force = true } = {}) {
    for (const id of [...background.keys()]) {
      if (hasBackground(id)) clearBackground(id);
    }
    for (const id of [...thinking.keys()]) {
      if (!hasThinking(id)) continue;
      if (id === performerId && playback.isSpeaking()) continue;
      clearBackground(id);
    }
    if (!force) return;
    const current = focus.current();
    for (const [id, instance] of roster.entries()) {
      if (!instance?.vrm || (id === performerId && playback.isSpeaking())) continue;
      if (hasSpeechHold(instance.runtime) || (id === current.id && hasSpeechHold({
        currentEmotion: current.emotion, activeReactionSource: current.source,
      }))) clearBackground(id);
    }
  }

  function clear({ onlyIf, force = false } = {}) {
    if (!performerId || (onlyIf != null && normalizeId(onlyIf) !== performerId)) return;
    if (!force && isPlaying()) return;
    invalidateRestore();
    const current = focus.current();
    // Keep the current valid focus; use the saved primary only when it is gone.
    const targetId = roster.get(current.id) ? current.id : restoreId;
    const was = performerId;
    performerId = restoreId = null;
    publish();
    const target = roster.get(targetId), targetModel = target?.vrm, targetRuntime = target?.runtime;
    const from = roster.get(current.id), fromModel = from?.vrm, fromRuntime = from?.runtime;
    if (targetModel && current.id !== targetId) {
      const version = generation;
      pendingFrame = requestFrame(() => {
        if (disposed || version !== generation) return;
        pendingFrame = null;
        const latest = focus.current();
        if (performerId || isPlaying()) return;
        if (latest.id !== current.id || latest.model !== current.model) return;
        if (roster.get(targetId) !== target || target.vrm !== targetModel || target.runtime !== targetRuntime) return;
        if (from && roster.get(current.id) === from && from.vrm === fromModel && from.runtime === fromRuntime) focus.capture(from);
        focus.bind(target);
      });
    }
    logger.log(`[multi-avatar] speech performer cleared ("${was}" -> "${targetId || 'none'}")`);
  }

  function forget(instance) {
    // A stale rollback disposal must not clear the replacement's state by ID.
    if (roster.get(instance?.id) !== instance) return;
    invalidateRestore();
    background.delete(instance.id);
    thinking.delete(instance.id);
    if (restoreId === instance.id) restoreId = null;
    if (performerId === instance.id) { performerId = null; publish(); }
  }

  function dispose() {
    disposed = true;
    invalidateRestore();
    background.clear(); thinking.clear();
    performerId = restoreId = null;
    publish();
  }

  return { select, clear, startBackground, clearHold, clearBackground, clearAll, clearOthers,
    resolveModel, tick, noteThinking, clearTracking, trackBackground, forgetBackground, forget, dispose,
    hasBackground, hasThinking, hasAny };
}
