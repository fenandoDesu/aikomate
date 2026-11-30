import { depthKeyDirection } from './depth-input.js';

/** Owns local pointer/keyboard listeners and one coalesced pointer frame.
 * Picking uses the press event; asynchronous desktop hover never replaces it.
 * Avatar/canvas drag lifetimes and native click-lock policy remain caller-owned.
 */
export function bindLocalInput({ target, markInput, blocked, grabbed, pick, lock,
  drag, depth, requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame }) {
  let disposed = false, pending = null, frame = null;
  let generation = 0;

  function clearMove() {
    generation++;
    if (frame !== null) cancelFrame(frame);
    frame = null;
    pending = null;
  }

  function flushMove() {
    frame = null;
    const event = pending;
    pending = null;
    if (disposed || !event) return;
    if (drag.owner()) drag.move(event);
    else if (drag.active()) drag.moveCanvas(event);
  }

  function down(event) {
    if (disposed) return;
    if (blocked(event) || event.button !== 0 || grabbed()) return;
    const avatar = pick(event);
    if (!avatar) return;
    // A previous gesture's queued move must not run inside this new pickup.
    clearMove();
    lock();
    markInput();
    drag.begin(avatar, event);
  }

  function move(event) {
    if (disposed) return;
    markInput();
    pending = event;
    if (frame !== null) return;
    const scheduledGeneration = generation;
    frame = requestFrame(() => { if (scheduledGeneration === generation) flushMove(); });
  }

  function up(event) {
    if (disposed) return;
    if (event.button !== 0) return;
    if (!drag.owner() && drag.overUi(event)) return;
    markInput();
    // Avatar end samples the release event itself; retire the older coalesced move.
    clearMove();
    if (drag.owner()) { drag.end(event); return; }
    drag.clearCanvasPointer();
    if (drag.active()) drag.commitCanvas();
  }

  function keyDown(event) {
    if (disposed) return;
    const direction = depthKeyDirection(event.code);
    if (!direction) return;
    markInput();
    depth.start(direction);
    if (drag.active() || drag.owner() || grabbed()) event.preventDefault();
  }

  function keyUp(event) {
    if (disposed) return;
    const direction = depthKeyDirection(event.code);
    if (!direction) return;
    markInput();
    const handled = depth.keyUp(direction);
    if (handled || drag.active() || drag.owner() || grabbed()) event.preventDefault();
  }

  const listeners = { mousedown: down, mousemove: move, mouseup: up,
    keydown: keyDown, keyup: keyUp, blur: clearMove };
  for (const [type, listener] of Object.entries(listeners)) target.addEventListener(type, listener);

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const [type, listener] of Object.entries(listeners)) target.removeEventListener(type, listener);
    clearMove();
  }

  return { dispose };
}
