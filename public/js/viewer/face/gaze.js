import * as THREE from 'three';

const expressiveCurve = value => Math.sign(value) * Math.pow(Math.abs(value), 1.6);

/** Model-owned gaze clocks and smoothing; scene/active-avatar selection stays with the caller. */
export function createGazeController({ getContext, getPointer, getViewport, getCamera, random = Math.random }) {
  const states = new WeakMap();
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const plane = new THREE.Plane();
  const headPosition = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const planePoint = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const headRotation = new THREE.Quaternion();

  function stateFor(model) {
    let state = states.get(model);
    if (!state) {
      state = { timer: 0, target: new THREE.Vector2(), current: new THREE.Vector2(), saccadeTimer: 0, smoothTarget: new THREE.Vector3() };
      states.set(model, state);
    }
    return state;
  }

  function faceFront(model, version) {
    if (model.lookAt?.faceFront) return forward.copy(model.lookAt.faceFront);
    // VRM0 faces -Z; using +Z points through the back of its head.
    return forward.set(0, 0, version === 'VRM0' ? -1 : 1);
  }

  function applyTarget(model, target) {
    if (model.lookAt) model.lookAt.target = target;
  }

  function updateLookAt(model, x, y) {
    if (!model) return;
    const { head, target, version } = getContext(model) || {};
    if (!head || !target) return;
    target.position.set(THREE.MathUtils.clamp(x, -1.2, 1.2) * 0.35,
      THREE.MathUtils.clamp(y, -1, 1) * 0.25, 0).addScaledVector(faceFront(model, version), 1.5);
    head.localToWorld(target.position);
    applyTarget(model, target);
  }

  function updateRandomLook(model, dt) {
    if (!model) return;
    const state = stateFor(model);
    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 1.8 + random() * 2;
      state.target.set((random() - 0.5) * 1.6, (random() - 0.5) * 1.2 - 0.1);
    }
    state.current.lerp(state.target, 1 - Math.exp(-3 * dt));
    updateLookAt(model, state.current.x, state.current.y);
  }

  function updateEyesFromMouse(model, dt) {
    if (!model) return;
    const head = model.humanoid?.getNormalizedBoneNode('head');
    if (!head) return;
    const { target, version } = getContext(model) || {};
    const viewport = getViewport();
    const pointer = getPointer();
    const camera = getCamera();
    // A hidden or detached canvas has no usable projection. Keep the last valid target.
    if (!target || !camera || !(viewport?.width > 0) || !(viewport?.height > 0)
      || !Number.isFinite(pointer?.x) || !Number.isFinite(pointer?.y)) return;
    mouse.set(expressiveCurve((pointer.x / viewport.width) * 2 - 1) * 1.55,
      expressiveCurve(-(pointer.y / viewport.height) * 2 + 1 - 0.08) * 1.35);
    const intensity = Math.min(1, mouse.length());
    raycaster.setFromCamera(mouse, camera);
    head.getWorldPosition(headPosition);
    normal.subVectors(camera.position, headPosition).normalize();
    // Keep the normal separate: setFromNormalAndCoplanarPoint copies it into the plane.
    planePoint.copy(headPosition).addScaledVector(normal, 0.4);
    plane.setFromNormalAndCoplanarPoint(normal, planePoint);
    if (!raycaster.ray.intersectPlane(plane, hit)) return;
    hit.sub(headPosition).multiplyScalar(THREE.MathUtils.lerp(1, 1.15, intensity)).add(headPosition);

    head.getWorldQuaternion(headRotation);
    faceFront(model, version).applyQuaternion(headRotation).normalize();
    direction.copy(hit).sub(headPosition);
    if (direction.lengthSq() < 1e-8) return;
    direction.normalize();
    const maxAngle = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(22, 32, intensity));
    const angle = direction.angleTo(forward);
    // Keep bone-lookAt irises inside the visible eye white, even behind the avatar.
    if (angle > maxAngle && angle > 1e-6) {
      direction.lerpVectors(forward, direction, maxAngle / angle).normalize();
      hit.copy(headPosition).addScaledVector(direction, 1.2);
    } else if (direction.dot(forward) < 0.15) {
      hit.copy(headPosition).addScaledVector(forward, 1.2);
    }

    const state = stateFor(model);
    state.saccadeTimer -= dt;
    if (state.saccadeTimer <= 0) {
      state.saccadeTimer = 0.12 + random() * 0.25;
      const strength = 0.08 + intensity * 0.18;
      hit.x += (random() - 0.5) * strength;
      hit.y += (random() - 0.5) * strength * 0.8;
    }
    const responsiveness = THREE.MathUtils.lerp(10, 16, intensity);
    state.smoothTarget.lerp(hit, 1 - Math.exp(-responsiveness * dt));
    target.position.copy(state.smoothTarget);
    applyTarget(model, target);
  }

  return { updateRandomLook, updateEyesFromMouse, forget: model => states.delete(model) };
}
