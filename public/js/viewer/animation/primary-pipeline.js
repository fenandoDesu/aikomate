/**
 * Ordered fixed-step simulation for the currently bound avatar.
 * Adapters read the live binding when called: animation callbacks may change it.
 * Pose diagnostics pause body/pose writes, while physics and rig updates continue.
 */
export function createPrimaryAvatarPipeline({ clock, active, activity, pose, motion,
  drag, look, ball, rig, attachments }) {
  function prepare(step, time) {
    clock.begin(time);
    if (!pose.hasAction()) look.tweens(active.model().expressionManager);
    activity.sit(step);
    activity.stand(step);
    const instance = active.instance();
    if (instance) {
      activity.beginFall(instance);
      activity.support(instance);
      activity.fall(instance, step);
    }
  }

  function body(step, time) {
    if (pose.paused()) {
      pose.reset();
    } else {
      activity.advance(step, time);
      if (!drag.ownsActive() && !drag.active()) activity.body(step, time);
      else drag.override();
    }
    // Activity callbacks may change the diagnostic pause state this same step.
    if (!pose.paused()) {
      activity.turn(step, time);
      pose.buffer(step);
    }
    if (attachments.grabbed()) {
      attachments.grabDepth(step);
      attachments.placeHeld();
    }
    motion.offsets(step);
    if (drag.active()) look.random(active.model(), step);
    else if (look.allowed()) look.eyes(active.model(), step);
  }

  function fallbackPose(step, time) {
    const canIdle = pose.canIdle();
    pose.suppressSeatedSpeech();
    drag.depthKeys(step);
    ball.wheelRelease();
    const state = pose.fallbackState();
    if (canIdle && !state.chasing && !drag.active() && !state.sitting && state.neutral
      && !state.hasIdle && !motion.locomotionBusy() && !state.volley && !state.pointerGrabbed) {
      pose.idle(time);
      look.normal(time);
      look.follow(time);
    } else if (state.canSit && !state.chasing && !drag.active() && state.sitting && !state.consumable) {
      pose.sit(time, state.sitVariation);
      if (!state.speaking) look.normal(time);
    } else if (drag.active()) {
      // Cut VRMA every step so the mixer cannot overwrite drag poses mid-speech.
      drag.stopClips();
      drag.releaseGreeting();
      if (!state.speaking) look.normal(time);
      drag.physics(step);
      drag.pose(time);
      drag.tilt(step);
    }
  }

  function updateRig(step, time) {
    if (ball.present()) ball.physics();
    ball.checkIdle();
    if (!drag.active()) active.mixer()?.update(step);
    if (look.cornerSit()) {
      look.corner(time);
      if (look.allowed()) look.eyes(active.model(), step);
    }
    look.afterMixer(active.model(), time, step);
    attachments.reading(step);
    rig.microphone(step);
    rig.update(step);
    rig.alignStandFeet();
    attachments.hands();
  }

  function constrainRoot(step) {
    if (drag.canvasMode()) drag.canvas(step);
    motion.yaw(step);
    motion.facing(active.instance(), step);
    motion.yOffset();
    motion.sitHip(active.instance());
    if (!motion.rootLocked()) motion.dragReleaseLock();
    if (motion.rootLocked()) motion.pinRoot();
    if (rig.hasStandRuntime()) rig.footMagnet();
    const instance = active.instance();
    if (instance) motion.confine(instance);
    // Confinement and hip assistance may move the root: standing feet win last.
    rig.alignStandFeet();
  }

  return {
    step(step, time) {
      prepare(step, time);
      body(step, time);
      fallbackPose(step, time);
      updateRig(step, time);
      constrainRoot(step);
    },
  };
}
