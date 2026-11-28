// Staged screenshots for Turkey Run: ?shot=title|play|caught|escaped&seed=N.
// One clear job: put the game in a chosen state, deterministically, for a photo.

import { World } from './world.js';

export function parseShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = params.get('seed');
  const freeze = params.get('freeze');
  return {
    shot: shot === 'title' || shot === 'play' || shot === 'caught' || shot === 'escaped' ? shot : null,
    seed: seed === null || seed === '' ? 7 : Number(seed),
    freezeSeconds: freeze === null ? null : Number(freeze),
  };
}

// Run the world forward with the autopilot (or with no input) until it lands
// in the wanted end state, then leave it there for the camera.
export function stageShot(world, shot, seed) {
  const dt = 1 / 60;
  if (shot === 'title') {
    world.reset(seed);
    world.state = 'title';
    for (let i = 0; i < 90; i++) world.update(dt, {});
    return { autopilot: false, freezeAt: null };
  }
  if (shot === 'play') {
    world.reset(seed);
    world.state = 'play';
    return { autopilot: true, freezeAt: null };
  }
  if (shot === 'caught') {
    world.reset(seed);
    world.state = 'play';
    let steps = 0;
    while (world.state === 'play' && steps < 30000) {
      world.update(dt, {});
      steps++;
    }
    return { autopilot: false, freezeAt: null };
  }
  if (shot === 'escaped') {
    world.reset(seed);
    world.state = 'play';
    let steps = 0;
    while (world.state === 'play' && steps < 60000) {
      world.update(dt, { autopilot: true });
      steps++;
    }
    return { autopilot: false, freezeAt: null };
  }
  return { autopilot: false, freezeAt: null };
}

export { World };
