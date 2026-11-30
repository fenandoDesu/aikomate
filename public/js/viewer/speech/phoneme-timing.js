// Punctuation adds a short mouth-rest interval to the provider's audio timeline.
const PAUSE_SECONDS = new Map([
  ['.', 0.18], ['?', 0.18], ['...', 0.28], ['[pause]', 0.25],
  ['[long pause]', 0.35], [',', 0.12], [',,', 0.16], ['-', 0.12],
]);

export function normalizeSpeechPhonemes(phonemes) {
  if (!Array.isArray(phonemes)) return [];
  return phonemes.filter(p => p && typeof p === 'object').map(p => {
    const start = Number(p.start);
    const duration = Number(p.duration);
    return {
      ...p,
      phoneme: String(p.phoneme ?? '').trim(),
      start: Number.isFinite(start) ? start : 0,
      duration: Number.isFinite(duration) ? duration : 0,
    };
  }).filter(p => p.phoneme);
}

/** Preserve provider timestamps; correct substantial audio drift after adding mouth rests. */
export function applySpeechPauses(phonemes, audioDuration = 0) {
  let delay = 0;
  let timed = [];
  for (const phoneme of normalizeSpeechPhonemes(phonemes)) {
    const pause = PAUSE_SECONDS.get(phoneme.phoneme.toLowerCase());
    if (pause !== undefined) {
      delay += pause;
    } else {
      timed.push({ ...phoneme, start: phoneme.start + delay });
    }
  }

  const last = timed[timed.length - 1];
  const end = last ? last.start + last.duration : 0;
  // Per-sentence timestamps already follow TTS audio. Leave small differences alone.
  if (audioDuration > 0 && end > 0 && Math.abs(audioDuration - end) / Math.max(end, 0.001) > 0.08) {
    const scale = audioDuration / end;
    timed = timed.map(phoneme => ({
      ...phoneme,
      start: phoneme.start * scale,
      duration: phoneme.duration * scale,
    }));
  }
  return timed;
}
