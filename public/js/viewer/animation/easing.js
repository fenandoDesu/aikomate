/** Shared easing curves for authored clips and root motion. */
export function ease(t, type = "linear") {
  if (typeof type === "function") return type(t);
  return (EASINGS[type] || EASINGS.linear)(t);
}

const linear = t => t;

const easeIn = t => t * t;

const easeOut = t => 1 - (1 - t) * (1 - t);

const easeInOut = t =>
  t < 0.5
    ? 2 * t * t
    : 1 - Math.pow(-2 * t + 2, 2) / 2;

const easeInCubic = t => t * t * t;

const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

const easeInOutCubic = t =>
  t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;

const sineInOut = t => (1 - Math.cos(t * Math.PI)) / 2;

const backOut = t => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

const bounceOut = t => {
  const n1 = 7.5625;
  const d1 = 2.75;

  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
};

const EASINGS = {
  linear,
  easeIn,
  easeOut,
  easeInOut,
  easeInCubic,
  easeOutCubic,
  easeInOutCubic,
  cubicOut: easeOutCubic,
  cubicInOut: easeInOutCubic,
  sineInOut,
  backOut,
  bounceOut
};
