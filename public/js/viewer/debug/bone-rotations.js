import { Euler, Quaternion, MathUtils } from 'three';

const EULER_ORDER = 'XYZ';
const axes = ['x', 'y', 'z'];

function normalizeAngles(value) {
  return Object.fromEntries(axes.map(axis => {
    const angle = Number(value?.[axis]);
    return [axis, Number.isFinite(angle) ? angle : 0];
  }));
}

/** Overrides belong to the edited model, and are applied only while that model is bound. */
export function createBoneRotations({ getContext, getTarget }) {
  const overrides = new WeakMap();
  let frozenPoses = new WeakMap();
  let paused = false;
  const euler = new Euler(0, 0, 0, EULER_ORDER);
  const quaternion = new Quaternion();

  function getBone(name) { return name ? getContext().body?.[name] : null; }

  function getEuler(name) {
    const bone = getBone(name);
    if (!bone?.quaternion) return null;
    euler.setFromQuaternion(bone.quaternion, EULER_ORDER);
    return { x: MathUtils.radToDeg(euler.x), y: MathUtils.radToDeg(euler.y), z: MathUtils.radToDeg(euler.z) };
  }

  function getAuthored(name) {
    const value = overrides.get(getContext().vrm)?.get(name);
    return value ? { ...value } : getEuler(name);
  }

  function write(bone, value) {
    euler.set(MathUtils.degToRad(value.x), MathUtils.degToRad(value.y), MathUtils.degToRad(value.z), EULER_ORDER);
    bone.quaternion.copy(quaternion.setFromEuler(euler));
  }

  function setEuler(name, angles) {
    const { vrm } = getContext();
    const target = getTarget();
    const bone = getBone(name);
    if (!vrm || (target && target !== vrm) || !bone?.quaternion) return false;
    if (!overrides.has(vrm)) overrides.set(vrm, new Map());
    const value = normalizeAngles(angles);
    overrides.get(vrm).set(name, value);
    write(bone, value);
    return true;
  }

  function rememberFrozenPose() {
    const { vrm, body } = getContext();
    if (!vrm || frozenPoses.has(vrm)) return;
    frozenPoses.set(vrm, Object.fromEntries(
      Object.entries(body || {}).filter(([, bone]) => bone?.quaternion)
        .map(([name, bone]) => [name, bone.quaternion.clone()]),
    ));
  }

  function setPaused(value) {
    const next = Boolean(value);
    if (next === paused) return false;
    paused = next;
    frozenPoses = new WeakMap();
    if (paused) rememberFrozenPose();
    return true;
  }

  function apply() {
    const { vrm } = getContext();
    if (!vrm) return;
    // Run after mixers/VRM updates for every avatar, including non-focused ones.
    if (paused) {
      rememberFrozenPose();
      for (const [name, rotation] of Object.entries(frozenPoses.get(vrm) || {})) {
        getBone(name)?.quaternion?.copy(rotation);
      }
    }
    const owned = overrides.get(vrm);
    if (!owned) return;
    for (const [name, value] of owned) {
      const bone = getBone(name);
      if (bone?.quaternion) write(bone, value);
      else owned.delete(name);
    }
  }

  return {
    getBone, getEuler, getAuthored, setEuler, apply, setPaused,
    get paused() { return paused; },
    hasOverride: name => overrides.get(getContext().vrm)?.has(name) || false,
    clear: name => overrides.get(getTarget() || getContext().vrm)?.delete(name),
    clearAll: () => overrides.delete(getTarget() || getContext().vrm),
    forget: model => { overrides.delete(model); frozenPoses.delete(model); },
  };
}
