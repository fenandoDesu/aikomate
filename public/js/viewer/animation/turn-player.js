import * as THREE from 'three';
import { evaluatePose } from './pose-evaluation.js';
import { ease } from './easing.js';

/** Samples authored turn segments and blends their joins; state belongs to the current avatar runtime. */
export function createTurnPosePlayer({ getContext, leftClip, rightClip, poses, blendPose, applyPose,
  onCrossfadeComplete = () => {}, defaultCrossfadeDuration = 0.14 }) {
  function evaluateTurnClipPoseAtClipT(clip, t, clipT, POSES, intensity = 1.8, turnEulerScale = 1) {
    const { factor: vrmFactor, version: vrmVersion } = getContext();
    const kf = clip?.keyframes;
    if (!kf?.length) return {};
    const localT = THREE.MathUtils.clamp(
      Number.isFinite(clipT) ? clipT : 0,
      0,
      Number(kf[kf.length - 1]?.t) || 0,
    );
    const vars = {
      ...(clip.vars || {}),
      yaw: 0,
      pitch: 0,
      weight: 0,
      angleFactor: 1,
      vrmFactor,
      vrmVersion,
      turnEulerScale,
    };

    if (kf.length === 1 || localT >= kf[kf.length - 1].t) {
      return evaluatePose(POSES[kf[kf.length - 1].pose], t, vars);
    }

    let i = 0;
    while (i < kf.length - 1 && localT > kf[i + 1].t) i++;
    const k0 = kf[i];
    const k1 = kf[i + 1];
    if (!k1) return evaluatePose(POSES[k0.pose], t, vars);

    const span = Math.max(k1.t - k0.t, 0.0001);
    const baseAlpha = THREE.MathUtils.clamp((localT - k0.t) / span, 0, 1);
    const alpha = Math.pow(ease(baseAlpha, k1.ease), intensity);
    const poseA = evaluatePose(POSES[k0.pose], t, vars);
    const poseB = evaluatePose(POSES[k1.pose], t, vars);
    return blendPose(poseA, poseB, alpha);
  }

  /** Smoothstep on [0,1] for segment-to-segment pose crossfades. */
  function smoothStep01(u) {
    const x = THREE.MathUtils.clamp(u, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function turningAnimation(vrm, t, body, direction, turnEulerScale = 1, progress = 0) {
    if (!vrm) return;
    const { state: faceTurn } = getContext();
    const clip = direction === 1 ? leftClip : rightClip;
    const clipT = (Number(clip?.duration) || 1.2) * THREE.MathUtils.clamp(progress, 0, 1);
    const pose = evaluateTurnClipPoseAtClipT(clip, t, clipT, poses, 1.8, turnEulerScale);
    const opts = {
      priority: 95,
      animationId: direction === 1 ? 25 : 24,
      allowMerge: true,
    };
    applyPose(pose, opts);

    if (
      faceTurn.crossfadeUntil > t
      && faceTurn.crossfadeFromPose
    ) {
      const duration = Math.max(
        1e-4,
        faceTurn.crossfadeDuration || defaultCrossfadeDuration,
      );
      const raw = 1 - (faceTurn.crossfadeUntil - t) / duration;
      const crossBlend = smoothStep01(raw);
      const blended = blendPose(faceTurn.crossfadeFromPose, pose, crossBlend);
      applyPose(blended, opts);
    }

    if (faceTurn.crossfadeUntil > 0 && t >= faceTurn.crossfadeUntil) {
      faceTurn.crossfadeFromPose = null;
      faceTurn.crossfadeUntil = 0;
      faceTurn.crossfadeDuration = 0;
      onCrossfadeComplete();
    }
  }


  return { sample: evaluateTurnClipPoseAtClipT, update: turningAnimation };
}
