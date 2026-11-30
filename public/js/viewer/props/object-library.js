/** Resources are owned by templates, rather than each clone of their scene nodes. */
function resources(root, result = new Set()) {
  root?.traverse(node => {
    if (node.geometry?.dispose) result.add(node.geometry);
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!material) continue;
      result.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) result.add(value);
    }
  });
  return result;
}

/** Shared GLTF assets, clone registration and resource lifetime; opens no loader on import. */
export function createObjectLibrary({ getLoader, resolveUrl, getScene,
  prepareTemplate = () => {}, onLoaded = () => {}, onLoadFailed = () => {},
  createForKey, logger = console }) {
  const templates = Object.create(null), instances = new Map(), pending = new Map();
  const active = new Map(), spawning = new Map();
  const templateResources = new Set(), disposedResources = new WeakSet();
  let sequence = 0, disposed = false;

  function disposeResources(values, protectedResources = new Set()) {
    for (const resource of values) {
      if (protectedResources.has(resource) || disposedResources.has(resource)) continue;
      disposedResources.add(resource);
      try { resource.dispose?.(); }
      catch (error) { logger.warn('[objects] resource disposal failed:', error); }
    }
  }

  function register(key, instance, { attach = true } = {}) {
    if (disposed || !instance) return null;
    instance.name = `${key}_${sequence++}`;
    if (attach) getScene().add(instance);
    instances.set(instance.name, instance);
    return instance;
  }

  function create(key) {
    if (disposed || !templates[key]) return null;
    return register(key, templates[key].clone(true));
  }

  function release(instance) {
    if (!instance) return;
    const protectedResources = new Set(templateResources);
    for (const other of instances.values()) if (other !== instance) resources(other, protectedResources);
    instance.removeFromParent();
    if (instances.get(instance.name) === instance) instances.delete(instance.name);
    // A caller may add private materials to a clone. Release only those that
    // neither a template nor another live clone still references.
    disposeResources(resources(instance), protectedResources);
  }

  function load(key, file) {
    if (disposed) return Promise.reject(new Error('Object library has been disposed'));
    if (templates[key]) return Promise.resolve(templates[key]);
    if (pending.has(key)) return pending.get(key);
    let object = null;
    const loadedResources = new Set();
    // Only resolve inside the loader callback. Preparation runs in the promise
    // chain, where an exception rejects the request instead of leaving it pending.
    const request = Promise.resolve().then(() => {
      if (disposed) throw new Error('Object library has been disposed');
      const url = resolveUrl(file);
      if (!url) throw new Error(`Object asset unavailable: ${file}`);
      return new Promise((resolve, reject) => getLoader().load(url, resolve, undefined, reject));
    }).then(gltf => {
      object = gltf?.scene;
      if (!object?.isObject3D) throw new Error(`Object asset has no scene: ${file}`);
      resources(object, loadedResources);
      if (disposed) throw new Error('Object library has been disposed');
      object.traverse(node => {
        if (!node.isMesh) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (material) { material.metalness = 0.5; material.roughness = 1; }
        }
      });
      prepareTemplate(key, object);
      resources(object, loadedResources);
      if (disposed) throw new Error('Object library has been disposed');
      templates[key] = object;
      onLoaded(key, object);
      if (disposed) throw new Error('Object library has been disposed');
      for (const resource of loadedResources) {
        disposedResources.delete(resource);
        templateResources.add(resource);
      }
      return object;
    }).catch(error => {
      if (templates[key] === object) delete templates[key];
      if (object) {
        try { onLoadFailed(key, object); }
        catch (rollbackError) { logger.warn('[objects] load rollback failed:', rollbackError); }
        resources(object, loadedResources);
        object.removeFromParent();
        disposeResources(loadedResources, templateResources);
      }
      throw error;
    }).finally(() => { if (pending.get(key) === request) pending.delete(key); });
    pending.set(key, request);
    return request;
  }

  async function createActive(key) {
    // A duplicate UI request must not run spawn/physics policy a second time.
    if (disposed || active.has(key) || spawning.has(key)) return;
    const token = {};
    spawning.set(key, token);
    try {
      if (!templates[key]) await load(key, `${key}.glb`);
      if (disposed || spawning.get(key) !== token) return;
      const instance = createForKey ? createForKey(key) : create(key);
      if (instance) active.set(key, instance.name);
      return instance;
    } finally {
      if (spawning.get(key) === token) spawning.delete(key);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    const owned = new Set(templateResources);
    for (const instance of instances.values()) { resources(instance, owned); instance.removeFromParent(); }
    instances.clear();
    active.clear(); spawning.clear();
    for (const key of Object.keys(templates)) { resources(templates[key], owned); delete templates[key]; }
    templateResources.clear();
    disposeResources(owned);
  }

  return { templates, instances, active, load, create, createActive, register, release,
    isCreating: key => spawning.has(key),
    retire: key => spawning.delete(key), dispose };
}
