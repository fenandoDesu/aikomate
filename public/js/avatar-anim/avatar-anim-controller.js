import { ANIM_LAYER, compareLayers, layerPriority } from "./anim-layers.js";
import { logAnimLayerChange } from "./anim-debug.js";

/**
 * Per-avatar animation ownership.
 * Systems claim/release layers with a reason; the dominant layer decides who
 * may write body poses this frame (idle → loco → speech → activity → drag).
 */
export class AvatarAnimController {
  /**
   * @param {string} avatarId
   */
  constructor(avatarId) {
    this.avatarId = String(avatarId || "");
    /** @type {Map<string, { reason: string, meta: object, since: number }>} */
    this._layers = new Map();
  }

  /**
   * @param {string} layer
   * @param {string} reason
   * @param {object} [meta]
   */
  claim(layer, reason, meta = {}) {
    if (!layer) return false;
    this._layers.set(layer, {
      reason: String(reason || ""),
      meta: meta && typeof meta === "object" ? { ...meta } : {},
      since: performance.now(),
    });
    logAnimLayerChange(this.avatarId, "claim", layer, reason, {
      dominant: this.getDominant(),
    });
    return true;
  }

  /**
   * Release a layer. If `reason` is provided, only release when it matches.
   * @param {string} layer
   * @param {string|null} [reason]
   */
  release(layer, reason = null) {
    if (!layer) return false;
    const entry = this._layers.get(layer);
    if (!entry) return false;
    if (reason != null && entry.reason !== String(reason)) return false;
    this._layers.delete(layer);
    logAnimLayerChange(this.avatarId, "release", layer, reason ?? entry.reason, {
      dominant: this.getDominant(),
    });
    return true;
  }

  /** Drop every layer (avatar reset / unload). */
  clear() {
    if (this._layers.size) {
      logAnimLayerChange(this.avatarId, "clear", "all", null, {
        dominant: { layer: ANIM_LAYER.IDLE, reason: "" },
      });
    }
    this._layers.clear();
  }

  /**
   * @param {string} layer
   */
  has(layer) {
    return this._layers.has(layer);
  }

  /**
   * @param {string} layer
   * @param {string} reason
   */
  hasReason(layer, reason) {
    const entry = this._layers.get(layer);
    return Boolean(entry && entry.reason === String(reason));
  }

  /**
   * @param {string} layer
   */
  getEntry(layer) {
    return this._layers.get(layer) || null;
  }

  /**
   * Highest-priority active layer, or idle if none claimed.
   * @returns {{ layer: string, reason: string, meta: object, since: number }}
   */
  getDominant() {
    let best = null;
    for (const [layer, entry] of this._layers) {
      if (!best || compareLayers(layer, best.layer) > 0) {
        best = { layer, ...entry };
      }
    }
    if (best) return best;
    return {
      layer: ANIM_LAYER.IDLE,
      reason: "",
      meta: {},
      since: 0,
    };
  }

  /**
   * True when `layer` is active and no higher layer is claimed.
   * @param {string} layer
   */
  isDominant(layer) {
    return this.getDominant().layer === layer;
  }

  /**
   * Body pose writers for this layer may run (layer active and dominant,
   * or equal-or-higher already owned by the same layer).
   * @param {string} layer
   */
  mayWriteBody(layer) {
    if (!this.has(layer)) return false;
    const dom = this.getDominant();
    return layerPriority(dom.layer) <= layerPriority(layer);
  }

  /**
   * Activity owns the body (reach, eat, volley, …) and nothing higher is active.
   */
  isActivityBodyOwned() {
    return this.isDominant(ANIM_LAYER.ACTIVITY);
  }

  /**
   * Debug / logging snapshot.
   */
  snapshot() {
    const layers = {};
    for (const [layer, entry] of this._layers) {
      layers[layer] = { reason: entry.reason, meta: entry.meta, since: entry.since };
    }
    return {
      avatarId: this.avatarId,
      dominant: this.getDominant(),
      layers,
    };
  }
}

/**
 * @param {string} avatarId
 * @returns {AvatarAnimController}
 */
export function createAvatarAnimController(avatarId) {
  return new AvatarAnimController(avatarId);
}
