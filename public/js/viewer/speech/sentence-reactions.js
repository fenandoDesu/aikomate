/** Own sentence waits and timeline generations without retaining a new speaker after an await. */
export function createSentenceReactions({ read, speaker, published, sequenceGeneration, timeline,
  tagActive, userReplyActive, elapsedMs, plan, claim, release, onTimeline = () => {},
  onError = error => console.warn('[speech-reactions]', error),
  setTimer = setTimeout, clearTimer = clearTimeout }) {
  let worker = null, activeTimeline = null, epoch = 0, disposed = false;
  const ownsModel = record => published(record.instance.id) === record.instance
    && record.instance.vrm === record.model;
  const ownsSequence = record => ownsModel(record) && sequenceGeneration(record.instance) === record.sequence;
  const live = record => !disposed && worker === record && ownsSequence(record) && !read().local;

  function stopWait(record) {
    if (!record?.waiter) return;
    const waiter = record.waiter;
    record.waiter = null;
    clearTimer(waiter.id);
    waiter.resolve(false);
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

  function invalidateTimeline() {
    epoch++;
  }

  function clearSentences() {
    const record = worker;
    worker = null;
    if (!record) return;
    record.sentences.length = 0;
    stopWait(record);
    if (activeTimeline?.queue === record) {
      invalidateTimeline();
      activeTimeline = null;
      timeline.cancel(record.instance);
    }
    const anotherTimeline = activeTimeline?.instance === record.instance;
    if (!anotherTimeline && ownsSequence(record)
      && (speaker() !== record.instance || (!tagActive() && !userReplyActive()))) release(record.instance);
  }

  async function runTimeline(instance, reactions, queue = null) {
    if (disposed || !instance?.vrm || !reactions?.length) return;
    const record = { instance, model: instance.vrm, sequence: sequenceGeneration(instance), queue, epoch: ++epoch };
    activeTimeline = record;
    try {
      return await timeline.run(instance, reactions, {
        isCurrent: () => !disposed && record.epoch === epoch && ownsSequence(record) && (!queue || live(queue)),
        isActive: tagActive, elapsedMs,
      });
    } finally {
      if (activeTimeline === record) activeTimeline = null;
    }
  }

  async function process(record) {
    try {
      if (!live(record)) return;
      claim(record.instance);
      while (live(record) && record.sentences.length) {
        const sentence = record.sentences.shift();
        let waited = 0;
        while (!read().duration && waited < 8000 && live(record)) {
          if (!await wait(record, 50)) return;
          waited += 50;
        }
        // Reset/replacement can finish a wait; it cannot authorize stale work.
        if (!live(record)) return;
        const reactions = plan(sentence, read().duration);
        if (reactions.length) {
          onTimeline(reactions.length);
          await runTimeline(record.instance, reactions, record);
        } else {
          const words = sentence.replace(/\([^)]*\)/g, '').trim().split(/\s+/).length;
          if (!await wait(record, words / 160 * 60000)) return;
        }
      }
    } finally {
      if (worker === record) {
        worker = null;
        record.sentences.length = 0;
        stopWait(record);
        if (!disposed && ownsSequence(record) && !tagActive() && !userReplyActive()) release(record.instance);
      }
    }
  }

  function observe(operation) {
    // Fire-and-forget callers still have a rejection observer. Awaiting callers
    // retain the original rejection, while a failed queue cannot remain busy.
    void operation.catch(error => { try { onError(error); } catch { /* Diagnostics must not reject again. */ } });
    return operation;
  }

  function enqueue(text) {
    if (disposed || read().local) return;
    const instance = speaker();
    if (!instance?.vrm || published(instance.id) !== instance) return;
    if (worker && (worker.instance !== instance || !live(worker))) clearSentences();
    if (worker) {
      worker.sentences.push(text);
      return;
    }
    const record = { instance, model: instance.vrm, sequence: sequenceGeneration(instance), sentences: [text], waiter: null };
    worker = record;
    observe(process(record));
  }

  function play(reactions) { return observe(runTimeline(speaker(), reactions)); }

  function cancel() {
    clearSentences();
    invalidateTimeline();
    activeTimeline = null;
    timeline.cancel();
  }

  function forget(instance) {
    if (worker?.instance === instance) clearSentences();
    if (activeTimeline?.instance === instance) {
      invalidateTimeline();
      activeTimeline = null;
      timeline.cancel(instance);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancel();
  }

  return { enqueue, play, clearSentences, invalidateTimeline, cancel, forget, dispose,
    get running() { return worker !== null; } };
}
