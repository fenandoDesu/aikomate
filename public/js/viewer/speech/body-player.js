/** Mutable diagnostic state belongs to an avatar, never to the active binding. */
export function createSpeechBodyState() {
  return { emotion: null, phase: 'idle', talkFile: null, generation: 0 };
}

/** Play reaction sequences and talking loops against an exact instance/playback token. */
export function createSpeechBodyPlayer({
  getPublishedInstance, isSpeechActive, getPlaybackToken, hasAction, isSeatAction,
  play, stop, resolveReaction, talkingFiles, chooseWithoutRepeat,
}) {
  const records = new WeakMap();
  const active = new Set();
  let disposed = false;
  const stateOf = instance => instance?.runtime
    ? (instance.runtime.speechVrmaState ||= createSpeechBodyState()) : null;
  const published = instance => instance?.vrm && getPublishedInstance(instance.id) === instance;
  const advanceGeneration = state => {
    state.generation = (Number.isFinite(state.generation) ? state.generation : 0) + 1;
    return state.generation;
  };

  function drop(record) {
    if (records.get(record.instance) === record) records.delete(record.instance);
    active.delete(record);
  }

  function live(record) {
    return !disposed && records.get(record.instance) === record && published(record.instance)
      && record.instance.vrm === record.model && stateOf(record.instance) === record.state
      && record.state.generation === record.generation && isSpeechActive(record.instance);
  }

  function reset(instance, { stop: stopPlayback = false } = {}) {
    const state = stateOf(instance);
    if (!state) return;
    const record = records.get(instance);
    if (record) drop(record);
    const generation = advanceGeneration(state);
    Object.assign(state, createSpeechBodyState(), { generation });
    if (stopPlayback && published(instance) && hasAction(instance) && !isSeatAction(instance)) stop(instance);
  }

  function invalidateEmotion(instance) {
    const state = stateOf(instance);
    if (!state) return;
    const record = records.get(instance);
    if (record) drop(record);
    advanceGeneration(state);
    state.emotion = null;
  }

  function issue(record, file, mode, onFinished) {
    const request = { token: null, loading: true, requesting: true, finishedEarly: false };
    record.request = request;
    const finish = () => {
      if (!live(record) || record.request !== request
        || getPlaybackToken(record.instance) !== request.token) return;
      onFinished();
    };
    try {
      request.token = play(record.instance, file, mode, {
        started: () => {
          if (live(record) && record.request === request) request.loading = false;
        },
        finished: () => {
          if (request.requesting) request.finishedEarly = true;
          else finish();
        },
      });
      request.requesting = false;
      if (request.finishedEarly) finish();
    } catch (error) {
      if (live(record)) reset(record.instance);
      throw error;
    }
  }

  function talkingLoop(record, preferred) {
    if (!live(record)) return;
    const next = preferred || chooseWithoutRepeat(talkingFiles, record.state.talkFile) || talkingFiles[0];
    if (!next) { reset(record.instance); return; }
    record.state.talkFile = next;
    record.state.phase = 'talking';
    // A loop's finish callback means loading/clip creation failed. Retire the
    // request so the next body tick can retry instead of deduplicating it forever.
    issue(record, next, 'loop', () => reset(record.instance));
  }

  function ensure(instance, emotion) {
    if (disposed || !published(instance) || !isSpeechActive(instance)) return false;
    const state = stateOf(instance);
    if (!state) return false;
    const normalized = String(emotion || 'talkative').trim().toLowerCase();
    const previous = records.get(instance);
    if (previous && live(previous) && state.emotion === normalized
      && previous.request?.token === getPlaybackToken(instance)
      && (previous.request.loading || hasAction(instance))) return true;
    if (previous) drop(previous);
    const entry = resolveReaction(normalized);
    const record = { instance, model: instance.vrm, state, generation: advanceGeneration(state), request: null };
    state.emotion = normalized;
    state.phase = entry ? 'reaction' : 'talking';
    records.set(instance, record);
    active.add(record);
    try {
      stop(instance);
      if (!entry) talkingLoop(record);
      else {
        const sequence = entry.sequence ? [...entry.sequence] : [entry.file];
        const playAt = index => {
          if (!live(record)) return;
          const file = sequence[index];
          if (!file) talkingLoop(record, entry.followUp);
          else issue(record, file, 'once', () => playAt(index + 1));
        };
        playAt(0);
      }
    } catch (error) {
      if (live(record)) reset(instance);
      throw error;
    }
    return true;
  }

  function dispose() {
    for (const record of [...active]) reset(record.instance);
    disposed = true;
  }

  return { ensure, reset, invalidateEmotion, dispose,
    snapshot: instance => {
      const state = stateOf(instance), record = instance && records.get(instance);
      return state ? { ...state, pending: Boolean(record?.request?.loading) } : null;
    },
  };
}
