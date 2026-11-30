const KEY_DOUBLING_MS = 200;
const DRAG_BASE = 0.004;
const DRAG_MAX = 0.07;
const BALL_BASE = 0.012;
const BALL_MAX = 0.3;
const BALL_CHARGE_MS = 950;
const WHEEL_MIN_SUM = 6;
const WHEEL_MAX_SUM = 500;
const WHEEL_REF_SUM = 280;
const WHEEL_CURVE_POWER = 1.25;
const WHEEL_MIN_VELOCITY = 0.012;
const WHEEL_MAX_VELOCITY = 0.28;
const WHEEL_STEP_SCALE = 0.62;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function depthKeyDirection(code) {
  return code === 'ArrowUp' ? -1 : code === 'ArrowDown' ? 1 : 0;
}

/** WheelEvent deltaMode uses standard pixel/line/page values 0/1/2; no DOM is needed here. */
export function normalizeVolleyWheel(event, platform, viewportHeight) {
  if (!event) return 0;
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 32;
  else if (event.deltaMode === 2) delta *= viewportHeight || 800;
  else if (event.deltaMode === 0) {
    // Windows notches stay distinct from a long charge; trackpad/macOS deltas retain their gain.
    delta = platform === 'win32' && Math.abs(delta) >= 48 ? Math.sign(delta) * 48 : delta * 2.5;
  }
  return platform === 'darwin' ? -delta : delta;
}

export function wheelThrowVelocity(sum) {
  const magnitude = Math.abs(sum);
  if (magnitude < WHEEL_MIN_SUM) return null;
  const curved = Math.pow(Math.min(magnitude / WHEEL_REF_SUM, 1), WHEEL_CURVE_POWER);
  const speed = (Math.sign(sum) || 1) * (WHEEL_MIN_VELOCITY + curved * (WHEEL_MAX_VELOCITY - WHEEL_MIN_VELOCITY));
  return clamp(speed, -WHEEL_MAX_VELOCITY, WHEEL_MAX_VELOCITY);
}

/** Own keyboard charge and accumulated wheel input; scene effects read the current drag/grab. */
export function createDepthInput({ platform, viewportHeight, read, adjustAvatarDepth,
  releaseBall, releaseConsumable, now = () => performance.now() }) {
  const wheel = { active: false, sum: 0, lastInput: 0 };
  const wheelIdleMs = platform === 'win32' ? 360 : 200;
  let direction = 0, startedAt = null;

  function start(next) {
    if (!next) return;
    if (direction !== next) startedAt = now();
    direction = next;
  }

  function refresh() { if (direction) startedAt = now(); }
  function stop(released) {
    if (!released || released !== direction) return;
    direction = 0;
    startedAt = null;
  }

  function ballCharge(time = now()) {
    if (!direction || startedAt === null) return 0;
    const progress = Math.min(Math.max(0, time - startedAt) / BALL_CHARGE_MS, 1);
    return BALL_BASE + (BALL_MAX - BALL_BASE) * Math.pow(progress, 1.3);
  }

  function resetWheel() { wheel.active = false; wheel.sum = 0; wheel.lastInput = 0; }
  function wheelVelocity() { return wheel.active ? wheelThrowVelocity(wheel.sum) : null; }
  function releaseIntent(time = now()) {
    if (direction) return { velocity: direction * ballCharge(time), assisted: true };
    const velocity = wheelVelocity();
    return { velocity: velocity ?? 0, assisted: velocity != null };
  }

  function addWheel(event, time = now()) {
    const delta = normalizeVolleyWheel(event, platform, viewportHeight());
    const context = read();
    if (!delta || !context.grabbed || context.consumable) return;
    if (!wheel.active) { wheel.active = true; wheel.sum = 0; }
    wheel.sum = clamp(wheel.sum + delta * WHEEL_STEP_SCALE, -WHEEL_MAX_SUM, WHEEL_MAX_SUM);
    wheel.lastInput = time;
  }

  function tickWheel(time = now()) {
    const context = read();
    if (!context.grabbed || context.consumable) { resetWheel(); return; }
    if (!wheel.active || time - wheel.lastInput < wheelIdleMs) return;
    const velocity = wheelVelocity();
    resetWheel();
    if (velocity != null) releaseBall(velocity, time, true);
  }

  function tickAvatar(deltaTime) {
    if (!direction || startedAt === null) return;
    const context = read();
    if (!context.dragging || !context.model) return;
    const growth = Math.pow(2, Math.max(0, now() - startedAt) / KEY_DOUBLING_MS);
    const step = Math.min(DRAG_MAX, DRAG_BASE * growth);
    if (step) adjustAvatarDepth(direction * step * deltaTime * 60);
  }

  function keyUp(released) {
    try {
      const context = read();
      if (!released || direction !== released || !context.grabbed) return false;
      if (context.consumable) releaseConsumable(now());
      else releaseBall(direction * ballCharge(), now(), true);
      return true;
    } finally {
      stop(released);
    }
  }

  function reset() { direction = 0; startedAt = null; resetWheel(); }
  return { start, refresh, ballCharge, keyUp, releaseIntent, addWheel, tickWheel, tickAvatar,
    resetWheel, reset, get direction() { return direction; } };
}
