import { IDLE_ANIMATIONS, ENERGY_DANCE_MIN, MUSIC_DANCE_ANIMATION_COUNT,
  chooseWeightedIdleAnimation, isEnergeticIdleName, isPlushieIdleName,
  isReadingIdleName } from '../../avatar-anim/animation-catalog.js';

const QUEUE_LENGTH = 5;
const VRMA_STAGGER_MS = 140;
const IDLE_PAUSE_MS = 5000;

/** Idle queue policy, with one shared heavy-clip budget across all avatars. */
export function createIdlePlaylist({ getContext, patchState, getInstance, withAvatar,
  play, stopClip, render, props, startReading, now = () => performance.now(),
  random = Math.random, choose = chooseWeightedIdleAnimation }) {
  let nextVrmaAt = 0;

  function withCurrent(owner, callback) {
    const { instance, model, runtime, idle } = owner;
    if (getInstance(instance.id) !== instance || instance.vrm !== model || instance.runtime !== runtime) return;
    withAvatar(instance, () => { if (getContext().activeIdle === idle) callback(); });
  }

  function pause() {
    getContext().animationArray.shift();
    patchState({ activeIdle: null, isIdlePause: true, idlePauseEndTime: now() + IDLE_PAUSE_MS });
  }

  function playIdle(owner, file, time, prop = null) {
    owner.idle.started = true;
    play(file, {
      started: duration => withCurrent(owner, () => {
        owner.idle.startTime = time;
        owner.idle.duration = Number.isFinite(duration) && duration > 0 ? duration : 15;
        if (prop) props.spawn(prop);
      }),
      finished: () => withCurrent(owner, () => { pause(); if (prop) props.remove(prop); }),
    });
  }

  function pose(time, expression = false) {
    render.pose(time);
    if (expression) render.expression('normal', time);
    render.follow(time);
  }

  function tick(time) {
    let state = getContext();
    if (!state.instance?.vrm || !state.instance.runtime) return;
    const clock = now(), soft = clock < state.softUntil, energy = state.energy;
    if (energy < ENERGY_DANCE_MIN) {
      patchState({ animationArray: state.animationArray.filter(name => !isEnergeticIdleName(name)) });
      if (state.activeIdle && isEnergeticIdleName(state.activeIdle.name)) {
        stopClip();
        patchState({ activeIdle: null });
      }
      state = getContext();
    }

    const queue = state.animationArray;
    while (queue.length < QUEUE_LENGTH) {
      const previous = queue.at(-1) || state.activeIdle?.name || null;
      const next = soft ? 'posing' : choose(IDLE_ANIMATIONS, previous, energy, random)?.file;
      if (!next) break;
      queue.push(next);
    }
    const name = queue[0];
    if (!name) return;

    if (!state.activeIdle) {
      const vrma = name.includes('.vrma') || name.startsWith('dancing_animation') || name === 'scrolling';
      if (vrma) {
        if (soft || clock < nextVrmaAt) {
          if (soft && name !== 'posing') patchState({ animationArray: ['posing', ...queue.filter(item => item !== 'posing')] });
          render.hold(time);
          return;
        }
        nextVrmaAt = clock + VRMA_STAGGER_MS;
      }
      const idle = { name, isVrma: vrma, started: false };
      patchState({ activeIdle: idle });
      const owner = { instance: state.instance, model: state.instance.vrm, runtime: state.instance.runtime, idle };
      if (isEnergeticIdleName(name)) {
        render.expression('happy2', time);
        const dance = Math.floor(random() * MUSIC_DANCE_ANIMATION_COUNT) + 1;
        playIdle(owner, `dancing_animation${dance}.vrma`, time);
      } else if (name === 'posing') {
        idle.startTime = time;
        idle.duration = 10 + random() * 5;
        pose(time, true);
      } else if (name === 'scrolling' || isPlushieIdleName(name)) {
        if (name === 'scrolling') { idle.startTime = time; idle.duration = 10 + random() * 5; }
        render.expression('normal', time);
        playIdle(owner, name === 'scrolling' ? 'scrolling.vrma' : 'idle_plushie.vrma', time,
          name === 'scrolling' ? 'phone' : 'plushie');
      } else if (isReadingIdleName(name)) {
        idle.started = true;
        render.expression('normal', time);
        startReading(time);
      } else {
        render.expression('normal', time);
        playIdle(owner, name, time);
      }
    }

    state = getContext();
    const idle = state.activeIdle;
    if (!idle || idle.isVrma) return;
    if (name === 'posing') pose(time);
    if (idle.startTime !== undefined && time - idle.startTime >= idle.duration) {
      pause();
      if (state.currentAction) {
        state.currentAction.stop();
        state.currentAction.reset();
        patchState({ currentAction: null });
      }
    }
  }

  return { tick };
}
