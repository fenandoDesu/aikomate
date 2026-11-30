export const DEFAULT_SPEECH_WPM = 160;

/** Tags consume no spoken words; their position is measured in the visible text. */
export function parseTaggedSpeech(text) {
  const source = String(text ?? '');
  const pattern = /\(([^)]+)\)|\[([^\]]+)\]/g;
  const tags = [];
  let lastIndex = 0;
  let wordIndex = 0;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const before = source.slice(lastIndex, match.index).trim();
    wordIndex += before ? before.split(/\s+/).length : 0;
    tags.push({ tag: (match[1] || match[2] || '').toLowerCase(), wordIndex });
    lastIndex = pattern.lastIndex;
  }
  return tags;
}

/** Convert text tags into audio-relative emotion spans, without starting playback. */
export function createSpeechReactionPlanner({ isKnownReaction }) {
  return function buildSpeechReactions(text, wpm = DEFAULT_SPEECH_WPM, audioDurationSeconds = 0) {
    const source = String(text ?? '');
    const tags = parseTaggedSpeech(source);
    if (!tags.length) return [];
    const words = source.replace(/\[[^\]]*\]|\([^)]+\)/g, '').trim().split(/\s+/).filter(Boolean).length || 1;
    const duration = Number(audioDurationSeconds);
    const rate = Number(wpm);
    const msPerWord = Number.isFinite(duration) && duration > 0
      ? duration * 1000 / words
      : 60000 / (Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_SPEECH_WPM);
    return tags.map((tag, index) => ({
      reactionType: isKnownReaction(tag.tag) ? tag.tag : 'talkative',
      startTime: tag.wordIndex * msPerWord,
      endTime: tags[index + 1] ? tags[index + 1].wordIndex * msPerWord : null,
    }));
  };
}
