// High Tide: the pool at the ARC will not stop filling, and the only way is up. play.js has the rules, draw.js the wall and the
// water, sound.js what you hear; here are the way in, your hands, your own body on the wall, the camera and the words.
import * as THREE from 'three';
import { bus } from '../bus.js';
import { Stage } from '../fun/stage.js';
import { byHand } from '../input.js';
import { reach } from '../player.js';
import { chicago } from '../daily.js';
import { TidePlay, MEDALS, TOP, BELL, DUCKS, TUBE, choose, route, wallOf } from './play.js';
import { LIFT, clear, makeWall, makeHolds, dropHolds, makeNuts, makeWater, makeDots, makeRing, Drops } from './draw.js';
import { TideSound } from './sound.js';

export const SPOT = { x: -791.5, z: 667.5, yaw: Math.PI };        // on Peabody Drive, in front of the outdoor pool
const AT = { x: -789.5, z: 692 };                                 // the wall stands in the pool and looks west
const K = (keys, finger) => [keys, finger], clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (k, dt) => 1 - Math.exp(-k * dt), SC = 1.55, LONG = 2.02 * SC;
const DUCK = '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="#ffd21f" d="M3 13c0 5 4 7 9 7s9-3 9-7c0-2-1-3-3-3 1-1 1.500-2 1.500-3.500A4.500 4.500 0 0 0 10.500 6c0 2 .5 3 .5 4.500C8 11.500 5 11 3 13z"/><path fill="#ff7a1a" d="M19 6.500l4 .6-4 1.800z"/><circle cx="16.300" cy="5.800" r="1.100" fill="#1a1410"/></svg>';
const CSS = `
.tide .ducks { display: flex; gap: 2px; align-items: center; background: rgba(12,22,40,.84); border-radius: 18px; padding: 6px 14px; } .tide .ducks svg { width: calc(30px * var(--s)); height: calc(30px * var(--s)); transition: opacity .3s, transform .3s; } .tide .ducks svg.off { opacity: .18; transform: scale(.7); }
.tide .bar { position: absolute; right: calc(26px + var(--sar)); top: 24%; bottom: 20%; width: 12px; border-radius: 8px; background: rgba(12,22,40,.7); overflow: hidden; } .tide .bar i { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg,#8be9ff,#1e8fc0); } .tide .bar b { position: absolute; left: 0; right: 0; height: 12px; margin-bottom: -6px; border-radius: 6px; background: #ff5f05; box-shadow: 0 0 0 2px #fff6e2; }
.tide .name { top: 34%; } .tide .name b { font-size: calc(92px * var(--s)); text-shadow: 0 5px 0 #13294b, 0 0 34px rgba(12,22,40,.8); } .tide .name span { font-size: calc(22px * var(--s)); text-shadow: 0 2px 0 #13294b, 0 0 3px #13294b, 0 0 14px rgba(12,22,40,.95); } @media (max-height: 500px), (orientation: portrait) and (max-width: 700px) { .tide .name b { font-size: 60px; } .tide .name span { font-size: 17px; } }
.tide.end .bar, .tide.in .bar { opacity: 0; } @media (orientation: portrait) and (max-width: 700px) { .tide .bar { right: 10px; } }
`;

export class HighTide extends Stage {
  constructor(fun) {
    super(fun, { id: 'tide', game: 'climb', name: 'High Tide', line: 'The pool will not stop filling. Climb! A new wall every day.', css: CSS, mouse: true, html: `<div class="sum"><span>Height</span><b>0 m</b></div><div class="ducks">${DUCK.repeat(DUCKS)}</div>` });
    this.choose = choose; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.m = new THREE.Matrix4(); const mk = this.mark = fun.fx.marker('★', 0.045); mk.visible = false; mk.position.set(SPOT.x, 2.9, SPOT.z); this.g.scene.add(mk);
  }
  prompt(P) { if (this.on || this.g.indoors || P.y > 1.5) return null; const d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z); return d < 3.4 ? { d: Math.max(0.5, d - 1), label: 'Climb: High Tide', onInteract: () => this.enter() } : null; }
  idle() {
    const g = this.g, P = g.player.pos, d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z), out = g.state === 'play' && !g.indoors; this.mark.visible = out && d < 150 && d > 3; this.mark.position.y = 2.9 + Math.abs(Math.sin(this.t * 2.6)) * 0.14;
    if (!this.sign && d < 200 && out) { const s = this.sign = new THREE.Group(), o = new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.45 }), w = makeWater(); w.ducks.forEach((k, i) => { k.position.set((i - 1) * 1.5, 0.42, 0); k.rotation.y = -Math.PI / 2 + (i - 1) * 0.35; k.scale.setScalar(i === 1 ? 1.15 : 0.8); s.add(k); }); const b = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.42, 40).scale(1, 1, 0.42), o); b.position.y = 0.21; b.castShadow = b.receiveShadow = true; s.add(b); s.position.set(SPOT.x + 0.2, 0, SPOT.z + 2.2); g.scene.add(s); s.name = 'tide-door'; clear(s); }
  }
  make() {
    const q = this.$; Object.assign(this.ui, { h: q('.sum b'), ducks: [...this.el.querySelectorAll('.ducks svg')] }); const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<i></i><b></b>'; this.el.append(bar); this.ui.wet = bar.children[0]; this.ui.me = bar.children[1]; this.sound = new TideSound(this.fun.sfx); this.hands(q('.grab'));
    const F = this.field = new THREE.Group(); F.name = 'tide-field'; F.position.set(AT.x, LIFT, AT.z); F.rotation.y = -Math.PI / 2; this.wall = makeWall(); this.water = makeWater(); this.dots = makeDots(60); this.ring = makeRing(); this.drops = new Drops(260);
    F.add(this.wall, this.water, this.dots, this.ring, this.drops.mesh, this.drops.ring); this.g.scene.add(F); F.updateMatrixWorld(true); this.pts = [];
  }
  // the wall of the day: the same for everyone, and a new one tomorrow (a friend's challenge brings the wall they climbed)
  hang() {
    const now = chicago().day, S = this.g.share, day = S ? S.dayOf('climb', now) : now, sd = wallOf(day); this.day = day; this.slot = day === now ? 'day' : 'lent'; if (this.route && this.route.seed === sd) return; if (this.holds) { dropHolds(this.holds); dropHolds(this.nuts); } const R = this.route = route(sd); this.L = R.holds.map(h => ({ ...h })); this.holds = makeHolds(this.L); this.nuts = makeNuts(R.nuts.length); this.field.add(this.holds, this.nuts); this.field.updateMatrixWorld(true);
  }
  start() { bus.emit('tide', { phase: 'start' }); this.field.visible = true; if (this.sign) this.sign.visible = false; this.hang(); clear(this.field); if (!this.warm && this.g.warmCompile) { this.warm = true; this.g.warmCompile(this.field); }
    this.play = new TidePlay(this.route); this.wire(); this.begin(true); }
  again() { if (this.mode !== 'in') this.begin(false); }
  begin(first) {
    this.play.reset(); this.mode = 'in'; this.mt = first ? 0 : 2.6; this.aim = null; this.letGo(); this.swing = 0; this.swingV = 0; this.flip = 0; this.camY = 2; this.camX = 0; this.shake = 0; this.slow = 1; this.squash = 0; this.showed = false; this.bellT = 9; this.told = {}; this.rise = 0.55 - LIFT; this.lean = [0, 0]; this.lastDuck = 0; this.res = null; this.idleT = 0;
    this.el.classList.add('in'); this.el.classList.remove('end'); this.ui.name.classList.add('on'); this.ui.ducks.forEach(d => d.classList.remove('off')); this.L.forEach(h => { if (h.o) h.o.visible = true; }); this.sound.start();
  }
  end() { this.sound.stop(); this.field.visible = false; if (this.sign) this.sign.visible = true; const P = this.g.player; P.obj.scale.setScalar(1); P.obj.rotation.set(0, Math.PI, 0); if (P.char.pose) P.char.pose(0, 0, 0); }
  put(P) { P.pos.set(SPOT.x, 0, SPOT.z - 0.4); return SPOT.yaw; }

  // ------------------------------------------------------------------ hands: pull back anywhere and let go; or lean with the keys and hold
  hands(grab) {
    this.keys = new Set(); this.letGo = () => { this.keys.clear(); this.pull = null; this.aim = null; this.charge = 0; this.tilt = 0; }; this.letGo(); const L = ['ArrowLeft', 'KeyA'], R = ['ArrowRight', 'KeyD'], J = ['Space', 'ArrowUp', 'KeyW'];
    this.key = (c, down, again) => { if (!down) { if (this.keys.delete(c) && J.includes(c) && this.charge > 0) { const a = this.tilt, q = this.power(); this.charge = 0; this.go(Math.sin(a), Math.cos(a), q); } return true; } if (![...L, ...R, ...J, 'KeyS', 'ArrowDown', 'KeyE'].includes(c)) return false; if (again) return true; if (this.skip()) return true; this.keys.add(c); if (J.includes(c) && this.play.can()) this.charge = 0.001; return true; };
    this.lean2 = (dt) => { const h = (a) => a.some(k => this.keys.has(k)), x = (h(R) ? 1 : 0) - (h(L) ? 1 : 0); this.tilt = clamp(this.tilt + x * dt * 1.9, -1.35, 1.35); if (this.charge > 0) this.charge += dt; if (x || this.charge > 0) this.byKeys = this.t; };
    grab.addEventListener('pointerdown', (e) => { if (this.skip()) return; this.pull = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { grab.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
    grab.addEventListener('pointermove', (e) => { const p = this.pull; if (p && p.id === e.pointerId) { p.dx = p.x - e.clientX; p.dy = e.clientY - p.y; } });
    const up = (e) => { const p = this.pull; if (!p || p.id !== e.pointerId) return; this.pull = null; const a = this.dragged(p); if (a && e.type === 'pointerup') this.go(a.dx, a.dy, a.q); }; grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  }
  skip() { if (this.mode === 'in' && this.mt > 0.6) { this.mt = Math.max(this.mt, 3.4); return true; } return this.mode !== 'run'; }
  power() { return clamp(0.25 + this.charge / 0.75 * 0.75, 0.25, 1); }
  dragged(p) { const l = Math.hypot(p.dx, p.dy), R = clamp(Math.min(innerWidth, innerHeight) * 0.3, 90, 230); return l < 12 ? null : { dx: p.dx / l, dy: p.dy / l, q: clamp(l / R, 0, 1) }; }
  go(dx, dy, q) { if (this.mode !== 'run' || !this.play.can()) return; const a = this.play.assist(dx, dy, q); this.play.leap(a.dx, a.dy, a.q); }

  // ------------------------------------------------------------------ what happens
  at(x, y, z = 1) { return this.v.set(x, y, z).applyMatrix4(this.field.matrixWorld); }
  wire() {
    const p = this.play, s = this.sound, on = p.on, fx = this.fun.fx, D = this.drops, burst = (k, x, y, n, o) => { const a = this.at(x, y, 1.2); fx.burst(k, a.x, a.y, a.z, n, o); };
    on.leap = (two, q) => { s.leap(two, q); this.squash = 0.35; this.told.leap = 1; if (two) { this.flip = 1; D.burst(p.x, p.y - 1, 1, 14, 5, ['#fff6e2', '#ffffff']); this.told.two = 1; } else D.burst(p.x, p.y, 0.9, 7, 3, ['#ffffff', '#f2e8d2'], 0.8); this.hush(); };
    on.catch = (h, high, v) => { s.catch(h.y, p.flow); this.swingV = clamp(this.inVx || 0, -9, 9) * 0.32; this.shake = Math.max(this.shake, 0.12 + v * 0.008); D.burst(h.x, h.y, 1, high ? 12 : 5, 4, ['#ffffff', '#fff1d0', '#ffcf5a']); if (h.o) h.pop = 1; const o = this.L[h.i]; o.pop = 1; if (p.flow > 0 && p.flow % 5 === 0) this.say(`${p.flow} in a row!`, '', 'sm hot'); if (p.at.k === 'crumb' && !this.told.crumb) { this.told.crumb = 1; this.hint('This one breaks. Go!', 1.6); } };
    on.crumble = (h) => { s.crumble(); D.burst(h.x, h.y, 0.9, 16, 3.4, ['#a99f92', '#7d7368', '#c9bfb0'], 1.4); this.shake = Math.max(this.shake, 0.2); }; on.side = () => { this.fun.sfx.thud && this.fun.sfx.thud(); this.shake = 0.15; };
    on.spring = (h) => { s.spring(); this.L[h.i].pop = 1.6; this.shake = 0.35; this.flip = 1; this.say('Boing!', '', 'sm hot'); burst('confetti', h.x, h.y, 18, { speed: 6 }); }; on.tube = () => { s.whoosh(); this.shake = 0.3; this.flip = 0; this.told.tube = 1; this.hush(); this.say('Wrong way up!', '', 'sm hot'); }; on.out2 = (h) => { this.shake = 0.5; this.flip = 1; D.burst(p.x, p.y, 1.1, 34, 9, ['#ffffff', '#a9e6f4', '#dff7fd'], 1.4); burst('confetti', h.x, p.y, 16, { speed: 6 }); }; on.nut = () => { s.nut(p.got); burst('spark', p.x, p.y, 9, { speed: 3, size: 0.4 }); };
    on.mark = (m) => { this.say(`${m} m!`, ['', 'Halfway!', 'Nearly there!'][m / 25 - 1], 'hot'); burst('confetti', -4, m + 1, 26, { speed: 7 }); burst('confetti', 4, m + 1, 26, { speed: 7 }); if (this.fun.sfx.crowd) this.fun.sfx.crowd(1.4); };
    on.splash = (n) => { s.splash(); this.shake = 0.6; this.flip = 1; D.splash(p.x, p.water + 0.3, 1.4); this.ui.ducks.forEach((d, i) => d.classList.toggle('off', i >= n)); this.say(n ? 'Splash!' : 'Last duck!', n === DUCKS ? 'The first few are free' : n ? 'A duck threw you back up' : 'One more and you swim', 'sm'); };
    on.out = () => { s.splash(); this.shake = 0.5; D.splash(p.x, p.water + 0.3, 1.4, 1.15); this.finish(); }; on.bell = () => { s.bell(); this.bellT = 0; this.shake = 0.7; this.slowT = 0.7; this.say('Ding!', '', 'hot'); const a = this.at(0, TOP + 2, 2); fx.confetti(a.x, a.y, a.z, 170); if (this.fun.sfx.crowd) this.fun.sfx.crowd(3); this.finish(); };
  }
  finish() { const p = this.play, R = this.rec; this.mode = 'end'; this.mt = 0; this.pull = null; this.charge = 0; const h = Math.floor(p.best); this.res = this.settle(h, MEDALS, { per: 1.6 }); this.res.time = p.t; if (p.won) { const b = R.time; this.res.fast = !b || p.t < b; if (this.res.fast) { R.time = Math.round(p.t * 10) / 10; this.res.best = !!b; } }
    const D = R[this.slot] && R[this.slot].d === this.day ? R[this.slot] : { d: this.day }; this.res.had = { h: D.h, t: D.t }; if (!(D.h >= h)) D.h = h; if (p.won && !(D.t <= p.t)) D.t = Math.round(p.t * 10) / 10; R[this.slot] = D; this.fun.save();
  }
  results() { const p = this.play, r = this.res; this.result(r, { title: p.won ? 'You rang the bell!' : { silver: 'So close to the bell', bronze: 'High and nearly dry', none: 'Everybody into the pool' }[r.medal] || 'High and dry', big: p.won ? `${p.t.toFixed(1)} s` : `${r.score} m`, small: p.won ? 'to the top' : `of ${TOP} m`, rows: [['Leaps', p.leaps], ['Slides ridden', `${p.rides} of ${p.holds.filter(h => h.k === 'tube').length}`], ['Acorns', `${p.got} of ${p.nuts.length}`], [this.slot === 'day' ? "Your best on today's wall" : "Your best on this wall", this.rec[this.slot].t ? `${this.rec[this.slot].t.toFixed(1)} s` : `${this.rec[this.slot].h} m`], ...(this.rec.time ? [['Fastest ever, any wall', `${this.rec.time.toFixed(1)} s`]] : [])], again: 'Climb again', fmt: (m) => `${m} m` }); }

  // ------------------------------------------------------------------ each frame
  each(dt) {
    const p = this.play; this.mt += dt; dt = Math.min(dt, 0.05);
    if (this.mode === 'in') { if (this.mt > 2.9) this.ui.name.classList.remove('on'); if (this.mt > 3.5) { this.mode = 'run'; this.mt = 0; this.el.classList.remove('in'); if ((this.rec.rounds || 0) < 3) this.hint(K('Hold the mouse, pull back, let go. Or lean with <kbd>A</kbd> <kbd>D</kbd> and hold <kbd>Space</kbd>.', 'Pull back anywhere and let go.')[byHand() ? 1 : 0], 9); } }
    if (this.bot && this.mode === 'run') this.bot(p, dt); this.lean2(dt); let aim = this.pull ? this.dragged(this.pull) : null; if (!aim && this.charge > 0) aim = { dx: Math.sin(this.tilt), dy: Math.cos(this.tilt), q: this.power() }; else if (!aim && this.t - (this.byKeys ?? -9) < 1.2 && p.at) aim = { dx: Math.sin(this.tilt), dy: Math.cos(this.tilt), q: 0.7, soft: true }; if (this.show) aim = this.show; if (!p.can() || this.mode !== 'run') aim = null; if (aim && !this.show) aim = { ...p.assist(aim.dx, aim.dy, aim.q), soft: aim.soft }; this.aim = aim;
    // aiming in mid-air: time holds its breath
    if (this.slowT > 0) this.slowT -= dt; const want = this.slowT > 0 ? 0.22 : aim && !p.at ? 0.16 : 1; this.slow += (want - this.slow) * near(want < 1 ? 30 : 9, dt); this.inVx = p.vx || this.inVx; if (this.mode !== 'in') p.step(dt * this.slow); if (!this.on) return;
    if (this.mode === 'run' && p.leaps > 2 && !this.told.two && !p.at && p.again && p.vy < -3 && !this.told.air) { this.told.air = 1; this.hint(byHand() ? 'Pull again in the air: one more leap!' : 'Once more in mid-air: pull and let go again!', 2.6); }
    if (this.mode === 'run' && !this.told.tube && p.at && (this.rec.rounds || 0) < 6 && this.tipT <= 0) for (const h of p.holds) if (h.k === 'tube' && h.y - p.y > 1 && h.y - p.y < 8) { this.told.tube = 1; this.hint('That slide goes up. Get in its mouth!', 3.2); break; }
    if (this.mode === 'run' && aim && !aim.soft) this.sound.pull(aim.q); this.sound.water(this.mode === 'in' ? 14 : p.y - p.water);
    this.ui.h.textContent = `${Math.floor(p.best)} m`; this.ui.wet.style.height = `${clamp(p.water / TOP * 100, 0, 100)}%`; this.ui.me.style.bottom = `${clamp(p.y / TOP * 100, 0, 97)}%`;
    if (this.mode === 'end' && this.mt > (p.won ? 3 : 2) && !this.showed) { this.showed = true; this.results(); }
    this.draw(dt, aim); this.body(dt * this.slow, aim); this.shake = Math.max(0, this.shake - dt * 1.6);
  }
  draw(dt, aim) {
    const p = this.play, t = this.t, far = this.mode === 'run' ? 19 : 99; for (const h of this.L) { const q = p.holds[h.i], o = h.o; if (!o) continue; if (h.k === 'spring') { h.pop = Math.max(0, (h.pop || 0) - dt * 2.4); o.pad.rotation.z = Math.sin(h.pop * 16) * h.pop * 0.2 * o.s; o.ar.position.y = 0.95 + Math.sin(t * 4) * 0.12; continue; } if (h.k === 'tube') { o.position.y = h.y - 1.5 + Math.abs(Math.sin(t * 5)) * 0.35; o.rotation.y = t * 3; continue; } o.visible = !q.gone && Math.abs(q.y - this.camY) < far; if (!o.visible) continue; o.position.x = q.x; o.position.y = q.y; if (q.hold > 0) { o.position.x += Math.sin(t * 60) * 0.05 * Math.min(1, q.hold); o.position.y -= q.hold * 0.05; } h.pop = Math.max(0, (h.pop || 0) - dt * 4); o.scale.setScalar(1 + Math.sin(h.pop * Math.PI) * 0.35); }
    for (const w of this.holds.wheels || []) w.rotation.z = p.t * w.w; this.nuts.children.forEach((o, i) => { const n = p.nuts[i]; o.visible = !n.got && Math.abs(n.y - this.camY) < far; o.position.set(n.x, n.y + Math.sin(t * 2.4 + i) * 0.12, 1); o.rotation.y = t * 2.2 + i; });
    const W = this.water, y0 = 0.55 - LIFT, y = Math.max(p.water, y0); this.rise += ((this.mode === 'in' ? y0 : y) - this.rise) * near(6, dt); W.position.y = this.rise + Math.sin(t * 1.3) * 0.08; W.side.scale.y = Math.max(0.05, W.position.y + LIFT - 0.3); W.foam(t); W.ducks.forEach((d, i) => { d.visible = i < p.ducks || this.mode === 'in'; const a = t * 0.35 + i * 2.1; d.position.set([-4.8, 3.4, 5.6][i] + Math.sin(a) * 0.9, -0.12 + Math.sin(t * 2 + i) * 0.1, 3.2 + Math.cos(a * 1.3) * 0.9); d.rotation.set(Math.sin(t * 2.1 + i) * 0.09, Math.sin(a) * 1.4 + i, Math.cos(t * 1.7 + i) * 0.09); });
    this.drops.update(dt * this.slow); this.bellT += dt; this.wall.bell.rotation.z = Math.sin(this.bellT * 9) * 0.75 * Math.exp(-this.bellT * 0.9);
    let n = 0; this.ring.visible = false; if (aim) { const h = p.preview(aim.dx, aim.dy, aim.q, this.pts); this.hit = h; const from = (t * 9) % 1; for (let i = 0; i < this.pts.length && n < 60; i += 1) { const a = this.pts[i], s = (1.25 - i / 60) * (aim.soft ? 0.7 : 1) * (0.85 + 0.25 * Math.sin((i - from * 2) * 1.2)); this.m.makeScale(s, s, s).setPosition(a[0], a[1], 1.15); this.dots.setMatrixAt(n++, this.m); } if (h) { this.ring.visible = true; const e = h === BELL ? [BELL.x, BELL.y, 1.7] : [this.pts.length && (h.k === 'slide' || h.k === 'spin') ? this.pts[this.pts.length - 1][0] : h.x, h.k === 'slide' || h.k === 'spin' ? this.pts[this.pts.length - 1][1] : h.y, 1]; this.ring.position.set(e[0], e[1], 1.3); this.ring.scale.setScalar(e[2] * (1 + Math.sin(t * 9) * 0.06)); } } this.dots.count = n; if (n) this.dots.instanceMatrix.needsUpdate = true;
  }
  // you: hanging by your hands and swinging, coiled while you pull, stretched out in flight
  body(dt, aim) {
    const p = this.play, P = this.g.player, ch = P.char, hang = !!p.at, t = this.t; P.obj.visible = !(this.mode === 'end' && !p.won && this.mt > 0.15); if (!ch || !ch.arms) return; if (ch.pose) ch.pose(0, 0, t);
    this.swingV += (-this.swing * 22 - this.swingV * 2.6) * dt; this.swing = clamp(this.swing + this.swingV * dt, -1.1, 1.1); this.flip = Math.max(0, this.flip - dt * 2.1); const want = aim && hang ? [-aim.dx * aim.q, -aim.dy * aim.q] : [0, 0]; for (const i of [0, 1]) this.lean[i] += (want[i] - this.lean[i]) * near(16, dt || 0.016);
    const vz = hang ? 0 : clamp(-p.vx * 0.045, -0.6, 0.6), rz = hang ? this.swing + this.lean[0] * 0.55 : vz + (p.tube ? p.tube.t * 13 * p.tube.h.s : this.flip > 0 ? (1 - (1 - this.flip) ** 2) * Math.PI * 2 * (p.vx > 0 ? -1 : 1) * -1 : 0), tuck = hang ? clamp(this.lean[1] * -0.2 + Math.abs(this.lean[0]) * 0.3 + (aim ? 0.25 * aim.q : 0), 0, 0.6) : 0, len = LONG * (1 - tuck * 0.42), mid = hang ? 0 : LONG * 0.55;
    // (the hands stay on the hold: the feet are a body's length below them, whichever way it swings; in flight it turns about its middle)
    const cx = p.x, cy = p.y - mid, L = hang ? len : LONG * 0.45; const fx = cx + Math.sin(rz) * L, fy = cy - Math.cos(rz) * L; const o = P.obj, v = this.at(fx, fy, 1.02); o.position.copy(v); o.scale.setScalar(SC); o.rotation.order = 'YXZ'; o.rotation.set(0, Math.PI / 2, -rz); o.updateMatrixWorld(true);
    // (its own right is the wall's right: both look at the wall)
    const hy = (hang ? len / SC : 2.0) - 0.03; for (const m of ch.arms) { const one = hang && this.lean[0] * m.s > 0.35; if (!hang && this.flip <= 0 && p.vy < -4) reach(ch, m, m.s * 0.75, 1.75 + 0.1 * Math.sin(t * 16 + m.s), 0.15); else reach(ch, m, m.s * (hang ? 0.13 : 0.24), one ? hy - 0.35 : hy, hang ? 0.3 : 0.12, [0.8, -1, -0.3]); }
    for (const l of ch.legs) { const k = l.s > 0 ? 1 : 0, q = p.tube ? 1.8 : hang ? 0.18 + tuck * 2.2 + Math.max(0, Math.abs(this.swing) * 0.7) * k : this.flip > 0 ? 1.7 : p.vy > 0 ? 0.15 + 0.7 * k : 0.5 + 0.35 * Math.sin(t * 13 + k * 3); l.hip.rotation.x = -q * 0.9; l.knee.rotation.x = q * 1.5; l.hip.rotation.z = l.s * (0.08 + (hang ? 0 : 0.14)); } if (ch.head) ch.head.rotation.x = -0.35;
  }
  camera(dt, c) {
    const p = this.play, tall = innerWidth < innerHeight, y0 = this.mode === 'in' ? 2 : p.y, won = this.mode === 'end' && p.won; this.camY += (y0 + (tall ? 2.4 : 2) - this.camY) * near(p.tube ? 14 : p.at ? 4.5 : 6, dt); const hx = tall && this.aim && this.hit ? this.hit.x : p.x; this.camX += ((p.x + hx) / 2 * (tall ? (hx === p.x ? 0.55 : 0.9) : 0.45) - this.camX) * near(4, dt);   // (an upright phone shows two thirds of the wall: it looks to where you will land)
    let y = Math.max(this.camY, this.rise + 1.6), d = tall ? 20.5 : 12.6; const s = this.shake * this.shake * 1.1, L = this.w.set(this.camX * 0.8, y + 1.1, 0);
    const e = won ? ss(0.2, 2.8, this.mt) : 0, pos = new THREE.Vector3(this.camX - 1.2 + e * 7, y + 0.4 + e * 3, d + e * 9); if (this.mode === 'in') { const k = ss(0.3, 3.3, this.mt), a = 1 - k; pos.lerp(new THREE.Vector3(tall ? -10 : -26, 60 - 20 * k, tall ? 78 : 62), a); L.lerp(new THREE.Vector3(0, 48, 0), a); }
    pos.x += (Math.random() - 0.5) * s; pos.y += (Math.random() - 0.5) * s; c.up.set(0, 1, 0); c.position.copy(pos).applyMatrix4(this.field.matrixWorld); c.lookAt(L.applyMatrix4(this.field.matrixWorld)); if (this.mode === 'in' && this.mt < 0.7) { const q = c.quaternion.clone(), k = ss(0, 0.7, this.mt); c.quaternion.slerpQuaternions(this.cam0.q, q, k); c.position.lerpVectors(this.cam0.p, c.position.clone(), k); }
    this.fov += (((tall ? 56 : 52) + (p.at ? 0 : 3) + (this.slow < 0.6 ? -5 : 0)) - this.fov) * near(5, dt); return this.fov;
  }
}
