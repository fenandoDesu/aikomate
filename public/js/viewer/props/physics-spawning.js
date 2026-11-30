import { MathUtils } from 'three';

/** Publish physics props and own their delayed GPU reveal. Pooled models can
 * reuse object identity, so each food spawn needs its own reveal token.
 * Compilation cannot be cancelled; dispose retires reveals and returns its
 * drain promise so callers can keep shared GPU resources alive until it ends.
 */
export function createPhysicsObjectSpawning({ binding, scene, discoverVolley, radius, metadata,
  placement, motion, compile, requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  random = MathUtils.randFloat, onError = error => console.warn('[consumable] GPU compile failed:', error?.message || error) }) {
  let current = null, disposed = false;
  const pending = new Set();
  function retire() {
    if (current?.frame != null) cancelFrame(current.frame);
    current = null;
  }
  function owns(token) { return !disposed && current === token && binding.read().object === token.instance; }
  function ball(instance) {
    if (disposed) return;
    retire();
    binding.write({ volley: instance, key: 'beach-ball', object: instance });
    instance.scale.set(.2, .2, .2); instance.rotation.set(0, Math.PI / 2, 0);
    const point = placement.ball();
    instance.position.set(point.x, point.y, point.z);
    motion.radius(radius(instance)); motion.depth(instance.position.z); motion.reset();
  }
  function food(instance, key, onReady) {
    if (disposed) return;
    retire();
    const previous = binding.read();
    if (previous.key === 'beach-ball' && previous.object) binding.write({ volley: previous.object });
    else if (!previous.volley) discoverVolley();
    binding.write({ key, object: instance });
    if (!instance.parent) scene().add(instance);
    instance.visible = false;
    instance.rotation.set(MathUtils.degToRad(random(-18, 18)), MathUtils.degToRad(random(-28, 28)), MathUtils.degToRad(random(-12, 12)));
    motion.radius(metadata(key)?.ballRadiusWorld ?? radius(instance));
    motion.reset(); motion.clearGrab();
    const point = placement.food();
    instance.position.set(point.x, point.y, point.z); motion.depth(point.z);
    const token = { instance, frame: null };
    current = token;
    const reveal = () => {
      token.frame = null;
      if (!owns(token)) return;
      instance.visible = true;
      instance.traverse(child => { if (child.isMesh) child.visible = true; });
      onReady?.();
    };
    const task = Promise.resolve().then(() => {
      // A same-stack replacement may retire this spawn before compile begins.
      if (owns(token)) return compile(instance);
    }).catch(error => { if (owns(token)) onError(error); }).finally(() => {
      if (owns(token)) token.frame = requestFrame(reveal);
    });
    pending.add(task);
    void task.then(() => pending.delete(task), () => pending.delete(task));
  }
  function forget(instance) { if (current?.instance === instance) retire(); }
  function dispose() {
    disposed = true; retire();
    return Promise.allSettled([...pending]);
  }
  return { ball, food, forget, dispose };
}
