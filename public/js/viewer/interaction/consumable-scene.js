import { createConsumableHandoff } from "./consumable-handoff.js";
import { createConsumableRewards } from "./consumable-rewards.js";
import { createMealCompletion } from "./meal-completion.js";
import { createConsumableAttachment } from "../props/consumable-attachment.js";
import { createConsumablePresentation } from "../props/consumable-presentation.js";
import { createConsumableTargeting } from "./consumable-targeting.js";

/** Connect meal presentation and completion to the current scene binding.
 * The offer owns participation; these owners share its exact state object.
 * Shared prop state and avatar views stay live, including after focus changes.
 */
export function createConsumableScene({
  offer,
  instances,
  scope,
  rig,
  behavior,
  playback,
  ball,
  stats,
  speech,
  motion,
  roots,
  objects,
  reset,
  attachment,
  targeting,
  coordinator,
  endOffer,
  handoff,
}) {
  const rewards = createConsumableRewards({
    offer,
    roster: stats.roster,
    active: stats.active,
    primaryId: stats.primaryId,
    boost: stats.boost,
    intimacy: {
      bump: stats.bumpIntimacy,
      display: (value) => {
        stats.intimacy.level = value.intimacy;
        stats.intimacy.petProgress = value.petProgress;
      },
    },
  });
  const completion = createMealCompletion({
    instances,
    endOffer,
    clearMotion: () => {
      motion.grabEase.active = false;
      motion.throwing.active = false;
    },
    clearStaleDragging: motion.clearStaleDragging,
    withInstance: scope,
    animation: {
      read: () => ({
        emotion: behavior.emotion,
        speaking: speech.speaking(),
        source: behavior.source,
      }),
      clearMealPose: () => {
        behavior.emotion = "neutral";
        behavior.reacting = false;
        if (behavior.source === "python") behavior.source = null;
      },
      clearWalking: motion.clearWalking,
      releaseWalking: (id) => coordinator.releaseLocomotion(id),
      unlock: (keepIdle) => {
        playback.locked = false;
        if (!keepIdle) playback.paused = false;
      },
    },
    roots: {
      position: () => rig.model?.scene?.position,
      sync: roots.sync,
      replant: roots.replant,
      confine: roots.confine,
    },
    speech: {
      keepThought: (id) =>
        speech.performer.hasBackground(id) ||
        speech.performer.hasThinking(id) ||
        (id === speech.performerId() && !speech.speaking()),
      releaseBody: (id) => coordinator.releaseSpeechBody(id, null),
      active: () => {
        const pending =
          speech.performer.hasAny() || Boolean(speech.performerId());
        return speech.speaking() || speech.lipSync.playing || pending;
      },
      clearPerformer: speech.clearPerformer,
      pending: speech.pending,
      flush: speech.flush,
    },
    objects,
    reset,
  });
  const handAttachment = createConsumableAttachment({
    getContext: () => ({
      object: ball.object,
      offer,
      throwing: motion.throwing.active,
      body: rig.bones,
      model: rig.model,
      version: rig.version,
      factor: rig.factor,
      key: attachment.key(),
    }),
    getDefinition: attachment.definition,
    getStoredTransform: attachment.transform,
  });
  const presentation = createConsumablePresentation({
    object: () => ball.object,
    offer,
    throwing: () => motion.throwing.active,
    resolveKind: () => attachment.kind(ball.key),
    instances,
    scope,
    attachment: handAttachment,
    gizmoDragging: attachment.gizmoDragging,
    stopHeldPhysics: () => {
      ball.inFlight = false;
      ball.grabbed = false;
      ball.velocity.x = 0;
      ball.velocity.y = 0;
      ball.velocity.z = 0;
      motion.grabOffset.set(0, 0, 0);
      motion.grabEase.active = false;
    },
  });
  const handTargeting = createConsumableTargeting({
    getContext: () => ({
      ready: targeting.ready(),
      avatars: instances,
      offer,
      body: rig.bones,
      multiMonitor: targeting.multiMonitor(),
    }),
    getPropGeometry: (position) => ({
      position: position || targeting.center(),
      screenRadius: targeting.screenRadius(),
      depthHalf: targeting.depthHalf(),
    }),
    inRoom: targeting.inRoom,
    withAvatar: (instance, query) =>
      instance ? scope(instance, query) : query(),
    getBody: () => rig.bones,
    project: targeting.project,
    hitbox: targeting.hitbox,
  });
  const transition = createConsumableHandoff({
    offer,
    instances,
    primaryId: stats.primaryId,
    target: () => handTargeting.find()?.instance || null,
    acceptOffer: handoff.accept,
    ball,
    rig,
    behavior,
    playback,
    scope,
    motion: {
      grabEase: motion.grabEase,
      grabOffset: motion.grabOffset,
      edgeBlend: handoff.edgeBlend,
      resetWheel: handoff.resetWheel,
    },
    speech: {
      stop: handoff.stopSpeech,
      discard: handoff.discardSpeech,
      select: handoff.selectSpeaker,
    },
    pose: {
      supported: handoff.supported,
      consume: handoff.consumePose,
      apply: handoff.applyPose,
    },
    attach: () => presentation.attach(),
    reset,
  });
  return {
    rewards,
    completion,
    attachment: handAttachment,
    presentation,
    targeting: handTargeting,
    handoff: transition,
  };
}
