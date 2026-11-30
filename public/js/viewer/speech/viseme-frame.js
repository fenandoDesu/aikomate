/** Provider phonemes map to the five standard VRM mouth expressions. */
export const SPEECH_VISEMES = Object.freeze(['aa', 'ih', 'ee', 'oh', 'ou']);
const PHONEME_VISEME = Object.freeze({
  A: 'aa', E: 'ee', I: 'ih', O: 'oh', U: 'ou',
  B: 'ou', P: 'ou', M: 'ou', S: 'ih', T: 'ee', K: 'oh', L: 'ee', R: 'ou',
});
const MOUTH_BLEND_SPEED = 8;
const MAX_OPENING = 0.7;

/** Apply a speech mouth frame to the resolved performer, returning UI meter levels. */
export function applySpeechVisemeFrame(manager, { phonemes, elapsed, delta, driveMouth }) {
  const time = Number.isFinite(elapsed) ? elapsed : 0;
  const targets = { aa: 0, ih: 0, ee: 0, oh: 0, ou: 0 };
  if (driveMouth && Array.isArray(phonemes)) {
    for (const phoneme of phonemes) {
      const start = Number(phoneme?.start), duration = Number(phoneme?.duration);
      if (!Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0
        || time < start || time >= start + duration) continue;
      const viseme = PHONEME_VISEME[String(phoneme.phoneme || 'A').toUpperCase()] || 'aa';
      const strength = 1 - (time - start) / duration;
      targets[viseme] = Math.min(Math.max(targets[viseme], strength * 0.9), MAX_OPENING);
    }
  }
  const step = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 0.033)) : 0;
  for (const viseme of SPEECH_VISEMES) {
    const value = manager.getValue(viseme);
    const current = Number.isFinite(value) ? value : 0;
    manager.setValue(viseme, current + (targets[viseme] - current) * step * MOUTH_BLEND_SPEED);
  }
  const breath = 0.015 + Math.sin(time * 1.8) * 0.01;
  manager.setValue('aa', Math.max(manager.getValue('aa') ?? 0, breath));
  manager.update();

  const levels = SPEECH_VISEMES.map(viseme => targets[viseme]);
  const bands = [];
  for (let index = 0; index < 7; index++) {
    const position = index / 6 * 4;
    const left = levels[Math.floor(position)], right = levels[Math.min(4, Math.ceil(position))];
    bands.push(Math.min(1, (left + (right - left) * (position % 1)) * 1.38 + breath * 2.6));
  }
  return { level: Math.max(...levels, 0), bands };
}
