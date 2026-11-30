import { ANIM_LAYER, ANIM_REASON } from '../../avatar-anim/anim-layers.js';
import { shouldStopCompetingVrma } from '../../avatar-anim/animation-catalog.js';

/**
 * Selects one body writer from the avatar's dominant animation layer.
 * Adapters operate on the current synchronous binding. Consumable poses are
 * advanced by the scene activity pass before this dispatcher runs.
 */
export function createAvatarBodyDispatcher({ active, ownership, drag, speech,
  activity, locomotion, idle, now = () => performance.now() }) {
  function sit(id, step, time) {
    if (activity.musicPlaying() && !activity.sleepRequired(id) && !drag.active() && !drag.ownsActive()) {
      void activity.stand(id);
      return;
    }
    if (activity.startRest()) return;
    activity.sitTick(step, time);
    const state = activity.sitState();
    if (state.sitting && !drag.active() && !state.corner) activity.sitPose(time, state.variation);
  }

  function tickActivity(id, reason, step, time) {
    if (reason === ANIM_REASON.VOLLEY || activity.volleyOwns(id)) {
      activity.volley(step, time);
    } else if (reason === ANIM_REASON.SIT) {
      sit(id, step, time);
    } else if (reason === ANIM_REASON.AUTONOMOUS_REST) {
      activity.rest(id, step, time);
    }
    // Post-meal and consumable layers own their poses elsewhere.
  }

  function tickSpeech(step, time) {
    if (locomotion.turning()) return;
    const emotion = speech.emotion();
    if (emotion !== 'neutral' && emotion !== 'extendingArms' && emotion !== 'consuming') {
      speech.react(step, time);
    } else {
      idle.bones(time); // An empty speech layer must not freeze the skeleton.
    }
  }

  function tickLocomotion(id, step, time) {
    if (!locomotion.busy()) {
      ownership.releaseLocomotion(id);
      idle.tick(step, time);
      return;
    }
    // Preserve the catalog walk/run action; stop only a competing idle/reaction.
    if (shouldStopCompetingVrma(locomotion.clipState())) drag.stopClips();
    if (locomotion.canWalk()) {
      const timestamp = now();
      const stillBusy = locomotion.walk(timestamp, step, time);
      if (stillBusy) idle.extendPause(timestamp);
    }
    if (!locomotion.turning() && !locomotion.walking()) idle.bones(time);
  }

  return {
    tick(step, time) {
      const context = active();
      if (!context.model) return;
      const { id } = context;
      const dominant = ownership.dominant(id);
      if (drag.ownsActive() || drag.active()
        || (dominant.layer === ANIM_LAYER.OVERRIDE && dominant.reason === ANIM_REASON.DRAG)) {
        drag.stopClips();
        ownership.sync();
        return;
      }
      // Drag can interrupt a rise; every other body writer yields to its anchor.
      if (ownership.footAnchored()) return;
      // Entry, falling and other overrides keep their existing VRMA alive.
      if (dominant.layer === ANIM_LAYER.OVERRIDE) {
        ownership.sync();
        return;
      }
      ownership.sync();
      const refreshed = ownership.dominant(id);
      ownership.note(id, refreshed);
      if (refreshed.layer === ANIM_LAYER.SPEECH_EMOTION && speech.orphaned(id)) {
        speech.clearOrphan(id);
        idle.tick(step, time);
        return;
      }
      switch (refreshed.layer) {
        case ANIM_LAYER.ACTIVITY: tickActivity(id, refreshed.reason, step, time); break;
        case ANIM_LAYER.SPEECH_EMOTION: tickSpeech(step, time); break;
        case ANIM_LAYER.LOCOMOTION: tickLocomotion(id, step, time); break;
        default: idle.tick(step, time);
      }
    },
  };
}
