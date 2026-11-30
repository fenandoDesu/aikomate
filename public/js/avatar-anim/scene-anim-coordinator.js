import { ANIM_LAYER, ANIM_REASON } from "./anim-layers.js";

/**
 * Scene-level multi-avatar animation intents.
 * Does not write poses — only claims/releases per-avatar layers so each
 * AvatarAnimController can decide who owns the body this frame.
 *
 * @param {{ getController: (avatarId: string) => import("./avatar-anim-controller.js").AvatarAnimController | null }} deps
 */
export function createSceneAnimCoordinator(deps = {}) {
  const getController = typeof deps.getController === "function"
    ? deps.getController
    : () => null;

  function forEachId(ids, fn) {
    if (!Array.isArray(ids)) return;
    for (const raw of ids) {
      const id = String(raw || "").trim();
      if (!id) continue;
      const ctrl = getController(id);
      if (ctrl) fn(ctrl, id);
    }
  }

  function get(id) {
    return getController(String(id || "").trim());
  }

  /** True when ACTIVITY is a consumable reason (reach or chew). */
  function isConsumableActivity(ctrl) {
    return (
      ctrl?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_REACH)
      || ctrl?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_CONSUME)
    );
  }

  return {
    beginConsumableReach(participantIds) {
      forEachId(participantIds, (ctrl) => {
        ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
        ctrl.release(ANIM_LAYER.LOCOMOTION);
        ctrl.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_REACH);
      });
    },

    beginConsumableConsume(recipientId, otherIds = []) {
      // Non-recipients must fully drop meal ACTIVITY — a reason-mismatched
      // release leaves them frozen (no offer poses, no idle writers).
      forEachId(otherIds, (ctrl) => {
        ctrl.release(ANIM_LAYER.ACTIVITY);
        ctrl.release(ANIM_LAYER.LOCOMOTION);
      });
      const recipient = get(recipientId);
      if (recipient) {
        recipient.release(ANIM_LAYER.SPEECH_EMOTION);
        recipient.release(ANIM_LAYER.ACTIVITY);
        recipient.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_CONSUME);
      }
    },

    endConsumable(participantIds) {
      // Always drop ACTIVITY for meal participants. A reason-mismatched leftover
      // (or empty reason) used to leave avatars with no body writer → freeze.
      // Sit re-claims next tick via syncRuntimeAnimLayers if still on a surface.
      forEachId(participantIds, (ctrl) => {
        ctrl.release(ANIM_LAYER.ACTIVITY);
      });
    },

    claimVolley(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (isConsumableActivity(ctrl)) return false;
      ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      ctrl.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.VOLLEY);
      return true;
    },

    releaseVolley(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      return ctrl.release(ANIM_LAYER.ACTIVITY, ANIM_REASON.VOLLEY);
    },

    claimSit(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (ctrl.has(ANIM_LAYER.OVERRIDE)) return false;
      if (isConsumableActivity(ctrl)) return false;
      if (ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.VOLLEY)) return false;
      if (ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT)) return true;
      ctrl.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT);
      return true;
    },

    releaseSit(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT) ?? false;
    },

    claimAutonomousRest(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl || ctrl.has(ANIM_LAYER.OVERRIDE) || isConsumableActivity(ctrl)) return false;
      if (ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.VOLLEY)) return false;
      ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      ctrl.release(ANIM_LAYER.ACTIVITY);
      ctrl.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.AUTONOMOUS_REST);
      return true;
    },

    releaseAutonomousRest(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.ACTIVITY, ANIM_REASON.AUTONOMOUS_REST) ?? false;
    },

    claimPostMeal(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl || ctrl.has(ANIM_LAYER.OVERRIDE)) return false;
      ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      ctrl.release(ANIM_LAYER.ACTIVITY);
      ctrl.claim(ANIM_LAYER.ACTIVITY, ANIM_REASON.POST_MEAL);
      return true;
    },

    releasePostMeal(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.ACTIVITY, ANIM_REASON.POST_MEAL) ?? false;
    },

    claimEntry(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      ctrl.claim(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY);
      return true;
    },

    releaseEntry(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY) ?? false;
    },

    claimFall(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG)) return false;
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL)) return true;
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY)) {
        ctrl.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY);
      }
      ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      ctrl.claim(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL);
      return true;
    },

    releaseFall(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL) ?? false;
    },

    claimLocomotion(avatarId, reason = ANIM_REASON.IDLE_ROAM) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (ctrl.has(ANIM_LAYER.OVERRIDE)) return false;
      if (ctrl.isActivityBodyOwned()) return false;
      // Directed go-to / turn clips must reclaim the body from leftover speech poses
      // (otherwise only root yaw moves and it looks like a spin without the turn anim).
      if (reason === ANIM_REASON.GO_TO || reason === ANIM_REASON.TURN) {
        ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      } else if (ctrl.isDominant(ANIM_LAYER.SPEECH_EMOTION)) {
        return false;
      }
      if (ctrl.hasReason(ANIM_LAYER.LOCOMOTION, reason)) return true;
      ctrl.claim(ANIM_LAYER.LOCOMOTION, reason);
      return true;
    },

    releaseLocomotion(avatarId, reason = null) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      return ctrl.release(ANIM_LAYER.LOCOMOTION, reason);
    },

    claimSpeechBody(avatarId, reason = ANIM_REASON.SPEECH_REACTIONS) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_CONSUME)) {
        return false;
      }
      // Reach owns arms — don't overwrite with speech body mid-offer.
      if (ctrl.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_REACH)) {
        return false;
      }
      // Drag always wins — never steal OVERRIDE while the user is holding them.
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG)) {
        return false;
      }
      // Directed go-to owns the body until the avatar reaches the safe point.
      if (ctrl.hasReason(ANIM_LAYER.LOCOMOTION, ANIM_REASON.GO_TO)) {
        return false;
      }
      // Turn clip owns the body — speech must wait (lip-sync can continue separately).
      if (ctrl.hasReason(ANIM_LAYER.LOCOMOTION, ANIM_REASON.TURN)) {
        return false;
      }
      // Thinking / emotion must preempt leftover entry OVERRIDE (VRMA already done or stuck).
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY)) {
        ctrl.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY);
      }
      if (ctrl.has(ANIM_LAYER.OVERRIDE)) return false;
      if (ctrl.hasReason(ANIM_LAYER.SPEECH_EMOTION, reason)) return true;
      ctrl.release(ANIM_LAYER.LOCOMOTION);
      ctrl.claim(ANIM_LAYER.SPEECH_EMOTION, reason);
      return true;
    },

    releaseSpeechBody(avatarId, reason = ANIM_REASON.SPEECH_REACTIONS) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (reason == null) {
        return ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      }
      return ctrl.release(ANIM_LAYER.SPEECH_EMOTION, reason);
    },

    /** Release speech body on every listed avatar (snack offer preempt). */
    clearSpeechBody(avatarIds) {
      forEachId(avatarIds, (ctrl) => {
        ctrl.release(ANIM_LAYER.SPEECH_EMOTION);
      });
    },

    claimDrag(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG)) return true;
      // Drag cancels entry / fall immediately (same OVERRIDE slot).
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY)) {
        ctrl.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY);
      }
      if (ctrl.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL)) {
        ctrl.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL);
      }
      ctrl.claim(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG);
      return true;
    },

    releaseDrag(avatarId) {
      return get(avatarId)?.release(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG) ?? false;
    },

    /** True when this avatar currently owns drag OVERRIDE. */
    isDragging(avatarId) {
      return Boolean(get(avatarId)?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG));
    },

    isActivityOwned(avatarId) {
      return Boolean(get(avatarId)?.has(ANIM_LAYER.ACTIVITY));
    },

    isConsuming(avatarId) {
      return Boolean(
        get(avatarId)?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_CONSUME),
      );
    },

    isReaching(avatarId) {
      return Boolean(
        get(avatarId)?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.CONSUMABLE_REACH),
      );
    },

    isVolley(avatarId) {
      return Boolean(get(avatarId)?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.VOLLEY));
    },

    hasSpeechBody(avatarId) {
      return Boolean(get(avatarId)?.has(ANIM_LAYER.SPEECH_EMOTION));
    },

    anySpeechBodyActive(avatarIds) {
      if (!Array.isArray(avatarIds)) return false;
      for (const id of avatarIds) {
        if (this.hasSpeechBody(id)) return true;
      }
      return false;
    },

    shouldYieldBodyToActivity(avatarId) {
      const ctrl = get(avatarId);
      if (!ctrl) return false;
      return ctrl.isActivityBodyOwned();
    },

    /**
     * Dominant layer for an avatar (idle if none claimed).
     * @param {string} avatarId
     */
    getDominant(avatarId) {
      return get(avatarId)?.getDominant() ?? {
        layer: ANIM_LAYER.IDLE,
        reason: "",
        meta: {},
        since: 0,
      };
    },
  };
}
