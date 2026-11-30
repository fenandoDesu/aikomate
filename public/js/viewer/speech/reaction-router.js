import { getSpeechEventSpeakerId } from './event-speaker.js';
import { normalizeReactionSteps } from './reaction-sequences.js';

/** Route thoughts without stealing the performer; other reactions retain their explicit target. */
export function createReactionRouter({ getContext, getInstance, ensurePerformer, trackBackground,
  noteThinking, play, onError = error => console.warn('[reaction]', error) }) {
  function start(instance, instructions, source) {
    try { Promise.resolve(play(instance, instructions, source)).catch(onError); }
    catch (error) { onError(error); }
  }
  return function route(data) {
    const context = getContext();
    if (context.micRecording || (context.userPriority && data?.proactive)) return;
    const id = getSpeechEventSpeakerId(data);
    const instructions = normalizeReactionSteps(data?.instructions);
    if (!instructions.length) return;
    const thinking = data?.source === 'turn' || instructions.some(step => step.reactionType === 'reflecting');
    if (thinking) {
      const targetId = id || String(context.performerId || '').trim(), target = targetId ? getInstance(targetId) : null;
      if (!target?.vrm) return;
      if (targetId !== context.performerId) trackBackground(targetId);
      noteThinking(targetId);
      start(target, instructions, data?.source || 'turn');
      return;
    }
    const anotherSpeaking = context.performerId && id && id !== context.performerId && context.speaking;
    if (!anotherSpeaking) ensurePerformer(data);
    const target = id ? getInstance(id) : null;
    start(target?.vrm ? target : null, instructions, data?.source || 'python');
  };
}
