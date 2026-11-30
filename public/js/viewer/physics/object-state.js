/** One scene-wide prop binding; avatar runtimes never capture this state.
 * The active object can be food/drink while the retained volleyball stays in the
 * registry. Create fresh motion data for each viewer scene.
 */
export function createPhysicsObjectState() {
  return {
    object: null,
    volley: null,
    key: null,
    radius: 0,
    grabbed: false,
    // A spawned/held volleyball stays still until the user releases it.
    placed: true,
    velocity: { x: 0, y: 0, z: 0 },
    planeZ: 0,
    inFlight: false,
  };
}
