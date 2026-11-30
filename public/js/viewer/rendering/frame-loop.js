const MAX_DELTA_SECONDS = 0.1;

/** Own one RAF chain and fixed-step clock; scene stages stay explicit and ordered. */
export function createViewerFrameLoop({ startTime, fpsStartTime = startTime,
  targetFps, fixedStep, trackActivity, updateStats, prepare, simulate, after,
  empty, present, render, onScheduled = () => {}, now = () => performance.now(),
  requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame }) {
  let lastTime = startTime, lastProcessed = 0, accumulator = 0, time = 0;
  let fpsTime = fpsStartTime, frames = 0, fps = 0;
  let handle = null, generation = 0, running = false, disposed = false, started = false;
  const current = token => running && !disposed && token === generation;

  function schedule(token) {
    handle = requestFrame(timestamp => {
      if (!current(token)) return;
      // Schedule first so an exception in a scene stage does not kill the chain.
      schedule(token);
      advance(timestamp, token);
    });
    onScheduled(handle);
  }

  function advance(timestamp, token) {
    trackActivity();
    if (!current(token) || !Number.isFinite(timestamp) || timestamp < lastTime) return;
    const rate = targetFps(timestamp), step = fixedStep();
    if (!(rate > 0) || !Number.isFinite(rate) || !(step > 0) || !Number.isFinite(step)) return;
    if (timestamp - lastProcessed < 1000 / rate) return;
    const delta = Math.min((timestamp - lastTime) / 1000, MAX_DELTA_SECONDS);
    lastTime = lastProcessed = timestamp;
    accumulator += delta;
    frames++;
    if (timestamp - fpsTime >= 1000) { fps = frames; frames = 0; fpsTime = timestamp; }
    const frame = { now: timestamp, delta, step, time, steps: 0 };
    updateStats(delta);
    if (!current(token)) return;
    if (!prepare(frame)) {
      // Empty scenes still process UI/secondary actors without building a backlog.
      accumulator = 0;
      empty(frame);
      if (current(token)) render();
      return;
    }
    while (accumulator >= step && current(token)) {
      time += step;
      frame.time = time;
      frame.steps++;
      simulate(step, time);
      accumulator -= step;
    }
    if (!current(token)) return;
    after(frame);
    if (!current(token)) return;
    present();
    if (current(token)) render();
  }

  function start() {
    if (running || disposed) return false;
    if (started) {
      lastTime = lastProcessed = now();
      accumulator = 0;
    }
    started = running = true;
    schedule(++generation);
    return true;
  }
  function stop() {
    running = false;
    generation++;
    if (handle !== null) cancelFrame(handle);
    handle = null;
    onScheduled(0);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
  }

  return { start, stop, dispose,
    snapshot: () => ({ time, accumulator, lastTime, lastProcessed, fps, frames, running, disposed }) };
}
