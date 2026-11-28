// The farm, the chase and the rules of Turkey Run.
// One clear job: pure simulation — no canvas, no DOM — so Node can test it too.

import {
  VIEW_W, GROUND_Y, PX_PER_M, ESCAPE_DISTANCE_M, GRAVITY, JUMP_VELOCITY,
  JUMP_HOLD_GRAVITY, JUMP_HOLD_MAX, TURKEY_X, TURKEY_W, TURKEY_H, TURKEY_SLIDE_H,
  START_LIVES, START_GAP, GAP_MAX, GAP_DRIFT_PER_S, GAP_STUMBLE, GAP_CATCH_RESET,
  GAP_CORN, GAP_FEATHER, INVULN_AFTER_HIT, INVULN_AFTER_CATCH, SLOW_AFTER_HIT,
  SHIELD_HIT_GAP, BURST_SECONDS, BURST_MULT, SCORE_PER_M, SCORE_CORN, SCORE_FEATHER,
  LEVEL_EVERY_M, LEVEL_MAX, speedPxPerSec, levelForDistance,
} from './config.js';
import { Rng } from './random.js';

const OBSTACLE_DEFS = {
  fence: { w: 46, h: 78 },
  hay: { w: 72, h: 64 },
  puddle: { w: 112, h: 14 },
  oven: { w: 84, h: 92 },
  knife: { w: 30, h: 110 },
};

const KNIFE_TELEGRAPH_S = 0.9;
const KNIFE_FALL_S = 0.5;
const KNIFE_SPAWN_AHEAD = 340;
const BLADE_LEN = 95;

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.state = 'title';
    this.time = 0;
    this.bgScroll = 0;
    this.distanceM = 0;
    this.score = 0;
    this.bonus = 0;
    this.lives = START_LIVES;
    this.level = 1;
    this.gap = START_GAP;
    this.obstacles = [];
    this.pickups = [];
    this.spawnIn = 520;
    this.cornStreak = 0;
    this.turkey = {
      feetY: GROUND_Y, vy: 0, onGround: true, sliding: false,
      jumpHoldT: 0, invuln: 0, shield: 0, burstT: 0, slowT: 0,
      runPhase: 0, gobbleBubble: 0, landT: 0,
    };
    this.farmerLunge = 0;
    this.gobbleIn = 5;
    this.autoHold = 0;
    this.events = [];
    this.endReason = '';
    this.playTime = 0;
  }

  startRun() {
    this.reset(this.seed);
    this.state = 'play';
  }

  currentSpeed() {
    const base = speedPxPerSec(this.level, this.turkey.burstT > 0);
    return this.turkey.slowT > 0 ? base * 0.6 : base;
  }

  farmerX() {
    const lunge = this.farmerLunge > 0 ? 34 * (this.farmerLunge / 0.6) : 0;
    return TURKEY_X - 96 - (this.gap / GAP_MAX) * 235 + lunge;
  }

  update(dt, ctl = {}) {
    this.time += dt;
    if (this.state === 'title' || this.state === 'caught' || this.state === 'escaped') {
      this.bgScroll += dt * 40;
      if (this.state === 'title') this.turkey.runPhase += dt * 6;
      return;
    }
    if (this.state === 'paused') return;
    if (this.state !== 'play') return;
    this.events.length = 0;
    this.playTime += dt;

    let jump = !!ctl.jump;
    let jumpHeld = !!ctl.jumpHeld;
    let slide = !!ctl.slide;
    if (ctl.autopilot) {
      const plan = this.autopilotPlan();
      jump = plan.jump;
      slide = plan.slide;
      // Hold the jump through the rise so the leap clears wide hazards.
      if (plan.jump && this.turkey.onGround) this.autoHold = JUMP_HOLD_MAX;
      jumpHeld = this.autoHold > 0;
      if (this.autoHold > 0) this.autoHold -= dt;
    }

    const speed = this.currentSpeed();
    this.distanceM += (speed * dt) / PX_PER_M;
    this.level = levelForDistance(this.distanceM);
    this.bgScroll += speed * dt;

    const tk = this.turkey;
    tk.invuln = Math.max(0, tk.invuln - dt);
    tk.burstT = Math.max(0, tk.burstT - dt);
    tk.slowT = Math.max(0, tk.slowT - dt);
    tk.landT = Math.max(0, tk.landT - dt);
    tk.gobbleBubble = Math.max(0, tk.gobbleBubble - dt);
    this.farmerLunge = Math.max(0, this.farmerLunge - dt);
    this.gobbleIn -= dt;
    if (this.gobbleIn <= 0) {
      this.gobbleIn = this.rng.range(6, 11);
      tk.gobbleBubble = 0.9;
      this.events.push('gobble');
    }

    // --- turkey vertical motion
    if (jump && tk.onGround) {
      tk.vy = -JUMP_VELOCITY;
      tk.onGround = false;
      tk.jumpHoldT = 0;
      tk.sliding = false;
      this.events.push('jump');
    }
    if (!tk.onGround) {
      if (jumpHeld && tk.vy < 0 && tk.jumpHoldT < JUMP_HOLD_MAX) {
        tk.jumpHoldT += dt;
        tk.vy += GRAVITY * JUMP_HOLD_GRAVITY * dt;
      } else {
        tk.vy += GRAVITY * dt;
      }
      if (slide) tk.vy += 1900 * dt;
      tk.feetY += tk.vy * dt;
      if (tk.feetY >= GROUND_Y) {
        tk.feetY = GROUND_Y;
        tk.vy = 0;
        tk.onGround = true;
        tk.landT = 0.12;
        this.events.push('land');
      }
    }
    tk.sliding = slide && tk.onGround;
    if (tk.onGround) tk.runPhase += dt * (speed / 28);
    if (tk.sliding) this.events.push('sliding');

    // --- farmer gap: he never stops gaining, corn pushes him back
    this.gap = Math.max(0, this.gap - GAP_DRIFT_PER_S * dt);

    // --- spawn
    this.spawnIn -= speed * dt;
    if (this.spawnIn <= 0) this.spawnObstacle();

    // --- move the world left
    for (const o of this.obstacles) {
      o.x -= speed * dt;
      if (o.kind === 'knife') this.advanceKnife(o, dt);
    }
    for (const p of this.pickups) p.x -= speed * dt;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -80);
    this.pickups = this.pickups.filter((p) => p.x + p.w > -80 && !p.taken);

    // --- collisions
    this.collideObstacles();
    this.collectPickups();
    if (this.state !== 'play') return;

    // --- the farmer catches up
    if (this.gap <= 0) this.onCaughtByFarmer();
    if (this.state !== 'play') return;

    // --- escape
    if (this.distanceM >= ESCAPE_DISTANCE_M) {
      this.state = 'escaped';
      this.endReason = 'escaped';
      this.events.push('escaped');
      return;
    }

    this.score = Math.floor(this.distanceM) * SCORE_PER_M + this.bonus;
  }

  advanceKnife(o, dt) {
    if (o.phase === 'telegraph') {
      o.telegraph -= dt;
      if (o.telegraph <= 0) {
        o.phase = 'falling';
        o.tipY = -40;
        this.events.push('knife');
      }
    } else if (o.phase === 'falling') {
      o.tipY += ((GROUND_Y + 40) / KNIFE_FALL_S) * dt;
      if (o.tipY >= GROUND_Y) {
        o.tipY = GROUND_Y;
        o.phase = 'stuck';
      }
    }
  }

  spawnObstacle() {
    const level = this.level;
    const weights = [
      ['fence', 30], ['hay', 22], ['puddle', 18], ['oven', 12],
      ['knife', level >= 2 ? 18 : 8],
    ];
    const kind = this.rng.weighted(weights);
    const def = OBSTACLE_DEFS[kind];
    // The carving knife drops just ahead of the turkey, so its fall is a real
    // threat: slide under it while it falls, jump it once it sticks.
    let x = VIEW_W + 80;
    if (kind === 'knife') {
      x = TURKEY_X + KNIFE_SPAWN_AHEAD;
      // A knife only drops on a clear run-up: never while the turkey is
      // already committed to jumping another hazard, and never on top of one.
      let blocked = false;
      for (const o of this.obstacles) {
        if ((o.x >= TURKEY_X - 60 && o.x <= TURKEY_X + 500) || Math.abs(o.x - x) < 260) blocked = true;
      }
      if (blocked) {
        this.spawnIn = 140;
        return;
      }
    }
    const obstacle = { kind, x, w: def.w, h: def.h, passed: false, phase: null, tipY: 0, telegraph: 0 };
    if (kind === 'knife') {
      obstacle.phase = 'telegraph';
      obstacle.telegraph = KNIFE_TELEGRAPH_S;
      obstacle.tipY = -40;
    }
    this.obstacles.push(obstacle);
    // A corn arc over jumpable hazards rewards the jump; flat corn otherwise.
    if (kind === 'fence' || kind === 'hay' || kind === 'oven' || kind === 'knife') {
      const n = this.rng.int(3, 4);
      for (let i = 0; i < n; i++) {
        this.pickups.push({
          kind: 'corn', x: x - 30 + i * 34, y: GROUND_Y - 150 - Math.sin((i / (n - 1)) * Math.PI) * 40,
          w: 30, h: 34, taken: false,
        });
      }
    } else if (this.rng.chance(0.55)) {
      const n = this.rng.int(3, 5);
      for (let i = 0; i < n; i++) {
        this.pickups.push({ kind: 'corn', x: x + 40 + i * 36, y: GROUND_Y - 22, w: 30, h: 34, taken: false });
      }
    }
    if (this.rng.chance(0.09)) {
      this.pickups.push({ kind: 'feather', x: x + 190, y: GROUND_Y - 175, w: 38, h: 30, taken: false });
    }
    const minGap = 380 + level * 8;
    this.spawnIn = Math.max(minGap, this.rng.range(430, 760) - level * 12);
  }

  turkeyRect() {
    const tk = this.turkey;
    const h = tk.sliding ? TURKEY_SLIDE_H : TURKEY_H;
    return { x: TURKEY_X + 6, y: tk.feetY - h + 4, w: TURKEY_W - 12, h: h - 4 };
  }

  collideObstacles() {
    const tk = this.turkey;
    const tr = this.turkeyRect();
    for (const o of this.obstacles) {
      if (o.passed) continue;
      if (o.x + o.w < TURKEY_X) {
        o.passed = true;
        continue;
      }
      if (o.kind === 'knife' && o.phase === 'telegraph') continue;
      if (o.kind === 'knife' && o.phase === 'falling') {
        // A ducked turkey slips under the falling blade; a standing one is clipped.
        if (tk.sliding) continue;
        const blade = { x: o.x + 4, y: o.tipY - BLADE_LEN, w: o.w - 8, h: BLADE_LEN };
        if (this.rectsOverlap(tr, blade)) {
          this.stumble(o);
          if (this.state !== 'play') return;
        }
        continue;
      }
      if (o.kind === 'puddle' && !tk.onGround) continue;
      const orect = { x: o.x + 4, y: GROUND_Y - o.h, w: o.w - 8, h: o.h };
      if (this.rectsOverlap(tr, orect)) {
        this.stumble(o);
        if (this.state !== 'play') return;
      }
    }
  }

  rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  stumble(obstacle) {
    const tk = this.turkey;
    if (tk.invuln > 0) return;
    obstacle.passed = true;
    if (tk.shield > 0) {
      tk.shield -= 1;
      tk.invuln = 1.0;
      this.gap = Math.max(0, this.gap - SHIELD_HIT_GAP);
      this.events.push('shield');
      return;
    }
    this.lives -= 1;
    this.gap = Math.max(0, this.gap - GAP_STUMBLE);
    tk.invuln = INVULN_AFTER_HIT;
    tk.slowT = SLOW_AFTER_HIT;
    this.cornStreak = 0;
    this.events.push('hit');
    if (this.lives <= 0) {
      this.state = 'caught';
      this.endReason = 'stumble';
      this.events.push('caught');
    }
  }

  onCaughtByFarmer() {
    const tk = this.turkey;
    if (tk.invuln > 0) {
      this.gap = 4;
      return;
    }
    this.lives -= 1;
    this.farmerLunge = 0.6;
    this.cornStreak = 0;
    if (this.lives <= 0) {
      this.state = 'caught';
      this.endReason = 'farmer';
      this.events.push('caught');
      return;
    }
    this.gap = GAP_CATCH_RESET;
    tk.invuln = INVULN_AFTER_CATCH;
    tk.slowT = SLOW_AFTER_HIT;
    this.events.push('hit');
  }

  collectPickups() {
    const tr = this.turkeyRect();
    const big = { x: tr.x - 10, y: tr.y - 10, w: tr.w + 20, h: tr.h + 20 };
    for (const p of this.pickups) {
      if (p.taken) continue;
      const pr = { x: p.x, y: p.y, w: p.w, h: p.h };
      if (!this.rectsOverlap(big, pr)) continue;
      p.taken = true;
      if (p.kind === 'corn') {
        this.bonus += SCORE_CORN;
        this.cornStreak += 1;
        this.gap = Math.min(GAP_MAX, this.gap + GAP_CORN);
        this.events.push('pickup');
      } else {
        this.bonus += SCORE_FEATHER;
        this.turkey.shield = Math.min(2, this.turkey.shield + 1);
        this.turkey.burstT = BURST_SECONDS;
        this.gap = Math.min(GAP_MAX, this.gap + GAP_FEATHER);
        this.events.push('feather');
      }
    }
  }

  autopilotPlan() {
    const speed = this.currentSpeed();
    const tk = this.turkey;
    let hazard = null;
    let hd = Infinity;
    for (const o of this.obstacles) {
      const d = o.x - (TURKEY_X + TURKEY_W);
      if (d < -60) continue;
      if (d < hd) {
        hd = d;
        hazard = o;
      }
    }
    if (!hazard) return { jump: false, jumpHeld: false, slide: false };
    if (hazard.kind === 'knife' && (hazard.phase === 'telegraph' || hazard.phase === 'falling')) {
      // Slide under the blade only when the zone clears before the knife
      // sticks; otherwise jump over it like any fence.
      const fallSpeed = (GROUND_Y + 40) / KNIFE_FALL_S;
      const landsIn = hazard.phase === 'telegraph'
        ? hazard.telegraph + KNIFE_FALL_S
        : Math.max(0, (GROUND_Y - hazard.tipY) / fallSpeed);
      const clearsIn = (hd + TURKEY_W + hazard.w) / speed;
      if (clearsIn < landsIn - 0.05) {
        if (hd < 150) return { jump: false, jumpHeld: false, slide: true };
        return { jump: false, jumpHeld: false, slide: false };
      }
      if (tk.onGround && hd < speed * 0.28) return { jump: true, jumpHeld: true, slide: false };
      return { jump: false, jumpHeld: false, slide: false };
    }
    if (tk.onGround && hd < speed * 0.28) {
      return { jump: true, jumpHeld: true, slide: false };
    }
    return { jump: false, jumpHeld: false, slide: false };
  }

  snapshot() {
    return {
      state: this.state,
      time: this.time,
      playTime: this.playTime,
      distanceM: this.distanceM,
      score: this.score,
      lives: this.lives,
      level: this.level,
      gap: this.gap,
      bgScroll: this.bgScroll,
      turkey: { ...this.turkey },
      farmerX: this.farmerX(),
      farmerLunge: this.farmerLunge,
      obstacles: this.obstacles.map((o) => ({ ...o })),
      pickups: this.pickups.map((p) => ({ ...p })),
      endReason: this.endReason,
      events: [...this.events],
    };
  }
}
