import { TransformControls } from 'three/addons/controls/TransformControls.js';

/** Owns transform controls, helper geometry and forwarded pointer listeners. */
export function createPropGizmo({
  getContext, getWindowBounds, getCursor, getObject, onPersist, onInteraction, onHoverChanged,
  window = globalThis.window, document = globalThis.document,
  createControls = camera => new TransformControls(camera, document.createElement('div')),
}) {
  let controls = null;
  let helper = null;
  let mode = 'translate';
  let visible = false;
  let hovering = false;

  function pointer(event = null) {
    const rect = getContext().renderer?.domElement?.getBoundingClientRect();
    if (!rect?.width || !rect?.height) return null;
    let clientX, clientY;
    if (event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      clientX = event.clientX; clientY = event.clientY;
    } else {
      const bounds = getWindowBounds();
      if (!bounds) return null;
      const cursor = getCursor();
      clientX = cursor.x - bounds.x; clientY = cursor.y - bounds.y;
    }
    return {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1,
      button: event && /move/i.test(event.type) ? -1 : (event?.button ?? -1),
    };
  }

  function pointerDown(event) {
    if (!visible || !controls?.object || event.button !== 0) return;
    const position = pointer(event);
    if (!position) return;
    controls.pointerHover(position);
    if (!controls.axis) return;
    event.preventDefault(); event.stopPropagation();
    controls.pointerDown(position);
  }
  function pointerMove(event) {
    if (!controls?.dragging) return;
    const position = pointer(event);
    if (position) controls.pointerMove(position);
  }
  function pointerUp(event) {
    if (!controls) return;
    const position = pointer(event);
    if (position) controls.pointerUp(position);
  }
  const pointerHandlers = { pointerdown: pointerDown, pointermove: pointerMove, pointerup: pointerUp, pointercancel: pointerUp };
  const draggingChanged = event => { if (event.value) onInteraction(); else onPersist(); };

  function ensure() {
    if (controls) return controls;
    const { camera, scene } = getContext();
    if (!camera || !scene) return null;
    // A detached element owns Three's built-in listeners, which dispose() expects.
    // Actual input is forwarded from the window because the companion canvas is click-through.
    controls = createControls(camera);
    controls.setMode(mode); controls.setSpace(mode === 'rotate' ? 'local' : 'world');
    controls.setSize(mode === 'rotate' ? 1.15 : 0.85);
    controls.addEventListener('objectChange', onPersist);
    controls.addEventListener('mouseUp', onPersist);
    controls.addEventListener('dragging-changed', draggingChanged);
    helper = controls.getHelper();
    helper.name = 'PropTransformGizmo'; helper.visible = false;
    scene.add(helper);
    for (const [event, handler] of Object.entries(pointerHandlers)) window.addEventListener(event, handler, true);
    return controls;
  }

  function setHover(value) {
    if (hovering !== value) onHoverChanged();
    hovering = value;
  }
  function hide() {
    setHover(false);
    controls?.detach();
    if (helper) helper.visible = false;
  }
  function update() {
    if (!visible) { hide(); return; }
    const current = ensure();
    if (!current) return;
    const object = getObject();
    if (!object) { hide(); return; }
    if (current.object !== object) current.attach(object);
    if (current.mode !== mode) current.setMode(mode);
    const space = mode === 'rotate' ? 'local' : 'world';
    if (current.space !== space) current.setSpace(space);
    helper.visible = true;
    if (!current.dragging) {
      const position = pointer();
      if (position) current.pointerHover(position);
    }
    setHover(Boolean(current.axis) || Boolean(current.dragging));
  }
  function setMode(value) {
    mode = value === 'rotate' ? 'rotate' : 'translate';
    if (controls) {
      controls.setMode(mode); controls.setSpace(mode === 'rotate' ? 'local' : 'world');
      controls.setSize(mode === 'rotate' ? 1.15 : 0.85);
    }
  }
  function setVisible(value) {
    visible = Boolean(value);
    if (visible) update(); else hide();
    return visible;
  }
  function dispose() {
    visible = false;
    hide();
    for (const [event, handler] of Object.entries(pointerHandlers)) window.removeEventListener(event, handler, true);
    helper?.removeFromParent();
    if (controls) {
      controls.removeEventListener('objectChange', onPersist);
      controls.removeEventListener('mouseUp', onPersist);
      controls.removeEventListener('dragging-changed', draggingChanged);
      controls.dispose();
    }
    controls = null; helper = null;
  }
  return {
    update, hide, setMode, setVisible, dispose,
    isHovering: () => visible && (hovering || Boolean(controls?.dragging)),
    get controls() { return controls; }, get mode() { return mode; }, get visible() { return visible; },
  };
}
