import { MathUtils } from 'three';
import { convertRawHandLocalToNormalizedLocal } from '../../avatar-anim/book-attach.js';
import {
  getPropAttachTransform, hasPropAttachOverride, loadPropAttachOverrides, normalizeVrmVersion,
  resetPropAttachOverride, serializePropAttachOverrides, setPropAttachOverride,
} from '../../avatar-anim/prop-attach.js';

const OVERRIDES_KEY = 'aikomate:prop-attach-overrides';
const BOOK_META_KEY = 'aikomate:book-vrm1-attach-meta';

/** Persist attach settings; convert only legacy raw VRM1 book overrides at the application boundary. */
export function createAttachCalibration({ storage, instances, primaryId, debugTarget, bookPivots, rawHand }) {
  let bookSpace = 'normalized';
  let calibrationAvatarId = null;

  // Corrupt or unavailable browser storage must not prevent the viewer from starting.
  try {
    const stored = storage.getItem(OVERRIDES_KEY);
    if (stored) loadPropAttachOverrides(JSON.parse(stored));
  } catch { /* Keep built-in settings. */ }
  try {
    const stored = JSON.parse(storage.getItem(BOOK_META_KEY) || 'null');
    if (stored && typeof stored === 'object') {
      if (stored.space === 'normalized' || stored.space === 'raw') bookSpace = stored.space;
      if (typeof stored.calibrationAvatarId === 'string' && stored.calibrationAvatarId.trim()) {
        calibrationAvatarId = stored.calibrationAvatarId.trim();
      }
    }
  } catch { /* Keep normalized-frame defaults. */ }

  function persist(key, value) {
    try { storage.setItem(key, JSON.stringify(value)); } catch { /* Edits still work for this session. */ }
  }

  function persistBook() {
    persist(BOOK_META_KEY, { space: bookSpace, calibrationAvatarId });
  }

  function calibrationAvatar() {
    const roster = instances();
    const candidates = [];
    if (calibrationAvatarId && roster.has(calibrationAvatarId)) candidates.push(roster.get(calibrationAvatarId));
    const debug = debugTarget();
    if (debug) candidates.push(debug);
    const primary = primaryId();
    if (primary && roster.has(primary)) candidates.push(roster.get(primary));
    for (const id of bookPivots.keys()) if (roster.has(id)) candidates.push(roster.get(id));
    candidates.push(...roster.values());
    return candidates.find(instance => instance?.vrm && normalizeVrmVersion(instance.version) === 'VRM1') || null;
  }

  function transform(propId, holderVersion) {
    const version = normalizeVrmVersion(holderVersion);
    const stored = getPropAttachTransform(propId, version);
    if (!stored || propId !== 'book' || version !== 'VRM1' || bookSpace === 'normalized'
      || !hasPropAttachOverride('book', 'VRM1')) return stored;
    const avatar = calibrationAvatar();
    if (!avatar?.vrm) return stored;
    const raw = rawHand(avatar.vrm, avatar.runtime?.body);
    const normalized = avatar.vrm.humanoid?.getNormalizedBoneNode?.('rightHand') || raw;
    return raw && normalized ? convertRawHandLocalToNormalizedLocal(raw, normalized, stored) : stored;
  }

  function apply(pivot, propId, holderVersion) {
    const value = transform(propId, holderVersion);
    if (!pivot || !value) return;
    pivot.position.set(value.position.x, value.position.y, value.position.z);
    pivot.rotation.set(MathUtils.degToRad(value.rotation.x), MathUtils.degToRad(value.rotation.y), MathUtils.degToRad(value.rotation.z));
  }

  function set(propId, version, patch, valueSpace = null) {
    const next = setPropAttachOverride(propId, version, patch);
    if (String(propId || '').trim() === 'book' && version === 'VRM1') {
      const debug = debugTarget();
      if (debug && normalizeVrmVersion(debug.version) === 'VRM1') calibrationAvatarId = String(debug.id);
      if (valueSpace === 'normalized' || valueSpace === 'raw') bookSpace = valueSpace;
      persistBook();
    }
    persist(OVERRIDES_KEY, serializePropAttachOverrides());
    return next;
  }

  function reset(propId, version) {
    const next = resetPropAttachOverride(propId, version);
    if (String(propId || '').trim() === 'book' && version === 'VRM1') {
      bookSpace = 'normalized';
      persistBook();
    }
    persist(OVERRIDES_KEY, serializePropAttachOverrides());
    return next;
  }

  return { transform, apply, set, reset };
}
