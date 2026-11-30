import * as THREE from 'three';
import { createBookAttachFrame, syncBookAttachFrame } from '../../avatar-anim/book-attach.js';
import { createBookController } from '../../avatar-anim/book-controller.js';
import { createPlushSway } from '../../props/plush-sway.mjs';

const avatarId = value => String(value || '').trim();

/** Raw skinned wrists keep props at the rendered hand, unlike synthetic rig origins. */
export function heldPropParent(kind, model, body) {
  const raw = bone => model?.humanoid?.getRawBoneNode?.(bone);
  if (kind === 'phone') return raw('leftHand') || body?.leftHand || null;
  if (kind === 'book') return raw('rightHand') || body?.rightHand || null;
  return raw('chest') || body?.chest || raw('spine') || body?.spine || null;
}

function bookAxes(model, body) {
  return model?.humanoid?.getNormalizedBoneNode?.('rightHand') || heldPropParent('book', model, body);
}

/** Per-avatar prop transactions. Loads retain the exact avatar/model/session owner. */
export function createHeldProps({ getInstance, ensureSkeleton, hasTemplate, loadTemplate, createInstance,
  releaseInstance, getVersion, applyTransform, getReadingSession, setReadingSession,
  bookFiles, onChanged = () => {}, random = Math.random, logger = console,
  makeBookController = createBookController, makePlushSway = createPlushSway }) {
  const states = new Map(['phone', 'plushie', 'book'].map(kind => [kind, {
    pivots: new Map(), records: new Map(), pending: new Map(),
  }]));
  const bookControllers = new Map(), loads = new Map();
  let disposed = false;

  function current(token) {
    return !disposed && getInstance(token.id) === token.instance
      && token.instance.vrm === token.model && token.instance.runtime === token.runtime
      && (token.kind !== 'book' || getReadingSession(token.id) === token.readingSession);
  }

  function clear(kind, ownerId, { preservePreview = false } = {}) {
    const id = avatarId(ownerId), state = states.get(kind);
    const record = state.records.get(id);
    if (preservePreview && (record?.preview || state.pending.get(id)?.preview)) return;
    state.pending.delete(id);
    state.records.delete(id);
    state.pivots.delete(id);
    if (kind === 'book') bookControllers.delete(id);
    if (!record) return;
    // Geometry/materials belong to the cached template and are shared by clones.
    // releaseInstance removes only this clone's scene node and registry entry.
    record.root.removeFromParent();
    releaseInstance(record.prop);
  }

  function clearKind(kind) {
    const state = states.get(kind);
    for (const id of new Set([...state.pending.keys(), ...state.records.keys()])) clear(kind, id);
  }

  function load(key, file) {
    if (hasTemplate(key)) return Promise.resolve();
    if (loads.has(key)) return loads.get(key);
    const pending = Promise.resolve().then(() => loadTemplate(key, file))
      .finally(() => { if (loads.get(key) === pending) loads.delete(key); });
    loads.set(key, pending);
    return pending;
  }

  function beginBookOpen(ownerId, durationSec = 1.4) {
    const id = avatarId(ownerId), controller = bookControllers.get(id);
    if (!controller) return;
    controller.setOpenRatio(0);
    const record = states.get('book').records.get(id);
    const session = record?.preview ? record.session : getReadingSession(id) || {};
    Object.assign(session, { openFrom: 0, openTo: 1, openElapsed: 0,
      openDuration: Math.max(0.45, Number(durationSec) || 1.4) });
    // A diagnostic preview opens its book without creating a reading activity.
    if (!record?.preview) setReadingSession(id, session);
  }

  function prepare(token, key) {
    const { kind, instance, model, runtime, version } = token;
    const parent = heldPropParent(kind, model, runtime?.body);
    if (!parent) return null;
    const prop = createInstance(key);
    if (!prop) return null;
    const pivot = new THREE.Group();
    pivot.add(prop);
    let root = pivot;
    try {
      if (kind === 'plushie') {
        // The authored plush origin is its hanging anchor; do not recenter it.
        pivot.scale.setScalar(6);
      } else {
        const box = new THREE.Box3().setFromObject(prop);
        prop.position.sub(box.getCenter(new THREE.Vector3()));
        const size = box.getSize(new THREE.Vector3());
        pivot.scale.setScalar(kind === 'phone' ? 0.02 : 0.26 / Math.max(size.x, size.y, size.z, 0.001));
      }
      applyTransform(pivot, kind, version);
      let controller = null, sway = null;
      if (kind === 'book') {
        root = createBookAttachFrame();
        root.add(pivot);
        syncBookAttachFrame(root, parent, bookAxes(model, runtime?.body));
        controller = makeBookController(prop);
      } else {
        parent.add(pivot);
        if (kind === 'plushie') {
          try { sway = makePlushSway(prop, { length: 0.11 * 1.85 }); }
          catch (error) { logger.warn('[plushie] sway setup failed:', error?.message || error); }
        }
      }
      return { ...token, prop, pivot, root, controller, sway, instance };
    } catch (error) {
      root.removeFromParent();
      releaseInstance(prop);
      throw error;
    }
  }

  function spawn(kind, ownerId, { name = 'phone', preview = false } = {}) {
    const id = avatarId(ownerId), state = states.get(kind), instance = getInstance(id);
    if (disposed || !id || !instance?.vrm) return Promise.resolve();
    const readingSession = kind === 'book' ? getReadingSession(id) : null;
    if (kind === 'book' && !readingSession && !preview) return Promise.resolve();
    const previewOnly = kind === 'book' && !readingSession;
    const session = previewOnly ? { phase: 'preview' } : readingSession;
    const existing = state.records.get(id);
    if (existing && current(existing)) return Promise.resolve();
    const pending = state.pending.get(id);
    if (pending && current(pending)) return pending.promise;
    clear(kind, id);
    ensureSkeleton(instance);
    const token = { id, kind, instance, model: instance.vrm, runtime: instance.runtime,
      version: getVersion(instance), session, readingSession, preview: previewOnly };
    const file = kind === 'book' ? bookFiles[Math.floor(random() * bookFiles.length)]
      : kind === 'plushie' ? 'toy-cat-plush.glb' : `${name}.glb`;
    const key = kind === 'phone' ? name : String(file || '').replace(/\.glb$/i, '');
    if (!key) return Promise.resolve();
    state.pending.set(id, token);
    token.promise = (async () => {
      try {
        // Cached props attach synchronously, so reading clip start callbacks
        // can immediately set their intended opening duration.
        if (!hasTemplate(key)) await load(key, file);
        if (state.pending.get(id) !== token || !current(token)) return;
        const record = prepare(token, key);
        if (!record) return;
        state.records.set(id, record);
        state.pivots.set(id, record.pivot);
        if (record.controller) {
          bookControllers.set(id, record.controller);
          record.controller.setOpenRatio(session.phase === 'reading' ? 1 : 0);
          if (session.phase !== 'reading' && !(Number(session.openDuration) > 0)) beginBookOpen(id);
        }
        onChanged();
      } catch (error) {
        if (state.pending.get(id) === token) clear(kind, id);
        logger.warn(`[props] ${kind} attachment failed:`, error?.message || error);
      } finally {
        if (state.pending.get(id) === token) state.pending.delete(id);
      }
    })();
    return token.promise;
  }

  function syncBookFrame(ownerId) {
    const id = avatarId(ownerId), record = states.get('book').records.get(id);
    if (!record) return;
    if (!current(record)) { clear('book', id); return; }
    const parent = heldPropParent('book', record.model, record.runtime?.body);
    if (parent) syncBookAttachFrame(record.root, parent, bookAxes(record.model, record.runtime?.body));
  }

  function tickBookFrames() {
    for (const id of states.get('book').records.keys()) syncBookFrame(id);
  }

  function tickBookOpen(step) {
    if (!(step > 0) || !Number.isFinite(step)) return;
    for (const [id, controller] of bookControllers) {
      const record = states.get('book').records.get(id);
      if (!current(record)) { clear('book', id); continue; }
      const session = record.session, duration = Number(session.openDuration) || 0;
      if (!(duration > 0)) continue;
      session.openElapsed = Math.min(duration, (Number(session.openElapsed) || 0) + step);
      const t = session.openElapsed / duration, eased = t * t * (3 - 2 * t);
      const from = Number(session.openFrom) || 0, to = session.openTo == null ? 1 : Number(session.openTo);
      controller.setOpenRatio(from + (to - from) * eased);
      if (session.openElapsed >= duration) session.openDuration = 0;
    }
  }

  function tickSway(step) {
    if (!(step > 0) || !Number.isFinite(step)) return;
    for (const [id, record] of states.get('plushie').records) {
      if (!current(record)) { clear('plushie', id); continue; }
      try { record.sway?.update(step); }
      catch (error) {
        record.sway = null;
        logger.warn('[plushie] sway update disabled after failure:', error?.message || error);
      }
    }
  }

  return { spawn, clear, clearKind, beginBookOpen, tickBookOpen, tickBookFrames, syncBookFrame, tickSway,
    bookControllers, pivots: kind => states.get(kind).pivots,
    dispose() { disposed = true; for (const kind of states.keys()) clearKind(kind); },
  };
}
