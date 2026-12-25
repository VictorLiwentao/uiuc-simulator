// What a hop and a skid look and sound like, anywhere on campus (the rules: bike-moves.js). In a skid the back wheel throws up what
// you ride on, and once you have come round far enough it sparks: orange, then gold. Let go and it throws you forward. Each move is
// told on the bus when it is done: 'move' { k: 'hop' | 'skid' | 'crash', hard, x, y, z } (gold: a gold skid).
import { bus } from './bus.js';

const DUST = { grass: '#a9b38a', brick: '#c9a58c', paved: '#cfc8ba', snow: '#ffffff' };
const SPARK = [null, { speed: 1.6, up: 0.9, size: 0.3, life: 0.35, colors: ['#ff8a2a', '#ffb04a'] }, { speed: 2.4, up: 0.9, size: 0.42, life: 0.45, colors: ['#ffd84a', '#fff0b0'] }];
const OUT = [{ speed: 5, up: 0.3, size: 0.4, life: 0.5, colors: ['#ff8a2a', '#ffc27a'] }, { speed: 7, up: 0.4, size: 0.5, life: 0.6, colors: ['#ffd84a', '#fff0b0'] }];

export class BikeShow {
  constructor(g) { this.g = g; this.t = 0; this.s = 0; this.level = 0; this.air = false; this.o = { vx: 0, vy: 0, vz: 0, size: 0.4, life: 0.5, color: '#fff' }; g.player.bm.onMove = (k, h) => this.done(k, h); }
  done(k, h) {
    const g = this.g, p = g.player.pos, S = g.fun && g.fun.sfx, F = g.gadgets && g.gadgets.fx, rig = g.rig;
    if (k === 'hop') { this.puff(5, 1); bus.emit('move', { k, hard: 0, x: p.x, y: p.y, z: p.z }); }
    else if (k === 'skid') { if (S) S.fling(h); if (g.fun) g.fun.fx.burst('spark', p.x, p.y + 0.25, p.z, h ? 26 : 12, OUT[h]); if (rig && rig.fovKick !== undefined) rig.fovKick += h ? 11 : 6; bus.emit('move', { k, hard: 0, gold: h === 1, x: p.x, y: p.y, z: p.z }); }
    else { if (S) S.thud(); this.puff(8, 2); if (k === 'crash') { if (S) S.clank(); if (F) F.dust(p.x, p.y, p.z, 0.4, DUST.paved); this.shake = 0.2; bus.emit('move', { k, hard: h, x: p.x, y: p.y, z: p.z }); } }
  }
  // dust off the back wheel
  puff(n, sp) {
    const g = this.g, F = g.gadgets && g.gadgets.fx, P = g.player, B = P.bm, o = this.o; if (!F) return; const f = P.facing + B.out, bx = -Math.sin(f), bz = Math.cos(f); o.color = DUST[g.surface ? g.surface.kind(P.pos.x, P.pos.z) : 'paved'] || DUST.paved;
    for (let i = 0; i < n; i++) { o.vx = bx * sp * Math.random() + (Math.random() - 0.5); o.vz = bz * sp * Math.random() + (Math.random() - 0.5); o.vy = 0.3 + Math.random() * 0.7; o.size = 0.3 + Math.random() * 0.3; o.life = 0.4 + Math.random() * 0.4; F.puff('dust', P.pos.x + bx * 0.55, P.pos.y + 0.08, P.pos.z + bz * 0.55, o); }
  }
  update(dt) {
    const g = this.g, P = g.player, B = P.bm, S = g.fun && g.fun.sfx; if (!P.riding || g.state !== 'play') { this.level = 0; this.air = false; return; }
    if (B.air && !this.air && S) S.hop(); this.air = B.air;
    if (B.side) {
      if ((this.t -= dt) <= 0) { this.t = 0.04; this.puff(1, 1.5); if (B.level && g.fun) { const f = P.facing + B.out; g.fun.fx.emit('spark', P.pos.x - Math.sin(f) * 0.55, P.pos.y + 0.1, P.pos.z + Math.cos(f) * 0.55, SPARK[B.level]); } }
      if ((this.s -= dt) <= 0 && S) { this.s = 0.1; S.scrub(B.level); }
      if (B.level > this.level && S) S.spark(B.level);
    }
    this.level = B.side ? B.level : 0;
    if (this.shake > 0) { this.shake -= dt; g.camera.position.y += (Math.random() - 0.5) * this.shake * 0.4; }
  }
}
