import { PET_REACTION_IDLE_MS } from './pet-reactions.js';

/** Seat, gaze and facing policy for petting. Every operation enters the exact
 * avatar's binding; this owner retains no model, action, timer or pose state.
 */
export function createPetPosePolicy({ scope, read, write, idle, seat, animation, turn,
  setIdlePose, now = () => performance.now() }) {
  function prepare(instance, state) {
    return scope(instance, () => {
      state.sitOverlayFile = null;
      state.sitOverlaySide = null;
      if (state.preserveSit) {
        // Retire the reading prop/timer before reusing its upper-body slot.
        idle.stopReading(instance.id, { keepBook: false });
        write({ activeIdle: null, animationArray: [] });
        idle.clearRoam();
        state.forwardYaw = turn.forward();
        write({ animationLocked: false, isIdlePause: false });
        animation.clearBlend();
        seat.suppressLook(true);
        const clip = seat.resolve(instance);
        state.sitOverlayFile = clip.file;
        state.sitOverlaySide = clip.side;
        seat.play(instance, { lowerOnly: true });
        return;
      }
      if (read().sitting || read().surface) seat.clear();
      animation.stop(true, true);
      write({ activeIdle: null, animationArray: [] });
      idle.clearRoam();
      state.forwardYaw = turn.forward();
      turn.clearCooldown();
      turn.request(state.forwardYaw);
      write({ animationLocked: false, isIdlePause: true, idlePauseEndTime: now() + PET_REACTION_IDLE_MS });
      setIdlePose();
    });
  }

  function restore(instance, { preserveSit, sitOverlayFile, sitOverlaySide }, { stopAnimation, restorePose }) {
    return scope(instance, () => {
      if (!restorePose) {
        // Incoming playback keeps its own action and animation lock.
        if (preserveSit) seat.suppressLook(false);
        return;
      }
      if (preserveSit) {
        idle.stopOverlay(instance.id, true);
        seat.suppressLook(false);
        if (sitOverlayFile) animation.play(sitOverlayFile, {
          mode: 'loop', rootMotion: 'suppress', preserveReadingOverlay: true,
          playImmediately: true, skipEpochBump: true, fadeInSec: 0,
          lateralMirror: seat.mirror(sitOverlayFile, sitOverlaySide),
        });
      } else if (stopAnimation) animation.stop(true, true);
      write({ animationLocked: false });
      if (!preserveSit) write({ isIdlePause: true, idlePauseEndTime: now() + 350 });
    });
  }

  function prepareClip(instance, state) {
    return scope(instance, () => {
      if (state.preserveSit) return;
      turn.setYaw(Number.isFinite(state.forwardYaw) ? state.forwardYaw : turn.forward());
      write({ animationLocked: true, isIdlePause: false });
    });
  }

  function isTurning(instance, state) {
    return scope(instance, () => {
      const turning = turn.active();
      if (!turning) turn.setYaw(Number.isFinite(state.forwardYaw) ? state.forwardYaw : turn.forward());
      return turning;
    });
  }

  return { prepare, restore, prepareClip, isTurning };
}
