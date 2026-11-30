import { getSitCornerInsetsForDisplay, resolveCornerSitGlobalX } from '../../avatar-anim/sit-corner-assist.js';

/** Owns diagnostic monitor/seat DOM; coordinate transforms remain supplied by the scene. */
export function createBoundsOverlay({ getParent, getDisplays, getCanvasRect, getDisplayClientRect,
  getWorldWalkBounds, getSitCornerSettings, globalPointToClientPoint, getWalkInset = () => 0,
  onBoundsChanged = () => {}, onSitCornerChanged = () => {},
  document = globalThis.document, getComputedStyle = globalThis.getComputedStyle }) {
  let boundsOverlayEnabled = false, sitCornerOverlayEnabled = false, disposed = false;
  let boundsOverlay = null;
  const boundsOverlayBoxes = [];

  function ensureBoundsOverlayDom() {
    const canvasParent = getParent();
    if (disposed) return false;
    if (boundsOverlay || !canvasParent) return Boolean(boundsOverlay);

    const parentStyle = getComputedStyle(canvasParent);
    if (parentStyle.position === "static") {
      canvasParent.style.position = "relative";
    }

    boundsOverlay = document.createElement("div");
    boundsOverlay.className = "aikomate-bounds-overlay";
    boundsOverlay.style.position = "absolute";
    boundsOverlay.style.top = "0";
    boundsOverlay.style.left = "0";
    boundsOverlay.style.width = "100%";
    boundsOverlay.style.height = "100%";
    boundsOverlay.style.pointerEvents = "none";
    boundsOverlay.style.zIndex = "3";
    boundsOverlay.style.display = "none";
    boundsOverlay.style.overflow = "hidden";
    canvasParent.appendChild(boundsOverlay);
    return true;
  }

  function clearBoundsOverlayBoxes() {
    for (const el of boundsOverlayBoxes) el.remove();
    boundsOverlayBoxes.length = 0;
  }

  function ensureBoundsOverlayBox(index, style) {
    let box = boundsOverlayBoxes[index];
    if (!box) {
      box = document.createElement("div");
      box.style.position = "absolute";
      box.style.boxSizing = "border-box";
      box.style.pointerEvents = "none";
      box.style.fontSize = "11px";
      box.style.lineHeight = "1.2";
      box.style.fontFamily = "var(--app-font)";
      box.style.textShadow = "0 0 4px rgba(0,0,0,0.9)";
      box.style.padding = "4px 6px";
      box.style.whiteSpace = "pre";
      boundsOverlay.appendChild(box);
      boundsOverlayBoxes[index] = box;
    }
    box.style.border = style.border;
    box.style.background = style.background;
    box.style.color = style.color;
    box.textContent = style.label || "";
    return box;
  }

  function setBoundsOverlayBoxRect(box, left, top, width, height) {
    if (!box) return;
    if (!(width > 1) || !(height > 1) || ![left, top, width, height].every(Number.isFinite)) {
      box.style.display = "none";
      return;
    }
    box.style.display = "";
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;
  }

  function updateBoundsOverlays() {
    if (!boundsOverlayEnabled && !sitCornerOverlayEnabled) return;
    if (!ensureBoundsOverlayDom()) return;
    boundsOverlay.style.display = "";

    const canvasRect = getCanvasRect();
    if (!(canvasRect?.width > 0) || !(canvasRect?.height > 0)) {
      boundsOverlay.style.display = "none";
      return;
    }

    const displays = getDisplays();
    const palette = [
      { border: "2px solid rgba(80, 220, 255, 0.95)", background: "rgba(80, 220, 255, 0.07)", color: "rgba(180, 240, 255, 0.95)" },
      { border: "2px solid rgba(255, 170, 70, 0.95)", background: "rgba(255, 170, 70, 0.07)", color: "rgba(255, 210, 140, 0.95)" },
      { border: "2px solid rgba(140, 255, 140, 0.95)", background: "rgba(140, 255, 140, 0.07)", color: "rgba(190, 255, 190, 0.95)" },
      { border: "2px solid rgba(220, 140, 255, 0.95)", background: "rgba(220, 140, 255, 0.07)", color: "rgba(235, 190, 255, 0.95)" },
    ];

    let boxIndex = 0;
    displays.forEach((display, index) => {
      const clientRect = display ? getDisplayClientRect(display) : canvasRect;
      if (!clientRect?.width || !clientRect?.height) return;

      const style = palette[index % palette.length];
      const inset = getWalkInset();
      const screenTop = clientRect.top - canvasRect.top;
      const label = display?.id != null
        ? `screen ${display.id}${display.primary ? " (primary)" : ""}`
        : "screen";

      if (boundsOverlayEnabled) {
        const walkBounds = getWorldWalkBounds(clientRect);
        const walkBox = ensureBoundsOverlayBox(boxIndex++, {
          border: style.border,
          background: style.background,
          color: style.color,
          label: [
            `${label}  screen bounds`,
            inset ? `inset ${inset}px` : "edge-to-edge",
            `x[${walkBounds.minX.toFixed(2)}, ${walkBounds.maxX.toFixed(2)}]`,
            `z[${walkBounds.minZ.toFixed(2)}, ${walkBounds.maxZ.toFixed(2)}]`,
          ].join("\n"),
        });
        // Monitor edges define the room; reprojecting a world corridor shrinks this box.
        setBoundsOverlayBoxRect(walkBox, clientRect.left - canvasRect.left,
          clientRect.top - canvasRect.top, clientRect.width, clientRect.height);
      }

      if (sitCornerOverlayEnabled && display?.bounds) {
        const insets = getSitCornerInsetsForDisplay(getSitCornerSettings(), display.id);
        const leftGlobalX = resolveCornerSitGlobalX(display.bounds, "left", insets.leftInsetPx);
        const rightGlobalX = resolveCornerSitGlobalX(display.bounds, "right", insets.rightInsetPx);
        const leftClient = Number.isFinite(leftGlobalX)
          ? globalPointToClientPoint(leftGlobalX, display.bounds.y)
          : null;
        const rightClient = Number.isFinite(rightGlobalX)
          ? globalPointToClientPoint(rightGlobalX, display.bounds.y)
          : null;
        const markerHeight = Math.max(24, clientRect.height);
        if (leftClient) {
          const leftBox = ensureBoundsOverlayBox(boxIndex++, {
            border: "2px solid rgba(255, 90, 140, 0.95)",
            background: "rgba(255, 90, 140, 0.12)",
            color: "rgba(255, 180, 200, 0.95)",
            label: `${label} sit L +${insets.leftInsetPx}px`,
          });
          setBoundsOverlayBoxRect(
            leftBox,
            leftClient.x - canvasRect.left - 1,
            screenTop,
            3,
            markerHeight,
          );
        }
        if (rightClient) {
          const rightBox = ensureBoundsOverlayBox(boxIndex++, {
            border: "2px solid rgba(255, 90, 140, 0.95)",
            background: "rgba(255, 90, 140, 0.12)",
            color: "rgba(255, 180, 200, 0.95)",
            label: `${label} sit R +${insets.rightInsetPx}px`,
          });
          setBoundsOverlayBoxRect(
            rightBox,
            rightClient.x - canvasRect.left - 1,
            screenTop,
            3,
            markerHeight,
          );
        }
      }
    });

    for (let i = boxIndex; i < boundsOverlayBoxes.length; i++) {
      const spare = boundsOverlayBoxes[i];
      if (spare) spare.style.display = "none";
    }
  }

  function setBoundsOverlayEnabled(enabled) {
    if (disposed) return;
    const next = Boolean(enabled);
    if (next === boundsOverlayEnabled) return;
    boundsOverlayEnabled = next;

    if (next || sitCornerOverlayEnabled) {
      if (ensureBoundsOverlayDom()) {
        boundsOverlay.style.display = "";
        updateBoundsOverlays();
      }
    } else if (boundsOverlay) {
      clearBoundsOverlayBoxes();
      boundsOverlay.style.display = "none";
    }

    onBoundsChanged();
  }

  function setSitCornerOverlayEnabled(enabled) {
    if (disposed) return;
    const next = Boolean(enabled);
    if (next === sitCornerOverlayEnabled) return;
    sitCornerOverlayEnabled = next;
    if (next || boundsOverlayEnabled) {
      if (ensureBoundsOverlayDom()) {
        boundsOverlay.style.display = "";
        updateBoundsOverlays();
      }
    } else if (boundsOverlay) {
      clearBoundsOverlayBoxes();
      boundsOverlay.style.display = "none";
    }
    onSitCornerChanged();
  }


  return {
    get boundsEnabled() { return boundsOverlayEnabled; },
    get sitCornerEnabled() { return sitCornerOverlayEnabled; },
    update: updateBoundsOverlays, setBoundsEnabled: setBoundsOverlayEnabled, setSitCornerEnabled: setSitCornerOverlayEnabled,
    dispose() {
      disposed = true; boundsOverlayEnabled = false; sitCornerOverlayEnabled = false;
      clearBoundsOverlayBoxes(); boundsOverlay?.remove(); boundsOverlay = null;
    },
  };
}
