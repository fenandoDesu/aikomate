import { ANIM_REASON } from "../../avatar-anim/anim-layers.js";

/** Scene-wide speech-tag lifetime and local-audio reaction transitions.
 * Tags survive audio gaps and temporary avatar bindings. Per-avatar pose state,
 * sentence generations and speaker selection remain with their existing owners.
 */
export function createSpeechReactionPlayback({
  instances,
  performer,
  performerId,
  behavior,
  scope,
  sentences,
  cancelSequence,
  resetBody,
  releaseBody,
  claimBody,
}) {
  let tagsActive = false;

  function cancel() {
    sentences.cancel();
    tagsActive = false;
    resetBody({ stop: true });
    releaseBody(ANIM_REASON.SPEECH_REACTIONS);
    if (behavior.source === "speech") behavior.source = null;
  }

  function beginLocal() {
    const speakerId = String(performerId() || "").trim();
    if (!speakerId) return;
    const instance = instances.get(speakerId);
    if (!instance?.vrm) return;
    performer.forgetBackground(speakerId);
    performer.clearTracking(speakerId);
    performer.clearOthers(speakerId);
    scope(instance, () => {
      if (!tagsActive) {
        cancelSequence();
        resetBody({ stop: true });
        behavior.emotion = "talkative";
      }
      behavior.reacting = true;
      behavior.source = "speech";
      claimBody(ANIM_REASON.SPEECH_REACTIONS);
    });
  }

  return {
    get tagsActive() {
      return tagsActive;
    },
    set tagsActive(value) {
      tagsActive = value;
    },
    cancel,
    beginLocal,
  };
}
