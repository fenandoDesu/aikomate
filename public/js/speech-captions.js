import {
  applyRoomAnchoredPosition,
  clientPointToRoomAnchor,
  clampRoomAnchor,
  subscribeRoomOverlayLayout,
} from "./room-overlay-anchor.js";
import {
  buildSettingsPatch,
  saveGeneralConfigPatch,
} from "./local-ui/config.js";

const FALLBACK_CHAR_DELAY_MS = 58;
const MIN_CHAR_DELAY_MS = 28;
const MAX_CHAR_DELAY_MS = 110;
const HOLD_AFTER_MS = 5000;
const FADE_MS = 450;
const DEFAULT_ANCHOR = { x: 0.5, y: 0.72 };
const DEFAULT_SCALE = 1;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.5;
const LAYOUT_SAVE_DEBOUNCE_MS = 350;

let enabled = false;
let sessionActive = false;
let audioPlaying = false;
let turnEnding = false;
let playbackEnded = false;
let rootEl = null;
let textEl = null;
let targetText = "";
let lastAppended = "";
let displayedLength = 0;
let typewriterTimer = null;
let hideTimer = null;
let charDelayMs = FALLBACK_CHAR_DELAY_MS;
let estimatedTotalChars = 0;
let speechStartMs = 0;
let totalAudioDurationMs = 0;
let replyTextHint = "";
let lastAudioEndedAtMs = 0;
let layoutAnchor = { ...DEFAULT_ANCHOR };
let layoutScale = DEFAULT_SCALE;
let layoutSaveTimer = null;
let dragging = false;
let dragPointerId = null;
let dragMoved = false;
let unsubscribeLayout = null;

function cleanCaptionText(text) {
  return String(text || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCaption(text) {
  return cleanCaptionText(text).toLowerCase();
}

function shouldSkipCaptionSentence(cleaned) {
  if (!cleaned) return true;
  if (!targetText) return false;
  const normTarget = normalizeCaption(targetText);
  const normNext = normalizeCaption(cleaned);
  if (!normNext) return true;
  if (normTarget === normNext) return true;
  return normTarget.endsWith(` ${normNext}`);
}

function shouldReplaceWithLongerSentence(cleaned) {
  if (!targetText || !cleaned) return false;
  const normTarget = normalizeCaption(targetText);
  const normNext = normalizeCaption(cleaned);
  if (normNext.length <= normTarget.length) return false;
  return normNext.startsWith(`${normTarget} `);
}

function normalizeLayoutScale(value) {
  const next = Number(value);
  if (!Number.isFinite(next)) return DEFAULT_SCALE;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
}

function applyCaptionLayout() {
  if (!rootEl) return;
  applyRoomAnchoredPosition(rootEl, {
    roomX: layoutAnchor.x,
    roomY: layoutAnchor.y,
    anchorX: 0.5,
    anchorY: 0.5,
  });
  rootEl.style.setProperty("--aikomate-caption-scale", String(layoutScale));
}

function scheduleLayoutSave() {
  if (layoutSaveTimer) clearTimeout(layoutSaveTimer);
  layoutSaveTimer = window.setTimeout(() => {
    layoutSaveTimer = null;
    saveGeneralConfigPatch(buildSettingsPatch({
      speechCaptionsX: layoutAnchor.x,
      speechCaptionsY: layoutAnchor.y,
      speechCaptionsScale: layoutScale,
    }));
  }, LAYOUT_SAVE_DEBOUNCE_MS);
}

function stopCaptionDrag() {
  dragging = false;
  dragPointerId = null;
  rootEl?.classList.remove("is-dragging");
  document.removeEventListener("pointermove", onCaptionPointerMove);
  document.removeEventListener("pointerup", onCaptionPointerUp);
  document.removeEventListener("pointercancel", onCaptionPointerUp);
}

function onCaptionPointerMove(event) {
  if (!dragging || event.pointerId !== dragPointerId) return;
  dragMoved = true;
  layoutAnchor = clientPointToRoomAnchor(event.clientX, event.clientY);
  applyCaptionLayout();
}

function onCaptionPointerUp(event) {
  if (event.pointerId !== dragPointerId) return;
  stopCaptionDrag();
  if (dragMoved) scheduleLayoutSave();
  dragMoved = false;
}

function onCaptionPointerDown(event) {
  if (!enabled || !rootEl || rootEl.classList.contains("hidden")) return;
  if (event.button !== 0) return;
  dragging = true;
  dragMoved = false;
  dragPointerId = event.pointerId;
  rootEl.classList.add("is-dragging");
  rootEl.setPointerCapture?.(event.pointerId);
  document.addEventListener("pointermove", onCaptionPointerMove);
  document.addEventListener("pointerup", onCaptionPointerUp);
  document.addEventListener("pointercancel", onCaptionPointerUp);
  event.preventDefault();
  event.stopPropagation();
}

function ensureDom() {
  if (rootEl) return;
  rootEl = document.createElement("div");
  rootEl.className = "aikomate-speech-captions hidden";
  rootEl.setAttribute("aria-live", "polite");
  rootEl.setAttribute("aria-atomic", "true");

  const dragHandle = document.createElement("div");
  dragHandle.className = "aikomate-speech-captions__drag-handle";
  dragHandle.title = "Drag to reposition captions";
  dragHandle.setAttribute("aria-hidden", "true");

  textEl = document.createElement("p");
  textEl.className = "aikomate-speech-captions__text";
  rootEl.appendChild(dragHandle);
  rootEl.appendChild(textEl);
  dragHandle.addEventListener("pointerdown", onCaptionPointerDown);
  document.body.appendChild(rootEl);
  applyCaptionLayout();
}

function clearTypewriter() {
  if (typewriterTimer) {
    clearTimeout(typewriterTimer);
    typewriterTimer = null;
  }
}

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function clearTimers() {
  clearTypewriter();
  clearHideTimer();
}

function hideCaptions({ immediate = false } = {}) {
  clearTimers();
  stopCaptionDrag();
  if (!rootEl) return;
  rootEl.classList.remove("is-visible");
  if (immediate) {
    rootEl.classList.add("hidden");
    if (textEl) textEl.textContent = "";
    return;
  }
  hideTimer = window.setTimeout(() => {
    rootEl.classList.add("hidden");
    if (textEl) textEl.textContent = "";
    hideTimer = null;
  }, FADE_MS);
}

function resetTurnState() {
  clearTimers();
  targetText = "";
  lastAppended = "";
  displayedLength = 0;
  estimatedTotalChars = 0;
  totalAudioDurationMs = 0;
  replyTextHint = "";
  charDelayMs = FALLBACK_CHAR_DELAY_MS;
  speechStartMs = performance.now();
  lastAudioEndedAtMs = 0;
  audioPlaying = false;
  turnEnding = false;
  playbackEnded = false;
  if (textEl) textEl.textContent = "";
}

function refreshEstimatedTotalChars() {
  estimatedTotalChars = Math.max(
    targetText.length,
    replyTextHint.length,
    estimatedTotalChars,
    1,
  );
}

function updateCharDelay() {
  refreshEstimatedTotalChars();
  const remainingDisplayChars = Math.max(1, estimatedTotalChars - displayedLength);

  if (totalAudioDurationMs > 0) {
    const elapsed = Math.max(0, performance.now() - speechStartMs);
    const remainingMs = Math.max(0, totalAudioDurationMs - elapsed);
    let delay = remainingMs / remainingDisplayChars;

    const idealElapsedForDisplayed = estimatedTotalChars > 0
      ? (displayedLength / estimatedTotalChars) * totalAudioDurationMs
      : 0;
    const behindMs = elapsed - idealElapsedForDisplayed;
    if (behindMs > 150) {
      delay = Math.min(delay, MIN_CHAR_DELAY_MS + 6);
    }

    charDelayMs = Math.min(
      MAX_CHAR_DELAY_MS,
      Math.max(MIN_CHAR_DELAY_MS, delay),
    );
    return;
  }

  charDelayMs = FALLBACK_CHAR_DELAY_MS;
}

function revealAllText() {
  clearTypewriter();
  displayedLength = targetText.length;
  if (textEl) textEl.textContent = targetText;
}

function scheduleTypewriterStep() {
  if (!enabled) return;
  if (!audioPlaying && !turnEnding && !playbackEnded) return;

  clearTypewriter();

  if (displayedLength >= targetText.length) {
    maybeScheduleHideAfterAudio();
    return;
  }

  updateCharDelay();
  typewriterTimer = window.setTimeout(() => {
    typewriterTimer = null;
    displayedLength += 1;
    if (textEl) {
      textEl.textContent = targetText.slice(0, displayedLength);
    }
    scheduleTypewriterStep();
  }, charDelayMs);
}

function maybeScheduleHideAfterAudio() {
  if (!enabled || audioPlaying) return;
  if (!turnEnding && !playbackEnded) return;
  if (displayedLength < targetText.length) {
    scheduleTypewriterStep();
    return;
  }

  clearHideTimer();
  const endedAt = lastAudioEndedAtMs || performance.now();
  const remainingMs = Math.max(0, HOLD_AFTER_MS - (performance.now() - endedAt));
  hideTimer = window.setTimeout(() => {
    hideTimer = null;
    sessionActive = false;
    hideCaptions();
    targetText = "";
    lastAppended = "";
    displayedLength = 0;
    estimatedTotalChars = 0;
    totalAudioDurationMs = 0;
    replyTextHint = "";
    lastAudioEndedAtMs = 0;
    audioPlaying = false;
    turnEnding = false;
    playbackEnded = false;
  }, remainingMs);
}

function showOverlayIfNeeded() {
  ensureDom();
  if (!enabled) return;
  applyCaptionLayout();
  rootEl.classList.remove("hidden");
  requestAnimationFrame(() => rootEl.classList.add("is-visible"));
}

function applyReplyText(replyText) {
  const cleaned = cleanCaptionText(replyText) || replyTextHint;
  if (!cleaned) return;
  replyTextHint = cleaned;
  if (cleaned.length >= targetText.length) {
    targetText = cleaned;
    lastAppended = cleaned;
    refreshEstimatedTotalChars();
  }
}

function reconcileCaptionWithReplyHint() {
  if (!replyTextHint) return;
  const normTarget = normalizeCaption(targetText);
  const normHint = normalizeCaption(replyTextHint);
  if (!normHint) return;
  if (!normTarget || normHint.startsWith(`${normTarget} `) || normHint === normTarget) {
    if (replyTextHint.length > targetText.length) {
      targetText = replyTextHint;
      lastAppended = replyTextHint;
      refreshEstimatedTotalChars();
    }
  }
}

export function setSpeechCaptionsLayout({
  x,
  y,
  scale,
} = {}) {
  layoutAnchor = clampRoomAnchor(
    x ?? layoutAnchor.x ?? DEFAULT_ANCHOR.x,
    y ?? layoutAnchor.y ?? DEFAULT_ANCHOR.y,
  );
  if (scale !== undefined) {
    layoutScale = normalizeLayoutScale(scale);
  }
  applyCaptionLayout();
}

export function resetSpeechCaptionsLayout({ persist = true } = {}) {
  layoutAnchor = { ...DEFAULT_ANCHOR };
  layoutScale = DEFAULT_SCALE;
  applyCaptionLayout();
  if (persist) {
    saveGeneralConfigPatch(buildSettingsPatch({
      speechCaptionsX: layoutAnchor.x,
      speechCaptionsY: layoutAnchor.y,
      speechCaptionsScale: layoutScale,
    }));
  }
}

export function setSpeechCaptionsEnabled(value) {
  enabled = Boolean(value);
  if (!enabled) {
    sessionActive = false;
    hideCaptions({ immediate: true });
    resetTurnState();
  }
}

export function onSpeechCaptionsStart({ audioDuration = 0, replyText = "" } = {}) {
  if (!enabled) return;
  resetTurnState();
  sessionActive = true;
  replyTextHint = cleanCaptionText(replyText);
  totalAudioDurationMs = Math.max(0, Number(audioDuration) * 1000);
  refreshEstimatedTotalChars();
  showOverlayIfNeeded();
}

export function onSpeechCaptionsUpdateDuration(audioDuration = 0) {
  if (!enabled || !sessionActive) return;
  const nextMs = Math.max(0, Number(audioDuration) * 1000);
  if (nextMs > totalAudioDurationMs) {
    totalAudioDurationMs = nextMs;
    if (displayedLength < targetText.length) {
      scheduleTypewriterStep();
    }
  }
}

export function onSpeechCaptionsSentence(rawText) {
  if (!enabled) return;
  const cleaned = cleanCaptionText(rawText);
  if (!cleaned) return;
  if (!sessionActive && !turnEnding && !playbackEnded) return;

  sessionActive = true;
  clearHideTimer();
  showOverlayIfNeeded();

  if (shouldReplaceWithLongerSentence(cleaned)) {
    targetText = cleaned;
    lastAppended = cleaned;
  } else if (shouldSkipCaptionSentence(cleaned)) {
    maybeScheduleHideAfterAudio();
    return;
  } else if (targetText) {
    targetText = `${targetText} ${cleaned}`;
    lastAppended = cleaned;
  } else {
    targetText = cleaned;
    lastAppended = cleaned;
  }

  refreshEstimatedTotalChars();
  if (turnEnding || playbackEnded) {
    revealAllText();
    maybeScheduleHideAfterAudio();
    return;
  }
  scheduleTypewriterStep();
}

export function onSpeechCaptionsAudioPlaying(playing) {
  if (!enabled) return;
  const nextPlaying = Boolean(playing);
  const wasPlaying = audioPlaying;
  audioPlaying = nextPlaying;
  if (nextPlaying) {
    clearHideTimer();
    lastAudioEndedAtMs = 0;
    if (!wasPlaying) {
      speechStartMs = performance.now();
      reconcileCaptionWithReplyHint();
      if (targetText && displayedLength < targetText.length) {
        scheduleTypewriterStep();
      }
    }
    return;
  }
  lastAudioEndedAtMs = performance.now();
  maybeScheduleHideAfterAudio();
}

export function onSpeechCaptionsEnd({ replyText = "" } = {}) {
  if (!enabled) return;
  turnEnding = true;
  sessionActive = true;
  audioPlaying = false;
  applyReplyText(replyText);
  if (!targetText) {
    hideCaptions();
    sessionActive = false;
    resetTurnState();
    return;
  }
  showOverlayIfNeeded();
  if (!lastAudioEndedAtMs) {
    lastAudioEndedAtMs = performance.now();
  }
  revealAllText();
  maybeScheduleHideAfterAudio();
}

export function onSpeechCaptionsPlaybackEnd() {
  if (!enabled) return;
  playbackEnded = true;
  audioPlaying = false;
  if (!lastAudioEndedAtMs) {
    lastAudioEndedAtMs = performance.now();
  }
  applyReplyText(targetText || replyTextHint);
  if (!targetText) {
    maybeScheduleHideAfterAudio();
    return;
  }
  showOverlayIfNeeded();
  revealAllText();
  maybeScheduleHideAfterAudio();
}

export function stopSpeechCaptions() {
  sessionActive = false;
  hideCaptions({ immediate: true });
  resetTurnState();
}

export function initSpeechCaptions() {
  ensureDom();
  if (!unsubscribeLayout) {
    unsubscribeLayout = subscribeRoomOverlayLayout(() => {
      applyCaptionLayout();
    });
  }
}
