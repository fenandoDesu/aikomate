/** Coordinate speech/emotion body writers with drag, seats and locomotion.
 * All state reads are live: selecting a speaker or stopping a clip can change
 * the bound avatar synchronously. No model, runtime or action is retained.
 */
export function createReactionPosePolicy({ read, write, ids, runtime, instance,
  claims, activity, animation, speech, poses }) {
  function bodyClaim(reason, release = false) {
    const { performer, active, primary } = ids();
    const id = performer || active || primary;
    if (!id) return false;
    return release ? claims.release(id, reason) : claims.claim(id, reason);
  }
  function paused() {
    const { active, primary } = ids();
    const id = String(active || primary || '').trim();
    if (!id) return read().dragging || read().sitting;
    if (activity.yields(id) || claims.override(id)) return true;
    return speech.userReply() ? read().dragging : read().dragging || read().sitting;
  }
  function suppressSeated() {
    if (!read().sitting) return;
    // Hearing/reflecting carry conversation state; stale body poses must not
    // become armed again when a seated avatar eventually stands.
    if (read().source === 'speech' && !speech.userReply()
      && !['neutral', 'hearing', 'reflecting'].includes(read().emotion)) write({ emotion: 'neutral' });
  }
  function prepareViewer() {
    const avatar = instance();
    if (avatar?.runtime?.petReaction?.phase !== 'idle') activity.cancelPet(avatar);
    write({ idlePause: false });
    const seatedClip = Boolean(avatar?.runtime?.sitVrmaFile && read().sitting);
    write({ locked: seatedClip });
    if (!seatedClip) animation.stop();
  }
  function prepareSpeech(data = null) {
    speech.select(data);
    activity.resetRest();
    const reflecting = read().emotion === 'reflecting' && ['turn', 'python'].includes(read().source);
    write({ tags: false, idlePause: false, pauseEnd: 0 });
    const seatedClip = Boolean(runtime()?.sitVrmaFile && read().sitting);
    write({ locked: seatedClip, idle: null, random: false });
    const { performer, active, primary } = ids();
    const id = performer || active || primary;
    if (id) speech.clearThinking(id);
    if (!activity.dragOwner(id)) {
      if (!seatedClip) animation.stop();
      bodyClaim(claims.reason);
    }
    animation.cancelSequence();
    write({ source: 'speech', reacting: true });
    speech.resetClip({ stop: true });
    if (!reflecting) {
      if (read().local && !speech.audioStarted() && !speech.audioPlaying()) {
        // Python buffers local TTS; keep reflecting until audio starts.
        speech.reflect();
      } else write({ emotion: 'talkative', reacting: true });
    }
    if (!read().local) write({ tags: true });
  }
  function tick(model, time, delta, body) {
    if (!model || read().emotion === 'neutral' || activity.turning() || activity.dragActive()) return;
    if (activity.tutorial() && ['walking', 'running'].includes(read().emotion)) {
      write({ emotion: 'neutral', reacting: false });
      activity.clearRoam();
      return;
    }
    write({ reacting: true, random: false });
    if (read().source === 'speech' && (read().emotion === 'talkative' || animation.resolve(read().emotion))) {
      speech.ensureClip(read().emotion);
      return;
    }
    animation.stop();
    // Stop callbacks may change the emotion, so select the writer afterward.
    if (!poses.apply(read().emotion, model, time, delta, body)) write({ emotion: 'neutral' });
  }
  return { bodyClaim, paused, suppressSeated, prepareViewer, prepareSpeech, tick };
}
