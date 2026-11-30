import { VOICE_REACTION_EVENT, VOICE_THINKING_REACTION_EVENT } from '../../voice-reaction-events.js';

/** Own user/voice priority listeners. A direct avatar drag owns rest reversal;
 * generic pointer wake must not start a competing get-up transition first.
 */
export function bindSpeechPriorityInput({ target, resetRest, wakeRest, clearDeferred,
  stop, discard, blocked, samplePointer, pick, restActive, onVoice, onThinking,
  onError = error => console.warn('[speech-priority] rest wake failed:', error) }) {
  let disposed = false;
  function wake(...options) {
    try { Promise.resolve(wakeRest(...options)).catch(error => { if (!disposed) onError(error); }); }
    catch (error) { if (!disposed) onError(error); }
  }
  function force(event) { stop({ reason: event?.detail?.reason || 'force_stop' }); }
  function userTurn() {
    resetRest();
    wake();
    clearDeferred();
    // Mic/text priority must clear greeting holds even if stopping fails.
    try {
      if (typeof stop === 'function') stop({ reason: 'user_turn_priority' });
      else discard();
    } catch { discard(); }
  }
  function pointer(event) {
    resetRest();
    if (event.button === 0 && !blocked(event)) {
      samplePointer(event);
      const avatar = pick(event), runtime = avatar?.runtime;
      if (avatar && (restActive(avatar) || runtime?.seatLowered
        || runtime?.seatLowering || runtime?.shouldSit?.isSitting)) return;
    }
    wake({ includeSleep: false });
  }
  const listeners = [
    ['aikomate:force-stop-speech', force, false],
    ['aikomate:user-turn-priority', userTurn, false],
    ['pointerdown', pointer, true],
    [VOICE_REACTION_EVENT, onVoice, false],
    [VOICE_THINKING_REACTION_EVENT, onThinking, false],
  ].map(([name, handler, capture]) => {
    const listener = event => { if (!disposed) handler(event); };
    target.addEventListener(name, listener, capture);
    return [name, listener, capture];
  });
  return { dispose() {
    if (disposed) return;
    disposed = true;
    for (const [name, listener, capture] of listeners) target.removeEventListener(name, listener, capture);
  } };
}
