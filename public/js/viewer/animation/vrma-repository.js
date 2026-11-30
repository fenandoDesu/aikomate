import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMUtils } from '@pixiv/three-vrm';
import { VRMAnimationLoaderPlugin, createVRMAnimationClip, VRMLookAtQuaternionProxy } from '@pixiv/three-vrm-animation';

/** Exporters sometimes give LookAt/expression nodes channels their extensions cannot parse. */
export class VrmaChannelSanitizePlugin {
  constructor(parser) {
    this.parser = parser;
  }

  get name() {
    return "AikoMate_VRMA_channel_sanitize";
  }

  beforeRoot() {
    const json = this.parser?.json;
    const ext = json?.extensions?.VRMC_vrm_animation;
    if (!ext || !Array.isArray(json?.animations)) return;

    const lookAtIndex = ext.lookAt?.node;
    const expressionNodes = new Set();
    for (const group of [ext.expressions?.preset, ext.expressions?.custom]) {
      if (!group || typeof group !== "object") continue;
      for (const entry of Object.values(group)) {
        if (entry?.node != null) expressionNodes.add(entry.node);
      }
    }

    let dropped = 0;
    for (const anim of json.animations) {
      if (!Array.isArray(anim?.channels)) continue;
      const next = [];
      for (const channel of anim.channels) {
        const node = channel?.target?.node;
        const path = channel?.target?.path;
        if (lookAtIndex != null && node === lookAtIndex && path !== "rotation") {
          dropped += 1;
          continue;
        }
        if (expressionNodes.has(node) && path !== "translation") {
          dropped += 1;
          continue;
        }
        next.push(channel);
      }
      anim.channels = next;
    }
    if (dropped > 0) {
      console.warn(
        `[vrma] dropped ${dropped} incompatible channel(s) (e.g. LookAt translation)`,
      );
    }
  }
}

export function ensureVrmLookAtProxy(ownerVrm) {
  if (!ownerVrm?.lookAt || !ownerVrm.scene) return;
  const existing = ownerVrm.scene.children.find((obj) => obj instanceof VRMLookAtQuaternionProxy);
  if (existing) {
    if (!existing.name) existing.name = "VRMLookAtQuaternionProxy";
    return;
  }
  const proxy = new VRMLookAtQuaternionProxy(ownerVrm.lookAt);
  proxy.name = "VRMLookAtQuaternionProxy";
  ownerVrm.scene.add(proxy);
}

function sanitizeVrmaClipForVrm(clip, ownerVrm) {
  if (!clip || !ownerVrm?.scene) return clip;
  ensureVrmLookAtProxy(ownerVrm);
  const root = ownerVrm.scene;
  const kept = [];
  let dropped = 0;
  for (const track of clip.tracks) {
    const trackName = String(track?.name || "");
    const nodeName = trackName.split(".")[0];
    if (!nodeName) {
      dropped += 1;
      continue;
    }
    if (nodeName === "VRMLookAtQuaternionProxy") {
      kept.push(track);
      continue;
    }
    const node = THREE.PropertyBinding.findNode(root, nodeName);
    if (!node) {
      dropped += 1;
      continue;
    }
    kept.push(track);
  }
  if (dropped > 0 && kept.length === 0) {
    console.warn(
      `[vrma] all ${dropped} track(s) failed to bind — clip will be empty`,
    );
  }
  clip.tracks = kept;
  return clip;
}

function createVrmaLoader() {
  const loader = new GLTFLoader();
  loader.register(parser => new VrmaChannelSanitizePlugin(parser));
  loader.register(parser => new VRMAnimationLoaderPlugin(parser));
  return loader;
}

function disposeLoadedRoot(gltf, ownerVrm) {
  const root = gltf?.scene;
  if (root && root !== ownerVrm.scene) VRMUtils.deepDispose(root);
}

/** Cache clips by avatar identity; asynchronous conversion always uses the request's skeleton. */
export function createVrmaClipRepository({ loader = createVrmaLoader(), createClip = createVRMAnimationClip, dispose = disposeLoadedRoot, capacity = 6 } = {}) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new TypeError('VRMA cache capacity must be a positive integer.');
  const cache = new Map();

  function remember(key, entry) {
    cache.delete(key);
    cache.set(key, entry);
    while (cache.size > capacity) cache.delete(cache.keys().next().value);
  }

  const cacheKey = (path, owner) => `${owner?.id || owner?.vrm?.uuid || owner?.path}::${path}`;

  function load(path, owner) {
    const ownerVrm = owner?.vrm;
    if (!ownerVrm) return Promise.reject(new Error(`VRMA load without active VRM: ${path}`));
    ensureVrmLookAtProxy(ownerVrm);
    const key = cacheKey(path, owner);
    const cached = cache.get(key);
    if (cached) {
      remember(key, cached);
      return cached.promise;
    }
    const entry = {};
    entry.promise = new Promise((resolve, reject) => {
      loader.load(path, gltf => {
        try {
          const animations = gltf.userData?.vrmAnimations;
          if (!animations?.length) throw new Error(`VRMA not found: ${path}`);
          const clip = createClip(animations[0], ownerVrm);
          sanitizeVrmaClipForVrm(clip, ownerVrm);
          resolve(clip);
        } catch (error) {
          // A throw from an asynchronous loader callback does not reject its outer Promise.
          reject(error);
        } finally {
          dispose(gltf, ownerVrm);
        }
      }, undefined, reject);
    });
    entry.promise.catch(() => {
      // A rejected old request must not evict a replacement loaded after invalidation.
      if (cache.get(key) === entry) cache.delete(key);
    });
    remember(key, entry);
    return entry.promise;
  }

  function invalidateAvatar(avatarId) {
    const prefix = `${avatarId}::`;
    for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
  }

  return { load, invalidateAvatar, invalidateClip: (path, owner) => cache.delete(cacheKey(path, owner)), clear: () => cache.clear() };
}
