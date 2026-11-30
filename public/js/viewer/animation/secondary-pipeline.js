/** A waiting avatar must not mirror another speaker, but may keep its own thinking hold. */
export function shouldClearWaitingSpeech({ id, performer, playing, reflecting, emotion, source }) {
  return Boolean(performer && performer !== id && playing
    && (emotion === 'talkative' || source === 'speech'
      || (!reflecting && (emotion === 'reflecting' || source === 'turn'))));
}

/**
 * Ordered secondary simulation. All adapters run synchronously inside binding.scope,
 * which owns the legacy animation globals; no model state is cached across frames.
 * The short consumable route intentionally omits idle/body and drag/root-lock work.
 */
export function createSecondaryAvatarPipeline({ instances, scene, binding, gameplay, speech,
  entry, activity, pose, drag, look, rig, motion, consumables, standY, spawnZ, entryStartY }) {
  function prepare(instance) {
    look.refreshPointer();
    motion.refreshSize();
    if (instance.entryPending) {
      instance.entryPending = false;
      instance.offsetZ = spawnZ;
      instance.vrm.scene.position.set(instance.offsetX, entryStartY + instance.offsetY, spawnZ);
      entry();
    }
  }

  function updateRig(instance, step, time) {
    look.afterMixer(instance.vrm, time, step);
    rig.microphone(step);
    rig.update(step);
    rig.alignStandFeet(instance);
  }

  function recordOffsets(instance, preserveY = false) {
    const root = instance.vrm.scene.position;
    instance.offsetX = root.x;
    if (!preserveY) instance.offsetY = root.y - standY;
    instance.offsetZ = root.z;
  }

  function consumableStep(instance, step, time) {
    activity.stand(step);
    activity.support(instance);
    activity.fall(instance, step);
    if (look.allowed()) look.eyes(instance.vrm, step);
    instance.mixer?.update(step);
    updateRig(instance, step, time);
    consumables.attach(instance, false);
    motion.yaw(step);
    motion.yOffset();
    rig.footMagnet(instance);
    rig.alignStandFeet(instance);
    recordOffsets(instance);
  }

  function fallbackPose(instance, step, time) {
    const state = pose.fallbackState();
    const volleyOwned = gameplay.volleyOwns(instance.id);
    if (!volleyOwned && state.canIdle && !drag.active() && !state.sitting
      && state.neutral && !state.hasIdle && !motion.locomotionBusy()) {
      pose.idle(time);
      look.normal(time);
      look.follow(time);
    } else if (!volleyOwned && state.canSit && !drag.active() && state.sitting) {
      pose.sit(time, state.sitVariation);
      look.normal(time);
    } else if (drag.active()) {
      drag.stopClips();
      drag.releaseGreeting();
      if (!gameplay.speaking()) look.normal(time);
      drag.physics(step);
      drag.pose(time);
      drag.tilt(step);
    }
  }

  function bodyStep(instance, step, time) {
    if (!pose.hasAction()) look.tweens(instance.vrm.expressionManager);
    activity.sit(step);
    activity.stand(step);
    activity.beginFall(instance);
    activity.support(instance);
    activity.fall(instance, step);
    if (!drag.ownsActive() && !drag.active()) activity.body(step, time);
    else drag.override();
    activity.turn(step, time);
    pose.buffer(step);
    motion.offsets(step);
    if (drag.active()) look.random(instance.vrm, step);
    else if (look.allowed()) look.eyes(instance.vrm, step);
    fallbackPose(instance, step, time);
    if (drag.active() && drag.canvasMode()) drag.canvas(step);
    if (drag.active()) drag.depthKeys(step);
    if (!drag.active()) instance.mixer?.update(step);
    if (look.cornerSit(instance)) {
      look.corner(time);
      if (look.allowed()) look.eyes(instance.vrm, step);
    }
    updateRig(instance, step, time);
    consumables.attach(instance, true);
    motion.yaw(step);
    motion.facing(instance, step);
    motion.yOffset();
    motion.sitHip(instance);
    if (!motion.rootLocked()) motion.dragReleaseLock(instance);
    if (motion.rootLocked()) motion.pinRoot();
    if (rig.hasStandRuntime(instance)) rig.footMagnet(instance);
    motion.confine(instance);
    rig.alignStandFeet(instance);
    recordOffsets(instance, consumables.approaching(instance));
  }

  /** Fixed-step drag-owner route inside the caller's existing avatar binding.
   * Keep idle and mixer writers out: either can overwrite the drag pose. Unlike
   * update(), this route does not enter gameplay state or restore avatar scope.
   */
  function dragStep(step, time) {
    if (!binding.model()) return;
    look.refreshPointer();
    motion.refreshSize();
    if (!pose.hasAction()) look.tweens(binding.model().expressionManager);
    drag.override();
    activity.turn(step, time);
    pose.buffer(step);
    motion.offsets(step);
    look.random(binding.model(), step);
    if (!gameplay.speaking()) look.normal(time);
    drag.physics(step);
    drag.pose(time);
    drag.tilt(step);
    drag.depthKeys(step);
    if (drag.canvasMode()) drag.canvas(step);
    look.afterMixer(binding.model(), time, step);
    rig.update(step);
    motion.yaw(step);
    motion.facing(binding.currentInstance(), step);
    motion.yOffset();
    // Read again after release handling: it can change root-lock ownership.
    if (!motion.rootLocked()) motion.dragReleaseLock();
    if (motion.rootLocked()) motion.pinRoot();
  }

  function update(instance, step, time) {
    if (!instance?.vrm?.scene || !instance.runtime) return;
    if (instance.vrm.scene.parent !== scene) scene.add(instance.vrm.scene);
    instance.vrm.scene.visible = true;
    const consumableOwned = activity.consumableOwns(instance.id);
    binding.scope(instance, () => {
      if (shouldClearWaitingSpeech(speech.read(instance.id))) speech.clear(instance.id);
      const previous = gameplay.enter(instance.id);
      try {
        prepare(instance);
        if (consumableOwned && !drag.active()) consumableStep(instance, step, time);
        else bodyStep(instance, step, time);
      } finally { gameplay.restore(previous); }
    });
  }

  return {
    update, dragStep,
    updateOthers(step, time) {
      if (!instances.size) return;
      const primary = instances.get(binding.primaryId());
      if (primary) binding.capture(primary);
      try {
        for (const [id, instance] of instances) {
          if (id !== binding.primaryId() && id !== binding.dragOwnerId()) update(instance, step, time);
        }
      } finally {
        // A synchronous activity callback may have changed permanent focus.
        // Restore its current owner, including after an update throws.
        const current = instances.get(binding.primaryId());
        if (current) binding.restore(current);
      }
    },
  };
}
