import { Vector3 } from 'three';

const OFFSET_EPSILON = 1e-5;
const ZEROED_AXIS_FIELDS = ['offset', 'appliedOffset', 'from', 'target', 'elapsed', 'duration'];

/** Root/hip geometry for the currently bound turn; no avatar is retained between calls. */
export function createTurnRoot({ read, commitX, clearDragPin, swayOrigin, resetSway,
  activeInstance, standingY, persist }) {
  const hipWorld = new Vector3(), pivotWorld = new Vector3(), pivotLocal = new Vector3();

  function snapshotPose() {
    const pose = {};
    for (const [name, slot] of Object.entries(read().poses)) {
      if (slot?.target?.clone && slot.weight > 0) pose[name] = slot.target.clone();
    }
    return Object.keys(pose).length ? pose : null;
  }

  function bakePose() {
    const { body, poses, model } = read();
    if (!body) return;
    for (const [name, slot] of Object.entries(poses)) {
      const bone = body[name];
      if (slot && slot.weight !== 0 && slot.target && bone?.quaternion) bone.quaternion.copy(slot.target);
    }
    model?.scene?.updateMatrixWorld(true);
  }

  function resetOffsets() {
    commitX();
    const { motion, canvas } = read();
    for (const axis of [motion.y, motion.z]) {
      for (const key of ZEROED_AXIS_FIELDS) axis[key] = 0;
    }
    // Canvas offsets are already visible in the scene; discard bookkeeping only.
    for (const vector of [canvas.offset, canvas.target, canvas.goal, canvas.velocity]) {
      vector.x = 0; vector.y = 0;
    }
    motion.yaw.duration = 0;
    clearDragPin();
  }

  function bakeOffsets() {
    const { model, motion } = read();
    if (!model) return;
    for (const axis of ['x', 'y', 'z']) {
      const delta = motion[axis].offset - motion[axis].appliedOffset;
      if (Math.abs(delta) >= OFFSET_EPSILON) model.scene.position[axis] += delta;
    }
  }

  function compensatedPosition(base, local, world) {
    const { model } = read();
    if (!base || !model) return { x: base?.x, y: base?.y, z: base?.z };
    const out = { x: base.x, y: base.y, z: base.z };
    if (!local || !world || ![local.x, local.y, local.z, world.x, world.z].every(Number.isFinite)) return out;
    model.scene.position.set(base.x, base.y, base.z);
    model.scene.updateMatrixWorld(true);
    pivotWorld.set(local.x, local.y, local.z);
    model.scene.localToWorld(pivotWorld);
    out.x += world.x - pivotWorld.x;
    out.z += world.z - pivotWorld.z;
    return out;
  }

  function enforce() {
    const { model, state, body } = read();
    const base = state.pinnedBase;
    if (!model || !base) return;
    model.scene.position.set(base.x, base.y, base.z);
    if (!Number.isFinite(base.pivotX) || !Number.isFinite(base.pivotZ)) return;
    model.scene.updateMatrixWorld(true);
    if (body?.hips) {
      // Animated hips move inside the rig. A frozen local pivot would orbit the root.
      body.hips.getWorldPosition(hipWorld);
      model.scene.position.x += base.pivotX - hipWorld.x;
      model.scene.position.z += base.pivotZ - hipWorld.z;
      return;
    }
    const position = compensatedPosition(base,
      { x: base.pivotLocalX, y: base.pivotLocalY, z: base.pivotLocalZ },
      { x: base.pivotX, z: base.pivotZ });
    for (const axis of ['x', 'y', 'z']) {
      if (Number.isFinite(position[axis])) model.scene.position[axis] = position[axis];
    }
  }

  function lock(explicit = null) {
    const { model, state, body } = read();
    if (!model) return;
    if (explicit && [explicit.x, explicit.y, explicit.z].every(Number.isFinite)) {
      state.pinnedBase = { x: explicit.x, y: explicit.y, z: explicit.z };
    } else if (!state.pinnedBase) {
      const { x, y, z } = model.scene.position;
      state.pinnedBase = { x, y, z };
    }
    const base = state.pinnedBase;
    model.scene.position.set(base.x, base.y, base.z);
    bakePose();
    if (body?.hips) {
      body.hips.getWorldPosition(hipWorld);
      pivotLocal.copy(hipWorld);
      model.scene.worldToLocal(pivotLocal);
      Object.assign(base, { pivotX: hipWorld.x, pivotZ: hipWorld.z,
        pivotLocalX: pivotLocal.x, pivotLocalY: pivotLocal.y, pivotLocalZ: pivotLocal.z });
    }
    resetOffsets();
    enforce();
    resetSway(model);
  }

  function writeHome(x, y, z) {
    const { model } = read();
    if (!model || ![x, y, z].every(Number.isFinite)) return;
    resetOffsets();
    model.scene.position.set(x, y, z);
    swayOrigin(x, z);
    clearDragPin();
    const instance = activeInstance();
    if (instance) {
      const position = { x, y: y - standingY(), z };
      instance.offsetX = x; instance.offsetY = position.y; instance.offsetZ = z;
      instance.lastAppliedConfigPosition = { ...position };
      persist(instance, { ...position });
    }
  }

  return { snapshotPose, bakePose, resetOffsets, bakeOffsets, compensatedPosition, enforce, lock, writeHome };
}
