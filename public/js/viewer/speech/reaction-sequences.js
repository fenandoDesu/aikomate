const PRIORITY = { speech: 4, mic: 5, turn: 3, python: 3 };

export function normalizeReactionSteps(instructions) {
  if (!Array.isArray(instructions)) return [];
  return instructions.flatMap(step => {
    if (!step || typeof step !== 'object') return [];
    let type = String(step.reactionType || step.type || '').trim();
    if (!type) return [];
    if (type.toLowerCase() === 'thinking' || type.toLowerCase() === 'reflecting') type = 'reflecting';
    const duration = Number(step.duration ?? 0);
    return [{ ...step, reactionType: type, duration: Number.isFinite(duration) ? duration : 0 }];
  });
}

/** Timed and thinking reactions own an exact actor/model/runtime across every wait. */
export function createReactionSequences({ getPublishedInstance, withInstance, readState,
  prepare, setSource, setEmotion, releaseStale, releaseHeld, releaseNeutral, awaitingReply,
  now = () => performance.now(), setTimer = setTimeout, clearTimer = clearTimeout,
  pollMs = 250, log = () => {} }) {
  const active = new Map(), generations = new Map();
  let disposed = false;
  function generation(instance) {
    if (disposed) return -1;
    if (!instance) return 0;
    if (!generations.has(instance)) generations.set(instance, 0);
    return generations.get(instance);
  }
  function cancel(instance = null) {
    const targets = instance ? [instance] : [...new Set([...generations.keys(), ...active.keys()])];
    for (const target of targets) {
      generations.set(target, generation(target) + 1);
      const record = active.get(target); active.delete(target);
      if (record?.waiter) {
        clearTimer(record.waiter.id); record.waiter.resolve(false); record.waiter = null;
      }
    }
  }
  function live(record) {
    return !disposed && active.get(record.instance) === record
      && getPublishedInstance(record.instance.id) === record.instance
      && record.instance.vrm === record.model && record.instance.runtime === record.runtime
      && generation(record.instance) === record.generation;
  }
  const bound = (record, callback) => live(record) ? withInstance(record.instance, callback) : undefined;
  function wait(record, delay) {
    if (!live(record)) return Promise.resolve(false);
    return new Promise(resolve => {
      const waiter = record.waiter = { id: null, resolve };
      waiter.id = setTimer(() => {
        if (record.waiter !== waiter) return;
        record.waiter = null; resolve(live(record));
      }, delay);
    });
  }
  async function hold(record, step, thinking) {
    const deadline = now() + step.duration;
    while (live(record)) {
      if (thinking) {
        if (!bound(record, awaitingReply)) return true;
      } else {
        if (now() >= deadline) return true;
        const state = bound(record, readState);
        if (!state || state.speechTags || state.userSpeech) return true;
      }
      if (!await wait(record, thinking ? pollMs : Math.min(pollMs, Math.max(0, deadline - now())))) return false;
    }
    return false;
  }
  async function run(instance, instructions, source = 'python') {
    const steps = normalizeReactionSteps(instructions);
    if (disposed || !steps.length || !instance?.vrm || !instance.runtime || getPublishedInstance(instance.id) !== instance) return;
    const state = withInstance(instance, readState);
    if (state.micRecording && source !== 'mic') { log('ignored non-mic reaction during recording', source); return; }
    if (state.userSpeech && source !== 'speech') {
      if (steps.some(step => step.reactionType === 'neutral')) withInstance(instance, releaseStale);
      log('ignored non-speech reaction during playback', source); return;
    }
    const selected = steps.filter(step => step.reactionType !== 'neutral' || step.duration > 0 || state.emotion !== 'neutral');
    if (!selected.length) {
      if (state.userSpeech) withInstance(instance, releaseStale);
      else if (state.source || state.reacting) withInstance(instance, releaseHeld);
      return;
    }
    const staleMic = state.source === 'mic' && !state.micRecording && ['turn', 'python', 'speech'].includes(source);
    if (state.source && state.source !== source && (PRIORITY[source] ?? 0) < (PRIORITY[state.source] ?? 0) && !staleMic) return;
    cancel(instance);
    const record = { instance, model: instance.vrm, runtime: instance.runtime, generation: generation(instance), waiter: null };
    active.set(instance, record);
    try {
      bound(record, () => { setSource(source); prepare(instance, source); });
      for (const step of selected) {
        if (!live(record)) return;
        const before = bound(record, readState);
        if (before.tutorialBlocked && ['walking', 'running'].includes(step.reactionType)) continue;
        bound(record, () => setEmotion(step.reactionType));
        log('reaction', source, step.reactionType);
        const thinking = step.reactionType === 'reflecting' && ['turn', 'python'].includes(source);
        if (step.duration > 0 || thinking) {
          if (!await hold(record, step, thinking)) return;
          const after = bound(record, readState);
          if (!after || after.speechTags || after.userSpeech || after.localAudio) return;
          bound(record, () => setEmotion('neutral'));
        } else if (step.reactionType === 'neutral') bound(record, releaseNeutral);
      }
      if (bound(record, readState)?.emotion === 'neutral') bound(record, () => setSource(null));
    } finally {
      if (active.get(instance) === record) active.delete(instance);
      if (record.waiter) { clearTimer(record.waiter.id); record.waiter.resolve(false); record.waiter = null; }
    }
  }
  return { run, cancel, generation, forget(instance) { cancel(instance); generations.delete(instance); },
    dispose() { cancel(); disposed = true; generations.clear(); } };
}
