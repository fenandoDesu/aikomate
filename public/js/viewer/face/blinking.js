import * as THREE from 'three';
import { VRMA_FACE_MODE } from '../../avatar-anim/animation-catalog.js';
const BLINK_EXPRESSIONS = ['blink', 'blinkLeft', 'blinkRight'];

export function createEmptyBlinkState() {
  return {
    nextBlinkTime: 0,
    phase: "idle",
    value: 0,
    intensity: 1.0,
    closeTime: 0.05,
    openTime: 0.12,
    holdTime: 0.03,
    rhythm: 0.5,
    timer: 0,
  };
}

/** Eyelid state belongs to the caller; the controller owns no avatar-global clock. */
export function createBlinkController({ getFaceMode, random = Math.random }) {
  function scheduleNextBlink(blinkState, t) {
    const r = THREE.MathUtils.clamp(blinkState.rhythm, 0, 1);

    // Rhythm increases blink frequency and eyelid speed on a perceptual curve.
    const speed = THREE.MathUtils.lerp(0.5, 2.5, r * r);

    const baseInterval = THREE.MathUtils.lerp(5.5, 0.6, r * r);
    const jitter = baseInterval * 0.25 * random();

    blinkState.nextBlinkTime = t + baseInterval + jitter;

    blinkState.closeTime = 0.10 / speed;
    blinkState.openTime = 0.18 / speed;
    blinkState.holdTime = 0.04 / speed;

    blinkState.intensity = THREE.MathUtils.lerp(0.65, 1.0, r);
  }

  function updateBlink(vrm, t, dt, blinkState, options = {}) {
    if (getFaceMode() === VRMA_FACE_MODE.CLIP) return;
    const exp = vrm.expressionManager;
    if (!exp) return;

    if (blinkState.phase === "idle" && t > blinkState.nextBlinkTime) {
      blinkState.phase = "closing";
      blinkState.timer = 0;
      scheduleNextBlink(blinkState, t);
    }

    blinkState.timer += dt;

    switch (blinkState.phase) {
      case "closing": {
        const p = Math.min(blinkState.timer / blinkState.closeTime, 1);
        blinkState.value = p * blinkState.intensity;

        if (p >= 1) {
          blinkState.phase = "holding";
          blinkState.timer = 0;
        }
        break;
      }

      case "holding":
        blinkState.value = blinkState.intensity;
        if (blinkState.timer >= blinkState.holdTime) {
          blinkState.phase = "opening";
          blinkState.timer = 0;
        }
        break;

      case "opening": {
        const p = Math.min(blinkState.timer / blinkState.openTime, 1);
        blinkState.value = (1 - p) * blinkState.intensity;

        if (p >= 1) {
          blinkState.phase = "idle";
          blinkState.value = 0;
        }
        break;
      }
    }

    const next = blinkState.value;
    if (options.combine === "max") {
      for (const name of BLINK_EXPRESSIONS) {
        exp.setValue(name, Math.max(exp.getValue(name) ?? 0, next));
      }
    } else {
      exp.setValue("blink", next);
    }
  }
  return { updateBlink };
}
