/** Active prop ownership and its transition back to the retained volleyball.
 * Registry lookup validates cached models after removal or replacement. Floor
 * settling samples live geometry; construction never reads the scene or props.
 */
export function createPhysicsObjectLifecycle({
  state,
  active,
  instances,
  isConsumableKey,
  forget,
  clearRoom,
  measureRadius,
  worldBox,
  viewBounds,
  tuning,
}) {
  function getVolley() {
    if (state.volley) {
      const cachedId = active.get("beach-ball");
      if (cachedId && instances.get(cachedId) === state.volley) {
        return state.volley;
      }
    }
    const id = active.get("beach-ball");
    if (!id) {
      state.volley = null;
      return null;
    }
    const inst = instances.get(id) || null;
    state.volley = inst;
    return inst;
  }

  function restoreVolley() {
    const volley = getVolley();
    if (!volley) {
      state.object = null;
      state.key = null;
      clearRoom();
      return false;
    }
    state.object = volley;
    state.key = "beach-ball";
    state.radius = measureRadius(volley);
    if (!state.grabbed) {
      state.planeZ = volley.position.z;
    }
    return true;
  }

  function release(obj) {
    forget(obj);
    if (state.object !== obj) return;
    if (isConsumableKey(state.key)) {
      restoreVolley();
      return;
    }
    state.object = null;
    state.key = null;
    clearRoom();
  }

  function consumable() {
    return Boolean(state.object && state.key && isConsumableKey(state.key));
  }

  function restitution() {
    return consumable() ? tuning.consumableBounce : tuning.volleyBounce;
  }

  function heldConsumable() {
    return state.grabbed && consumable();
  }

  function resting(bounds = null) {
    if (!consumable()) return false;
    const boundsForObject = bounds || viewBounds();
    return (
      worldBox().min.y <= boundsForObject.bottom + tuning.floorContactEpsilon
    );
  }

  function settle() {
    if (!consumable() || state.grabbed) return;

    const bounds = viewBounds();
    if (!resting(bounds)) return;

    const planarSpeed = Math.hypot(state.velocity.x, state.velocity.y);
    if (
      planarSpeed < tuning.restPlanarSpeed &&
      Math.abs(state.velocity.z) < 0.0008
    ) {
      state.velocity.x = 0;
      state.velocity.y = 0;
      state.velocity.z = 0;
      return;
    }

    if (Math.abs(state.velocity.y) < tuning.restVerticalSpeed) {
      state.velocity.y = 0;
    }
  }
  return {
    getVolley,
    restoreVolley,
    release,
    consumable,
    restitution,
    heldConsumable,
    resting,
    settle,
  };
}
