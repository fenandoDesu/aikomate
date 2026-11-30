/** Owns debug hitbox DOM and rendering; geometry remains in the existing spatial owner. */
export function createHitboxOverlay({ getParent, getContext, boneNames, boneMeta,
  ensureCameraBasis, selectedAvatar, withAvatar, ball, changed,
  document = globalThis.document, getStyle = globalThis.getComputedStyle }) {
  let disposed = false;
  let hitboxOverlayEnabled = false;
  let hitboxOverlay = null;
  const boneHitboxes = new Map();
  let ballHitbox = null;

  function ensureHitboxOverlayDom() {
    const parent = getParent();
    if (hitboxOverlay || !parent) return Boolean(hitboxOverlay);

    const parentStyle = getStyle(parent);
    if (parentStyle.position === "static") {
      parent.style.position = "relative";
    }

    hitboxOverlay = document.createElement("div");
    hitboxOverlay.style.position = "absolute";
    hitboxOverlay.style.top = "0";
    hitboxOverlay.style.left = "0";
    hitboxOverlay.style.width = "100%";
    hitboxOverlay.style.height = "100%";
    hitboxOverlay.style.pointerEvents = "none";
    hitboxOverlay.style.zIndex = "2";
    hitboxOverlay.style.display = "none";
    parent.appendChild(hitboxOverlay);

    ballHitbox = document.createElement("div");
    ballHitbox.style.position = "absolute";
    ballHitbox.style.border = "1px dashed rgba(255, 165, 0, 0.9)";
    ballHitbox.style.borderRadius = "50%";
    ballHitbox.style.pointerEvents = "none";
    ballHitbox.style.fontSize = "10px";
    ballHitbox.style.lineHeight = "1.1";
    ballHitbox.style.fontFamily = "var(--app-font)";
    ballHitbox.style.color = "rgba(255, 200, 120, 0.9)";
    ballHitbox.style.textAlign = "center";
    ballHitbox.style.textShadow = "0 0 4px rgba(0,0,0,0.85)";
    ballHitbox.style.display = "flex";
    ballHitbox.style.alignItems = "center";
    ballHitbox.style.justifyContent = "center";
    ballHitbox.style.backgroundColor = "rgba(0,0,0,0.12)";
    hitboxOverlay.appendChild(ballHitbox);

    return true;
  }

  function setHitboxOverlayEnabled(enabled) {
    if (disposed) return;
    const next = Boolean(enabled);
    if (next === hitboxOverlayEnabled) return;
    hitboxOverlayEnabled = next;

    if (next) {
      if (ensureHitboxOverlayDom()) {
        hitboxOverlay.style.display = "";
        buildHitboxOverlays();
      }
    } else if (hitboxOverlay) {
      hitboxOverlay.style.display = "none";
    }

    changed();
  }

  function buildHitboxOverlays() {
    if (disposed || !hitboxOverlayEnabled) return;
    if (!ensureHitboxOverlayDom()) return;
    boneHitboxes.forEach(el => el.remove());
    boneHitboxes.clear();
    if (!hitboxOverlay) return;

    for (const boneName of boneNames) {
      const box = document.createElement('div');
      box.style.position = "absolute";
      box.style.border = "1px solid rgba(0, 200, 255, 0.85)";
      box.style.pointerEvents = "none";
      box.style.display = "none";
      box.style.fontSize = "10px";
      box.style.lineHeight = "1.1";
      box.style.fontFamily = "var(--app-font)";
      box.style.color = "rgba(0, 255, 255, 0.9)";
      box.style.textAlign = "center";
      box.style.textShadow = "0 0 4px rgba(0,0,0,0.85)";
      box.style.paddingTop = "2px";
      box.style.boxSizing = "border-box";
      box.style.backgroundColor = "rgba(0,0,0,0.15)";
      hitboxOverlay.appendChild(box);
      boneHitboxes.set(boneName, box);
    }
  }

  function updateHitboxOverlays() {
    if (disposed) return;
    const debugTarget = selectedAvatar();
    if (debugTarget?.vrm && debugTarget.vrm !== getContext().model) {
      withAvatar(debugTarget, updateHitboxOverlaysForCurrentAvatar);
    } else {
      updateHitboxOverlaysForCurrentAvatar();
    }
  }

  function updateHitboxOverlaysForCurrentAvatar() {
    if (disposed || !hitboxOverlayEnabled) return;
    if (!hitboxOverlay) return;
    const { renderer, camera } = getContext();
    if (!renderer || !renderer.domElement) return;

    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (camera) {
      ensureCameraBasis();
    }

    boneHitboxes.forEach((box, boneName) => {
      const meta = boneMeta(boneName);
      if (!meta) {
        box.style.display = "none";
        return;
      }

      const { screen, rotation, depthCenter, halfWidthPx, halfHeightPx } = meta;
      const width = Math.max(1, halfWidthPx * 2);
      const height = Math.max(1, halfHeightPx * 2);
      box.style.display = "";
      box.style.width = `${width}px`;
      box.style.height = `${height}px`;
      box.style.left = `${screen.x - width * 0.5}px`;
      box.style.top = `${screen.y - height * 0.5}px`;
      box.style.transformOrigin = "center";
      box.style.transform = `rotate(${rotation}rad)`;
      const depthLabel = Number.isFinite(depthCenter) ? depthCenter.toFixed(2) : "";
      box.textContent = depthLabel ? `z:${depthLabel}` : "";
    });
    const target = selectedAvatar();
    if (target?.id) hitboxOverlay.setAttribute("data-debug-avatar-id", String(target.id));
  }

  function updateBallHitboxOverlay() {
    if (disposed || !hitboxOverlayEnabled) return;
    if (!hitboxOverlay) return;
    const { renderer, camera } = getContext();
    if (!renderer || !renderer.domElement) return;
    if (!ballHitbox) return;
    const beachBall = ball.read();
    if (!beachBall) {
      ballHitbox.style.display = "none";
      return;
    }

    const ballDepth = beachBall.position.z;

    const ballScreen = ball.project(beachBall, camera, renderer);
    if (ballScreen.z < -1 || ballScreen.z > 1) {
      ballHitbox.style.display = "none";
      return;
    }

    const radius = ball.radius();
    const diameter = radius * 2;
    ballHitbox.style.display = "flex";
    ballHitbox.style.width = `${diameter}px`;
    ballHitbox.style.height = `${diameter}px`;
    ballHitbox.style.left = `${ballScreen.x - radius}px`;
    ballHitbox.style.top = `${ballScreen.y - radius}px`;
    ballHitbox.textContent = `z:${ballDepth.toFixed(2)}`;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    hitboxOverlayEnabled = false;
    hitboxOverlay?.remove();
    hitboxOverlay = null;
    ballHitbox = null;
    boneHitboxes.clear();
  }

  return { get enabled() { return hitboxOverlayEnabled; }, setEnabled: setHitboxOverlayEnabled,
    rebuild: buildHitboxOverlays, update: updateHitboxOverlays, updateBall: updateBallHitboxOverlay, dispose };
}
