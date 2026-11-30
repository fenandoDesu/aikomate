import { Vector3 } from 'three';
import { hasUsableWindowBounds } from '../spatial/viewport.js';

/** Missing coordinates are absent; desktop zero and negative monitor origins are valid. */
export function surfaceCoordinate(value) {
  if (value == null || (typeof value === 'string' && !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Invert the same full-canvas-to-desktop transform used by hip/sole projection. */
export function createHipAnchorGeometry({ getContext, getCanvasRect, getWindowBounds }) {
  const world = new Vector3(), ndc = new Vector3(), target = new Vector3();
  function worldDelta(axis, coordinate) {
    const { hip, camera } = getContext();
    if (!hip?.getWorldPosition || !camera || !Number.isFinite(coordinate)) return null;
    const rect = getCanvasRect(), desktop = getWindowBounds();
    if (!(rect?.width > 0) || !(rect?.height > 0) || !hasUsableWindowBounds(desktop)) return null;
    hip.getWorldPosition(world);
    if (![world.x, world.y, world.z].every(Number.isFinite)) return null;
    ndc.copy(world).project(camera);
    const value = axis === 'x'
      ? ((coordinate - desktop.x) / desktop.width) * 2 - 1
      : 1 - ((coordinate - desktop.y) / desktop.height) * 2;
    target.copy(ndc);
    target[axis] = value;
    target.unproject(camera);
    const delta = target[axis] - world[axis];
    return Number.isFinite(delta) ? delta : null;
  }
  return { worldXDelta: coordinate => worldDelta('x', coordinate),
    worldYDelta: coordinate => worldDelta('y', coordinate) };
}
