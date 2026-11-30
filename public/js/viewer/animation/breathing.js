import { eulerAngles, createVrmAngle } from './pose-syntax.js';

/** Defines the low-amplitude breathing layer shared by idle and speech. */
export function createBreathingPoses({ getVrmFactor }) {
  const vrmAngle = createVrmAngle(getVrmFactor);

  const BREATHING_CLIP = {
    loop: true,
    duration: 3,
    speed: .5,
    vars: {
      yaw: 0,
      pitch: 0,
      weight: 0,
    },
    keyframes: [
      { t: 0.0, pose: "breathing1", ease: "cubicInOut" },
      { t: 1.0, pose: "breathing2", ease: "cubicInOut" },
      { t: 2.0, pose: "breathing3", ease: "cubicInOut" },
      { t: 3.0, pose: "breathing1", ease: "cubicInOut" },
    ],
    events: [

    ]
  };

  const BREATHING_POSES = {
    breathing1: {
      head: eulerAngles(vrmAngle(-3), 0, vrmAngle(0)),
      neck: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      spine: eulerAngles(vrmAngle(3), 0, vrmAngle(0)),

    },
    breathing2: {
      head: eulerAngles(vrmAngle(-3), 0, vrmAngle(0)),
      neck: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      spine: eulerAngles(vrmAngle(3), 0, vrmAngle(0)),
    },
    breathing3: {
      head: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      neck: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
      spine: eulerAngles(vrmAngle(0), 0, vrmAngle(0)),
    },

  };

  return { BREATHING_CLIP, BREATHING_POSES };
}
