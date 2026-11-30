export const VOICE_REACTION_EVENT = "aikomate:voice-reaction";
export const VOICE_THINKING_REACTION_EVENT = "aikomate:voice-thinking-reaction";

export const THINKING_REACTION_INSTRUCTIONS = [
  { reactionType: "reflecting", duration: null },
];

export const VISION_CAPTURE_REACTION_INSTRUCTIONS = [
  { reactionType: "photo", duration: 1500 },
  { reactionType: "reflecting", duration: null },
];

export const PROACTIVE_THINKING_REACTION_INSTRUCTIONS = [
  { reactionType: "reflecting", duration: null },
];

/**
 * @param {string} reactionType
 * @param {{ avatarId?: string }} [detail]
 */
export function dispatchVoiceReaction(reactionType, detail = {}) {
  if (!reactionType) return;
  const payload = { reactionType: String(reactionType) };
  const avatarId = String(detail?.avatarId || detail?.avatar_id || "").trim();
  if (avatarId) payload.avatarId = avatarId;
  document.dispatchEvent(new CustomEvent(VOICE_REACTION_EVENT, {
    detail: payload,
  }));
}

export function dispatchThinkingReaction(detail = null) {
  document.dispatchEvent(new CustomEvent(VOICE_THINKING_REACTION_EVENT, {
    detail: detail && typeof detail === "object" ? detail : undefined,
  }));
}

export function dispatchProactiveThinkingReaction(avatarId = null) {
  const detail = {
    instructions: PROACTIVE_THINKING_REACTION_INSTRUCTIONS,
  };
  const resolved = String(
    avatarId
    || (typeof window !== "undefined" && window.__getPrimaryAvatarId?.())
    || "",
  ).trim();
  if (resolved) detail.avatarId = resolved;
  document.dispatchEvent(new CustomEvent(VOICE_THINKING_REACTION_EVENT, {
    detail,
  }));
}
