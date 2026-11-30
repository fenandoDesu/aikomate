import { ANIM_LAYER, ANIM_REASON } from '../../avatar-anim/anim-layers.js';

const ACTIVITY_OR_LOCOMOTION_EMOTIONS = new Set([
  'neutral', 'extendingArms', 'consuming', 'playVolley', 'walking', 'running',
]);

/** Reconcile runtime intent with layer ownership; actual pose writers run elsewhere. */
export function createRuntimeLayers({ read, controller, claims, consumableOwns, volleyOwns,
  locomotion, dragRecovering, speechActive, logSit }) {
  function sync() {
    const { id } = read();
    if (!id) return;
    const ctrl = controller(id);
    if (!ctrl) return;
    if (ctrl.has(ANIM_LAYER.OVERRIDE)) {
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      return;
    }
    if (read().sitting) {
      if (!consumableOwns(id) && !volleyOwns(id)) {
        if (!ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT)) logSit(id, read().surface);
        claims.sit(id);
      }
    } else claims.releaseSit(id);

    const busy = locomotion.busy() || locomotion.turning();
    const recovering = dragRecovering();
    const turning = locomotion.turning();
    // Root turns and drag recovery retain locomotion even under a speech emotion.
    if ((turning || busy) && !ctrl.isActivityBodyOwned()
      && (turning || recovering || !ctrl.isDominant(ANIM_LAYER.SPEECH_EMOTION))) {
      claims.locomotion(id, recovering ? ANIM_REASON.GO_TO : turning ? ANIM_REASON.TURN : ANIM_REASON.IDLE_ROAM);
    } else if (!busy && !turning) claims.releaseLocomotion(id);

    const emotionOwnsSpeech = !recovering && !turning && !ACTIVITY_OR_LOCOMOTION_EMOTIONS.has(read().emotion);
    if (emotionOwnsSpeech && !ctrl.isActivityBodyOwned() && !ctrl.has(ANIM_LAYER.OVERRIDE)) {
      if (!ctrl.has(ANIM_LAYER.SPEECH_EMOTION)) claims.speech(id, ANIM_REASON.EMOTION);
    } else if (!emotionOwnsSpeech && ctrl.hasReason(ANIM_LAYER.SPEECH_EMOTION, ANIM_REASON.EMOTION)
      && !speechActive()) claims.releaseSpeech(id, ANIM_REASON.EMOTION);
  }

  return { sync };
}
