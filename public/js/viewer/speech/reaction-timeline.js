/** Audio-relative reaction spans retain their speaker across every asynchronous wait. */
export function createSpeechReactionTimeline({
  getPublishedInstance, claim, applyEmotion, finish, release,
  setTimer = setTimeout, clearTimer = clearTimeout,
}) {
  let active = null;
  let disposed = false;
  const published = record => getPublishedInstance(record.instance.id) === record.instance
    && record.instance.vrm === record.model;
  const live = record => !disposed && active === record && published(record) && record.context.isCurrent();

  function cancel(instance = null) {
    const record = active;
    if (!record || (instance && record.instance !== instance)) return;
    active = null;
    if (record.waiter) {
      clearTimer(record.waiter.id);
      record.waiter.resolve(false);
      record.waiter = null;
    }
  }

  function wait(record, milliseconds) {
    if (!live(record)) return Promise.resolve(false);
    return new Promise(resolve => {
      const waiter = { id: null, resolve };
      record.waiter = waiter;
      waiter.id = setTimer(() => {
        if (record.waiter !== waiter) return;
        record.waiter = null;
        resolve(live(record));
      }, milliseconds);
    });
  }

  async function waitUntil(record, targetMs) {
    if (!Number.isFinite(targetMs)) return false;
    while (live(record) && record.context.isActive()) {
      if (record.context.elapsedMs() >= targetMs) return true;
      if (!await wait(record, 25)) return false;
    }
    return false;
  }

  async function run(instance, reactions, context) {
    if (disposed || !instance?.vrm || !reactions?.length || getPublishedInstance(instance.id) !== instance) return;
    cancel();
    const record = { instance, model: instance.vrm, context, waiter: null };
    active = record;
    let failed = false;
    try {
      if (!live(record) || !context.isActive()) return;
      claim(instance);
      for (const reaction of reactions) {
        if (!await waitUntil(record, reaction.startTime)) return;
        if (!live(record) || !context.isActive()) return;
        applyEmotion(instance, reaction.reactionType);
        if (reaction.endTime != null && !await waitUntil(record, reaction.endTime)) return;
      }
      if (reactions.at(-1)?.endTime == null) {
        while (live(record) && context.isActive()) {
          if (!await wait(record, 50)) return;
        }
      }
      if (live(record) && !context.isActive()) finish(instance);
    } catch (error) {
      failed = true;
      throw error;
    } finally {
      try {
        if (live(record) && (failed || !context.isActive())) release(instance);
      } finally {
        if (active === record) cancel(instance);
      }
    }
  }

  return { run, cancel, dispose: () => { cancel(); disposed = true; } };
}
