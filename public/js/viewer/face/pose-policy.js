import * as THREE from 'three';
import { VRMA_FACE_MODE } from '../../avatar-anim/animation-catalog.js';

/** Bound-avatar face composition after mixer updates. Scratch rotations are
 * private; model, blink state and pose targets are read afresh for each call.
 */
export function createFacePosePolicy({ action, runtimeMode, model, blinkState, cornerState,
  protectedLook, tweens, blink }) {
  const headEuler = new THREE.Euler(), neckEuler = new THREE.Euler(), spineQuat = new THREE.Quaternion();
  const deg = THREE.MathUtils.degToRad;

  function mode() {
    if (!action()) return VRMA_FACE_MODE.SYSTEM;
    return runtimeMode() || VRMA_FACE_MODE.BLINK;
  }
  function skipLookAt() { return mode() === VRMA_FACE_MODE.CLIP || protectedLook(); }
  function syncLookAt() {
    const vrm = model();
    if (!vrm?.lookAt) return;
    const suppress = skipLookAt();
    vrm.lookAt.autoUpdate = !suppress;
    if (suppress) vrm.lookAt.target = null;
  }
  function suppressPetSit(enabled) {
    const vrm = model();
    if (!vrm?.lookAt) return;
    vrm.lookAt.autoUpdate = !enabled;
    if (enabled) vrm.lookAt.target = null;
  }
  function postMixer(vrm, time, delta) {
    const faceMode = mode();
    syncLookAt();
    if (faceMode === VRMA_FACE_MODE.CLIP) return;
    if (faceMode === VRMA_FACE_MODE.SYSTEM && action() && vrm?.expressionManager) tweens(vrm.expressionManager);
    blink(vrm, time, delta, blinkState(), { combine: faceMode === VRMA_FACE_MODE.BLINK ? 'max' : 'replace' });
  }

  function cornerSit(time) {
    const { body, mouse, factor } = cornerState();
    if (!body?.head || !body?.neck) return;
    const yawLimit = .6, pitchLimit = .6;
    const yaw = THREE.MathUtils.clamp(mouse.x * yawLimit, -yawLimit, yawLimit) * 45;
    const pitch = THREE.MathUtils.clamp(-mouse.y * pitchLimit, -pitchLimit, pitchLimit) * 60;
    // Match procedural seated look; retain most of the authored corner lean.
    headEuler.set(deg(pitch + Math.sin(time) * 5) * factor,
      deg(yaw - Math.sin(time) * 2), deg(Math.cos(time * 2) * 8));
    neckEuler.set(deg(Math.sin(time) * 3), deg(Math.sin(time) * 1), deg(Math.cos(time * 2) * 5));
    body.head.quaternion.setFromEuler(headEuler);
    body.neck.quaternion.setFromEuler(neckEuler);
    if (body.spine) {
      neckEuler.set(deg(Math.cos(time) * 1 + (pitch / 4) * factor), deg(yaw / 4), deg(Math.sin(time) * 2));
      spineQuat.setFromEuler(neckEuler);
      body.spine.quaternion.slerp(spineQuat, .35);
    }
  }

  return { mode, skipLookAt, syncLookAt, suppressPetSit, postMixer, cornerSit };
}
