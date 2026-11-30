const freezeEntries = (entries) => Object.freeze(entries.map((entry) => Object.freeze({ ...entry })));

export const TALKING_ANIMATIONS = Object.freeze([
  "talkative_001.vrma",
  "talkative_002.vrma",
  "talkative_003.vrma",
  "talkative_004.vrma",
  "talkative_005.vrma",
]);

/** Expected music-dance clip names. Files are user-provided; missing ones are skipped at runtime. */
export const MUSIC_DANCE_ANIMATION_PREFIX = "dancing_animation";
export const MUSIC_DANCE_ANIMATION_COUNT = 9;

export const IDLE_ANIMATIONS = freezeEntries([
  { file: "001_posing.vrma", weight: 3, mode: "once" },
  { file: "VRMA_01.vrma", weight: 3, mode: "once" },
  { file: "VRMA_03.vrma", weight: 3, mode: "once" },
  { file: "blow_hair.vrma", weight: 3, mode: "once" },
  { file: "streching.vrma", weight: 3, mode: "once" },
  { file: "sleepy.vrma", weight: 3, mode: "once", tiredBias: true },
  { file: "idle_001.vrma", weight: 3, mode: "once" },
  { file: "idle_002.vrma", weight: 3, mode: "once" },
  { file: "idle_003.vrma", weight: 3, mode: "once" },
  { file: "idle_004.vrma", weight: 3, mode: "once" },
  { file: "idle_plushie.vrma", weight: 3, mode: "once", standingOnly: true },
  { file: "scrolling", weight: 3, mode: "once" },
  { file: "going_read_book.vrma", weight: 3, mode: "sequence" },
  { file: "dancing_animation", weight: 2, mode: "once", energetic: true, face: "system" },
  { file: "posing", weight: 3, mode: "procedural" },
]);

export const READING_ANIMATIONS = Object.freeze({
  going: "going_read_book.vrma",
  reading: "read_book.vrma",
  sequence: Object.freeze(["going_read_book.vrma", "read_book.vrma"]),
  readLoopMs: Object.freeze([10_000, 16_000]),
});

export const READING_BOOK_FILES = Object.freeze([
  "manga-our-shared-kitchen.glb",
  "manga-star-mage-and-spellbook.glb",
  "manga-night-sky-observation.glb",
  "manga-after-the-last-train.glb",
  "manga-melody-of-spring.glb",
  "manga-crimson-oath.glb",
  "manga-found-you-beyond-the-gate.glb",
  "open-romance-manga.glb",
]);

const LOWER_BODY_TRACK_RE = /hips|upperleg|lowerleg|foot|toes|root/i;
const ROOT_MOTION_TRACK_RE = /\.position$/i;

export function isReadingIdleName(name) {
  const file = String(name || "");
  return file === READING_ANIMATIONS.going || file === READING_ANIMATIONS.reading;
}

export function isPlushieIdleName(name) {
  const file = String(name || "").replace(/^.*[/\\]/, "");
  return file === "idle_plushie.vrma";
}

/** Idle clips that must not run while seated (sit path never starts them; skip if queued). */
export function isStandingOnlyIdleName(name) {
  const file = String(name || "").replace(/^.*[/\\]/, "");
  if (!file) return false;
  const entry = IDLE_ANIMATIONS.find((item) => {
    const itemFile = String(item.file || "").replace(/^.*[/\\]/, "");
    return itemFile === file || itemFile === file.replace(/\.vrma$/i, "");
  });
  return Boolean(entry?.standingOnly);
}

export function trackBelongsToLowerBody(trackName) {
  const name = String(trackName || "");
  if (trackIsRootMotion(name)) return true;
  return LOWER_BODY_TRACK_RE.test(name);
}

/** Hips/root translation — never part of an upper-body overlay. */
export function trackIsRootMotion(trackName) {
  const name = String(trackName || "");
  if (!ROOT_MOTION_TRACK_RE.test(name)) return false;
  return /hips|root/i.test(name);
}

export function filterClipTracksByBodyMask(tracks, mask) {
  if (!mask || !Array.isArray(tracks)) return tracks;
  if (mask === "upper") {
    return tracks.filter((track) => {
      const name = track?.name;
      return !trackBelongsToLowerBody(name) && !trackIsRootMotion(name);
    });
  }
  if (mask === "lower") return tracks.filter((track) => trackBelongsToLowerBody(track?.name));
  return tracks;
}

export const LOCOMOTION_ANIMATIONS = Object.freeze({
  forward: Object.freeze({ file: "walking.vrma", mode: "loop", rootMotion: "suppress" }),
  backward: Object.freeze({ file: "walking_backwards.vrma", mode: "loop", rootMotion: "suppress" }),
  left: Object.freeze({ file: "walk_left.vrma", mode: "loop", rootMotion: "suppress" }),
  right: Object.freeze({ file: "walk_right.vrma", mode: "loop", rootMotion: "suppress" }),
});

/** Mid-air drop onto a taskbar or window/tab top. */
export const FALL_ANIMATIONS = Object.freeze({
  falling: Object.freeze({ file: "falling.vrma", mode: "loop", rootMotion: "suppress" }),
  landing: Object.freeze({ file: "landing.vrma", mode: "once", rootMotion: "suppress" }),
});

const reaction = (file, aliases, followUp = null) => Object.freeze({
  file,
  aliases: Object.freeze(aliases),
  mode: "once",
  followUp,
});

export const REACTION_ANIMATIONS = freezeEntries([
  reaction("amused.vrma", ["amused", "smug"]),
  reaction("angry.vrma", ["angry", "furious", "unhappy"]),
  reaction("clueless.vrma", ["clueless", "confused"]),
  reaction("curious.vrma", ["curious"]),
  reaction("embarrassed.vrma", ["embarrassed", "shy", "teasing", "jealous"]),
  reaction("excited.vrma", ["excited"]),
  reaction("flirty.vrma", ["flirty", "flirtatious"], "talkative_flirt.vrma"),
  reaction("happy.vrma", ["happy", "positive", "proud"]),
  reaction("laughing.vrma", ["laugh", "laughing"]),
  reaction("negative.vrma", ["negative", "sad", "disappointed", "disapproving"]),
  reaction("stunned.vrma", ["stunned", "surprised", "shocked"]),
  reaction("celebrate.vrma", ["celebrate", "celebrating"]),
  reaction("blowingkissing.vrma", ["kiss", "blowing kiss"]),
  reaction("waving.vrma", ["wave", "waving", "greeting"]),
  reaction("sleepy.vrma", ["sleepy", "tired"]),
  Object.freeze({
    file: "going_hug.vrma",
    aliases: Object.freeze(["hug", "hugging"]),
    mode: "sequence",
    sequence: Object.freeze(["going_hug.vrma", "hug.vrma"]),
    followUp: null,
  }),
]);

export const AUTONOMOUS_REST = Object.freeze({
  transition: "get_down.vrma",
  corner: Object.freeze({
    transition: "going_sit_corner.vrma",
    file: "sit_corner.vrma",
    chance: 0.3,
  }),
  sit: Object.freeze({
    file: "sitting.vrma",
    eligibleAfterMs: Object.freeze([45_000, 120_000]),
    durationMs: Object.freeze([20_000, 60_000]),
  }),
  // Base windows are short enough to compete with sit; runtime scales them by
  // avatar energy (lower energy → sooner naps) and preserves the sleep clock
  // across sit cycles so sleep is not permanently starved.
  sleep: Object.freeze({
    file: "sleeping.vrma",
    fromSit: "sitting.vrma",
    face: "clip",
    eligibleAfterMs: Object.freeze([50_000, 160_000]),
    durationMs: Object.freeze([8 * 60_000, 14 * 60_000]),
  }),
});

/**
 * How VRMA clips share the face with our expression / blink systems.
 * clip   — VRMA owns the face (no blink, no defineExpression).
 * blink  — VRMA face + our blink (default when unset).
 * system — our defineExpression + blink (clip face is overwritten).
 */
export const VRMA_FACE_MODE = Object.freeze({
  CLIP: "clip",
  BLINK: "blink",
  SYSTEM: "system",
});

/** At or below this energy, naps preempt music/dance and sit always loses. */
export const ENERGY_SLEEP_FORCE_MAX = 12;
/** Idle dance clips drop out below this energy. */
export const ENERGY_DANCE_MIN = 22;
/** Wake once a nap has restored this much energy (after a minimum lie-down). */
export const SLEEP_WAKE_ENERGY = 80;
/** If the planned nap ends below this, keep sleeping until recovered or the cap. */
export const SLEEP_STILL_TIRED_ENERGY = 48;
/** Hard cap so a nap cannot run forever if recovery stalls. */
export const SLEEP_HARD_CAP_MS = 26 * 60_000;

/** Clamp need stats to the 0–100 range used by avatar energy. */
export function clampAvatarNeedStat(value, fallback = 80) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, n));
}

/**
 * Delay multiplier for autonomous rest.
 * Sleep: energy 0 → 0.08× (naps in seconds, not minutes); energy 100 → 1×.
 * Sit: exhausted avatars delay sitting so sleep wins the race.
 */
export function restFrequencyScaleFromEnergy(energy, kind = "sit") {
  const e = clampAvatarNeedStat(energy) / 100;
  if (kind === "sleep") return 0.08 + 0.92 * e;
  if (e <= ENERGY_SLEEP_FORCE_MAX / 100) return 1.7;
  return 0.4 + 0.6 * e;
}

/** Sample the next sit/sleep eligibility delay, scaled by avatar energy. */
export function autonomousRestEligibleDelayMs(kind, energy = 80, random = Math.random) {
  const range = AUTONOMOUS_REST[kind]?.eligibleAfterMs;
  if (!range) return 60_000;
  return randomRange(range, random) * restFrequencyScaleFromEnergy(energy, kind);
}

/**
 * If energy dropped since the deadline was sampled, pull the remaining wait
 * down so a leftover high-energy timer cannot starve an exhausted nap.
 */
export function capAutonomousRestDelayRemaining(kind, remainingMs, energy) {
  const range = AUTONOMOUS_REST[kind]?.eligibleAfterMs;
  const remaining = Number(remainingMs);
  if (!range || !Number.isFinite(remaining)) return 0;
  if (remaining <= 0) return 0;
  const maxRemaining = range[1] * restFrequencyScaleFromEnergy(energy, kind);
  return Math.min(remaining, maxRemaining);
}

/** Sample rest duration; low-energy sleeps linger a bit longer. */
export function autonomousRestDurationMs(kind, energy = 80, random = Math.random) {
  const range = AUTONOMOUS_REST[kind]?.durationMs;
  if (!range) return 30_000;
  const base = randomRange(range, random);
  if (kind !== "sleep") return base;
  const e = clampAvatarNeedStat(energy) / 100;
  return base * (1.8 - 0.8 * e);
}

/** Keep a sleeper down until restored, the planned nap ends, or the hard cap. */
export function shouldStayAsleep({
  energy,
  now,
  restUntil,
  restStartedAt,
  restLimitAt,
} = {}) {
  const t = Number(now);
  const started = Number(restStartedAt);
  const until = Number(restUntil);
  const capAt = Number.isFinite(Number(restLimitAt))
    ? Number(restLimitAt)
    : (Number.isFinite(started) ? started + SLEEP_HARD_CAP_MS : until);
  if (!Number.isFinite(t)) return false;
  if (Number.isFinite(capAt) && t >= capAt) return false;

  const e = clampAvatarNeedStat(energy);
  const minLieDownMs = AUTONOMOUS_REST.sleep.durationMs[0] * 0.45;
  if (
    e >= SLEEP_WAKE_ENERGY
    && Number.isFinite(started)
    && t - started >= minLieDownMs
  ) {
    return false;
  }
  if (Number.isFinite(until) && t < until) return true;
  return e < SLEEP_STILL_TIRED_ENERGY;
}

/** True when energy is low enough that sleep should beat dance, music, and sit. */
export function shouldForceSleepFromEnergy(energy) {
  return clampAvatarNeedStat(energy) <= ENERGY_SLEEP_FORCE_MAX;
}

/**
 * When sit is due but sleep is not yet, chance to nap early.
 * Energy 0–12 → always; energy 100 → 0%.
 */
export function shouldPreferSleepOverSit(energy, random = Math.random) {
  if (shouldForceSleepFromEnergy(energy)) return true;
  const e = clampAvatarNeedStat(energy) / 100;
  return random() < (1 - e) * 0.9;
}

/**
 * Clips authored for one side that should be laterally retargeted when played
 * on the opposite side (currently: right corner). Add new basenames here to
 * reuse the same L↔R bone remapping path.
 */
export const LATERAL_MIRROR_CLIP_FILES = Object.freeze([
  AUTONOMOUS_REST.corner.transition,
  AUTONOMOUS_REST.corner.file,
]);

const LATERAL_MIRROR_CLIP_SET = new Set(LATERAL_MIRROR_CLIP_FILES);

export function animationFileBasename(name) {
  return String(name || "").replace(/^.*[/\\]/, "");
}

export function normalizeVrmaFaceMode(value) {
  const raw = String(value || "").trim().toLowerCase().replace(/[\s_]+/g, "");
  if (raw === "clip" || raw === "vrma" || raw === "full") return VRMA_FACE_MODE.CLIP;
  if (raw === "system" || raw === "ours" || raw === "expression") return VRMA_FACE_MODE.SYSTEM;
  if (raw === "blink" || raw === "blinkhelp" || raw === "help") return VRMA_FACE_MODE.BLINK;
  return null;
}

/** Unset catalog face → blink help. Sleep is clip; idle dance uses our expression system. */
export function resolveVrmaFaceMode(name, explicit = null) {
  const fromExplicit = normalizeVrmaFaceMode(explicit);
  if (fromExplicit) return fromExplicit;
  const file = animationFileBasename(name);
  if (!file) return VRMA_FACE_MODE.BLINK;
  if (file === AUTONOMOUS_REST.sleep.file) {
    return normalizeVrmaFaceMode(AUTONOMOUS_REST.sleep.face) || VRMA_FACE_MODE.CLIP;
  }
  const idle = IDLE_ANIMATIONS.find((entry) => {
    const item = animationFileBasename(entry.file);
    if (item === file) return true;
    return item === "dancing_animation" && isMusicDanceAnimationName(file);
  });
  const fromIdle = normalizeVrmaFaceMode(idle?.face);
  if (fromIdle) return fromIdle;
  return VRMA_FACE_MODE.BLINK;
}

/** True when this clip should be mirrored for the given seat/side. */
export function shouldLateralMirrorClip(file, side = "right") {
  if (String(side || "").toLowerCase() !== "right") return false;
  return LATERAL_MIRROR_CLIP_SET.has(animationFileBasename(file));
}

export const PET_REACTION_ANIMATIONS = Object.freeze([
  "amused.vrma",
]);

export function chooseAutonomousSitVariant(random = Math.random) {
  return random() < AUTONOMOUS_REST.corner.chance ? "corner" : "floor";
}

/**
 * Sleep enter: already seated → go straight to sleeping; otherwise get_down
 * first (including when standing on a taskbar/tab so hips can settle onto it).
 * `onSurface` is reserved for callers / exit paths; enter always lowers via
 * get_down when not already seated.
 */
export function autonomousSleepEnterFiles({ alreadySeated = false, onSurface: _onSurface = false } = {}) {
  if (alreadySeated) return Object.freeze([]);
  return Object.freeze([AUTONOMOUS_REST.transition]);
}

/** Wake from sleep/sit to stand: always reverse get_down. */
export function autonomousSleepExitFiles({ onSurface: _onSurface = false } = {}) {
  return Object.freeze([AUTONOMOUS_REST.transition]);
}

export function isAutonomousSleepExitReverse(files) {
  return Array.isArray(files)
    && files.length === 1
    && files[0] === AUTONOMOUS_REST.transition;
}

/** get_down / corner sit-down — keep hips.position so the clip lowers the body. */
export function isAutonomousRestTransitionFile(file) {
  const name = animationFileBasename(file);
  return name === AUTONOMOUS_REST.transition
    || name === AUTONOMOUS_REST.corner.transition;
}

export function chooseAvailableCornerSide(occupiedSides = [], random = Math.random) {
  const occupied = new Set(occupiedSides);
  const available = ["left", "right"].filter((side) => !occupied.has(side));
  if (!available.length) return null;
  return available[Math.min(available.length - 1, Math.floor(random() * available.length))];
}

export const POST_MEAL_REACTIONS = Object.freeze({
  eater: Object.freeze(["blowingkissing.vrma", "celebrate.vrma"]),
  observer: Object.freeze(["angry.vrma", "clueless.vrma"]),
  timeoutMs: 12_000,
});

export const EXCLUDED_SOURCE_ANIMATIONS = Object.freeze([
  "amused_incomplete.vrma",
  "crunch.vrma",
  "crunch_drawer.vrma",
  "cutting_board.vrma",
  "fridge.vrma",
  "frying_pan.vrma",
  "going_sit.vrma",
  "going_sit_chair.vrma",
  "going_sleep.vrma",
  "holding.vrma",
  "placing_item_high.vrma",
  "placing_item_mid.vrma",
]);

const TAG_LOOKUP = new Map();
for (const entry of REACTION_ANIMATIONS) {
  for (const alias of entry.aliases) TAG_LOOKUP.set(alias, entry);
}

export function normalizeAnimationTag(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

export function resolveReactionAnimation(tag) {
  return TAG_LOOKUP.get(normalizeAnimationTag(tag)) || null;
}

export function chooseWithoutImmediateRepeat(items, previous, random = Math.random) {
  const choices = items.filter((item) => item !== previous);
  const pool = choices.length ? choices : items;
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

export function listMusicDanceAnimationFiles(count = MUSIC_DANCE_ANIMATION_COUNT) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return Object.freeze(
    Array.from({ length: n }, (_, i) => `${MUSIC_DANCE_ANIMATION_PREFIX}${i + 1}.vrma`),
  );
}

export function isMusicDanceAnimationName(name) {
  const file = String(name || "").replace(/^.*[/\\]/, "");
  return new RegExp(`^${MUSIC_DANCE_ANIMATION_PREFIX}\\d+\\.vrma$`, "i").test(file);
}

export function chooseMusicDanceAnimation(availableFiles, previousFile = null, random = Math.random) {
  const files = Array.isArray(availableFiles) ? availableFiles.filter(Boolean) : [];
  if (!files.length) return null;
  return chooseWithoutImmediateRepeat(files, previousFile, random);
}

export function chooseWeightedAnimation(entries, previousFile = null, random = Math.random) {
  let pool = entries.filter((entry) => entry.file !== previousFile);
  if (!pool.length) pool = [...entries];
  const total = pool.reduce((sum, entry) => sum + Math.max(0, Number(entry.weight) || 0), 0);
  if (!(total > 0)) return pool[0] || null;
  let cursor = random() * total;
  for (const entry of pool) {
    cursor -= Math.max(0, Number(entry.weight) || 0);
    if (cursor <= 0) return entry;
  }
  return pool[pool.length - 1] || null;
}

export function isEnergeticIdleName(name) {
  const file = String(name || "").replace(/^.*[/\\]/, "");
  return file === "dancing_animation" || isMusicDanceAnimationName(file);
}

/** Scale idle catalog weights so exhausted avatars stop dancing and yawn more. */
export function idleWeightForEnergy(entry, energy) {
  const e = clampAvatarNeedStat(energy);
  const base = Math.max(0, Number(entry?.weight) || 0);
  const file = String(entry?.file || "");
  if (entry?.energetic || isEnergeticIdleName(file)) {
    if (e < ENERGY_DANCE_MIN) return 0;
    return base * Math.min(1, (e - ENERGY_DANCE_MIN) / (80 - ENERGY_DANCE_MIN));
  }
  if (entry?.tiredBias || file === "sleepy.vrma") {
    const tired = Math.max(0, 1 - e / 80);
    return base * (1 + 3 * tired);
  }
  return base;
}

export function chooseWeightedIdleAnimation(entries, previousFile = null, energy = 80, random = Math.random) {
  const list = Array.isArray(entries) ? entries : [];
  const scaled = list
    .map((entry) => ({ ...entry, weight: idleWeightForEnergy(entry, energy) }))
    .filter((entry) => entry.weight > 0);
  return chooseWeightedAnimation(scaled.length ? scaled : list, previousFile, random);
}

export function randomRange([min, max], random = Math.random) {
  return min + (max - min) * random();
}

export function shouldStopCompetingVrma({ hasCurrentAction, hasActiveIdle, locomotionFile }) {
  return Boolean(hasActiveIdle || (hasCurrentAction && !locomotionFile));
}
