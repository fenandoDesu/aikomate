const clampNeed = value => Math.max(0, Math.min(100, value));
const PERSIST_INTERVAL_MS = 20_000;

export function isAvatarSleeping(instance) {
  const rest = instance?.runtime?.autonomousRest;
  return Boolean(rest && rest.kind === 'sleep' && rest.phase !== 'idle');
}

/** Roster need updates and sleep recovery; the dashboard owns its live values and DOM. */
export function createAvatarNeeds({ roster, active, recoveryAmount, publish, persist,
  now = () => performance.now(), timestamp = () => new Date().toISOString() }) {
  let lastPersistAt = 0;

  function energy(avatarId = null) {
    const id = String(avatarId || '').trim();
    if (id && active.id() === id) {
      const live = Number(active.values()?.energy);
      if (Number.isFinite(live)) return clampNeed(live);
    }
    const entry = id ? roster.read().find(avatar => String(avatar?.id || '') === id) : null;
    const stored = Number(entry?.stats?.energy);
    return Number.isFinite(stored) ? clampNeed(stored) : 80;
  }

  function patch(avatarId, nextStats, { persist: force = false } = {}) {
    const id = String(avatarId || '').trim();
    if (!id || !nextStats) return;
    roster.write(roster.read().map(avatar => {
      if (String(avatar?.id || '') !== id) return avatar;
      const previous = avatar.stats || {};
      const energy = Number(nextStats.energy), hunger = Number(nextStats.hunger), thirst = Number(nextStats.thirst);
      return { ...avatar, stats: { ...previous,
        hunger: Number.isFinite(hunger) ? clampNeed(hunger) : previous.hunger,
        thirst: Number.isFinite(thirst) ? clampNeed(thirst) : previous.thirst,
        energy: Number.isFinite(energy) ? clampNeed(energy) : previous.energy,
        lastUpdatedAt: timestamp(),
      } };
    }));
    const stats = roster.read().find(avatar => String(avatar?.id || '') === id)?.stats;
    if (stats) publish({ avatarId: id, stats: { ...stats } });
    const time = now();
    if (force || time - lastPersistAt >= PERSIST_INTERVAL_MS) {
      lastPersistAt = time;
      persist(roster.read());
    }
  }

  function recover(instance, seconds) {
    const amount = recoveryAmount(seconds);
    if (!(amount > 0) || !instance?.id) return;
    if (active.id() === instance.id) {
      patch(instance.id, active.addEnergy(amount));
      return;
    }
    const nextEnergy = Math.min(100, energy(instance.id) + amount);
    const entry = roster.read().find(avatar => String(avatar?.id || '') === instance.id);
    patch(instance.id, { hunger: Number(entry?.stats?.hunger), thirst: Number(entry?.stats?.thirst), energy: nextEnergy });
  }

  return { energy, patch, recover };
}
