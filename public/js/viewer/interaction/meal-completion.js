const MEAL_EMOTIONS = new Set(['extendingArms', 'consuming', 'angry']);
const SPEECH_SOURCES = new Set(['mic', 'speech', 'turn']);

/** Unwinds meal participation while retaining independent speech/thinking ownership. */
export function createMealCompletion({ instances, endOffer, clearMotion, clearStaleDragging,
  withInstance, animation, roots, speech, objects, reset }) {
  function releaseParticipant(instance, participated, eaterId, keepingThought) {
    const id = instance.id;
    const position = roots.position();
    const snapshot = participated && position ? { x: position.x, y: position.y, z: position.z } : null;
    let state = animation.read();
    if (MEAL_EMOTIONS.has(state.emotion) && !state.speaking) animation.clearMealPose();
    // A non-eater's pending reply is independent of the meal ending.
    if (keepingThought && id !== eaterId) return;
    animation.clearWalking();
    animation.releaseWalking(id);
    state = animation.read();
    if (!state.speaking && !SPEECH_SOURCES.has(state.source) && state.emotion !== 'reflecting') speech.releaseBody(id);
    if (id === eaterId || !keepingThought) animation.unlock(animation.read().emotion === 'reflecting');
    const current = roots.position();
    if (snapshot && current) current.set(snapshot.x, snapshot.y, snapshot.z);
    if (participated) roots.sync(instance);
    if (participated && instance.runtime?.isStandingOnSurface) roots.replant(instance.runtime);
  }

  function end(skipRemove = false) {
    const { objectKey, eaterId, participantIds } = endOffer();
    const participants = new Set(participantIds);
    clearMotion();
    clearStaleDragging();
    for (const [id, instance] of instances) {
      if (!instance?.vrm) continue;
      const keepingThought = speech.keepThought(id);
      withInstance(instance, () => releaseParticipant(instance, participants.has(id), eaterId, keepingThought));
    }
    for (const [id, instance] of instances) {
      if (instance?.vrm && !participants.has(id)) roots.confine(instance);
    }
    // Clearing the performer can rebind focus and retarget an in-flight reply.
    try { if (!speech.active()) speech.clearPerformer(); }
    catch { /* Performer teardown must not prevent object/clip cleanup. */ }
    if (!skipRemove && objectKey && objects.has(objectKey)) objects.remove(objectKey);
    reset.clips();
    if (speech.pending()) speech.flush();
    if (!animation.read().speaking) reset.mouth();
  }

  return { end };
}
