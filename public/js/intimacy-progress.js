/** Local-mode intimacy progress (petProgress / level) shared by viewer + compose UI. */

import { detectMentions } from "./local-ui/mention-detect.js";

export const MESSAGE_INTIMACY_STEPS = 1;

export function petsRequiredForIntimacy(level) {
  return 5 + Math.max(1, Number(level) || 1) * 7;
}

function isLocalAiMode(general) {
  return String(general?.aiMode || "cloud").toLowerCase() === "local";
}

function isSubstantiveUserMessage(text) {
  const raw = String(text || "").trim();
  if (raw.length < 8) return false;
  const words = raw.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length <= 4 && /^(hi|hey|hello|yo|sup|hiya|howdy)\b/.test(words[0] || "")) {
    return false;
  }
  return true;
}

export function computeIntimacyAfterProgress(entry, steps = 1) {
  const delta = Math.max(1, Math.round(Number(steps) || 1));
  let level = Math.max(1, Math.round(Number(entry?.intimacy) || 2));
  let progress = Math.max(0, Math.round(Number(entry?.petProgress) || 0));
  progress += delta;
  let required = petsRequiredForIntimacy(level);
  while (progress >= required) {
    level += 1;
    progress -= required;
    required = petsRequiredForIntimacy(level);
  }
  return { intimacy: level, petProgress: progress };
}

/**
 * @param {string} avatarId
 * @param {{ steps?: number, general?: object }} [opts]
 * @returns {Promise<{ avatarId: string, intimacy: number, petProgress: number } | null>}
 */
export async function bumpIntimacyProgressForAvatar(avatarId, opts = {}) {
  const id = String(avatarId || "").trim();
  if (!id) return null;

  const general = opts.general || (await window.electronAPI?.getGeneralConfig?.()) || {};
  if (opts.localOnly && !isLocalAiMode(general)) return null;

  const avatars = Array.isArray(general.avatars) ? general.avatars : [];
  const entry = avatars.find((a) => a?.id === id);
  if (!entry) return null;

  const next = computeIntimacyAfterProgress(entry, opts.steps ?? 1);
  await window.electronAPI?.updateGeneralConfig?.({
    intimacy: next.intimacy,
    petProgress: next.petProgress,
    intimacyAvatarId: id,
  });

  document.dispatchEvent(
    new CustomEvent("aikomate:intimacy-progress", {
      detail: { avatarId: id, ...next },
    }),
  );

  return { avatarId: id, ...next };
}

/**
 * Reward sending a user message in local AI mode (smaller than spamming pets).
 * @param {{ text?: string, avatarIds?: string[], general?: object, steps?: number }} opts
 */
export async function bumpLocalIntimacyForUserMessage(opts = {}) {
  const text = String(opts.text || "").trim();
  if (!isSubstantiveUserMessage(text)) return null;

  const general = opts.general || (await window.electronAPI?.getGeneralConfig?.()) || {};
  if (!isLocalAiMode(general)) return null;

  const ids = [...new Set((opts.avatarIds || []).map((x) => String(x || "").trim()).filter(Boolean))];
  if (!ids.length) {
    const fallback = String(general.focusedAvatarId || "").trim();
    if (fallback) ids.push(fallback);
  }
  if (!ids.length) return null;

  const steps = opts.steps ?? MESSAGE_INTIMACY_STEPS;
  let last = null;
  for (const avatarId of ids) {
    last = await bumpIntimacyProgressForAvatar(avatarId, { steps, general });
  }
  return last;
}

export function collectLocalIntimacyAvatarIds(text, general, addressedAvatarId, avatarsList = []) {
  const avatars = (avatarsList.length ? avatarsList : [])
    .filter((a) => a?.id)
    .map((a) => ({ id: a.id, name: a.name }));
  const mentions = detectMentions(String(text || ""), avatars);
  return [...new Set(
    [addressedAvatarId, general?.focusedAvatarId, ...(mentions.mentionedIds || [])]
      .map((id) => String(id || "").trim())
      .filter(Boolean),
  )];
}

/**
 * @param {string} text
 * @param {object} general
 * @param {string} addressedAvatarId
 * @param {object[]} [avatarsList]
 */
export async function rewardLocalMessageIntimacy(text, general, addressedAvatarId, avatarsList = []) {
  if (String(general?.aiMode || "cloud").toLowerCase() !== "local") return null;
  const avatarIds = collectLocalIntimacyAvatarIds(text, general, addressedAvatarId, avatarsList);
  if (!avatarIds.length) return null;
  return bumpLocalIntimacyForUserMessage({ text, avatarIds, general });
}
