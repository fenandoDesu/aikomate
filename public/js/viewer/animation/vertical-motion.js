/** Cancellable Y tweens retain their model and never consult another avatar's globals. */
export function createAvatarVerticalMotion({
  getPublishedInstance,
  isLocked = () => false,
  now = () => performance.now(),
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
}) {
  const byModel = new WeakMap();
  const active = new Set();
  let disposed = false;

  function cancel(model) {
    const motion = model && byModel.get(model);
    if (!motion) return;
    if (motion.frame != null) cancelFrame(motion.frame);
    byModel.delete(model);
    active.delete(motion);
  }

  function start(instance, targetY, duration = 1) {
    const model = instance?.vrm;
    if (disposed || !model?.scene || !Number.isFinite(targetY) || !Number.isFinite(duration)
      || duration < 0 || !Number.isFinite(model.scene.position.y)
      || getPublishedInstance(instance.id) !== instance || isLocked(instance)) return false;
    cancel(model);
    if (duration === 0) { model.scene.position.y = targetY; return true; }
    const motion = { model, frame: null, start: model.scene.position.y, startedAt: now() };
    byModel.set(model, motion);
    active.add(motion);
    const update = () => {
      motion.frame = null;
      // A queued callback may outlive cancelAnimationFrame. It must not cancel its successor.
      if (byModel.get(model) !== motion) return;
      if (disposed || getPublishedInstance(instance.id) !== instance
        || instance.vrm !== model || isLocked(instance)) { cancel(model); return; }
      const progress = Math.min(1, Math.max(0, (now() - motion.startedAt) / (duration * 1000)));
      model.scene.position.y = motion.start + (targetY - motion.start) * progress;
      if (progress < 1) motion.frame = requestFrame(update);
      else cancel(model);
    };
    motion.frame = requestFrame(update);
    return true;
  }

  function dispose() {
    disposed = true;
    for (const motion of [...active]) cancel(motion.model);
  }

  return { start, cancel, dispose };
}
