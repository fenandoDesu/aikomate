import { getConsumableStatBoost, consumableLoveBoostToIntimacySteps } from '../../consumable-config.js';

/** A meal's once-only guard stays on the offer. Async love receipts resolve the
 * current dashboard owner rather than retaining the focus at meal admission.
 */
export function createConsumableRewards({ offer, roster, active, primaryId, boost, intimacy,
  timestamp = () => new Date().toISOString(), logger = console }) {
  let disposed = false;
  const failed = error => logger.warn('[consumable] intimacy reward failed:', error);

  function apply(objectKey) {
    if (disposed || !objectKey || offer.statBoostApplied) return;
    const recipientId = String(offer.recipientId || '').trim() || active.id() || primaryId() || null;
    const entry = recipientId ? roster.read().find(avatar => avatar?.id === recipientId) : null;
    const boosted = boost(objectKey, recipientId, entry?.stats || null);
    offer.statBoostApplied = true;
    const steps = consumableLoveBoostToIntimacySteps(getConsumableStatBoost(objectKey)?.love);
    if (steps > 0 && recipientId) {
      try {
        void Promise.resolve(intimacy.bump(recipientId, { steps })).then(bumped => {
          if (disposed || !bumped) return;
          const focusedId = active.id() || primaryId();
          if (!focusedId || focusedId === recipientId) intimacy.display(bumped);
          roster.write(roster.read().map(avatar => avatar?.id === recipientId
            ? { ...avatar, intimacy: bumped.intimacy, petProgress: bumped.petProgress } : avatar));
        }).catch(failed);
      } catch (error) { failed(error); }
    }
    if (!recipientId || !boosted) return;
    const stats = { hunger: Number(boosted.hunger), thirst: Number(boosted.thirst),
      energy: Number(boosted.energy), lastUpdatedAt: timestamp() };
    // Update cached roster before refreshing live meters, so focus changes cannot reload old needs.
    roster.write(roster.read().map(avatar => avatar?.id === recipientId ? { ...avatar, stats } : avatar));
    if (active.id() === recipientId) active.set(recipientId, stats);
    else if (primaryId() === recipientId) active.load(recipientId);
  }

  return { apply, dispose() { disposed = true; } };
}
