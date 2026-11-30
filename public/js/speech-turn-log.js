const VALID_CATEGORIES = new Set([
  "lifecycle",
  "gating",
  "caption",
  "reaction",
  "lipsync",
  "segment",
]);

function isDebugEnabled() {
  try {
    return localStorage.getItem("AIKOMATE_SPEECH_DEBUG") === "1";
  } catch {
    return false;
  }
}

export function speechTurnLog(category, message, detail = undefined) {
  if (!isDebugEnabled()) return;
  const tag = VALID_CATEGORIES.has(category) ? category : "lifecycle";
  if (detail !== undefined) {
    console.log(`[speech-turn:${tag}]`, message, detail);
    return;
  }
  console.log(`[speech-turn:${tag}]`, message);
}
