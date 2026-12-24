// Small finds all over campus, so that going anywhere pays off:
//   stashes   120 golden acorns the squirrels hid on roofs, ledges and in corners (stashes.js: made by tools/finds/place.mjs
//             from the campus as drawn, so each sits right on what it stands on). A glint gives one away from afar, a faint
//             chime from near; taking it is for good (fun.s.stash = { id: 1 }) and counts toward the degree (degree/classes.js)
//   lines     strings of floating acorns along ways worth going (lines.js: flown and tuned by tools/finds/fly.mjs): follow one
//             in the suit, on a bike, on the board or on foot, each acorn a note higher than the last; they come back
//   game.finds.nearest()   { x, y, z }: about where the nearest stash not found yet is (the adviser's compass), or null
//   game.finds.count(), .total, .areas()   found, of all, and by area for the maps and the passport
// bus 'stash' { id, n, total, area } and 'acorns' { id, got, of }. Three draw calls for everything (look.js), nothing while
// indoors, underground, in a race or a game, or off campus. The rules are in rules.js, checked by npm run finds.
import { bus } from '../bus.js';
import { settled } from '../lmwatch.js';
import { U } from '../env.js';
import { Look } from './look.js';
import { AREAS, STASHES, SIGNATURE } from './stashes.js';
import { LINES } from './lines.js';
import { KINDS, WORTH, SEE, LINE, hint, taken, byArea, count, phase, glint, fade, lineWorth, note } from './rules.js';
import { SQUEAKS } from './squeaks.js';

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 11h11.6c0 4.8-2.6 8.4-5.8 10-3.2-1.6-5.8-5.2-5.8-10z"/><path d="M4.6 10.8c0-3.2 3.2-5.2 7.4-5.2s7.4 2 7.4 5.2z"/><path d="M12 5.6c0-1.4.5-2.3 1.6-2.8"/></svg>';
const HOW = { suit: 'Follow it in the Illini Suit.', board: 'Follow it on the hoverboard.', bike: 'Follow it on the bike.', foot: 'Run along it.' };

export class Finds {
  constructor(game) {
    this.g = game; this.fun = game.fun; this.total = STASHES.length; const s = this.fun.s, low = game.quality.key === 'low';
    if (!s.stash || typeof s.stash !== 'object') s.stash = {}; if (!s.lines || typeof s.lines !== 'object') s.lines = {};
    this.got = s.stash; this.look = new Look(game.scene, { nests: 24, acorns: 112, glints: 128, shadows: !low, low });
    this.t = 0; this.pickT = 0; this.near = new Int16Array(32); this.nearN = 0; this.firm = new Uint8Array(STASHES.length); this.pops = []; this.flies = [];
    for (let i = 0; i < 4; i++) this.pops.push({ on: false, t: 0, s: null }); for (let i = 0; i < 10; i++) this.flies.push({ on: false, t: 0, x: 0, y: 0, z: 0 });
    this.chimeS = null; this.chimeN = 0; this.chimeQ = 0; this.said = 0; this.last = SQUEAKS.length * Math.random() | 0; this.quick = 0;
    // the lines: where each is, which of its acorns are there, and the run you are on
    this.lines = LINES.map((l) => {
      const n = l.p.length / 3, p = Float32Array.from(l.p, v => v / 10); let x = 0, z = 0; for (let i = 0; i < n; i++) { x += p[i * 3] / n; z += p[i * 3 + 2] / n; }
      let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(p[i * 3] - x, p[i * 3 + 2] - z)); return { l, n, p, x, z, r, gone: new Uint8Array(n), away: 0, near: false };
    });
    this.run = { on: null, got: 0, idle: 0, end: false }; this.q = { x: 0, y: 0, z: 0 };
    if (game.passport) game.passport.add(this.section());
    this._areas = null;
  }
  count() { return count(this.got); }
  // about where the nearest one is: an area, never the spot
  nearest() { const P = this.g.player.pos; let b = null, bd = 1e12; for (const s of STASHES) { if (this.got[s.id]) continue; const d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2; if (d < bd) { bd = d; b = s; } } return b && hint(b); }
  // [{ name, x, z, n, of }]
  areas() { if (!this._areas) { const m = byArea(this.got); this._areas = AREAS.map(a => { const c = m.get(a.name); return { name: a.name, x: a.x, z: a.z, n: c[0], of: c[1] }; }); } return this._areas; }

  // none of this while something else has you
  off() { const g = this.g, I = g.interiors; return g.state !== 'play' || !!g.space || !!g.indoors || !!(I && I.inside) || this.fun.busy() || !!this.fun.hands(); }
  update(dt) {
    const L = this.look, g = this.g; this.t += dt; if (this.quick > 0) this.quick -= dt;
    if (this.off()) { if (this.run.on) this.finish(); if (!this.hid) { this.hid = true; L.begin(); L.end(0); } return; }
    this.hid = false; if ((this.pickT -= dt) <= 0) { this.pickT = 0.4; this.pick(); }
    L.begin(); this.stashes(dt); this.acorns(dt); L.end(U.uNightG.value);
  }
  // which stashes are near enough to matter (twice a second), and stand on something that is built
  pick() {
    const c = this.g.camera.position; let n = 0;
    for (let i = 0; i < STASHES.length && n < this.near.length; i++) { const s = STASHES[i], dx = s.x - c.x, dz = s.z - c.z; if (dx * dx + dz * dz > SEE.far * SEE.far) continue; if (!this.firm[i] && !(this.firm[i] = settled(this.g, s.x, s.z, 4) ? 1 : 0)) continue; this.near[n++] = i; }
    this.nearN = n;
    for (const l of this.lines) l.near = (l.x - c.x) ** 2 + (l.z - c.z) ** 2 < (l.r + LINE.see) ** 2 && settled(this.g, l.x, l.z, Math.min(60, l.r));
  }
  stashes(dt) {
    const L = this.look, g = this.g, cam = g.camera, c = cam.position, P = g.player.pos, air = g.gadgets && g.gadgets.air, held = !!(air && (air.mode === 'hidden' || air.mode === 'puppet')); let close = null, cd = SEE.chime * SEE.chime;
    for (let k = 0; k < this.nearN; k++) {
      const i = this.near[k], s = STASHES[i], dx = s.x - c.x, dy = s.y - c.y, dz = s.z - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), had = !!this.got[s.id];
      if (!had) {
        if (!held && taken(s, P.x, P.y, P.z)) { this.take(s); continue; }
        const px = s.x - P.x, py = s.y - P.y, pz = s.z - P.z, pd = px * px + py * py + pz * pz; if (pd < cd) { cd = pd; close = s; }
        if (d < SEE.far) {
          const a = glint(phase(s.id, this.t)) * fade(d);
          if (a > 0.01) L.addGlint(cam, s.x, s.y + 0.34, s.z, Math.min(10, 0.5 + d * 0.072) * (0.55 + 0.45 * a), a, s.id + this.t * 0.25, 0.6 + d * 0.03);
          if (d < 60) L.addGlint(cam, s.x, s.y + 0.27, s.z, 1.15, 0.13 * smooth((d - 1.5) / 4), 0.4, 0.3);   // (a soft shine about it, from near)
        }
      }
      if (d < SEE.nest) { const pop = this.popOf(s); if (!pop) L.addNest(s.x, s.y, s.z, s.id * 1.7, 1, had ? 0.62 : 1); if (!had) L.addAcorn(s.x, s.y + 0.045 + 0.012 * Math.sin(this.t * 2 + s.id), s.z, s.id + this.t * 0.5, 0.92, 0.14); }
    }
    for (const o of this.pops) if (o.on) this.pop(o, dt);
    this.chime(close, Math.sqrt(cd));
  }
  popOf(s) { for (const o of this.pops) if (o.on && o.s === s) return o; return null; }
  // taken: the nest gives a hop, the acorn spins up out of it and is gone in a burst of light
  pop(o, dt) {
    o.t += dt; const s = o.s, u = o.t / 0.95, k = 1 + 0.35 * Math.exp(-o.t * 5) * Math.sin(o.t * 22); this.look.addNest(s.x, s.y, s.z, s.id * 1.7, 2 - Math.min(1.2, k), Math.max(0.62, 1 * k - 0.38 * smooth(o.t / 0.5)));
    if (u >= 1) { o.on = false; return; }
    const y = s.y + 0.05 + 1.65 * (1 - (1 - Math.min(1, u * 1.25)) ** 3), size = u < 0.72 ? 0.92 + 0.75 * smooth(u / 0.4) : 1.67 * (1 - smooth((u - 0.72) / 0.28));
    this.look.addAcorn(s.x, y, s.z, s.id + o.t * (4 + 16 * u), size); this.look.addGlint(this.g.camera, s.x, y + 0.2, s.z, 1.1 + 1.3 * smooth(u), 0.35 + 0.6 * smooth((u - 0.45) / 0.3) * (1 - smooth((u - 0.85) / 0.15)), o.t * 2, 0.4);
    if (!o.lit && u > 0.72) { o.lit = true; this.fun.fx.burst('spark', s.x, y + 0.2, s.z, 14, { speed: 2.6, up: 0.4, size: 0.3 }); }
  }
  take(s) {
    const g = this.g, F = this.fun; this.got[s.id] = 1; this._areas = null; const n = this.count(), A = AREAS[s.area], a = this.areas()[s.area], v = WORTH[KINDS[s.kind].level], sig = SIGNATURE[s.id];
    const o = this.pops.find(p => !p.on) || this.pops[0]; o.on = true; o.lit = false; o.t = 0; o.s = s;
    F.fx.burst('leaf', s.x, s.y + 0.15, s.z, 12, { speed: 2.6, up: 1 }); F.bump('stash'); this.sound(n); this.quick = 2.5;
    if (g.passport) g.passport.mark('stash:' + s.id); F.save(); bus.emit('stash', { id: s.id, n, total: this.total, area: A.name });
    setTimeout(() => F.award(v, `Stash ${n} of ${this.total}`, { quiet: true, noFx: true }), 620);
    // what is said about it: the place's own line, now and then a squirrel, else how this part of campus stands
    let text = a.n === a.of ? `That was the last one: ${A.name} is done.` : `${A.name}: ${a.n} of ${a.of}.`;
    if (sig) text = sig.text; else if (a.n < a.of && ++this.said >= 3) { this.said = 0; this.last = (this.last + 1 + (Math.random() * 5 | 0)) % SQUEAKS.length; text = `"${SQUEAKS[this.last]}"`; setTimeout(() => this.scold(s), 700); }
    if (n === this.total) F.ui.showSplash('Every last nut', 'All 120 stashes', 'The squirrels have called a meeting. You are the only item on the agenda.', '<span style="font-size:46px;color:#ffd28a">✦</span>');
    else g.hud.toast(sig ? `${sig.name} · ${n} of ${this.total}` : `Stash ${n} of ${this.total}`, text, sig ? 4200 : 2800, { ambient: true });
  }

  // ------------------------------------------------------------------ sounds: small, and quieter when they come thick and fast
  sound(n) {
    const S = this.fun.sfx, k = this.quick > 0 ? 0.55 : 1, m = 67 + [0, 2, 4, 7, 9][n % 5]; S.tone(hz(m - 12), 0, 0.09, 'sine', 0.11 * k, 0.003, null, hz(m)); S.noise(0, 0.14, 1800, 3800, 0.05 * k, 'bandpass', 0.8);
    S.tone(hz(m), 0.08, 0.72, 'triangle', 0.055 * k, 0.03, null, hz(m + 12)); S.tone(hz(m + 12), 0.74, 0.7, 'sine', 0.06 * k, 0.005); S.tone(hz(m + 19), 0.8, 0.8, 'sine', 0.035 * k, 0.005);
  }
  scold(s) { const S = this.g.activities && this.g.activities.squirrels, d = this.g.player.pos; if (S && S.sfx) try { S.sfx(Math.random() < 0.6 ? 'chatter' : 'kuk', { wp: { x: s.x, y: d.y + 1, z: s.z }, dP: 2 }); } catch { /* the squirrels changed: no comment */ } }
  // the nearest one rings once with each glint, from its own side, louder the nearer you are; after a while it lets you be
  chime(s, d) {
    if (!s) { this.chimeQ += 0.02; if (this.chimeQ > 6) this.chimeS = null; return; } this.chimeQ = 0;
    if (s !== this.chimeS) { this.chimeS = s; this.chimeN = 0; this.chimeU = 1; }
    const u = phase(s.id, this.t), was = this.chimeU; this.chimeU = u; if (u >= was || this.chimeN > 9 || this.quick > 0) return;
    const S = this.fun.sfx, c = S.ctx; if (!c) return; this.chimeN++;
    if (!this.pan) { this.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); this.pan.connect(S.a.mix.ui); }
    const C = this.g.camera, e = C.matrixWorld.elements, dx = s.x - C.position.x, dz = s.z - C.position.z, l = Math.hypot(dx, dz) || 1; if (this.pan.pan) this.pan.pan.value = Math.max(-0.8, Math.min(0.8, (dx * e[0] + dz * e[2]) / l));
    const v = 0.006 + 0.022 * (1 - d / SEE.chime) ** 1.3; S.tone(hz(96), 0, 0.9, 'sine', v, 0.004, this.pan); S.tone(hz(103), 0.09, 1.1, 'sine', v * 0.7, 0.004, this.pan);
  }

  // ------------------------------------------------------------------ lines of acorns
  acorns(dt) {
    const L = this.look, g = this.g, cam = g.camera, c = cam.position, P = g.player.pos, R = this.run, q = this.q, far2 = LINE.see * LINE.see;
    // the way your body went since the last frame (fast in the suit: the acorn lies between two frames)
    const hx = P.x, hy = P.y + 1, hz_ = P.z; let vx = q.x - hx, vy = q.y - hy, vz = q.z - hz_, vl = vx * vx + vy * vy + vz * vz; if (vl > 100) vx = vy = vz = vl = 0;
    for (const o of this.lines) {
      if (o.away > 0) { o.away -= dt; if (o.away <= 0) { if ((o.x - P.x) ** 2 + (o.z - P.z) ** 2 < (o.r + 40) ** 2) o.away = 5; else o.gone.fill(0); } }
      if (!o.near) continue; const p = o.p, n = o.n, reach = LINE.reach[o.l.how];
      for (let i = 0; i < n; i++) {
        if (o.gone[i]) continue; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], dx = x - c.x, dy = y - c.y, dz = z - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > far2) continue; const d = Math.sqrt(d2);
        if (d < 60) {
          const ax = x - hx, ay = y - hy, az = z - hz_, u = vl > 1e-6 ? Math.min(1, Math.max(0, (ax * vx + ay * vy + az * vz) / vl)) : 0, ex = ax - vx * u, ez = az - vz * u, ey = Math.abs(ay - vy * u);
          if (ex * ex + ez * ez < reach * reach && ey < Math.max(2.4, reach)) { this.pluck(o, i); continue; }
          if (i === 0 && !R.on) this.tellLine(o, d);
        }
        const k = 1.55 * (1 + Math.min(1, d / 110)) * smooth((LINE.see - d) / 40); L.addAcorn(x, y - 0.27 * k + 0.09 * Math.sin(this.t * 2.2 - i * 0.7), z, this.t * 1.7 - i * 0.5, k);
        // a shimmer runs along it, the way to go
        const w = this.t * 0.55 - i * 0.07, a = glint(w - Math.floor(w)) * 0.8 * smooth((LINE.see - d) / 60); L.addGlint(cam, x, y, z, (1.1 + d * 0.022) * (0.8 + 0.5 * a), 0.14 * smooth(d / 8) + a, i, 0.6);
      }
    }
    q.x = hx; q.y = hy; q.z = hz_;
    for (const f of this.flies) { if (!f.on) continue; f.t += dt; const u = f.t / 0.2; if (u >= 1) { f.on = false; continue; } const e = u * u; L.addAcorn(f.x + (hx - f.x) * e, f.y + (hy - 0.3 - f.y) * e, f.z + (hz_ - f.z) * e, f.t * 30, 1.7 * (1 - 0.75 * u)); }
    if (R.on && ((R.idle += dt) > (R.end ? 0.9 : LINE.idle))) this.finish();
  }
  pluck(o, i) {
    const R = this.run, F = this.fun, p = o.p; if (R.on && R.on !== o) this.finish(); if (!R.on) { R.on = o; R.got = 0; R.end = false; }
    o.gone[i] = 1; R.idle = 0; const k = R.got++; if (i === o.n - 1 || R.got === o.n) R.end = true;
    const f = this.flies.find(f => !f.on); if (f) { f.on = true; f.t = 0; f.x = p[i * 3]; f.y = p[i * 3 + 1] - 0.3; f.z = p[i * 3 + 2]; }
    F.fx.burst('spark', p[i * 3], p[i * 3 + 1], p[i * 3 + 2], 5, { speed: 2.2, up: 0.4, size: 0.26, life: 0.5 });
    const m = note(k, o.n), S = F.sfx; S.tone(hz(m), 0, 0.42, 'triangle', 0.062, 0.004); S.tone(hz(m + 12), 0.01, 0.3, 'sine', 0.026, 0.004); if (k % 2) S.tone(hz(m - 12), 0, 0.3, 'sine', 0.03, 0.006);
  }
  // the end of a line: a small flourish if you had most of it, the acorns, and it comes back in a while
  finish() {
    const R = this.run, o = R.on; if (!o) return; const F = this.fun, n = o.n, got = this.lastGot = R.got, well = got >= n * LINE.whole, S = F.sfx, best = F.s.lines[o.l.id] || 0; R.on = null; o.gone.fill(1); o.away = well ? LINE.back : 90;
    if (well) { const m = note(n - 1, n); [0, 4, 7, 12].forEach((d, i) => S.tone(hz(m - 12 + d), i * 0.07, 0.9, 'triangle', 0.045, 0.006)); S.bell(hz(m), 0.05, 0.28); const P = this.g.player.pos; F.fx.burst('star', P.x, P.y + 1.4, P.z, 16, { speed: 3.5 }); }
    if (got > best) { F.s.lines[o.l.id] = got; F.save(); }
    if (got > 1) { F.ui.callout(got === n ? `All ${n}!` : `${got} of ${n}`, well ? '#ffd28a' : '#f4ead8'); F.award(lineWorth(got, n), 'Acorn line', { quiet: true, noFx: true }); if (well && best < n * LINE.whole && !this.off()) this.g.hud.toast(o.l.name, `An acorn line, ${got} of ${n}.`, 3000, { ambient: true }); } else F.award(1, '', { quiet: true, noFx: true });
    bus.emit('acorns', { id: o.l.id, got, of: n });
  }
  // the first line of each sort says what it is
  tellLine(o, d) { const s = this.fun.s, k = o.l.how; if (d > 45 || (s.lineHint || {})[k] || (this.g.guide && this.g.guide.run) || this.g.hud.holdNews()) return; s.lineHint = { ...(s.lineHint || {}), [k]: 1 }; this.fun.save(); this.g.hud.toast('A line of acorns', HOW[k], 4200, { ambient: true }); }

  // ------------------------------------------------------------------ the passport's page: by area, and the great ones by name
  section() {
    return { id: 'stash', title: 'Squirrel stashes', short: 'Stashes', icon: ICON, ink: '#a8641a', shape: 'ov', total: () => this.total, done: () => this.count(),
      view: (pp) => {
        const sig = STASHES.filter(s => SIGNATURE[s.id] && this.got[s.id]), left = Object.keys(SIGNATURE).length - sig.length, lines = this.lines.filter(o => (this.fun.s.lines[o.l.id] || 0) >= o.n * LINE.whole).length;
        return { items: sig.map(s => ({ done: true, label: SIGNATURE[s.id].name, date: pp.book.d['stash:' + s.id] })),
          lead: `<div class="pp-chips" style="margin:0 0 14px">${this.areas().map(a => `<span class="pp-chip ${a.n ? 'on' : ''}">${a.name} ${a.n} of ${a.of}</span>`).join('')}</div>`,
          extra: `<div class="pp-p">${this.count() ? '' : 'Look for a glint of gold on roofs, in corners and behind chimneys. '}${left ? `${left}${sig.length ? ' more' : ' of them'} ${left === 1 ? 'has a name of its' : 'have a name of their'} own.` : 'Every one with a name of its own is yours.'}</div><div class="pp-stats"><div class="pp-stat"><b>${lines}<small style="opacity:.55;font-size:.65em"> / ${this.lines.length}</small></b><span>Acorn lines followed</span></div></div>`,
          actions: [this.count() < this.total && { label: 'Track nearest', gold: true, run: () => { const n = this.nearest(); pp.trackTo('a squirrel stash', n.x, n.z); } }] };
      } };
  }
}
