const phonemesOf = data => Array.isArray(data?.phonemes) ? structuredClone(data.phonemes) : [];

/** Joins sentence/chunk phonemes in wire order; audio playback belongs to the backend. */
export function createSentenceSpeechStream({ onUpdate, retainedSentences = 2 }) {
  let activeOrder = 0, generation = 0;
  const sentences = new Map();
  function current() {
    if (!sentences.has(activeOrder)) sentences.set(activeOrder, { pending: null, fallback: [], chunks: new Map(), nextIndex: 0 });
    return sentences.get(activeOrder);
  }
  function publish() {
    const merged = [];
    for (const [, sentence] of [...sentences].sort((a, b) => a[0] - b[0])) {
      if (sentence.chunks.size) {
        for (const [, phonemes] of [...sentence.chunks].sort((a, b) => a[0] - b[0])) merged.push(...phonemes);
      } else {
        // Chunk metadata for another sentence must not suppress this sentence's fallback.
        merged.push(...sentence.fallback);
      }
    }
    // A start_speech event may already supply a complete playback timeline.
    // Metadata-free audio must not erase it with an empty assembled snapshot.
    if (merged.length) onUpdate(structuredClone(merged));
  }
  function consumeBinary(expectedGeneration = generation) {
    if (expectedGeneration !== generation) return;
    const sentence = current(), meta = sentence.pending;
    sentence.pending = null;
    const index = Number.isInteger(meta?.audio_chunk_index) && meta.audio_chunk_index >= 0
      ? meta.audio_chunk_index : sentence.nextIndex;
    sentence.nextIndex = Math.max(sentence.nextIndex, index + 1);
    // Every binary frame consumes its own metadata, including an absent/empty slice.
    sentence.chunks.set(index, phonemesOf(meta));
    publish();
  }
  return {
    reset() { generation++; activeOrder = 0; sentences.clear(); },
    cacheFallback(data) { current().fallback = phonemesOf(data); publish(); },
    consumeMeta(data) { current().pending = data ? structuredClone(data) : null; },
    consumeBinary,
    finishSentence() {
      activeOrder++;
      for (const order of sentences.keys()) if (order < activeOrder - retainedSentences) sentences.delete(order);
    },
    get generation() { return generation; },
    get sentenceCount() { return sentences.size; },
  };
}
