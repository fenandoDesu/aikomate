import { createBoneRotations } from "./bone-rotations.js";
import { createBoneAxisRings } from "./bone-axis-rings.js";
import { createBoneControlsPanel } from "./bone-controls-panel.js";
import { createAvatarInspector } from "./avatar-inspector.js";

/** Assemble bone tools around one inspector; editing selection stays separate from focus.
 * The individual owners keep overrides, DOM controls and graphics resources.
 * Scene and roster readers remain lazy, including the panel/inspector callbacks
 * that refer to each other during construction.
 */
export function createBoneDiagnostics({
  rig,
  scene,
  viewport,
  roster,
  scope,
  prepareTarget,
  projection,
  hitboxes,
  resetPoseFrame,
  props,
  api,
  interval,
}) {
  const rotations = createBoneRotations({
    getContext: () => ({ vrm: rig.model, body: rig.bones }),
    getTarget: () => inspector.target()?.vrm,
  });
  const axes = createBoneAxisRings({ getScene: scene });
  const panel = createBoneControlsPanel({
    getContext: () => ({
      vrm: rig.model,
      camera: viewport.camera(),
      renderer: viewport.renderer(),
    }),
    getParent: viewport.parent,
    getSelectedBoneName: () => inspector.selectedBone,
    getDebugBone: rotations.getBone,
    getBoneDebugAuthoredEuler: (name) =>
      inspector.withTarget(() => rotations.getAuthored(name)),
    setDebugBoneEuler: (name, euler, options) =>
      inspector.setEuler(name, euler, options),
    clearDebugBoneOverride: (name) => {
      inspector.clear(name);
    },
    clearAllDebugBoneOverrides: () => {
      inspector.clearAll();
    },
    selectDebugBone: (name) => {
      inspector.selectBone(name);
    },
    getCanvasRectCached: projection.canvasRect,
    globalMouseToCanvas: projection.toCanvas,
    worldToCanvas: projection.project,
    getTargetLabel: () => {
      const target = inspector.target();
      return target ? inspector.label(target) : "Avatar";
    },
    updateBoneDebugAxisRings: (bone) => axes.update(bone, rig.sizeCm),
    hideBoneDebugAxisRings: () => axes.hide(),
  });
  const inspector = createAvatarInspector({
    roster,
    bound: () => ({ model: rig.model, body: rig.bones }),
    scope,
    prepareTarget,
    rotations,
    panel,
    hitboxes: {
      names: hitboxes.names,
      profile: hitboxes.profile,
      meta: hitboxes.meta,
      enabled: hitboxes.enabled,
      boundsEnabled: hitboxes.boundsEnabled,
    },
    resetPoseFrame,
    resetPropVersion: props.resetVersion,
    refreshOverlays: () => {
      if (hitboxes.enabled()) hitboxes.refresh();
    },
    sendProps: props.send,
    reapplyBook: props.reapplyBook,
    api,
    interval,
  });
  return { rotations, axes, panel, inspector };
}
