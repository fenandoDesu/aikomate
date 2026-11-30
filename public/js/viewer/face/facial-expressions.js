import { VRMA_FACE_MODE } from '../../avatar-anim/animation-catalog.js';
import { createEmptyBlinkState } from './blinking.js';
import { getExpressionPreset } from './expression-presets.js';

export const MOUTH_VISEMES = new Set(['aa', 'ih', 'ee', 'oh', 'ou']);
const EYE_EXPRESSIONS = new Set(['lookLeft', 'lookRight', 'lookUp', 'lookDown']);
const BLINK_EXPRESSIONS = new Set(['blink', 'blinkLeft', 'blinkRight']);
const SYSTEM_FACE_CLEAR_NAMES = [
  'happy', 'angry', 'sad', 'relaxed', 'surprised', 'neutral',
  ...BLINK_EXPRESSIONS, ...MOUTH_VISEMES,
];

/**
 * The viewer temporarily binds each avatar's state during its update. Read that
 * binding per call, rather than retaining one avatar's buffers in a shared controller.
 */
export function createFacialExpressions({ getState, getFaceMode, isPettingBlocked, now = () => performance.now() }) {
  function resetMouth(state, manager) {
    for (const viseme of MOUTH_VISEMES) {
      manager.setValue(viseme, 0);
      state.mouthPose[viseme] = 0;
      delete state.expressionTweens[viseme];
    }
  }

  function resetIdleMouthVisemes() {
    const state = getState();
    if (state.vrm?.expressionManager && !state.isSpeaking) resetMouth(state, state.vrm.expressionManager);
  }

  function updateExpressionTweens(manager) {
    const { expressionTweens, isSpeaking } = getState();
    const time = now();
    for (const [name, tween] of Object.entries(expressionTweens)) {
      // Speech takes mouth ownership immediately, including transitions started while idle.
      if (isSpeaking && MOUTH_VISEMES.has(name)) {
        delete expressionTweens[name];
        continue;
      }
      if (tween.startTime == null || tween.endTime == null) continue;
      const progress = Math.min((time - tween.startTime) / (tween.endTime - tween.startTime), 1);
      manager.setValue(name, tween.startValue + (tween.targetValue - tween.startValue) * progress);
      if (progress >= 1) delete expressionTweens[name];
    }
  }

  function setExpressions(manager, expressions, duration = 0, options = {}) {
    if (!manager) return;
    const { isLipSync = false, allowEye = false, allowBlink = true } =
      typeof options === 'boolean' ? { isLipSync: options } : options;
    if (!isLipSync && getFaceMode() === VRMA_FACE_MODE.CLIP) return;

    const { mouthPose, expressionTweens, isSpeaking } = getState();
    const time = now();
    for (const [name, value] of Object.entries(expressions)) {
      if ((!allowEye && EYE_EXPRESSIONS.has(name)) || (!allowBlink && BLINK_EXPRESSIONS.has(name))) continue;
      if (MOUTH_VISEMES.has(name)) {
        if (!isSpeaking || isLipSync) mouthPose[name] = value;
        if (isSpeaking) continue;
      }
      const startValue = manager.getValue(name) ?? 0;
      if (duration === 0) {
        manager.setValue(name, value);
        expressionTweens[name] = { target: value, blended: value };
      } else {
        expressionTweens[name] = { startValue, targetValue: value, startTime: time, endTime: time + duration * 1000 };
      }
    }
  }

  function defineExpression(name, time = null) {
    const mode = getFaceMode();
    if (mode === VRMA_FACE_MODE.CLIP || mode === VRMA_FACE_MODE.BLINK) return;
    if (name === 'petting' && isPettingBlocked()) return;
    const state = getState();
    const recipe = getExpressionPreset(name, time, state.isSpeaking);
    const manager = state.vrm?.expressionManager;
    if (!recipe || !manager) return;
    if (recipe.resetMouth && !state.isSpeaking) resetMouth(state, manager);
    const values = state.isSpeaking ? recipe.face : { ...recipe.face, ...recipe.mouth };
    setExpressions(manager, values, recipe.duration);
  }

  /** Clear the previous smile, mouth, and blink before handing the face to a VRMA clip. */
  function releaseSystemOwnedFace(manager = getState().vrm?.expressionManager) {
    const state = getState();
    for (const key of Object.keys(state.expressionTweens)) delete state.expressionTweens[key];
    Object.assign(state.blinkState, createEmptyBlinkState());
    for (const viseme of MOUTH_VISEMES) state.mouthPose[viseme] = 0;
    if (!manager?.setValue) return;
    const names = new Set(SYSTEM_FACE_CLEAR_NAMES);
    const map = manager.expressionMap || manager._expressionMap;
    if (map && typeof map === 'object') for (const name of Object.keys(map)) names.add(name);
    for (const name of names) manager.setValue(name, 0);
  }

  return { updateExpressionTweens, resetIdleMouthVisemes, setExpressions, defineExpression, releaseSystemOwnedFace };
}
