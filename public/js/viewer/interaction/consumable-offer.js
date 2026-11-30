/**
 * One food/drink offer across the scene. Owns participant phases and handoff;
 * the viewer supplies placement, avatar-bound poses, physics and scene claims.
 */
export function createConsumableOffer({ defaultDepth, avatars, placement, animation,
  resetInteraction, getKind, stopSpeech, prepareConsume, consume, notifyAccepted,
  logger = console }) {
  const state = {
    active: false,
    phase: 'walk',
    objectKey: null,
    kind: null,
    targetX: 0,
    targetZ: defaultDepth,
    alignYawToForward: false,
    attachedToHands: false,
    consumableHidden: false,
    consumeStep: 'main',
    statBoostApplied: false,
    afterMealProactiveRequested: false,
    afterMealProactivePending: false,
    participantIds: [],
    observerIds: [],
    recipientId: null,
    // Each avatar approaches its own locked mark before waiting with arms out.
    byAvatar: new Map(),
    homeDisplayId: null,
  };
  const standing = new Map();
  const participants = new Map();

  const captureAvatar = instance => ({ instance, model: instance.vrm, runtime: instance.runtime });

  function ownsAvatar(task) {
    return avatars.get(task.instance.id) === task.instance
      && task.instance.vrm === task.model && task.instance.runtime === task.runtime;
  }

  function resumeAfterStanding(task) {
    const id = task.instance.id;
    if (standing.get(id) !== task || !ownsAvatar(task)) return;
    standing.delete(id);
    const live = state.byAvatar.get(id);
    if (!state.active || live?.phase !== 'standup') return;
    const height = Number(task.model?.scene?.position?.y);
    if (Number.isFinite(height)) {
      live.approachY = height;
      live.targetY = placement.isStanding(task.instance)
        ? height : placement.targetY(task.instance, live.targetZ);
    }
    animation.prepareWalk(task.instance);
    live.phase = 'walk';
  }

  function waitForStanding(instance) {
    const existing = standing.get(instance.id);
    // Re-activating an offer during reverse get_down transfers the continuation
    // to the new approach state, without stopping or replaying that clip.
    if (existing && ownsAvatar(existing)) return;
    const task = captureAvatar(instance);
    standing.set(instance.id, task);
    // Start the reverse clip in this frame; deferring it lets pose preparation
    // stop the clip before the stand-up continuation has been installed.
    let completion;
    try { completion = animation.standUp(instance); }
    catch (error) { completion = Promise.reject(error); }
    Promise.resolve(completion).then(() => resumeAfterStanding(task)).catch(error => {
      if (standing.get(instance.id) !== task) return;
      standing.delete(instance.id);
      if (!ownsAvatar(task)) return;
      state.byAvatar.delete(instance.id);
      // Leave this avatar out of the approach until the next activation;
      // retrying a rejected animation every render frame would flood the log.
      animation.releaseParticipant(instance.id);
      logger.warn('[consumable] stand-up failed:', error);
    });
  }

  function activate(objectKey) {
    const kind = getKind(objectKey);
    if (!kind) return;
    const previous = state.active ? state.byAvatar : null;
    resetInteraction();
    const participantIds = avatars.participants();
    for (const id of state.participantIds) {
      if (!participantIds.includes(id)) {
        standing.delete(id);
        animation.releaseParticipant(id);
      }
    }
    Object.assign(state, {
      active: true, phase: 'walk', objectKey, kind, alignYawToForward: false,
      statBoostApplied: false, afterMealProactiveRequested: false,
      afterMealProactivePending: false, recipientId: null,
      participantIds, observerIds: [], byAvatar: new Map(),
    });
    const display = placement.display();
    if (display) state.homeDisplayId = display.id;
    participants.clear();

    for (const id of participantIds) {
      const instance = avatars.get(id);
      if (instance) participants.set(id, captureAvatar(instance));
      avatars.capture(instance);
      const pending = standing.get(id);
      // A replacement avatar can reuse an ID, but cannot inherit the old rig's
      // get_down callback or its locked approach height.
      const prior = !pending || ownsAvatar(pending) ? previous?.get(id) : null;
      const target = placement.target(instance);
      const currentY = Number(instance?.vrm?.scene?.position?.y);
      const needsStandUp = prior?.phase === 'standup' || animation.needsStandUp(instance);
      const fromPrior = (name, fallback) => prior?.phase === 'standup' && Number.isFinite(prior[name])
        ? prior[name] : fallback;
      state.byAvatar.set(id, {
        phase: needsStandUp ? 'standup' : 'walk',
        targetX: fromPrior('targetX', target.x),
        targetY: fromPrior('targetY', placement.isStanding(instance) && Number.isFinite(currentY)
          ? currentY : placement.targetY(instance, target.z)),
        targetZ: fromPrior('targetZ', target.z),
        approachY: fromPrior('approachY', currentY),
        alignYawToForward: false,
      });
      if (!instance?.vrm) continue;
      if (needsStandUp) waitForStanding(instance);
      else {
        standing.delete(id);
        animation.prepareWalk(instance);
      }
    }
    animation.beginReach(participantIds);
    const center = placement.target();
    state.targetX = center.x;
    state.targetZ = center.z;
  }

  function accept(recipient, objectKey) {
    if (!state.active || state.objectKey !== objectKey || state.phase === 'consuming' || !recipient?.vrm) return false;
    const recipientId = recipient.id;
    const observers = state.participantIds.filter(id => id !== recipientId);
    stopSpeech();
    state.phase = 'consuming';
    state.recipientId = recipientId;
    state.consumeStep = 'main';
    standing.clear();
    prepareConsume();
    for (const id of observers) {
      state.byAvatar.delete(id);
      animation.releaseParticipant(id);
    }
    state.observerIds = observers;
    state.participantIds = [recipientId];
    state.byAvatar.delete(recipientId);
    animation.beginConsume(recipientId, observers);
    consume(recipient);
    notifyAccepted({ objectKey: state.objectKey, avatarId: recipientId });
    return true;
  }

  function update(deltaTime, time) {
    if (!state.active) return;
    if (state.phase === 'consuming') {
      animation.updateConsume(state.recipientId, deltaTime, time);
      return;
    }
    const roomIds = avatars.participants();
    const standupInFlight = [...state.byAvatar.values()].some(item => item.phase === 'standup');
    const replaced = [...participants.values()].some(owner => !ownsAvatar(owner));
    if (replaced || (!standupInFlight && (roomIds.length !== state.participantIds.length
      || roomIds.some((id, index) => id !== state.participantIds[index])))) {
      activate(state.objectKey);
      return;
    }
    const ids = state.participantIds.length ? state.participantIds : roomIds;
    for (const id of ids) {
      const instance = avatars.get(id);
      if (instance?.vrm && !instance.dragging) animation.updateParticipant(instance, deltaTime, time);
    }
    state.phase = [...state.byAvatar.values()].some(item => item.phase === 'walk' || item.phase === 'standup')
      ? 'walk' : 'wait';
  }

  function end() {
    const objectKey = state.objectKey;
    const eaterId = String(state.recipientId || '').trim();
    const participantIds = [...new Set([...state.participantIds, eaterId].filter(Boolean))];
    standing.clear();
    participants.clear();
    Object.assign(state, {
      active: false, phase: 'walk', objectKey: null, kind: null,
      attachedToHands: false, alignYawToForward: false, consumableHidden: false,
      consumeStep: 'main', statBoostApplied: false, afterMealProactiveRequested: false,
      afterMealProactivePending: false, participantIds: [], observerIds: [],
      recipientId: null, byAvatar: new Map(),
    });
    animation.end(participantIds);
    return { objectKey, eaterId, participantIds };
  }

  return { state, activate, accept, update, end };
}
