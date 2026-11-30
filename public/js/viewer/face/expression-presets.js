const NEUTRAL_EMOTION = Object.freeze({ happy: 0, angry: 0, sad: 0, relaxed: 0, surprised: 0 });
const NEUTRAL_FACE = Object.freeze({ ...NEUTRAL_EMOTION, blinkLeft: 0, blinkRight: 0 });
const CLOSED_MOUTH = Object.freeze({ aa: 0, ih: 0, ee: 0, oh: 0, ou: 0 });

function preset(face = {}, mouth = {}) {
  return { face: { ...NEUTRAL_FACE, ...face }, mouth: { ...CLOSED_MOUTH, ...mouth }, duration: 0.3 };
}

const PRESETS = Object.freeze({
  normal: time => preset({ relaxed: Math.sin(time) }),
  petting: () => preset({ relaxed: 1 }),
  angry: () => preset({ angry: 1 }, { ih: 1, oh: 0.1 }),
  surprised: () => preset({ surprised: 0.8 }, { aa: 0.5 }),
  disappointed: () => preset({ angry: 0.2, sad: 0.8, relaxed: 0.45 }, { oh: 0.3 }),
  reflecting: () => preset({ relaxed: 0.45, blinkLeft: 0.3, blinkRight: 0.3 }),
  eyesClosed: () => preset({ blinkLeft: 0.9, blinkRight: 0.9 }, { oh: 0.4, ou: 0.4 }),
  happy: () => preset({ relaxed: 0.5, surprised: 0.5 }, { aa: 0.5, oh: 0.3 }),
  happy2: (_time, speaking) => preset({ happy: speaking ? 0.5 : 1 }),
  negative: time => preset({ blinkLeft: 0.1 + Math.cos(time * 8) / 2, blinkRight: 0.1 + Math.cos(time * 8) / 2 }, { aa: 0.1 }),
  positive: time => preset({ blinkLeft: Math.cos(time * 10), blinkRight: Math.cos(time * 10) }, { aa: 0.1 }),
  alternateBlink: time => preset({ blinkLeft: Math.cos(time * 2), blinkRight: Math.sin(time * 2) }),
  // Eating owns only the mouth; relaxed leaves authored eyelids untouched.
  openMouthEating: () => ({ face: {}, mouth: { ...CLOSED_MOUTH, aa: 1 }, duration: 0.15, resetMouth: true }),
  sipping: () => preset({ blinkLeft: 0.4, blinkRight: 0.4 }, { oh: 0.8 }),
  relaxed: () => ({ face: { ...NEUTRAL_EMOTION, relaxed: 1 }, mouth: { ...CLOSED_MOUTH }, duration: 0.3 }),
});

/** Return fresh values so per-avatar animation state never leaks into preset definitions. */
export function getExpressionPreset(name, time = null, speaking = false) {
  return Object.hasOwn(PRESETS, name) ? PRESETS[name](time, speaking) : null;
}
