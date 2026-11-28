// Turkey Run: The Great Thanksgiving Escape — tuning constants.
// One clear job: every number the world, physics and HUD agree on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const GROUND_H = 120;

export const PX_PER_M = 32;
export const ESCAPE_DISTANCE_M = 2000;

export const GRAVITY = 2500;
export const JUMP_VELOCITY = 1150;
export const JUMP_HOLD_GRAVITY = 0.55;
export const JUMP_HOLD_MAX = 0.22;

export const TURKEY_X = 220;
export const TURKEY_W = 56;
export const TURKEY_H = 56;
export const TURKEY_SLIDE_H = 34;

export const START_LIVES = 3;
export const START_GAP = 70;
export const GAP_MAX = 100;
export const GAP_DRIFT_PER_S = 0.8;
export const GAP_STUMBLE = 25;
export const GAP_CATCH_RESET = 55;
export const GAP_CORN = 6;
export const GAP_FEATHER = 10;

export const INVULN_AFTER_HIT = 2.0;
export const INVULN_AFTER_CATCH = 2.5;
export const SLOW_AFTER_HIT = 0.8;
export const SHIELD_HIT_GAP = 10;
export const BURST_SECONDS = 4;
export const BURST_MULT = 1.35;

export const SCORE_PER_M = 10;
export const SCORE_CORN = 25;
export const SCORE_FEATHER = 100;

export const LEVEL_EVERY_M = 400;
export const LEVEL_MAX = 6;

export function speedPxPerSec(level, burst) {
  const base = (7 + (level - 1) * 1.25) * PX_PER_M;
  return burst ? base * BURST_MULT : base;
}

export function levelForDistance(distanceM) {
  return Math.min(LEVEL_MAX, 1 + Math.floor(distanceM / LEVEL_EVERY_M));
}

// Autumn dusk palette, shared by the renderer and the page chrome.
export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#b34a6b',
  skyLow: '#ff9a3d',
  sunCore: '#ffd76a',
  sunGlow: '#ff8c42',
  hillFar: '#5c3a5e',
  hillNear: '#3f2a44',
  barn: '#7a2e22',
  barnRoof: '#4c1d16',
  ground: '#6b4423',
  groundTop: '#8a5a2b',
  grass: '#c98a2e',
  leaf: '#d97b29',
  leafAlt: '#e8a13a',
  fence: '#5a3a1e',
  hay: '#e0a83c',
  hayDark: '#b57f22',
  puddle: '#4f7fb8',
  puddleShine: '#9cc3e8',
  ovenBody: '#23202a',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3a2a1a',
  danger: '#e5383b',
  corn: '#ffd23f',
  cornHusk: '#4f9d3a',
  featherGold: '#ffc93c',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5f3d1c',
  turkeyTail: '#a06a2e',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerHat: '#c9a227',
  hudPanel: 'rgba(20, 10, 30, 0.55)',
  hudText: '#fff3d6',
  accent: '#ffb03a',
};
