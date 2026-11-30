/**
 * Thigh Skirt Assist (root lift).
 *
 * Procedural rest-pose offset applied after animation / humanoid pose and
 * before VRM SpringBone. It is not physics: each frame the spring joint rest
 * (_initialLocalRotation) is rebuilt from the T-pose rest so values do not
 * accumulate. SpringBone still simulates cloth from that rest.
 */

import * as THREE from "three";

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export const DEFAULT_THIGH_SKIRT_ASSIST = Object.freeze({
  enabled: true,
  drape: true,
  activationDeg: 95,
  fullInfluenceDeg: 95,
  follow: 0.1,
  maxDeg: 41,
  flipLiftSign: false,
  drapeChildCount: 3,
});

const SKIRT_NAME_RE = /skirt|skrt|suso|dress|\u30b9\u30ab\u30fc\u30c8|\u88fe/i;
const EXCLUDE_NAME_RE = /hair|kami|\u9aea|head|breast|mune|bust|oppai|tail|shippo|\u5c3e|ribbon|tie|ear|antenna|ahoge|bang|whisker|beard/i;
const HIPS_NAME_RE = /hip|pelvis|waist|\u8170|\u81c0/i;

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _axisX = new THREE.Vector3(1, 0, 0);
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();

const bindStateByVrm = new WeakMap();

let currentSettings = { ...DEFAULT_THIGH_SKIRT_ASSIST };

export function wrapPi(radians) {
  if (!Number.isFinite(radians)) return 0;
  let a = radians;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function hermiteSmoothstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function thighInfluence(raisedRad, activationRad, fullInfluenceRad) {
  const raised = Math.max(0, raisedRad);
  const lo = Math.max(0, activationRad);
  const hi = Math.max(lo, fullInfluenceRad);
  if (raised <= lo) return 0;
  if (raised >= hi || hi <= lo) return 1;
  return hermiteSmoothstep((raised - lo) / (hi - lo));
}

export function thighContribution(raisedRad, settings) {
  const activation = degToRad(settings?.activationDeg ?? DEFAULT_THIGH_SKIRT_ASSIST.activationDeg);
  const full = degToRad(settings?.fullInfluenceDeg ?? DEFAULT_THIGH_SKIRT_ASSIST.fullInfluenceDeg);
  const follow = clamp01(settings?.follow ?? DEFAULT_THIGH_SKIRT_ASSIST.follow);
  const influence = thighInfluence(raisedRad, activation, full);
  return Math.max(0, raisedRad) * influence * follow;
}

export function rootAssistRadians(contributionRad, regionWeight, maxAssistRad) {
  const weight = Number.isFinite(regionWeight) ? regionWeight : 0;
  const cap = Math.max(0, maxAssistRad);
  return Math.min(Math.max(0, contributionRad) * weight, cap);
}

export function pickDriverContribution(driver, leftContrib, rightContrib) {
  if (driver === "left") return Math.max(0, leftContrib);
  if (driver === "right") return Math.max(0, rightContrib);
  if (driver === "both") return Math.max(0, leftContrib) + Math.max(0, rightContrib);
  return 0;
}

export function isSkirtBoneName(name) {
  return SKIRT_NAME_RE.test(String(name || ""));
}

export function isExcludedSpringName(name) {
  return EXCLUDE_NAME_RE.test(String(name || ""));
}

/**
 * Classify a skirt-root bone name into a thigh driver + region weight.
 * front left/right → that leg @ 1.0
 * left/right → that leg @ 0.7
 * front center → both @ 0.4
 * back → both / back-side @ 0.15
 */
export function classifySkirtRegion(name) {
  const raw = String(name || "");
  const n = raw.toLowerCase();
  const compact = n.replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, "_");

  const isBack = /back|rear|behind|ushiro|\u5f8c\u308d|\u5f8c/.test(n)
    || /(?:^|[_\-.])b(?:[_\-.]|\d|$)/.test(n);
  const isFront = /front|fore|mae|\u524d/.test(n)
    || /(?:^|[_\-.])f(?:[_\-.]|\d|$)/.test(n);
  const isLeft = /left|hidari|\u5de6/.test(n)
    || /(?:^|[_\-.])l(?:[_\-.]|\d|$)/.test(n)
    || /(?:^|_)l(?:_|$|\d)/.test(compact);
  const isRight = /right|migi|\u53f3/.test(n)
    || /(?:^|[_\-.])r(?:[_\-.]|\d|$)/.test(n)
    || /(?:^|_)r(?:_|$|\d)/.test(compact);

  if (isLeft && !isRight) {
    return { driver: "left", weight: isFront ? 1 : isBack ? 0.15 : 0.7 };
  }
  if (isRight && !isLeft) {
    return { driver: "right", weight: isFront ? 1 : isBack ? 0.15 : 0.7 };
  }
  if (isBack) return { driver: "both", weight: 0.15 };
  if (isFront) return { driver: "both", weight: 0.4 };
  return { driver: "both", weight: 0.4 };
}

export function sanitizeThighSkirtAssistSettings(raw, defaults = DEFAULT_THIGH_SKIRT_ASSIST) {
  const base = defaults && typeof defaults === "object" ? defaults : DEFAULT_THIGH_SKIRT_ASSIST;
  const src = raw && typeof raw === "object" ? raw : {};
  let activationDeg = clampNumber(src.activationDeg, base.activationDeg, 0, 150);
  let fullInfluenceDeg = clampNumber(src.fullInfluenceDeg, base.fullInfluenceDeg, 0, 170);
  if (fullInfluenceDeg < activationDeg) fullInfluenceDeg = activationDeg;
  return {
    enabled: src.enabled === undefined ? base.enabled !== false : src.enabled !== false,
    drape: src.drape === undefined ? base.drape === true : src.drape === true,
    activationDeg,
    fullInfluenceDeg,
    follow: clampNumber(src.follow, base.follow, 0, 1),
    maxDeg: clampNumber(src.maxDeg, base.maxDeg, 0, 150),
    flipLiftSign: src.flipLiftSign === undefined ? base.flipLiftSign === true : src.flipLiftSign === true,
    drapeChildCount: Math.max(2, Math.min(4, Math.round(
      clampNumber(src.drapeChildCount, base.drapeChildCount ?? 3, 2, 4),
    ))),
  };
}

export function setThighSkirtAssistSettings(raw) {
  currentSettings = sanitizeThighSkirtAssistSettings(raw);
  return currentSettings;
}

export function getThighSkirtAssistSettings() {
  return currentSettings;
}

export function unsignedThighLift(currentLocalX, restLocalX, liftSign = 1) {
  const sign = liftSign < 0 ? -1 : 1;
  const xDelta = wrapPi(currentLocalX - restLocalX);
  return Math.max(0, xDelta * sign);
}

export function bindThighSkirtAssist(vrm) {
  if (!vrm) return null;
  const prev = bindStateByVrm.get(vrm);
  if (prev?.patchedManager && vrm.springBoneManager) {
    vrm.springBoneManager.update = prev.originalUpdate;
  }

  const manager = vrm.springBoneManager;
  if (!manager?.joints) {
    bindStateByVrm.delete(vrm);
    return null;
  }

  const leftThigh = getHumanoidBone(vrm, "leftUpperLeg");
  const rightThigh = getHumanoidBone(vrm, "rightUpperLeg");
  const leftKnee = getHumanoidBone(vrm, "leftLowerLeg");
  const rightKnee = getHumanoidBone(vrm, "rightLowerLeg");
  const hips = getHumanoidBone(vrm, "hips") || findHipsObject(vrm);

  const leftRestX = localXFromQuat(leftThigh?.quaternion);
  const rightRestX = localXFromQuat(rightThigh?.quaternion);
  let leftLiftSign = detectLiftSign(leftThigh, leftKnee);
  let rightLiftSign = detectLiftSign(rightThigh, rightKnee);

  const boneToJoint = new Map();
  for (const joint of manager.joints) {
    if (joint?.bone) boneToJoint.set(joint.bone, joint);
  }

  const chainRoots = [];
  for (const joint of manager.joints) {
    const bone = joint?.bone;
    if (!bone) continue;
    const parent = bone.parent;
    if (parent && boneToJoint.has(parent)) continue;
    chainRoots.push(joint);
  }

  const namedRoots = chainRoots.filter((joint) => isSkirtBoneName(joint.bone?.name));
  let chosen = namedRoots;
  if (!chosen.length) {
    chosen = chainRoots.filter((joint) => {
      const name = joint.bone?.name || "";
      if (isExcludedSpringName(name)) return false;
      return isDescendantOf(joint.bone, hips);
    });
  }

  const roots = [];
  for (const joint of chosen) {
    const restQuat = cloneJointRestQuat(joint);
    const restMatrix = cloneJointRestMatrix(joint);
    if (!restQuat || !restMatrix) continue;
    const region = classifySkirtRegion(joint.bone?.name);
    const children = collectChainChildren(joint, boneToJoint, 4).map((child) => ({
      joint: child,
      restQuat: cloneJointRestQuat(child),
      restMatrix: cloneJointRestMatrix(child),
    })).filter((entry) => entry.restQuat && entry.restMatrix);
    roots.push({
      joint,
      restQuat,
      restMatrix,
      driver: region.driver,
      weight: region.weight,
      children,
    });
  }

  const originalUpdate = manager.update.bind(manager);
  const state = {
    leftThigh,
    rightThigh,
    leftKnee,
    rightKnee,
    hips,
    leftRestX,
    rightRestX,
    leftLiftSign,
    rightLiftSign,
    roots,
    originalUpdate: roots.length ? originalUpdate : null,
    patchedManager: roots.length ? manager : null,
  };
  if (roots.length) {
    manager.update = (delta) => {
      applyThighSkirtAssist(vrm);
      originalUpdate(delta);
    };
  }
  bindStateByVrm.set(vrm, state);
  if (roots.length) {
    console.log(`[thigh-skirt-assist] bound ${roots.length} skirt root(s)`);
  }
  return state;
}

export function unbindThighSkirtAssist(vrm) {
  const state = bindStateByVrm.get(vrm);
  if (!state) return;
  if (state.patchedManager && state.originalUpdate) {
    state.patchedManager.update = state.originalUpdate;
  }
  restoreAllRests(state);
  bindStateByVrm.delete(vrm);
}

export function applyThighSkirtAssist(vrm, settings = currentSettings) {
  const state = bindStateByVrm.get(vrm);
  if (!state?.roots?.length) return;

  const cfg = settings && typeof settings === "object" ? settings : currentSettings;
  if (!cfg.enabled) {
    restoreAllRests(state);
    return;
  }

  const flip = cfg.flipLiftSign === true ? -1 : 1;
  const leftSign = (state.leftLiftSign || 1) * flip;
  const rightSign = (state.rightLiftSign || 1) * flip;
  const maxAssist = degToRad(cfg.maxDeg);

  const leftRaised = state.leftThigh
    ? unsignedThighLift(localXFromQuat(state.leftThigh.quaternion), state.leftRestX, leftSign)
    : 0;
  const rightRaised = state.rightThigh
    ? unsignedThighLift(localXFromQuat(state.rightThigh.quaternion), state.rightRestX, rightSign)
    : 0;

  const leftContrib = thighContribution(leftRaised, cfg);
  const rightContrib = thighContribution(rightRaised, cfg);

  for (const root of state.roots) {
    const contrib = pickDriverContribution(root.driver, leftContrib, rightContrib);
    const unsignedAssist = rootAssistRadians(contrib, root.weight, maxAssist);
    const outputSign = outputLiftSign(root.driver, leftContrib, rightContrib, leftSign, rightSign);
    const assistX = unsignedAssist * outputSign;
    writeJointRest(root.joint, root.restQuat, root.restMatrix, assistX);

    if (cfg.drape) {
      applyDrapePass(root, state, cfg, {
        leftRaised,
        rightRaised,
        leftSign,
        rightSign,
        assistX,
      });
    } else {
      restoreChildRests(root);
    }
  }
}

function applyDrapePass(root, state, cfg, ctx) {
  const count = Math.max(2, Math.min(4, cfg.drapeChildCount || 3));
  const children = root.children.slice(0, count);
  if (!children.length) return;

  const useRight = root.driver === "right"
    || (root.driver === "both" && ctx.rightRaised > ctx.leftRaised);
  const hip = useRight ? state.rightThigh : state.leftThigh;
  const knee = useRight ? state.rightKnee : state.leftKnee;
  const otherHip = useRight ? state.leftThigh : state.rightThigh;
  if (!hip || !knee) {
    restoreChildRests(root);
    return;
  }

  hip.updateWorldMatrix(true, false);
  knee.updateWorldMatrix(true, false);
  if (otherHip) otherHip.updateWorldMatrix(true, false);

  hip.getWorldPosition(_vA);
  knee.getWorldPosition(_vB);
  _vC.subVectors(_vB, _vA);
  const lineLen = _vC.length();
  if (lineLen < 1e-5) {
    restoreChildRests(root);
    return;
  }
  _vC.multiplyScalar(1 / lineLen);

  // Offset the hip→knee line away from the other thigh so the chain sits on
  // the surface rather than the bone center.
  if (otherHip) {
    otherHip.getWorldPosition(_vD);
    _vD.sub(_vA);
    _vD.addScaledVector(_vC, -_vD.dot(_vC));
    if (_vD.lengthSq() > 1e-8) {
      _vD.normalize().multiplyScalar(-0.055);
      _vA.add(_vD);
    }
  }

  const follow = clamp01(cfg.follow);
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const bone = child.joint.bone;
    const parent = bone?.parent;
    if (!parent || !child.joint._boneAxis) {
      writeJointRest(child.joint, child.restQuat, child.restMatrix, ctx.assistX * Math.pow(0.45, i + 1));
      continue;
    }

    parent.updateWorldMatrix(true, false);
    bone.updateWorldMatrix(false, false);
    bone.getWorldPosition(_pos);

    const t = clamp01((i + 1) / (children.length + 1));
    _vD.copy(_vA).addScaledVector(_vC, t * lineLen);
    _vB.subVectors(_vD, _pos);
    if (_vB.lengthSq() < 1e-10) {
      writeJointRest(child.joint, child.restQuat, child.restMatrix, 0);
      continue;
    }
    _vB.normalize();

    parent.getWorldQuaternion(_quatB);
    _quatB.invert();
    _vB.applyQuaternion(_quatB);

    _quat.setFromUnitVectors(child.joint._boneAxis, _vB);
    _quatB.copy(child.restQuat).slerp(_quat, follow * Math.pow(0.65, i));
    writeJointRestQuat(child.joint, child.restMatrix, _quatB);
  }
}

function outputLiftSign(driver, leftContrib, rightContrib, leftSign, rightSign) {
  if (driver === "right") return rightSign;
  if (driver === "left") return leftSign;
  if (rightContrib > leftContrib) return rightSign;
  return leftSign;
}

function restoreAllRests(state) {
  for (const root of state.roots) {
    writeJointRest(root.joint, root.restQuat, root.restMatrix, 0);
    restoreChildRests(root);
  }
}

function restoreChildRests(root) {
  for (const child of root.children) {
    writeJointRest(child.joint, child.restQuat, child.restMatrix, 0);
  }
}

function writeJointRest(joint, restQuat, restMatrix, assistX) {
  if (!joint?._initialLocalRotation || !joint._initialLocalMatrix) return;
  if (!assistX) {
    joint._initialLocalRotation.copy(restQuat);
    joint._initialLocalMatrix.copy(restMatrix);
    return;
  }
  _quat.setFromAxisAngle(_axisX, assistX);
  joint._initialLocalRotation.copy(restQuat).multiply(_quat);
  restMatrix.decompose(_pos, _quatB, _scale);
  joint._initialLocalMatrix.compose(_pos, joint._initialLocalRotation, _scale);
}

function writeJointRestQuat(joint, restMatrix, quat) {
  if (!joint?._initialLocalRotation || !joint._initialLocalMatrix) return;
  joint._initialLocalRotation.copy(quat);
  restMatrix.decompose(_pos, _quatB, _scale);
  joint._initialLocalMatrix.compose(_pos, joint._initialLocalRotation, _scale);
}

function cloneJointRestQuat(joint) {
  const src = joint?._initialLocalRotation;
  return src ? src.clone() : joint?.bone?.quaternion?.clone() || null;
}

function cloneJointRestMatrix(joint) {
  const src = joint?._initialLocalMatrix;
  if (src) return src.clone();
  if (!joint?.bone) return null;
  joint.bone.updateMatrix();
  return joint.bone.matrix.clone();
}

function collectChainChildren(rootJoint, boneToJoint, maxDepth) {
  const out = [];
  let current = nextChainBone(rootJoint, boneToJoint);
  while (current && out.length < maxDepth) {
    const joint = boneToJoint.get(current);
    if (!joint) break;
    out.push(joint);
    current = nextChainBone(joint, boneToJoint);
  }
  return out;
}

function nextChainBone(joint, boneToJoint) {
  if (joint?.child && boneToJoint.has(joint.child)) return joint.child;
  const bone = joint?.bone;
  if (!bone?.children) return null;
  for (const child of bone.children) {
    if (boneToJoint.has(child)) return child;
  }
  return null;
}

function getHumanoidBone(vrm, name) {
  const humanoid = vrm?.humanoid;
  if (!humanoid) return null;
  return humanoid.getNormalizedBoneNode?.(name)
    || humanoid.getRawBoneNode?.(name)
    || null;
}

function findHipsObject(vrm) {
  let found = null;
  vrm?.scene?.traverse?.((obj) => {
    if (found || !obj?.name) return;
    if (HIPS_NAME_RE.test(obj.name)) found = obj;
  });
  return found;
}

function isDescendantOf(node, ancestor) {
  if (!node || !ancestor) return false;
  let cur = node;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

function localXFromQuat(quat) {
  if (!quat) return 0;
  _euler.setFromQuaternion(quat, "XYZ");
  return _euler.x;
}

function detectLiftSign(thigh, knee) {
  if (!thigh || !knee) return 1;
  const restQuat = thigh.quaternion.clone();
  thigh.updateWorldMatrix(true, false);
  knee.updateWorldMatrix(true, false);
  const restY = knee.getWorldPosition(_vA).y;

  const probe = 12 * DEG;
  thigh.quaternion.copy(restQuat);
  thigh.quaternion.multiply(_quat.setFromAxisAngle(_axisX, probe));
  thigh.updateMatrixWorld(true);
  const plusY = knee.getWorldPosition(_vB).y;

  thigh.quaternion.copy(restQuat);
  thigh.quaternion.multiply(_quat.setFromAxisAngle(_axisX, -probe));
  thigh.updateMatrixWorld(true);
  const minusY = knee.getWorldPosition(_vC).y;

  thigh.quaternion.copy(restQuat);
  thigh.updateMatrixWorld(true);

  const plusLift = plusY - restY;
  const minusLift = minusY - restY;
  if (minusLift > plusLift && minusLift > 1e-5) return -1;
  return 1;
}

function degToRad(deg) {
  return (Number(deg) || 0) * DEG;
}

function clamp01(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

function clampNumber(value, fallback, min, max) {
  const n = Number(value);
  const base = Number.isFinite(n) ? n : Number(fallback) || 0;
  return Math.min(max, Math.max(min, base));
}
