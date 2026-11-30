/** Per-object consumable tuning and stat boosts (shared by viewer + UI). */
export const CONSUMABLE_DEFAULT_LIGHT_FACTOR = 1;

/**
 * Multiply hand attach position by vrmFactor per axis (VRM0 = -1, VRM1 = 1).
 * Toggle each axis to flip sign between VRM versions; Y is usually left unchanged.
 */
export const CONSUMABLE_HAND_VRM_AXIS_SCALE = {
  position: { x: true, y: false, z: true },
};

/**
 * Apply vrmFactor to handOffset components (position only).
 */
export function applyConsumableHandVrmAxisScale(vector, axisKey, vrmFactor, consumableDef) {
  if (axisKey !== "position") return { ...vector };

  const handVrmAxis = consumableDef?.handVrmAxis;
  if (handVrmAxis == null || handVrmAxis === false) return { ...vector };

  const defaults = CONSUMABLE_HAND_VRM_AXIS_SCALE.position;
  const axisScale = handVrmAxis === true
    ? defaults
    : { ...defaults, ...handVrmAxis.position };

  const scaleAxis = (value, useVrmFactor) => (useVrmFactor ? value * vrmFactor : value);
  return {
    x: scaleAxis(vector.x, axisScale.x),
    y: scaleAxis(vector.y, axisScale.y),
    z: scaleAxis(vector.z, axisScale.z),
  };
}

/** Pick handRotation for the active VRM version (explicit per-version overrides). */
export function getConsumableHandRotation(consumableDef, vrmVersion) {
  if (!consumableDef) return null;
  const byVrm = consumableDef.handRotationByVrm;
  if (byVrm) {
    return byVrm[vrmVersion] ?? byVrm.VRM0 ?? consumableDef.handRotation ?? null;
  }
  return consumableDef.handRotation ?? null;
}

const DRINK_HAND_ROTATION_BY_VRM = {
  VRM0: { x: -90, y: -20, z: 0 },
  VRM1: { x: 90, y: 160, z: 0 },
};

const FOOD_HAND = {
  attach: "bothHands",
  handOffset: { x: 0, y: -0.07, z: -0.06 },
  handRotation: { x: 190, y: 0, z: 0 },
};

const DRINK_HAND = {
  attach: "leftHand",
  handVrmAxis: true,
  handOffset: { x: 0.06, y: -0.02, z: 0.0 },
  handRotationByVrm: DRINK_HAND_ROTATION_BY_VRM,
};

export const CONSUMABLE_DEFINITIONS = {
  // --- Meals (high hunger) ---
  burger: {
    proactiveName: "burger",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.20,
    lightFactor: 1,
    statBoost: { hunger: 35, thirst: 0, energy: 5 },
  },
  pizza: {
    proactiveName: "pizza",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.22,
    lightFactor: 1,
    statBoost: { hunger: 38, thirst: 0, energy: 5 },
  },
  sandwich: {
    proactiveName: "sandwich",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.18,
    lightFactor: 1,
    statBoost: { hunger: 28, thirst: 0, energy: 6 },
  },
  hot_dog: {
    proactiveName: "hot dog",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.20,
    lightFactor: 1,
    statBoost: { hunger: 30, thirst: 0, energy: 5 },
  },
  sushi: {
    proactiveName: "sushi",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.12,
    lightFactor: 1.1,
    statBoost: { hunger: 25, thirst: 5, energy: 8 },
  },
  fries: {
    proactiveName: "fries",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.18,
    lightFactor: 1,
    statBoost: { hunger: 22, thirst: 0, energy: 8 },
  },
  taco: {
    proactiveName: "taco",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.18,
    lightFactor: 1,
    statBoost: { hunger: 32, thirst: 0, energy: 6 },
  },

  // --- Sweets / snacks (hunger + energy; cake/chocolate also boost love) ---
  cake: {
    proactiveName: "cake",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.16,
    lightFactor: 1.15,
    statBoost: { hunger: 22, thirst: 0, energy: 12, love: 8 },
  },
  donut: {
    proactiveName: "donut",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.14,
    lightFactor: 1.15,
    statBoost: { hunger: 18, thirst: 0, energy: 14 },
  },
  cookie: {
    proactiveName: "cookie",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.12,
    lightFactor: 1.2,
    statBoost: { hunger: 12, thirst: 0, energy: 10 },
  },
  chocolate: {
    proactiveName: "chocolate",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.12,
    lightFactor: 1.2,
    statBoost: { hunger: 10, thirst: 0, energy: 15, love: 12 },
  },
  ice_cream: {
    proactiveName: "ice cream",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.18,
    lightFactor: 1.1,
    statBoost: { hunger: 14, thirst: 8, energy: 12 },
  },
  popcorn: {
    proactiveName: "popcorn",
    animationKind: "burger",
    ...FOOD_HAND,
    targetSize: 0.18,
    lightFactor: 1,
    statBoost: { hunger: 12, thirst: 0, energy: 8 },
  },

  // --- Drinks ---
  water: {
    proactiveName: "water",
    animationKind: "water",
    ...DRINK_HAND,
    targetSize: 0.20,
    lightFactor: 1,
    statBoost: { hunger: 0, thirst: 40, energy: 0 },
  },
  coffee: {
    proactiveName: "coffee",
    animationKind: "coffee",
    attach: "leftHand",
    handVrmAxis: true,
    handOffset: { x: 0.12, y: -0.04, z: 0.0 },
    handRotationByVrm: DRINK_HAND_ROTATION_BY_VRM,
    targetSize: 0.20,
    lightFactor: 1,
    statBoost: { hunger: 0, thirst: 5, energy: 25 },
  },
  soda: {
    proactiveName: "soda",
    animationKind: "water",
    ...DRINK_HAND,
    targetSize: 0.14,
    lightFactor: 1,
    statBoost: { hunger: 0, thirst: 28, energy: 18 },
  },
};

export const CONSUMABLE_OBJECT_KEYS = new Set(Object.keys(CONSUMABLE_DEFINITIONS));

export function isConsumableObjectKey(key) {
  return CONSUMABLE_OBJECT_KEYS.has(key);
}

export function getConsumableDefinition(objectKey) {
  return objectKey ? CONSUMABLE_DEFINITIONS[objectKey] : null;
}

export function getConsumableStatBoost(objectKey) {
  return getConsumableDefinition(objectKey)?.statBoost ?? null;
}

/** Convert a displayed love boost into intimacy petProgress steps. */
export function consumableLoveBoostToIntimacySteps(loveBoost) {
  const amount = Number(loveBoost) || 0;
  if (amount <= 0) return 0;
  // ~4 love UI points ≈ one pet; keeps cake/chocolate meaningful without a full level-up.
  return Math.max(1, Math.round(amount / 4));
}

/** Human-readable item name for after-meal proactive API payloads. */
export function getConsumableProactiveItemName(objectKey) {
  const def = getConsumableDefinition(objectKey);
  if (def?.proactiveName) return def.proactiveName;
  return String(objectKey || "").trim().replace(/_/g, " ").replace(/-/g, " ");
}
