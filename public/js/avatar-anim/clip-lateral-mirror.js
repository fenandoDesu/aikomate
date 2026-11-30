/**
 * Lateral (left↔right) retargeting for AnimationClip tracks.
 *
 * Paired bones: retarget right tracks onto the matching left bone (and vice versa).
 * Neutral bones (hips, spine, neck, …) and track values are left unchanged.
 */

const LEFT_TOKEN_RE = /left/i;
const RIGHT_TOKEN_RE = /right/i;
const BIPED_L_RE = /_L(?=_|$)/;
const BIPED_R_RE = /_R(?=_|$)/;

function preserveCaseSwap(source, replacement) {
  if (source === source.toUpperCase()) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/**
 * Swap a node name across the sagittal plane, or return null when the name is
 * not laterally paired (neutral / center bones, expressions without L/R, etc.).
 */
export function swapLateralBoneName(nodeName) {
  const name = String(nodeName || "");
  if (!name) return null;

  const hasLeft = LEFT_TOKEN_RE.test(name);
  const hasRight = RIGHT_TOKEN_RE.test(name);
  if (hasLeft && !hasRight) {
    return name.replace(/left/gi, (token) => preserveCaseSwap(token, "right"));
  }
  if (hasRight && !hasLeft) {
    return name.replace(/right/gi, (token) => preserveCaseSwap(token, "left"));
  }
  if (BIPED_L_RE.test(name) && !BIPED_R_RE.test(name)) {
    return name.replace(BIPED_L_RE, "_R");
  }
  if (BIPED_R_RE.test(name) && !BIPED_L_RE.test(name)) {
    return name.replace(BIPED_R_RE, "_L");
  }
  return null;
}

function splitTrackName(trackName) {
  const name = String(trackName || "");
  const dot = name.indexOf(".");
  if (dot <= 0) return null;
  return {
    nodeName: name.slice(0, dot),
    property: name.slice(dot + 1),
  };
}

function cloneTrackWith(track, { name } = {}) {
  const out = typeof track.clone === "function" ? track.clone() : {
    name: track.name,
    times: track.times,
    values: track.values,
  };
  if (name != null) out.name = name;
  return out;
}

/**
 * Retarget a single keyframe track laterally. Returns a new track when renamed.
 */
export function mirrorTrackLaterally(track) {
  if (!track) return track;
  const parts = splitTrackName(track.name);
  if (!parts) return track;

  const pairedName = swapLateralBoneName(parts.nodeName);
  if (!pairedName) return track;
  return cloneTrackWith(track, { name: `${pairedName}.${parts.property}` });
}

/**
 * Retarget every paired-bone track in a clip's track list. Safe on a cloned clip.
 * @param {Array} tracks
 * @returns {Array}
 */
export function mirrorAnimationTracksLaterally(tracks) {
  if (!Array.isArray(tracks)) return tracks;
  return tracks.map((track) => mirrorTrackLaterally(track));
}
