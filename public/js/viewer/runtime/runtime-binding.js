import { createSpeechBodyState } from '../speech/body-player.js';
import { normalizeDragMotionState } from '../interaction/drag-motion.js';
import { normalizeAvatarDepthState } from '../interaction/avatar-depth.js';
import { createWalkingState } from './avatar-state.js';
import { createAvatarRootMotionState } from '../animation/root-motion.js';
import { createEmptyBlinkState } from '../face/blinking.js';
import { createEmptyFaceTurnState } from './face-turn-state.js';

const finiteNumber = value => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/**
 * Store only the viewer's explicitly supplied fields. Runtime-only activities
 * survive a bind; pose buffers, walking, motion and turn state keep their owner.
 * Scratch maps are copied because the viewer reuses them; drag state keeps its runtime owner.
 */
export function captureAvatarRuntime(runtime, state) {
  const blink = runtime.blinkState || createEmptyBlinkState();
  const speechBody = runtime.speechVrmaState || createSpeechBodyState();
  const musicActive = Boolean(runtime.musicDanceActive);
  const musicFile = runtime.musicDanceFile || null;
  Object.assign(runtime, state);
  runtime.speechVrmaState = speechBody;
  runtime.expressionTweens = { ...state.expressionTweens };
  runtime.activeBones = { ...state.activeBones };
  runtime.blinkState = Object.assign(blink, state.blinkState);
  // Dance callbacks update the runtime directly; a binding cannot adopt another owner.
  runtime.musicDanceActive = musicActive;
  runtime.musicDanceFile = musicFile;
}

/** Normalize the selected avatar's state without importing the scene or renderer. */
export function readAvatarRuntime(rt, { depth, minDepth, maxDepth }) {
  return {
    body: rt.body || {},
    poseBuffer: rt.poseBuffer || {},
    animationArray: Array.isArray(rt.animationArray) ? rt.animationArray : [],
    activeIdle: rt.activeIdle,
    currentAction: rt.currentAction,
    locomotionVrmaFile: rt.locomotionVrmaFile || null,
    animationLocked: Boolean(rt.animationLocked),
    isIdlePause: Boolean(rt.isIdlePause),
    idlePauseEndTime: finiteNumber(rt.idlePauseEndTime),
    currentEmotion: rt.currentEmotion || "neutral",
    randomAnimation: Boolean(rt.randomAnimation),
    IsReacting: Boolean(rt.IsReacting),
    activeReactionSource: rt.activeReactionSource ?? null,
    shouldSit: rt.shouldSit || { isSitting: false, random: 0 },
    chasing: Boolean(rt.chasing),
    lastMatchedSurface: rt.lastMatchedSurface,
    sitCheckTimer: finiteNumber(rt.sitCheckTimer),
    targetHeading: Number.isFinite(rt.targetHeading) ? rt.targetHeading : 180,
    walkingState: rt.walkingState || (rt.walkingState = createWalkingState()),
    walkingAnimInMotion: Boolean(rt.walkingAnimInMotion),
    faceTurn: rt.faceTurn || (rt.faceTurn = createEmptyFaceTurnState()),
    postWalkTurnCooldownUntil: finiteNumber(rt.postWalkTurnCooldownUntil),
    vrmaToIdleSoftBlendUntilMs: finiteNumber(rt.vrmaToIdleSoftBlendUntilMs),
    idleWalkNextCheck: finiteNumber(rt.idleWalkNextCheck),
    boundaryRetreatCooldownUntil: finiteNumber(rt.boundaryRetreatCooldownUntil),
    boundaryRetreatActive: Boolean(rt.boundaryRetreatActive),
    boundaryAvoidWorldDx: finiteNumber(rt.boundaryAvoidWorldDx),
    boundaryAvoidWorldDz: finiteNumber(rt.boundaryAvoidWorldDz),
    boundaryAvoidUntil: finiteNumber(rt.boundaryAvoidUntil),
    hipSwingOriginX: rt.hipSwingOriginX,
    hipSwingOriginZ: Number.isFinite(rt.hipSwingOriginZ) ? rt.hipSwingOriginZ : null,
    sizeCm: rt.sizeCm || 0,
    motion: rt.motion || (rt.motion = createAvatarRootMotionState()),
    sitChangeDeadline: finiteNumber(rt.sitChangeDeadline),
    lastSitState: Boolean(rt.lastSitState),
    avatarDepth: (rt.avatarDepth = normalizeAvatarDepthState(rt.avatarDepth, { sceneZ: depth, min: minDepth, max: maxDepth })),
    dragMotion: (rt.dragMotion = normalizeDragMotionState(rt.dragMotion)),
  };
}
