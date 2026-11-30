import { Object3D } from 'three';
import { vrmPoseFactor } from '../avatars/model-info.js';

/**
 * Scene-facing view of the currently bound avatar. Instances own their models,
 * mixers and look targets; their runtimes own bones and measurements. Binding
 * swaps these references rather than copying a rig or allocating another owner.
 */
export function createAvatarRigBinding({ scene }) {
  const state = {
    model: null,
    bones: {},
    mixer: undefined,
    version: false,
    factor: 1,
    sizeCm: 0,
    lookTarget: undefined,
  };

  function syncConvention(instance = null) {
    const version = instance?.version || state.version;
    state.version = version;
    state.factor = vrmPoseFactor(version);
    return state.factor;
  }

  function ensureLookAt(instance) {
    if (!instance?.vrm) return;
    if (!instance.lookTarget) {
      instance.lookTarget = new Object3D();
      instance.lookTarget.name = `lookTarget_${instance.id || 'avatar'}`;
      scene().add(instance.lookTarget);
    }
    if (instance.vrm.lookAt) {
      instance.vrm.lookAt.target = instance.lookTarget;
    }
  }

  return { state, syncConvention, ensureLookAt };
}
