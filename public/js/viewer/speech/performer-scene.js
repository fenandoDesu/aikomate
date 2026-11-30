import { ANIM_LAYER, ANIM_REASON } from "../../avatar-anim/anim-layers.js";
import { createSpeechPerformer } from "./performer.js";

/** Bind performer thinking/cleanup to the scene's current avatar scope.
 * The performer owns selection and tracking; these callbacks own its scene writes.
 * Bound views are stable live accessors, never a captured avatar-state snapshot.
 */
export function createSpeechPerformerScene({
  behavior,
  bodyPlayback,
  withInstance,
  microphoneHeld,
  cancelSequence,
  stopClip,
  playReactions,
  coordinator,
  getController,
  roster,
  ...performer
}) {
  return createSpeechPerformer({
    ...performer,
    roster,
    animation: {
      clearPreviousThinking: () => {
        behavior.emotion = "neutral";
        behavior.reacting = false;
        behavior.source = null;
        stopClip();
      },
      beginThinking: () => {
        void playReactions(
          [{ reactionType: "reflecting", duration: null }],
          "turn",
        );
      },
      beginBackground: (instance) => {
        withInstance(instance, () => {
          behavior.emotion = "reflecting";
          behavior.reacting = true;
          behavior.source = "turn";
          bodyPlayback.locked = false;
          bodyPlayback.paused = false;
        });
        coordinator.claimSpeechBody(instance.id, ANIM_REASON.EMOTION);
      },
      clearHold: (instance, { force }) => {
        let cleared = true;
        withInstance(instance, () => {
          if (!force && microphoneHeld()) {
            cleared = false;
            return;
          }
          cancelSequence(instance);
          behavior.emotion = "neutral";
          behavior.reacting = false;
          behavior.source = null;
          bodyPlayback.paused = false;
          bodyPlayback.pauseUntil = 0;
          bodyPlayback.locked = false;
          stopClip();
          bodyPlayback.idle = null;
          if (instance.runtime) {
            instance.runtime.currentEmotion = "neutral";
            instance.runtime.IsReacting = false;
            instance.runtime.activeReactionSource = null;
            instance.runtime.animationLocked = false;
          }
        });
        return cleared;
      },
      release: (id) => {
        coordinator.releaseSpeechBody(id, null);
        if (
          roster.get(id)?.vrm &&
          !getController(id)?.hasReason(ANIM_LAYER.LOCOMOTION, ANIM_REASON.TURN)
        ) {
          coordinator.releaseLocomotion(id);
        }
      },
    },
  });
}
