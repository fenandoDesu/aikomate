const PET_WINDOW_MS = 1400;
const PET_TRIGGER_COOLDOWN_MS = 700;
const MAX_PET_POINTS = 40;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Bounded pointer history. Switching model/owner cannot combine two head rubs. */
export function createPettingGesture() {
  let owner = null;
  let model = null;
  const state = { points: [], lastTriggerAt: 0 };
  function reset() {
    state.points.length = 0;
    owner = model = null;
  }
  function sample(instance, mouse, now) {
    if (!instance?.vrm || !Number.isFinite(now) || !Number.isFinite(mouse?.x) || !Number.isFinite(mouse?.y)) {
      reset();
      return { moving: false, intensity: 0 };
    }
    if (owner !== instance || model !== instance.vrm) reset();
    owner = instance;
    model = instance.vrm;
    let moving = false;
    const previousPoint = state.points[state.points.length - 1];
    state.points.push({ x: mouse.x, y: mouse.y, t: now });
    if (
      previousPoint
      && Math.hypot(mouse.x - previousPoint.x, mouse.y - previousPoint.y) >= 1.5
    ) {
      moving = true;
    }

    while (state.points.length && now - state.points[0].t > PET_WINDOW_MS) {
      state.points.shift();
    }
    while (state.points.length > MAX_PET_POINTS) {
      state.points.shift();
    }

    if (state.points.length < 6) return { moving, intensity: 0 };
    if (now - state.lastTriggerAt < PET_TRIGGER_COOLDOWN_MS) return { moving, intensity: 0 };

    let pathLen = 0;
    let turnCount = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < state.points.length; i++) {
      const p = state.points[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;

      if (i === 0) continue;
      const prev = state.points[i - 1];
      pathLen += Math.hypot(p.x - prev.x, p.y - prev.y);

      if (i < 2) continue;
      const a = state.points[i - 2];
      const b = prev;
      const c = p;
      const v1x = b.x - a.x;
      const v1y = b.y - a.y;
      const v2x = c.x - b.x;
      const v2y = c.y - b.y;
      const m1 = Math.hypot(v1x, v1y);
      const m2 = Math.hypot(v2x, v2y);
      if (m1 < 1 || m2 < 1) continue;
      const dot = clamp((v1x * v2x + v1y * v2y) / (m1 * m2), -1, 1);
      const angle = Math.acos(dot);
      if (angle > 0.75) turnCount++;
    }

    const first = state.points[0];
    const last = state.points[state.points.length - 1];
    const displacement = Math.hypot(last.x - first.x, last.y - first.y);
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;

    let irregularScore = 0;
    if (pathLen > 65) irregularScore++;
    if (rangeX > 18) irregularScore++;
    if (rangeY > 18) irregularScore++;
    if (turnCount >= 4) irregularScore++;
    if (displacement > 0 && pathLen / displacement > 2.2) irregularScore++;

    if (irregularScore >= 3) {
      const intensity = clamp(
        Math.floor(pathLen / 45) + Math.floor(turnCount / 3),
        1,
        5
      );

      state.lastTriggerAt = now;
      state.points.length = 0;
      return { moving, intensity };
    }
    return { moving, intensity: 0 };
  }
  return { sample, reset, forget: instance => { if (owner === instance) reset(); } };
}
