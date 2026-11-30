import { ANIM_LAYER } from '../../avatar-anim/anim-layers.js';

const BLOCKING_LAYERS = [ANIM_LAYER.OVERRIDE, ANIM_LAYER.ACTIVITY, ANIM_LAYER.SPEECH_EMOTION, ANIM_LAYER.LOCOMOTION];

/** Music eligibility for the current avatar binding; no scene writes or cached actor.
 * Dance playback owns its lifecycle separately. Microphone IK additionally needs
 * the actual running dance clip, so debug settings cannot bypass body ownership.
 */
export function createMusicPolicy({ read, dragOwner, controller, playing, energy, asleep,
  danceActive, idle, action, clipUrl, catalog }) {
  function canPerform() {
    const state = read();
    if (!state.model) return false;
    if (state.dragging || dragOwner()) return false;
    if (state.speaking || state.lipSync) return false;
    if (state.sitting || state.consumable || state.volley || state.chasing) return false;
    const owner = controller();
    for (const layer of BLOCKING_LAYERS) if (owner?.has(layer)) return false;
    return true;
  }

  function wantsDance() {
    return Boolean(playing() && canPerform() && !asleep(energy()));
  }

  function wantsMicrophone() {
    // Re-read action after isRunning: a synchronous action callback may replace it.
    return Boolean(playing() && danceActive() && idle()?.musicDance
      && action()?.isRunning() && action().aikomateVrmaPath === clipUrl() && canPerform());
  }

  function files() {
    return catalog.list().filter(file => catalog.has(file));
  }

  return { canPerform, wantsDance, wantsMicrophone, files };
}
