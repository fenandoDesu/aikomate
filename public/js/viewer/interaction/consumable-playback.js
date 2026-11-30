/** Main/ending meal clip sequencing; offer participation and rewards retain their owners. */
export function createConsumablePlayback({ sequences, reachClip, offer, playPose, idleFingers,
  isComplete, resetTimeline, attachKind, leftHandAttachment, edgeBlend, idleBlend,
  endOffer, boostStats, postMeal, proactive, intensity, logger = console }) {
  let disposed = false;

  function resetKind(kind) {
    const sequence = sequences[kind];
    if (sequence?.main) resetTimeline(sequence.main.clip);
    if (sequence?.ending) resetTimeline(sequence.ending.clip);
  }

  function resetAll() {
    for (const kind of Object.keys(sequences)) resetKind(kind);
    resetTimeline(reachClip);
  }

  function resolveStep(sequence) {
    let step = offer.consumeStep ?? 'main';
    if ((step === 'main' || step === 'ending') && sequence[step]) return { step, definition: sequence[step] };
    step = sequence.main ? 'main' : sequence.ending ? 'ending' : null;
    if (step) offer.consumeStep = step;
    return { step, definition: step ? sequence[step] : null };
  }

  async function afterMeal(eaterId, observerIds, objectKey, shouldTrigger) {
    try {
      await postMeal(eaterId, observerIds);
      if (!disposed && shouldTrigger) {
        await proactive.trigger(proactive.itemName(objectKey), { force: proactive.force() });
      }
    } catch (error) {
      // Meal teardown has already completed; a rejected reaction/service call
      // must not become an unhandled rejection in the render loop.
      logger.warn('[consumable] post-meal follow-up failed:', error);
    }
  }

  function finish() {
    const kind = attachKind(), sequence = sequences[kind];
    if (!offer.active) {
      offer.consumeStep = sequence?.main ? 'main' : sequence?.ending ? 'ending' : 'main';
      if (kind) resetKind(kind);
      return;
    }
    const objectKey = offer.objectKey;
    const eaterId = String(offer.recipientId || '').trim();
    const observers = [...(offer.observerIds || [])];
    const shouldTrigger = Boolean(objectKey && !offer.afterMealProactiveRequested && !offer.afterMealProactivePending);
    if (objectKey) boostStats(objectKey);
    edgeBlend();
    idleBlend();
    // Keep ending until endOffer clears it, so object removal recognizes a
    // completed meal rather than cancelling consumption halfway through cleanup.
    endOffer();
    void afterMeal(eaterId, observers, objectKey, shouldTrigger);
  }

  function beginEnding(kind) {
    const sequence = sequences[kind];
    if (!sequence?.ending) { finish(); return; }
    offer.consumeStep = 'ending';
    edgeBlend();
    if (!leftHandAttachment()) offer.attachedToHands = false;
    // Clear per-avatar timeline entries as well as the shared clip fields.
    resetTimeline(sequence.ending.clip);
  }

  function play(kind, time, options = {}) {
    const sequence = sequences[kind];
    if (!sequence) { finish(); return; }
    const { step, definition } = resolveStep(sequence);
    if (!definition) { finish(); return; }
    const animationId = options.animationId ?? definition.animationId;
    playPose(definition.clip, time, { priority: 100, animationId, allowMerge: false },
      definition.poses, 6, intensity, 0.5);
    idleFingers(time, 1, 90, options.fingersAnimId ?? animationId);
    if (!isComplete(definition.clip)) return;
    if (step === 'main' && sequence.ending) beginEnding(kind);
    else finish();
  }

  return { play, finish, beginEnding, resetKind, resetAll, dispose: () => { disposed = true; } };
}
