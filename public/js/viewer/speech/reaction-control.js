/** Routes microphone reactions and releases holds without taking ownership of speech. */
export function createReactionControl({ read, micRecording, speechTags, userSpeech,
  composeSession, pipelineActive, groupBusy, proactiveActive, cancelSequence,
  cancelTimeline, clearReaction, releaseBody, softIdle, resetIdle, instances, bindPrimary,
  withInstance, faceForward, play, setPerformer, thinkingInstructions }) {
  function micHeld() {
    if (!micRecording()) return false;
    const state = read();
    return state.source === 'mic' && state.emotion === 'hearing';
  }

  function releaseHeld(options = {}) {
    // Late discard/stop events must retain hearing while the user records.
    if (micHeld()) {
      cancelTimeline();
      return;
    }
    cancelSequence();
    cancelTimeline();
    clearReaction({ stopAnimation: true });
    releaseBody();
    if (options.softIdle) softIdle();
    else resetIdle();
  }

  function releaseStale() {
    if (read().speaking || speechTags() || micHeld()) return;
    clearReaction();
  }

  function awaitingReply() {
    if (speechTags()) return false;
    if (userSpeech()) {
      const state = read();
      if (!state.local || state.audioStarted || state.audioPlaying) return false;
    }
    const session = composeSession();
    if (session.awaitingSpeech || (session.active && session.phase !== 'speaking')) return true;
    const state = read();
    if (state.local && pipelineActive() && !state.audioStarted && !state.audioPlaying) return true;
    if (state.performerId) return true;
    if (groupBusy()) return false;
    return proactiveActive();
  }

  function releaseNeutral() {
    if (userSpeech()) releaseStale();
    else releaseHeld();
  }

  function onVoice(event) {
    const type = event.detail?.reactionType;
    if (!type) return;
    if (type === 'neutral') {
      // Explicit mic neutral ends hearing even when recording is still active.
      cancelSequence();
      cancelTimeline();
      clearReaction({ stopAnimation: true, resetIdle: true });
      return;
    }
    const state = read();
    const id = String(event.detail?.avatarId || event.detail?.avatar_id || state.primaryId || '').trim();
    const target = instances.get(id);
    if (target?.vrm && (state.primaryId !== id || state.vrm !== target.vrm)) {
      bindPrimary(target, { resetPosition: false, playEntry: false });
    }
    if (type === 'hearing') {
      const primaryId = read().primaryId;
      const hearTarget = id && instances.has(id) ? instances.get(id) : instances.get(primaryId);
      // Only the addressed avatar turns; other avatars retain their activities.
      if (hearTarget?.vrm) withInstance(hearTarget, () => faceForward(hearTarget));
    }
    void play([{ reactionType: type, duration: null }], 'mic');
  }

  function onThinking(event) {
    if (micRecording()) return;
    const state = read();
    if (state.source === 'mic' || state.emotion === 'hearing') {
      cancelSequence();
      // Preserve the pose briefly until the thinking reaction takes ownership.
      clearReaction({ keepEmotion: true });
    }
    const id = String(event.detail?.avatarId || event.detail?.avatar_id
      || event.detail?.speakerId || read().primaryId || '').trim();
    if (id) setPerformer(id, { startThinking: true });
    else void play(event.detail?.instructions ?? thinkingInstructions, 'turn');
  }

  return { micHeld, releaseHeld, releaseStale, awaitingReply, releaseNeutral, onVoice, onThinking };
}
