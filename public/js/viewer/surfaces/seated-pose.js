/** Seated clip selection and procedural upper-body protection read the current
 * binding on each call. The lower-body flag is scoped to synchronous pose writes,
 * so nested bindings and failed pose writers restore the caller's policy.
 */
export function createSeatedPosePolicy({ activeInstance, activeId, runtime, dragging,
  reading, restClips, url, play, mirror, applyPose }) {
  let lowerBodyOnly = false;

  function resolveClip(instance) {
    const state = instance?.runtime;
    if (!state) return { file: null, side: null };
    const rest = state.autonomousRest;
    const file = state.sitVrmaFile
      || (rest?.phase === 'resting' && rest.kind === 'sit'
        ? (rest.variant === 'corner' ? restClips.corner.file : restClips.sit.file)
        : null);
    const side = state.sitCornerSide
      || (rest?.variant === 'corner' ? rest.cornerTarget?.side : null)
      || null;
    return { file: file || null, side };
  }

  function playClip(instance, { lowerOnly = true } = {}) {
    const { file, side } = resolveClip(instance);
    if (!file) return false;
    play(url(file), {
      mode: 'loop', rootMotion: 'suppress', boneMask: lowerOnly ? 'lower' : null,
      preserveReadingOverlay: true, playImmediately: true, skipEpochBump: true,
      fadeInSec: 0, lateralMirror: mirror(file, side),
    });
    return true;
  }

  function petOverlay(instance = null) {
    const state = (instance || activeInstance())?.runtime?.petReaction;
    return Boolean(state?.preserveSit && state.phase !== 'idle');
  }

  function isCornerClip(file) {
    const name = String(file || '').replace(/^.*[/\\]/, '').toLowerCase();
    return name === 'sit_corner.vrma' || name === String(restClips.corner.file || '').toLowerCase();
  }

  function wantsMouseLook(instance = null) {
    if (dragging()) return false;
    const selected = instance || activeInstance();
    if (reading(selected?.id || activeId()) || petOverlay(selected)) return false;
    const state = selected?.runtime || runtime();
    if (!state) return false;
    if (isCornerClip(state.sitVrmaFile)) return true;
    const rest = state.autonomousRest;
    return Boolean(rest && rest.phase === 'resting' && rest.kind === 'sit' && rest.variant === 'corner');
  }

  function apply(model, body, time, variation) {
    if (runtime()?.standUpFootAnchor) return;
    const previous = lowerBodyOnly;
    lowerBodyOnly = petOverlay() || reading();
    try {
      applyPose(model, body, time, variation);
    } finally {
      lowerBodyOnly = previous;
    }
  }

  return { resolveClip, playClip, petOverlay, isCornerClip, wantsMouseLook, apply,
    get lowerBodyOnly() { return lowerBodyOnly; } };
}
