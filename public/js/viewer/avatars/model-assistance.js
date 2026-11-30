/** Bind model assistance without retaining an avatar or owning its resources.
 * Each avatar owns its IK controller. The legacy controller covers unregistered
 * models; model disposal remains with its own owner.
 */
export function createModelAssistance({ instances, current, scene, version, microphone,
  createMicrophone, sanitizeSettings, bindSkirt, logger = console }) {
  function ensure(instance) {
    if (!instance?.vrm || !scene()) return null;
    if (!instance.microphoneIk) {
      instance.microphoneIk = createMicrophone();
      instance.microphoneIk.setSettings(sanitizeSettings(microphone.settings));
    }
    const ik = instance.microphoneIk;
    if (ik.vrm !== instance.vrm) {
      ik.bind(instance.vrm, scene(), { vrmVersion: instance.vrmVersion || version() || undefined });
      ik.setSettings(sanitizeSettings(microphone.settings));
    }
    return ik;
  }

  function bind(model, { bindMicrophoneIk = false, vrmVersion: versionOverride = null } = {}) {
    if (!model) return;
    try {
      model.scene?.updateMatrixWorld?.(true);
      bindSkirt(model);
    } catch (error) {
      // A skirt-assist failure must not prevent independent microphone binding.
      logger.warn('[thigh-skirt-assist] bind failed:', error);
    }
    if (!bindMicrophoneIk) return;
    const { activeId, primaryId } = current();
    const instance = [...instances.values()].find(entry => entry?.vrm === model)
      || (activeId ? instances.get(activeId) : null)
      || (primaryId ? instances.get(primaryId) : null);
    if (instance) {
      instance.vrmVersion = versionOverride || instance.vrmVersion || version() || undefined;
      ensure(instance);
    } else {
      microphone.bind(model, scene(), { vrmVersion: versionOverride || version() || undefined });
      microphone.setSettings(microphone.settings);
    }
  }

  function forCurrent() {
    const state = current();
    const id = state.activeId || state.primaryId;
    const instance = id ? instances.get(id) : null;
    if (instance) return ensure(instance);
    if (!state.model || !scene()) return microphone.vrm ? microphone : null;
    if (microphone.vrm !== state.model) {
      microphone.bind(state.model, scene(), { vrmVersion: version() });
      microphone.setSettings(microphone.settings);
    }
    return microphone;
  }

  return { ensure, bind, current: forCurrent };
}
