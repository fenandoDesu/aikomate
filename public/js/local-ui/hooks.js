import { connectBackendWs } from "./transport.js";
export function initLocalVoiceStartupTracking() {
  void connectBackendWs().catch(console.error);
}
export function initProactiveChat() {}
export function notifyEntryAnimationFinished() {}
export function notifyEntryAnimationStarted() {}
export function releaseEntryGreetingAfterInteraction() {}
export function setSessionGreetingPlaybackReleaseCallback() {}
export function triggerAfterMealProactive() {}
export const isActiveProactiveSpeechTurn = () => false;
export const isGreetingPlaybackDeferred = () => false;
export const isGroupConversationBusy = () => false;
export const getComposeTurnSession = () => ({ phase: "idle", turnBusy: false });
export const isComposeMicRecordingActive = () => false;
export function initUserErrorDialog() {}
export const isUserErrorDialogVisible = () =>
  Boolean(document.querySelector(".local-error"));
export function showUserError(payload) {
  const message = document.createElement("div");
  message.className = "local-error";
  message.textContent =
    payload?.message ||
    String(payload?.error || payload || "Local backend error");
  const close = document.createElement("button");
  close.textContent = "Close";
  close.onclick = () => message.remove();
  message.append(close);
  document.body.append(message);
}
