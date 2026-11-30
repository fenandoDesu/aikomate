const ACTIVE_INPUT_GRACE_MS = 500;

/** Rate selection and change-only native tracking notifications.
 * Scene/input state remains with its owners and is read for each decision. The
 * policy owns only the last published tracking activity; it schedules no work.
 */
export function createFramePolicy({ mode, read, api, now = () => performance.now() }) {
  let lastTrackedActivity = false;

  function effectiveMode() {
    const value = mode();
    // Mode 1 currently shares mode 2's render and simulation rates.
    return value === 1 ? 2 : value;
  }

  function active(timestamp = now()) {
    const state = read();
    return state.dragging || state.ballGrabbed || state.ballInFlight
      || state.isSpeaking || state.IsReacting || Boolean(state.currentAction)
      || state.walking || state.walkPending || Boolean(state.gizmoDragging)
      || (timestamp - state.lastInput) <= ACTIVE_INPUT_GRACE_MS;
  }

  function targetFps(isActive) {
    return effectiveMode() === 2 ? (isActive ? 45 : 24) : (isActive ? 60 : 30);
  }

  function syncTracking(force = false) {
    const bridge = api();
    if (!bridge?.setGlobalTrackingActive) return;
    const isActive = active();
    if (force || isActive !== lastTrackedActivity) {
      lastTrackedActivity = isActive;
      bridge.setGlobalTrackingActive(isActive);
    }
  }

  return { effectiveMode, active, targetFps, syncTracking };
}
