import { ANIM_LAYER, ANIM_REASON } from '../../avatar-anim/anim-layers.js';

const REST_FINISH_IDLE_PAUSE_MS = 1200;

/**
 * Rest's scene operations always bind the supplied avatar before reading or
 * changing playback. The state machine owns rest timing; this adapter owns how
 * those transitions affect the currently bound rig and animation layers.
 */
export function createRestSceneBinding({ withAvatar, read, controller, activity,
  clips, locomotion, clearSeat, softBlend, now = () => performance.now() }) {
  function snapshot(instance) {
    return withAvatar(instance, () => {
      const layers = controller();
      const state = read();
      const backgroundIdleMotion = Boolean(state.playback.idle || state.playback.locomotionFile || activity.locomotionBusy());
      const osSitting = Boolean(layers?.hasReason(ANIM_LAYER.ACTIVITY, ANIM_REASON.SIT) || state.seat.intent.isSitting);
      return {
        emotion: state.behavior.emotion,
        dragging: state.dragging,
        chasing: state.chasing,
        consuming: state.consuming,
        volleying: state.volleying,
        speaking: activity.speaking(),
        osSitting,
        blockingLayer: Boolean(layers?.has(ANIM_LAYER.OVERRIDE) || layers?.has(ANIM_LAYER.SPEECH_EMOTION)
          || (layers?.has(ANIM_LAYER.ACTIVITY) && !osSitting)),
        explicitLock: state.playback.locked && !backgroundIdleMotion,
        musicPlaying: state.musicPlaying,
        musicDance: activity.musicDance(),
      };
    });
  }

  const animation = {
    prepareStart(instance, locked) {
      return withAvatar(instance, () => {
        clips.stop();
        const { playback } = read();
        playback.idle = null;
        playback.queue = [];
        locomotion.clear();
        playback.locked = locked;
        playback.randomIdle = false;
      });
    },
    stop(instance, { lock } = {}) {
      return withAvatar(instance, () => {
        read().motion.yaw.duration = 0;
        clips.stop();
        if (lock !== undefined) read().playback.locked = lock;
      });
    },
    loop(instance, file, { cornerSide = null } = {}) {
      return withAvatar(instance, () => {
        clips.play(clips.url(file), {
          mode: 'loop', rootMotion: 'suppress', lateralMirror: clips.mirror(file, cornerSide),
        });
      });
    },
    lock(instance) {
      return withAvatar(instance, () => { read().playback.locked = true; });
    },
    clearSeat(instance) {
      return withAvatar(instance, () => clearSeat({ afterStandUp: true }));
    },
    finish(instance) {
      return withAvatar(instance, () => {
        clips.stop();
        const { playback } = read();
        playback.locked = false;
        playback.paused = true;
        playback.pauseUntil = now() + REST_FINISH_IDLE_PAUSE_MS;
        softBlend();
      });
    },
    walk(instance, delta, time, target) {
      return withAvatar(instance, () => locomotion.walk(
        time, delta, read().bones, target.x, target.z,
        { gait: 'walk', faceCameraOnArrive: false, allowYawPitch: false },
      ));
    },
    prepareCornerTurn(instance) {
      return withAvatar(instance, () => {
        locomotion.stopClip();
        const yaw = locomotion.forwardYaw(instance.version);
        locomotion.clearTurnCooldown();
        return yaw;
      });
    },
    turn(instance, yaw) {
      return withAvatar(instance, () => locomotion.turn(yaw));
    },
    isTurning(instance) {
      return withAvatar(instance, locomotion.isTurning);
    },
  };

  return {
    snapshot,
    stopMusic: instance => withAvatar(instance, activity.stopMusic),
    animation,
  };
}
