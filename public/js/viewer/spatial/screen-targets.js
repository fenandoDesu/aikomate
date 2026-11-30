import { Vector3 } from 'three';

function centeredRect(x, y, width, height = width) {
  return { left: x - width / 2, top: y - height / 2, width, height,
    right: x + width / 2, bottom: y + height / 2 };
}

/** Viewport-space targets for coarse avatar selection and tutorial highlights.
 * Bone hitboxes remain authoritative for pickup; these broad rectangles also
 * provide a stable fallback when a tutorial bone has no usable projection.
 */
export function createScreenTargets({ getContext, boneHitbox, consumable }) {
  const feet = new Vector3(), head = new Vector3();

  function avatar(target) {
    const { model, renderer, camera } = getContext();
    if (target === undefined) target = model;
    if (!target || !renderer?.domElement || !camera) return null;
    const canvas = renderer.domElement, rect = canvas.getBoundingClientRect();
    const width = canvas.clientWidth || rect.width, height = canvas.clientHeight || rect.height;
    if (!width || !height) return null;
    feet.copy(target.scene.position);
    head.copy(feet); head.y += 1.6;
    feet.project(camera); head.project(camera);
    const fx = (feet.x * 0.5 + 0.5) * width, fy = (-feet.y * 0.5 + 0.5) * height;
    const hx = (head.x * 0.5 + 0.5) * width, hy = (-head.y * 0.5 + 0.5) * height;
    const x = (fx + hx) / 2, y = (fy + hy) / 2;
    let projectedHeight = Math.abs(fy - hy);
    if (!Number.isFinite(projectedHeight) || projectedHeight < 60) projectedHeight = height * 0.55;
    projectedHeight *= 1.3;
    return centeredRect(rect.left + x, rect.top + y, Math.max(projectedHeight * 0.55, 140), projectedHeight);
  }

  function consumableTarget() {
    const { renderer, camera } = getContext();
    if (!consumable.active() || !renderer?.domElement || !camera) return null;
    const screen = consumable.project(consumable.center());
    if (!Number.isFinite(screen.x) || !Number.isFinite(screen.y) || screen.z < -1 || screen.z > 1) return null;
    const size = Math.max(consumable.radius() * 2.2, 48), rect = renderer.domElement.getBoundingClientRect();
    return centeredRect(rect.left + screen.x, rect.top + screen.y, size);
  }

  function hands() {
    const { renderer, camera } = getContext();
    if (!renderer?.domElement || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect(), points = [];
    for (const bone of ['leftHand', 'rightHand']) {
      const meta = boneHitbox(bone);
      if (meta?.screen) points.push({ x: rect.left + meta.screen.x, y: rect.top + meta.screen.y });
    }
    if (!points.length) {
      const target = avatar();
      return target ? centeredRect(target.left + target.width * 0.5, target.top + target.height * 0.52, 68) : null;
    }
    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    return centeredRect(x, y, 72);
  }

  function headTarget() {
    const { renderer, camera } = getContext();
    if (!renderer?.domElement || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect(), meta = boneHitbox('head');
    if (meta?.screen) {
      const pad = Math.max((meta.halfWidthPx || 0) * 0.5, (meta.halfHeightPx || 0) * 0.5, 14) + 4;
      return centeredRect(rect.left + meta.screen.x, rect.top + meta.screen.y - pad * 0.55, pad * 2);
    }
    const target = avatar();
    if (!target) return null;
    const pad = Math.max(target.width * 0.14, 18);
    return centeredRect(target.left + target.width * 0.5, target.top + target.height * 0.12, pad * 2);
  }

  return { avatar, consumable: consumableTarget, hands, head: headTarget };
}
