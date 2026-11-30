import * as THREE from 'three';

/** DOM controls own their pointer capture and placement; pose writes go through callbacks. */
export function createBoneControlsPanel({ getContext, getParent, getSelectedBoneName, getDebugBone,
  getBoneDebugAuthoredEuler, setDebugBoneEuler, clearDebugBoneOverride, clearAllDebugBoneOverrides, selectDebugBone,
  getCanvasRectCached, globalMouseToCanvas, worldToCanvas, getTargetLabel,
  updateBoneDebugAxisRings, hideBoneDebugAxisRings, document = globalThis.document,
  getComputedStyle = globalThis.getComputedStyle }) {
  let boneDebugControls = null;
  let boneDebugPanelManualPosition = null;
  let boneDebugPanelDrag = null;
  let boneDebugControlsSyncing = false;
  const BONE_DEBUG_AXIS_MIN_DEG = -360;
  const BONE_DEBUG_AXIS_MAX_DEG = 360;

  function createBoneDebugAxisControl(axis, label) {
    const row = document.createElement("label");
    row.style.cssText = "display:grid;grid-template-columns:18px 1fr 64px;align-items:center;gap:7px;font:11px/1.2 var(--app-font);";

    const text = document.createElement("span");
    text.textContent = label;
    text.style.color = "#dcdcaa";

    const range = document.createElement("input");
    range.type = "range";
    range.min = String(BONE_DEBUG_AXIS_MIN_DEG);
    range.max = String(BONE_DEBUG_AXIS_MAX_DEG);
    range.step = "0.1";
    range.style.width = "100%";

    const number = document.createElement("input");
    number.type = "number";
    number.min = String(BONE_DEBUG_AXIS_MIN_DEG);
    number.max = String(BONE_DEBUG_AXIS_MAX_DEG);
    number.step = "0.1";
    number.style.cssText = "width:64px;background:#1e1e1e;color:#d4d4d4;border:1px solid #444;border-radius:4px;padding:3px 4px;font:11px var(--app-font);";

    const onInput = (event) => {
      if (boneDebugControlsSyncing || !getSelectedBoneName()) return;
      const current = getBoneDebugAuthoredEuler(getSelectedBoneName());
      if (!current) return;
      const next = { ...current, [axis]: Number(event.target.value) };
      setDebugBoneEuler(getSelectedBoneName(), next);
    };

    range.addEventListener("input", onInput);
    number.addEventListener("input", onInput);
    row.append(text, range, number);

    return { row, range, number };
  }

  function getBoneDebugPanelPointer(event) {
    const canvasRect = getCanvasRectCached();
    if (!canvasRect) return null;
    return {
      x: (event?.clientX ?? 0) - canvasRect.left,
      y: (event?.clientY ?? 0) - canvasRect.top,
    };
  }

  function clampBoneDebugPanelPosition(left, top, root) {
    const { renderer } = getContext();
    const width = renderer?.domElement?.clientWidth ?? 0;
    const height = renderer?.domElement?.clientHeight ?? 0;
    const rootWidth = root?.offsetWidth || 280;
    const rootHeight = root?.offsetHeight || 150;

    return {
      left: THREE.MathUtils.clamp(left, 8, Math.max(8, width - rootWidth - 8)),
      top: THREE.MathUtils.clamp(top, 8, Math.max(8, height - rootHeight - 8)),
    };
  }

  function setBoneDebugPanelPosition(left, top, root = boneDebugControls?.root) {
    if (!root) return null;
    const pos = clampBoneDebugPanelPosition(left, top, root);
    root.style.left = `${pos.left}px`;
    root.style.top = `${pos.top}px`;
    return pos;
  }

  function beginBoneDebugPanelDrag(event, root) {
    if (!root || event.button !== 0) return;
    const pointer = getBoneDebugPanelPointer(event);
    if (!pointer) return;

    event.preventDefault();
    event.stopPropagation();

    boneDebugPanelDrag = {
      pointerId: event.pointerId,
      startX: pointer.x,
      startY: pointer.y,
      startLeft: root.offsetLeft,
      startTop: root.offsetTop,
    };
    root.setPointerCapture?.(event.pointerId);
  }

  function updateBoneDebugPanelDrag(event, root) {
    if (!root || !boneDebugPanelDrag) return;
    if (event.pointerId !== boneDebugPanelDrag.pointerId) return;
    const pointer = getBoneDebugPanelPointer(event);
    if (!pointer) return;

    event.preventDefault();
    event.stopPropagation();

    const next = setBoneDebugPanelPosition(
      boneDebugPanelDrag.startLeft + pointer.x - boneDebugPanelDrag.startX,
      boneDebugPanelDrag.startTop + pointer.y - boneDebugPanelDrag.startY,
      root
    );
    if (next) boneDebugPanelManualPosition = next;
  }

  function endBoneDebugPanelDrag(event, root) {
    if (!boneDebugPanelDrag) return;
    if (event.pointerId !== boneDebugPanelDrag.pointerId) return;
    if (root?.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
    boneDebugPanelDrag = null;
  }

  function ensureBoneDebugControls() {
    const canvasParent = getParent();
    if (boneDebugControls) return boneDebugControls;
    if (!canvasParent) return null;

    if (getComputedStyle(canvasParent).position === "static") {
      canvasParent.style.position = "relative";
    }

    const root = document.createElement("div");
    root.className = "aikomate-bone-debug-panel";
    root.style.cssText =
      "position:absolute;display:none;z-index:80;min-width:260px;max-width:310px;" +
      "padding:10px;border:1px solid rgba(117,177,255,0.75);border-radius:10px;" +
      "background:rgba(30,30,30,0.94);color:#d4d4d4;box-shadow:0 8px 28px rgba(0,0,0,0.38);" +
      "pointer-events:auto;backdrop-filter:blur(8px);";

    const marker = document.createElement("div");
    marker.style.cssText =
      "position:absolute;display:none;z-index:79;width:14px;height:14px;border:2px solid #75b1ff;" +
      "border-radius:50%;background:rgba(14,99,156,0.45);box-shadow:0 0 12px rgba(117,177,255,0.9);" +
      "pointer-events:none;transform:translate(-50%,-50%);";

    const title = document.createElement("div");
    title.style.cssText = "font:600 12px/1.3 var(--app-font);margin-bottom:4px;color:#fff;";

    const hint = document.createElement("div");
    hint.textContent = "Authored axis angles, translated to Euler in Dev Tools.";
    hint.style.cssText = "font:10px/1.25 var(--app-font);color:#aaa;";

    const dragHandle = document.createElement("div");
    dragHandle.title = "Drag angle controls";
    dragHandle.style.cssText =
      "margin:-10px -10px 8px;padding:10px 10px 8px;border-bottom:1px solid rgba(117,177,255,0.24);" +
      "cursor:move;user-select:none;";
    dragHandle.append(title, hint);

    const axes = {
      x: createBoneDebugAxisControl("x", "X"),
      y: createBoneDebugAxisControl("y", "Y"),
      z: createBoneDebugAxisControl("z", "Z"),
    };
    const axisWrap = document.createElement("div");
    axisWrap.style.cssText = "display:flex;flex-direction:column;gap:6px;";
    axisWrap.append(axes.x.row, axes.y.row, axes.z.row);

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:6px;margin-top:9px;";

    const makeButton = (label) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.style.cssText =
        "border:1px solid #555;background:#2d2d2d;color:#d4d4d4;border-radius:5px;" +
        "padding:4px 7px;font:11px var(--app-font);cursor:pointer;";
      return button;
    };

    const resetButton = makeButton("Reset Bone");
    resetButton.addEventListener("click", () => clearDebugBoneOverride(getSelectedBoneName()));
    const resetAllButton = makeButton("Reset All");
    resetAllButton.addEventListener("click", clearAllDebugBoneOverrides);
    const closeButton = makeButton("Close");
    closeButton.addEventListener("click", () => selectDebugBone(null));
    actions.append(resetButton, resetAllButton, closeButton);

    root.addEventListener("pointerdown", (event) => event.stopPropagation());
    root.addEventListener("pointermove", (event) => updateBoneDebugPanelDrag(event, root));
    root.addEventListener("pointerup", (event) => endBoneDebugPanelDrag(event, root));
    root.addEventListener("pointercancel", (event) => endBoneDebugPanelDrag(event, root));
    root.addEventListener("lostpointercapture", (event) => endBoneDebugPanelDrag(event, root));
    root.addEventListener("mousedown", (event) => event.stopPropagation());
    root.addEventListener("mousemove", (event) => event.stopPropagation());
    root.addEventListener("wheel", (event) => event.stopPropagation());
    dragHandle.addEventListener("pointerdown", (event) => beginBoneDebugPanelDrag(event, root));

    root.append(dragHandle, axisWrap, actions);
    canvasParent.append(marker, root);

    boneDebugControls = { root, marker, title, axes };
    return boneDebugControls;
  }

  function updateBoneDebugControlsForCurrentAvatar(forceSyncInputs = false) {
    const { vrm, camera, renderer } = getContext();
    const controls = ensureBoneDebugControls();
    if (!controls) return;

    const bone = getDebugBone(getSelectedBoneName());
    if (!bone?.quaternion || !vrm) {
      controls.root.style.display = "none";
      controls.marker.style.display = "none";
      hideBoneDebugAxisRings();
      return;
    }

    updateBoneDebugAxisRings(bone);

    const point = worldToCanvas(bone, camera, renderer);
    if (!point || point.z < -1 || point.z > 1) {
      controls.root.style.display = "none";
      controls.marker.style.display = "none";
    } else {
      const autoLeft = point.x + 18;
      const autoTop = point.y - 22;
      const panelPosition = boneDebugPanelManualPosition
        ? clampBoneDebugPanelPosition(
          boneDebugPanelManualPosition.left,
          boneDebugPanelManualPosition.top,
          controls.root
        )
        : clampBoneDebugPanelPosition(autoLeft, autoTop, controls.root);

      controls.root.style.display = "";
      controls.marker.style.display = "";
      controls.root.style.left = `${panelPosition.left}px`;
      controls.root.style.top = `${panelPosition.top}px`;
      if (boneDebugPanelManualPosition) boneDebugPanelManualPosition = panelPosition;
      controls.marker.style.left = `${point.x}px`;
      controls.marker.style.top = `${point.y}px`;
    }
    controls.title.textContent = `${getTargetLabel()}: ${getSelectedBoneName()}`;

    const current = getBoneDebugAuthoredEuler(getSelectedBoneName());
    if (!current) return;

    const active = document.activeElement;
    boneDebugControlsSyncing = true;
    for (const axis of ["x", "y", "z"]) {
      const value = Number(current[axis]).toFixed(1);
      const axisControl = controls.axes[axis];
      if (forceSyncInputs || active !== axisControl.range) {
        axisControl.range.value = value;
      }
      if (forceSyncInputs || active !== axisControl.number) {
        axisControl.number.value = value;
      }
    }
    boneDebugControlsSyncing = false;
  }

  function isMouseOverBoneDebugControls(globalMouse, windowBounds) {
    const root = boneDebugControls?.root;
    if (!root || root.style.display === "none") return false;

    const mouse = globalMouseToCanvas(globalMouse, windowBounds);
    if (!mouse) return false;

    const panelLeft = root.offsetLeft;
    const panelTop = root.offsetTop;
    const panelRight = panelLeft + root.offsetWidth;
    const panelBottom = panelTop + root.offsetHeight;

    return mouse.x >= panelLeft &&
      mouse.x <= panelRight &&
      mouse.y >= panelTop &&
      mouse.y <= panelBottom;
  }

  function isEventOverBoneDebugControls(event) {
    const root = boneDebugControls?.root;
    if (!root || root.style.display === "none") return false;

    const eventTarget = event?.target;
    if (eventTarget && root.contains(eventTarget)) {
      return true;
    }

    const canvasRect = getCanvasRectCached();
    if (!canvasRect) return false;

    const x = (event?.clientX ?? 0) - canvasRect.left;
    const y = (event?.clientY ?? 0) - canvasRect.top;
    const panelLeft = root.offsetLeft;
    const panelTop = root.offsetTop;
    const panelRight = panelLeft + root.offsetWidth;
    const panelBottom = panelTop + root.offsetHeight;

    return x >= panelLeft &&
      x <= panelRight &&
      y >= panelTop &&
      y <= panelBottom;
  }

  function resetPosition() {
    const root = boneDebugControls?.root;
    if (boneDebugPanelDrag && root?.hasPointerCapture?.(boneDebugPanelDrag.pointerId)) {
      root.releasePointerCapture(boneDebugPanelDrag.pointerId);
    }
    boneDebugPanelDrag = null;
    boneDebugPanelManualPosition = null;
  }
  function dispose() {
    resetPosition();
    boneDebugControls?.root.remove();
    boneDebugControls?.marker.remove();
    boneDebugControls = null;
  }
  return { update: updateBoneDebugControlsForCurrentAvatar, isMouseOver: isMouseOverBoneDebugControls,
    isEventOver: isEventOverBoneDebugControls, resetPosition, dispose };
}
