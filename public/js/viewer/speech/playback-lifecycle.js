import { getSpeechEventSpeakerId } from './event-speaker.js';
const VISEMES = ['aa', 'ih', 'ee', 'oh', 'ou'];

/** Coordinates viewer speech effects; the turn controller still owns protocol ordering. */
export function createSpeechPlaybackLifecycle({ createController, state, instances, performer,
  lip, reactions, captions, chunks, clearPriority, suspendConsumable, clearGate,
  mouthPose, captureRuntime, emitEnded, log, frame = requestAnimationFrame, cancelFrame = cancelAnimationFrame }) {
  let controller = null;
  let disposed = false;
  const frames = new Set();

  function defer(generation, run) {
    const id = frame(() => {
      frames.delete(id);
      if (!disposed && lip.player.generation === generation) run();
    });
    frames.add(id);
  }

  function stopLipSync() {
    lip.player.stop();
    state.clearPhonemes();
    lip.settleMouth();
  }

  function playbackHint() {
    stopLipSync();
    if (state.read().local && !controller?.isSpeechPipelineActive?.()) {
      const current = state.read();
      const id = String(current.performerId || current.activeId || current.primaryId || '').trim();
      if (id) performer.clearHold(id, { force: true });
      else reactions.releaseHeld({ softIdle: true });
    }
  }

  function activate(data) {
    if (!data?.proactive) clearPriority();
    performer.ensure(data);
    const speakerId = String(state.read().performerId || '').trim();
    for (const [id, instance] of instances) {
      if (instance?.vrm && (!speakerId || id !== speakerId)) lip.settleMouth(instance.vrm);
    }
    state.resetSentences(true);
    chunks.reset();
    lip.resetClock();
    state.updatePhonemes(data, true);
    captions.start({ audioDuration: data.audioDuration ?? 0, replyText: data.reply_text || '' });
    reactions.preparePlayback();
    if (!state.read().local) reactions.claimBody();
    for (const viseme of VISEMES) mouthPose[viseme] = 0;
    if (state.read().local) {
      // Phonemes are ready; the audio-playing event arms the local clock.
      lip.player.prepareLocalPlayback();
      const tags = reactions.plan(data.reply_text || '', state.read().duration);
      if (tags.length) {
        state.enableTags();
        reactions.claimBody();
        void reactions.playTags(tags);
      }
    } else lip.start();
    suspendConsumable();
  }

  function finishAnimation(speakerId = '') {
    reactions.cancelTimelinePlayer();
    lip.player.stop();
    state.clearPhonemes();
    state.invalidateReactions();
    const current = state.read();
    const id = String(speakerId || current.performerId || current.activeId || current.primaryId || '').trim();
    reactions.resetBody(instances.get(id), { stop: true });
    reactions.releaseHeld({ softIdle: true });
    if (id) performer.clearHold(id, { force: true });
    const active = state.read();
    const instance = instances.get(active.activeId || active.primaryId);
    if (instance) captureRuntime(instance);
    // Rebinding focus may happen before the next frame. Keep this mouth target
    // and reject the deferred settle if a new speech generation takes over.
    const model = lip.resolveModel() || instances.get(id)?.vrm || state.read().model;
    if (model?.expressionManager) defer(lip.player.generation, () => lip.settleMouth(model));
  }

  function resetTurn() {
    state.resetSentences();
    state.resetDuration();
    chunks.reset();
    lip.resetTracking();
  }

  function endTurn(data) {
    log('ended');
    resetTurn();
    controller?.resetQueue();
    reactions.cancelTimeline();
    const id = getSpeechEventSpeakerId(data);
    finishAnimation(id);
    const replyText = data.reply_text || '';
    const proactive = Boolean(data?.proactive);
    const generation = lip.player.generation;
    defer(generation, () => {
      captions.end({ replyText });
      if (id) {
        performer.clearHold(id, { force: true });
        performer.clear({ onlyIf: id });
      } else if (!state.read().speaking && !lip.player.playing) performer.clear();
      defer(generation, () => emitEnded({ proactive, avatarId: id || null }));
    });
  }

  function discard() {
    state.resetSentences(true);
    chunks.reset();
    state.resetDuration();
    lip.resetTracking();
    finishAnimation();
    performer.clear({ force: true });
    captions.stop();
  }

  function initialize() {
    controller = createController({
      deferPlaybackUntilAudio: () => state.read().local,
      onSpeechTurnStart(data) {
        if (!data?.proactive) clearPriority();
        performer.ensure(data);
        reactions.prepareTurn(data);
      },
      onBeginPlayback(data) {
        if (!Array.isArray(data?.phonemes) || !data.phonemes.length) {
          log('waiting-phonemes');
          return;
        }
        activate(data);
      },
      onSegment(segment) {
        log('sentence', { chars: String(segment.text || '').length });
        captions.sentence(segment.text);
        if (!state.read().local) state.queueSentence(segment.text);
      },
      onUpdatePhonemes(data) {
        performer.ensure(data);
        state.updatePhonemes(data);
        captions.updateDuration(data.audioDuration ?? state.read().duration);
        if (state.read().local) {
          if (lip.player.localAudioStarted || lip.player.playing) lip.ensureLoop();
        } else {
          lip.start();
          lip.ensureLoop();
        }
      },
      onSentenceChunkFallback: chunks.cacheFallback,
      onChunkMeta: chunks.consumeMeta,
      onChunkEnd: chunks.finishSentence,
      onPlaybackEndHint() { playbackHint(); captions.playbackEnd(); },
      onSpeechAudioPlaying: lip.audioChunk,
      onEndTurn: endTurn,
      onDiscard: discard,
    });
    return controller;
  }

  function forceStop(options = {}) {
    log('force-stop', { reason: String(options.reason || 'force_stop') });
    clearGate();
    // Reflecting must clear before discard can restore the focused avatar.
    try { performer.clearBackground({ force: true }); } catch { /* Continue cleanup. */ }
    controller?.discardTurn();
    lip.resetClock();
    lip.resetTracking();
    try { performer.clearBackground({ force: true }); } catch { /* Continue cleanup. */ }
    try { performer.clear({ force: true }); } catch { /* Continue cleanup. */ }
  }

  function dispose() {
    disposed = true;
    for (const id of frames) cancelFrame(id);
    frames.clear();
  }

  return { initialize, stopLipSync, playbackHint, activate, finishAnimation, forceStop, dispose,
    discardTurn: () => controller?.discardTurn() };
}
