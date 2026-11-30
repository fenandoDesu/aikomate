import { chooseMusicDanceAnimation } from '../../avatar-anim/animation-catalog.js';

/** Per-model dance sequences. Scene bindings supply idle/action and layer policy. */
export function createMusicDance({
  getPublishedInstance, getIdle, setIdle, canDance, getFiles,
  prepare, onBegin, onStop, play, getTime,
  now = () => performance.now(), choose = chooseMusicDanceAnimation, logger = console,
}) {
  const owners = new Map();
  let disposed = false;
  let warnedMissing = false;
  const published = owner => getPublishedInstance(owner.instance.id) === owner.instance
    && owner.instance.vrm === owner.model && owner.instance.runtime === owner.runtime;
  const owns = owner => !disposed && owners.get(owner.instance) === owner && published(owner);
  const current = owner => owns(owner) && getIdle(owner.instance) === owner.idle;

  function eligible(instance) {
    if (!canDance(instance)) return false;
    const sleepAt = Number(instance.runtime?.autonomousRest?.sleepEligibleAt);
    return !sleepAt || now() < sleepAt;
  }

  function retire(owner, stopClip) {
    if (owners.get(owner.instance) !== owner) return;
    owners.delete(owner.instance);
    if (!published(owner)) return;
    const ownIdle = getIdle(owner.instance) === owner.idle;
    owner.runtime.musicDanceActive = false;
    owner.runtime.musicDanceFile = null;
    // Incoming playback can already own the idle slot when cancellation arrives.
    // Release our layer without stopping or clearing that incoming action.
    onStop(owner.instance, { stopClip: Boolean(stopClip && ownIdle) });
    if (ownIdle && getIdle(owner.instance) === owner.idle) setIdle(owner.instance, null);
  }

  function start(instance, time) {
    const files = getFiles();
    if (!files.length) {
      if (!warnedMissing) {
        warnedMissing = true;
        logger.warn('[music-dance] no dancing_animation*.vrma files found in public/animations');
      }
      return false;
    }
    const file = choose(files, instance.runtime.musicDanceFile);
    if (!file) return false;
    // Install the successor first: a late completion belongs to the old record.
    const owner = { instance, model: instance.vrm, runtime: instance.runtime,
      idle: { name: file, isVrma: true, started: true, musicDance: true }, started: false };
    owners.set(instance, owner);
    instance.runtime.musicDanceActive = true;
    instance.runtime.musicDanceFile = file;
    setIdle(instance, owner.idle);
    onBegin(instance, time);
    if (!current(owner)) return false;
    play(instance, file, {
      started: duration => {
        if (!current(owner)) return;
        owner.started = true;
        owner.idle.startTime = time;
        owner.idle.duration = duration || 15;
      },
      finished: () => {
        if (!current(owner)) { retire(owner, false); return; }
        // A failed load completes without starting. Wait for the next idle tick
        // to retry instead of recursively draining rejected promises.
        if (!owner.started || !eligible(instance)) { retire(owner, false); return; }
        if (!start(instance, getTime())) retire(owner, false);
      },
      canceled: () => retire(owner, false),
    });
    return true;
  }

  function tick(instance, time) {
    if (disposed || !instance?.vrm || !instance.runtime || getPublishedInstance(instance.id) !== instance) return false;
    const owner = owners.get(instance);
    if (!eligible(instance)) {
      if (owner) retire(owner, true);
      return false;
    }
    if (owner && current(owner)) return true;
    if (owner) retire(owner, false);
    prepare(instance);
    return start(instance, time);
  }

  return {
    tick,
    stop: (instance, { stopClip = true } = {}) => {
      const owner = owners.get(instance);
      if (owner) retire(owner, stopClip);
    },
    dispose() {
      disposed = true;
      for (const owner of [...owners.values()]) retire(owner, false);
    },
  };
}
