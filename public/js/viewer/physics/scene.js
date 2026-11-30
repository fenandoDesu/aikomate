import { createBallFlight } from "./ball-flight.js";
import { createBallBoundaries } from "./ball-boundaries.js";
import { createVolleyPrediction } from "./volley-prediction.js";
import { createVolleyReceivers } from "./volley-receivers.js";
import { createPhysicsObjectGeometry } from "./object-geometry.js";
import { createAvatarBallCollision } from "./avatar-ball-collision.js";
import { createAvatarBallContacts } from "./avatar-ball-contacts.js";

/** Wire shared geometry and contact capabilities without owning a second ball.
 * Shared prop state and bound avatar views stay live across prop/roster replacement.
 * Each controller retains its scratch geometry, timing and collision policy.
 */
export function createBallPhysicsScene({
  ball,
  discarding,
  session,
  scene,
  room,
  avatar,
  consumable,
  volley,
  time,
  tuning,
}) {
  const flight = createBallFlight({
    getGeometry: () => {
      const canvasRect = scene.canvasRect();
      const display = room.display();
      return {
        ready: scene.ready(),
        canvasRect,
        roomRect: display ? room.clientRect(display) : canvasRect,
        radius: ball.radius,
        depthLimits: volley.depthLimits(),
      };
    },
    projectPoint: scene.projectPoint,
    unprojectPoint: scene.unprojectPoint,
  });
  // Geometry is constructed below; these adapters resolve it only when sampled.
  const boundaries = createBallBoundaries({
    read: () => ({
      ready: Boolean(scene.ready() && ball.object),
      object: ball.object,
      velocity: ball.velocity,
      inFlight: ball.inFlight,
      planeZ: ball.planeZ,
      discarding: discarding(),
    }),
    isConsumable: consumable.active,
    restitution: consumable.restitution,
    measureBox: () => geometry.worldBox(),
    viewBounds: room.viewBounds,
    depthHalf: () => geometry.depthHalf(),
    volleyDepth: volley.depthLimits,
    screenBoundary: flight.resolveScreenBoundary,
    setPlane: (value) => {
      ball.planeZ = value;
    },
    radiusFactor: tuning.radiusFactor,
    depthMin: tuning.depthMin,
    depthMax: tuning.depthMax,
    planarDamping: tuning.planarDamping,
    restVelocityY: tuning.restVelocityY,
  });
  const prediction = createVolleyPrediction({
    getBall: () => ({
      ball: ball.object,
      planeZ: ball.planeZ,
      radius: ball.radius,
      avatar: avatar.rig.model,
    }),
    advanceFrame: flight.advanceFrame,
  });
  const receivers = createVolleyReceivers({
    ball: () => ball.object,
    instances: avatar.instances,
    rally: volley.rally,
    inRoom: room.inRoom,
    primaryId: avatar.primaryId,
    legacy: () => ({ vrm: avatar.rig.model, body: avatar.rig.bones }),
    predict: (...args) => prediction.predictInstance(...args),
  });
  const geometry = createPhysicsObjectGeometry({
    read: () => ({
      object: ball.object,
      radius: ball.radius,
      consumable: consumable.active(),
      ready: scene.ready(),
    }),
    projectObject: scene.projectObject,
    projectPoint: scene.projectPoint,
    cameraBasis: scene.cameraBasis,
    minimumScreenRadius: tuning.minimumScreenRadius,
    hitboxScale: tuning.hitboxScale,
  });
  const collision = createAvatarBallCollision({
    isReady: () => Boolean(avatar.rig.bones && scene.ready()),
    ensureCameraBasis: scene.ensureCameraBasis,
    projectPoint: scene.projectPoint,
    getScreenRadius: geometry.screenRadius,
    getDepthHalf: geometry.depthHalf,
    getHitbox: avatar.hitbox,
  });
  const contacts = createAvatarBallContacts({
    instances: avatar.instances,
    rally: volley.rally,
    withAvatar: avatar.withInstance,
    read: () => ({
      ball: ball.object,
      velocity: ball.velocity,
      inFlight: ball.inFlight,
      discarding: discarding(),
      grabbed: ball.grabbed,
      session: session(),
      time: time(),
      emotion: avatar.behavior.emotion,
      body: avatar.rig.bones,
    }),
    inRoom: room.inRoom,
    query: collision.findHit,
    center: geometry.collisionCenter,
    consumable: {
      active: consumable.active,
      resting: consumable.resting,
      depthLimits: () =>
        consumable.depthLimits(geometry.depthHalf() * tuning.radiusFactor),
    },
    volley: { launch: volley.launch, depthLimits: volley.depthLimits },
    restitution: consumable.restitution,
    setPlane: (value) => {
      ball.planeZ = value;
    },
    repelCooldownMs: tuning.repelCooldownMs,
    planarDamping: tuning.planarDamping,
  });
  return {
    flight,
    boundaries,
    prediction,
    receivers,
    geometry,
    collision,
    contacts,
  };
}
