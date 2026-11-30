import { createEmotionReactions } from "./emotion-reactions.js";
import { createConversationGesture } from "./conversation-gesture.js";

/** Own the procedural gesture library and its emotion-to-pose routing.
 * Ports read the current avatar when called; construction samples no bound state.
 * Authored, locomotion and game poses keep their existing owners.
 */
export function createProceduralReactions({
  getContext,
  writePose,
  hipSwing,
  defineExpression,
  setFingerToIdle,
  setBlinkRhythm,
  layingDownPosition,
  authored,
  volley,
  walk,
}) {
  const {
    hearingReaction,
    surprisedReaction,
    disappointedReaction,
    angryReaction,
    takingPhotoReaction,
    positiveReaction,
    negativeReaction,
  } = createEmotionReactions({
    getContext,
    writePose,
    hipSwing,
    defineExpression,
    setFingerToIdle,
    setBlinkRhythm,
  });
  const { talkativeReaction } = createConversationGesture({
    getContext,
    writePose,
    hipSwing,
    defineExpression,
    setFingerToIdle,
  });

  function apply(emotion, vrm, t, deltaTime, body) {
    switch (emotion) {
      case "hearing":
        hearingReaction(vrm, t, body);
        break;
      case "talkative":
        talkativeReaction(vrm, t, deltaTime, body);
        break;
      case "disappointed":
        disappointedReaction(vrm, t, body);
        break;
      case "surprised":
        surprisedReaction(vrm, t, body);
        break;
      case "negative":
        negativeReaction(vrm, t, body);
        break;
      case "angry":
        angryReaction(vrm, t, body);
        break;
      case "photo":
        takingPhotoReaction(vrm, t, body);
        break;
      case "positive":
        positiveReaction(vrm, t, body);
        break;
      case "thisWay":
      case "arching":
      case "embarrassed":
      case "reflecting":
        authored(emotion, t);
        break;
      case "layingDown":
        layingDownPosition(vrm, t, body);
        break;
      case "swing":
        hipSwing(vrm, t, body, 1, 0.24, true, deltaTime);
        break;
      case "playVolley":
        volley(vrm, t, body);
        break;
      case "walking":
        walk(vrm, t, body, deltaTime, 1);
        break;
      case "running":
        walk(vrm, t, body, deltaTime, 2);
        break;
      default:
        return false;
    }
    return true;
  }

  return { apply };
}
