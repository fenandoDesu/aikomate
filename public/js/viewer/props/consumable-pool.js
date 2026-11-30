import { applyConsumableLightFactor, buildCenteredConsumablePivot, computeBallRadiusFromInstance,
  sanitizeConsumableInstance, scalePhysicsObjectToSize } from './consumable-models.js';

/** Prepared food/drink models and one reusable instance per key, plus transient overflow. */
export function createConsumablePool({ getRaw, getDefinition, getScene, instances, register, releaseInstance,
  compile, onRelease = () => {}, defaultLightFactor = 1, logger = console }) {
  const templates = Object.create(null);
  const metadata = Object.create(null);
  const entries = new Map();
  const owned = new Map();
  const compiling = new Map();
  const retired = new WeakSet();
  const releases = new Set();
  let disposed = false;

  function releaseNodes(nodes) {
    const fresh = nodes.filter(node => node && !retired.has(node));
    for (const node of fresh) {
      retired.add(node);
      node.removeFromParent();
      if (instances.get(node.name) === node) instances.delete(node.name);
    }
    const finish = () => {
      for (const node of fresh) {
        try { releaseInstance(node); }
        catch (error) { logger.warn('[consumables] release failed:', error); }
      }
    };
    const waiting = [...releases, ...nodes.map(node => compiling.get(node)).filter(Boolean)];
    if (!waiting.length) {
      finish();
      return;
    }
    // Detached nodes are no longer available for acquisition. Their materials
    // stay alive until GPU warmup stops referencing this generation.
    const task = Promise.all(waiting).then(finish).finally(() => releases.delete(task));
    releases.add(task);
  }

  function warm(instance) {
    if (compiling.has(instance)) return;
    const task = Promise.resolve().then(() => {
      if (!disposed && !retired.has(instance)) return compile(instance);
    }).catch(error => {
      if (!disposed && !retired.has(instance)) logger.warn('[consumables] GPU warmup failed:', error);
    }).finally(() => compiling.delete(instance));
    compiling.set(instance, task);
  }

  function prepare(key) {
    if (disposed) return null;
    if (templates[key]) return templates[key];
    const definition = getDefinition(key);
    const raw = getRaw(key);
    if (!raw || !Number.isFinite(definition?.targetSize) || definition.targetSize <= 0) return null;
    const clone = raw.clone(true);
    let pivot = null;
    try {
      sanitizeConsumableInstance(clone, key);
      // Materials are mutable brightness state. Geometry/textures continue to
      // belong to the raw asset, while every prepared model owns its materials.
      const materials = new Map();
      const copyMaterial = material => {
        if (!material) return material;
        if (!materials.has(material)) materials.set(material, material.clone());
        return materials.get(material);
      };
      clone.traverse(node => {
        if (node.isMesh && node.material) node.material = Array.isArray(node.material)
          ? node.material.map(copyMaterial) : copyMaterial(node.material);
      });
      applyConsumableLightFactor(clone, definition.lightFactor ?? defaultLightFactor);
      scalePhysicsObjectToSize(clone, definition.targetSize);
      pivot = buildCenteredConsumablePivot(clone);
      pivot.visible = false;
      metadata[key] = { ballRadiusWorld: computeBallRadiusFromInstance(pivot) };
      templates[key] = pivot;
      return pivot;
    } catch (error) {
      releaseNodes([pivot || clone]);
      throw error;
    }
  }

  function reset(instance, key) {
    instance.visible = false;
    instance.position.set(0, -9999, 0);
    instance.rotation.set(0, 0, 0);
    instance.quaternion.identity();
    if (templates[key]) instance.scale.copy(templates[key].scale);
    else instance.scale.setScalar(1);
    instance.updateMatrixWorld(true);
  }

  function track(key, instance) {
    if (!owned.has(key)) owned.set(key, new Set());
    owned.get(key).add(instance);
    warm(instance);
    return instance;
  }

  function prime(key) {
    if (disposed) return null;
    if (entries.has(key)) return entries.get(key).instance;
    const template = prepare(key);
    if (!template) return null;
    const instance = template.clone(true);
    instance.name = `${key}_pool`;
    try {
      reset(instance, key);
      getScene().add(instance);
      instances.set(instance.name, instance);
      entries.set(key, { instance, inUse: false });
      return track(key, instance);
    } catch (error) {
      entries.delete(key);
      releaseNodes([instance]);
      invalidate(key);
      throw error;
    }
  }

  function acquire(key) {
    if (!prime(key)) return null;
    const entry = entries.get(key);
    if (entry.inUse) return null;
    entry.inUse = true;
    return entry.instance;
  }

  function create(key) {
    const pooled = acquire(key);
    if (pooled) return pooled;
    const template = prepare(key);
    if (!template) return null;
    const instance = register(key, template.clone(true), { attach: false });
    if (!instance) return null;
    instance.visible = false;
    // Overflow never replaces the reserved pool slot while it is in use.
    return track(key, instance);
  }

  function release(key, instance) {
    if (disposed || !owned.get(key)?.has(instance)) return false;
    const entry = entries.get(key);
    if (entry?.instance === instance) {
      entry.inUse = false;
      reset(instance, key);
      instances.set(instance.name, instance);
    } else {
      owned.get(key).delete(instance);
      releaseNodes([instance]);
    }
    onRelease(instance);
    return true;
  }

  function invalidate(key) {
    const nodes = [...(owned.get(key) || [])];
    if (templates[key]) nodes.push(templates[key]);
    owned.delete(key);
    entries.delete(key);
    delete templates[key];
    delete metadata[key];
    releaseNodes(nodes);
  }

  return {
    templates, metadata, entries, prepare, prime, acquire, create, release, invalidate,
    dispose() {
      if (!disposed) {
        disposed = true;
        for (const key of new Set([...owned.keys(), ...Object.keys(templates)])) invalidate(key);
      }
      return Promise.all([...releases]);
    },
  };
}
