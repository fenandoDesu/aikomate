import * as THREE from "three";
import { clamp, solveTwoBoneIk } from "./two-bone-ik.js";

const STORAGE_KEY = "aikomate:microphone-ik-settings";
const DEG = Math.PI / 180;
const POLE_SMOOTH = 14;

const cloneVec = (value = {}, fallback = 0) => ({
  x: Number.isFinite(Number(value.x)) ? Number(value.x) : fallback,
  y: Number.isFinite(Number(value.y)) ? Number(value.y) : fallback,
  z: Number.isFinite(Number(value.z)) ? Number(value.z) : fallback,
});

const cloneTransform = (value = {}, posFallback = 0) => ({
  position: cloneVec(value.position, posFallback),
  rotation: cloneVec(value.rotation, 0),
});

function vecNear(a, b, eps = 1e-5) {
  return Math.abs((Number(a?.x) || 0) - (Number(b?.x) || 0)) < eps
    && Math.abs((Number(a?.y) || 0) - (Number(b?.y) || 0)) < eps
    && Math.abs((Number(a?.z) || 0) - (Number(b?.z) || 0)) < eps;
}

const _invPos = new THREE.Vector3();
const _invQuat = new THREE.Quaternion();
const _invScl = new THREE.Vector3(1, 1, 1);
const _invEuler = new THREE.Euler(0, 0, 0, "XYZ");
const _invMat = new THREE.Matrix4();
const _aimLook = new THREE.Vector3();
const _aimUp = new THREE.Vector3();
const _aimRight = new THREE.Vector3();
const _aimWorldUp = new THREE.Vector3();
const _aimLocal = new THREE.Vector3();
const _aimLocalRight = new THREE.Vector3();
const _aimLocalUp = new THREE.Vector3();
const _aimHint = new THREE.Vector3();
const _aimWorldMat = new THREE.Matrix4();
const _aimLocalMat = new THREE.Matrix4();
const _aimQuat = new THREE.Quaternion();

/**
 * Rotation that maps `localAim` onto the world direction from `from` toward `to`.
 * `up` is a world-space hint used to keep roll stable.
 */
export function quatAimingLocalAxisAt(from, to, up, localAim, out = { x: 0, y: 0, z: 0, w: 1 }) {
  _aimLook.set(
    (Number(to?.x) || 0) - (Number(from?.x) || 0),
    (Number(to?.y) || 0) - (Number(from?.y) || 0),
    (Number(to?.z) || 0) - (Number(from?.z) || 0),
  );
  if (_aimLook.lengthSq() < 1e-12) {
    if (typeof out.set === "function") out.set(0, 0, 0, 1);
    else {
      out.x = 0;
      out.y = 0;
      out.z = 0;
      out.w = 1;
    }
    return out;
  }
  _aimLook.normalize();

  _aimLocal.set(Number(localAim?.x) || 0, Number(localAim?.y) || 0, Number(localAim?.z) || 0);
  if (_aimLocal.lengthSq() < 1e-12) _aimLocal.set(0, 1, 0);
  else _aimLocal.normalize();

  _aimUp.set(Number(up?.x) || 0, Number(up?.y) || 0, Number(up?.z) || 0);
  if (_aimUp.lengthSq() < 1e-12) _aimUp.set(0, 1, 0);
  else _aimUp.normalize();

  _aimRight.crossVectors(_aimUp, _aimLook);
  if (_aimRight.lengthSq() < 1e-10) {
    _aimHint.set(Math.abs(_aimLook.y) < 0.9 ? 0 : 1, Math.abs(_aimLook.y) < 0.9 ? 1 : 0, 0);
    _aimRight.crossVectors(_aimHint, _aimLook);
  }
  _aimRight.normalize();
  _aimWorldUp.crossVectors(_aimLook, _aimRight).normalize();

  _aimHint.set(0, 1, 0);
  if (Math.abs(_aimHint.dot(_aimLocal)) > 0.92) _aimHint.set(0, 0, 1);
  _aimLocalRight.crossVectors(_aimHint, _aimLocal);
  if (_aimLocalRight.lengthSq() < 1e-10) {
    _aimHint.set(1, 0, 0);
    _aimLocalRight.crossVectors(_aimHint, _aimLocal);
  }
  _aimLocalRight.normalize();
  _aimLocalUp.crossVectors(_aimLocal, _aimLocalRight).normalize();

  _aimWorldMat.makeBasis(_aimRight, _aimWorldUp, _aimLook);
  _aimLocalMat.makeBasis(_aimLocalRight, _aimLocalUp, _aimLocal);
  _aimWorldMat.multiply(_aimLocalMat.invert());
  _aimQuat.setFromRotationMatrix(_aimWorldMat);
  if (typeof out.copy === "function") out.copy(_aimQuat);
  else {
    out.x = _aimQuat.x;
    out.y = _aimQuat.y;
    out.z = _aimQuat.z;
    out.w = _aimQuat.w;
  }
  return out;
}

const _holdPos = new THREE.Vector3();
const _holdQuat = new THREE.Quaternion();
const _holdAim = new THREE.Vector3();
const _holdShift = new THREE.Vector3();
const _palmEuler = new THREE.Euler(0, 0, 0, "XYZ");
const _palmTwist = new THREE.Quaternion();
const _palmAxis = new THREE.Vector3();

/**
 * Palm rotation: X/Z tilt the mic, Y rolls around the handle (`aimLocal`).
 * Y is applied as an axis-angle around the grille so it does not gimbal-lock
 * when X is ±90°.
 */
export function quatFromPalmEuler(rotation, aimLocal, out) {
  const x = (Number(rotation?.x) || 0) * DEG;
  const y = (Number(rotation?.y) || 0) * DEG;
  const z = (Number(rotation?.z) || 0) * DEG;
  _palmEuler.set(x, 0, z, "XYZ");
  out.setFromEuler(_palmEuler);
  _palmAxis.set(Number(aimLocal?.x) || 0, Number(aimLocal?.y) || 0, Number(aimLocal?.z) || 0);
  if (_palmAxis.lengthSq() < 1e-12) _palmAxis.set(0, 1, 0);
  else _palmAxis.normalize();
  _palmTwist.setFromAxisAngle(_palmAxis, y);
  out.multiply(_palmTwist);
  return out;
}

/**
 * Hand pose that keeps a parented mic capsule at `mouthPos` while its local aim
 * axis (rotated by the hold) still points at `lookTo`. `capsuleLocal` is the
 * mic-head offset in hold space; the handle then orbits that pinned point.
 * `twistRad` is extra roll around that aim, applied to the hand so palm Y
 * turns the wrist.
 */
export function desiredHandPoseForHeldMic(mouthPos, lookTo, up, holdPos, holdQuat, micAimLocal, outPos, outQuat, capsuleLocal, twistRad = 0) {
  _holdQuat.set(
    Number(holdQuat?.x) || 0,
    Number(holdQuat?.y) || 0,
    Number(holdQuat?.z) || 0,
    Number.isFinite(Number(holdQuat?.w)) ? Number(holdQuat.w) : 1,
  );
  if (_holdQuat.lengthSq() < 1e-12) _holdQuat.set(0, 0, 0, 1);
  else _holdQuat.normalize();
  _holdPos.set(Number(holdPos?.x) || 0, Number(holdPos?.y) || 0, Number(holdPos?.z) || 0);
  _holdShift.set(
    Number(capsuleLocal?.x) || 0,
    Number(capsuleLocal?.y) || 0,
    Number(capsuleLocal?.z) || 0,
  );
  _holdShift.applyQuaternion(_holdQuat);
  _holdPos.add(_holdShift);
  _holdAim.set(Number(micAimLocal?.x) || 0, Number(micAimLocal?.y) || 0, Number(micAimLocal?.z) || 0);
  if (_holdAim.lengthSq() < 1e-12) _holdAim.set(0, 1, 0);
  else _holdAim.normalize();
  _holdAim.applyQuaternion(_holdQuat);
  quatAimingLocalAxisAt(mouthPos, lookTo, up, _holdAim, outQuat);
  const twist = Number(twistRad) || 0;
  if (Math.abs(twist) > 1e-8 && outQuat?.multiply) {
    _palmTwist.setFromAxisAngle(_holdAim, twist);
    outQuat.multiply(_palmTwist);
  }
  _holdShift.copy(_holdPos).applyQuaternion(outQuat);
  if (outPos?.isVector3) {
    outPos.set(
      (Number(mouthPos?.x) || 0) - _holdShift.x,
      (Number(mouthPos?.y) || 0) - _holdShift.y,
      (Number(mouthPos?.z) || 0) - _holdShift.z,
    );
  } else if (outPos) {
    outPos.x = (Number(mouthPos?.x) || 0) - _holdShift.x;
    outPos.y = (Number(mouthPos?.y) || 0) - _holdShift.y;
    outPos.z = (Number(mouthPos?.z) || 0) - _holdShift.z;
  }
  return outQuat;
}

const _inferCenter = new THREE.Vector3();
const _inferSize = new THREE.Vector3();
const _inferAim = new THREE.Vector3();
const _inferQuat = new THREE.Quaternion();
const _inferBox = new THREE.Box3();

/** Furthest point of the mic mesh along `aimLocal`, in `hold` local space. */
export function inferCapsuleLocalFromMesh(mesh, hold, aimLocal, out = { x: 0, y: 0.12, z: 0 }) {
  if (!mesh || !hold) {
    out.x = 0;
    out.y = 0.12;
    out.z = 0;
    return out;
  }
  hold.updateWorldMatrix(true, true);
  mesh.updateWorldMatrix(true, true);
  _inferBox.setFromObject(mesh);
  if (_inferBox.isEmpty()) {
    out.x = 0;
    out.y = 0.12;
    out.z = 0;
    return out;
  }
  _inferBox.getCenter(_inferCenter);
  _inferBox.getSize(_inferSize);
  _inferAim.set(Number(aimLocal?.x) || 0, Number(aimLocal?.y) || 0, Number(aimLocal?.z) || 0);
  if (_inferAim.lengthSq() < 1e-12) _inferAim.set(0, 1, 0);
  else _inferAim.normalize();
  const extent = (
    Math.abs(_inferAim.x) * _inferSize.x
    + Math.abs(_inferAim.y) * _inferSize.y
    + Math.abs(_inferAim.z) * _inferSize.z
  ) * 0.5;
  mesh.getWorldQuaternion(_inferQuat);
  _inferAim.applyQuaternion(_inferQuat);
  _inferCenter.addScaledVector(_inferAim, extent);
  hold.worldToLocal(_inferCenter);
  out.x = _inferCenter.x;
  out.y = _inferCenter.y;
  out.z = _inferCenter.z;
  return out;
}

export function invertLocalTransform(transform) {
  const pos = transform?.position;
  const rot = transform?.rotation;
  _invPos.set(Number(pos?.x) || 0, Number(pos?.y) || 0, Number(pos?.z) || 0);
  _invEuler.set(
    (Number(rot?.x) || 0) * DEG,
    (Number(rot?.y) || 0) * DEG,
    (Number(rot?.z) || 0) * DEG,
    "XYZ",
  );
  _invQuat.setFromEuler(_invEuler);
  _invScl.set(1, 1, 1);
  _invMat.compose(_invPos, _invQuat, _invScl).invert();
  _invMat.decompose(_invPos, _invQuat, _invScl);
  _invEuler.setFromQuaternion(_invQuat, "XYZ");
  return {
    position: { x: _invPos.x, y: _invPos.y, z: _invPos.z },
    rotation: { x: _invEuler.x / DEG, y: _invEuler.y / DEG, z: _invEuler.z / DEG },
  };
}

const LEGACY_BEHIND_HEAD_MIC_POS = Object.freeze({ x: 0.05, y: -0.08, z: 0.18 });
const LEGACY_FACE_MOUTH_POS = Object.freeze({ x: 0.04, y: -0.11, z: 0.12 });
const LEGACY_UNTILTED_MIC_ROT = Object.freeze({ x: 0, y: 0, z: 0 });
const LEGACY_TILT_MIC_ROT = Object.freeze({ x: 32, y: -22, z: 10 });
const LEGACY_RIGHT_GRIP_POS = Object.freeze({ x: 0.01, y: -0.03, z: 0 });
const LEGACY_FINGER_CURL = Object.freeze({ proximal: 45, intermediate: 90, distal: 80 });
const LEGACY_HEAD_ATTACH_RIGHT_GRIP = Object.freeze({
  position: Object.freeze({ x: -0.01, y: -0.008, z: 0.03 }),
  rotation: Object.freeze({ x: 0, y: 0, z: 90 }),
});
const HAND_ATTACH_RIGHT_GRIP = invertLocalTransform(LEGACY_HEAD_ATTACH_RIGHT_GRIP);

/** Palm grip differs for VRM0 / VRM1 wrist axes — keep separate authored defaults. */
export const DEFAULT_RIGHT_GRIP_BY_VRM = Object.freeze({
  VRM0: Object.freeze({
    position: Object.freeze({ x: 0.04, y: -0.03, z: 0 }),
    rotation: Object.freeze({ x: 90, y: -10, z: 180 }),
  }),
  VRM1: Object.freeze({
    position: Object.freeze({ x: -0.07, y: -0.03, z: 0 }),
    rotation: Object.freeze({ x: -90, y: -10, z: 180 }),
  }),
});

export function normalizeMicrophoneVrmVersion(version) {
  return String(version || "").toUpperCase() === "VRM0" ? "VRM0" : "VRM1";
}

export function resolveMicrophoneVrmVersion(vrm, preferred = null) {
  if (preferred != null && String(preferred).trim()) {
    return normalizeMicrophoneVrmVersion(preferred);
  }
  const meta = vrm?.meta?.metaVersion;
  if (meta === "0" || meta === 0 || String(vrm?.meta?.specVersion || "").startsWith("0.")) {
    return "VRM0";
  }
  if (meta === "1" || meta === 1 || String(vrm?.meta?.specVersion || "").startsWith("1.")) {
    return "VRM1";
  }
  const face = resolveFaceFrontLocal(vrm);
  return face.z < 0 ? "VRM0" : "VRM1";
}

export function getDefaultMicrophoneRightGrip(vrmVersion) {
  const version = normalizeMicrophoneVrmVersion(vrmVersion);
  return cloneTransform(DEFAULT_RIGHT_GRIP_BY_VRM[version]);
}

function cloneRightGripByVrm(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    VRM0: cloneTransform(src.VRM0 ?? DEFAULT_RIGHT_GRIP_BY_VRM.VRM0),
    VRM1: cloneTransform(src.VRM1 ?? DEFAULT_RIGHT_GRIP_BY_VRM.VRM1),
  };
}

function transformNear(a, b, eps = 1e-5) {
  return vecNear(a?.position, b?.position, eps) && vecNear(a?.rotation, b?.rotation, eps);
}

function isKnownDefaultRightGrip(grip) {
  return transformNear(grip, DEFAULT_RIGHT_GRIP_BY_VRM.VRM0)
    || transformNear(grip, DEFAULT_RIGHT_GRIP_BY_VRM.VRM1)
    || transformNear(grip, HAND_ATTACH_RIGHT_GRIP);
}

/** Effective palm grip for a VRM version (override → default). */
export function resolveMicrophoneRightGrip(settings, vrmVersion) {
  const version = normalizeMicrophoneVrmVersion(vrmVersion);
  const byVrm = settings?.rightGripByVrm?.[version];
  if (byVrm) return cloneTransform(byVrm);
  if (settings?.rightGrip && !isKnownDefaultRightGrip(settings.rightGrip)) {
    return cloneTransform(settings.rightGrip);
  }
  return getDefaultMicrophoneRightGrip(version);
}

/**
 * Merge a flat rightGrip edit into the versioned map for `vrmVersion`.
 * Used by the debug panel, which still edits one grip at a time.
 */
export function mergeMicrophoneRightGripEdit(settings, rightGrip, vrmVersion) {
  const version = normalizeMicrophoneVrmVersion(vrmVersion);
  const next = sanitizeMicrophoneIkSettings(settings);
  if (!rightGrip || typeof rightGrip !== "object") return next;
  next.rightGripByVrm = cloneRightGripByVrm({
    ...next.rightGripByVrm,
    [version]: cloneTransform(rightGrip),
  });
  next.rightGrip = cloneTransform(next.rightGripByVrm[version]);
  return next;
}

export const DEFAULT_MICROPHONE_IK_SETTINGS = Object.freeze({
  forceEnable: false,
  debug: false,
  guidesOptIn: true,
  attachMode: "hand",
  holdMode: "right",
  mic: Object.freeze({
    // Face-local: +X right, +Y up, +Z forward toward the mouth (not raw head-bone +Z).
    position: Object.freeze({ x: 0, y: -0.03, z: 0.16 }),
    rotation: Object.freeze({ x: 0, y: 0, z: 0 }),
  }),
  // Local axis of the mic capsule that should point at the look-at point.
  micAimLocal: Object.freeze({ x: 0, y: 1, z: 0 }),
  // Face-local offset from the head bone that the capsule aims at (+X right, +Y up, +Z forward).
  lookAt: Object.freeze({ x: 0, y: 0, z: 0 }),
  // Extra offset on top of the auto-detected mic-head pivot, in mic-hold space.
  capsuleLocal: Object.freeze({ x: 0, y: 0, z: 0 }),
  micSmoothing: 10,
  // Flat rightGrip mirrors VRM0 for older callers; prefer rightGripByVrm at apply time.
  rightGrip: DEFAULT_RIGHT_GRIP_BY_VRM.VRM0,
  rightGripByVrm: DEFAULT_RIGHT_GRIP_BY_VRM,
  leftGrip: Object.freeze({
    position: Object.freeze({ x: -0.01, y: 0.03, z: 0 }),
    rotation: Object.freeze({ x: 0, y: 0, z: -90 }),
  }),
  rightArmWeight: 1,
  leftArmWeight: 0.75,
  upperArmWeight: 0.9,
  lowerArmWeight: 0.9,
  handWeight: 1,
  ikSmoothing: 22,
  handCalibration: Object.freeze({ x: 0, y: 0, z: 0 }),
  // Right-hand finger curl around the mic (degrees, Z bend; sign flips for VRM0).
  fingerCurl: Object.freeze({ proximal: 45, intermediate: 45, distal: 44 }),
  fingerWeight: 1,
});

const RIGHT_FINGER_NAMES = Object.freeze(["Index", "Middle", "Ring", "Little"]);
const FINGER_JOINTS = Object.freeze([
  Object.freeze({ suffix: "Proximal", key: "proximal" }),
  Object.freeze({ suffix: "Intermediate", key: "intermediate" }),
  Object.freeze({ suffix: "Distal", key: "distal" }),
]);

export function sanitizeMicrophoneIkSettings(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  const holdMode = src.holdMode === "left" || src.holdMode === "twoHand" ? src.holdMode : "right";
  const hasByVrm = src.rightGripByVrm && typeof src.rightGripByVrm === "object"
    && (src.rightGripByVrm.VRM0 || src.rightGripByVrm.VRM1);
  let rightGripByVrm;
  if (hasByVrm) {
    rightGripByVrm = cloneRightGripByVrm(src.rightGripByVrm);
  } else if (src.rightGrip && !isKnownDefaultRightGrip(src.rightGrip)) {
    // Legacy single grip: keep the custom pose on both versions until re-tuned.
    const custom = cloneTransform(src.rightGrip);
    rightGripByVrm = { VRM0: custom, VRM1: cloneTransform(custom) };
  } else {
    rightGripByVrm = cloneRightGripByVrm();
  }
  const rightGrip = cloneTransform(
    src.rightGrip && !isKnownDefaultRightGrip(src.rightGrip)
      ? src.rightGrip
      : rightGripByVrm.VRM0,
  );
  return {
    forceEnable: src.forceEnable === true,
    debug: Boolean(src.debug),
    // Persisted flag: after first load we stop auto-clearing debug, so Show guides can stick.
    guidesOptIn: src.guidesOptIn === true,
    attachMode: src.attachMode === "head" ? "head" : "hand",
    holdMode,
    mic: cloneTransform(src.mic ?? DEFAULT_MICROPHONE_IK_SETTINGS.mic),
    micAimLocal: (() => {
      const aim = cloneVec(src.micAimLocal ?? DEFAULT_MICROPHONE_IK_SETTINGS.micAimLocal);
      if (Math.hypot(aim.x, aim.y, aim.z) < 1e-8) {
        return cloneVec(DEFAULT_MICROPHONE_IK_SETTINGS.micAimLocal);
      }
      return aim;
    })(),
    lookAt: cloneVec(src.lookAt ?? DEFAULT_MICROPHONE_IK_SETTINGS.lookAt),
    capsuleLocal: cloneVec(src.capsuleLocal ?? DEFAULT_MICROPHONE_IK_SETTINGS.capsuleLocal),
    micSmoothing: clamp(src.micSmoothing ?? DEFAULT_MICROPHONE_IK_SETTINGS.micSmoothing, 0, 80),
    rightGrip,
    rightGripByVrm,
    leftGrip: cloneTransform(src.leftGrip ?? DEFAULT_MICROPHONE_IK_SETTINGS.leftGrip),
    rightArmWeight: clamp(src.rightArmWeight ?? 1, 0, 1),
    leftArmWeight: clamp(src.leftArmWeight ?? 0.75, 0, 1),
    upperArmWeight: clamp(src.upperArmWeight ?? 0.8, 0, 1),
    lowerArmWeight: clamp(src.lowerArmWeight ?? 0.95, 0, 1),
    handWeight: clamp(src.handWeight ?? 1, 0, 1),
    ikSmoothing: clamp(src.ikSmoothing ?? 22, 0, 80),
    handCalibration: cloneVec(src.handCalibration ?? DEFAULT_MICROPHONE_IK_SETTINGS.handCalibration),
    fingerCurl: {
      proximal: clamp(src.fingerCurl?.proximal ?? DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.proximal, -180, 180),
      intermediate: clamp(src.fingerCurl?.intermediate ?? DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.intermediate, -180, 180),
      distal: clamp(src.fingerCurl?.distal ?? DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.distal, -180, 180),
    },
    fingerWeight: clamp(src.fingerWeight ?? 1, 0, 1),
  };
}

export function resolveVrmAxisFactor(vrm) {
  const face = resolveFaceFrontLocal(vrm);
  return face.z < 0 ? -1 : 1;
}

export function fingerCurlEulerDeg(angleDeg, axisFactor = 1) {
  return { x: 0, y: 0, z: (Number(angleDeg) || 0) * (axisFactor < 0 ? -1 : 1) };
}

export function loadMicrophoneIkSettings() {
  try {
    const raw = globalThis.localStorage?.getItem?.(STORAGE_KEY);
    if (!raw) return sanitizeMicrophoneIkSettings(DEFAULT_MICROPHONE_IK_SETTINGS);
    const parsed = JSON.parse(raw);
    const next = sanitizeMicrophoneIkSettings(parsed);
    let changed = false;
    // One-shot: old "debug visuals" was often left on while tuning. Guides are
    // opt-in now — clear a persisted debug:true once so markers start hidden.
    if (parsed?.guidesOptIn !== true) {
      next.debug = false;
      next.guidesOptIn = true;
      changed = true;
    }
    if (vecNear(next.mic?.position, LEGACY_BEHIND_HEAD_MIC_POS)) {
      next.mic.position = cloneVec(DEFAULT_MICROPHONE_IK_SETTINGS.mic.position);
      changed = true;
    }
    if (vecNear(next.mic?.position, LEGACY_FACE_MOUTH_POS)) {
      next.mic.position = cloneVec(DEFAULT_MICROPHONE_IK_SETTINGS.mic.position);
      changed = true;
    }
    if (
      vecNear(next.mic?.rotation, LEGACY_UNTILTED_MIC_ROT)
      && vecNear(next.rightGrip?.position, LEGACY_RIGHT_GRIP_POS)
    ) {
      next.mic.rotation = cloneVec(DEFAULT_MICROPHONE_IK_SETTINGS.mic.rotation);
      next.rightGripByVrm = cloneRightGripByVrm();
      next.rightGrip = cloneTransform(next.rightGripByVrm.VRM0);
      changed = true;
    }
    if (
      vecNear(next.rightGrip?.position, HAND_ATTACH_RIGHT_GRIP.position)
      && vecNear(next.rightGrip?.rotation, HAND_ATTACH_RIGHT_GRIP.rotation, 1e-3)
    ) {
      next.rightGripByVrm = cloneRightGripByVrm();
      next.rightGrip = cloneTransform(next.rightGripByVrm.VRM0);
      changed = true;
    }
    // Promote a single stock grip to the versioned defaults (VRM0 + VRM1 palms differ).
    if (!parsed?.rightGripByVrm && isKnownDefaultRightGrip(parsed?.rightGrip || next.rightGrip)) {
      next.rightGripByVrm = cloneRightGripByVrm();
      next.rightGrip = cloneTransform(next.rightGripByVrm.VRM0);
      changed = true;
    }
    if (vecNear(next.mic?.rotation, LEGACY_TILT_MIC_ROT)) {
      next.mic.rotation = cloneVec(DEFAULT_MICROPHONE_IK_SETTINGS.mic.rotation);
      changed = true;
    }
    if (Math.abs((next.micSmoothing ?? 0) - 18) < 1e-5) {
      next.micSmoothing = DEFAULT_MICROPHONE_IK_SETTINGS.micSmoothing;
      changed = true;
    }
    if (
      Math.abs((next.upperArmWeight ?? 0) - 0.8) < 1e-5
      && Math.abs((next.lowerArmWeight ?? 0) - 0.95) < 1e-5
    ) {
      next.upperArmWeight = DEFAULT_MICROPHONE_IK_SETTINGS.upperArmWeight;
      next.lowerArmWeight = DEFAULT_MICROPHONE_IK_SETTINGS.lowerArmWeight;
      changed = true;
    }
    if (
      Math.abs((next.fingerCurl?.proximal ?? 0) - LEGACY_FINGER_CURL.proximal) < 1e-5
      && Math.abs((next.fingerCurl?.intermediate ?? 0) - LEGACY_FINGER_CURL.intermediate) < 1e-5
      && Math.abs((next.fingerCurl?.distal ?? 0) - LEGACY_FINGER_CURL.distal) < 1e-5
    ) {
      next.fingerCurl = {
        proximal: DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.proximal,
        intermediate: DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.intermediate,
        distal: DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl.distal,
      };
      changed = true;
    }
    if (parsed?.attachMode !== "hand") {
      if (!isKnownDefaultRightGrip(next.rightGrip)) {
        const inverted = invertLocalTransform(next.rightGrip);
        next.rightGrip = inverted;
        next.leftGrip = invertLocalTransform(next.leftGrip);
        next.rightGripByVrm = {
          VRM0: cloneTransform(inverted),
          VRM1: cloneTransform(inverted),
        };
      } else {
        next.rightGripByVrm = cloneRightGripByVrm();
        next.rightGrip = cloneTransform(next.rightGripByVrm.VRM0);
      }
      next.attachMode = "hand";
      changed = true;
    }
    if (changed) persistMicrophoneIkSettings(next);
    return next;
  } catch {
    return sanitizeMicrophoneIkSettings(DEFAULT_MICROPHONE_IK_SETTINGS);
  }
}

export function persistMicrophoneIkSettings(settings) {
  const next = sanitizeMicrophoneIkSettings(settings);
  try {
    globalThis.localStorage?.setItem?.(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
  return next;
}

function getHumanoidBone(vrm, name) {
  const humanoid = vrm?.humanoid;
  if (!humanoid) return null;
  return humanoid.getNormalizedBoneNode?.(name) || humanoid.getRawBoneNode?.(name) || null;
}

function collectRightFingerBones(vrm) {
  const out = [];
  for (const finger of RIGHT_FINGER_NAMES) {
    for (const joint of FINGER_JOINTS) {
      const bone = getHumanoidBone(vrm, `right${finger}${joint.suffix}`);
      if (bone) out.push({ bone, key: joint.key });
    }
  }
  return out;
}

export function resolveFaceFrontLocal(vrm) {
  const ff = vrm?.lookAt?.faceFront;
  if (
    ff
    && Number.isFinite(Number(ff.x))
    && Number.isFinite(Number(ff.y))
    && Number.isFinite(Number(ff.z))
    && (Number(ff.x) !== 0 || Number(ff.y) !== 0 || Number(ff.z) !== 0)
  ) {
    return { x: Number(ff.x), y: Number(ff.y), z: Number(ff.z) };
  }
  const meta = vrm?.meta?.metaVersion;
  const isVrm0 = meta === "0" || meta === 0 || String(vrm?.meta?.specVersion || "").startsWith("0.");
  return { x: 0, y: 0, z: isVrm0 ? -1 : 1 };
}

/** Map face-local offset (+X right, +Y up, +Z forward) into head-bone local space. */
export function faceOffsetToHeadLocal(faceFront, offset, out = { x: 0, y: 0, z: 0 }) {
  const fx = Number(faceFront?.x) || 0;
  const fy = Number(faceFront?.y) || 0;
  const fz = Number.isFinite(Number(faceFront?.z)) ? Number(faceFront.z) : 1;
  const fl = Math.hypot(fx, fy, fz) || 1;
  const nx = fx / fl;
  const ny = fy / fl;
  const nz = fz / fl;
  let rx = nz;
  let ry = 0;
  let rz = -nx;
  const rl = Math.hypot(rx, ry, rz);
  if (rl < 1e-8) {
    rx = 1;
    ry = 0;
    rz = 0;
  } else {
    rx /= rl;
    ry /= rl;
    rz /= rl;
  }
  const ux = ny * rz - nz * ry;
  const uy = nz * rx - nx * rz;
  const uz = nx * ry - ny * rx;
  const ox = Number(offset?.x) || 0;
  const oy = Number(offset?.y) || 0;
  const oz = Number(offset?.z) || 0;
  out.x = rx * ox + ux * oy + nx * oz;
  out.y = ry * ox + uy * oy + ny * oz;
  out.z = rz * ox + uz * oy + nz * oz;
  return out;
}

function expAlpha(speed, dt) {
  const s = Math.max(0, Number(speed) || 0);
  const t = Math.max(0, Number(dt) || 0);
  if (s <= 0 || t <= 0) return 1;
  return 1 - Math.exp(-s * t);
}

function applyLocalTransform(object, transform) {
  if (!object || !transform) return;
  object.position.set(
    Number(transform.position?.x) || 0,
    Number(transform.position?.y) || 0,
    Number(transform.position?.z) || 0,
  );
  object.rotation.set(
    (Number(transform.rotation?.x) || 0) * DEG,
    (Number(transform.rotation?.y) || 0) * DEG,
    (Number(transform.rotation?.z) || 0) * DEG,
  );
}

function restAxisLocal(bone, child, target) {
  bone.updateWorldMatrix(true, false);
  child.updateWorldMatrix(true, false);
  const parentPos = new THREE.Vector3();
  const childPos = new THREE.Vector3();
  const worldQuat = new THREE.Quaternion();
  bone.getWorldPosition(parentPos);
  child.getWorldPosition(childPos);
  bone.getWorldQuaternion(worldQuat);
  target.copy(childPos).sub(parentPos);
  const len = target.length();
  if (!(len > 1e-8)) {
    target.set(0, 1, 0);
    return 0.2;
  }
  target.normalize();
  target.applyQuaternion(worldQuat.clone().invert());
  if (target.lengthSq() < 1e-10) target.set(0, 1, 0);
  else target.normalize();
  return len;
}

function worldBoneDirection(out, bone, restAxisLocalVec, worldQuat) {
  bone.getWorldQuaternion(worldQuat);
  out.copy(restAxisLocalVec).applyQuaternion(worldQuat);
  if (out.lengthSq() < 1e-10) out.set(0, 1, 0);
  else out.normalize();
  return out;
}

function isFiniteQuat(q) {
  return Number.isFinite(q?.x) && Number.isFinite(q?.y) && Number.isFinite(q?.z) && Number.isFinite(q?.w);
}

function makeDebugSphere(color, radius = 0.012, opacity = 0.9) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 16, 12),
    new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity }),
  );
  mesh.renderOrder = 12;
  mesh.frustumCulled = false;
  return mesh;
}

function disableDepth(object) {
  object?.traverse?.((child) => {
    const raw = child.material;
    if (!raw) return;
    const list = Array.isArray(raw) ? raw : [raw];
    const next = list.map((material) => {
      const cloned = material.clone();
      cloned.depthTest = false;
      cloned.depthWrite = false;
      return cloned;
    });
    child.material = Array.isArray(raw) ? next : next[0];
    if (child.renderOrder < 12) child.renderOrder = 12;
  });
}

function makeGripTargetMarker() {
  const group = new THREE.Group();
  group.name = "rightHandGripMarker";
  group.visible = false;
  const core = makeDebugSphere(0xff33cc, 0.016, 1);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0xff33cc,
      depthTest: false,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    }),
  );
  halo.renderOrder = 12;
  halo.frustumCulled = false;
  const axes = new THREE.AxesHelper(0.08);
  disableDepth(axes);
  group.add(core, halo, axes);
  return group;
}

function makeDebugLine(color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, depthTest: false }));
  line.renderOrder = 9;
  line.frustumCulled = false;
  return line;
}

function setLine(line, a, b) {
  const attr = line.geometry.getAttribute("position");
  attr.setXYZ(0, a.x, a.y, a.z);
  attr.setXYZ(1, b.x, b.y, b.z);
  attr.needsUpdate = true;
  line.geometry.computeBoundingSphere();
}

export class MicrophoneIKController {
  constructor() {
    this.settings = sanitizeMicrophoneIkSettings(DEFAULT_MICROPHONE_IK_SETTINGS);
    this.enabled = false;
    this.vrm = null;
    this.scene = null;
    this.bones = null;
    this.lengths = { rightL1: 0, rightL2: 0, leftL1: 0, leftL2: 0 };
    this.restAxis = {
      rightUpper: new THREE.Vector3(0, 1, 0),
      rightLower: new THREE.Vector3(0, 1, 0),
      leftUpper: new THREE.Vector3(0, 1, 0),
      leftLower: new THREE.Vector3(0, 1, 0),
    };
    this.mouthTarget = null;
    this.micHold = null;
    this.micMesh = null;
    this.markers = null;
    this.debug = null;
    this.faceFront = new THREE.Vector3(0, 0, 1);
    this.vrmFactor = 1;
    this.vrmVersion = "VRM1";
    this.rightFingers = [];
    this.capsuleLocal = new THREE.Vector3(0, 0.12, 0);
    this._prevBend = { x: 0, y: -1, z: 0 };
    this._scratch = {
      shoulder: new THREE.Vector3(),
      elbow: new THREE.Vector3(),
      hand: new THREE.Vector3(),
      target: new THREE.Vector3(),
      headMic: new THREE.Vector3(),
      solvedElbow: { x: 0, y: 0, z: 0 },
      upperDir: { x: 0, y: 1, z: 0 },
      lowerDir: { x: 0, y: 1, z: 0 },
      bendDir: { x: 0, y: -1, z: 0 },
      fallback: { x: 1, y: -0.35, z: -0.2 },
      currentDir: new THREE.Vector3(),
      desiredDir: new THREE.Vector3(),
      worldQuat: new THREE.Quaternion(),
      parentWorld: new THREE.Quaternion(),
      deltaWorld: new THREE.Quaternion(),
      localDelta: new THREE.Quaternion(),
      ikLocal: new THREE.Quaternion(),
      animatedLocal: new THREE.Quaternion(),
      gripWorld: new THREE.Quaternion(),
      calib: new THREE.Quaternion(),
      faceQuat: new THREE.Quaternion(),
      userQuat: new THREE.Quaternion(),
      desiredQuat: new THREE.Quaternion(),
      handTargetQuat: new THREE.Quaternion(),
      basisMatrix: new THREE.Matrix4(),
      invHold: new THREE.Matrix4(),
      handTargetMat: new THREE.Matrix4(),
      lookFrom: new THREE.Vector3(),
      lookTo: new THREE.Vector3(),
      lookUp: new THREE.Vector3(),
      gripPos: new THREE.Vector3(),
      gripQuat: new THREE.Quaternion(),
      capsuleLocal: new THREE.Vector3(),
      capsuleWorld: new THREE.Vector3(),
      euler: new THREE.Euler(),
      fingerQuat: new THREE.Quaternion(),
      chestRight: new THREE.Vector3(),
      chestDown: new THREE.Vector3(),
      chestBack: new THREE.Vector3(),
      poleEnd: new THREE.Vector3(),
    };
  }

  bind(vrm, scene, options = {}) {
    this.dispose();
    this.vrm = vrm || null;
    this.scene = scene || null;
    if (!vrm) return false;

    const rightUpper = getHumanoidBone(vrm, "rightUpperArm");
    const rightLower = getHumanoidBone(vrm, "rightLowerArm");
    const rightHand = getHumanoidBone(vrm, "rightHand");
    const leftUpper = getHumanoidBone(vrm, "leftUpperArm");
    const leftLower = getHumanoidBone(vrm, "leftLowerArm");
    const leftHand = getHumanoidBone(vrm, "leftHand");
    const head = getHumanoidBone(vrm, "head");
    const chest = getHumanoidBone(vrm, "upperChest") || getHumanoidBone(vrm, "chest") || getHumanoidBone(vrm, "spine");
    if (!rightUpper || !rightLower || !rightHand || !head) return false;

    vrm.scene?.updateMatrixWorld?.(true);
    const face = resolveFaceFrontLocal(vrm);
    this.faceFront.set(face.x, face.y, face.z);
    if (this.faceFront.lengthSq() > 1e-10) this.faceFront.normalize();
    else this.faceFront.set(0, 0, 1);
    this.vrmFactor = resolveVrmAxisFactor(vrm);
    this.vrmVersion = resolveMicrophoneVrmVersion(vrm, options?.vrmVersion);
    this.bones = { rightUpper, rightLower, rightHand, leftUpper, leftLower, leftHand, head, chest };
    this.rightFingers = collectRightFingerBones(vrm);
    this.lengths.rightL1 = restAxisLocal(rightUpper, rightLower, this.restAxis.rightUpper);
    this.lengths.rightL2 = restAxisLocal(rightLower, rightHand, this.restAxis.rightLower);
    if (leftUpper && leftLower && leftHand) {
      this.lengths.leftL1 = restAxisLocal(leftUpper, leftLower, this.restAxis.leftUpper);
      this.lengths.leftL2 = restAxisLocal(leftLower, leftHand, this.restAxis.leftLower);
    }

    this.mouthTarget = new THREE.Group();
    this.mouthTarget.name = "microphoneMouthTarget";
    this.micHold = new THREE.Group();
    this.micHold.name = "microphoneHandHold";
    head.add(this.mouthTarget);
    rightHand.add(this.micHold);
    this._applyRigTransforms(true);
    this._computeDesiredHand(0, true);
    this.mouthTarget.visible = false;
    this.micHold.visible = false;
    this._ensureMarkers();
    this._ensureDebug();
    this._syncMarkerVisibility();
    return true;
  }

  attachMicMesh(mesh) {
    if (!this.micHold || !mesh) return;
    if (this.micMesh?.parent) this.micMesh.parent.remove(this.micMesh);
    this.micMesh = mesh;
    mesh.visible = true;
    const box = new THREE.Box3().setFromObject(mesh);
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      mesh.position.sub(center);
    }
    this.micHold.add(mesh);
    this.micHold.updateWorldMatrix(true, true);
    inferCapsuleLocalFromMesh(mesh, this.micHold, this.settings.micAimLocal, this.capsuleLocal);
    this._syncCapsuleMarker();
  }

  setSettings(settings) {
    this.settings = sanitizeMicrophoneIkSettings({ ...this.settings, ...settings });
    this._applyRigTransforms(true);
    if (this.bones?.head && this.mouthTarget) this._computeDesiredHand(0, true);
    this._syncCapsuleMarker();
    this._syncMarkerVisibility();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.mouthTarget) this.mouthTarget.visible = this.enabled;
    if (this.micHold) this.micHold.visible = this.enabled;
    this._syncMarkerVisibility();
    if (!this.enabled) this._prevBend = { x: 0, y: -1, z: 0 };
  }

  isBound() {
    return Boolean(this.bones?.rightUpper && this.mouthTarget && this.micHold);
  }

  update(deltaTime) {
    if (!this.enabled || !this.bones?.rightUpper || !this.mouthTarget || !this.micHold) {
      this._syncMarkerVisibility();
      return false;
    }

    this._applyRigTransforms(false, deltaTime);
    this.bones.head.updateWorldMatrix(true, true);
    this._computeDesiredHand(deltaTime, false);

    const s = this._scratch;
    const { rightUpper, rightLower, rightHand, chest } = this.bones;
    rightUpper.getWorldPosition(s.shoulder);
    rightLower.getWorldPosition(s.elbow);
    rightHand.getWorldPosition(s.hand);

    if (chest) {
      chest.updateWorldMatrix(true, false);
      chest.getWorldQuaternion(s.worldQuat);
      s.chestRight.set(1, 0, 0).applyQuaternion(s.worldQuat).normalize();
      s.chestDown.set(0, -1, 0).applyQuaternion(s.worldQuat).normalize();
      s.chestBack.set(0, 0, -1).applyQuaternion(s.worldQuat).normalize();
      s.fallback.x = s.chestRight.x * 0.85 + s.chestDown.x * 0.4 + s.chestBack.x * 0.25;
      s.fallback.y = s.chestRight.y * 0.85 + s.chestDown.y * 0.4 + s.chestBack.y * 0.25;
      s.fallback.z = s.chestRight.z * 0.85 + s.chestDown.z * 0.4 + s.chestBack.z * 0.25;
    }

    const solved = solveTwoBoneIk({
      shoulder: s.shoulder,
      target: s.target,
      animatedElbow: s.elbow,
      length1: this.lengths.rightL1,
      length2: this.lengths.rightL2,
      previousBendDir: this._prevBend,
      fallbackBendDir: s.fallback,
      outElbow: s.solvedElbow,
      outUpperDir: s.upperDir,
      outLowerDir: s.lowerDir,
      outBendDir: s.bendDir,
    });
    if (!solved.ok) {
      this._applyFingerCurl(this.settings.rightArmWeight);
      this._updateTargetMarkers(s);
      return false;
    }

    const poleAlpha = expAlpha(POLE_SMOOTH, deltaTime);
    this._prevBend.x += (s.bendDir.x - this._prevBend.x) * poleAlpha;
    this._prevBend.y += (s.bendDir.y - this._prevBend.y) * poleAlpha;
    this._prevBend.z += (s.bendDir.z - this._prevBend.z) * poleAlpha;

    const globalW = this.settings.rightArmWeight;
    const upperW = globalW * this.settings.upperArmWeight;
    const lowerW = globalW * this.settings.lowerArmWeight;
    const handW = globalW * this.settings.handWeight;

    this._swingBone(rightUpper, this.restAxis.rightUpper, s.upperDir, upperW);
    rightUpper.updateWorldMatrix(true, true);
    this._swingBone(rightLower, this.restAxis.rightLower, s.lowerDir, lowerW);
    rightLower.updateWorldMatrix(true, true);
    this._orientHandToWorldQuat(rightHand, s.handTargetQuat, handW);
    this._applyFingerCurl(handW);

    rightHand.getWorldPosition(s.hand);
    this.micHold.updateWorldMatrix(true, true);
    this._updateTargetMarkers(s);
    if (this.settings.debug) this._updateDebug(s, solved);
    return true;
  }

  getEditorState() {
    const settings = sanitizeMicrophoneIkSettings(this.settings);
    settings.rightGrip = resolveMicrophoneRightGrip(settings, this.vrmVersion);
    return {
      enabled: this.enabled,
      bound: this.isBound(),
      vrmVersion: this.vrmVersion,
      settings,
    };
  }

  dispose() {
    if (this.micMesh?.parent) this.micMesh.parent.remove(this.micMesh);
    if (this.micHold?.parent) this.micHold.parent.remove(this.micHold);
    if (this.mouthTarget?.parent) this.mouthTarget.parent.remove(this.mouthTarget);
    if (this.markers?.group?.parent) this.markers.group.parent.remove(this.markers.group);
    if (this.debug?.group?.parent) this.debug.group.parent.remove(this.debug.group);
    this.mouthTarget = null;
    this.micHold = null;
    this.micMesh = null;
    this.markers = null;
    this.debug = null;
    this.bones = null;
    this.rightFingers = [];
    this.vrm = null;
    this.scene = null;
    this.vrmVersion = "VRM1";
  }

  _effectiveRightGrip() {
    return resolveMicrophoneRightGrip(this.settings, this.vrmVersion);
  }

  _applyRigTransforms(immediate = false, deltaTime = 1 / 60) {
    if (!this.mouthTarget) return;
    const alpha = immediate ? 1 : expAlpha(this.settings.micSmoothing, deltaTime);
    const pos = this.settings.mic.position;
    const s = this._scratch;
    faceOffsetToHeadLocal(this.faceFront, pos, s.headMic);
    this.mouthTarget.position.x += (s.headMic.x - this.mouthTarget.position.x) * alpha;
    this.mouthTarget.position.y += (s.headMic.y - this.mouthTarget.position.y) * alpha;
    this.mouthTarget.position.z += (s.headMic.z - this.mouthTarget.position.z) * alpha;
    if (this.micHold) {
      const grip = this._effectiveRightGrip();
      this.micHold.position.set(
        Number(grip.position?.x) || 0,
        Number(grip.position?.y) || 0,
        Number(grip.position?.z) || 0,
      );
      quatFromPalmEuler(grip.rotation, this.settings.micAimLocal, this.micHold.quaternion);
      const rot = this.settings.mic.rotation;
      s.euler.set(
        (Number(rot?.x) || 0) * DEG,
        (Number(rot?.y) || 0) * DEG,
        (Number(rot?.z) || 0) * DEG,
        "XYZ",
      );
      s.userQuat.setFromEuler(s.euler);
      this.micHold.quaternion.multiply(s.userQuat);
    }
  }

  _computeDesiredHand(deltaTime = 1 / 60, immediate = false) {
    const s = this._scratch;
    const gripSettings = this._effectiveRightGrip();
    this.mouthTarget.updateWorldMatrix(true, false);
    this.mouthTarget.getWorldPosition(s.lookFrom);
    this.micHold.updateMatrix();
    this.micHold.matrix.decompose(s.gripPos, s.gripQuat, s.chestBack);
    if (this.bones?.head) {
      this.bones.head.getWorldQuaternion(s.parentWorld);
      faceOffsetToHeadLocal(this.faceFront, this.settings.lookAt, s.headMic);
      s.lookTo.copy(s.headMic);
      this.bones.head.localToWorld(s.lookTo);
      s.lookUp.set(0, 1, 0).applyQuaternion(s.parentWorld);
      if (s.lookTo.distanceToSquared(s.lookFrom) < 1e-8) {
        s.desiredDir.copy(this.faceFront);
        if (s.desiredDir.lengthSq() < 1e-10) s.desiredDir.set(0, 0, 1);
        else s.desiredDir.normalize();
        s.desiredDir.negate().applyQuaternion(s.parentWorld);
        s.lookTo.copy(s.lookFrom).add(s.desiredDir);
      }
      desiredHandPoseForHeldMic(
        s.lookFrom,
        s.lookTo,
        s.lookUp,
        s.gripPos,
        s.gripQuat,
        this.settings.micAimLocal,
        s.target,
        s.handTargetQuat,
        this._effectiveCapsuleLocal(s.capsuleLocal),
        (Number(gripSettings?.rotation?.y) || 0) * DEG,
      );
      s.desiredQuat.copy(s.handTargetQuat).multiply(s.gripQuat);
      s.localDelta.copy(s.parentWorld).invert().multiply(s.desiredQuat);
      if (immediate) this.mouthTarget.quaternion.copy(s.localDelta);
      else this.mouthTarget.quaternion.slerp(s.localDelta, expAlpha(this.settings.micSmoothing, deltaTime));
      this.mouthTarget.updateWorldMatrix(true, false);
    } else {
      s.target.copy(s.lookFrom);
      s.handTargetQuat.identity();
    }
  }

  _swingBone(bone, restAxis, desired, weight) {
    if (!bone || !(weight > 0)) return;
    const s = this._scratch;
    s.animatedLocal.copy(bone.quaternion);
    worldBoneDirection(s.currentDir, bone, restAxis, s.worldQuat);
    s.desiredDir.set(desired.x, desired.y, desired.z);
    if (s.desiredDir.lengthSq() < 1e-10 || s.currentDir.lengthSq() < 1e-10) return;
    s.desiredDir.normalize();
    s.deltaWorld.setFromUnitVectors(s.currentDir, s.desiredDir);
    const parent = bone.parent;
    if (parent) {
      parent.updateWorldMatrix(true, false);
      parent.getWorldQuaternion(s.parentWorld);
      s.localDelta.copy(s.parentWorld).invert().multiply(s.deltaWorld).multiply(s.parentWorld);
    } else {
      s.localDelta.copy(s.deltaWorld);
    }
    s.ikLocal.copy(s.localDelta).multiply(s.animatedLocal);
    if (!isFiniteQuat(s.ikLocal)) return;
    bone.quaternion.copy(s.animatedLocal).slerp(s.ikLocal, clamp(weight, 0, 1));
    if (!isFiniteQuat(bone.quaternion)) bone.quaternion.copy(s.animatedLocal);
  }

  _orientHandToWorldQuat(hand, worldQuat, weight) {
    if (!hand || !worldQuat || !(weight > 0)) return;
    const s = this._scratch;
    s.animatedLocal.copy(hand.quaternion);
    const parent = hand.parent;
    if (!parent) return;
    parent.updateWorldMatrix(true, false);
    parent.getWorldQuaternion(s.parentWorld);
    s.euler.set(
      this.settings.handCalibration.x * DEG,
      this.settings.handCalibration.y * DEG,
      this.settings.handCalibration.z * DEG,
    );
    s.calib.setFromEuler(s.euler);
    s.ikLocal.copy(s.parentWorld).invert().multiply(worldQuat).multiply(s.calib);
    if (!isFiniteQuat(s.ikLocal)) return;
    hand.quaternion.copy(s.animatedLocal).slerp(s.ikLocal, clamp(weight, 0, 1));
    if (!isFiniteQuat(hand.quaternion)) hand.quaternion.copy(s.animatedLocal);
  }

  _effectiveCapsuleLocal(out) {
    const nudge = this.settings.capsuleLocal;
    out.copy(this.capsuleLocal);
    out.x += Number(nudge?.x) || 0;
    out.y += Number(nudge?.y) || 0;
    out.z += Number(nudge?.z) || 0;
    return out;
  }

  _syncCapsuleMarker() {
    if (!this.micHold) return;
    let marker = this.micHold.getObjectByName("micCapsulePivot");
    if (!marker) {
      marker = makeDebugSphere(0xccff55, 0.011, 1);
      marker.name = "micCapsulePivot";
      marker.visible = false;
      this.micHold.add(marker);
    }
    this._effectiveCapsuleLocal(marker.position);
  }

  _applyFingerCurl(armWeight = 1) {
    const weight = clamp(armWeight * (this.settings.fingerWeight ?? 1), 0, 1);
    if (!(weight > 0) || !this.rightFingers?.length) return;
    const curl = this.settings.fingerCurl || DEFAULT_MICROPHONE_IK_SETTINGS.fingerCurl;
    const s = this._scratch;
    for (const { bone, key } of this.rightFingers) {
      if (!bone) continue;
      const euler = fingerCurlEulerDeg(curl[key], this.vrmFactor);
      s.euler.set(euler.x * DEG, euler.y * DEG, euler.z * DEG, "XYZ");
      s.fingerQuat.setFromEuler(s.euler);
      if (!isFiniteQuat(s.fingerQuat)) continue;
      if (weight >= 0.999) bone.quaternion.copy(s.fingerQuat);
      else bone.quaternion.slerp(s.fingerQuat, weight);
      if (!isFiniteQuat(bone.quaternion)) bone.quaternion.copy(s.fingerQuat);
    }
  }

  _ensureMarkers() {
    if (this.mouthTarget && !this.mouthTarget.getObjectByName("rightHandGripMarker")) {
      this.mouthTarget.add(makeGripTargetMarker());
    }
    if (this.micHold && !this.micHold.getObjectByName("micInHandAxes")) {
      const axes = new THREE.AxesHelper(0.07);
      axes.name = "micInHandAxes";
      axes.visible = false;
      disableDepth(axes);
      this.micHold.add(axes);
    }
    this._syncCapsuleMarker();
    if (!this.scene || this.markers) return;
    const group = new THREE.Group();
    group.name = "microphoneIkTargetMarkers";
    group.visible = false;
    const hand = makeDebugSphere(0x33ffff, 0.013, 0.95);
    const lookAt = makeDebugSphere(0xff88aa, 0.01, 0.95);
    const errorLine = makeDebugLine(0xffee55);
    const aimLine = makeDebugLine(0xff66aa);
    errorLine.renderOrder = 12;
    errorLine.material.depthTest = false;
    aimLine.renderOrder = 12;
    aimLine.material.depthTest = false;
    group.add(hand, lookAt, errorLine, aimLine);
    this.scene.add(group);
    this.markers = { group, hand, lookAt, errorLine, aimLine };
  }

  _syncMarkerVisibility() {
    const show = Boolean(this.enabled && this.settings.debug && this.mouthTarget);
    const gripMarker = this.mouthTarget?.getObjectByName("rightHandGripMarker");
    if (gripMarker) gripMarker.visible = show;
    const handAxes = this.micHold?.getObjectByName("micInHandAxes");
    if (handAxes) handAxes.visible = show;
    const capsulePivot = this.micHold?.getObjectByName("micCapsulePivot");
    if (capsulePivot) capsulePivot.visible = show;
    if (this.markers?.group) this.markers.group.visible = show;
    if (this.debug?.group) this.debug.group.visible = show;
  }

  _updateTargetMarkers(s) {
    if (!this.settings.debug) {
      this._syncMarkerVisibility();
      return;
    }
    this._ensureMarkers();
    this._syncMarkerVisibility();
    if (!this.markers?.group || !this.enabled) return;
    this.markers.hand.position.copy(s.hand);
    if (this.markers.lookAt) this.markers.lookAt.position.copy(s.lookTo);
    this._syncCapsuleMarker();
    const pivot = this.micHold?.getObjectByName("micCapsulePivot");
    if (pivot && this.micHold) {
      this.micHold.updateWorldMatrix(true, true);
      pivot.getWorldPosition(s.capsuleWorld);
      setLine(this.markers.errorLine, s.capsuleWorld, s.lookFrom);
    } else {
      setLine(this.markers.errorLine, s.hand, s.target);
    }
    if (this.markers.aimLine) setLine(this.markers.aimLine, s.lookFrom, s.lookTo);
  }

  _ensureDebug() {
    if (!this.scene || this.debug) return;
    const group = new THREE.Group();
    group.name = "microphoneIkDebug";
    group.visible = false;
    const spheres = {
      shoulder: makeDebugSphere(0xff5555),
      animatedElbow: makeDebugSphere(0xffaa33),
      solvedElbow: makeDebugSphere(0x55ff88, 0.014),
      handTarget: makeDebugSphere(0x55ccff),
    };
    const lines = {
      shoulderTarget: makeDebugLine(0x88aaff),
      chain: makeDebugLine(0x55ff88),
      chainLower: makeDebugLine(0x55ff88),
      pole: makeDebugLine(0xffaa33),
    };
    for (const mesh of Object.values(spheres)) group.add(mesh);
    for (const line of Object.values(lines)) group.add(line);
    this.scene.add(group);
    this.debug = { group, spheres, lines };
  }

  _updateDebug(s) {
    if (!this.debug) this._ensureDebug();
    if (!this.debug) return;
    this.debug.group.visible = Boolean(this.settings.debug);
    if (!this.settings.debug) return;
    this.debug.spheres.shoulder.position.copy(s.shoulder);
    this.debug.spheres.animatedElbow.position.copy(s.elbow);
    this.debug.spheres.solvedElbow.position.set(s.solvedElbow.x, s.solvedElbow.y, s.solvedElbow.z);
    this.debug.spheres.handTarget.position.copy(s.target);
    setLine(this.debug.lines.shoulderTarget, s.shoulder, s.target);
    setLine(
      this.debug.lines.chain,
      s.shoulder,
      this.debug.spheres.solvedElbow.position,
    );
    setLine(
      this.debug.lines.chainLower,
      this.debug.spheres.solvedElbow.position,
      s.target,
    );
    s.poleEnd.set(
      s.elbow.x + this._prevBend.x * 0.12,
      s.elbow.y + this._prevBend.y * 0.12,
      s.elbow.z + this._prevBend.z * 0.12,
    );
    setLine(this.debug.lines.pole, s.elbow, s.poleEnd);
  }
}

export function createMicrophoneIKController() {
  return new MicrophoneIKController();
}
