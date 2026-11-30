/** Retire model-owned resources independently. The weak identity guard prevents
 * repeated/reentrant teardown without retaining unloaded models in a registry.
 * Avatar-ID resources remain with the higher-level avatar disposer.
 */
export function createModelDisposer({ instances, forget, releaseMusic, legacy,
  unbind, remove, deepDispose, logger = console }) {
  const disposed = new WeakSet();

  function attempt(label, cleanup) {
    try { cleanup(); }
    catch (error) { logger.warn(`[avatars] model ${label} cleanup failed:`, error); }
  }

  return function dispose(model) {
    if (!model?.scene || disposed.has(model)) return;
    disposed.add(model);
    attempt('bone cache', () => forget.bones(model));
    attempt('gaze cache', () => forget.gaze(model));
    attempt('sway cache', () => forget.sway(model));

    const microphones = new Set();
    function retireMicrophone(controller) {
      if (!controller || microphones.has(controller)) return;
      microphones.add(controller);
      attempt('microphone', () => controller.dispose());
    }
    for (const instance of instances()) {
      if (instance?.vrm !== model) continue;
      const microphone = instance.microphoneIk;
      if (microphone) {
        instance.microphoneIk = null;
        retireMicrophone(microphone);
      }
      const runtime = instance.runtime;
      if (runtime?.musicDanceActive || runtime?.activeIdle?.musicDance) {
        attempt('music claim', () => releaseMusic(instance));
        runtime.musicDanceActive = false;
        runtime.musicDanceFile = null;
        if (runtime.activeIdle?.musicDance) runtime.activeIdle = null;
      }
      break;
    }
    const microphone = legacy.microphone();
    if (microphone.vrm === model) {
      attempt('legacy music', () => legacy.stopMusic({ stopClip: false }));
      retireMicrophone(microphone);
    }
    attempt('thigh/skirt binding', () => unbind(model));
    attempt('scene node', () => remove(model));
    attempt('GPU resources', () => deepDispose(model));
  };
}
