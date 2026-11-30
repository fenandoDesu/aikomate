import { createIdleWalking } from "./idle-walking.js";
import { createRoamTargets } from "./targets.js";
import { createEmotionRoaming } from "./emotion-roaming.js";
import { createAvatarFacing } from "./facing.js";
import { createAvatarLocomotion } from "./movement.js";

/** Assemble walking, target and facing controllers against the same live binding.
 * Each controller retains its own algorithm and lifetime. Construction does not
 * read scene state; marker accessors and callbacks resolve the bound avatar later.
 */
export function createLocomotionScene({
  rig,
  locomotionState,
  playback,
  seat,
  behavior,
  rally,
  instances,
  runtime,
  canvas,
  scope,
  markers,
  flags,
  turn,
  geometry,
  recovery,
  interaction,
  animation,
  move,
  pickIdle,
  cooldown,
  config,
  log,
}) {
  const idleWalking = createIdleWalking({
    state: {
      model: () => rig.model,
      runtime,
      walking: () => locomotionState.walking,
      nextCheck: () => markers.nextCheck,
      setNextCheck: (value) => {
        markers.nextCheck = value;
      },
      setReason: (reason) => {
        markers.reason = reason;
      },
      stopMotion: () => {
        locomotionState.moving = false;
      },
    },
    tutorial: {
      blocked: interaction.tutorial,
      locomotionBusy: turn.busy,
      clear: interaction.clearRoam,
    },
    turn: {
      active: turn.active,
      cooldown: turn.cooldown,
    },
    recovery: {
      boundaryActive: () => markers.boundaryActive,
      finishBoundary: recovery.boundary,
      finishDrag: recovery.drag,
    },
    targets: {
      pickIdle,
      queueBoundary: recovery.queueBoundary,
    },
    move,
    cooldown,
    chance: () => config.chance,
    log: log.event,
  });

  const roamTargets = createRoamTargets({
    getContext: () => ({
      model: rig.model,
      runtime: runtime(),
      avoid: markers.avoidance,
    }),
    getBounds: geometry.bounds,
    getSurfaceBounds: geometry.surfaceBounds,
    constrainTarget: geometry.constrain,
    isAllowed: geometry.allowed,
    config,
  });

  const emotionRoaming = createEmotionRoaming({
    model: () => rig.model,
    walking: () => locomotionState.walking,
    pickTarget: () => roamTargets.pickEmotion(),
    setReason: (reason) => {
      markers.reason = reason;
    },
    expression: animation.expression,
    move,
  });

  const avatarFacing = createAvatarFacing({
    read: () => ({
      model: rig.model,
      version: rig.version,
      state: locomotionState.turn,
    }),
    turn: {
      active: turn.active,
      cooldown: turn.cooldown,
      clearCooldown: turn.clearCooldown,
      finish: turn.finish,
      queue: turn.queue,
      minYaw: turn.minYaw,
      retargetMinYaw: turn.retargetMinYaw,
    },
    forwardYaw: turn.forwardYaw,
    sleepYaw: turn.sleepYaw,
    yawDelta: turn.yawDelta,
    instances,
    withInstance: scope,
    facingLocked: interaction.facingLocked,
    guards: {
      dragging: (instance) =>
        flags().dragging || interaction.dragOwner(instance.id),
      seated: () => seat.intent.isSitting,
      busy: (instance) =>
        turn.busy() ||
        locomotionState.moving ||
        playback.locomotionFile ||
        turn.locked() ||
        flags().chasing ||
        rally.active ||
        interaction.pointer() ||
        interaction.approaching(instance) ||
        flags().speaking ||
        animation.controller()?.has(animation.layers.SPEECH_EMOTION) ||
        playback.action ||
        playback.locked ||
        behavior.emotion !== "neutral",
    },
    restore: turn.restore,
    log: (event, ...args) => {
      if (event === "pair")
        log.info(
          `[multi-avatar] face each other: "${args[0]}" <-> "${args[1]}"`,
        );
      else if (event === "camera")
        log.info(`[multi-avatar] face camera (user): ${args[0]} turning`);
      else log.event(event, ...args);
    },
  });

  const locomotion = createAvatarLocomotion({
    getContext: () => ({
      model: rig.model,
      version: rig.version,
      walking: locomotionState.walking,
      canvas: canvas(),
    }),
    // These markers follow runtime capture/restore; do not retain a snapshot across binds.
    state: {
      get file() {
        return playback.locomotionFile;
      },
      set file(value) {
        playback.locomotionFile = value;
      },
      get inMotion() {
        return locomotionState.moving;
      },
      set inMotion(value) {
        locomotionState.moving = value;
      },
      get reason() {
        return markers.reason;
      },
      set reason(value) {
        markers.reason = value;
      },
    },
    constrainTarget: geometry.constrain,
    getWalkBounds: geometry.bounds,
    getLiveBounds: geometry.liveBounds,
    turning: {
      active: turn.active,
      locked: turn.locked,
      cooldown: turn.cooldown,
      facingLocked: interaction.facingLocked,
      clearCooldown: turn.clearCooldown,
      forwardYaw: turn.forwardYaw,
      queue: turn.queue,
      request: turn.request,
    },
    playback: {
      play: animation.play,
      hasAction: () => Boolean(playback.action),
      stop: animation.stop,
      jump: animation.jump,
    },
    setSwayOrigin: (x, z) => {
      markers.swayX = x;
      markers.swayZ = z;
    },
    resetAlignment: animation.resetAlignment,
    minTurnYaw: turn.minYaw,
    log: { walk: log.walk, event: log.event },
  });
  return { idleWalking, roamTargets, emotionRoaming, avatarFacing, locomotion };
}
