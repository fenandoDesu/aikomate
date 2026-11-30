import { createTurnRoot } from './turn-root.js';
import { createRootLockedTurn } from './root-locked-turn.js';
import { createTurnTimeline } from '../animation/turn-timeline.js';
import { createTurnPosePlayer } from '../animation/turn-player.js';

/** Assemble one turn pipeline without retaining the currently bound avatar.
 * All four controllers share a live reader. Root geometry, phase transitions,
 * authored poses and timeline calculations remain with their existing owners.
 */
export function createAvatarTurning({ read, root: rootPorts, turn: turnPorts, pose }) {
  const root = createTurnRoot({ ...rootPorts, read });
  let timeline = null;

  // Root queries are used during bootstrap, before the authored clip catalog
  // and pose composer exist. Resolve their wiring only when a turn starts.
  function getTimeline() {
    if (timeline) return timeline;
    const options = pose();
    const player = createTurnPosePlayer({
      getContext: read, leftClip: options.leftClip, rightClip: options.rightClip, poses: options.poses,
      blendPose: options.blendPose, applyPose: options.applyPose,
      defaultCrossfadeDuration: options.chainCrossfadeDuration,
    });
    timeline = createTurnTimeline({
      getContext: read, leftClip: options.leftClip, rightClip: options.rightClip, poses: options.poses,
      samplePose: player.sample,
      applyTurnPose: (time, direction, scale, progress) => {
        const { model, body } = read();
        player.update(model, time, body, direction, scale, progress);
      },
      enforcePin: root.enforce,
      chainCrossfadeDuration: options.chainCrossfadeDuration,
      entryCrossfadeDuration: options.entryCrossfadeDuration,
    });
    return timeline;
  }
  const turn = createRootLockedTurn({
    ...turnPorts, read, root, swayOrigin: rootPorts.swayOrigin, timeline: getTimeline,
  });

  return {
    finish: turn.finish, locked: turn.locked, queue: turn.queue, tick: turn.tick,
    pin: root.enforce, clearOffsets: root.resetOffsets,
  };
}
