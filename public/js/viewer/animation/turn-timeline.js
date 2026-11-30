import { cloneFaceTurnPose } from '../runtime/face-turn-state.js';

const FULL_CLIP_DEGREES = 90;
const MIN_TAIL_DEGREES = 12;
const CLIP_YAW_RADIANS = Math.PI / 2;

/** Split a yaw magnitude into authored 90-degree segments, folding tiny tails. */
export function buildTurnSegments(absYawRad) {
  if (!Number.isFinite(absYawRad) || absYawRad < 0) return [];
  const magDeg = absYawRad * 180 / Math.PI;
  const segs = [];
  // Prefer a single scaled clip when close to one 90° turn — avoids a tiny
  // follow-up segment that reads as a second left/right twitch.
  if (magDeg <= FULL_CLIP_DEGREES + MIN_TAIL_DEGREES) {
    segs.push(Math.max(0.08, magDeg / FULL_CLIP_DEGREES));
    return segs;
  }
  let rem = magDeg;
  const nFull = Math.min(
    Math.floor((rem + 1e-6) / FULL_CLIP_DEGREES),
    64,
  );
  for (let i = 0; i < nFull; i++) segs.push(1);
  rem -= nFull * FULL_CLIP_DEGREES;
  if (rem > MIN_TAIL_DEGREES) {
    segs.push(rem / FULL_CLIP_DEGREES);
  } else if (rem > 0.5 && segs.length > 0) {
    // Fold tiny leftovers into the last full segment instead of another clip.
    segs[segs.length - 1] += rem / FULL_CLIP_DEGREES;
  }
  return segs;
}

/**
 * Plans and advances a root-yaw turn for the runtime selected by getContext().
 * Scene pinning and pose writes stay with the viewer; no avatar is retained.
 */
export function createTurnTimeline({
  getContext, leftClip, rightClip, poses, samplePose, applyTurnPose, enforcePin,
  onChange = () => {}, chainCrossfadeDuration = 0.14, entryCrossfadeDuration = 0.28,
}) {
  function getDuration(scale) {
    const speed = Number.isFinite(leftClip?.speed) && leftClip.speed > 0
      ? leftClip.speed
      : 1;
    const base = (Number(leftClip?.duration) || 1.2) / speed;
    return base * Math.max(0.05, Number.isFinite(scale) ? scale : 1);
  }

  function startSegment(t0, eulerScale) {
    const { state: faceTurn, scene: root } = getContext();
    faceTurn.segmentEndTime = t0 + getDuration(eulerScale);
    if (root) faceTurn.segmentBaseYaw = root.rotation.y;
    onChange();
  }

  /**
   * Commit a single-direction segment plan from dy. Never rebuild mid-clip from
   * current yaw — that is what caused left-then-right corrections.
   */
  function begin(t, targetYaw, dy) {
    const { state: faceTurn } = getContext();
    faceTurn.direction = dy > 0 ? 1 : -1;
    faceTurn.segments = buildTurnSegments(Math.abs(dy));
    faceTurn.segmentIndex = 0;
    faceTurn.targetYaw = Number.isFinite(targetYaw) ? targetYaw : faceTurn.targetYaw;
    faceTurn.crossfadeFromPose = null;
    faceTurn.crossfadeUntil = 0;
    faceTurn.crossfadeDuration = 0;
    if (faceTurn.segments.length > 0) {
      startSegment(t, faceTurn.segments[0]);
    }
    onChange();
  }

  function beginEntryCrossfade(t) {
    const { state: faceTurn } = getContext();
    if (!faceTurn.entryPose) return;
    faceTurn.crossfadeFromPose = cloneFaceTurnPose(faceTurn.entryPose);
    faceTurn.crossfadeDuration = entryCrossfadeDuration;
    faceTurn.crossfadeUntil = t + entryCrossfadeDuration;
    onChange();
  }

  function step(targetYaw) {
    const { state: faceTurn, scene: root, time: simulationTime } = getContext();
    if (!root || !Number.isFinite(targetYaw)) return true;
    if (!faceTurn.segments.length) return true;

    const scale = faceTurn.segments[faceTurn.segmentIndex] || 1;
    const duration = getDuration(scale);
    const startTime = faceTurn.segmentEndTime > 0
      ? faceTurn.segmentEndTime - duration
      : simulationTime;
    const progress = duration > 0
      ? Math.max(0, Math.min(1, (simulationTime - startTime) / duration))
      : 1;
    const segmentDelta = faceTurn.direction * scale * CLIP_YAW_RADIANS;

    // Pure root yaw + hips-pivot compensation (no orbit).
    root.rotation.y = faceTurn.segmentBaseYaw + segmentDelta * progress;
    enforcePin();
    applyTurnPose(simulationTime, faceTurn.direction, scale, progress);

    if (progress < 1) {
      onChange();
      return false;
    }

    root.rotation.y = faceTurn.segmentBaseYaw + segmentDelta;
    enforcePin();
    applyTurnPose(simulationTime, faceTurn.direction, scale, 1);

    if (faceTurn.segmentIndex + 1 < faceTurn.segments.length) {
      const clip = faceTurn.direction === 1 ? leftClip : rightClip;
      faceTurn.crossfadeFromPose = samplePose(
        clip,
        simulationTime,
        clip.duration,
        poses,
        1.8,
        scale,
      );
      faceTurn.crossfadeDuration = chainCrossfadeDuration;
      faceTurn.crossfadeUntil = simulationTime + chainCrossfadeDuration;
      faceTurn.segmentIndex += 1;
      const nextScale = faceTurn.segments[faceTurn.segmentIndex];
      startSegment(simulationTime, nextScale);
      applyTurnPose(simulationTime, faceTurn.direction, nextScale, 0);
      onChange();
      return false;
    }

    root.rotation.y = targetYaw;
    enforcePin();
    applyTurnPose(simulationTime, faceTurn.direction, scale, 1);
    onChange();
    return true;
  }

  return { begin, beginEntryCrossfade, step, getDuration };
}
