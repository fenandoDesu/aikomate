/** Teardown is idempotent and each resource gets its cleanup even if another fails. */
export function createAvatarDisposer({ getPublishedInstance, clearAttachments, clearReading, invalidateClips,
  releaseDrag, disposeContactShadow, disposeModel, cancelEntry = () => {}, cancelSpeech = () => {}, cancelPlayback = () => {}, cancelPetting = () => {}, cancelMusic = () => {}, cancelSeat = () => {}, cancelRest = () => {}, cancelFall = () => {}, logger = console }) {
  const disposed = new WeakSet();
  function attempt(label, cleanup) {
    try { cleanup(); }
    catch (error) { logger.warn(`[avatars] ${label} cleanup failed:`, error); }
  }
  return function dispose(instance) {
    if (!instance || disposed.has(instance)) return;
    disposed.add(instance);
    // Rollback can share an ID with a live model. Only the published owner may
    // remove resources keyed by ID; model-owned resources are always released.
    if (getPublishedInstance(instance.id) === instance) {
      attempt('attachments', () => clearAttachments(instance.id));
      attempt('reading', () => clearReading(instance.id));
      attempt('animation cache', () => invalidateClips(instance.id));
      attempt('drag', () => releaseDrag(instance.id));
    }
    attempt('falling', () => cancelFall(instance));
    attempt('surface seat', () => cancelSeat(instance));
    attempt('rest clips', () => cancelRest(instance));
    attempt('music', () => cancelMusic(instance));
    attempt('petting', () => cancelPetting(instance));
    attempt('playback', () => cancelPlayback(instance));
    attempt('entry animation', () => cancelEntry(instance));
    attempt('speech animation', () => cancelSpeech(instance));
    const microphone = instance.microphoneIk, controller = instance.animController;
    instance.microphoneIk = null; instance.animController = null;
    attempt('microphone', () => microphone?.dispose());
    attempt('animation controller', () => controller?.clear?.());
    const target = instance.lookTarget;
    instance.lookTarget = null;
    if (target) {
      attempt('look target binding', () => {
        if (instance.vrm?.lookAt?.target === target) instance.vrm.lookAt.target = null;
      });
      attempt('look target', () => target.removeFromParent());
    }
    const plane = instance.shadowPlane;
    instance.shadowPlane = null;
    if (plane) {
      attempt('legacy shadow node', () => plane.removeFromParent());
      attempt('legacy shadow geometry', () => plane.geometry?.dispose?.());
      for (const material of Array.isArray(plane.material) ? plane.material : [plane.material]) {
        attempt('legacy shadow material', () => material?.dispose?.());
      }
    }
    if (instance.contactShadow) attempt('contact shadow', () => disposeContactShadow(instance));
    if (instance.mixer) {
      attempt('mixer actions', () => instance.mixer.stopAllAction());
      attempt('mixer bindings', () => instance.mixer.uncacheRoot(instance.vrm.scene));
    }
    attempt('model', () => disposeModel(instance.vrm));
  };
}

/** Retire the selected model without deleting a successor published by teardown.
 * Bindings are live ports because cancellation/disposal callbacks can rebind the
 * viewer. Only references still owned by the retired model are cleared.
 */
export function createFocusedAvatarDisposer({ instances, primaryId, model, lookTarget,
  unbind, disposeInstance, disposeModel, purge, clearLookTarget, removeLookTarget }) {
  return function disposeFocused() {
    const id = primaryId();
    if (id && instances.has(id)) {
      const instance = instances.get(id), target = instance.lookTarget;
      unbind();
      disposeInstance(instance);
      if (instances.get(id) === instance) instances.delete(id);
      if (target && lookTarget() === target) clearLookTarget();
      purge();
      return;
    }
    const doomed = model();
    if (!doomed) return;
    const target = lookTarget();
    unbind();
    disposeModel(doomed);
    purge();
    if (target) {
      removeLookTarget(target);
      if (lookTarget() === target) clearLookTarget();
    }
  };
}
