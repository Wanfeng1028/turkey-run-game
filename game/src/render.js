// Everything the player sees in Turkey Run, drawn on one canvas.
// One clear job: the farm at dusk, the turkey, the farmer, the HUD and the screens.

import {
  VIEW_W, VIEW_H, GROUND_Y, PALETTE, TURKEY_X, TURKEY_W, TURKEY_H,
  TURKEY_SLIDE_H, ESCAPE_DISTANCE_M,
} from './config.js';

function hash01(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, ui) {
    const ctx = this.ctx;
    const snap = world.snapshot();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.drawSky(snap);
    this.drawFarm(snap);
    this.drawGround(snap);
    for (const p of snap.pickups) this.drawPickup(p, snap.time);
    for (const o of snap.obstacles) this.drawObstacle(o, snap.time);
    this.drawFarmer(snap);
    this.drawTurkey(snap);
    if (snap.state === 'play' || snap.state === 'paused') this.drawHud(snap, ui);
    if (snap.state === 'title') this.drawTitle(snap, ui);
    if (snap.state === 'paused') this.drawPaused();
    if (snap.state === 'caught') this.drawCaught(snap, ui);
    if (snap.state === 'escaped') this.drawEscaped(snap, ui);
  }

  // ------------------------------------------------------------ scenery

  drawSky(snap) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
    // Low dusk sun with a warm halo.
    const sx = 1010;
    const sy = 452;
    const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
    halo.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
    halo.addColorStop(1, 'rgba(255, 140, 66, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath();
    ctx.arc(sx, sy, 52, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds, two parallax speeds.
    ctx.fillStyle = 'rgba(255, 205, 170, 0.35)';
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 317 + 140 - snap.bgScroll * 0.12) % 1500) + 1500) % 1500 - 110;
      const cy = 70 + i * 38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 52, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFarm(snap) {
    const ctx = this.ctx;
    // Far hill.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_W; x += 40) {
      const y = GROUND_Y - 96 - Math.sin((x + snap.bgScroll * 0.35) * 0.004) * 34;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Near hill.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_W; x += 40) {
      const y = GROUND_Y - 44 - Math.sin((x + snap.bgScroll * 0.6) * 0.006 + 2) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // The barn, drifting by slowly, and a row of autumn trees.
    const barnX = 940 - ((snap.bgScroll * 0.55) % 1900);
    this.drawBarn(barnX, GROUND_Y);
    for (let i = 0; i < 7; i++) {
      const tx = (((i * 263 + 80 - snap.bgScroll * 0.8) % 1500) + 1500) % 1500 - 60;
      this.drawTree(tx, GROUND_Y, 46 + hash01(i) * 30, i);
    }
  }

  drawBarn(x, baseY) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x, baseY - 132, 150, 132);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 12, baseY - 130);
    ctx.lineTo(x + 75, baseY - 196);
    ctx.lineTo(x + 162, baseY - 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a1a12';
    ctx.fillRect(x + 55, baseY - 82, 42, 82);
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 55, baseY - 82, 42, 82);
    ctx.beginPath();
    ctx.moveTo(x + 55, baseY - 82);
    ctx.lineTo(x + 97, baseY);
    ctx.moveTo(x + 97, baseY - 82);
    ctx.lineTo(x + 55, baseY);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(x + 18, baseY - 112, 22, 22);
    ctx.fillRect(x + 110, baseY - 112, 22, 22);
  }

  drawTree(x, baseY, h, seed) {
    const ctx = this.ctx;
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(x - 4, baseY - h * 0.45, 9, h * 0.45);
    const cols = [PALETTE.leaf, PALETTE.leafAlt, '#c65a1e'];
    ctx.fillStyle = cols[seed % 3];
    ctx.beginPath();
    ctx.arc(x, baseY - h * 0.62, h * 0.42, 0, Math.PI * 2);
    ctx.arc(x - h * 0.3, baseY - h * 0.45, h * 0.3, 0, Math.PI * 2);
    ctx.arc(x + h * 0.3, baseY - h * 0.45, h * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGround(snap) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GROUND_Y + 14, VIEW_W, VIEW_H - GROUND_Y - 14);
    // Fence posts and rails scrolling with the world.
    ctx.strokeStyle = PALETTE.fence;
    ctx.lineWidth = 5;
    for (let i = 0; i < 16; i++) {
      const px = (((i * 96 - snap.bgScroll) % 1536) + 1536) % 1536 - 48;
      ctx.beginPath();
      ctx.moveTo(px, GROUND_Y - 34);
      ctx.lineTo(px, GROUND_Y + 2);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 26);
    ctx.lineTo(VIEW_W, GROUND_Y - 26);
    ctx.moveTo(0, GROUND_Y - 12);
    ctx.lineTo(VIEW_W, GROUND_Y - 12);
    ctx.stroke();
    // Dirt speckles, grass tufts and fallen leaves.
    for (let i = 0; i < 90; i++) {
      const px = (((i * 173 + 31 - snap.bgScroll) % 1400) + 1400) % 1400 - 60;
      const py = GROUND_Y + 22 + hash01(i * 3) * 88;
      ctx.fillStyle = hash01(i) > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,220,150,0.16)';
      ctx.fillRect(px, py, 5, 3);
    }
    for (let i = 0; i < 26; i++) {
      const px = (((i * 211 + 77 - snap.bgScroll) % 1400) + 1400) % 1400 - 60;
      const py = GROUND_Y + 30 + hash01(i * 7) * 80;
      ctx.strokeStyle = PALETTE.grass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py - 9);
      ctx.moveTo(px + 3, py);
      ctx.lineTo(px + 6, py - 8);
      ctx.stroke();
    }
  }

  // ------------------------------------------------------------ things

  drawObstacle(o, time) {
    const ctx = this.ctx;
    if (o.kind === 'fence') {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(o.x, GROUND_Y - o.h, 8, o.h);
      ctx.fillRect(o.x + o.w - 8, GROUND_Y - o.h, 8, o.h);
      ctx.fillRect(o.x - 4, GROUND_Y - o.h, o.w + 8, 9);
      ctx.fillRect(o.x - 4, GROUND_Y - o.h + 30, o.w + 8, 9);
      ctx.fillRect(o.x - 4, GROUND_Y - o.h + 60, o.w + 8, 9);
    } else if (o.kind === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - 26, o.w / 2, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.hayDark;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - 26, o.w / 2 - 12, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, GROUND_Y - 26, 12 + Math.abs(i) * 7, 0.3 + i * 0.22, 1.1 + i * 0.22);
        ctx.stroke();
      }
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = PALETTE.puddle;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - 4, o.w / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.puddleShine;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2 - 18, GROUND_Y - 6, 22, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'oven') {
      const flicker = 0.75 + Math.sin(time * 9) * 0.25;
      const glow = ctx.createRadialGradient(o.x + o.w / 2, GROUND_Y - 40, 8, o.x + o.w / 2, GROUND_Y - 40, 110);
      glow.addColorStop(0, `rgba(255, 122, 26, ${0.5 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(o.x - 60, GROUND_Y - 150, o.w + 120, 160);
      ctx.fillStyle = PALETTE.ovenBody;
      ctx.fillRect(o.x, GROUND_Y - o.h, o.w, o.h);
      ctx.fillRect(o.x + o.w - 18, GROUND_Y - o.h - 26, 14, 26);
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 80 * flicker)}, 30, 0.95)`;
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, GROUND_Y - 42, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1210';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, GROUND_Y - 42, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 - 24, GROUND_Y - 42);
      ctx.lineTo(o.x + o.w / 2 + 24, GROUND_Y - 42);
      ctx.stroke();
      // Smoke curls.
      ctx.fillStyle = 'rgba(220, 220, 220, 0.35)';
      for (let i = 0; i < 3; i++) {
        const ph = (time * 0.5 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(o.x + o.w - 11 + Math.sin(ph * 9) * 8, GROUND_Y - o.h - 30 - ph * 56, 5 + ph * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.kind === 'knife') {
      this.drawKnife(o, time);
    }
  }

  drawKnife(o, time) {
    const ctx = this.ctx;
    const cx = o.x + o.w / 2;
    if (o.phase === 'telegraph') {
      const pulse = 0.22 + 0.14 * Math.sin(time * 12);
      ctx.fillStyle = `rgba(229, 56, 59, ${pulse})`;
      ctx.fillRect(o.x - 34, 0, o.w + 68, GROUND_Y);
      ctx.strokeStyle = `rgba(229, 56, 59, ${0.65 + 0.3 * Math.sin(time * 12)})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(o.x - 34, 8, o.w + 68, GROUND_Y - 16);
      ctx.setLineDash([]);
      ctx.fillStyle = '#e5383b';
      ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, 120 + Math.sin(time * 8) * 6);
      // The blade waits above, glinting.
      this.drawBlade(cx, 84 + Math.sin(time * 4) * 5, 0.35, 0.9);
    } else if (o.phase === 'falling') {
      this.drawBlade(cx, o.tipY, 0, 1);
    } else {
      ctx.save();
      ctx.translate(cx, GROUND_Y);
      ctx.rotate(0.2);
      this.drawBlade(0, -o.h + 8, 0, 1);
      ctx.restore();
    }
  }

  drawBlade(cx, tipY, tilt, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, tipY);
    ctx.rotate(tilt);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-11, -95);
    ctx.lineTo(11, -95);
    ctx.lineTo(11, -8);
    ctx.lineTo(0, 0);
    ctx.lineTo(-11, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-7, -90, 3, 76);
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-8, -118, 16, 26);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-8, -96, 16, 4);
    ctx.restore();
  }

  drawPickup(p, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 4 + p.x * 0.05) * 4;
    if (p.kind === 'corn') {
      ctx.save();
      ctx.translate(p.x + 15, p.y + 17 + bob);
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a400';
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * 5 - 1, -11, 2, 22);
      }
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(-16, 16);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.moveTo(8, 6);
      ctx.lineTo(16, 16);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(p.x + 19, p.y + 15 + bob);
      ctx.rotate(Math.sin(time * 3) * 0.25);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      glow.addColorStop(0, 'rgba(255, 201, 60, 0.8)');
      glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-34, -34, 68, 68);
      ctx.fillStyle = PALETTE.featherGold;
      ctx.beginPath();
      ctx.ellipse(0, -4, 9, 16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a87b00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(-6, -20);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ actors

  drawTurkey(snap, big) {
    const ctx = this.ctx;
    const tk = snap.turkey;
    if (tk.invuln > 0 && Math.floor(snap.time * 12) % 2 === 0 && snap.state === 'play') return;
    const x = big ? big.x : TURKEY_X;
    const feetY = big ? big.feetY : tk.feetY;
    const scale = big ? big.scale : 1;
    const sliding = !big && tk.sliding;
    const runPhase = tk.runPhase;
    ctx.save();
    ctx.translate(x + TURKEY_W / 2, feetY);
    ctx.scale(scale, scale);
    if (tk.burstT > 0) {
      ctx.strokeStyle = 'rgba(255, 201, 60, 0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-58 - i * 12, -18 - i * 10);
        ctx.lineTo(-78 - i * 12, -18 - i * 10);
        ctx.stroke();
      }
    }
    const squash = sliding ? 0.62 : 1;
    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyTail;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.ellipse(-26, -34 * squash, 9, 26 * squash, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#7a4a1e' : PALETTE.turkeyTail;
      ctx.restore();
    }
    // Legs, pumping while running.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (sliding) {
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(14, 0);
      ctx.moveTo(8, -8);
      ctx.lineTo(26, 0);
      ctx.stroke();
    } else if (tk.onGround) {
      const s1 = Math.sin(runPhase) * 10;
      const s2 = Math.sin(runPhase + Math.PI) * 10;
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(-6 + s1, 0);
      ctx.moveTo(8, -10);
      ctx.lineTo(8 + s2, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(-14, 2);
      ctx.moveTo(8, -10);
      ctx.lineTo(16, 4);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -28 * squash, 30, 24 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(0, -14 * squash, 24, 10 * squash, 0, 0, Math.PI);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-4, -28 * squash, 16, 11 * squash, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(16, -52 * squash - 6, 10, 26 * squash);
    ctx.beginPath();
    ctx.arc(24, -56 * squash, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = '#f08c1a';
    ctx.beginPath();
    ctx.moveTo(34, -58 * squash);
    ctx.lineTo(46, -53 * squash);
    ctx.lineTo(34, -50 * squash);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9382b';
    ctx.beginPath();
    ctx.ellipse(28, -46 * squash, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(27, -59 * squash, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Shield ring.
    if (tk.shield > 0) {
      ctx.strokeStyle = 'rgba(255, 201, 60, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -30, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Gobble bubble.
    if (tk.gobbleBubble > 0 && !big) {
      ctx.save();
      ctx.fillStyle = '#fff8e8';
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 2;
      const bx = x + 52;
      const by = feetY - 108;
      ctx.beginPath();
      ctx.roundRect(bx, by, 92, 34, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + 34);
      ctx.lineTo(bx + 2, by + 46);
      ctx.lineTo(bx + 22, by + 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5f3d1c';
      ctx.font = '900 17px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOBBLE!', bx + 46, by + 23);
      ctx.restore();
    }
  }

  drawFarmer(snap) {
    const ctx = this.ctx;
    const fx = snap.farmerX;
    const bob = Math.sin(snap.time * 9) * 3;
    ctx.save();
    ctx.translate(fx, GROUND_Y + bob);
    // Legs pumping.
    ctx.strokeStyle = '#1d2f52';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const s1 = Math.sin(snap.time * 9) * 12;
    const s2 = Math.sin(snap.time * 9 + Math.PI) * 12;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + s1, 0);
    ctx.moveTo(8, -34);
    ctx.lineTo(8 + s2, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -72, 34, 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-16, -72, 34, 16);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-16, -72, 6, 22);
    ctx.fillRect(12, -72, 6, 22);
    // Arms pumping forward.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -66);
    ctx.lineTo(30 + s1 * 0.4, -52);
    ctx.moveTo(-14, -66);
    ctx.lineTo(-28 - s2 * 0.4, -52);
    ctx.stroke();
    // Head, hat, moustache.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(2, -84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(-13, -100, 30, 8);
    ctx.fillRect(-8, -112, 20, 14);
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath();
    ctx.arc(-2, -78, 5, 0, Math.PI);
    ctx.arc(6, -78, 5, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(6, -87, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------ HUD

  drawHud(snap, ui) {
    const ctx = this.ctx;
    const panel = (x, y, w, h) => {
      ctx.fillStyle = PALETTE.hudPanel;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.fill();
    };
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    panel(16, 14, 250, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('SCORE', 30, 34);
    ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(snap.score).padStart(6, '0'), 30, 62);
    ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
    ctx.fillText(`BEST ${Math.max(ui.best, snap.score)}`, 168, 60);
    panel(516, 14, 248, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('DISTANCE', 530, 34);
    ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${Math.floor(snap.distanceM)} m`, 530, 62);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`LV ${snap.level}`, 700, 62);
    // Lives as hearts.
    panel(1014, 14, 250, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LIVES', 1028, 34);
    for (let i = 0; i < 3; i++) {
      this.drawHeart(1052 + i * 34, 52, 11, i < snap.lives ? '#ff5a6e' : 'rgba(255,255,255,0.22)');
    }
    ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
    ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(ui.muted ? 'MUTED (M)' : 'SOUND ON (M)', 1150, 60);
    // Escape progress bar.
    const bx = 16;
    const by = 90;
    const bw = VIEW_W - 32;
    ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 12, 6);
    ctx.fill();
    const prog = Math.min(1, snap.distanceM / ESCAPE_DISTANCE_M);
    const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    pg.addColorStop(0, '#ffb03a');
    pg.addColorStop(1, '#7ee081');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(14, bw * prog), 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ESCAPE ${Math.floor(prog * 100)}%  ·  ${ESCAPE_DISTANCE_M - Math.floor(snap.distanceM)} m TO FREEDOM`, VIEW_W / 2, by + 28);
    ctx.textAlign = 'left';
    // Farmer gap meter, bottom left.
    panel(16, VIEW_H - 58, 300, 42);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FARMER', 28, VIEW_H - 30);
    const gx = 96;
    const gw = 196;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(gx, VIEW_H - 42, gw, 12, 6);
    ctx.fill();
    const gapFrac = snap.gap / 100;
    ctx.fillStyle = gapFrac > 0.5 ? '#7ee081' : gapFrac > 0.25 ? '#ffb03a' : '#e5383b';
    ctx.beginPath();
    ctx.roundRect(gx, VIEW_H - 42, Math.max(10, gw * gapFrac), 12, 6);
    ctx.fill();
    // Shield and burst chips.
    let chipX = VIEW_W - 16;
    if (snap.turkey.burstT > 0) {
      const label = `BURST ${snap.turkey.burstT.toFixed(1)}s`;
      ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
      const w = ctx.measureText(label).width + 24;
      chipX -= w;
      ctx.fillStyle = 'rgba(255, 176, 58, 0.9)';
      ctx.beginPath();
      ctx.roundRect(chipX, VIEW_H - 58, w, 42, 12);
      ctx.fill();
      ctx.fillStyle = '#2b1d10';
      ctx.fillText(label, chipX + 12, VIEW_H - 30);
      chipX -= 10;
    }
    if (snap.turkey.shield > 0) {
      const label = `SHIELD x${snap.turkey.shield}`;
      ctx.font = '900 13px "Trebuchet MS", Verdana, sans-serif';
      const w = ctx.measureText(label).width + 24;
      chipX -= w;
      ctx.fillStyle = 'rgba(255, 201, 60, 0.9)';
      ctx.beginPath();
      ctx.roundRect(chipX, VIEW_H - 58, w, 42, 12);
      ctx.fill();
      ctx.fillStyle = '#2b1d10';
      ctx.fillText(label, chipX + 12, VIEW_H - 30);
    }
    // Low-gap danger vignette.
    if (snap.gap < 25) {
      const pulse = 0.12 + 0.1 * Math.sin(snap.time * 8);
      const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
      vg.addColorStop(0, 'rgba(229, 56, 59, 0)');
      vg.addColorStop(1, `rgba(229, 56, 59, ${pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  drawHeart(x, y, s, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.6, y - s, x, y - s * 0.25);
    ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.3, y, x, y + s * 0.9);
    ctx.fill();
  }

  // ------------------------------------------------------------ screens

  centerPanel(y, h, title, titleColor) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(16, 8, 28, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(255, 248, 232, 0.97)';
    ctx.beginPath();
    ctx.roundRect(290, y, 700, h, 22);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(290, y, 700, h, 22);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = titleColor;
    ctx.font = '900 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(title, VIEW_W / 2, y + 92);
  }

  statLine(y, label, value) {
    const ctx = this.ctx;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5f3d1c';
    ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(label, 380, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2b1d10';
    ctx.font = '900 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(value, 900, y);
    ctx.textAlign = 'center';
  }

  drawTitle(snap, ui) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(24, 10, 40, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Big turkey showpiece, farmer sneaking in from the left.
    this.drawTurkey({ ...snap, turkey: { ...snap.turkey, runPhase: snap.time * 6, onGround: true, sliding: false, invuln: 0, shield: 0, burstT: 0, gobbleBubble: 0 } }, { x: 1010, feetY: 560, scale: 2.4 });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 92px "Trebuchet MS", Verdana, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.fillText('TURKEY RUN', VIEW_W / 2 - 90, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', VIEW_W / 2 - 90, 214);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '400 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The farmer wants you for dinner. The oven is already hot.', VIEW_W / 2 - 90, 258);
    ctx.fillText('Run 2000 m to freedom — jump the fences, slide under the knife,', VIEW_W / 2 - 90, 288);
    ctx.fillText('grab the corn and golden feathers to keep him behind you.', VIEW_W / 2 - 90, 318);
    ctx.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('SPACE / CLICK — jump      S / ↓ — slide      P — pause      M — mute', VIEW_W / 2 - 90, 372);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('3 catches and you are dinner. A golden feather is a shield and a burst of speed.', VIEW_W / 2 - 90, 404);
    if (ui.best > 0) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '900 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${ui.best}`, VIEW_W / 2 - 90, 446);
    }
    // The call to run never blinks out entirely: it pulses, so a still
    // screenshot always shows it.
    ctx.save();
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(snap.time * 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW_W / 2 - 90, 516);
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 243, 214, 0.65)';
    ctx.font = '400 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('An original Thanksgiving escape · keyboard and mouse · plays offline', VIEW_W / 2 - 90, 690);
  }

  drawPaused() {
    this.centerPanel(200, 300, 'PAUSED', '#5f3d1c');
    const ctx = this.ctx;
    ctx.fillStyle = '#5f3d1c';
    ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('The turkey is catching its breath.', VIEW_W / 2, 330);
    ctx.fillText('P / Esc — resume      R — restart      M — mute', VIEW_W / 2, 372);
    ctx.fillText('SPACE — jump      S / ↓ — slide', VIEW_W / 2, 412);
  }

  drawCaught(snap, ui) {
    this.centerPanel(150, 420, 'CAUGHT!', '#d9382b');
    const ctx = this.ctx;
    ctx.fillStyle = '#5f3d1c';
    ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(snap.endReason === 'farmer'
      ? 'The farmer finally grabbed you by the drumstick.'
      : 'One stumble too many — the farmer closed in.', VIEW_W / 2, 280);
    ctx.fillText('Thanksgiving dinner is served. Better luck next run.', VIEW_W / 2, 312);
    this.statLine(368, 'SCORE', String(snap.score));
    this.statLine(404, 'DISTANCE', `${Math.floor(snap.distanceM)} m`);
    this.statLine(440, 'LEVEL REACHED', String(snap.level));
    this.statLine(476, 'BEST SCORE', String(Math.max(ui.best, snap.score)));
    ctx.fillStyle = '#d9382b';
    ctx.font = '900 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 536);
  }

  drawEscaped(snap, ui) {
    this.centerPanel(150, 420, 'ESCAPED!', '#2e7d32');
    const ctx = this.ctx;
    ctx.fillStyle = '#5f3d1c';
    ctx.font = '400 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('2000 m of fences, puddles, ovens and knives —', VIEW_W / 2, 280);
    ctx.fillText('and the turkey is free in the wild autumn woods.', VIEW_W / 2, 312);
    this.statLine(368, 'SCORE', String(snap.score));
    this.statLine(404, 'DISTANCE', `${Math.floor(snap.distanceM)} m — the whole way!`);
    this.statLine(440, 'LEVEL REACHED', String(snap.level));
    this.statLine(476, 'BEST SCORE', String(Math.max(ui.best, snap.score)));
    ctx.fillStyle = '#2e7d32';
    ctx.font = '900 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 536);
  }
}
