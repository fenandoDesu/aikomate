/** Each avatar owns its turn clock and pin; pose snapshots are detached copies. */
export const FACE_TURN_PHASE = Object.freeze({
  IDLE: "idle",
  SETTLE: "settle",
  TURN: "turn",
});

export function createEmptyFaceTurnState() {
  return {
    phase: FACE_TURN_PHASE.IDLE,
    targetYaw: null,
    /** Arrive root B + hips pivot (world/local) for orbit-free yaw. */
    pinnedBase: null,
    /** +1 = left clip, -1 = right clip. Locked for the whole plan. */
    direction: 1,
    /** Fractions of the authored 90° turn clip. */
    segments: [],
    segmentIndex: 0,
    segmentEndTime: 0,
    segmentBaseYaw: 0,
    settleUntil: 0,
    /** Walk/run pose snapshot at arrive for walk→turn blend. */
    entryPose: null,
    crossfadeFromPose: null,
    crossfadeUntil: 0,
    crossfadeDuration: 0,
  };
}

/** Preserve the runtime-owned object so temporary avatar bindings retain its identity. */
export function resetFaceTurnState(state) {
  Object.assign(state, createEmptyFaceTurnState());
}

export function cloneFaceTurnPose(pose) {
  if (!pose || typeof pose !== "object") return null;
  const out = {};
  for (const [bone, q] of Object.entries(pose)) {
    if (q?.clone) out[bone] = q.clone();
  }
  return out;
}
