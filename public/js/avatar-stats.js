import { getConsumableStatBoost } from "./consumable-config.js";

/** Points lost per real hour while app is closed or running. */
export const DECAY_PER_HOUR = {
  hunger: 11.2,
  thirst: 14,
  energy: 8.4,
};

/** Energy restored per real hour while the avatar is sleeping. ~3.3 points/min. */
export const ENERGY_RECOVERY_PER_HOUR_SLEEP = 200;

export const DEFAULT_AVATAR_STATS = {
  hunger: 80,
  thirst: 80,
  energy: 80,
};

const PERSIST_INTERVAL_MS = 30_000;
/** Forced persists (consumable boosts) wait this long so eat/drink anim isn't hitching on IPC+disk. */
const FORCE_PERSIST_DEBOUNCE_MS = 1200;
const NEED_KEYS = ["hunger", "thirst", "energy"];

const state = {
  hunger: DEFAULT_AVATAR_STATS.hunger,
  thirst: DEFAULT_AVATAR_STATS.thirst,
  energy: DEFAULT_AVATAR_STATS.energy,
  lastUpdatedAt: null,
};

/** Avatar whose need stats are currently loaded into `state` (hub / focus subject). */
let activeAvatarId = null;
let loveProvider = () => 0;
let lastPersistAt = 0;
let dirty = false;
let forcePersistTimer = null;
/** @type {{ avatarId: string|null, hunger: number, thirst: number, energy: number } | null} */
let pendingForceSnapshot = null;
const listeners = new Set();

function clampStat(value) {
  return Math.max(0, Math.min(100, value));
}

function notifyChange() {
  for (const listener of listeners) {
    listener(getAvatarStatValues());
  }
}

function markDirty() {
  dirty = true;
  notifyChange();
}

function writeStatsSnapshot(snapshot) {
  const now = Date.now();
  const lastUpdatedAt = new Date(now).toISOString();
  lastPersistAt = now;
  dirty = false;

  const patch = {
    avatarStats: {
      hunger: snapshot.hunger,
      thirst: snapshot.thirst,
      energy: snapshot.energy,
      lastUpdatedAt,
    },
  };
  if (snapshot.avatarId) {
    patch.avatarStatsAvatarId = snapshot.avatarId;
  }
  window.electronAPI?.updateGeneralConfig?.(patch);
}

function captureStatsSnapshot() {
  return {
    avatarId: activeAvatarId,
    hunger: state.hunger,
    thirst: state.thirst,
    energy: state.energy,
  };
}

function persistStatsNow() {
  if (forcePersistTimer) {
    clearTimeout(forcePersistTimer);
    forcePersistTimer = null;
  }
  pendingForceSnapshot = null;
  writeStatsSnapshot(captureStatsSnapshot());
  state.lastUpdatedAt = new Date(lastPersistAt).toISOString();
}

function persistStats(force = false) {
  const now = Date.now();
  if (!force && !dirty) return;
  if (!force && now - lastPersistAt < PERSIST_INTERVAL_MS) return;

  if (force) {
    // Capture id+values now — activeAvatarId may change before the timer fires
    // (cross-avatar consumable boost briefly swaps context).
    pendingForceSnapshot = captureStatsSnapshot();
    dirty = false;
    notifyChange();
    if (forcePersistTimer) clearTimeout(forcePersistTimer);
    forcePersistTimer = setTimeout(() => {
      forcePersistTimer = null;
      const snap = pendingForceSnapshot;
      pendingForceSnapshot = null;
      if (snap) {
        writeStatsSnapshot(snap);
        if (snap.avatarId === activeAvatarId) {
          state.lastUpdatedAt = new Date(lastPersistAt).toISOString();
        }
      }
    }, FORCE_PERSIST_DEBOUNCE_MS);
    return;
  }

  persistStatsNow();
}

function applyHoursOfDecay(hours, { skipEnergy = false } = {}) {
  if (!Number.isFinite(hours) || hours <= 0) return false;

  let changed = false;
  for (const key of NEED_KEYS) {
    if (key === "energy" && skipEnergy) continue;
    const next = clampStat(state[key] - DECAY_PER_HOUR[key] * hours);
    if (next !== state[key]) {
      state[key] = next;
      changed = true;
    }
  }
  return changed;
}

function loadStatsRecord(saved = {}) {
  state.hunger = clampStat(saved.hunger ?? DEFAULT_AVATAR_STATS.hunger);
  state.thirst = clampStat(saved.thirst ?? DEFAULT_AVATAR_STATS.thirst);
  state.energy = clampStat(saved.energy ?? DEFAULT_AVATAR_STATS.energy);

  const now = Date.now();
  if (saved.lastUpdatedAt) {
    const elapsedMs = now - new Date(saved.lastUpdatedAt).getTime();
    if (Number.isFinite(elapsedMs) && elapsedMs > 0) {
      applyHoursOfDecay(elapsedMs / 3_600_000);
    }
  }
  state.lastUpdatedAt = new Date(now).toISOString();
}

export function setLoveProvider(fn) {
  loveProvider = typeof fn === "function" ? fn : () => 0;
  notifyChange();
}

export function onAvatarStatsChange(callback) {
  if (typeof callback !== "function") return () => {};
  listeners.add(callback);
  callback(getAvatarStatValues());
  return () => listeners.delete(callback);
}

export function getLovePercent(intimacyLevel, petProgress = 0, petsRequiredFn) {
  const level = Math.max(1, Number(intimacyLevel) || 1);
  const progress = Math.max(0, Number(petProgress) || 0);
  const required = Math.max(1, petsRequiredFn?.(level) ?? 1);
  const levelBase = (level - 1) * 12;
  const levelFill = (progress / required) * 12;
  return clampStat(levelBase + levelFill);
}

export function getAvatarStatValues() {
  return {
    love: clampStat(loveProvider()),
    hunger: state.hunger,
    thirst: state.thirst,
    energy: state.energy,
  };
}

/** Read a roster entry's need stats at their current decayed values without
 * changing the focused avatar stats context. */
export function getAvatarNeedStatsForEntry(entry = {}) {
  const saved = entry?.stats && typeof entry.stats === "object" ? entry.stats : {};
  const values = {};
  const updatedAtMs = saved.lastUpdatedAt ? new Date(saved.lastUpdatedAt).getTime() : NaN;
  const elapsedHours = Number.isFinite(updatedAtMs)
    ? Math.max(0, (Date.now() - updatedAtMs) / 3_600_000)
    : 0;

  for (const key of NEED_KEYS) {
    const base = clampStat(saved[key] ?? DEFAULT_AVATAR_STATS[key]);
    values[key] = clampStat(base - DECAY_PER_HOUR[key] * elapsedHours);
  }
  return values;
}

export function getAvatarNeedStats() {
  const { hunger, thirst, energy } = getAvatarStatValues();
  return { hunger, thirst, energy };
}

/** Stats attachment for conversation turn payloads (nested to avoid API path conflicts). */
export function getAvatarNeedStatsPayload() {
  return { avatar_stats: getAvatarNeedStats() };
}

export function getActiveAvatarStatsId() {
  return activeAvatarId;
}

/**
 * Switch the active need-stats context to a specific avatar entry.
 * Flushes the previous avatar first when dirty.
 * @param {string|null} avatarId
 * @param {object} [savedStats]
 */
export function setActiveAvatarStats(avatarId, savedStats = null) {
  const nextId = avatarId ? String(avatarId) : null;
  if (nextId && nextId === activeAvatarId && savedStats == null) {
    notifyChange();
    return;
  }
  if (dirty) {
    persistStats(true);
  }
  activeAvatarId = nextId;
  loadStatsRecord(savedStats || {});
  dirty = true;
  persistStats(true);
  notifyChange();
}

export function initAvatarStats(generalConfig = {}) {
  const focusedId = String(generalConfig.focusedAvatarId || "");
  const avatars = Array.isArray(generalConfig.avatars) ? generalConfig.avatars : [];
  const focused = focusedId
    ? avatars.find((a) => a?.id === focusedId)
    : avatars[0];
  const saved = focused?.stats || generalConfig.avatarStats || {};
  activeAvatarId = focused?.id || focusedId || null;
  loadStatsRecord(saved);

  dirty = true;
  persistStats(true);
  notifyChange();
}

export function tickAvatarStats(dtSec, { skipEnergyDecay = false } = {}) {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return;

  const hours = dtSec / 3600;
  if (applyHoursOfDecay(hours, { skipEnergy: skipEnergyDecay })) {
    markDirty();
  }
  persistStats(false);
}

export function sleepEnergyRecoveryAmount(dtSec) {
  const dt = Number(dtSec);
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return ENERGY_RECOVERY_PER_HOUR_SLEEP * (dt / 3600);
}

/** Add energy to the currently loaded stats context (hub / focused avatar). */
export function addActiveEnergy(amount) {
  const delta = Number(amount);
  if (!Number.isFinite(delta) || delta <= 0) return getAvatarStatValues();
  const next = clampStat(state.energy + delta);
  if (next === state.energy) return getAvatarStatValues();
  state.energy = next;
  markDirty();
  persistStats(false);
  return getAvatarStatValues();
}

export function flushAvatarStats() {
  persistStatsNow();
}

export function applyConsumableStatBoost(objectKey, avatarId = null, baseStats = null) {
  const boost = getConsumableStatBoost(objectKey);
  if (!boost) return getAvatarStatValues();

  const targetId = avatarId != null && String(avatarId).trim()
    ? String(avatarId).trim()
    : activeAvatarId;

  const applyBoostToState = () => {
    for (const key of NEED_KEYS) {
      const amount = Number(boost[key]) || 0;
      if (amount <= 0) continue;
      state[key] = clampStat(state[key] + amount);
    }
    markDirty();
    persistStats(true);
  };

  // Hub / focused avatar — apply in place.
  if (!targetId || targetId === activeAvatarId) {
    applyBoostToState();
    return getAvatarStatValues();
  }

  // Boost a different character without permanently stealing the hub stats context.
  // Flush any pending hub stats immediately before swapping activeAvatarId.
  if (dirty || pendingForceSnapshot) persistStatsNow();

  const prevId = activeAvatarId;
  const prev = {
    hunger: state.hunger,
    thirst: state.thirst,
    energy: state.energy,
    lastUpdatedAt: state.lastUpdatedAt,
  };

  activeAvatarId = targetId;
  loadStatsRecord(baseStats || {});
  dirty = false;
  applyBoostToState();
  const boosted = {
    hunger: state.hunger,
    thirst: state.thirst,
    energy: state.energy,
    lastUpdatedAt: state.lastUpdatedAt,
  };

  activeAvatarId = prevId;
  state.hunger = prev.hunger;
  state.thirst = prev.thirst;
  state.energy = prev.energy;
  state.lastUpdatedAt = prev.lastUpdatedAt;
  dirty = false;
  notifyChange();
  return {
    love: clampStat(loveProvider()),
    ...boosted,
  };
}

export const STAT_ACCENT_COLORS = {
  hunger: "rgba(231, 123, 207, 0.94)",
  thirst: "rgba(185, 128, 255, 0.94)",
  energy: "rgba(206, 115, 255, 0.96)",
  love: "rgba(255, 102, 122, 0.94)",
};

export function getStatBoostEntries(statBoost) {
  if (!statBoost) return [];

  const entries = [];
  if (statBoost.hunger > 0) entries.push({ key: "hunger", value: statBoost.hunger });
  if (statBoost.thirst > 0) entries.push({ key: "thirst", value: statBoost.thirst });
  if (statBoost.energy > 0) entries.push({ key: "energy", value: statBoost.energy });
  if (statBoost.love > 0) entries.push({ key: "love", value: statBoost.love });
  return entries;
}

export function buildStatAccentGradient(entries) {
  if (!entries.length) return "transparent";
  if (entries.length === 1) return STAT_ACCENT_COLORS[entries[0].key] ?? "transparent";

  const stops = entries.map((entry, index) => {
    const start = (index / entries.length) * 100;
    const end = ((index + 1) / entries.length) * 100;
    const color = STAT_ACCENT_COLORS[entry.key] ?? "transparent";
    return `${color} ${start}% ${end}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export function formatStatBoostLabel(statBoost) {
  if (!statBoost) return "";
  const parts = [];
  if (statBoost.hunger > 0) parts.push(`Hunger +${statBoost.hunger}`);
  if (statBoost.thirst > 0) parts.push(`Thirst +${statBoost.thirst}`);
  if (statBoost.energy > 0) parts.push(`Energy +${statBoost.energy}`);
  if (statBoost.love > 0) parts.push(`Love +${statBoost.love}`);
  return parts.join(" · ");
}

export function formatStatBoostShort(statBoost) {
  if (!statBoost) return "";
  const parts = [];
  if (statBoost.hunger > 0) parts.push(`+${statBoost.hunger} hunger`);
  if (statBoost.thirst > 0) parts.push(`+${statBoost.thirst} thirst`);
  if (statBoost.energy > 0) parts.push(`+${statBoost.energy} energy`);
  if (statBoost.love > 0) parts.push(`+${statBoost.love} love`);
  return parts.join(", ");
}
