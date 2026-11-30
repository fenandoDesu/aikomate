import { autonomousRestEligibleDelayMs } from '../../avatar-anim/animation-catalog.js';

export function createAutonomousRestState(now = performance.now(), energy = 80, random = Math.random) {
  return {
    phase: "idle",
    kind: null,
    generation: 0,
    idleSince: now,
    sitEligibleAt: now + autonomousRestEligibleDelayMs("sit", energy, random),
    sleepEligibleAt: now + autonomousRestEligibleDelayMs("sleep", energy, random),
    restUntil: 0,
    restStartedAt: 0,
    restLimitAt: 0,
    surfaceMatch: null,
    fromSeated: false,
    sleepFacingApplied: false,
    wakePromise: null,
    wakeResolve: null,
    variant: null,
    cornerTarget: null,
    cornerFacingYaw: null,
    resumeStandConstraint: false,
  };
}

export function createPetReactionState() {
  return {
    phase: "idle",
    generation: 0,
    lastFile: null,
    lastActivityAt: 0,
    firstReactionPending: false,
    delayTimer: null,
    safetyTimer: null,
    stopTimer: null,
    forwardYaw: null,
    /** When true, keep sit pose (hips↓) and play pet VRMA as upper-body overlay. */
    preserveSit: false,
    sitOverlayFile: null,
    sitOverlaySide: null,
  };
}
