import { BALL_FRAME_GRAVITY as GRAVITY } from '../physics/constants.js';
const CEILING_MARGIN = 0.05;

/** Shorten a gravity-shaped flight to fit the ceiling without clipping its apex. */
export function limitVolleyFlightFrames(start, target, requestedFrames, boundsAtDepth, radius) {
  let maxArc = Infinity;
  for (let sample = 1; sample < 10; sample++) {
    const progress = sample / 10;
    const z = start.z + (target.z - start.z) * progress;
    const baselineY = start.y + (target.y - start.y) * progress;
    const ceiling = boundsAtDepth(z).top - radius - CEILING_MARGIN;
    maxArc = Math.min(maxArc, Math.max(0, ceiling - baselineY) / (4 * progress * (1 - progress)));
  }
  return Math.max(1, Math.min(requestedFrames, Math.floor(Math.sqrt(8 * maxArc / GRAVITY))));
}

/**
 * Guides teammate flights while animation ownership stays with the rally adapter.
 * All scene reads are lazy: models, ball and room eligibility may change mid-pass.
 */
export function createVolleyTeamPasses({ instances, rally, inRoom, getBall, velocity,
  rootOffset, catchHeight, boundsAtDepth, radius, setInFlight, rotate, prepareReceiver,
  returnFromReceiver, returnToUser, touch, random = Math.random }) {
  function eligible(instance) {
    return instances.get(instance?.id) === instance && instance?.vrm?.scene?.visible
      && rally.participantIds.has(instance.id) && rally.readyIds.has(instance.id)
      && !instance.dragging && !instance.runtime?.fall && inRoom(instance);
  }

  function candidates(senderId) {
    return [...rally.readyIds].map(id => instances.get(id))
      .filter(instance => instance?.id !== senderId && eligible(instance));
  }

  function catchPosition(instance, style = 1) {
    const position = instance.vrm.scene.position;
    const offset = Number(rootOffset(instance));
    return {
      x: position.x,
      y: position.y - (Number.isFinite(offset) ? offset : 0) + catchHeight() + (style === 2 ? 0.45 : 0),
      z: position.z,
    };
  }

  function flightFrames(start, target, requestedFrames) {
    return limitVolleyFlightFrames(start, target, requestedFrames, boundsAtDepth, radius());
  }

  function resetFlight(pass, ball, receiver, requestedFrames) {
    pass.receiverId = receiver.id;
    pass.start = { x: ball.position.x, y: ball.position.y, z: ball.position.z };
    pass.frame = 0;
    pass.receiverPrepared = false;
    pass.frames = flightFrames(pass.start, catchPosition(receiver, pass.style), requestedFrames);
    pass.arcHeight = GRAVITY * pass.frames * pass.frames / 8;
  }

  function start(receiver) {
    const ball = getBall();
    if (!ball || !eligible(receiver)) return false;
    const high = random() < 0.5;
    const pass = { senderId: rally.ownerId, style: high ? 2 : 1 };
    resetFlight(pass, ball, receiver, (high ? 78 : 54) + Math.floor(random() * 13));
    const target = catchPosition(receiver, pass.style);
    rally.teamPass = pass;
    velocity.x = (target.x - pass.start.x) / pass.frames;
    velocity.y = (target.y - pass.start.y) / pass.frames + GRAVITY * (pass.frames - 1) / 2;
    velocity.z = (target.z - pass.start.z) / pass.frames;
    setInFlight(true);
    touch();
    return true;
  }

  function tick() {
    const pass = rally.teamPass;
    if (!pass) return false;
    const ball = getBall();
    if (!ball) {
      rally.teamPass = null;
      return false;
    }
    let receiver = instances.get(pass.receiverId);
    if (!eligible(receiver)) {
      receiver = candidates(pass.senderId)[0];
      if (!receiver) {
        rally.teamPass = null;
        return returnToUser();
      }
      resetFlight(pass, ball, receiver, pass.frames);
    }
    const target = catchPosition(receiver, pass.style);
    const progress = Math.min(++pass.frame / pass.frames, 1);
    const remainingFrames = pass.frames - pass.frame;
    const leadFrames = pass.style === 2 ? Math.ceil(0.65 * 60) : Math.ceil(0.75 / 0.85 * 60);
    if (!pass.receiverPrepared && remainingFrames <= leadFrames) {
      prepareReceiver(receiver, pass.style, remainingFrames);
      // A synchronous animation callback may end the session or remove the ball.
      if (rally.teamPass !== pass || getBall() !== ball) return true;
      pass.receiverPrepared = true;
    }
    const x = pass.start.x + (target.x - pass.start.x) * progress;
    const z = pass.start.z + (target.z - pass.start.z) * progress;
    const y = pass.start.y + (target.y - pass.start.y) * progress
      + 4 * pass.arcHeight * progress * (1 - progress);
    velocity.x = x - ball.position.x;
    velocity.y = y - ball.position.y;
    velocity.z = z - ball.position.z;
    ball.position.set(x, y, z);
    rotate();
    if (progress >= 1) {
      // Commit exact contact before redirecting in the receiver's animation scope.
      ball.position.set(target.x, target.y, target.z);
      rally.teamPass = null;
      returnFromReceiver(receiver);
    }
    return true;
  }

  return { candidates, catchPosition, flightFrames, start, tick };
}

/** Transfer hit ownership within explicit avatar scopes. Timeline samples stay
 * keyed by avatar on the existing pose clips, which the pose player consumes.
 */
export function createVolleyPassHandoff({ instances, rally, scope, animation, clips, setStyle, time, touch }) {
  const clipFor = style => style === 2 ? clips.jump() : clips.normal();
  function seed(id, style, localTime) {
    const clip = clipFor(style);
    if (!clip._perAvatarRuntime) clip._perAvatarRuntime = new Map();
    clip._perAvatarRuntime.set(id, {
      _runtimeState: { hasSample: true, wallTimePrev: time(), localTime,
        loopCount: 0, turnEulerScale: 1, completed: false },
      _prevLocal: localTime, _start: time() - localTime / clip.speed,
    });
  }
  function receive(receiver, style, remainingFrames) {
    const previousId = rally.ownerId, previous = instances.get(previousId);
    if (previous?.vrm && previousId !== receiver.id) {
      scope(previous, animation.clearSender);
      animation.resetHit(previousId); animation.resetWait(previousId);
    }
    setStyle(style);
    Object.assign(rally, { ownerId: receiver.id, phase: 'playingHit', returnLaunched: false,
      hitStartTime: time(), hitContactTime: time() + remainingFrames / 60, hitTimelineSeeded: true });
    rally.readyIds.add(receiver.id); rally.settledIds.add(receiver.id);
    animation.resetHit(receiver.id);
    const contact = style === 2 ? .65 : .75;
    seed(receiver.id, style, Math.max(0, contact - remainingFrames / 60 * clipFor(style).speed));
    scope(receiver, () => animation.prepareReceiver(receiver));
    touch();
  }
  return { seed, receive };
}
