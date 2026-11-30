/** Runtime schema names stay stable while each bound view uses local names. */
const RUNTIME_FIELDS = {
  motion: {
    poseBuffer: "pose",
    chasing: "chasing",
    vrmaToIdleSoftBlendUntilMs: "idleBlendUntil",
    hipSwingOriginX: "hipOriginX",
    hipSwingOriginZ: "hipOriginZ",
    motion: "root",
    dragMotion: "drag",
    avatarDepth: "depth",
  },
  rig: {
    body: "bones",
    sizeCm: "sizeCm",
  },
  seat: {
    shouldSit: "intent",
    lastMatchedSurface: "surface",
    sitCheckTimer: "checkTimer",
    sitChangeDeadline: "variationDeadline",
    lastSitState: "wasSitting",
  },
  playback: {
    animationArray: "queue",
    activeIdle: "idle",
    currentAction: "action",
    locomotionVrmaFile: "locomotionFile",
    animationLocked: "locked",
    isIdlePause: "paused",
    idlePauseEndTime: "pauseUntil",
    randomAnimation: "randomIdle",
  },
  behavior: {
    currentEmotion: "emotion",
    IsReacting: "reacting",
    activeReactionSource: "source",
  },
  locomotion: {
    targetHeading: "heading",
    walkingState: "walking",
    walkingAnimInMotion: "moving",
    faceTurn: "turn",
    postWalkTurnCooldownUntil: "cooldownUntil",
    idleWalkNextCheck: "idleNextCheck",
    boundaryRetreatCooldownUntil: "retreatCooldownUntil",
    boundaryRetreatActive: "retreatActive",
    boundaryAvoidWorldDx: "avoidX",
    boundaryAvoidWorldDz: "avoidZ",
    boundaryAvoidUntil: "avoidUntil",
  },
};

/**
 * Translate the current avatar views in both directions using one field map.
 * References are transferred intact: runtimes own their pose/activity objects.
 * Model, mixer and look target stay instance-owned; normalization and copying
 * scratch maps remain with runtime-binding.js and the scene binding boundary.
 */
export function createBoundAvatarViews(views) {
  // Resolve stable view containers once; their values change on every bind.
  const bindings = Object.entries(RUNTIME_FIELDS).flatMap(([group, fields]) =>
    Object.entries(fields).map(([runtimeName, viewName]) => ({
      view: views[group],
      runtimeName,
      viewName,
    })),
  );
  return {
    capture() {
      const snapshot = {};
      for (const { view, runtimeName, viewName } of bindings) {
        snapshot[runtimeName] = view[viewName];
      }
      return snapshot;
    },
    restore(snapshot) {
      for (const { view, runtimeName, viewName } of bindings) {
        view[viewName] = snapshot[runtimeName];
      }
    },
  };
}
