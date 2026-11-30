/** Cursor samples stay in Electron desktop DIPs; the renderer interprets scale. */
export function createCursorTracking({ screen, setIntervalFn = setInterval, clearIntervalFn = clearInterval,
  activeDelayMs = 16, idleDelayMs = 33, logger = console }) {
  let sender = null, timer = null, active = false, generation = 0, onDestroyed = null;

  function stop(requester = null) {
    if (requester && requester !== sender) return;
    generation++;
    if (timer !== null) clearIntervalFn(timer);
    timer = null;
    if (sender && onDestroyed) sender.removeListener?.('destroyed', onDestroyed);
    sender = onDestroyed = null;
  }

  function schedule() {
    generation++;
    if (timer !== null) clearIntervalFn(timer);
    timer = null;
    if (!sender || sender.isDestroyed()) { stop(); return; }
    const owner = sender, version = generation;
    timer = setIntervalFn(() => {
      // A queued old interval cannot sample for, or stop, a newer renderer lease.
      if (version !== generation || owner !== sender) return;
      if (owner.isDestroyed()) { stop(owner); return; }
      try {
        const point = screen.getCursorScreenPoint();
        const display = screen.getDisplayNearestPoint(point);
        owner.send('global-mouse', { ...point, scaleFactor: display?.scaleFactor ?? 1 });
      } catch (error) {
        stop(owner);
        logger.warn('[cursor] tracking stopped:', error?.message || String(error));
      }
    }, active ? activeDelayMs : idleDelayMs);
  }

  function start(next) {
    stop();
    if (!next || next.isDestroyed()) return;
    sender = next;
    onDestroyed = () => stop(next);
    next.once?.('destroyed', onDestroyed);
    schedule();
  }

  function setActive(value, requester = null) {
    if (requester && sender && requester !== sender) return;
    active = Boolean(value);
    schedule();
  }

  return { start, stop, setActive };
}
