import { speechTurnLog } from "./speech-turn-log.js";

/**
 * Unified per-turn segment queue for captions, tag reactions, and lip-sync timing.
 * Viewer injects VRM/animation callbacks; no proactive vs user branching here.
 */
function hasPlayablePhonemes(data) {
  return Array.isArray(data?.phonemes) && data.phonemes.length > 0;
}

export function createSpeechTurnController(handlers) {
  const deferPlaybackUntilAudio = () => {
    const value = handlers.deferPlaybackUntilAudio;
    if (typeof value === "function") return Boolean(value());
    return Boolean(value);
  };
  let phase = "idle";
  let playbackStarted = false;
  let audioPlaybackConfirmed = false;
  /** @type {Record<string, unknown> | null} */
  let pendingStartSpeechData = null;
  /** @type {{ text: string, phonemes?: unknown[] }[]} */
  let segmentQueue = [];
  /** @type {Record<string, unknown>[]} */
  let pendingAudioPlayingEvents = [];
  let lastQueuedText = "";

  function resetQueue() {
    segmentQueue = [];
    playbackStarted = false;
    audioPlaybackConfirmed = false;
    pendingStartSpeechData = null;
    pendingAudioPlayingEvents = [];
    lastQueuedText = "";
    phase = "idle";
  }

  function sameCaptionText(a, b) {
    return String(a || "").replace(/\s+/g, " ").trim()
      === String(b || "").replace(/\s+/g, " ").trim();
  }

  function mergeQueuedSegmentExtras(target, extras) {
    if (!target || !extras) return;
    if (Array.isArray(extras.phonemes) && extras.phonemes.length) {
      if (!Array.isArray(target.phonemes) || !target.phonemes.length) {
        target.phonemes = extras.phonemes;
      }
    }
  }

  function flushPendingAudioPlayingEvents() {
    const pending = pendingAudioPlayingEvents;
    pendingAudioPlayingEvents = [];
    for (const data of pending) {
      // Preserve original receive time so lip-sync can catch up if these
      // events were queued behind start_speech / beginPlayback.
      handlers.onSpeechAudioPlaying?.(data);
    }
  }

  function stampAudioPlayingEvent(data) {
    if (!data || typeof data !== "object") return data;
    if (Number.isFinite(Number(data._receivedAtMs))) return data;
    return { ...data, _receivedAtMs: performance.now() };
  }

  function emitSegment(segment) {
    const text = String(segment?.text || "");
    if (!text.trim()) return;
    speechTurnLog("segment", "emit", { chars: text.length });
    handlers.onSegment?.(segment);
    if (segment.phonemes?.length) {
      handlers.onSentenceChunkFallback?.({
        text,
        phonemes: segment.phonemes,
      });
    }
  }

  function flushSegmentQueue() {
    const pending = segmentQueue;
    segmentQueue = [];
    speechTurnLog("segment", "flush", { count: pending.length });
    for (const segment of pending) {
      emitSegment(segment);
    }
  }

  function queueSegment(text, extras = {}) {
    const raw = String(text || "");
    if (!raw.trim()) return;
    if (sameCaptionText(raw, lastQueuedText)) {
      if (!playbackStarted && segmentQueue.length) {
        mergeQueuedSegmentExtras(segmentQueue[segmentQueue.length - 1], extras);
      }
      return;
    }
    lastQueuedText = raw;
    if (playbackStarted) {
      emitSegment({ text: raw, ...extras });
      return;
    }
    segmentQueue.push({ text: raw, ...extras });
    speechTurnLog("segment", "queued", {
      chars: raw.length,
      pending: segmentQueue.length,
    });
  }

  function beginPlayback(data) {
    phase = "playing";
    playbackStarted = true;
    speechTurnLog("lifecycle", "beginPlayback", {
      proactive: Boolean(data?.proactive),
      kind: data?.kind || null,
      phonemes: Array.isArray(data?.phonemes) ? data.phonemes.length : 0,
    });
    handlers.onBeginPlayback?.(data);
    flushSegmentQueue();
    flushPendingAudioPlayingEvents();
  }

  function tryBeginPlaybackFromPending(data) {
    if (playbackStarted) return;
    const payload = {
      ...(pendingStartSpeechData || {}),
      ...data,
      phonemes: data?.phonemes ?? pendingStartSpeechData?.phonemes,
      audioDuration: data?.audioDuration ?? pendingStartSpeechData?.audioDuration,
    };
    if (!hasPlayablePhonemes(payload)) {
      pendingStartSpeechData = payload;
      speechTurnLog("lifecycle", "deferred beginPlayback", { reason: "no_phonemes" });
      return;
    }
    if (deferPlaybackUntilAudio() && !audioPlaybackConfirmed) {
      pendingStartSpeechData = payload;
      speechTurnLog("lifecycle", "deferred beginPlayback", { reason: "await_audio" });
      return;
    }
    pendingStartSpeechData = null;
    beginPlayback(payload);
  }

  function handleSpeechEvent(eventType, data) {
    switch (eventType) {
      case "start_speech":
        phase = "accumulating";
        pendingStartSpeechData = data;
        handlers.onSpeechTurnStart?.(data);
        tryBeginPlaybackFromPending(data);
        break;

      case "speech_sentence":
        queueSegment(data?.text);
        break;

      case "sentence_chunk":
        queueSegment(data?.text || "", { phonemes: data?.phonemes });
        break;

      case "sentence_audio_chunk_meta":
        handlers.onChunkMeta?.(data);
        break;

      case "sentence_audio_end":
        handlers.onChunkEnd?.();
        break;

      case "update_phonemes":
        speechTurnLog("lipsync", "update_phonemes", {
          phonemes: Array.isArray(data?.phonemes) ? data.phonemes.length : 0,
        });
        if (!playbackStarted) {
          tryBeginPlaybackFromPending(data);
        }
        handlers.onUpdatePhonemes?.(data);
        break;

      case "speech_playback_end":
        speechTurnLog("lifecycle", "playback_end_hint");
        handlers.onPlaybackEndHint?.();
        break;

      case "speech_audio_playing": {
        const stamped = stampAudioPlayingEvent(data);
        if (!playbackStarted) {
          // Audio can start before the viewer finishes beginPlayback. Queue the
          // event but keep its receive timestamp so the mouth clock can catch up.
          pendingAudioPlayingEvents.push(stamped);
          speechTurnLog("lifecycle", "queued speech_audio_playing", {
            playing: Boolean(stamped?.playing),
            pending: pendingAudioPlayingEvents.length,
          });
          if (stamped?.playing) {
            audioPlaybackConfirmed = true;
          }
          if (
            pendingStartSpeechData
            && hasPlayablePhonemes(pendingStartSpeechData)
            && (!deferPlaybackUntilAudio() || audioPlaybackConfirmed)
          ) {
            tryBeginPlaybackFromPending(pendingStartSpeechData);
          }
          break;
        }
        handlers.onSpeechAudioPlaying?.(stamped);
        break;
      }

      case "end_speech":
        speechTurnLog("lifecycle", "endTurn", {
          replyLen: String(data?.reply_text || "").length,
        });
        phase = "ending";
        handlers.onEndTurn?.(data);
        resetQueue();
        break;

      default:
        break;
    }
  }

  function discardTurn() {
    speechTurnLog("lifecycle", "discard");
    resetQueue();
    handlers.onDiscard?.();
  }

  function isPlaybackStarted() {
    return playbackStarted;
  }

  function isSpeechPipelineActive() {
    return phase === "accumulating" || phase === "playing" || playbackStarted;
  }

  return {
    handleSpeechEvent,
    discardTurn,
    isPlaybackStarted,
    isSpeechPipelineActive,
    resetQueue,
  };
}

export const SPEECH_TURN_EVENTS = new Set([
  "start_speech",
  "speech_sentence",
  "sentence_chunk",
  "sentence_audio_chunk_meta",
  "sentence_audio_end",
  "update_phonemes",
  "end_speech",
  "speech_playback_end",
  "speech_audio_playing",
]);
