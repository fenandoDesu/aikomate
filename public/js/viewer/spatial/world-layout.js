/** Reference world coordinates shared by placement, avatars and object physics.
 * Values are world units, independent of the host OS and monitor pixel scale.
 */

// Scripted objects use the same unshifted depth on every OS.
export const WORLD_Z_PLATFORM_OFFSET = 0;

// Preserve the macOS-reference room dimensions across platforms.
export const WORLD_DEPTH_MIN = -5;
export const WORLD_DEPTH_MAX = 1;
export const AVATAR_DEPTH_MIN = WORLD_DEPTH_MIN;
export const AVATAR_DEPTH_MAX = WORLD_DEPTH_MAX;

// Entry begins below the standing baseline; spawn depth is offset from rest.
export const AVATAR_STAND_Y = -0.5;
export const AVATAR_STAND_Z = 2;
export const AVATAR_ENTRY_START_Y = AVATAR_STAND_Y - 3;
export const AVATAR_SPAWN_Z = AVATAR_STAND_Z - 3;
