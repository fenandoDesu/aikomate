import { createSpeechBodyState } from '../speech/body-player.js';
import { createDragMotionState } from '../interaction/drag-motion.js';
import { createAvatarDepthState } from '../interaction/avatar-depth.js';
import { createAvatarRootMotionState } from '../animation/root-motion.js';
import { createEmptyBlinkState } from '../face/blinking.js';
import { createEmptyFaceTurnState } from './face-turn-state.js';
import { createAutonomousRestState, createPetReactionState } from './activity-state.js';

/** Each call allocates fresh mutable buffers; no avatar shares clocks or pose state. */
export function createAvatarRuntimeState({ now = performance.now(), random = Math.random } = {}) {
  return {
    body: {},
    poseBuffer: {},
    expressionTweens: {},
    activeBones: {},
    animationArray: [],
    activeIdle: null,
    currentAction: null,
    locomotionVrmaFile: null,
    vrmaFaceMode: null,
    animationLocked: false,
    isIdlePause: false,
    idlePauseEndTime: 0,
    currentEmotion: "neutral",
    randomAnimation: false,
    IsReacting: false,
    activeReactionSource: null,
    speechVrmaState: createSpeechBodyState(),
    autonomousRest: createAutonomousRestState(now, 80, random),
    petReaction: createPetReactionState(),
    sitVrmaFile: null,
    sitCornerSide: null,
    nextSitReadAt: 0,
    standConstraintSuspended: false,
    shouldSit: { isSitting: false, random: Math.floor(random() * 5) },
    chasing: false,
    lastMatchedSurface: null,
    sitCheckTimer: 0,
    targetHeading: 180,
    walkingState: createWalkingState(),
    walkingAnimInMotion: false,
    faceTurn: createEmptyFaceTurnState(),
    postWalkTurnCooldownUntil: 0,
    vrmaToIdleSoftBlendUntilMs: 0,
    idleWalkNextCheck: 0,
    boundaryRetreatCooldownUntil: 0,
    boundaryRetreatActive: false,
    boundaryAvoidWorldDx: 0,
    boundaryAvoidWorldDz: 0,
    boundaryAvoidUntil: 0,
    hipSwingOriginX: null,
    hipSwingOriginZ: null,
    /** Walk/run back on-screen after the user dragged them off frustum. */
    dragRecoveryActive: false,
    dragRecoveryTarget: null,
    /** Mid-air drop onto a tab top / taskbar. */
    fall: null,
    standFromFall: false,
    /** Set when sit/stand support vanishes so gravity can start the same frame. */
    surfaceSupportLost: false,
    /** Last logged sit/stand surface identity per mode (avoids spam, not cross-mode). */
    lastLoggedSitSupportKey: null,
    lastLoggedStandSupportKey: null,
    lastLoggedSupportLostAt: 0,
    /** User-placed depth. Walk/run stay on this Z unless volley/snack must move. */
    locomotionLockedZ: null,
    /** OS display this avatar treats as home when multiple monitors are connected. */
    homeDisplayId: null,
    /** World hips lock after drag release so pose settle cannot slide the drop. */
    dragReleaseHipLock: null,
    sizeCm: 0,
    blinkState: createEmptyBlinkState(),
    motion: createAvatarRootMotionState(),
    sitChangeDeadline: 0,
    lastSitState: false,
    sitSnapSurfaceKey: null,
    sitSnapTargetRootY: null,
    sitSnapTargetGlobalX: null,
    sitSnapTargetGlobalY: null,
    sitSnapTargetLiftPx: 0,
    sitSnapAssistX: false,
    sitSnapSettled: false,
    sitSnapMatch: null,
    sitSnapLostFrames: 0,
    sitSnapFrozenSeatY: null,
    sitSnapFrozenAssistX: null,
    sitSnapFrozenCornerSide: null,
    sitDisabledUntil: 0,
    /** Feet locked to a tab top / taskbar — normal stand/walk, X-only locomotion. */
    isStandingOnSurface: false,
    standCheckTimer: 0,
    standEngageScans: 0,
    standSnapSurfaceKey: null,
    standSnapTargetGlobalY: null,
    standSnapTargetLiftPx: 0,
    standSnapSettled: false,
    standSnapMatch: null,
    standSnapLostFrames: 0,
    standSnapLockedZ: null,
    standVolleyZFree: false,
    standZRestoreActive: false,
    /** Root-relative foot contact (stable through walk gait). */
    standContactOffsetX: null,
    standContactOffsetY: null,
    standContactOffsetZ: null,
    /** Earliest time (s) another idle replant may run — stops post-anim drift loops. */
    standReplantAfter: 0,
    /** Music dance latch for this avatar (not just the focused one). */
    musicDanceActive: false,
    musicDanceFile: null,
    avatarDepth: createAvatarDepthState(),
    rightSideXOffset: 0,
    rightSideYOffset: 0,
    leftSideXOffset: 0,
    leftSideYOffset: 0,
    /** @type {null | { emotion: string, reactionSource: string|null, isReacting: boolean, speechTagsActive: boolean, hadSpeechBody: boolean, speechReason: string|null }} */
    dragResume: null,
    /** Sitting/sleeping posture suspended only while this avatar is dragged. */
    dragPostureResume: null,
    seatLoweringResolve: null,
    dragMotion: createDragMotionState(),
  };
}

export function copyObjectMap(target, source) {
  for (const key of Object.keys(target)) delete target[key];
  if (!source) return;
  Object.assign(target, source);
}

/** The locomotion intent travels with the avatar instead of a shared mutable scratch object. */
export function createWalkingState() {
  return { isWalking: false, shouldWalk: false, walkingStyle: 1, targetX: 0, targetY: 0, targetZ: 0, keepUserZ: true };
}
