import {
  applyConsumableHandVrmAxisScale,
  CONSUMABLE_DEFINITIONS,
  getConsumableHandRotation,
} from "../consumable-config.js";

const cloneVec = (value = {}) => ({
  x: Number(value.x) || 0,
  y: Number(value.y) || 0,
  z: Number(value.z) || 0,
});

const cloneTransform = (value = {}) => ({
  position: cloneVec(value.position),
  rotation: cloneVec(value.rotation),
});

const held = (id, label, hand, byVrm) => Object.freeze({
  id,
  label,
  kind: "held",
  hand,
  byVrm: Object.freeze({
    VRM0: Object.freeze(cloneTransform(byVrm.VRM0)),
    VRM1: Object.freeze(cloneTransform(byVrm.VRM1)),
  }),
});

const consumable = (id) => {
  const def = CONSUMABLE_DEFINITIONS[id];
  return Object.freeze({
    id,
    label: def?.proactiveName
      ? def.proactiveName.replace(/\b\w/g, (ch) => ch.toUpperCase())
      : id,
    kind: "consumable",
    hand: def?.attach === "leftHand" ? "leftHand" : def?.attach === "bothHands" ? "bothHands" : "rightHand",
    consumableKey: id,
  });
};

const BOOK_HELD_TRANSFORM_VRM0 = Object.freeze({
  position: Object.freeze({ x: 0.184, y: -0.058, z: 0.014 }),
  rotation: Object.freeze({ x: 19.9, y: -47.4, z: 151.9 }),
});

const BOOK_HELD_TRANSFORM_VRM1 = Object.freeze({
  position: Object.freeze({ x: -0.166, y: -0.071, z: -0.027 }),
  rotation: Object.freeze({ x: 160.0, y: 46.0, z: -19.4 }),
});

/** Chest-local hug pose; tune via the prop gizmo. Origin of toy-cat-plush is the hang point. */
const PLUSHIE_HELD_TRANSFORM_VRM1 = Object.freeze({
  position: Object.freeze({ x: 0, y: 0.3, z: 0.12 }),
  rotation: Object.freeze({ x: 8, y: 90, z: 0 }),
});

const PLUSHIE_HELD_TRANSFORM_VRM0 = Object.freeze({
  position: Object.freeze({ x: -0.007, y: 0.239, z: -0.104 }),
  rotation: Object.freeze({ x: -33.4, y: -80.0, z: -102.0 }),
});

export const PROP_ATTACH_DEFS = Object.freeze([
  held("book", "Book", "rightHand", {
    VRM0: BOOK_HELD_TRANSFORM_VRM0,
    VRM1: BOOK_HELD_TRANSFORM_VRM1,
  }),
  held("phone", "Phone", "leftHand", {
    VRM1: { position: { x: 0.07, y: -0.02, z: 0 }, rotation: { x: -90, y: 20, z: -115 } },
    VRM0: { position: { x: -0.07, y: -0.02, z: 0 }, rotation: { x: -85, y: -20, z: 60 } },
  }),
  held("plushie", "Plushie", "chest", {
    VRM1: PLUSHIE_HELD_TRANSFORM_VRM1,
    VRM0: PLUSHIE_HELD_TRANSFORM_VRM0,
  }),
  ...Object.keys(CONSUMABLE_DEFINITIONS).map(consumable),
]);

const PROP_BY_ID = new Map(PROP_ATTACH_DEFS.map((def) => [def.id, def]));

/** @type {Record<string, { VRM0?: { position: object, rotation: object }, VRM1?: { position: object, rotation: object } }>} */
let overridesByProp = Object.create(null);

export function listPropAttachDefs() {
  return PROP_ATTACH_DEFS;
}

export function getPropAttachDef(id) {
  return PROP_BY_ID.get(String(id || "").trim()) || null;
}

export function normalizeVrmVersion(version) {
  return String(version || "").toUpperCase() === "VRM0" ? "VRM0" : "VRM1";
}

/** Held props keep separate VRM0 / VRM1 attach poses (wrist axes differ). */
export function heldPropAttachVersion(_id, vrmVersion) {
  return normalizeVrmVersion(vrmVersion);
}

export function resolvePropAttachId(fileOrKey) {
  const raw = String(fileOrKey || "").trim();
  if (!raw) return null;
  if (PROP_BY_ID.has(raw)) return raw;
  const file = raw.replace(/^.*[/\\]/, "");
  const key = file.replace(/\.glb$/i, "");
  if (key === "phone") return "phone";
  if (key === "plushie" || key === "toy-cat-plush") return "plushie";
  if (key === "book" || key.startsWith("manga-") || key.includes("romance-manga")) return "book";
  if (PROP_BY_ID.has(key)) return key;
  return null;
}

function defaultHeldTransform(def, vrmVersion) {
  const version = normalizeVrmVersion(vrmVersion);
  return cloneTransform(def.byVrm?.[version] || def.byVrm?.VRM1 || {});
}

function defaultConsumableTransform(def, vrmVersion) {
  const version = normalizeVrmVersion(vrmVersion);
  const consumableDef = CONSUMABLE_DEFINITIONS[def.consumableKey];
  const vrmFactor = version === "VRM0" ? -1 : 1;
  const position = applyConsumableHandVrmAxisScale(
    consumableDef?.handOffset || { x: 0, y: 0, z: 0 },
    "position",
    vrmFactor,
    consumableDef,
  );
  const rotation = getConsumableHandRotation(consumableDef, version) || { x: 0, y: 0, z: 0 };
  return cloneTransform({ position, rotation });
}

export function getDefaultPropAttachTransform(id, vrmVersion) {
  const def = getPropAttachDef(id);
  if (!def) return null;
  const version = heldPropAttachVersion(def.id, vrmVersion);
  if (def.kind === "consumable") return defaultConsumableTransform(def, version);
  return defaultHeldTransform(def, version);
}

export function hasPropAttachOverride(id, vrmVersion) {
  const def = getPropAttachDef(id);
  if (!def) return false;
  const version = heldPropAttachVersion(def.id, vrmVersion);
  return Boolean(overridesByProp[def.id]?.[version]);
}

export function getPropAttachTransform(id, vrmVersion) {
  const def = getPropAttachDef(id);
  if (!def) return null;
  const version = heldPropAttachVersion(def.id, vrmVersion);
  const override = overridesByProp[def.id]?.[version];
  if (override) return cloneTransform(override);
  return getDefaultPropAttachTransform(def.id, version);
}

export function setPropAttachOverride(id, vrmVersion, patch = {}) {
  const def = getPropAttachDef(id);
  if (!def) return null;
  const version = heldPropAttachVersion(def.id, vrmVersion);
  const current = getPropAttachTransform(def.id, version);
  const next = cloneTransform({
    position: { ...current.position, ...patch.position },
    rotation: { ...current.rotation, ...patch.rotation },
  });
  if (!overridesByProp[def.id]) overridesByProp[def.id] = {};
  overridesByProp[def.id][version] = next;
  return cloneTransform(next);
}

export function resetPropAttachOverride(id, vrmVersion) {
  const def = getPropAttachDef(id);
  if (!def) return getDefaultPropAttachTransform(id, vrmVersion);
  const version = heldPropAttachVersion(def.id, vrmVersion);
  if (overridesByProp[def.id]) {
    delete overridesByProp[def.id][version];
    if (!overridesByProp[def.id].VRM0 && !overridesByProp[def.id].VRM1) {
      delete overridesByProp[def.id];
    }
  }
  return getDefaultPropAttachTransform(def.id, version);
}

export function serializePropAttachOverrides() {
  const out = {};
  for (const [id, byVrm] of Object.entries(overridesByProp)) {
    out[id] = {};
    if (byVrm.VRM0) out[id].VRM0 = cloneTransform(byVrm.VRM0);
    if (byVrm.VRM1) out[id].VRM1 = cloneTransform(byVrm.VRM1);
  }
  return out;
}

export function loadPropAttachOverrides(data) {
  overridesByProp = Object.create(null);
  if (!data || typeof data !== "object") return;
  for (const [id, byVrm] of Object.entries(data)) {
    if (!getPropAttachDef(id) || !byVrm || typeof byVrm !== "object") continue;
    for (const version of ["VRM0", "VRM1"]) {
      if (!byVrm[version]) continue;
      setPropAttachOverride(id, version, byVrm[version]);
    }
  }
}

export function listPropAttachDebugRows(vrmVersion, attachedIds = []) {
  const attached = new Set(attachedIds);
  const version = normalizeVrmVersion(vrmVersion);
  return PROP_ATTACH_DEFS.map((def) => {
    const transform = getPropAttachTransform(def.id, version);
    return {
      id: def.id,
      label: def.label,
      kind: def.kind,
      hand: def.hand,
      attached: attached.has(def.id),
      isOverride: hasPropAttachOverride(def.id, version),
      position: transform.position,
      rotation: transform.rotation,
    };
  });
}
