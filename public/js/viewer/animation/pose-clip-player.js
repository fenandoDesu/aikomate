import * as THREE from 'three';
import { evaluatePose } from './pose-evaluation.js';
import { ease } from './easing.js';

function sampleClip(clip, time, localTime, poses, intensity, blendPose) {
  const keyframes = clip.keyframes;
  if (!keyframes?.length) return null;
  const last = keyframes[keyframes.length - 1];
  if (clip.loop === false && localTime >= last.t) {
    return evaluatePose(poses[last.pose], time, clip.vars);
  }

  let index = 0;
  while (index < keyframes.length - 1 && localTime > keyframes[index + 1].t) index++;
  const from = keyframes[index], to = keyframes[index + 1];
  // Single-frame clips and loops longer than their final keyframe hold that pose.
  if (!to) return evaluatePose(poses[from.pose], time, clip.vars);
  const span = Math.max(to.t - from.t, 0.0001);
  const progress = THREE.MathUtils.clamp((localTime - from.t) / span, 0, 1);
  const alpha = Math.pow(ease(progress, to.ease), intensity);
  return blendPose(
    evaluatePose(poses[from.pose], time, clip.vars),
    evaluatePose(poses[to.pose], time, clip.vars),
    alpha,
  );
}

/** Sample authored clips into the composer while the timeline owns avatar clocks/events. */
export function createPoseClipPlayer({ getContext, timeline, blendPose, applyPose }) {
  function play(clip, time, options, poses, rhythm = 4, intensity = 9.5, angleFactor = 1) {
    const { avatarId, mouse, factor, version } = getContext();
    const run = () => {
      const vars = clip.vars ||= {};
      Object.assign(vars, {
        yaw: THREE.MathUtils.radToDeg(THREE.MathUtils.clamp(mouse.x * 0.6, -0.6, 0.6)),
        pitch: THREE.MathUtils.radToDeg(THREE.MathUtils.clamp(-mouse.y * 0.4, -0.4, 0.4)),
        weight: Math.sin(time * rhythm) * 4,
        angleFactor: Number.isFinite(angleFactor) ? angleFactor : 1,
        vrmFactor: factor,
        vrmVersion: version,
      });
      const turnScale = vars.turnEulerScale != null && vars.turnEulerScale > 0 ? vars.turnEulerScale : 1;
      const localTime = timeline.advanceClipRuntime(clip, time, turnScale);
      // Timeline events can change speed during this sample. Weight follows the
      // resulting speed; variables remain available to authored pose functions.
      const speed = timeline.getSafeClipSpeed(clip), baseSpeed = Number(clip.baseSpeed);
      const weightScale = clip.speedAffectsPoseWeight && Number.isFinite(baseSpeed) && baseSpeed > 0
        ? THREE.MathUtils.clamp(speed / baseSpeed, 0.35, 3.5) : 1;
      const appliedOptions = weightScale === 1 ? options
        : { ...(options || {}), weight: (options?.weight ?? 1) * weightScale };
      const pose = sampleClip(clip, time, localTime, poses, intensity, blendPose);
      if (pose) applyPose(pose, appliedOptions);
    };
    return clip && avatarId ? timeline.withAvatarClipRuntime(clip, avatarId, run) : run();
  }

  function playAdditive(clip, time, options, poses, rhythm = 4, intensity = 9.5, angleFactor = 1) {
    play(clip, time, { ...(options || {}), allowMerge: true, additiveMerge: true },
      poses, rhythm, intensity, angleFactor);
  }

  return { play, playAdditive };
}
