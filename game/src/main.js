// Turkey Run boot and game loop.
// One clear job: wire input, audio, world and renderer together, and own the screens.

import { VIEW_W, VIEW_H } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { parseShotParams, stageShot } from './shots.js';

const BEST_KEY = 'turkey-run-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or no storage: the run still counts, it just is not kept.
  }
}

export function boot(canvas) {
  const world = new World(7);
  const renderer = new Renderer(canvas);
  const input = new Input(canvas);
  const audio = new AudioEngine();
  let best = loadBest();
  let muted = false;
  let last = performance.now();
  let wasSliding = false;
  let endAt = 0;
  let frozen = false;

  const params = parseShotParams(window.location.search);
  let staging = { autopilot: false, freezeAt: null };
  if (params.shot) {
    staging = stageShot(world, params.shot, params.seed);
    if (params.shot === 'play') staging.freezeAt = params.freezeSeconds;
    if (params.shot === 'caught' || params.shot === 'escaped') {
      best = Math.max(best, world.score);
      endAt = performance.now();
    }
  }

  function startRun() {
    audio.ensure();
    audio.startMusic();
    input.clearQueues();
    world.startRun();
    frozen = false;
  }

  function playEventSounds(events) {
    for (const event of events) {
      if (event === 'jump') audio.sfx('jump');
      else if (event === 'land') audio.sfx('land');
      else if (event === 'gobble') audio.sfx('gobble');
      else if (event === 'pickup') audio.sfx('pickup');
      else if (event === 'feather') audio.sfx('feather');
      else if (event === 'hit') audio.sfx('hit');
      else if (event === 'shield') audio.sfx('shield');
      else if (event === 'knife') audio.sfx('knife');
      else if (event === 'caught') {
        audio.sfx('caught');
        best = Math.max(best, world.score);
        saveBest(best);
        endAt = performance.now();
      } else if (event === 'escaped') {
        audio.sfx('escaped');
        best = Math.max(best, world.score);
        saveBest(best);
        endAt = performance.now();
      }
    }
  }

  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    const jump = input.consumeJump();
    const pointer = input.consumePointer();
    const any = input.consumeAny();
    const pause = input.consumePause();
    const mute = input.consumeMute();
    const restart = input.consumeRestart();

    if (mute) {
      muted = audio.toggleMute();
    }

    const state = world.state;
    if (state === 'title') {
      if (jump || pointer || any) startRun();
    } else if (state === 'play') {
      if (pause) {
        world.state = 'paused';
        audio.sfx('click');
      } else if (restart) {
        startRun();
      } else if (!frozen) {
        if (staging.freezeAt !== null && world.playTime >= staging.freezeAt) {
          frozen = true;
        } else {
          world.update(dt, {
            jump,
            jumpHeld: input.jumpHeld,
            slide: input.slideHeld,
            autopilot: staging.autopilot,
          });
          const sliding = world.turkey.sliding;
          if (sliding && !wasSliding) audio.sfx('slide');
          wasSliding = sliding;
          playEventSounds(world.events);
        }
      }
    } else if (state === 'paused') {
      if (pause || pointer) {
        world.state = 'play';
        audio.sfx('click');
        input.clearQueues();
      } else if (restart) {
        startRun();
      }
    } else if (state === 'caught' || state === 'escaped') {
      // R restarts at once; click / jump wait out a short guard against the
      // keypress that ended the run bouncing straight into a new one.
      if (restart || ((pointer || jump) && now - endAt > 600)) startRun();
    }

    renderer.draw(world, { best, muted });
    window.requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state === 'play') world.state = 'paused';
  });

  window.__turkeyRun = { world, input, audio, renderer, get best() { return best; } };
  window.__turkeyReady = true;
  window.requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
if (canvas) boot(canvas);
