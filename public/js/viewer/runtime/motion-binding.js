import { createAvatarRootMotionState } from "../animation/root-motion.js";
import { createDragMotionState } from "../interaction/drag-motion.js";
import { createAvatarDepthState } from "../interaction/avatar-depth.js";

/** Live references for the bound avatar's motion and pose, like its rig view.
 * Capture/restore swaps runtime-owned objects rather than copying their springs
 * or clocks. Initialization allocates data only: no scene reads or subscriptions.
 */
export function createAvatarMotionBinding() {
  return {
    pose: {},
    chasing: false,
    // Soften pose interpolation after a VRMA; retain no extra bone snapshot.
    idleBlendUntil: 0,
    hipOriginX: null,
    hipOriginZ: null,
    root: createAvatarRootMotionState(),
    drag: createDragMotionState(),
    depth: createAvatarDepthState(),
  };
}
