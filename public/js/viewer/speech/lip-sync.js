import { createSpeechPlaybackClock } from './playback-clock.js';
import { applySpeechVisemeFrame } from './viseme-frame.js';

const IDLE_CHECK_MS = 400;
const FORCE_IDLE_FINISH_MS = 1200;

/** Owns the audio clock, mouth frames and idle watchdog for the current speaker. */
export function createSpeechLipSync({
  getContext, resolveModel, setSpeaking, onStart = () => {}, onLocalAudio = () => {},
  onAudioPlaying = () => {}, onIdleFinish, onLevel = () => {}, log = () => {},
  now = () => performance.now(), requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  setTimer = setTimeout, clearTimer = clearTimeout,
}) {
  const clock = createSpeechPlaybackClock({ now });
  let frame = null;
  let idleCheck = null;
  let lastFrameAt = 0;
  let generation = 0;
  let disposed = false;

  function clearIdleCheck() {
    if (idleCheck !== null) clearTimer(idleCheck.id);
    idleCheck = null;
  }

  function cancelMouthFrame() {
    if (frame !== null) cancelFrame(frame.id);
    frame = null;
  }

  function resetAudioClock() {
    generation++;
    clearIdleCheck();
    cancelMouthFrame();
    clock.resetAudio();
  }

  function queueFrame() {
    if (disposed || frame !== null || !getContext().speaking) return;
    const pending = { id: null, generation };
    frame = pending;
    pending.id = requestFrame(atMs => {
      // Browser callbacks can already be queued when cancellation happens.
      if (frame !== pending || pending.generation !== generation || disposed) return;
      frame = null;
      const context = getContext(), manager = resolveModel()?.expressionManager;
      if (!context.speaking || !manager) return;
      const delta = (atMs - lastFrameAt) / 1000;
      lastFrameAt = atMs;
      const meter = applySpeechVisemeFrame(manager, {
        delta, elapsed: clock.elapsed(context, atMs), phonemes: clock.phonemes(context),
        driveMouth: clock.playing || (!context.localMode && context.phonemes?.length)
          || (context.localMode && clock.localAudioStarted && context.phonemes?.length),
      });
      onLevel(meter);
      if (pending.generation === generation) queueFrame();
    });
  }

  function ensureLoop() {
    if (disposed || !getContext().speaking || frame !== null) return;
    lastFrameAt = now();
    queueFrame();
  }

  function start({ preserveAudioClock = false } = {}) {
    if (disposed) return false;
    const context = getContext();
    if (!context.phonemes?.length) { log('lipsync', 'deferred — no phonemes yet'); return false; }
    if (context.speaking) {
      ensureLoop();
      log('lipsync', 'updated', { phonemes: context.phonemes.length });
      return true;
    }
    setSpeaking(true);
    if (!preserveAudioClock) {
      resetAudioClock();
      clock.setOrigin(now() / 1000);
    } else if (!(clock.startedAtSec > 0)) {
      clock.setOrigin(now() / 1000 - clock.offsetSec);
    }
    onStart();
    ensureLoop();
    log('lipsync', 'started', { phonemes: context.phonemes.length });
    return true;
  }

  function tryFinishAfterIdle() {
    const context = getContext();
    if (!context.speaking || clock.playing || !context.playbackStarted) return false;
    const totalSec = Number(context.totalDuration) || 0;
    if (clock.idleMs < FORCE_IDLE_FINISH_MS
      && (!(totalSec > 0) || clock.playbackElapsed(context) < totalSec * 0.92)) return false;
    log('lifecycle', 'local playback idle — finishing speech reactions', {
      totalSec, idleMs: Math.round(clock.idleMs), offsetSec: clock.offsetSec,
    });
    onIdleFinish();
    return true;
  }

  function scheduleIdleCheck() {
    clearIdleCheck();
    if (disposed) return;
    const pending = { id: null };
    idleCheck = pending;
    pending.id = setTimer(() => {
      if (idleCheck !== pending || disposed) return;
      idleCheck = null;
      if (!tryFinishAfterIdle() && getContext().speaking && !clock.playing) scheduleIdleCheck();
    }, IDLE_CHECK_MS);
  }

  function audioChunk(data) {
    if (disposed) return;
    if (data?.playing) {
      clearIdleCheck();
      const receivedAtMs = clock.play(data, getContext().localMode);
      onAudioPlaying(true);
      if (getContext().localMode) {
        onLocalAudio();
        lastFrameAt = now();
      }
      const context = getContext();
      if (!context.speaking && context.phonemes?.length) start({ preserveAudioClock: true });
      else ensureLoop();
      log('lipsync', 'chunk_play', { sentence: data.sentenceChunk ?? null, chunk: data.playbackChunk ?? null,
        offsetSec: clock.offsetSec, durationSec: clock.durationSec, phonemes: clock.chunkPhonemeCount,
        lateMs: Math.max(0, Math.round(now() - receivedAtMs)) });
    } else {
      clock.pause(data);
      onAudioPlaying(false);
      log('lipsync', 'chunk_pause', { sentence: data?.sentenceChunk ?? null, offsetSec: clock.offsetSec });
      scheduleIdleCheck();
    }
  }

  function prepareLocalPlayback() {
    resetAudioClock();
    clock.setOrigin(null);
    setSpeaking(true);
  }

  function stop() {
    resetAudioClock();
    setSpeaking(false);
  }

  return {
    start, stop, audioChunk, ensureLoop, resetAudioClock, prepareLocalPlayback, clearIdleCheck,
    resetLocalTracking: clock.resetLocalTracking,
    playbackElapsed: () => clock.playbackElapsed(getContext()),
    get playing() { return clock.playing; },
    get localAudioStarted() { return clock.localAudioStarted; },
    get startedAtSec() { return clock.startedAtSec; },
    get generation() { return generation; },
    snapshot: () => ({ playing: clock.playing, localAudioStarted: clock.localAudioStarted,
      offsetSec: clock.offsetSec, elapsedSec: clock.elapsed(getContext()), idleMs: clock.idleMs,
      framePending: frame !== null, idleCheckPending: idleCheck !== null, generation }),
    dispose: () => { disposed = true; stop(); },
  };
}
