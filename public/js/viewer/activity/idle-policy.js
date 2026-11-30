const PAUSE_KEEPALIVE_MS = 2000;
const SIT_CHANGE_MIN_MS = 15000;
const SIT_CHANGE_MAX_MS = 20000;

/** Decide when idle may run, while keeping pause/sitting state on the bound avatar. */
export function createIdlePolicy({ read, patch, volley, activityOwns, music, startRest,
  locomotion, pose, playlist, sitting, pauseExtension, randomBetween,
  now = () => performance.now() }) {
  function extendPause(timestamp) {
    patch({ pauseEnd: Math.max(read().pauseEnd, timestamp + pauseExtension()) });
  }

  function pause(time) {
    let state = read();
    if (state.dragging || state.sitting || state.chasing) patch({ pauseEnd: now() + PAUSE_KEEPALIVE_MS });
    const timestamp = now();
    if (read().pause && locomotion.busy() && !read().dragging) extendPause(timestamp);
    state = read();
    if (!state.sitting && !state.dragging && !state.locked && !locomotion.busy()) pose.bones(time);
    if (timestamp >= read().pauseEnd) patch({ pause: false });
    if (read().sitting) {
      if (!read().lastSit) patch({ sitDeadline: timestamp + randomBetween(SIT_CHANGE_MIN_MS, SIT_CHANGE_MAX_MS), lastSit: true });
      if (timestamp >= read().sitDeadline) {
        const current = read();
        patch({ sitVariation: sitting.choose(current.surface?.surface?.type, current.sitVariation) });
        patch({ sitDeadline: timestamp + randomBetween(SIT_CHANGE_MIN_MS, SIT_CHANGE_MAX_MS) });
      }
    } else patch({ lastSit: false, sitDeadline: 0 });
    if (read().sitting) {
      const instance = sitting.instance(read().id);
      if (instance) sitting.startReading(instance);
    }
  }

  function tick(deltaTime, time) {
    let state = read();
    if (state.volleySession && !state.dragging && state.model && !volley.owns(state.id)) {
      // A session awaiting its activity claim must not start an idle clip.
      patch({ random: false, reacting: false });
      if (read().idle || read().action) volley.interrupt();
      patch({ pause: false });
      if (!read().ballGrabbed) { pose.bones(time); pose.normal(time); }
      return;
    }
    if ((read().emotion === 'extendingArms' || read().emotion === 'consuming') && !activityOwns()) {
      patch({ emotion: 'neutral', reacting: false });
    }
    if (music(deltaTime, time) || startRest()) return;
    state = read();
    if (state.pause || state.locked || (state.dragging && !state.speaking) || state.sitting || state.chasing) {
      pause(time);
      return;
    }
    patch({ pause: false });
    if (locomotion.busy()) return;
    state = read();
    if (state.action && state.emotion === 'neutral' && !state.speaking) return;
    if (locomotion.canRoam()) {
      const timestamp = now();
      const busy = locomotion.walk(timestamp, deltaTime, time);
      if (read().pause && busy) extendPause(timestamp);
      if (busy) return;
    }
    if (read().emotion !== 'neutral') return;
    patch({ reacting: false, random: true });
    playlist(time);
  }

  return { tick, pause };
}
