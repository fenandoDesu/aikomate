/**
 * Scene policy shared by the primary and background frame pipelines.
 * Views select the currently bound avatar; flags are read at the point of use.
 * This adapter owns no frame clock, avatar binding, animation or activity state.
 */
export function createAvatarFrameScene({
  rig,
  seat,
  playback,
  behavior,
  rally,
  offer,
  read,
  write,
  animation,
  speech,
  pointerGrabbed,
  attachment,
}) {
  const canSit = () =>
    (!playback.action && !playback.locked) || playback.paused;
  const canIdle = () =>
    (!playback.action &&
      !playback.locked &&
      !animation.controller()?.has(animation.speechLayer)) ||
    playback.paused;

  return {
    pose: {
      hasAction: () => Boolean(playback.action),
      canIdle,
      buffer: (step) => animation.buffer(rig.bones, step),
      sit: (time, variation) =>
        animation.sit(rig.model, rig.bones, time, variation),
    },
    primaryPose: () => ({
      canSit: canSit(),
      chasing: read().chasing,
      sitting: seat.intent.isSitting,
      sitVariation: seat.intent.random,
      neutral: behavior.emotion === "neutral",
      hasIdle: Boolean(playback.idle),
      volley: rally.active,
      pointerGrabbed: pointerGrabbed(),
      consumable: offer.active,
      speaking: read().speaking,
    }),
    secondaryPose: () => ({
      canIdle: canIdle(),
      canSit: canSit(),
      sitting: seat.intent.isSitting,
      sitVariation: seat.intent.random,
      neutral: behavior.emotion === "neutral",
      hasIdle: Boolean(playback.idle),
    }),
    gameplay: {
      enter(id) {
        const state = read();
        const previous = {
          volley: rally.active,
          speaking: state.speaking,
          chasing: state.chasing,
        };
        rally.active = previous.volley && rally.participantIds.has(id);
        write({ speaking: false, chasing: false });
        return previous;
      },
      restore(previous) {
        rally.active = previous.volley;
        write({ speaking: previous.speaking, chasing: previous.chasing });
      },
      volleyOwns: (id) => rally.active && rally.participantIds.has(id),
      speaking: () => read().speaking,
    },
    speech: {
      read: (id) => ({
        id,
        performer: String(read().performer || "").trim(),
        playing: read().speaking || speech.playing(),
        reflecting: speech.background(id) || speech.thinking(id),
        emotion: behavior.emotion,
        source: behavior.source,
      }),
      clear(id) {
        behavior.emotion = "neutral";
        behavior.reacting = false;
        behavior.source = null;
        playback.locked = false;
        speech.release(id);
      },
    },
    attachConsumable(instance, requireActive) {
      if (
        (!requireActive || offer.active) &&
        offer.attachedToHands &&
        offer.recipientId === instance.id
      ) {
        attachment.update(attachment.offset());
      }
    },
  };
}
