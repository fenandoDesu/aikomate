/** Surface diagnostics retain runtime-owned attachment keys so detach can rearm logging. */
export function createSurfaceDiagnostics({ resolveAvatar, pose, now = () => performance.now(), log = message => console.log(message) }) {
  let lastFallMessage;
  let lastFallAt;
  function describeSurfaceSupport(match, { mode = "sit" } = {}) {
    const surface = match?.surface || {};
    const type = surface.type || "unknown";
    const label = surface.title
      ? ` title="${surface.title}"`
      : (surface.side ? ` side=${surface.side}` : "");
    const contactX = Number(match?.aikomateX);
    const contactY = Number(match?.aikomateY);
    const contactLabel = mode === "stand" || mode === "fall" ? "foot" : "hip";
    const parts = [
      `${type}${label}`,
      `surfaceY=${Number(match?.seatY).toFixed(1)}`,
      `${contactLabel}X=${contactX.toFixed(1)}`,
      `${contactLabel}Y=${contactY.toFixed(1)}`,
      `${contactLabel}DistanceY=${Number(match?.signedVDistance).toFixed(1)}`,
    ];
    if (mode === "sit") {
      parts.push(`pose=${Number(pose() ?? 0)}`);
    }
    if (Number.isFinite(surface.leftX) && Number.isFinite(surface.rightX)) {
      parts.push(`surfaceX=${Number(surface.leftX).toFixed(0)}..${Number(surface.rightX).toFixed(0)}`);
    }
    if (Number.isFinite(surface.topY)) {
      parts.push(`surfaceTopY=${Number(surface.topY).toFixed(0)}`);
    }
    if (surface.displayId != null) {
      parts.push(`display=${surface.displayId}`);
    }
    return parts.join(" ");
  }

  /** Identity only — omit jittery pixel bounds so refreshes do not re-log. */
  function getSurfaceSupportLogKey(mode, match) {
    const surface = match?.surface || match || {};
    return [
      mode,
      surface.type || "unknown",
      surface.displayId ?? "",
      surface.side || "",
      surface.title || "",
    ].join("|");
  }

  const SURFACE_SUPPORT_LOG_INTERVAL_MS = 4000;

  function logAvatarSurfaceSupport(avatarId, mode, match, reason = "attach") {
    const { id, runtime } = resolveAvatar(avatarId);
    const key = getSurfaceSupportLogKey(mode, match);
    if (runtime) {
      const keyField = mode === "stand" ? "lastLoggedStandSupportKey" : "lastLoggedSitSupportKey";
      // Dedupe only within the same mode so a recent [sit] cannot suppress [stand].
      if (runtime[keyField] === key) return;
      runtime[keyField] = key;
    }
    const description = describeSurfaceSupport(match, { mode: mode === "stand" ? "stand" : "sit" });
    log(`[${mode}] ${id} ${reason} on ${description}`);
  }

  function logAvatarFallEvent(message) {
    const timestamp = now();
    if (
      lastFallMessage === message
      && (timestamp - (lastFallAt || 0)) < SURFACE_SUPPORT_LOG_INTERVAL_MS
    ) {
      return;
    }
    lastFallMessage = message;
    lastFallAt = timestamp;
    log(message);
  }

  function markSurfaceSupportLost(runtime, reason = "lost") {
    if (!runtime) return;
    runtime.surfaceSupportLost = true;
    const timestamp = now();
    const hadSupport = Boolean(runtime.lastLoggedSitSupportKey || runtime.lastLoggedStandSupportKey);
    const recent = (timestamp - (Number(runtime.lastLoggedSupportLostAt) || 0)) < SURFACE_SUPPORT_LOG_INTERVAL_MS;
    if (hadSupport && !recent) {
      log(`[support] surface lost (${reason})`);
      runtime.lastLoggedSupportLostAt = timestamp;
    }
    // Clear both so the next sit/stand attach always logs again.
    runtime.lastLoggedSitSupportKey = null;
    runtime.lastLoggedStandSupportKey = null;
  }

  return { describe: describeSurfaceSupport, attach: logAvatarSurfaceSupport,
    lost: markSurfaceSupportLost, fall: logAvatarFallEvent };
}
