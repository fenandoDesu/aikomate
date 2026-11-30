/**
 * One avatar owns a pickup through release. Scene-bound pose/motion writers run
 * through the supplied binding; pointer listeners and native click lock remain
 * with the input layer. This owner keeps no model, timer or animation clock.
 */
export function createAvatarDrag({ avatars, state, binding, entry, posture, volley,
  claims, motion, recovery, room, persist, focus }) {
  const owner = () => state.ownerId ? avatars.get(state.ownerId) : null;

  function clearExcept(exceptId = null) {
    const keep = exceptId != null ? String(exceptId) : null;
    for (const [id, instance] of avatars) {
      if (keep && id === keep) continue;
      instance.dragging = false;
      if (instance.runtime) instance.runtime.dragResume = null;
      try { claims.release(id); } catch { /* Continue retiring other avatars. */ }
    }
    if (!keep) {
      state.dragging = false;
      state.ownerId = null;
    } else {
      const instance = avatars.get(keep);
      if (instance) instance.dragging = true;
    }
  }

  function begin(instance, event) {
    if (!instance?.vrm || !event) return;
    entry.cancel(instance);
    const wasSleeping = instance.runtime?.autonomousRest?.phase === 'resting'
      && instance.runtime.autonomousRest.kind === 'sleep';
    const preservesPosture = posture.capture(instance);
    volley.suspend(instance);
    clearExcept(instance.id);
    state.ownerId = instance.id;
    state.moved = false;
    state.startPointer = { x: event.clientX, y: event.clientY };
    instance.dragging = true;
    claims.claim(instance.id);
    // Retire stale overrides even when a prior binding left an instance flag off.
    for (const [id] of avatars) {
      if (id !== instance.id) claims.release(id);
    }
    binding.withAvatar(instance, () => binding.prepare(instance, event, { wasSleeping, preservesPosture }));
    // The already-bound fast path need not capture globals back to the instance.
    instance.dragging = true;
    state.dragging = binding.isOwnerBound();
  }

  function move(event) {
    const instance = owner();
    if (!instance || !event) return;
    binding.withAvatar(instance, () => {
      if (state.startPointer && Math.hypot(event.clientX - state.startPointer.x,
        event.clientY - state.startPointer.y) > 2) state.moved = true;
      motion.updatePointer(event);
    });
  }

  function end(event = null) {
    // A coalesced mousemove may still be queued. The release pointer determines
    // whether to persist a drop or treat the gesture as a focus click.
    if (event) move(event);
    const instance = owner();
    state.ownerId = null;
    state.startPointer = null;
    if (!instance) {
      state.dragging = false;
      return;
    }
    binding.withAvatar(instance, () => motion.commitDrop(instance));
    instance.dragging = false;
    const droppedFromRest = Boolean(instance.runtime?.dragPostureResume);
    const restoredVolley = volley.restore(instance);
    const restoredPosture = !restoredVolley && posture.restore(instance, { moved: state.moved });
    if (restoredPosture) instance.runtime.dragResume = null;
    else if (!restoredVolley) recovery.animations(instance);
    const settledOnSeat = state.moved && !droppedFromRest && !restoredPosture && !restoredVolley
      ? posture.settle(instance) : false;

    // Restore the owner's speech/posture before clearing other resume snapshots.
    for (const [id, other] of avatars) {
      if (id === instance.id) continue;
      other.dragging = false;
      if (other.runtime) other.runtime.dragResume = null;
      try { claims.release(id); } catch { /* Continue retiring other avatars. */ }
    }
    if (state.moved) {
      room.assign(instance);
      if (droppedFromRest && !restoredPosture) {
        if (recovery.fall(instance)) posture.clearHipLock(instance);
      } else if (!restoredPosture && !settledOnSeat) {
        recovery.confine(instance);
        if (recovery.fall(instance)) posture.clearHipLock(instance);
      } else {
        posture.clearHipLock(instance);
      }
      persist(instance);
    } else {
      posture.clearHipLock(instance);
      focus(instance.id);
    }
    state.moved = false;
  }

  return { begin, move, end, clearExcept };
}

/** Pickup writes run inside the lifecycle owner's selected avatar binding.
 * Release surface/root writers before establishing the new pointer alignment.
 */
export function createDragPickupPreparation({ begin, sleepFacing, release, seat,
  offer, markDragged, depth, pointer }) {
  return function prepare(instance, event, { wasSleeping, preservesPosture }) {
    // Cancel a previous corner-seat yaw tween before it can overwrite pickup.
    begin();
    if (wasSleeping) sleepFacing(instance, false);
    release.hip(instance);
    if (instance.runtime) {
      instance.runtime.cancelOsSeatStandUp?.();
      // Cancellation may replace posture state; reset the current runtime.
      const runtime = instance.runtime;
      runtime.standUpFootAnchor = null;
      runtime.standingFootprint = null;
      runtime.standConstraintSuspended = false;
      runtime.seatLoweringGeneration = (Number(runtime.seatLoweringGeneration) || 0) + 1;
    }
    if (preservesPosture) seat.release(instance);
    else seat.clear();
    // Leaving a ledge must release its magnet/clamps before a mid-air drop.
    release.stand();
    release.fall(instance);
    release.animations();
    const approach = offer.byAvatar.get(instance.id);
    if (approach && (approach.phase === 'walk' || approach.phase === 'standup')) {
      approach.phase = 'wait';
      approach.alignYawToForward = true;
      offer.byAvatar.set(instance.id, approach);
    }
    markDragged();
    depth.sync(true);
    depth.refreshKeys();
    pointer.reset();
    pointer.track(event);
    pointer.resetAlignment();
    pointer.target(event);
    pointer.alignHand(event);
  };
}
