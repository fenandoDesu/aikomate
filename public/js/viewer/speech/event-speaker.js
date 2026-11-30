/** Preserve protocol alias precedence, then normalize the selected value once. */
export function getSpeechEventSpeakerId(data) {
  return String(
    data?.avatar_id ||
      data?.avatarId ||
      data?.speaker_id ||
      data?.speakerId ||
      "",
  ).trim();
}
