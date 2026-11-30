/** Fade into a VRMA when nothing else is playing. */
export const VRMA_DEFAULT_FADE_IN_SEC = 0.3;

/** Blend between two VRMAs played back-to-back (pose-to-pose, not via bind). */
export const VRMA_SEQUENCE_CROSSFADE_SEC = 0.48;

/**
 * How to hand off mixer actions when starting a VRMA.
 * An explicit fadeInSec (including 0) always wins; otherwise consecutive clips
 * use a longer pose-to-pose crossfade.
 *
 * @param {boolean} hasPreviousAction
 * @param {unknown} fadeInSec
 * @returns {{ fadeSec: number, crossfade: boolean }}
 */
export function resolveVrmaHandoff(hasPreviousAction, fadeInSec) {
  const hasPrev = Boolean(hasPreviousAction);
  const explicit = Number(fadeInSec);
  if (Number.isFinite(explicit) && explicit >= 0) {
    return { fadeSec: explicit, crossfade: hasPrev && explicit > 0 };
  }
  if (hasPrev) {
    return { fadeSec: VRMA_SEQUENCE_CROSSFADE_SEC, crossfade: true };
  }
  return { fadeSec: VRMA_DEFAULT_FADE_IN_SEC, crossfade: false };
}
