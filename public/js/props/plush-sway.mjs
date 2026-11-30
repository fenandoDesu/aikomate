import * as THREE from 'three';

/** Gravity-based dangling plush. Call AFTER avatar posing, before rendering. */
export function createPlushSway(root, { length = 0.11, stiffness = 90, damping = 7, maxSwing = 0.65, softness = 0.025 } = {}) {
  if (![length, stiffness, damping, maxSwing, softness].every(Number.isFinite) || length <= 0 || stiffness <= 0 || damping < 0 || maxSwing <= 0 || maxSwing >= Math.PI / 2 || softness < 0 || softness > 0.1) throw new RangeError('Invalid plush spring settings');
  const sway = root.getObjectByName('SwayPivot');
  const squash = root.getObjectByName('SquashPivot');
  if (!sway || !squash) throw new Error('Expected prepared plush GLB with SwayPivot and SquashPivot');
  const down = new THREE.Vector3(0, -1, 0);
  const anchor = new THREE.Vector3(), previous = new THREE.Vector3(), endpoint = new THREE.Vector3();
  const velocity = new THREE.Vector3(), target = new THREE.Vector3(), direction = new THREE.Vector3();
  const localDirection = new THREE.Vector3(), inverse = new THREE.Quaternion();
  const current = new THREE.Vector3();
  const movement = new THREE.Vector3(), lastMotion = new THREE.Vector3();
  let ready = false, stretch = 1;
  function reset() {
    root.updateWorldMatrix(true, false); root.getWorldPosition(anchor);
    previous.copy(anchor); endpoint.copy(anchor).addScaledVector(down, length);
    velocity.set(0, 0, 0); lastMotion.set(0, 0, 0); stretch = 1; ready = true;
    applyPose();
  }
  function applyPose() {
    root.getWorldQuaternion(inverse).invert();
    localDirection.copy(endpoint).sub(anchor).normalize().applyQuaternion(inverse);
    sway.quaternion.setFromUnitVectors(down, localDirection);
    squash.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
  }
  function update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    root.updateWorldMatrix(true, false); root.getWorldPosition(anchor);
    if (!ready || dt > 0.15 || anchor.distanceTo(previous) > 0.25) { reset(); return; }
    movement.copy(anchor).sub(previous).divideScalar(dt);
    const acceleration = movement.distanceTo(lastMotion) / dt;
    const desiredStretch = 1 + Math.min(softness, acceleration * 0.0008);
    stretch += (desiredStretch - stretch) * (1 - Math.exp(-12 * dt));
    lastMotion.copy(movement);
    const steps = Math.ceil(dt / (1 / 120)), h = dt / steps;
    // Interpolate moving anchor over substeps for consistent behavior across frame rates.
    current.copy(anchor);
    for (let i = 1; i <= steps; i++) {
      anchor.lerpVectors(previous, current, i / steps);
      target.copy(anchor).addScaledVector(down, length);
      velocity.addScaledVector(target.sub(endpoint), stiffness * h).multiplyScalar(Math.exp(-damping * h));
      endpoint.addScaledVector(velocity, h);
      direction.copy(endpoint).sub(anchor).normalize();
      const angle = down.angleTo(direction);
      if (angle > maxSwing) {
        const horizontal = Math.hypot(direction.x, direction.z);
        direction.set(horizontal > 1e-8 ? direction.x / horizontal * Math.sin(maxSwing) : Math.sin(maxSwing), -Math.cos(maxSwing), horizontal > 1e-8 ? direction.z / horizontal * Math.sin(maxSwing) : 0);
        velocity.multiplyScalar(0.5);
      }
      endpoint.copy(anchor).addScaledVector(direction, length);
      velocity.addScaledVector(direction, -velocity.dot(direction));
    }
    anchor.copy(current); previous.copy(current); applyPose();
  }
  return { update, reset };
}
