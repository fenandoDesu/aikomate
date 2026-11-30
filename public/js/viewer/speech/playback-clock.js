import { applySpeechPauses } from './phoneme-timing.js';

const nonnegative = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;

/** One speech turn's audio timeline; scheduling and viewer effects live elsewhere. */
export function createSpeechPlaybackClock({ now = () => performance.now() } = {}) {
  let playing = false;
  let offsetSec = 0;
  let durationSec = 0;
  let chunkStartedAtMs = 0;
  let idleSinceMs = null;
  let chunkPhonemes = null;
  let localAudioStarted = false;
  let originSec = null;

  function resetAudio() {
    playing = false;
    offsetSec = durationSec = chunkStartedAtMs = 0;
    idleSinceMs = null;
    chunkPhonemes = null;
  }

  function play(data, localMode) {
    const receivedAtMs = Number.isFinite(Number(data?._receivedAtMs)) ? Number(data._receivedAtMs) : now();
    playing = true;
    idleSinceMs = null;
    durationSec = nonnegative(data?.durationSec);
    offsetSec = nonnegative(data?.audioOffsetSec);
    chunkStartedAtMs = receivedAtMs;
    if (Array.isArray(data?.phonemes) && data.phonemes.length) {
      chunkPhonemes = applySpeechPauses(data.phonemes, 0);
    }
    if (localMode) {
      localAudioStarted = true;
      originSec = receivedAtMs / 1000 - offsetSec;
    }
    return receivedAtMs;
  }

  function pause(data) {
    playing = false;
    durationSec = chunkStartedAtMs = 0;
    chunkPhonemes = null;
    if (idleSinceMs === null) idleSinceMs = now();
    if (Number.isFinite(Number(data?.audioOffsetSec))) offsetSec = nonnegative(data.audioOffsetSec);
  }

  function phonemes({ localMode, speaking, phonemes: timeline }) {
    if (playing && chunkPhonemes?.length) return chunkPhonemes;
    if (!localMode || (speaking && localAudioStarted && timeline?.length)) return timeline;
    return null;
  }

  function elapsed(context, atMs = now()) {
    if (playing) {
      const chunkElapsed = Math.max(0, (atMs - chunkStartedAtMs) / 1000);
      return offsetSec + (durationSec > 0 ? Math.min(chunkElapsed, durationSec) : chunkElapsed);
    }
    if (offsetSec > 0) return offsetSec;
    if (originSec !== null && (!context.localMode || (context.speaking && localAudioStarted))) {
      return Math.max(0, atMs / 1000 - originSec);
    }
    return 0;
  }

  function playbackElapsed(context) {
    let result = elapsed(context);
    if (Number(context.totalDuration) > 0 && originSec !== null) {
      const wallElapsed = Math.max(0, now() / 1000 - originSec);
      if (result < wallElapsed * 0.5) result = wallElapsed;
    }
    return result;
  }

  return {
    play, pause, resetAudio, phonemes, elapsed, playbackElapsed,
    resetLocalTracking: () => { localAudioStarted = false; },
    setOrigin: value => { originSec = Number.isFinite(value) ? value : null; },
    get playing() { return playing; },
    get localAudioStarted() { return localAudioStarted; },
    get startedAtSec() { return originSec ?? 0; },
    get offsetSec() { return offsetSec; },
    get durationSec() { return durationSec; },
    get idleMs() { return idleSinceMs === null ? 0 : Math.max(0, now() - idleSinceMs); },
    get chunkPhonemeCount() { return chunkPhonemes?.length || 0; },
  };
}
