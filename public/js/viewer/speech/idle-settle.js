const HEAVY_IDLE_DELAY_MS = 2800;

/** Keep end-speech cleanup on cheap poses before allowing VRMA or idle walks.
 * The shared deadline gates both playlist and roaming admission. Other avatars
 * settle too, except those whose generation/thinking state still owns them.
 */
export function createSpeechIdleSettle({ instances, activeId, patch, delay,
  background, thinking, now = () => performance.now() }) {
  let until = 0;

  function begin() {
    until = now() + HEAVY_IDLE_DELAY_MS;
    patch({ locked: false, idle: null, pause: true, pauseEnd: until });
    const nextWalk = until + delay();
    patch({ nextWalk, queue: ['posing', 'posing', 'posing'] });
    const bound = activeId();
    for (const [id, instance] of instances) {
      if (id === bound || !instance?.runtime) continue;
      if (background(id) || thinking(id)) continue;
      const runtime = instance.runtime;
      if (runtime.currentEmotion === 'reflecting' || runtime.activeReactionSource === 'turn') continue;
      runtime.animationLocked = false;
      runtime.activeIdle = null;
      runtime.isIdlePause = true;
      runtime.idlePauseEndTime = until;
      runtime.idleWalkNextCheck = nextWalk;
      // Every runtime owns its queue; later playlist mutations stay local.
      runtime.animationArray = ['posing', 'posing', 'posing'];
    }
  }

  return { begin, get until() { return until; } };
}
