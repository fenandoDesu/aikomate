import { Euler, MathUtils } from 'three';
import { getPropAttachDef, listPropAttachDebugRows, normalizeVrmVersion } from '../../avatar-anim/prop-attach.js';

const HELD_PROPS = ['book', 'phone', 'plushie'];

/** Debug edits select a holder/version without taking ownership of spawned prop lifetimes. */
export function createPropEditor({ inspector, read, calibration, pivots, syncBook, tickConsumable,
  scope, spawn, detach, gizmo, readConsumableTransform, api, interval,
  now = () => performance.now(), onPreviewError = () => {} }) {
  let selectedPropId = 'book';
  let selectedVersion = null;
  let lastSent = 0;
  let disposed = false;
  const euler = new Euler();

  function version(preferred = null) {
    const explicit = String(preferred || '').toUpperCase();
    if (explicit === 'VRM0' || explicit === 'VRM1') return explicit;
    if (selectedVersion) return selectedVersion;
    return normalizeVrmVersion(inspector().target()?.version || read().version || 'VRM1');
  }

  function setVersion(value) {
    selectedVersion = normalizeVrmVersion(value);
    send(true);
    return selectedVersion;
  }

  function applyLive(propId) {
    const id = String(propId || '').trim();
    if (HELD_PROPS.includes(id)) {
      for (const [avatarId, pivot] of pivots(id)) {
        const holderVersion = normalizeVrmVersion(read().instances.get(avatarId)?.version || read().version);
        calibration.apply(pivot, id, holderVersion);
        if (id === 'book') syncBook(avatarId);
      }
      return;
    }
    if (read().consumableKey === id) tickConsumable();
  }

  function attached(avatarId) {
    const id = String(avatarId || '').trim();
    const result = HELD_PROPS.filter(prop => id && pivots(prop).has(id));
    const { offer, consumableKey } = read();
    if (offer.attachedToHands && String(offer.recipientId || '').trim() === id && consumableKey) result.push(consumableKey);
    return result;
  }

  function state() {
    return inspector().withTarget(instance => {
      const editVersion = version();
      const controls = gizmo();
      return {
        modelLoaded: Boolean(instance?.vrm), vrmVersion: editVersion,
        holderVrmVersion: normalizeVrmVersion(instance?.version || read().version || 'VRM1'),
        selectedAvatarId: instance?.id ? String(instance.id) : null,
        selectedAvatarLabel: instance ? inspector().label(instance) : null,
        selectedPropId, gizmoMode: controls.mode, gizmoVisible: controls.visible,
        gizmoAttached: Boolean(controls.visible && controls.controls?.object),
        avatars: inspector().options(), props: listPropAttachDebugRows(editVersion, attached(instance?.id)),
      };
    });
  }

  function send(force = false) {
    const bridge = api();
    if (disposed || !bridge?.sendViewerPropDebugState) return;
    const at = now();
    if (!force && at - lastSent < interval) return;
    lastSent = at;
    bridge.sendViewerPropDebugState(state());
  }

  function set(propId, patch = {}, { applyLive: live = true, vrmVersion = null, valueSpace = null } = {}) {
    if (propId) selectedPropId = String(propId);
    selectedVersion = version(vrmVersion);
    const next = calibration.set(propId, selectedVersion, patch, valueSpace);
    // While dragging, the gizmo already holds the visible pose; replaying saved settings would fight it.
    if (live && !gizmo().controls?.dragging) applyLive(propId);
    send(true);
    return next;
  }

  function reset(propId, vrmVersion = null) {
    if (propId) selectedPropId = String(propId);
    selectedVersion = version(vrmVersion);
    const next = calibration.reset(propId, selectedVersion);
    applyLive(propId);
    send(true);
    return next;
  }

  function preview(propId, attached = true) {
    const def = getPropAttachDef(propId);
    if (disposed || !def || def.kind !== 'held') return;
    if (propId) selectedPropId = String(propId);
    const instance = inspector().target();
    if (!instance?.vrm) return;
    if (!attached) {
      scope(instance, () => detach(def.id, instance.id));
      send(true);
      return;
    }
    // The attachment owner guards async model/roster replacement. Observe its promise here;
    // finishing a preview only republishes current state, never restores the old selection.
    const pending = spawn(def.id, instance.id);
    if (pending) void Promise.resolve(pending).then(() => send(true)).catch(onPreviewError);
  }

  function select(propId) {
    const id = String(propId || '').trim();
    selectedPropId = getPropAttachDef(id) ? id : null;
    send(true);
  }

  function setMode(mode) { gizmo().setMode(mode); send(true); }
  function setVisible(value) {
    const result = gizmo().setVisible(value);
    send(true);
    return result;
  }

  function object(propId = selectedPropId) {
    const instance = inspector().target();
    const id = String(propId || '').trim();
    if (!instance?.id || !id) return null;
    if (HELD_PROPS.includes(id)) return pivots(id).get(instance.id) || null;
    const { consumableKey, offer, object } = read();
    return consumableKey === id && offer.attachedToHands && object
      && String(offer.recipientId || '').trim() === String(instance.id) ? object : null;
  }

  function heldTransform(object) {
    euler.setFromQuaternion(object.quaternion, 'XYZ');
    return {
      position: { x: object.position.x, y: object.position.y, z: object.position.z },
      rotation: { x: MathUtils.radToDeg(euler.x), y: MathUtils.radToDeg(euler.y), z: MathUtils.radToDeg(euler.z) },
    };
  }

  function persistGizmo() {
    const object = gizmo().controls?.object;
    if (!object || !selectedPropId) return;
    const consumable = getPropAttachDef(selectedPropId)?.kind === 'consumable';
    const transform = consumable ? readConsumableTransform(object) ?? heldTransform(object) : heldTransform(object);
    // The book pivot is parented under its normalized frame, so gizmo saves must not be converted twice.
    const options = { applyLive: true };
    if (selectedPropId === 'book' && version() === 'VRM1') options.valueSpace = 'normalized';
    set(selectedPropId, transform, options);
  }

  function draggingConsumable() {
    return Boolean(gizmo().controls?.dragging && selectedPropId && getPropAttachDef(selectedPropId)?.kind === 'consumable');
  }

  return { version, setVersion, applyLive, state, send, set, reset, preview, select,
    setMode, setVisible, object, persistGizmo, draggingConsumable,
    resetVersion: () => { selectedVersion = null; }, dispose: () => { disposed = true; } };
}
