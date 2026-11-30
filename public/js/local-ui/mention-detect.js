const GROUP_ADDRESS_RE =
  /\b(girls|everyone|everybody|all of you|you two|you guys|team)\b/i;

/** User beats that invite more than one character to react. */
const JOINABLE_USER_RE =
  /\b(hi|hello|hey|yo|good\s*(morning|afternoon|evening|night)|miss you|i like|i love|favorite|favourite|anime|game|music|movie|hungry|bored|what.?s up|how are you)\b/i;

/** Avatar lines that make it natural for someone else to jump in. */
const JOINABLE_AVATAR_RE =
  /\b(what about you|how about you|anyone else|do you|did you|have you|i miss|miss you|what(?:'s| is) your|favorite|favourite|personally|i think|i like|i love)\b|\?/i;

/**
 * @param {string} name
 * @returns {RegExp | null}
 */
function namePattern(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return null;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i");
}

/**
 * @param {string} text
 * @param {{ id: string, name: string }[]} avatars
 * @returns {{ mentionedIds: string[], groupAddress: boolean, hasDirectMention: boolean }}
 */
export function detectMentions(text, avatars) {
  const raw = String(text || "");
  const list = Array.isArray(avatars) ? avatars : [];
  /** @type {string[]} */
  const mentionedIds = [];

  for (const avatar of list) {
    const re = namePattern(avatar.name);
    if (re && re.test(raw)) {
      mentionedIds.push(avatar.id);
    }
  }

  const groupAddress = GROUP_ADDRESS_RE.test(raw);
  return {
    mentionedIds,
    groupAddress,
    hasDirectMention: mentionedIds.length > 0,
  };
}

/**
 * @param {string} text
 * @returns {boolean}
 */
export function looksLikeOpenQuestion(text) {
  const t = String(text || "").trim();
  if (!t) return false;
  if (/\?/.test(t)) return true;
  return /\b(what do you think|how about you|anyone|thoughts|opinions?)\b/i.test(
    t,
  );
}

/**
 * True when the moment naturally supports another avatar jumping in
 * (greetings, tastes, “I miss you”, follow-up questions, etc.).
 * @param {string} userText
 * @param {string} [lastAvatarText]
 * @returns {boolean}
 */
export function looksLikeJoinableMoment(userText, lastAvatarText = "") {
  const user = String(userText || "").trim();
  const last = String(lastAvatarText || "").trim();
  if (JOINABLE_USER_RE.test(user)) return true;
  if (JOINABLE_AVATAR_RE.test(last)) return true;
  // Short casual user lines in a group scene are usually joinable.
  if (user && user.split(/\s+/).length <= 12) return true;
  return false;
}
