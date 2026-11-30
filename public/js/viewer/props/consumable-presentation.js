/** Meal visibility/attachment policy over the existing hand-transform owner.
 * Hand work enters the current recipient's binding without changing focus.
 * Geometry, physics state and animation timelines retain their own owners.
 */
export function createConsumablePresentation({ object, offer, throwing, resolveKind,
  instances, scope, attachment, gizmoDragging, stopHeldPhysics }) {
  function withRecipient(callback) {
    const id = String(offer.recipientId || '').trim();
    const recipient = id ? instances.get(id) : null;
    return recipient?.vrm ? scope(recipient, callback) : callback();
  }

  function kind() { return offer.kind || resolveKind(); }

  function ensure() {
    const target = object();
    if (!target || throwing() || offer.consumableHidden) return;
    const selectedKind = kind();
    if (selectedKind && !offer.kind) offer.kind = selectedKind;
    offer.attachedToHands = true;
    offer.consumableHidden = false;
    target.visible = true;
    stopHeldPhysics();
  }

  function attach() {
    if (!object()) return;
    withRecipient(() => { ensure(); attachment.update(undefined); });
  }

  function tick() {
    if (gizmoDragging() || !attachment.shouldTrack()) return;
    withRecipient(() => { attachment.update(attachment.offset()); });
  }

  function show() {
    const target = object();
    if (!target) return;
    offer.consumableHidden = false;
    target.visible = true;
    if (!throwing()) withRecipient(() => { ensure(); attachment.update(undefined); });
  }

  function hide() {
    if (throwing()) return;
    const target = object();
    if (!target || offer.consumableHidden) return;
    offer.consumableHidden = true;
    target.visible = false;
  }

  return { withRecipient, kind, attach, tick, show, hide };
}
