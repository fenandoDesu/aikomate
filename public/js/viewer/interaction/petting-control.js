const PET_REGISTER_COOLDOWN_MS = 500;

/** Connect head gestures, reaction/heart feedback and captured-avatar progress.
 * The cooldown remains shared across avatars. Persistence may finish after
 * teardown, but its result must not write back into a retired viewer.
 */
export function createPettingControl({ gesture, instance, activeId, blocked, head,
  noteActivity, beginReaction, burst, progress, now = () => performance.now() }) {
  let lastRegisterAt = 0;
  let disposed = false;

  function update(mouse, nearHead) {
    if (disposed) return;
    if (blocked() || !nearHead) { gesture.reset(); return; }
    const id = activeId();
    const actor = instance(id);
    const { moving, intensity } = gesture.sample(actor, mouse, now());
    if (moving) noteActivity(id);
    if (!intensity) return;
    burst(actor, intensity, actor?.runtime?.body?.head || head());
    beginReaction(id);
  }

  async function register(actor) {
    if (disposed || !actor?.vrm || instance(actor.id) !== actor) return;
    const model = actor.vrm;
    const time = now();
    if (time - lastRegisterAt < PET_REGISTER_COOLDOWN_MS) return;
    lastRegisterAt = time;
    const id = actor.id;
    if (!id) return;
    const entry = progress.roster.read().find(value => value?.id === id);
    const display = progress.display;
    if (entry && activeId() === id) {
      display.level = Math.max(1, Number(entry.intimacy) || display.level || 2);
      display.petProgress = Math.max(0, Number(entry.petProgress) || 0);
    }
    const bumped = await progress.bump(id, { steps: 1 });
    if (disposed || !bumped || instance(id) !== actor || actor.vrm !== model) return;
    if (activeId() === id) {
      display.level = bumped.intimacy;
      display.petProgress = bumped.petProgress;
    }
    // Read again after persistence so concurrent roster edits are preserved.
    progress.roster.write(progress.roster.read().map(value => value?.id === id
      ? { ...value, intimacy: bumped.intimacy, petProgress: bumped.petProgress } : value));
  }

  return { update, register,
    dispose() {
      if (disposed) return;
      disposed = true;
      gesture.reset();
    },
  };
}
