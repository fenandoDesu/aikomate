/** Finish simulation before presenting overlays. No frame/actor references are
 * retained, so binding changes and object replacement are observed each frame.
 */
export function createViewerFrameTail({ avatars, simulation, secondary, attachments,
  watchdog, presentation }) {
  function syncOffsets(instance, keepY = null) {
    if (!instance?.vrm?.scene) return;
    instance.offsetX = instance.vrm.scene.position.x;
    if (!keepY?.(instance)) instance.offsetY = instance.vrm.scene.position.y - simulation.standingY();
    instance.offsetZ = instance.vrm.scene.position.z;
  }

  function after({ delta, step, steps }) {
    const primary = avatars.primary(), dragged = avatars.dragged();
    if (dragged && primary && dragged.id !== primary.id && steps > 0) {
      for (let index = 0; index < steps; index++) {
        avatars.scope(dragged, () => simulation.dragStep(step, simulation.time()));
      }
      syncOffsets(dragged);
    }
    // Config observations must not mistake live locomotion for stale offsets.
    // Consumable approach retains its independently owned Y offset.
    syncOffsets(primary, simulation.approaching);
    secondary(delta);
    attachments.readingAttach();
    attachments.plush(delta);
  }

  function empty({ delta }) {
    watchdog();
    secondary(delta);
    attachments.readingOpen(delta);
    attachments.readingAttach();
    attachments.plush(delta);
  }

  function present() {
    presentation.heartbeat();
    presentation.shadow();
    if (presentation.hitboxesEnabled()) {
      presentation.avatarHitboxes();
      presentation.ballHitbox();
    }
    if (presentation.boundsEnabled()) presentation.bounds();
    presentation.tutorial();
    presentation.homeDropZone();
    presentation.sleep();
    presentation.bones();
    presentation.gizmo();
    presentation.sendBones();
    presentation.sendHitboxes();
    presentation.sendProps();
    presentation.sendSeat();
  }

  return { after, empty, present };
}
