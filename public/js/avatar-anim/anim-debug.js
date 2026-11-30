/**
 * Animation ownership debug logging.
 *
 * Toggle at runtime:
 *   window.__animDebug = true | false
 *   window.__animDebugVerbose = true   // log every claim/release
 *   window.__dumpAnimLayers()          // one-shot snapshot
 */

const SHORT = (id) => String(id || "").slice(0, 8);

/** @type {boolean} */
let enabled = true;
/** @type {boolean} */
let verbose = false;

/** @type {Map<string, string>} */
const lastDominantKey = new Map();
/** @type {Map<string, { layer: string, reason: string, since: number }>} */
const stickySince = new Map();
/** @type {Map<string, number>} */
const lastStickyWarnAt = new Map();

let lastHeartbeatAt = 0;
const HEARTBEAT_MS = 4000;
const STICKY_WARN_MS = 6000;

export function isAnimDebugEnabled() {
  try {
    if (typeof window !== "undefined" && window.__animDebug === false) return false;
    if (typeof window !== "undefined" && window.__animDebug === true) return true;
  } catch {
    /* ignored */
  }
  return enabled;
}

export function isAnimDebugVerbose() {
  try {
    if (typeof window !== "undefined" && window.__animDebugVerbose === true) return true;
  } catch {
    /* ignored */
  }
  return verbose;
}

export function setAnimDebugEnabled(on) {
  enabled = Boolean(on);
  try {
    if (typeof window !== "undefined") window.__animDebug = enabled;
  } catch {
    /* ignored */
  }
}

/**
 * @param {string} avatarId
 * @param {"claim"|"release"|"clear"} op
 * @param {string} layer
 * @param {string|null} reason
 * @param {{ dominant?: { layer: string, reason: string } }} [extra]
 */
export function logAnimLayerChange(avatarId, op, layer, reason = null, extra = {}) {
  if (!isAnimDebugEnabled()) return;
  if (!isAnimDebugVerbose() && layer === "locomotion" && op !== "clear") return;

  const dom = extra.dominant;
  const domStr = dom ? `${dom.layer}:${dom.reason || "-"}` : "";
  console.log(
    `[anim] ${SHORT(avatarId)} ${op} ${layer}${reason ? `:${reason}` : ""}${domStr ? ` → dom=${domStr}` : ""}`,
  );
}

/**
 * Log when an avatar's dominant layer changes (always on when debug enabled).
 * @param {string} avatarId
 * @param {{ layer: string, reason: string }} dominant
 * @param {object} [runtime]
 */
export function noteAnimDominant(avatarId, dominant, runtime = null) {
  if (!isAnimDebugEnabled() || !dominant) return;
  const key = `${dominant.layer}:${dominant.reason || ""}`;
  const prev = lastDominantKey.get(avatarId);
  if (prev === key) {
    maybeWarnSticky(avatarId, dominant, runtime);
    return;
  }
  lastDominantKey.set(avatarId, key);
  stickySince.set(avatarId, { layer: dominant.layer, reason: dominant.reason || "", since: performance.now() });
  const emo = runtime?.currentEmotion != null ? ` emo=${runtime.currentEmotion}` : "";
  const locked = runtime?.animationLocked ? " locked" : "";
  const drag = runtime?.dragging ? " drag" : "";
  console.log(`[anim] ${SHORT(avatarId)} dominant=${key}${emo}${locked}${drag}`);
}

function maybeWarnSticky(avatarId, dominant, runtime) {
  if (!dominant || dominant.layer === "idle") return;
  // Intentional holds — mic hearing / drag are expected to last.
  if (dominant.reason === "drag") return;
  if (runtime?.currentEmotion === "hearing") return;
  if (runtime?.currentEmotion === "consuming" || runtime?.currentEmotion === "extendingArms") return;

  const entry = stickySince.get(avatarId);
  if (!entry || entry.layer !== dominant.layer) {
    stickySince.set(avatarId, { layer: dominant.layer, reason: dominant.reason || "", since: performance.now() });
    return;
  }
  const now = performance.now();
  const heldMs = now - entry.since;
  if (heldMs < STICKY_WARN_MS) return;
  const lastWarn = lastStickyWarnAt.get(avatarId) || 0;
  if (now - lastWarn < STICKY_WARN_MS) return;
  lastStickyWarnAt.set(avatarId, now);
  const emo = runtime?.currentEmotion != null ? ` emo=${runtime.currentEmotion}` : "";
  console.warn(
    `[anim] ${SHORT(avatarId)} STICKY ${dominant.layer}:${dominant.reason || "-"} for ${(heldMs / 1000).toFixed(1)}s${emo}`,
  );
}

/**
 * @param {string} label
 * @param {Array<object>} rows
 */
export function logAnimSnapshot(label, rows) {
  if (!isAnimDebugEnabled()) return;
  console.log(`[anim] snapshot (${label})`, rows);
}

/**
 * Periodic multi-avatar heartbeat (call from the viewer frame loop).
 * @param {() => Array<object>} collectRows
 */
export function maybeAnimHeartbeat(collectRows) {
  if (!isAnimDebugEnabled()) return;
  const now = performance.now();
  if (now - lastHeartbeatAt < HEARTBEAT_MS) return;
  lastHeartbeatAt = now;
  try {
    const rows = typeof collectRows === "function" ? collectRows() : [];
    if (!rows?.length) return;
    const compact = rows.map((r) => {
      const id = SHORT(r.avatarId || r.id);
      const dom = r.dominant ? `${r.dominant.layer}:${r.dominant.reason || "-"}` : "?";
      return `${id}[${dom}|${r.emotion || "neutral"}${r.speaking ? "|spk" : ""}${r.dragging ? "|drag" : ""}${r.locked ? "|lock" : ""}]`;
    });
    console.log(`[anim] hb ${compact.join(" ")}`);
  } catch (err) {
    console.warn("[anim] heartbeat failed:", err);
  }
}

export function formatErrorForLog(err) {
  if (err == null) return "unknown";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message || String(err);
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}
