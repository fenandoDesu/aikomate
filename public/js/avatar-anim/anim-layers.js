/**
 * Per-avatar body-animation layers (low → high).
 * Highest active layer owns body pose writes for that avatar.
 *
 * Hierarchy (matches product rules):
 *   Drag/Entry (OVERRIDE)
 *   → Sit / Consumable / Volley (ACTIVITY)
 *   → Hearing / Reflective / Reactions / Talking (SPEECH_EMOTION)
 *   → Walk-run / Turning (LOCOMOTION)
 *   → Idle posing / VRMA (IDLE)
 *
 * Sit stays above speech so lip-sync can run while the body keeps sitting.
 */

export const ANIM_LAYER = Object.freeze({
  IDLE: "idle",
  LOCOMOTION: "locomotion",
  SPEECH_EMOTION: "speech_emotion",
  ACTIVITY: "activity",
  OVERRIDE: "override",
});

/** Higher number wins when multiple layers are claimed. */
export const ANIM_LAYER_PRIORITY = Object.freeze({
  [ANIM_LAYER.IDLE]: 0,
  [ANIM_LAYER.LOCOMOTION]: 10,
  [ANIM_LAYER.SPEECH_EMOTION]: 20,
  [ANIM_LAYER.ACTIVITY]: 30,
  [ANIM_LAYER.OVERRIDE]: 40,
});

/** Reasons attached to ACTIVITY (and sometimes SPEECH_EMOTION). */
export const ANIM_REASON = Object.freeze({
  CONSUMABLE_REACH: "consumable_reach",
  CONSUMABLE_CONSUME: "consumable_consume",
  VOLLEY: "volley",
  SIT: "sit",
  AUTONOMOUS_REST: "autonomous_rest",
  POST_MEAL: "post_meal",
  DRAG: "drag",
  ENTRY: "entry",
  SPEECH_REACTIONS: "speech_reactions",
  EMOTION: "emotion",
  TURN: "post_walk_turn",
  IDLE_ROAM: "idle_roam",
  /** Directed walk/run to a point (e.g. return on-screen after drag). */
  GO_TO: "go_to",
  /** Mid-air drop: falling / landing VRMA while the root falls onto a surface. */
  FALL: "fall",
  /** Sticky idle: dance VRMA + microphone IK while system media plays. */
  MUSIC_DANCE: "music_dance",
});

export function layerPriority(layer) {
  return ANIM_LAYER_PRIORITY[layer] ?? -1;
}

export function compareLayers(a, b) {
  return layerPriority(a) - layerPriority(b);
}
