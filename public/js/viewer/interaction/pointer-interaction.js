/** Cached pointer participation shared by frame and immediate click-lock checks.
 * Queries keep every hit test's existing order, including petting side effects.
 * Scene/UI changes invalidate explicitly; a cache hit does no geometry work.
 */
export function createPointerInteraction({ ttl, readPointer, avatarAt, dragOwner,
  petAvatar, resetPetting, hits, now = () => performance.now() }) {
  let lastCheck = 0, cached = false, dirty = true;

  function invalidate() { dirty = true; }

  function query() {
    const timestamp = now();
    if (!dirty && timestamp - lastCheck < ttl) return cached;

    const { mouse, bounds } = readPointer();
    const avatar = avatarAt(mouse, bounds);
    const nearAvatar = Boolean(avatar);
    if (avatar && !dragOwner()) petAvatar(avatar, mouse, bounds);
    else if (!nearAvatar) resetPetting();

    // Evaluate all participants even if an earlier hit already holds click-lock.
    const nearObject = hits.object(mouse, bounds);
    const nearTutorial = hits.tutorial();
    const nearBones = hits.bones(mouse, bounds);
    const nearHome = hits.home(mouse, bounds);
    const nearGizmo = hits.gizmo();
    cached = nearAvatar || nearObject || nearTutorial || nearBones || nearHome || nearGizmo;
    lastCheck = timestamp;
    dirty = false;
    return cached;
  }

  return { query, invalidate };
}
