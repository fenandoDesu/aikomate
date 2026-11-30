import { createPrimaryAvatarPipeline } from "./primary-pipeline.js";
import { createSecondaryAvatarPipeline } from "./secondary-pipeline.js";

/** Assemble both frame routes from the same live scene capabilities.
 * Construction only connects callbacks. Primary physics/attachments and scoped
 * background speech/gameplay keep their distinct update order in each pipeline.
 */
export function createAvatarFramePipelines({
  instances,
  scene,
  placement,
  entry,
  binding,
  eligibility,
  activity,
  pose,
  adapters,
  refreshPointer,
  refreshSize,
  rig,
  consumableApproaching,
  clock,
  ball,
  attachments,
}) {
  const sharedActivity = {
    stand: activity.stand,
    beginFall: activity.beginFall,
    support: activity.support,
    fall: activity.fall,
    body: activity.body,
    turn: activity.turn,
  };
  const sharedRig = {
    microphone: rig.microphone,
    update: rig.update,
    alignStandFeet: rig.alignStandFeet,
    footMagnet: rig.footMagnet,
  };
  const secondary = createSecondaryAvatarPipeline({
    instances,
    scene,
    standY: placement.standY,
    spawnZ: placement.spawnZ,
    entryStartY: placement.entryStartY,
    entry,
    binding: {
      scope: binding.scope,
      capture: binding.capture,
      restore: binding.restore,
      primaryId: binding.primaryId,
      dragOwnerId: binding.dragOwnerId,
      model: binding.model,
      currentInstance: binding.currentInstance,
    },
    gameplay: eligibility.gameplay,
    speech: eligibility.speech,
    activity: {
      consumableOwns: activity.consumableOwns,
      sit: activity.sit,
      ...sharedActivity,
    },
    pose: {
      ...eligibility.pose,
      fallbackState: eligibility.secondaryPose,
      idle: pose.idle,
    },
    drag: adapters.drag,
    look: { refreshPointer, ...adapters.look },
    rig: {
      ...sharedRig,
      hasStandRuntime: (instance) =>
        Boolean(instance?.runtime || rig.runtime()),
    },
    motion: { refreshSize, ...adapters.motion },
    consumables: {
      attach: eligibility.attachConsumable,
      approaching: consumableApproaching,
    },
  });
  const primary = createPrimaryAvatarPipeline({
    clock,
    active: {
      model: binding.model,
      mixer: binding.mixer,
      instance: binding.currentInstance,
    },
    activity: {
      sit: activity.primarySit,
      ...sharedActivity,
      advance: activity.advance,
    },
    pose: {
      ...eligibility.pose,
      paused: pose.paused,
      reset: pose.reset,
      suppressSeatedSpeech: pose.suppressSeatedSpeech,
      fallbackState: eligibility.primaryPose,
      idle: pose.idle,
    },
    motion: adapters.motion,
    drag: adapters.drag,
    look: adapters.look,
    ball,
    rig: { ...sharedRig, hasStandRuntime: () => Boolean(rig.runtime()) },
    attachments,
  });
  return { primary, secondary };
}
