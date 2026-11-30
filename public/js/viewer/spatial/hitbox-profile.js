/** Reference dimensions are authored in pixels and calibrated to world meters. */
export const HITBOX_REFERENCE_HEIGHT_M = 1.6;
const GLOBAL_SCALE = 1.8;
const PIXELS_PER_METER = 320;
const MIN_HEIGHT_M = 0.25;

const DESIGN_BONES = {
  head: { w: 80, h: 120, depth: 0 },
  neck: { w: 45, h: 35, depth: 0 },

  spine: { w: 80, h: 120, depth: 0 },
  hips: { w: 90, h: 70, depth: 0 },

  leftUpperArm: { w: 30, h: 60, depth: 0 },
  leftLowerArm: { w: 26, h: 55, depth: 0 },
  rightUpperArm: { w: 30, h: 60, depth: 0 },
  rightLowerArm: { w: 26, h: 55, depth: 0 },

  leftHand: { w: 36, h: 36, depth: .8 },
  rightHand: { w: 36, h: 36, depth: .8 },

  leftUpperLeg: { w: 40, h: 85, depth: 0 },
  leftLowerLeg: { w: 36, h: 135, depth: 0 },
  rightUpperLeg: { w: 40, h: 85, depth: 0 },
  rightLowerLeg: { w: 36, h: 135, depth: 0 },

  leftFoot: { w: 30, h: 70, depth: 0 },
  rightFoot: { w: 30, h: 70, depth: 0 }
};

export const INTERACTIVE_BONE_NAMES = Object.freeze(Object.keys(DESIGN_BONES));

function normalizedHeight(value) {
  const height = Number(value);
  return Math.max(Number.isFinite(height) && height !== 0 ? height : HITBOX_REFERENCE_HEIGHT_M, MIN_HEIGHT_M);
}

export function getInteractiveBones(heightMeters = HITBOX_REFERENCE_HEIGHT_M) {
  const scale = GLOBAL_SCALE * normalizedHeight(heightMeters) / HITBOX_REFERENCE_HEIGHT_M / PIXELS_PER_METER;
  return Object.fromEntries(Object.entries(DESIGN_BONES).map(([name, { w, h, depth = 0 }]) =>
    [name, { w: w * scale, h: h * scale, depth: depth * scale }]));
}

/** Profiles are owned by models, so a primary avatar cannot resize another one's hitboxes. */
export function createHitboxProfiles() {
  const profiles = new WeakMap();
  const fallback = getInteractiveBones();
  return (model, heightMeters) => {
    if (!model) return fallback;
    const height = normalizedHeight(heightMeters);
    const cached = profiles.get(model);
    if (cached?.height === height) return cached.value;
    const value = getInteractiveBones(height);
    profiles.set(model, { height, value });
    return value;
  };
}
