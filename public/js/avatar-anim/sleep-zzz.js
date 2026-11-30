const GLYPHS = Object.freeze(["Z", "z", "z"]);
const GLYPH_SCALES = Object.freeze([1, 0.76, 0.56]);

export const SLEEP_ZZZ_SPAWN_MS = Object.freeze([720, 1080]);
export const SLEEP_ZZZ_LIFE_MS = Object.freeze([1700, 2400]);
export const SLEEP_ZZZ_MAX_PER_AVATAR = 5;

export function randomRange([min, max], random = Math.random) {
  return min + (max - min) * random();
}

export function sleepZzzProgress(elapsedMs, lifeMs) {
  const life = Math.max(1, Number(lifeMs) || 1);
  return Math.max(0, Math.min(1, Number(elapsedMs) / life));
}

/** Fade in, hold, then dissolve for the last half of the float. */
export function sleepZzzOpacity(t) {
  const p = Math.max(0, Math.min(1, Number(t) || 0));
  if (p < 0.14) return p / 0.14;
  if (p > 0.52) return Math.max(0, 1 - (p - 0.52) / 0.48);
  return 1;
}

export function sleepZzzOffset(t, risePx, driftPx, wobblePx) {
  const p = Math.max(0, Math.min(1, Number(t) || 0));
  const ease = p * p * (3 - 2 * p);
  const wobble = Math.sin(p * Math.PI * 2.15) * (Number(wobblePx) || 0) * (1 - p);
  return {
    x: (Number(driftPx) || 0) * ease + wobble,
    y: -(Number(risePx) || 0) * ease,
  };
}

export function sampleSleepZzzGlyph(index, random = Math.random) {
  const slot = Math.abs(Math.floor(Number(index) || 0)) % GLYPHS.length;
  return {
    text: GLYPHS[slot],
    scale: GLYPH_SCALES[slot],
    lifeMs: randomRange(SLEEP_ZZZ_LIFE_MS, random),
    risePx: 40 + random() * 26,
    driftPx: -16 + random() * 34,
    wobblePx: 5 + random() * 8,
    spawnOffsetX: 10 + random() * 14,
    spawnOffsetY: -18 - random() * 10,
  };
}

export function ensureSleepZzzLayer(parent) {
  if (!parent) return null;
  let layer = parent.querySelector(":scope > .sleep-zzz-layer");
  if (layer) return layer;
  layer = document.createElement("div");
  layer.className = "sleep-zzz-layer";
  layer.setAttribute("aria-hidden", "true");
  parent.appendChild(layer);
  return layer;
}

function applyGlyphTransform(el, x, y, scale, rotateDeg, opacity) {
  el.style.opacity = String(opacity);
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rotateDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
}

export function createSleepZzzController() {
  /** @type {Map<string, { nextIndex: number, nextSpawnAt: number, glyphs: object[] }>} */
  const byAvatar = new Map();

  function runtimeFor(avatarId) {
    const id = String(avatarId || "");
    let runtime = byAvatar.get(id);
    if (!runtime) {
      runtime = { nextIndex: 0, nextSpawnAt: 0, glyphs: [] };
      byAvatar.set(id, runtime);
    }
    return runtime;
  }

  function spawnGlyph(layer, runtime, headX, headY, nowMs, random) {
    if (!layer || runtime.glyphs.length >= SLEEP_ZZZ_MAX_PER_AVATAR) return;
    const sample = sampleSleepZzzGlyph(runtime.nextIndex, random);
    runtime.nextIndex += 1;
    const el = document.createElement("span");
    el.className = "sleep-zzz";
    el.textContent = sample.text;
    el.style.fontSize = `${Math.round(22 * sample.scale)}px`;
    const x0 = headX + sample.spawnOffsetX;
    const y0 = headY + sample.spawnOffsetY;
    applyGlyphTransform(el, x0, y0, sample.scale, -8 + sample.scale * 10, 0);
    layer.appendChild(el);
    runtime.glyphs.push({
      el,
      bornAt: nowMs,
      lifeMs: sample.lifeMs,
      risePx: sample.risePx,
      driftPx: sample.driftPx,
      wobblePx: sample.wobblePx,
      scale: sample.scale,
      rotateDeg: -12 + sample.scale * 16,
      x0,
      y0,
    });
  }

  function tickGlyphs(runtime, nowMs) {
    runtime.glyphs = runtime.glyphs.filter((glyph) => {
      const t = sleepZzzProgress(nowMs - glyph.bornAt, glyph.lifeMs);
      if (t >= 1) {
        glyph.el.remove();
        return false;
      }
      const offset = sleepZzzOffset(t, glyph.risePx, glyph.driftPx, glyph.wobblePx);
      applyGlyphTransform(
        glyph.el,
        glyph.x0 + offset.x,
        glyph.y0 + offset.y,
        glyph.scale * (1 + t * 0.18),
        glyph.rotateDeg + t * 12,
        sleepZzzOpacity(t),
      );
      return true;
    });
  }

  function tick({
    parent,
    nowMs = performance.now(),
    sleepers = [],
    random = Math.random,
  } = {}) {
    const layer = ensureSleepZzzLayer(parent);
    if (!layer) return;
    const liveIds = new Set();

    for (const sleeper of sleepers) {
      const id = String(sleeper?.id || "");
      if (!id) continue;
      liveIds.add(id);
      const runtime = runtimeFor(id);
      tickGlyphs(runtime, nowMs);
      if (!sleeper.visible) continue;
      if (nowMs < runtime.nextSpawnAt) continue;
      spawnGlyph(layer, runtime, Number(sleeper.x) || 0, Number(sleeper.y) || 0, nowMs, random);
      runtime.nextSpawnAt = nowMs + randomRange(SLEEP_ZZZ_SPAWN_MS, random);
    }

    for (const [id, runtime] of byAvatar) {
      if (liveIds.has(id)) continue;
      tickGlyphs(runtime, nowMs);
      if (!runtime.glyphs.length) byAvatar.delete(id);
    }
  }

  function clear() {
    for (const runtime of byAvatar.values()) {
      for (const glyph of runtime.glyphs) glyph.el.remove();
    }
    byAvatar.clear();
  }

  return { tick, clear };
}
