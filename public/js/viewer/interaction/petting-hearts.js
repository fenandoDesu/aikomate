const HEART_COOLDOWN_MS = 500;

/** Hearts share immutable template geometry/textures and own only cloned materials. */
export function clonePettingHeart(template) {
  if (!template) return null;
  const heart = template.clone(true);
  const materials = new Map();
  const clone = original => {
    if (!original) return original;
    if (!materials.has(original)) {
      const material = original.clone();
      material.transparent = true;
      material.depthWrite = false;
      material.opacity = 1;
      materials.set(original, material);
    }
    return materials.get(original);
  };
  heart.traverse(node => {
    if (!node.isMesh) return;
    node.material = Array.isArray(node.material) ? node.material.map(clone) : clone(node.material);
  });
  return heart;
}

export function disposePettingHeart(heart) {
  heart.removeFromParent();
  const materials = new Set();
  heart.traverse(node => {
    if (!node.isMesh) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (material) materials.add(material);
    }
  });
  for (const material of materials) material.dispose();
}

/** Burst timers and frame callbacks retain the exact avatar/model that was petted. */
export function createPettingHearts({
  getPublishedInstance, getTemplate, express, registerPet,
  now = () => performance.now(), random = Math.random,
  requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  setTimer = setTimeout, clearTimer = clearTimeout, logger = console,
}) {
  const pending = new Set();
  const active = new Set();
  let lastHeartAt = 0;
  let disposed = false;
  const current = owner => !disposed && getPublishedInstance(owner.instance.id) === owner.instance
    && owner.instance.vrm === owner.model;

  function release(record) {
    if (!active.delete(record)) return;
    if (record.frame !== null) cancelFrame(record.frame);
    record.frame = null;
    disposePettingHeart(record.heart);
  }

  function tick(record) {
    if (!active.has(record)) return;
    record.frame = null;
    if (!current(record)) { release(record); return; }
    if (!record.instance.runtime?.petReaction || record.instance.runtime.petReaction.phase === 'idle') {
      express(record.instance);
    }
    const { heart, randomFactor } = record;
    record.life += 0.01;
    record.xMovement += randomFactor / 2200;
    record.zRotation += randomFactor / 8000;
    record.xRotation += randomFactor / 10000;
    heart.position.y = record.startY + record.life * 0.2;
    heart.position.x = record.xMovement;
    heart.rotation.y += 0.03;
    heart.rotation.z += record.zRotation;
    heart.rotation.x += record.xRotation;
    heart.traverse(node => {
      if (!node.isMesh) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (material) material.opacity = 1 - record.life;
      }
    });
    if (record.life < 1) record.frame = requestFrame(() => tick(record));
    else release(record);
  }

  function spawn(owner) {
    if (!current(owner)) return;
    const time = now();
    if (time - lastHeartAt < HEART_COOLDOWN_MS) return;
    lastHeartAt = time;
    const heart = clonePettingHeart(getTemplate());
    if (!heart) return;
    const randomFactor = Math.floor(random() * 11) - 5;
    heart.scale.setScalar(0.04 + randomFactor / 1000);
    heart.rotation.set(0, Math.PI / 2, 0);
    if (owner.head) {
      owner.head.add(heart);
      heart.position.set(0, 0.35, 0.1);
    }
    const record = { ...owner, heart, randomFactor, startY: heart.position.y,
      life: 0, xMovement: 0, zRotation: 0, xRotation: 0, frame: null };
    active.add(record);
    tick(record);
    Promise.resolve(registerPet(owner.instance)).catch(error => {
      logger.warn('[petting] progress update failed:', error?.message || error);
    });
  }

  function burst(instance, intensity, head = instance?.runtime?.body?.head) {
    if (!instance?.vrm || disposed) return;
    const owner = { instance, model: instance.vrm, head };
    const count = Math.min(5, Math.max(0, Math.floor(Number(intensity) || 0)));
    for (let index = 0; index < count; index++) {
      const job = { ...owner, timer: null };
      pending.add(job);
      job.timer = setTimer(() => {
        if (!pending.delete(job)) return;
        spawn(owner);
      }, index * 60);
    }
  }

  function cancel(instance) {
    for (const job of [...pending]) {
      if (job.instance !== instance) continue;
      pending.delete(job);
      clearTimer(job.timer);
    }
    for (const record of [...active]) if (record.instance === instance) release(record);
  }

  return { burst, cancel, dispose() {
    disposed = true;
    for (const job of pending) clearTimer(job.timer);
    pending.clear();
    for (const record of [...active]) release(record);
  } };
}
