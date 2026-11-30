import { BasicShadowMap, PCFSoftShadowMap } from 'three';

const MAX_PIXEL_RATIO = 1.75;

export function normalizeQualityLevel(level) {
  const number = Number(level);
  return [1, 2, 3].includes(number) ? number : 2;
}

const PRESETS = {
  // Antialiasing stays on: changing it would require a new WebGL context.
  1: { antialias: true, pixelRatio: 0.8, shadows: false, shadowType: BasicShadowMap,
    shadowMapSize: 0, anisotropy: 0, shadowBias: 0, normalBias: 0 },
  2: { antialias: true, pixelRatio: 1, shadows: true, shadowType: BasicShadowMap,
    shadowMapSize: 1024, anisotropy: 2, shadowBias: -0.0005, normalBias: 0.02 },
  3: { antialias: true, shadows: true, shadowType: PCFSoftShadowMap,
    shadowMapSize: 2048, anisotropy: 8, shadowBias: -0.0005, normalBias: 0.035 },
};

export function getQualityPreset(level, devicePixelRatio = 1) {
  const quality = normalizeQualityLevel(level);
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return { ...PRESETS[quality], pixelRatio: quality === 3 ? Math.min(ratio, MAX_PIXEL_RATIO) : PRESETS[quality].pixelRatio };
}

export function getBaseShadowOpacity(level) {
  return { 1: 0.35, 2: 0.6, 3: 0.8 }[normalizeQualityLevel(level)];
}
