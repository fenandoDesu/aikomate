import { getSpeechEventSpeakerId } from './event-speaker.js';
const DEFERRABLE = new Set(['start_speech', 'speech_sentence', 'sentence_chunk', 'sentence_audio_chunk_meta',
  'sentence_audio_end', 'update_phonemes', 'end_speech', 'speech_playback_end']);
const OUTPUT = new Set([...DEFERRABLE, 'speech_audio_playing']);
const ORDER = { start_speech: 0, update_phonemes: 1, speech_sentence: 2, sentence_chunk: 3,
  sentence_audio_chunk_meta: 4, sentence_audio_end: 5, speech_playback_end: 90, end_speech: 100 };

/** Queue speech behind posture/activity holds; completions own an exact actor and queue generation. */
export function createSpeechEventGate({ getContext, getInstance, wakeRest, dispatch, discard,
  log = () => {}, onError = error => console.warn('[speech-gate]', error) }) {
  let queue = [], generation = 0, waits = new WeakMap(), disposed = false;

  function watch(instance, state, promise, rest = false) {
    const previous = waits.get(state);
    if (previous?.promise === promise && previous.generation === generation) return;
    const record = { promise, generation, runtime: instance.runtime, model: instance.vrm };
    waits.set(state, record);
    const owns = () => !disposed && generation === record.generation && waits.get(state) === record
      && getInstance(instance.id) === instance && instance.runtime === record.runtime && instance.vrm === record.model
      && (!rest || instance.runtime.autonomousRest === state);
    Promise.resolve(promise).then(() => {
      if (!owns()) return;
      waits.delete(state); flush();
    }, error => {
      if (!owns()) return;
      waits.delete(state); onError(error);
      // Keep the queue for a later posture/greeting release; failed wake must not spin retries.
    });
  }

  function defer(data, context) {
    const id = getSpeechEventSpeakerId(data) || String(context.performerId || context.primaryId || '').trim();
    const instance = id ? getInstance(id) : null, runtime = instance?.runtime;
    const posture = runtime?.seatLowering ? runtime.seatLoweringPromise : runtime?.consumableStandUpPromise;
    if (posture) { watch(instance, runtime, posture); return true; }
    const rest = runtime?.autonomousRest;
    if (rest?.phase && rest.phase !== 'idle') {
      // Wake once for this state/generation, including while a previous wake is pending.
      const previous = waits.get(rest);
      if (!previous || previous.generation !== generation) {
        try { watch(instance, rest, wakeRest(instance), true); }
        catch (error) { onError(error); }
      }
      return true;
    }
    if (context.consuming) {
      const speaker = getSpeechEventSpeakerId(data), recipient = String(context.recipientId || '').trim();
      if (recipient && speaker && speaker !== recipient) return false;
      const performer = String(context.performerId || '').trim();
      if (recipient && performer && performer !== recipient) return false;
      return true;
    }
    if (context.userPriority) return false;
    return context.greetingDeferred;
  }

  function handle(data) {
    if (disposed) return;
    const eventType = data?.event || data?.type, context = getContext();
    if (eventType === 'speech_discarded') {
      const reason = String(data?.reason || '').toLowerCase();
      const force = /cancel|interrupt|user_message|user_turn|user_mic|mic_active|user_speaking|client_cancel|force/.test(reason);
      if (context.replyActive && !force) {
        log('ignored speech_discarded during playback', { reason: data?.reason || null }); return;
      }
      discard(); return;
    }
    if (context.userPriority && OUTPUT.has(eventType) && (data?.proactive || context.micRecording)) {
      log('discarded', { eventType, proactive: Boolean(data?.proactive) }); return;
    }
    if (DEFERRABLE.has(eventType) && defer(data, context)) {
      queue.push({ eventType, data }); log('deferred', { eventType }); return;
    }
    dispatch(eventType, data);
  }

  function flush() {
    if (disposed || !queue.length) return;
    const version = generation;
    const pending = queue.sort((a, b) => (ORDER[a.eventType] ?? 50) - (ORDER[b.eventType] ?? 50));
    queue = [];
    for (const { data } of pending) {
      if (disposed || generation !== version) break;
      handle(data);
    }
  }
  function clear() { queue = []; generation++; waits = new WeakMap(); }
  return { handle, flush, clear, hasPending: () => queue.length > 0,
    dispose() { clear(); disposed = true; } };
}
