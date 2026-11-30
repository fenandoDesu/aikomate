import { AUTONOMOUS_REST, READING_ANIMATIONS, isReadingIdleName,
  randomRange, shouldLateralMirrorClip } from '../../avatar-anim/animation-catalog.js';

/** Reading sessions compose the existing playback and held-book resource owners. */
export function createReadingActivity({ sessions, getInstance, withAvatar, getState, setIdle,
  playClip, cancelOverlay, stopPrimary, isReadingAction, settleStanding, props,
  now = () => performance.now(), random = Math.random, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const owners = new WeakMap();
  const idOf = value => String(value || '').trim();
  const published = owner => getInstance(owner.instance.id) === owner.instance
    && owner.instance.vrm === owner.model && owner.instance.runtime === owner.runtime;
  const current = owner => published(owner) && sessions.get(owner.instance.id) === owner.session;
  const scoped = (owner, callback) => {
    if (current(owner)) return withAvatar(owner.instance, callback);
  };

  function isActive(avatarId) {
    const id = idOf(avatarId), session = sessions.get(id);
    const owner = session && owners.get(session);
    if (owner && !published(owner)) return false;
    if (session?.phase === 'going' || session?.phase === 'reading') return true;
    const instance = getInstance(id);
    return Boolean(instance && withAvatar(instance, () => isReadingIdleName(getState().idle?.name)));
  }

  function stopOverlay(avatarId, immediate = true) {
    const session = sessions.get(idOf(avatarId));
    if (!session) return;
    cancelOverlay(session);
    if (session.loopTimer) { clearTimer(session.loopTimer); session.loopTimer = 0; }
    if (session.finishedHandler && session.mixer) {
      session.mixer.removeEventListener('finished', session.finishedHandler);
      session.finishedHandler = null;
    }
    const action = session.action;
    session.action = null;
    if (!action) return;
    try {
      if (immediate) { action.stop(); action.reset(); }
      else action.fadeOut(0.2);
    } catch { /* Playback may already have retired this action. */ }
  }

  function stop(avatarId, { keepBook = false } = {}) {
    const id = idOf(avatarId);
    if (!id) return;
    stopOverlay(id);
    // Generic clip cleanup also calls stop with no reading activity. A diagnostic
    // preview belongs to the editor and must survive that unrelated cleanup.
    if (!keepBook) props.clear('book', id, { preservePreview: true });
    sessions.delete(id);
    const instance = getInstance(id);
    if (instance?.vrm) withAvatar(instance, () => {
      const { idle, queue } = getState();
      if (!isReadingIdleName(idle?.name)) return;
      if (queue[0] === idle.name) queue.shift();
      setIdle(null);
    });
  }

  function play(avatarId, file, { boneMask = null, asOverlay = false, mode = 'once',
    onStart = null, onFinish = null } = {}) {
    const id = idOf(avatarId), session = sessions.get(id), instance = getInstance(id);
    if (!session || !instance) return;
    const owner = owners.get(session);
    if (owner && !current(owner)) return;
    withAvatar(instance, () => playClip(file, { onStart, onFinish, mode, rootMotion: 'suppress',
      boneMask, asOverlay, readingSession: session, playImmediately: asOverlay,
      skipEpochBump: asOverlay, preserveReadingOverlay: true, preserveActiveIdle: true }));
  }

  function finishStanding(avatarId, session) {
    const id = idOf(avatarId), instance = getInstance(id), owner = owners.get(session);
    if (!instance || sessions.get(id) !== session || (owner && !current(owner))) return;
    withAvatar(instance, () => {
      const hadReading = isReadingAction(getState().action);
      if (hadReading) stopPrimary();
      else stop(id);
      if (!hadReading && !getState().action) settleStanding();
    });
  }

  function begin(instance, extra = {}) {
    if (!instance?.vrm || getInstance(instance.id) !== instance) return null;
    // Retire old timers/props without consuming the incoming playlist's idle slot.
    if (sessions.has(instance.id)) { stopOverlay(instance.id); props.clear('book', instance.id); }
    const session = { phase: 'going', ...extra };
    const owner = { instance, model: instance.vrm, runtime: instance.runtime, session };
    owners.set(session, owner);
    sessions.set(instance.id, session);
    void props.spawn('book', instance.id);
    return owner;
  }

  function open(owner, duration) {
    props.beginBookOpen(owner.instance.id, Math.max(0.8, (Number(duration) || 2) * 0.85));
  }
  function schedule(owner, finish) {
    owner.session.loopTimer = setTimer(() => scoped(owner, finish), randomRange(READING_ANIMATIONS.readLoopMs, random));
  }

  function startStanding(instance, time) {
    const owner = begin(instance);
    if (!owner) return;
    const stamp = (duration, fallback) => {
      const { idle } = getState();
      if (idle) { idle.startTime = time; idle.duration = duration || fallback; }
    };
    play(instance.id, READING_ANIMATIONS.going, {
      onStart: duration => scoped(owner, () => { stamp(duration, 4); open(owner, duration); }),
      onFinish: () => scoped(owner, () => {
        if (owner.session.phase !== 'going') return;
        owner.session.phase = 'reading';
        props.bookControllers.get(instance.id)?.setOpenRatio(1);
        play(instance.id, READING_ANIMATIONS.reading, { mode: 'loop',
          onStart: duration => scoped(owner, () => stamp(duration, 12)) });
        schedule(owner, () => finishStanding(instance.id, owner.session));
      }),
    });
  }

  function startSitting(instance) {
    if (!instance?.vrm || isActive(instance.id)) return false;
    const runtime = instance.runtime, rest = runtime?.autonomousRest;
    const sitFile = runtime?.sitVrmaFile || (rest?.phase === 'resting' && rest.kind === 'sit'
      ? (rest.variant === 'corner' ? AUTONOMOUS_REST.corner.file : AUTONOMOUS_REST.sit.file) : null);
    const side = runtime?.sitCornerSide || (rest?.variant === 'corner' ? rest.cornerTarget?.side : null);
    const lateralMirror = shouldLateralMirrorClip(sitFile, side);
    const owner = begin(instance, { sitFile: sitFile || null });
    if (!owner) return false;
    const upper = (file, options) => play(instance.id, file, { boneMask: 'upper', asOverlay: true, ...options });
    const going = () => scoped(owner, () => upper(READING_ANIMATIONS.going, {
      onStart: duration => scoped(owner, () => open(owner, duration)),
      onFinish: () => scoped(owner, () => {
        if (owner.session.phase !== 'going') return;
        owner.session.phase = 'reading';
        props.bookControllers.get(instance.id)?.setOpenRatio(1);
        upper(READING_ANIMATIONS.reading, { mode: 'loop' });
        schedule(owner, () => {
          stop(instance.id);
          if (sitFile) playClip(sitFile, { mode: 'loop', rootMotion: 'suppress', preserveReadingOverlay: true, lateralMirror });
          if (instance.runtime) instance.runtime.nextSitReadAt = now() + 8000 + random() * 14000;
        });
      }),
    }));
    if (sitFile) withAvatar(instance, () => playClip(sitFile, { onStart: going, mode: 'loop',
      rootMotion: 'suppress', boneMask: 'lower', preserveReadingOverlay: true,
      playImmediately: true, skipEpochBump: true, lateralMirror }));
    else going();
    return true;
  }

  function maybeSit(instance, { dragging, chasing, sitting, blocked, emotion }) {
    if (!instance?.vrm || getInstance(instance.id) !== instance || dragging || chasing || !instance.runtime) return;
    const runtime = instance.runtime, rest = runtime.autonomousRest;
    if (runtime.petReaction && runtime.petReaction.phase !== 'idle') return;
    if (!(runtime.shouldSit?.isSitting || sitting || (rest?.phase === 'resting' && rest.kind === 'sit'))) return;
    if (blocked || emotion !== 'neutral' || isActive(instance.id)) return;
    const clock = now();
    if (!runtime.nextSitReadAt) { runtime.nextSitReadAt = clock + 4000 + random() * 8000; return; }
    if (clock < runtime.nextSitReadAt) return;
    runtime.nextSitReadAt = clock + 10000 + random() * 16000;
    if (random() <= 0.45) startSitting(instance);
  }

  return { isActive, stopOverlay, stop, play, finishStanding, startStanding, startSitting, maybeSit };
}
