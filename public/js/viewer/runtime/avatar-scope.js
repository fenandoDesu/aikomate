import { createAvatarRuntimeState } from './avatar-state.js';

/**
 * Temporarily binds one avatar for a synchronous callback. Nested scopes restore
 * the previous live model, unless the callback selected a new permanent primary.
 */
export function createAvatarScope({ instances, binding, syncConvention, syncDragging }) {
  function restore(previous, previousModel, primaryId) {
    const current = binding.read();
    const previousStillLoaded = previous && instances.get(previous.id) === previous && previous.vrm === previousModel;
    const target = current.primaryId !== primaryId
      ? instances.get(current.primaryId)
      : previousStillLoaded ? previous : instances.get(current.primaryId);
    if (!target?.vrm) { binding.clear(); return; }
    try { binding.bind(target); }
    catch (error) { binding.clear(); throw error; }
  }

  return {
    run(instance, callback) {
      if (!instance?.vrm) return callback();
      instance.runtime ||= createAvatarRuntimeState();
      const current = binding.read();
      if (current.id === instance.id && current.model === instance.vrm) {
        try { syncConvention(instance); return callback(); }
        finally { syncDragging(instance); }
      }
      const previous = instances.get(current.id), previousModel = previous?.vrm;
      // The map can already contain a replacement for the still-bound model.
      // Never serialize that old model's globals into the replacement runtime.
      if (previous && previousModel === current.model) binding.capture(previous);
      const wasPublished = instances.get(instance.id) === instance;
      let entered = false;
      try {
        binding.bind(instance);
        entered = true;
        return callback();
      } finally {
        try {
          const active = binding.read();
          if (entered && active.id === instance.id && active.model === instance.vrm
            && (!wasPublished || instances.get(instance.id) === instance)) binding.capture(instance);
        } finally {
          // Restore even when binding partially failed or capture threw.
          restore(previous, previousModel, current.primaryId);
        }
      }
    },
  };
}
