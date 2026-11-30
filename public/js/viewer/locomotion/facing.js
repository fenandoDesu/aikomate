const COINCIDENT_DISTANCE = 1e-4;

/** Facing intent only: turn playback, root pins and per-avatar clocks keep their owners. */
export function createAvatarFacing({ read, turn, forwardYaw, sleepYaw, yawDelta,
  instances, withInstance, facingLocked, guards, restore, log = () => {} }) {
  function request(targetYaw = forwardYaw()) {
    const { model, state } = read();
    if (!model) return false;
    const yaw = Number(targetYaw);
    if (!Number.isFinite(yaw)) return false;
    const error = yawDelta(model.scene.rotation.y, yaw);
    if (Math.abs(error) <= turn.minYaw) {
      model.scene.rotation.y = yaw;
      if (turn.active()) turn.finish(yaw);
      else state.targetYaw = yaw;
      return false;
    }
    if (!turn.active() && turn.cooldown()) {
      // Meal reach still needs to face the user after conversation cleanup.
      if (facingLocked()) turn.clearCooldown();
      else {
        if (Math.abs(error) < turn.retargetMinYaw) model.scene.rotation.y = yaw;
        log('request-block-cooldown', { yawErr: Number(error.toFixed(3)) });
        return false;
      }
    }
    if (turn.active()) {
      const previous = Number.isFinite(state.targetYaw) ? state.targetYaw : forwardYaw();
      if (Math.abs(yawDelta(previous, yaw)) <= turn.retargetMinYaw) return true;
      // Finish at the visible yaw before queuing a genuinely different target;
      // rebuilding from a partial turn used to flip its left/right direction.
      log('request-replan', { prev: Number(previous.toFixed(3)), yaw: Number(yaw.toFixed(3)), yawErr: Number(error.toFixed(3)) });
      turn.finish(model.scene.rotation.y);
      return turn.queue(yaw);
    }
    // The existing queue claims TURN now, before speech can take the body.
    log('request-new', { yaw: Number(yaw.toFixed(3)), yawErr: Number(error.toFixed(3)) });
    return turn.queue(yaw);
  }

  function yawToward(fromX, fromZ, toX, toZ, version = read().version) {
    const dx = toX - fromX, dz = toZ - fromZ;
    if (Math.hypot(dx, dz) < COINCIDENT_DISTANCE) return forwardYaw(version);
    const yaw = Math.atan2(dx, dz);
    return version === 'VRM0' ? yaw + Math.PI : yaw;
  }

  function toward(fromId, toId) {
    if (facingLocked()) return false;
    const fromKey = String(fromId || '').trim(), toKey = String(toId || '').trim();
    if (!fromKey || !toKey || fromKey === toKey) return false;
    const from = instances.get(fromKey), to = instances.get(toKey);
    if (!from?.vrm?.scene || !to?.vrm?.scene) return false;
    const a = from.vrm.scene.position, b = to.vrm.scene.position;
    const yaw = yawToward(a.x, a.z, b.x, b.z, from.version);
    let requested = false;
    withInstance(from, () => { requested = request(yaw); });
    return requested;
  }

  function camera() {
    let count = 0;
    for (const instance of instances.values()) {
      if (!instance?.vrm) continue;
      withInstance(instance, () => { if (request(forwardYaw(instance.version))) count++; });
    }
    if (count) log('camera', count);
    return count;
  }

  function eachOther(avatarA, avatarB) {
    if (facingLocked()) { camera(); return false; }
    const a = String(avatarA || '').trim(), b = String(avatarB || '').trim();
    if (!a || !b || a === b || !instances.get(a)?.vrm || !instances.get(b)?.vrm) return false;
    const first = toward(a, b), second = toward(b, a);
    if (first || second) log('pair', a, b);
    return first || second;
  }

  function settledYaw(instance) {
    if (!instance?.vrm?.scene) return null;
    const forward = forwardYaw(instance.version);
    if (guards.dragging(instance)) return forward;
    const runtime = instance.runtime;
    if (runtime?.fall || instance.entryPending || runtime?.dragRecoveryActive) return null;
    const rest = runtime?.autonomousRest;
    if (rest?.phase && rest.phase !== 'idle') {
      if (rest.phase === 'approaching_corner' || rest.phase === 'turning_from_corner') return null;
      if (rest.phase === 'resting' && rest.kind === 'sleep') return sleepYaw(instance.version);
      return forward;
    }
    if (guards.seated() || runtime?.seatLowering || runtime?.seatLowered) return forward;
    if (guards.busy(instance)) return null;
    return forward;
  }

  function maintain(instance, delta) {
    const yaw = settledYaw(instance);
    if (yaw != null) restore(delta, yaw);
  }

  return { request, yawToward, toward, eachOther, camera, settledYaw, maintain };
}
