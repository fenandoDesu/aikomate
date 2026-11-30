/** The synchronous transition from a held offer to recipient-owned consumption.
 * Offer phases, targeting and pose libraries retain their own owners. These
 * adapters sample the current binding and never retain a recipient between calls.
 */
export function createConsumableHandoff({
  offer,
  instances,
  primaryId,
  target,
  acceptOffer,
  ball,
  motion,
  rig,
  behavior,
  playback,
  scope,
  speech,
  pose,
  attach,
  reset,
}) {
  function accept() {
    if (
      !offer.active ||
      offer.objectKey !== ball.key ||
      offer.phase === "consuming"
    )
      return false;
    const recipient =
      target() || (primaryId() ? instances.get(primaryId()) : null);
    return acceptOffer(recipient, ball.key);
  }

  function stopSpeech() {
    try {
      speech.stop({ reason: "consumable_accept" });
    } catch {
      try {
        speech.discard();
      } catch {
        /* Playback may already be gone. */
      }
    }
  }

  function prepare() {
    motion.edgeBlend();
    ball.grabbed = false;
    motion.resetWheel();
    motion.grabOffset.set(0, 0, 0);
    motion.grabEase.active = false;
  }

  function bind(recipient) {
    try {
      speech.select(recipient.id);
    } catch {
      /* Body binding still applies. */
    }
    scope(recipient, () => {
      behavior.emotion = "consuming";
      behavior.reacting = true;
      playback.randomIdle = false;
      reset.clips();
      reset.mouth();
      attach();
    });
  }

  function updateRecipient(recipientId, deltaTime, t) {
    const id = recipientId || primaryId();
    const recipient = id ? instances.get(id) : null;
    if (recipient?.vrm) {
      scope(recipient, () => {
        if (recipient.runtime?.fall || !pose.supported(recipient)) return;
        pose.consume(rig.model, t, deltaTime, rig.bones);
        pose.apply(rig.bones, deltaTime);
      });
    } else if (rig.model) {
      pose.consume(rig.model, t, deltaTime, rig.bones);
    }
  }

  return { accept, stopSpeech, prepare, bind, updateRecipient };
}
