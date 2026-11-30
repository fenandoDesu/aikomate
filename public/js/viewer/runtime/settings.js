const INTIMACY_KEYS = new Set(['intimacy', 'petProgress', 'intimacyAvatarId']);
const AVATAR_KEYS = new Set(['avatars', 'focusedAvatarId', 'avatar']);
const LOOK_KEYS = new Set(['quality', 'brightness', 'shadowStrength', 'performance', 'speechCaptions',
  'speechCaptionsX', 'speechCaptionsY', 'speechCaptionsScale', 'aiMode', 'tts', 'voiceInputMode', 'thighSkirtAssist']);

/** Apply configuration through live scene/UI ports; only avatar patches can request roster layout. */
export function createViewerSettings({ modes, intimacy, roster, graphics, captions, assist,
  dragMode, initStats, syncAvatars, notifyLayout, subscribe, log = console }) {
  let disposed = false;
  let listening = false;
  let unsubscribe = null;

  function initialize(config) {
    if (disposed) return;
    config = config || {};
    modes.performance.set(config.performance ?? 3);
    modes.quality.set(config.quality ?? 2);
    const entry = Array.isArray(config.avatars)
      ? config.avatars.find(avatar => avatar?.id === config.focusedAvatarId) || config.avatars[0] : null;
    intimacy.level = entry?.intimacy ?? config.intimacy ?? 2;
    intimacy.petProgress = entry?.petProgress ?? 0;
    dragMode(config.dragMode);
    assist(config.thighSkirtAssist);
    captions.initialize();
    captions.layout(config);
    captions.enabled(Boolean(config.speechCaptions));
    initStats(config);
  }

  function applyQuality(value) {
    if (disposed) return;
    const previous = modes.quality.get();
    modes.quality.set(graphics.normalize(value));
    try {
      graphics.apply();
    } catch (error) {
      modes.quality.set(previous);
      try { graphics.apply(); } catch (restoreError) { log.error('Failed to restore graphics quality:', restoreError); }
      log.error('Failed to apply graphics quality:', error);
      throw error;
    }
  }

  function updateIntimacy(config) {
    const id = config.focusedAvatarId;
    const entry = Array.isArray(config.avatars) ? config.avatars.find(avatar => avatar?.id === id) : null;
    if (!entry || !id) return;
    intimacy.level = Math.max(1, Number(entry.intimacy) || intimacy.level || 2);
    intimacy.petProgress = Math.max(0, Number(entry.petProgress) || 0);
    roster.set(roster.get().map(avatar => avatar?.id === id
      ? { ...avatar, intimacy: intimacy.level, petProgress: intimacy.petProgress } : avatar));
  }

  function update(data) {
    if (disposed || !data || typeof data !== 'object' || Array.isArray(data)) return;
    const config = data.generalConfig ?? {};
    const keys = Array.isArray(data.patchKeys) ? data.patchKeys : null;
    const touches = group => !keys || keys.some(key => group.has(key));
    if (touches(LOOK_KEYS)) {
      const nextQuality = Number(config.quality);
      if (Number.isFinite(nextQuality) && nextQuality !== Number(modes.quality.get())) {
        try { applyQuality(nextQuality); } catch (error) { log.error('Failed to apply graphics quality:', error); }
      }
      graphics.syncLooks();
      graphics.refreshHitboxes();
      modes.performance.set(config.performance ?? modes.performance.get());
      captions.enabled(Boolean(config.speechCaptions));
      captions.layout(config);
      assist(config.thighSkirtAssist);
    }
    if (touches(INTIMACY_KEYS) || touches(AVATAR_KEYS)) updateIntimacy(config);
    if (touches(AVATAR_KEYS)) {
      // The roster owner guards model/request replacement. Observe failures here
      // without retaining an avatar or changing selection after its async work.
      const pending = syncAvatars(config.avatars, config.focusedAvatarId);
      if (pending?.then) void Promise.resolve(pending).catch(error => {
        if (!disposed) log.error('Failed to sync configured avatars:', error);
      });
      notifyLayout('focused-avatar');
    }
  }

  function listen() {
    if (disposed || listening) return;
    listening = true;
    const stop = subscribe(update);
    if (typeof stop === 'function') unsubscribe = stop;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    unsubscribe?.();
    unsubscribe = null;
  }

  return { initialize, update, applyQuality, listen, dispose };
}
