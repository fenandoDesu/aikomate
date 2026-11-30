import * as THREE from 'three';
import { VRMUtils } from '@pixiv/three-vrm';
import { createAvatarRuntimeState } from '../runtime/avatar-state.js';

/** Loads independent model instances, with rollback before publication. */
export function createAvatarRepository({ loader, resolveUrl, reportError, detectVersion, resolveSpawn,
  prepareInstance, disposeInstance, disposeModel, entryStartY, random = Math.random, logger = console }) {
  async function loadModel(entry, avatarPath, options) {
    // GLTFLoader parses a new scene for every load. Its file cache contains bytes,
    // so toggling the process-wide THREE.Cache flag is unnecessary and races other loads.
    const gltf = await loader.loadAsync(resolveUrl(avatarPath));
    const model = gltf?.userData?.vrm;
    if (!model?.scene) {
      if (gltf?.scene) { gltf.scene.removeFromParent(); VRMUtils.deepDispose(gltf.scene); }
      throw new Error(`VRM missing from avatar file: ${avatarPath}`);
    }
    let instance;
    try {
      const version = detectVersion(gltf);
      const { position, configPosition, display } = resolveSpawn(entry, options);
      const { x: offsetX, y: offsetY, z: offsetZ } = position;
      const runtime = createAvatarRuntimeState();
      if (display) runtime.homeDisplayId = display.id;
      instance = {
        id: entry.id, vrm: model, mixer: new THREE.AnimationMixer(model.scene), version, avatarPath,
        offsetX, offsetY, offsetZ,
        lastAppliedConfigPosition: { ...position },
        // A focus switch must not mistake a centered spawn for a new disk-position edit.
        lastSeenConfigPosition: { ...(configPosition || position) },
        swayPhase: random() * Math.PI * 2, dragging: false, entryPending: true,
        brightness: Number.isFinite(Number(entry?.brightness)) ? Number(entry.brightness) : 0.7,
        shadowStrength: Number.isFinite(Number(entry?.shadowStrength)) ? Number(entry.shadowStrength) : 0.8,
        runtime,
      };
      model.scene.position.set(offsetX, entryStartY + offsetY, offsetZ);
      prepareInstance(instance, entry, options);
      return instance;
    } catch (error) {
      // Initialization can allocate controls, timers and helpers before failing.
      // Use full instance teardown once that owner exists, not just GPU disposal.
      try { if (instance) disposeInstance(instance); else disposeModel(model); }
      catch (cleanupError) { logger.error('[avatars] initialization rollback failed:', cleanupError); }
      throw error;
    }
  }

  async function load(entry, options = {}) {
    const avatarPath = String(entry?.avatarPath || '').trim();
    if (!avatarPath) return null;
    try {
      return await loadModel(entry, avatarPath, options);
    } catch (error) {
      logger.error('[avatars] initialization failed:', avatarPath, error);
      reportError(error);
      return null;
    }
  }

  return { load };
}
