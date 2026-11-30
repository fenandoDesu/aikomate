const SAMPLE_TTL_MS = 120;
const EYE_BIAS = -0.08;
const clamp = (value) => Math.max(-1, Math.min(1, value));

export function normalizeRelativeToPoint(
  x,
  y,
  width,
  height,
  centerX,
  centerY,
) {
  return {
    x: clamp((x - centerX) / (width / 2)),
    y: clamp(-(y - centerY) / (height / 2)),
  };
}

/** Reconciles native desktop polling with recent DOM samples for DPI calibration.
 * Scene ports read the currently bound head; this owner retains no model/bone.
 */
export function createPointerTracking({
  mac,
  viewport,
  readPointer,
  writePointer,
  writeWindowPoint,
  writeGaze,
  bounds,
  canvasRect,
  context,
  projectHead,
  markInput,
  hasBridge,
  now = () => performance.now(),
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
}) {
  let mode = "auto",
    sample = null,
    pending = null,
    frame = null;
  let seen = false,
    disposed = false,
    generation = 0;

  function resolve(point) {
    if (!point) return null;
    const scale = Math.max(
      point.scaleFactor ?? readPointer().scale ?? viewport().scale ?? 1,
      0.1,
    );
    const scaledX = point.x / scale,
      scaledY = point.y / scale;
    if (sample && now() - sample.time <= SAMPLE_TTL_MS) {
      const x = sample.screenX ?? sample.x,
        y = sample.screenY ?? sample.y;
      const rawDistance = Math.hypot(point.x - x, point.y - y);
      const scaledDistance = Math.hypot(scaledX - x, scaledY - y);
      mode = scaledDistance + 0.5 < rawDistance ? "scaled" : "raw";
    }
    const scaled =
      mode === "scaled" || (mode === "auto" && !mac && scale > 1.01);
    return {
      x: scaled ? scaledX : point.x,
      y: scaled ? scaledY : point.y,
      scale,
      useScaledCoords: scaled,
    };
  }

  function windowPoint(point, windowBounds) {
    const coords = resolve(point);
    if (!coords) return null;
    const view = viewport();
    const x = windowBounds?.x ?? 0,
      y = windowBounds?.y ?? 0;
    const width = windowBounds?.width ?? view.width,
      height = windowBounds?.height ?? view.height;
    return {
      x: coords.x - (coords.useScaledCoords ? x / coords.scale : x),
      y: coords.y - (coords.useScaledCoords ? y / coords.scale : y),
      width: coords.useScaledCoords ? width / coords.scale : width,
      height: coords.useScaledCoords ? height / coords.scale : height,
      scale: coords.scale,
    };
  }

  function desktopPoint(point) {
    const coords = resolve(point);
    return coords ? { x: coords.x, y: coords.y } : null;
  }

  function native(point) {
    if (disposed) return;
    pending = point;
    if (frame !== null) return;
    const revision = generation;
    frame = requestFrame(() => {
      if (disposed || revision !== generation) return;
      frame = null;
      const latest = pending;
      pending = null;
      if (!latest || !hasBridge()) return;
      const windowBounds = bounds(),
        previous = readPointer();
      writePointer({
        x: latest.x,
        y: latest.y,
        scale: latest.scaleFactor ?? previous.scale,
      });
      seen = true;
      if (previous.x !== latest.x || previous.y !== latest.y) markInput();
      const point = windowPoint(latest, windowBounds);
      if (!point) return;
      writeWindowPoint(point);
      const { model, head, renderer, camera } = context();
      if (!model || !head) return;
      const rect = canvasRect();
      const width = rect?.width ?? renderer?.domElement?.clientWidth ?? 0;
      const height = rect?.height ?? renderer?.domElement?.clientHeight ?? 0;
      const projected = projectHead(head, camera, renderer);
      const normalized = normalizeRelativeToPoint(
        point.x - (rect?.left ?? 0),
        point.y - (rect?.top ?? 0),
        width || point.width || renderer?.domElement?.clientWidth || 1,
        height || point.height || renderer?.domElement?.clientHeight || 1,
        projected.x,
        projected.y,
      );
      writeGaze({ x: normalized.x, y: normalized.y + EYE_BIAS });
    });
  }

  function dom(event) {
    if (disposed || !event) return;
    markInput();
    sample = {
      x: event.clientX,
      y: event.clientY,
      screenX: event.screenX,
      screenY: event.screenY,
      time: now(),
    };
    const view = viewport(),
      windowBounds = bounds() ?? {
        x: 0,
        y: 0,
        width: view.width,
        height: view.height,
      };
    writePointer({
      x: windowBounds.x + event.clientX,
      y: windowBounds.y + event.clientY,
    });
    seen = true;
    writeWindowPoint({ x: event.clientX, y: event.clientY });
    const { model, head, renderer, camera } = context();
    if (!model || !head) return;
    const projected = projectHead(head, camera, renderer);
    // DOM samples retain their window-space normalization; native gaze uses the canvas inset.
    const normalized = normalizeRelativeToPoint(
      event.clientX,
      event.clientY,
      windowBounds.width || view.width,
      windowBounds.height || view.height,
      projected.x,
      projected.y,
    );
    writeGaze({ x: normalized.x, y: normalized.y + EYE_BIAS });
  }

  function tracked() {
    const pointer = readPointer();
    // Negative coordinates are valid on monitors left of/above the primary display.
    if (seen && Number.isFinite(pointer.x) && Number.isFinite(pointer.y))
      return { x: pointer.x, y: pointer.y };
    return sample
      ? { x: sample.screenX ?? sample.x, y: sample.screenY ?? sample.y }
      : null;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    generation++;
    if (frame !== null) cancelFrame(frame);
    frame = null;
    pending = null;
    sample = null;
    seen = false;
  }

  return { resolve, windowPoint, desktopPoint, native, dom, tracked, dispose };
}

/** Read canvas-relative samples without owning another pointer or avatar cache.
 * Prefer calibrated canvas projection, then window coordinates, then raw bounds.
 */
export function createCanvasPointer({
  toCanvas,
  toWindow,
  tracked,
  bounds,
  projectBone,
}) {
  function point(globalMouse, windowBounds) {
    const canvas = toCanvas(globalMouse, windowBounds);
    if (canvas) return canvas;
    const windowPoint = toWindow(globalMouse, windowBounds);
    if (windowPoint) {
      return { x: windowPoint.x, y: windowPoint.y };
    }
    return {
      x: globalMouse.x - (windowBounds?.x ?? 0),
      y: globalMouse.y - (windowBounds?.y ?? 0),
    };
  }

  function current() {
    const globalMouse = tracked();
    if (!globalMouse) return null;
    const winBounds = bounds();
    if (!winBounds) return null;
    return point(globalMouse, winBounds);
  }

  // Drag sampling intentionally reads bounds even before a pointer is available.
  function forDrag() {
    const pointer = tracked(),
      windowBounds = bounds();
    return pointer && windowBounds ? point(pointer, windowBounds) : null;
  }

  function nearBone(bone, camera, renderer, distance = 0) {
    const canvasMouse = current();
    if (!canvasMouse) return false;
    const boneScreen = projectBone(bone, camera, renderer);
    const dx = canvasMouse.x - boneScreen.x;
    const dy = canvasMouse.y - boneScreen.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist < distance;
  }

  return { point, current, forDrag, nearBone };
}
