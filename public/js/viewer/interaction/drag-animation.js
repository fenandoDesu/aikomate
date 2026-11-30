import { ANIM_LAYER, ANIM_REASON } from '../../avatar-anim/anim-layers.js';

/** Drag overrides the body without cancelling speech clocks or mouth playback. */
export function createDragAnimation({ instances, binding, reaction, controller, claims,
  locomotion, recovery, animation, cancelPet }) {
  function interrupt() {
    const active = binding.ids().active;
    const resting = active ? instances.get(active) : null;
    if (resting?.runtime?.petReaction?.phase !== 'idle') cancelPet(resting);
    locomotion.clear();
    locomotion.schedule();
    const ids = binding.ids();
    const id = ids.owner || ids.active || ids.primary;
    if (!id) return;
    const instance = instances.get(id);
    if (instance?.runtime?.dragRecoveryActive) {
      recovery.clear(instance);
      claims.releaseLocomotion(id, ANIM_REASON.GO_TO);
    }
    if (instance?.runtime?.fall) recovery.clearFall(instance);
    const ctrl = controller(id);
    const alreadyDragging = Boolean(ctrl?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG));
    const runtime = binding.runtime();
    if (runtime && !alreadyDragging) {
      const current = reaction.read();
      runtime.dragResume = {
        emotion: current.emotion, reactionSource: current.source, isReacting: current.reacting,
        speechTagsActive: current.tags, hadSpeechBody: Boolean(ctrl?.has(ANIM_LAYER.SPEECH_EMOTION)),
        speechReason: ctrl?.hasReason(ANIM_LAYER.SPEECH_EMOTION, ANIM_REASON.SPEECH_REACTIONS)
          ? ANIM_REASON.SPEECH_REACTIONS
          : ctrl?.hasReason(ANIM_LAYER.SPEECH_EMOTION, ANIM_REASON.EMOTION) ? ANIM_REASON.EMOTION : null,
      };
    }
    // Keep stopClip's soft blend: drag does not write the chest/upperChest,
    // and clearing it would freeze those bones on the last authored sample.
    animation.stopClip();
    animation.clearIdle();
    claims.releaseLocomotion(id);
    if (ctrl?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT)) claims.releaseSit(id);
    if (ctrl?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.ENTRY)) claims.releaseEntry(id);
    if (ctrl?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.FALL)) claims.releaseFall(id);
    claims.claimDrag(id);
    animation.unlock();
  }

  function ensure() {
    const ids = binding.ids(), id = ids.active || ids.primary;
    if (!id || !binding.isOwner(id)) {
      if (id) claims.releaseDrag(id);
      return;
    }
    if (controller(id)?.hasReason(ANIM_LAYER.OVERRIDE, ANIM_REASON.DRAG)) {
      animation.stopClip();
      animation.clearIdle();
      return;
    }
    interrupt();
  }

  function restore(instance) {
    if (!instance?.vrm || instances.get(instance.id) !== instance) return;
    if (!instance.runtime) {
      claims.releaseDrag(instance.id);
      return;
    }
    const resume = instance.runtime.dragResume || null;
    instance.runtime.dragResume = null;
    if (!resume) {
      claims.releaseDrag(instance.id);
      binding.withAvatar(instance, animation.settle);
      return;
    }
    binding.withAvatar(instance, () => {
      claims.releaseDrag(instance.id);
      animation.settle();
      const current = reaction.read();
      const emotion = resume.emotion || 'neutral';
      const speaking = current.speaking || current.tags || resume.speechTagsActive;
      if (speaking && (resume.reactionSource === 'speech' || current.tags)) {
        reaction.write({ emotion: emotion !== 'neutral' ? emotion : current.emotion !== 'neutral' ? current.emotion : 'talkative',
          source: 'speech', reacting: true });
        claims.claimSpeechBody(instance.id, ANIM_REASON.SPEECH_REACTIONS);
      } else if (emotion !== 'neutral' || resume.hadSpeechBody) {
        reaction.write({ emotion, source: resume.reactionSource || current.source,
          reacting: Boolean(resume.isReacting) || emotion !== 'neutral' });
        const reason = resume.speechReason || (resume.reactionSource === 'speech' ? ANIM_REASON.SPEECH_REACTIONS : ANIM_REASON.EMOTION);
        claims.claimSpeechBody(instance.id, reason);
      } else {
        reaction.write({ emotion: 'neutral', reacting: false });
      }
    });
  }

  return { interrupt, ensure, restore };
}
