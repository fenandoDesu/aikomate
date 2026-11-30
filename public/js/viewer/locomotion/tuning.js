import { AVATAR_DEPTH_MIN, AVATAR_DEPTH_MAX } from '../spatial/world-layout.js';

/** Authored locomotion defaults. Distances use world units; turn angles use radians.
 * Time suffixes distinguish milliseconds from seconds. Controllers own live state.
 */

/** Wheel travel changes projected size by a ratio, keeping near/far control symmetric. */
export const AVATAR_DEPTH_WHEEL_LOG_SENSITIVITY = 0.00075;

export const IDLE_WALK_CONFIG = {
  delayMin: 2500,
  delayMax: 6000,
  chance: 0.55,
  xRadius: 1.4,
  zRadius: 1.6,
  xLimit: 2.0,
  zMin: AVATAR_DEPTH_MIN,
  zMax: AVATAR_DEPTH_MAX,
  pauseExtension: 2200,
  minPlanarDist: 0.28,
};

export const POST_WALK_TURN_SETTLE_SEC = 0.35;
export const POST_WALK_TURN_MIN_YAW = 0.12;

/** Block face-turn / idle-roam / boundary re-queues after a turn finishes. */
export const POST_WALK_TURN_COOLDOWN_MS = 2200;

export const POST_WALK_TURN_RETARGET_MIN_YAW = 0.45;
export const POST_WALK_TURN_CHAIN_CROSSFADE_SEC = 0.14;

/** Longer walk/run → first turn-clip blend. */
export const POST_WALK_TURN_ENTRY_CROSSFADE_SEC = 0.28;

export const AVATAR_BOUNDARY_COOLDOWN_MS = 4500;

/** After a boundary retreat, block idle roam so it cannot walk straight back to the edge. */
export const AVATAR_BOUNDARY_IDLE_SUPPRESS_MS = 10000;
