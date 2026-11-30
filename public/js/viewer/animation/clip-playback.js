import { LoopOnce, LoopRepeat } from 'three';
import { filterClipTracksByBodyMask } from '../../avatar-anim/animation-catalog.js';
import { mirrorAnimationTracksLaterally } from '../../avatar-anim/clip-lateral-mirror.js';
import { resolveVrmaHandoff } from '../../avatar-anim/vrma-handoff.js';

const isRootPosition = track => {
  const name = String(track?.name || '').toLowerCase();
  return name.endsWith('.position') && /hips|root/.test(name);
};

/** Playback edits a clone: cached clips remain reusable by other actions/options. */
export function prepareVrmaPlaybackClip(clip, options = {}) {
  const result = clip.clone();
  if (options.rootMotion === 'suppress') result.tracks = result.tracks.filter(track => !isRootPosition(track));
  else if (options.rootMotion === 'vertical-only') {
    result.tracks = result.tracks.map(track => {
      if (!isRootPosition(track) || !track.values || track.values.length < 3) return track;
      const next = track.clone();
      const x = track.values[0], z = track.values[2];
      for (let index = 0; index < next.values.length; index += 3) {
        next.values[index] = x;
        next.values[index + 2] = z;
      }
      return next;
    });
  }
  if (options.boneMask) result.tracks = filterClipTracksByBodyMask(result.tracks, options.boneMask);
  if (options.lateralMirror) result.tracks = mirrorAnimationTracksLaterally(result.tracks);
  return result;
}

export function releaseVrmaAction(action) {
  if (!action) return;
  try { action.stop(); }
  finally { action.reset(); }
}

/** Configure Three.js actions; the caller owns outgoing-action release timing. */
export function startVrmaMixerAction(mixer, clip, {
  startTime = 0, mode = 'once', fadeInSec, previousAction,
  scheduleRelease, refreshOriginals,
}) {
  const action = mixer.clipAction(clip);
  const looping = mode === 'loop';
  const reversing = mode === 'reverse-once';
  action.enabled = true;
  action.setLoop(looping ? LoopRepeat : LoopOnce, looping ? Infinity : 1);
  action.clampWhenFinished = !looping;
  action.reset();
  action.timeScale = reversing ? -1 : 1;
  action.time = reversing ? clip.duration : Math.max(0, Number.isFinite(Number(startTime)) ? Number(startTime) : 0);
  const outgoing = previousAction?.enabled && previousAction !== action ? previousAction : null;
  const { fadeSec, crossfade } = resolveVrmaHandoff(Boolean(outgoing), fadeInSec);
  if (crossfade) {
    action.play();
    action.crossFadeFrom(outgoing, fadeSec, false);
    scheduleRelease(outgoing, fadeSec);
  } else {
    if (outgoing) { refreshOriginals(outgoing); releaseVrmaAction(outgoing); }
    if (fadeSec > 0) action.fadeIn(fadeSec).play();
    else { action.setEffectiveWeight(1); action.play(); }
  }
  return { action, looping, reversing };
}
