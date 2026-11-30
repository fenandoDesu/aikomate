import { createAvatarRuntimeState } from './avatar-state.js';

/** Permanent focus changes preserve the demoted avatar's animation and actual bound runtime. */
export function createPrimaryBinding({ instances, scene, read, state, runtime, presentation,
  standY, spawnZ, entryStartY, log = () => {} }) {
  function unbind() {
    const current = read();
    if (!current.model && !current.primaryId) {
      state.clearSelection();
      return;
    }
    const previous = current.primaryId ? instances.get(current.primaryId) : null;
    const bound = current.boundId ? instances.get(current.boundId) : null;
    // A temporary scope can own the globals while another avatar owns permanent focus.
    if (bound?.vrm === current.model) runtime.capture(bound);
    if (previous) {
      const root = previous.vrm?.scene;
      if (root) {
        previous.offsetX = root.position.x;
        previous.offsetY = root.position.y - standY;
        previous.offsetZ = root.position.z;
        previous.hasBeenLaidOut = true;
        previous.lastAppliedConfigPosition = {
          x: previous.offsetX, y: previous.offsetY, z: previous.offsetZ,
        };
      }
      if (previous.vrm?.lookAt) previous.vrm.lookAt.target = null;
    }
    // Demotion does not stop clips or clear avatar-owned props.
    state.clearSelection();
    state.clearModel();
  }

  function bind(instance, { resetPosition = false, playEntry = false, lightBind = false } = {}) {
    if (!instance?.vrm) return;
    const current = read();
    if ((current.primaryId && current.primaryId !== instance.id)
      || (current.model && current.model !== instance.vrm)) unbind();
    instance.runtime ||= createAvatarRuntimeState();
    runtime.ensure(instance);
    state.select(instance.id);
    runtime.apply(instance);

    const model = read().model;
    if (model.scene.parent !== scene) scene.add(model.scene);
    model.scene.visible = true;
    const starting = !read().initialized;
    const entering = playEntry || starting || instance.entryPending === true;
    if (resetPosition) { instance.offsetX = 0; instance.offsetY = 0; }
    if (entering) {
      instance.offsetZ = spawnZ;
      model.scene.position.set(instance.offsetX, entryStartY + instance.offsetY, spawnZ);
    }
    model.scene.rotation.y = presentation.forwardYaw(instance.version);
    model.scene.updateMatrixWorld(true);
    const size = instance.runtime.sizeCm || presentation.measure(model);
    state.setSize(size);
    instance.runtime.sizeCm = size;
    presentation.refreshHitboxes();
    // Speech rebinds avoid material/shadow rebuilds on the reply path.
    if (!lightBind) presentation.rebuild(model);
    runtime.ensureLookAt(instance);
    state.setLookTarget(instance.lookTarget);
    if (starting) presentation.start();
    if (!lightBind) presentation.refreshLayout();
    if (entering) {
      instance.entryPending = false;
      presentation.entry();
    }
    log(`[multi-avatar] focused "${instance.id}" at x=${Number(instance.offsetX).toFixed(2)} y=${model.scene.position.y.toFixed(2)} entry=${entering}`);
  }

  /** Abandon a failed publication without capturing its potentially invalid runtime.
   * Model identity and registry ownership protect a newer same-ID selection.
   * Ordinary demotion still uses unbind() and retains its capture guarantees.
   */
  function discard(instance) {
    if (!instance?.vrm) return false;
    const current = read();
    const selected = current.primaryId === instance.id && instances.get(instance.id) === instance;
    const bound = current.model === instance.vrm
      || (!current.model && (selected || current.boundId === instance.id));
    if (!selected && !bound) return false;
    try { if (selected) state.clearPrimary(); }
    finally {
      if (bound) {
        try { state.clearBound(); }
        finally { state.clearModel(); }
      }
    }
    return true;
  }

  return { bind, unbind, discard };
}
