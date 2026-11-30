/** Advances clip time/events while keeping a separate clock for every avatar. */
export function createPoseTimeline({ getActiveAvatarId, onExpression }) {
  const CLIP_EVENT_EPSILON = 1e-6;

  const MIN_CLIP_SPEED = 1e-4;

  const MAX_CLIP_ADVANCE_STEPS = 512;

  function normalizeClipEventTime(rawTime, duration) {
    const n = Number(rawTime);
    if (!Number.isFinite(n)) return 0;
    if (!Number.isFinite(duration) || duration <= 0) return Math.max(0, n);
    return ((n % duration) + duration) % duration;
  }

  function getSafeClipSpeed(clip) {
    const parsed = Number(clip?.speed ?? 1);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : MIN_CLIP_SPEED;
  }

  function getClipLastKeyframeTime(clip) {
    const kf = clip?.keyframes;
    if (!Array.isArray(kf) || !kf.length) return 0;
    const lastT = Number(kf[kf.length - 1]?.t);
    return Number.isFinite(lastT) ? lastT : 0;
  }

  function getClipEffectiveDuration(clip) {
    const declared = Number(clip?.duration);
    const lastKeyframeT = getClipLastKeyframeTime(clip);
    const duration = Number.isFinite(declared) && declared > 0 ? declared : 0;
    return Math.max(duration, lastKeyframeT, CLIP_EVENT_EPSILON);
  }

  function setClipSpeed(clip, nextSpeed) {
    const parsed = Number(nextSpeed);
    if (!Number.isFinite(parsed) || parsed <= 0) return false;
    clip.speed = parsed;
    return true;
  }

  function getClipEventCache(clip) {
    const events = Array.isArray(clip?.events) ? clip.events : [];
    const duration = getClipEffectiveDuration(clip);
    const eventTimeSignature = events.map((event) => Number(event?.t ?? 0)).join("|");
    const cache = clip._eventsCache;
    if (
      cache &&
      cache.source === events &&
      cache.duration === duration &&
      cache.eventTimeSignature === eventTimeSignature
    ) {
      return cache;
    }

    let hasOutOfRangeEvent = false;
    const items = events
      .map((event, idx) => {
        const rawTime = Number(event?.t ?? 0);
        if (
          Number.isFinite(duration) &&
          duration > 0 &&
          Number.isFinite(rawTime) &&
          (rawTime < -CLIP_EVENT_EPSILON || rawTime > duration + CLIP_EVENT_EPSILON)
        ) {
          hasOutOfRangeEvent = true;
        }
        return {
          event,
          idx,
          eventTime: normalizeClipEventTime(event?.t ?? 0, duration),
        };
      })
      .sort((a, b) => (a.eventTime - b.eventTime) || (a.idx - b.idx));

    if (hasOutOfRangeEvent && !clip._eventsOutOfRangeWarned) {
      clip._eventsOutOfRangeWarned = true;
      console.warn(`[clip-events] ${clip.name ?? "<unnamed clip>"} has events outside [0, duration]; wrapping them into clip local timeline.`);
    }

    const zeroItems = items.filter((item) => Math.abs(item.eventTime) <= CLIP_EVENT_EPSILON);
    const built = { source: events, duration, eventTimeSignature, items, zeroItems };
    clip._eventsCache = built;
    return built;
  }

  function getClipRuntimeState(clip) {
    if (!clip._runtimeState) {
      clip._runtimeState = {
        hasSample: false,
        wallTimePrev: 0,
        localTime: 0,
        loopCount: 0,
        turnEulerScale: 1,
        completed: false,
      };
    }
    return clip._runtimeState;
  }

  function syncLegacyClipTimelineFields(clip, wallTime, localTime, turnEulerScale) {
    clip._prevLocal = localTime;
    const speed = getSafeClipSpeed(clip);
    clip._start = wallTime - ((localTime * turnEulerScale) / speed);
  }

  function resetClipTimelineState(clip) {
    if (!clip) return;
    clip._start = null;
    clip._prevLocal = undefined;
    clip._runtimeState = null;
  }

  function withAvatarClipRuntime(clip, avatarId, fn) {
    if (!clip || !avatarId || typeof fn !== "function") return fn?.();
    if (!clip._perAvatarRuntime) clip._perAvatarRuntime = new Map();

    const saved = {
      _runtimeState: clip._runtimeState ?? null,
      _prevLocal: clip._prevLocal,
      _start: clip._start,
    };
    const stored = clip._perAvatarRuntime.get(avatarId);
    if (stored) {
      clip._runtimeState = stored._runtimeState ?? null;
      clip._prevLocal = stored._prevLocal;
      clip._start = stored._start;
    } else {
      clip._runtimeState = null;
      clip._prevLocal = undefined;
      clip._start = null;
    }

    try {
      return fn();
    } finally {
      clip._perAvatarRuntime.set(avatarId, {
        _runtimeState: clip._runtimeState ?? null,
        _prevLocal: clip._prevLocal,
        _start: clip._start,
      });
      clip._runtimeState = saved._runtimeState;
      clip._prevLocal = saved._prevLocal;
      clip._start = saved._start;
    }
  }

  function resetClipTimelineStateForAllAvatars(clip) {
    resetClipTimelineState(clip);
    if (clip?._perAvatarRuntime) clip._perAvatarRuntime.clear();
  }

  function getClipLocalTime(clip) {
    const runtimeLocal = clip?._runtimeState?.localTime;
    if (Number.isFinite(runtimeLocal)) return runtimeLocal;
    const legacyLocal = Number(clip?._prevLocal);
    return Number.isFinite(legacyLocal) ? legacyLocal : 0;
  }

  function getActiveAvatarClipLocalTime(clip) {
    const avatarId = getActiveAvatarId();
    if (clip && avatarId && clip._perAvatarRuntime?.has(avatarId)) {
      const stored = clip._perAvatarRuntime.get(avatarId);
      const runtimeLocal = stored?._runtimeState?.localTime;
      if (Number.isFinite(runtimeLocal)) return runtimeLocal;
      const legacyLocal = Number(stored?._prevLocal);
      if (Number.isFinite(legacyLocal)) return legacyLocal;
    }
    return getClipLocalTime(clip);
  }

  function isClipComplete(clip) {
    const duration = getClipEffectiveDuration(clip);
    // playPoseClip isolates clocks in _perAvatarRuntime and restores the shared
    // clip fields afterward — completion must read the active avatar's clock.
    return getActiveAvatarClipLocalTime(clip) >= duration - 1e-3;
  }

  function fireClipOnCompleteIfNeeded(clip, runtime, wallTime) {
    if (!clip || runtime.completed) return;
    runtime.completed = true;
    if (typeof clip.onComplete === "function") {
      clip.onComplete({
        clip,
        wallTime,
        localTime: runtime.localTime,
      });
    }
  }

  function findNextEventTime(items, localTime) {
    for (const item of items) {
      if (item.eventTime > localTime + CLIP_EVENT_EPSILON) {
        return item.eventTime;
      }
    }
    return null;
  }

  function getEventsAtTime(items, eventTime) {
    return items.filter((item) => Math.abs(item.eventTime - eventTime) <= CLIP_EVENT_EPSILON);
  }

  function executeClipEventEntry(clip, entry, context) {
    const setSpeed = (nextSpeed) => setClipSpeed(clip, nextSpeed);
    const eventContext = {
      clip,
      wallTime: context.wallTime,
      prevTime: context.prevTime,
      currTime: context.currTime,
      eventTime: entry.eventTime,
      looped: context.looped,
      setSpeed,
    };

    if (entry.event?.speed != null) {
      const nextSpeed = typeof entry.event.speed === "function"
        ? entry.event.speed(eventContext)
        : entry.event.speed;
      setSpeed(nextSpeed);
    }

    if (entry.event?.expression != null) {
      const expression = typeof entry.event.expression === "function"
        ? entry.event.expression(eventContext)
        : typeof entry.event.expression === "object"
          ? (entry.event.expression.name ?? entry.event.expression.id)
          : entry.event.expression;
      if (expression) {
        onExpression(expression, context.wallTime);
      }
    }

    if (typeof entry.event?.fn === "function") {
      entry.event.fn(eventContext);
    }
  }

  function fireLoopStartEvents(clip, eventCache, wallTime) {
    if (!eventCache.zeroItems.length) return;
    for (const entry of eventCache.zeroItems) {
      executeClipEventEntry(clip, entry, {
        wallTime,
        prevTime: clip.duration,
        currTime: 0,
        looped: true,
      });
    }
  }

  function advanceClipRuntime(clip, wallTime, turnEulerScale = 1) {
    const duration = getClipEffectiveDuration(clip);
    const turnScale = Number.isFinite(turnEulerScale) && turnEulerScale > 0 ? turnEulerScale : 1;
    const loop = clip.loop !== false;
    const eventCache = getClipEventCache(clip);
    const runtime = getClipRuntimeState(clip);
    runtime.turnEulerScale = turnScale;

    if (!runtime.hasSample) {
      runtime.hasSample = true;
      runtime.wallTimePrev = wallTime;
      runtime.localTime = 0;
      runtime.loopCount = 0;
      fireLoopStartEvents(clip, eventCache, wallTime);
      syncLegacyClipTimelineFields(clip, wallTime, runtime.localTime, turnScale);
      return runtime.localTime;
    }

    let remainingWall = Math.max(0, wallTime - runtime.wallTimePrev);
    runtime.wallTimePrev = wallTime;
    let safetySteps = 0;

    while (remainingWall > CLIP_EVENT_EPSILON && safetySteps < MAX_CLIP_ADVANCE_STEPS) {
      safetySteps += 1;
      const speed = getSafeClipSpeed(clip);
      const localBefore = runtime.localTime;

      if (!loop && localBefore >= duration - CLIP_EVENT_EPSILON) {
        runtime.localTime = duration;
        fireClipOnCompleteIfNeeded(clip, runtime, wallTime);
        break;
      }

      const distToBoundary = Math.max(0, duration - localBefore);
      const nextEventTime = findNextEventTime(eventCache.items, localBefore);
      const distToEvent = nextEventTime == null ? Infinity : Math.max(0, nextEventTime - localBefore);

      const boundaryFirst = distToBoundary <= distToEvent + CLIP_EVENT_EPSILON;
      const distToTarget = boundaryFirst ? distToBoundary : distToEvent;
      const wallToTarget = (distToTarget * turnScale) / speed;
      const stepWall = Math.min(remainingWall, wallToTarget);
      const advanceLocal = (stepWall * speed) / turnScale;

      runtime.localTime = Math.min(duration, runtime.localTime + advanceLocal);
      remainingWall -= stepWall;

      const reachedTarget = wallToTarget <= stepWall + CLIP_EVENT_EPSILON;
      if (!reachedTarget) {
        continue;
      }

      if (!boundaryFirst && nextEventTime != null) {
        runtime.localTime = nextEventTime;
        const eventsAtTime = getEventsAtTime(eventCache.items, nextEventTime);
        for (const entry of eventsAtTime) {
          executeClipEventEntry(clip, entry, {
            wallTime,
            prevTime: localBefore,
            currTime: runtime.localTime,
            looped: false,
          });
        }
        continue;
      }

      if (loop) {
        runtime.localTime = 0;
        runtime.loopCount += 1;
        fireLoopStartEvents(clip, eventCache, wallTime);
        continue;
      }

      runtime.localTime = duration;
      fireClipOnCompleteIfNeeded(clip, runtime, wallTime);
      break;
    }

    if (safetySteps >= MAX_CLIP_ADVANCE_STEPS && remainingWall > CLIP_EVENT_EPSILON) {
      console.warn(`[clip-runtime] advance loop hit safety cap for ${clip.name ?? "<unnamed clip>"}.`);
    }

    syncLegacyClipTimelineFields(clip, wallTime, runtime.localTime, turnScale);
    return runtime.localTime;
  }

  return { getSafeClipSpeed, getClipEffectiveDuration, setClipSpeed, resetClipTimelineState, withAvatarClipRuntime, resetClipTimelineStateForAllAvatars, getClipLocalTime, getActiveAvatarClipLocalTime, isClipComplete, advanceClipRuntime };
}
