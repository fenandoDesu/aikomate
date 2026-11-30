import { isAutonomousRestTransitionFile, shouldLateralMirrorClip } from '../../avatar-anim/animation-catalog.js';

/** Rest clip chains retain a model and state object, not merely a reusable avatar ID. */
export function createRestClipSequences({ getPublishedInstance, play, markHipDirty }) {
  const owners = new Map();
  let disposed = false;
  function current(owner) {
    return !disposed && owners.get(owner.instance) === owner
      && getPublishedInstance(owner.instance.id) === owner.instance
      && owner.instance.vrm === owner.model && owner.instance.runtime === owner.runtime
      && owner.runtime.autonomousRest === owner.state && owner.state.generation === owner.generation;
  }
  function retire(owner) {
    if (owners.get(owner.instance) === owner) owners.delete(owner.instance);
  }

  function start(instance, generation, files, {
    loopLast = true, reverse = false, cornerSide = null, onComplete = null,
  } = {}) {
    const state = instance?.runtime?.autonomousRest;
    if (disposed || !instance?.vrm || !state || state.generation !== generation
      || getPublishedInstance(instance.id) !== instance) return;
    const owner = { instance, model: instance.vrm, runtime: instance.runtime, state, generation, step: null };
    owners.set(instance, owner);
    const clips = Array.isArray(files) ? files.filter(Boolean) : [];
    function complete() {
      retire(owner);
      onComplete?.();
    }
    function next(index) {
      if (!current(owner)) { retire(owner); return; }
      if (index >= clips.length) { complete(); return; }
      const file = clips[index], last = index === clips.length - 1;
      const step = {};
      owner.step = step;
      play(instance, file, {
        finished: () => {
          if (!current(owner)) { retire(owner); return; }
          if (owner.step !== step) return;
          owner.step = null;
          if (last) complete();
          else { markHipDirty(instance); next(index + 1); }
        },
        canceled: () => {
          if (owner.step === step) retire(owner);
        },
      }, {
        mode: reverse ? 'reverse-once' : last && loopLast ? 'loop' : 'once',
        // Keep authored vertical motion; the foot plant cancels sole drift.
        rootMotion: isAutonomousRestTransitionFile(file) ? 'vertical-only' : 'suppress',
        lateralMirror: shouldLateralMirrorClip(file, cornerSide),
        playImmediately: true,
      });
    }
    next(0);
  }
  return { start, cancel: instance => owners.delete(instance), dispose() { disposed = true; owners.clear(); } };
}
