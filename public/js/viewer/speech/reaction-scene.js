import { ANIM_REASON } from "../../avatar-anim/anim-layers.js";

/**
 * Shared scene boundary for reaction controls, sequences and backend routing.
 * Callers establish the avatar scope. Every operation reads that live binding;
 * this adapter owns no avatar state, playback action, generation or timer.
 */
export function createReactionSceneBinding({
  read,
  inputs,
  stopClip,
  isDragOwner,
  releaseEntry,
  claimBody,
}) {
  function readControl() {
    const state = read();
    return {
      emotion: state.behavior.emotion,
      source: state.behavior.source,
      speaking: state.speaking,
      local: state.local,
      audioStarted: state.lipSync.localAudioStarted,
      audioPlaying: state.lipSync.playing,
      performerId: state.performerId,
      primaryId: state.primaryId,
      vrm: state.model,
    };
  }

  function resetIdle() {
    const { playback } = read();
    playback.paused = false;
    playback.pauseUntil = 0;
  }

  function clearReaction({
    keepEmotion = false,
    stopAnimation = false,
    resetIdle: clearIdle = false,
  } = {}) {
    const { behavior, playback } = read();
    if (!keepEmotion) behavior.emotion = "neutral";
    behavior.source = null;
    behavior.reacting = false;
    if (clearIdle) resetIdle();
    if (stopAnimation) {
      playback.locked = false;
      stopClip();
      playback.idle = null;
    }
  }

  function readSequence() {
    const state = read();
    return {
      emotion: state.behavior.emotion,
      source: state.behavior.source,
      reacting: state.behavior.reacting,
      micRecording: inputs.micRecording(),
      userSpeech: inputs.userSpeech(),
      speechTags: inputs.speechTags(),
      tutorialBlocked: inputs.tutorialBlocked(),
      localAudio:
        state.local &&
        (state.lipSync.localAudioStarted || state.lipSync.playing),
    };
  }

  function prepare(instance, source) {
    const { playback } = read();
    playback.paused = false;
    playback.pauseUntil = 0;
    playback.locked = false;
    stopClip();
    playback.idle = null;
    // Drag retains its entry/body claims until the drag owner releases them.
    if (!isDragOwner(instance.id)) {
      releaseEntry(instance.id);
      claimBody(
        source === "speech"
          ? ANIM_REASON.SPEECH_REACTIONS
          : ANIM_REASON.EMOTION,
      );
    }
  }

  function routingContext() {
    const state = read();
    return {
      performerId: state.performerId,
      speaking: state.speaking || state.lipSync.playing,
      micRecording: inputs.micRecording(),
      userPriority: inputs.userPriority(),
    };
  }

  return {
    control: { read: readControl, clearReaction, resetIdle },
    sequence: {
      readState: readSequence,
      setSource: (source) => {
        read().behavior.source = source;
      },
      setEmotion: (emotion) => {
        read().behavior.emotion = emotion;
      },
      prepare,
    },
    routingContext,
  };
}
