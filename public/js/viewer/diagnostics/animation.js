const rounded = value => Number.isFinite(value) ? Number(value.toFixed(3)) : null;

/** Opt-in transition logs and on-demand layer inspection. Read current bindings
 * only when requested; diagnostics retain no avatar, controller or pose state.
 */
export function createAnimationDiagnostics({ enabled, read, instances, controller, background,
  boundary, walkReason, snapshot, logger = console, now = () => performance.now() }) {
  function faceTurn(event, details = null) {
    if (!enabled()) return;
    const state = read(), position = state.position;
    const entry = { event, t: rounded(state.simulationTime), phase: state.faceTurn?.phase ?? null,
      shouldWalk: Boolean(state.walkingState?.shouldWalk), isWalking: Boolean(state.walkingState?.isWalking),
      boundaryRetreat: Boolean(state.boundaryRetreatActive), yaw: rounded(state.rotationY),
      x: rounded(position?.x), z: rounded(position?.z),
      coolMs: Math.max(0, Math.round(state.postWalkTurnCooldownUntil - now())) };
    if (details && typeof details === 'object') Object.assign(entry, details);
    // One serialized string also works with Electron's renderer-log capture.
    logger.debug(`[FaceTurn] ${JSON.stringify(entry)}`);
  }
  function walk(reason, toX, toZ) {
    if (!enabled()) return;
    const bounds = boundary();
    logger.debug(`[Walk] ${JSON.stringify({ reason: reason || walkReason() || 'move-to',
      fromX: bounds.fromX, fromZ: bounds.fromZ, toX: rounded(toX), toZ: rounded(toZ),
      outOfBounds: bounds.outOfBounds, sides: bounds.sides })}`);
  }
  function rows() {
    const result = [];
    for (const [id, instance] of instances()) {
      const current = controller(instance)?.snapshot?.() || { avatarId: id, error: 'no controller' };
      const state = read(), runtime = instance.runtime || {}, primary = id === state.primaryAvatarId;
      const turn = primary ? state.faceTurn : runtime.faceTurn;
      result.push({ ...current,
        emotion: primary ? state.currentEmotion : runtime.currentEmotion || 'neutral',
        reacting: primary ? state.IsReacting : Boolean(runtime.IsReacting),
        reactionSource: primary ? state.activeReactionSource : runtime.activeReactionSource || null,
        locked: primary ? state.animationLocked : Boolean(runtime.animationLocked),
        dragging: Boolean(instance.dragging || (primary && state.dragging)),
        speaking: Boolean(primary && state.isSpeaking), bgThinking: background(id),
        isPerformer: id === state.speechPerformerId,
        turn: { phase: turn?.phase, segmentIndex: turn?.segmentIndex, segmentEndTime: turn?.segmentEndTime,
          settleUntil: turn?.settleUntil, targetYaw: turn?.targetYaw, simulationTime: state.simulationTime },
        idle: primary ? state.activeIdle?.name || null : runtime.activeIdle?.name || null,
        action: Boolean(primary ? state.currentAction : runtime.currentAction) });
    }
    return result;
  }
  function dump() {
    const result = rows();
    snapshot('manual', result);
    logger.table(result.map(row => ({ id: String(row.avatarId || '').slice(0, 12),
      dominant: row.dominant ? `${row.dominant.layer}:${row.dominant.reason || '-'}` : '',
      emotion: row.emotion, speaking: row.speaking, reacting: row.reacting, locked: row.locked,
      dragging: row.dragging, bgThink: row.bgThinking, performer: row.isPerformer })));
    return result;
  }
  return { faceTurn, walk, rows, dump };
}
