import { BALL_FRAME_GRAVITY } from "../physics/constants.js";

const CONTACT_TIME_EPSILON = 1e-6;

/** Guide a return to display center without retaining the active physics object.
 * Flight state stays on the rally. Position and velocity are read again after
 * projection/rotation callbacks, which can change the current scene binding.
 */
export function createVolleyUserReturn({
  read,
  rally,
  viewport,
  project,
  limitFrames,
  pickupDepth,
  repositionDepth,
  setPlaneDepth,
  setInFlight,
  rotate,
  touch,
  defaultFlightFrames = 42,
}) {
  function apply() {
    const initial = read();
    if (!initial.ball || !initial.ready) return false;
    const rect = viewport();
    if (!rect?.width || !rect?.height) return false;
    const target = project(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      pickupDepth,
    );
    if (!target) return false;
    const ball = read().ball;
    const start = {
      x: ball.position.x,
      y: ball.position.y,
      z: ball.position.z,
    };
    // A short flight keeps the added loft low; the ceiling limiter may shorten it.
    const frames = limitFrames(start, target, defaultFlightFrames);
    rally.userReturn = {
      start,
      target,
      frame: 0,
      frames,
      arcHeight: (BALL_FRAME_GRAVITY * frames * frames) / 8,
    };
    const { velocity } = read();
    velocity.x = (target.x - start.x) / frames;
    velocity.y =
      (target.y - start.y) / frames + (BALL_FRAME_GRAVITY * (frames - 1)) / 2;
    velocity.z = (target.z - start.z) / frames;
    setInFlight(true);
    touch();
    return true;
  }

  function pickup() {
    const pos = read().ball.position;
    const planar = repositionDepth(pos.x, pos.y, pos.z, pickupDepth);
    setPlaneDepth(pickupDepth);
    read().ball.position.set(planar.x, planar.y, pickupDepth);
    rally.userReturn = null;
  }

  function tick() {
    const flight = rally.userReturn;
    if (!flight) return false;
    const progress = Math.min(++flight.frame / flight.frames, 1);
    const { start, target } = flight;
    const x = start.x + (target.x - start.x) * progress;
    const y =
      start.y +
      (target.y - start.y) * progress +
      4 * flight.arcHeight * progress * (1 - progress);
    const z = start.z + (target.z - start.z) * progress;
    const { ball, velocity } = read();
    velocity.x = x - ball.position.x;
    velocity.y = y - ball.position.y;
    velocity.z = z - ball.position.z;
    ball.position.set(x, y, z);
    rotate();
    if (progress >= 1) {
      rally.userReturn = null;
      setPlaneDepth(target.z);
      read().velocity.z = 0;
      setInFlight(false);
    }
    return true;
  }

  return { apply, pickup, tick };
}

/** Choose one return after contact; collisions and clip events share this gate. */
export function createVolleyReturnLauncher({
  read,
  rally,
  candidates,
  startPass,
  returnToUser,
  random = Math.random,
  teammateChance = 0.5,
}) {
  return {
    launch() {
      const state = read();
      if (!state.ball || !state.ready || rally.returnLaunched) return false;
      if (state.placed || state.grabbed || state.dragOwnerId || rally.teamPass)
        return false;
      if (
        rally.hitContactTime != null &&
        state.time + CONTACT_TIME_EPSILON < rally.hitContactTime
      )
        return false;
      // Shared authored events can run for another avatar; only the hitter returns.
      if (rally.ownerId && state.activeId !== rally.ownerId) return false;
      const teammates = candidates(rally.ownerId);
      const passToTeammate = teammates.length > 0 && random() < teammateChance;
      const launched = passToTeammate
        ? startPass(teammates[Math.floor(random() * teammates.length)])
        : returnToUser();
      if (launched) rally.returnLaunched = true;
      return launched;
    },
  };
}
