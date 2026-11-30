import * as THREE from 'three';
import { trackBelongsToLowerBody } from '../../avatar-anim/animation-catalog.js';

/** Per-avatar write slots; the viewer chooses which avatar owns the current frame. */
export function createPoseBuffer(body) {
  const poseBuffer = {};

  for (const [name, bone] of Object.entries(body)) {
    if (!bone || !bone.quaternion) continue;

    poseBuffer[name] = {
      base: bone.quaternion.clone(),
      target: bone.quaternion.clone(),
      weight: 0,
      priority: 0,
      animationId: null,
      allowMerge: false,
      additiveMerge: false,
      mergeBoneActive: false,
    };
  }
  return poseBuffer;
}

/** Resolve pose priorities and overlays without owning input, animation clocks, or the scene. */
export function createPoseComposer({ getBuffer, getBaseQuaternion, getWritePolicy, getBlendPolicy }) {
  function isMergePoseBoneActive(bone, quaternion) {
    const poseBuffer = getBuffer();
    const base = poseBuffer[bone]?.base;
    if (!base || !quaternion) return true;
    return base.angleTo(quaternion) > 0.0001;
  }

  function mergePoseQuaternionsAdditive(bone, first, second) {
    const poseBuffer = getBuffer();
    const base = poseBuffer[bone]?.base ?? new THREE.Quaternion();
    const baseInv = base.clone().invert();
    const firstEuler = new THREE.Euler().setFromQuaternion(baseInv.clone().multiply(first), "XYZ");
    const secondEuler = new THREE.Euler().setFromQuaternion(baseInv.clone().multiply(second), "XYZ");
    const mergedDelta = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      firstEuler.x + secondEuler.x,
      firstEuler.y + secondEuler.y,
      firstEuler.z + secondEuler.z,
      "XYZ"
    ));
    return base.clone().multiply(mergedDelta);
  }

  function shouldAcceptPoseWrite(slot, priority) {
    if (slot.animationId === null) return true;

    // IMPORTANT: do not treat "near bind / identity" as a skipped write.
    // With allowMerge, that used to drop authored zero rotation whenever another
    // pose had already written the bone — so spine/etc. never reached the zeros
    // the clip explicitly set. Priority alone decides replacement.
    return priority >= slot.priority;
  }

  function writePose(bone, quaternion, opts = {}) {
    const { mergeBase: activePoseMergeBase, lowerBodyOnly: sitPoseLowerBodyOnly } = getWritePolicy();
    const poseBuffer = getBuffer();
    if (activePoseMergeBase) {
      opts = { ...activePoseMergeBase, ...opts, allowMerge: true };
    }

    if (sitPoseLowerBodyOnly && !trackBelongsToLowerBody(bone)) {
      return;
    }

    const {
      weight = 1,
      priority = 0,
      animationId = null,
      allowMerge = false,
      additiveMerge = false,
    } = opts;

    const slot = poseBuffer[bone];
    if (!slot) {

      return;
    }

    if (
      !quaternion
      || !Number.isFinite(quaternion.x)
      || !Number.isFinite(quaternion.y)
      || !Number.isFinite(quaternion.z)
      || !Number.isFinite(quaternion.w)
      || quaternion.lengthSq() < 1e-12
    ) {
      return;
    }

    const mergeBoneActive = allowMerge
      ? isMergePoseBoneActive(bone, quaternion)
      : true;

    if (
      additiveMerge &&
      allowMerge &&
      slot.animationId !== null
    ) {
      if (!mergeBoneActive) return;
      // Absolute clips at equal/higher priority own the bone — don't stack euler
      // deltas on top of an authored 0,0,0 (breathing used to always bend spine).
      if (!slot.additiveMerge && slot.priority >= priority) return;

      slot.target.copy(
        slot.mergeBoneActive
          ? mergePoseQuaternionsAdditive(bone, slot.target, quaternion)
          : quaternion
      );
      slot.weight = Math.max(slot.weight, weight);
      slot.priority = Math.max(slot.priority, priority);
      slot.animationId = animationId;
      slot.allowMerge = true;
      slot.additiveMerge = true;
      slot.mergeBoneActive = true;
      return;
    }

    if (shouldAcceptPoseWrite(slot, priority)) {
      slot.target.copy(quaternion);
      slot.weight = weight;
      slot.priority = priority;
      slot.animationId = animationId;
      slot.allowMerge = allowMerge;
      slot.additiveMerge = additiveMerge;
      slot.mergeBoneActive = mergeBoneActive;
    }
  }

  function applyPoseBuffer(body, dt) {
    const poseBuffer = getBuffer();
    const { speed, settleLeftovers, skipUpperForOverlay } = getBlendPolicy();
    // Reading owns spine, torso, head, arms, hands, and fingers, including bones
    // omitted by a procedural pose. Keep only its seated/standing lower body.

    for (const boneName in poseBuffer) {
      const slot = poseBuffer[boneName];
      const bone = body[boneName];
      if (!bone?.quaternion) {
        if (slot.weight !== 0) {
          slot.weight = 0;
          slot.priority = 0;
          slot.animationId = null;
          slot.allowMerge = false;
          slot.additiveMerge = false;
          slot.mergeBoneActive = false;
        }
        continue;
      }

      if (skipUpperForOverlay && !trackBelongsToLowerBody(boneName)) {
        if (slot.weight !== 0) {
          slot.weight = 0;
          slot.priority = 0;
          slot.animationId = null;
          slot.allowMerge = false;
          slot.additiveMerge = false;
          slot.mergeBoneActive = false;
        }
        continue;
      }

      if (slot.weight === 0) {
        // VRMA often drives chest/upperChest/etc. that handmade clips never write.
        // Without this, those bones freeze at the last VRMA sample forever.
        if (
          settleLeftovers
          && slot.base
          && bone.quaternion.angleTo(slot.base) > 1e-4
        ) {
          bone.quaternion.slerp(slot.base, 1 - Math.exp(-dt * speed));
        }
        continue;
      }

      bone.quaternion.slerp(
        slot.target,
        1 - Math.exp(-slot.weight * dt * speed)
      );

      // reset for next frame
      slot.weight = 0;
      slot.priority = 0;
      slot.animationId = null;
      slot.allowMerge = false;
      slot.additiveMerge = false;
      slot.mergeBoneActive = false;
    }
  }

  function blendPose(poseA, poseB, t) {
    const out = {};
    const bones = new Set([...Object.keys(poseA), ...Object.keys(poseB)]);
    for (const bone of bones) {
      const qa = poseA[bone] ?? getBaseQuaternion(bone);
      const qb = poseB[bone] ?? qa;
      out[bone] = qa.clone().slerp(qb, t);
    }
    return out;
  }

  function applyPose(pose, { weight = 1, priority = 90, animationId = 21, allowMerge = false, additiveMerge = false } = {}) {
    for (const [bone, q] of Object.entries(pose)) {
      writePose(bone, q, { weight, priority, animationId, allowMerge, additiveMerge });
    }
  }

  return { writePose, applyPoseBuffer, blendPose, applyPose };
}
