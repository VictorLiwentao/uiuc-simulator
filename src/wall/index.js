// Wall runs: walk up to the painted penny on a building, jump in, and you are a paper cut-out running along the
// building's own ledges, with the campus going on around you. play.js has the rules, a level file (lincoln.js) the wall,
// draw.js the paper, sound.js the band. This file is the way in and out, the camera, the words on screen and the result.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { byHand } from '../input.js';
import { bus } from '../bus.js';
import { U } from '../env.js';
import { ACORN, fmtTime } from '../fun/ui.js';
import { WallPlay, P as RULES } from './play.js';
import { LINCOLN } from './lincoln.js';
import { makeAtlas, Quads, Cutout, wordPad } from './draw.js';
import { WallSound } from './sound.js';
import { freeMouse } from '../mouse.js';

const LEVELS = [LINCOLN], FOV = 42, FAR = 14.4, BIG = 1.16, CLIP = 1.75, TREES = 14, TAN = Math.tan(FOV * Math.PI / 360), OUT = 0.45;   // (OUT: how far in front of the wall the paper sits; BIG: you, a little larger than life; CLIP: nothing further out than this is drawn; TREES: how far out from the wall a tree can stand and still reach in to it)
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pop = (t) => { const s = 1.9, u = t - 1; return t >= 1 ? 1 : 1 + (s + 1) * u * u * u + s * u * u; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const JUMP = ['Space', 'KeyW', 'ArrowUp', 'KeyK', 'KeyE'];

const CSS = `
#wall { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; }
#wall.on { display: block; }
#wall .tl { position: absolute; top: calc(18px + var(--sat)); left: calc(20px + var(--sal, 0px)); display: flex; gap: 10px; align-items: center; }
#wall .chip { display: flex; align-items: center; gap: 9px; padding: 7px 16px 7px 9px; border-radius: 999px; background: rgba(12,22,40,.82); font-weight: 800; font-size: calc(19px * var(--s)); font-variant-numeric: tabular-nums; }
#wall .chip i { width: 1.35em; height: 1.35em; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #ffcf9a, #d98a4e 55%, #a8562a); box-shadow: inset 0 0 0 .1em rgba(100,40,10,.45); }
#wall .chip small { font-weight: 700; opacity: .7; font-size: .72em; }
#wall .chip.pop { animation: wallPop .3s; } @keyframes wallPop { 40% { transform: scale(1.14); } }
#wall .time { padding: 7px 16px; }
#wall .say { position: absolute; left: 0; right: 0; margin: 0 auto; width: fit-content; top: calc(16px + var(--sat)); max-width: 52vw; box-sizing: border-box; padding: 9px 24px; border-radius: 16px; background: rgba(12,22,40,.82); text-align: center;
  font-size: calc(21px * var(--s)); line-height: 1.35; font-weight: 800; letter-spacing: .02em; }
#wall .say b { opacity: .38; transition: opacity .15s, color .15s; } #wall .say b.lit { opacity: 1; color: #ffb27a; }
#wall .say.all b { opacity: 1; color: #ffcf5a; } #wall .say.pop { animation: wallPop .35s; }
#wall .tip { position: absolute; left: 0; right: 0; margin: 0 auto; width: fit-content; box-sizing: border-box; bottom: calc(26px + var(--sab)); transform: translateY(8px); padding: 10px 20px; border-radius: 14px; background: #fff6e2; color: #101d36; font-weight: 700; font-size: calc(17px * var(--s)); opacity: 0; transition: opacity .25s, transform .25s; max-width: 88vw; text-align: center; }
#wall .tip.on { opacity: 1; transform: none; }
#wall.touch .tip { bottom: calc(196px + var(--sab)); max-width: 80vw; }
#wall .tip kbd { font-family: var(--ui); font-weight: 800; font-size: .88em; border: 1.5px solid rgba(16,29,54,.45); border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; }
#wall .x { position: absolute; top: calc(18px + var(--sat)); right: calc(20px + var(--sar)); pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); color: #fff6e2; background: rgba(12,22,40,.82); border: 1px solid rgba(255,246,226,.2); border-radius: 999px; padding: 0 18px; min-height: 44px; cursor: pointer; }
#wall .x kbd { font-family: var(--ui); opacity: .65; margin-left: 6px; }
#wall .pad { display: none; }
#wall.touch .pad { display: block; position: absolute; bottom: 0; top: 80px; pointer-events: auto; touch-action: none; } #wall.touch .pl { left: 0; width: 50%; } #wall.touch .pr { right: 0; width: 50%; }
#wall .pad span { position: absolute; bottom: calc(84px + var(--sab)); width: 74px; height: 74px; border-radius: 50%; background: rgba(12,22,40,.5); border: 2px solid rgba(255,246,226,.55); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; }
#wall .pad span.dn { background: rgba(255,95,5,.75); }
#wall .pl span:nth-child(1) { left: 18px; } #wall .pl span:nth-child(2) { left: 104px; } #wall .pr span { right: 24px; width: 88px; height: 88px; }
#wall svg { width: 26px; height: 26px; }
#wall.end .say, #wall.end .tip, #wall.end .x, #wall.end .pad { display: none; }
@media (pointer: coarse) and (max-height: 500px) { #wall .say { top: calc(12px + var(--sat)); padding: 5px 14px; font-size: 15px; max-width: 44vw; } #wall .chip { font-size: 15px; padding: 5px 12px 5px 7px; } #wall .time { padding: 5px 12px; } #wall .tl { gap: 6px; } #wall .tip { font-size: 14px; } #wall.touch .pad span { bottom: calc(26px + var(--sab)); } #wall.touch .tip { bottom: calc(20px + var(--sab)); max-width: 42vw; } }
@media (max-width: 700px) and (orientation: portrait) { #wall .say { top: calc(76px + var(--sat)); max-width: 92vw; font-size: 18px; } }
`;

export class WallRun {
  constructor(fun) {
    this.fun = fun; this.g = fun.g; this.on = false; this.t = 0; this.doors = [];
    for (const L of LEVELS) { const f = this.frame(L); if (f) this.doors.push({ L, ...f }); }
    for (const D of this.doors) this.buildDoor(D);
  }
  // the wall's own axes: x along it (to the right as you face it), y up, z out of it
  frame(L) {
    const r = this.g.buildings.records.find(r => r.id === L.building); if (!r) return null;
    const pick = (f) => r.outer.reduce((b, p) => (f(p) > f(b) ? p : b), r.outer[0]), a = pick(p => p[0] + p[1]), b = pick(p => p[0] - p[1]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, n = new THREE.Vector3(-tz, 0, tx);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), n).setPosition(a[0], 0, a[1]);
    return { m, n, yaw: Math.atan2(-n.x, n.z) };
  }
  at(D, x, y, z = 0, out = new THREE.Vector3()) { return out.set(x, y, z).applyMatrix4(D.m); }
  // the way in: a big copper penny let into the wall
  buildDoor(D) {
    const g = this.g, [x] = D.L.door, grp = new THREE.Group(); grp.name = 'wall-door'; grp.matrixAutoUpdate = false; grp.matrix.copy(D.m).multiply(new THREE.Matrix4().makeTranslation(x, 2.55, 0.09));
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.translate(128, 128);
    const gr = c.createLinearGradient(-90, -110, 90, 110); gr.addColorStop(0, '#ffd3a0'); gr.addColorStop(0.5, '#d98a4e'); gr.addColorStop(1, '#a0522a');
    c.fillStyle = '#fff6e2'; c.beginPath(); c.arc(0, 0, 127, 0, 7); c.fill(); c.fillStyle = '#101d36'; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fill(); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 110, 0, 7); c.fill();
    c.strokeStyle = 'rgba(100,40,10,.5)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 92, 0, 7); c.stroke();
    c.fillStyle = '#6e3215'; c.fillRect(-32, -56, 64, 80); c.beginPath(); c.roundRect(-60, 18, 120, 19, 8); c.fill(); c.fillStyle = '#ffc48e'; c.fillRect(-32, 0, 64, 13);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = this.coin = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    grp.add(m); g.scene.add(grp); grp.updateMatrixWorld(true); D.group = grp;
    const mk = D.mark = this.fun.fx.marker('★', 0.045); mk.visible = false; this.at(D, x, 3.75, 0.5, mk.position); g.scene.add(mk);
    D.spot = this.at(D, x, 0, 1.4);
  }
  rec(L) { const s = this.fun.s; s.walls = s.walls || {}; return s.walls[L.id] || (s.walls[L.id] = {}); }
  prompt(P) {
    if (this.on || this.g.indoors) return null;
    for (const D of this.doors) { const d = Math.hypot(P.x - D.spot.x, P.z - D.spot.z); if (d < 2.6 && P.y < 1.5) return { d: d - 0.2, label: `Jump into the wall: ${D.L.name}`, onInteract: () => this.enter(D) }; }
    return null;
  }

  // ------------------------------------------------------------------ in and out
  enter(D) {
    const g = this.g, fun = this.fun;
    if (this.on) return;
    if (fun.races.run || fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    if (g.player.boarding) g.player.dismount(true); if (g.player.riding) g.player.setBike(false);
    this.on = true; this.D = D; this.L = D.L; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes';
    freeMouse();
    if (g.input.showTouch) g.input.showTouch(false);
    g.hud.root.classList.add('hidden'); D.mark.visible = false;
    if (!this.atlas) this.build(); this.make(D);
    this.play = new WallPlay(D.L); this.wire(); this.reset();
    this.cam0 = { p: g.camera.position.clone(), q: g.camera.quaternion.clone(), fov: g.camera.fov };
    this.mode = 'in'; this.mt = 0; this.cut.take(g.player); this.group.visible = true;
    fun.sfx.secret(); this.sound.level = 0; this.sound.start(); this.burst(D.L.start[0], 1.2, 26, 6);
    this.el.classList.add('on'); this.el.classList.toggle('touch', byHand());
    addEventListener('keydown', this.onKey, true);
    fun.bump('walls'); bus.emit('wall', { level: D.L.id, what: 'start' });
  }
  // The trees in front of the wall: the lens cuts away what is nearer than the wall, which left the tips of their branches
  // hanging in the air. While you are in the wall they are gone altogether (from the moment the lens starts to cut, so none is seen to go).
  trees(off) {
    if (!!off === !!this.bare) return; this.bare = off; const T = this.g.trees, D = this.D, a = this.at(D, 0, 0, 0), t = this.at(D, 1, 0, 0).sub(a), w = this.L.w;
    if (T && T.hide) T.hide(off ? (x, z) => { const dx = x - a.x, dz = z - a.z, u = dx * t.x + dz * t.z, o = dx * D.n.x + dz * D.n.z; return o > -2 && o < TREES && u > -TREES && u < w + TREES; } : null);
  }
  leave() {
    if (!this.on) return; const g = this.g, D = this.D, P = g.player;
    this.on = false; this.trees(false); this.sound.stop(); this.cut.give(); this.group.visible = false; this.el.classList.remove('on', 'end');
    removeEventListener('keydown', this.onKey, true); this.jumpHeld = false; this.pad = 0;
    const s = this.at(D, D.L.door[0], 0, 2.6); P.pos.set(s.x, 0, s.z); P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true; P.facing = D.yaw + Math.PI; P.obj.position.copy(P.pos);
    g.rig.yaw = D.yaw + Math.PI; g.rig.pitch = 0.1; g.rig.hasHead = false; g.rig.setNear(g.rig.near0); g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix();
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true);
    if (g.state === 'chimes') g.state = this.prev || 'play';
    this.burstWorld(P.pos);
  }
  burstWorld(p) { this.fun.fx.burst('confetti', p.x, p.y + 1.2, p.z, 22, { speed: 4, up: 0.8, colors: ['#ff5f05', '#fff6e2', '#13294b'] }); }
  // made the first time you go in, and kept
  build() {
    const g = this.g, st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const el = this.el = document.createElement('div'); el.id = 'wall';
    const ar = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    el.innerHTML = `<div class="tl"><div class="chip pc"><i></i><span>0</span><small>/ 87</small></div><div class="chip time">0:00.0</div></div><div class="tip"></div><div class="say"></div>
      <button class="x">Leave${isTouch ? '' : '<kbd>Esc</kbd>'}</button><div class="pad pl"><span>${ar('M15 5l-7 7 7 7')}</span><span>${ar('M9 5l7 7-7 7')}</span></div><div class="pad pr"><span>Jump</span></div>`;
    document.body.append(el); const q = (s) => el.querySelector(s); this.ui = { pc: q('.pc'), n: q('.pc span'), time: q('.time'), tip: q('.tip'), say: q('.say') };
    q('.x').onclick = () => this.leave();
    // thumbs: the left half of the screen runs (left or right of its middle), the right half jumps
    const pl = q('.pl'), pr = q('.pr'), [bl, brr] = pl.children, bj = pr.children[0]; this.pad = 0; let id = null, jd = null;
    const aim = (e) => { const r = pl.getBoundingClientRect(), mid = 98; this.pad = e.clientX - r.left < mid ? -1 : 1; bl.classList.toggle('dn', this.pad < 0); brr.classList.toggle('dn', this.pad > 0); };
    pl.addEventListener('pointerdown', (e) => { id = e.pointerId; pl.setPointerCapture(id); aim(e); }); pl.addEventListener('pointermove', (e) => { if (e.pointerId === id) aim(e); });
    const off = (e) => { if (e.pointerId !== id) return; id = null; this.pad = 0; bl.classList.remove('dn'); brr.classList.remove('dn'); }; pl.addEventListener('pointerup', off); pl.addEventListener('pointercancel', off);
    pr.addEventListener('pointerdown', (e) => { jd = e.pointerId; pr.setPointerCapture(jd); this.tapped = true; this.jumpHeld = true; bj.classList.add('dn'); });
    const up = (e) => { if (e.pointerId !== jd) return; jd = null; this.jumpHeld = false; bj.classList.remove('dn'); }; pr.addEventListener('pointerup', up); pr.addEventListener('pointercancel', up);
    this.onKey = (e) => {
      if (document.querySelector('.fun-card')) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.leave(); }
      else if (e.code === 'KeyR' && !e.repeat && this.mode === 'run') { e.preventDefault(); this.again(); }
    };
    this.atlas = makeAtlas(LEVELS.flatMap(L => L.phrases.flatMap(f => f.words.map(w => w.s))));
    const px = Math.round(clamp(innerHeight * Math.min(2, devicePixelRatio || 1) * 0.34, 256, 640));
    this.cut = new Cutout(g.renderer, px); this.sound = new WallSound(this.fun.sfx);
    this.group = new THREE.Group(); this.group.name = 'wall-run'; this.group.matrixAutoUpdate = false; this.group.visible = false;
    this.back = new Quads(this.atlas, 700, 60, OUT); this.front = new Quads(this.atlas, 260, 64, OUT); this.group.add(this.back.mesh, this.cut.mesh, this.front.mesh);
    this.cut.mesh.renderOrder = 62; g.scene.add(this.group); this.v = new THREE.Vector3(); this.look = new THREE.Vector3(); this.bits = []; this.grass = new THREE.Color(); this.dark = new THREE.Color(0.006, 0.02, 0.014);
  }
  make(D) { this.group.matrix.copy(D.m); this.group.matrixWorldNeedsUpdate = true; this.group.updateMatrixWorld(true); }
  again() { this.play.reset(); this.reset(); this.mode = 'run'; this.el.classList.remove('end'); this.sound.level = 0; if (!this.sound.on) this.sound.start(); this.fun.sfx.tick(); }
  reset() {
    const p = this.play; this.cx = p.x + 3; this.cy = 5.4; this.gy = 0; this.sq = 0; this.sqv = 0; this.bits.length = 0; this.trail = []; this.note = 0; this.chain = 0; this.chainT = 0; this.phase = 0; this.spin = 0; this.shake = 0; this.show = null; this.flash = 0;
    this.say(0); this.ui.n.textContent = '0'; this.ui.time.textContent = '0:00.0'; this.tip(0);
  }
  say(p) { const f = this.L.phrases[p]; this.sayP = p; this.ui.say.classList.remove('all'); this.ui.say.innerHTML = f.words.map((w, i) => `<b>${(p === 0 && i === 0) || w.s === 'LIBERTY' ? w.s[0] + w.s.slice(1).toLowerCase() : w.s.toLowerCase()}</b>`).join(' '); this.sayW = [...this.ui.say.children]; this.play.words.forEach(w => { if (w.p === p && w.lit) this.sayW[w.i].classList.add('lit'); }); }
  tip(p) { const t = this.L.phrases[p].tip; if (t) this.show1(t[byHand() ? 1 : 0]); }
  show1(html) { this.ui.tip.innerHTML = html; this.ui.tip.classList.add('on'); this.tipT = 5.5; }
  // the word that goes on with the speech has been out of the picture for a while: say which, and which way
  astray(dt) { const n = this.play.next, p = this.play; if (!n || p.back || (p.gust && p.gust.on) || Math.abs(n.px - p.x) < 9) { this.lost = 0; return; } if ((this.lost = (this.lost || 0) + dt) > 3.5) { this.lost = -9; this.show1(`<b>${n.s}</b> is ${n.px < p.x ? 'behind you, to the left' : 'ahead, to the right'}. Touch it to go on.`); } }
  wire() {
    const p = this.play, s = this.sound, on = p.on;
    const got = (n) => { if (p.phrase === n) this.tipT = Math.min(this.tipT, 0.9); };      // (you have done it: the tip can go)
    on.jump = () => { s.jump(); if (p.vx) got(0); this.sqv = 5.5; this.dust(p.x, p.y, 3); };
    on.land = (v) => { s.land(-v); this.sqv = -Math.min(7, 2 - v * 0.32); if (v < -9) this.dust(p.x, p.y, 5); };
    on.fold = () => { s.fold(); got(2); this.flash = 1; this.burst(p.x, p.y + 0.8, 5, 3); }; on.unfold = () => { if (this.mode === 'run') s.unfold(); this.flash = 0.7; this.sqv = 3; };
    on.help = (h) => { this.tipT = Math.min(this.tipT, 0.1); this.fun.sfx.pickup(); this.dust(h.x, 0.1, 6); };
    on.hat = (h) => { if (h.help && p.phrase === 0 && !p.words[0].lit) this.tip(0); s.hat(); got(1); this.sqv = 9; this.burst(h.x, h.y + 1.2, 8, 5); };
    on.bird = (b) => { s.bird(); this.sqv = 6; this.feather(b); }; on.ouch = (b) => { s.ouch(); this.feather(b); this.shake = 0.25; };
    on.crumble = () => s.crumble(); on.gust = () => { s.gust(); this.shake = 0.12; this.tipT = Math.min(this.tipT, 0.2); }; on.fell = () => s.back(); on.drop = () => {};
    on.penny = (c) => { this.chain = this.chainT > 0 ? this.chain + 1 : 0; this.chainT = 0.7; s.penny(this.chain); this.ui.n.textContent = p.got; this.bump(this.ui.pc); for (let i = 0; i < 4; i++) this.bit(c.x, c.y, 'dot', 0.09, i % 2 ? '#ffcf9a' : '#fff6e2', 3, 0.4); };
    on.word = (w) => {
      s.word(this.L.tune[p.words.indexOf(w)]); w.hit = 1; this.burst(w.px, w.py - w.h / 2, 7 + w.s.length, 5, w.hw);
      if (w.p === this.sayP) this.sayW[w.i].classList.add('lit'); if (p.words.every(o => o.p !== w.p || o.lit)) this.line(w.p);
    };
    on.phrase = (n) => { if (this.mode !== 'run') return; this.sound.level = n; const f = () => { if (this.on && this.play.phrase === n) { this.say(n); this.tip(n); } }; setTimeout(f, n ? 800 : 0); };
    on.done = () => this.finish();
  }
  // the whole line is said: a wave runs through its words, and the line above rings gold
  line(n) {
    const W = this.play.words.filter(w => w.p === n), at = this.play; this.bump(this.ui.say); this.ui.say.classList.add('all'); this.shake = 0.12;
    W.forEach((w, i) => setTimeout(() => { if (!this.on || this.play !== at || !w.lit) return; w.hit = 1.5; this.burst(w.px, w.py, 7, 6, w.hw); this.fun.sfx.ring(i); }, 90 + i * 62));
  }
  bump(e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

  // ------------------------------------------------------------------ paper scraps
  bit(x, y, id, size, col, sp, life, up = 0.5) { if (this.bits.length > 220) return; const a = Math.random() * 6.28; this.bits.push({ x, y, id, s: size * (0.6 + Math.random() * 0.8), col, vx: Math.cos(a) * sp * Math.random(), vy: (Math.sin(a) + up) * sp * (0.4 + Math.random() * 0.6), a, w: (Math.random() - 0.5) * 14, t: 0, life: life * (0.7 + Math.random() * 0.6), g: id === 'puff' ? -0.5 : 7 }); }
  burst(x, y, n, sp, wide = 0) { const c = ['#ff5f05', '#fff6e2', '#ffb27a', '#13294b']; for (let i = 0; i < n; i++) this.bit(x + (Math.random() * 2 - 1) * wide, y, 'dot', 0.17, c[i % 4], sp, 0.8); }
  dust(x, y, n) { for (let i = 0; i < n; i++) this.bit(x + (Math.random() - 0.5) * 0.5, y + 0.1, 'puff', 0.42, '#ffffff', 1.3, 0.35, 0.2); }
  feather(b) { for (let i = 0; i < 9; i++) this.bit(b.x, b.y + 0.4, 'dot', 0.15, i % 2 ? '#9fb0c8' : '#7f8ea6', 4, 0.9); }

  // ------------------------------------------------------------------ the end
  finish() {
    const p = this.play, L = this.L, R = this.rec(L), fun = this.fun;
    const t = p.clock, m = L.medals, medal = t <= m[0] ? 'gold' : t <= m[1] ? 'silver' : t <= m[2] ? 'bronze' : 'none', all = p.said === p.words.length, full = p.got === p.pennies.length;
    this.mode = 'end'; this.mt = 0; this.el.classList.add('end'); this.sound.stop(); fun.sfx.fanfare('gold'); this.burst(L.finish.x, L.finish.y, 60, 11);
    const best = !R.time || t < R.time, old = R.time, first = !R.done, order = ['none', 'bronze', 'silver', 'gold'];
    let pts = 15; if (first) pts += 100; if (order.indexOf(medal) > order.indexOf(R.medal || 'none')) pts += { gold: 120, silver: 70, bronze: 40, none: 0 }[medal]; if (full && !R.full) pts += 150; if (all && !R.all) pts += 60;
    R.done = true; if (best) R.time = +t.toFixed(2); if (order.indexOf(medal) > order.indexOf(R.medal || 'none')) R.medal = medal; R.full = R.full || full; R.all = R.all || all; R.pennies = Math.max(R.pennies || 0, p.got); fun.save();
    bus.emit('wall', { level: L.id, what: 'done', t: R.time });
    this.result = { t, medal, all, full, best: best && old, pts, words: p.said };
  }
  card() {
    const p = this.play, r = this.result, L = this.L, m = L.medals, next = r.medal === 'gold' ? null : r.medal === 'silver' ? ['Gold', m[0]] : r.medal === 'bronze' ? ['Silver', m[1]] : ['Bronze', m[2]];
    const head = r.full ? 'Four score and seven!' : r.all ? 'Well said!' : 'You made it!';
    this.fun.ui.card(`<div class="k">${L.place}</div><h2>${head}</h2>
      ${r.medal === 'none' ? '' : `<div class="medal" style="background:${{ gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }[r.medal]}">${r.medal[0].toUpperCase()}</div>`}
      <div class="big">${fmtTime(r.t)}</div>${r.best ? '<div class="nb">Best time</div>' : ''}
      <div class="rows"><div><span>Pennies</span><b>${p.got} of ${p.pennies.length}</b></div><div><span>Words</span><b>${r.words} of ${p.words.length}</b></div>${next ? `<div><span>${next[0]} medal</span><b>under ${fmtTime(next[1]).replace(/\.00$/, '')}</b></div>` : ''}</div><div class="rew">${ACORN}+${r.pts}</div>`,
    [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.again() }, ...this.fun.games.onward('wall', () => this.leave()), { label: 'Leave', key: 'Esc', code: 'Escape', fn: () => this.leave() }]);
    setTimeout(() => this.fun.award(r.pts, L.name, { noFx: true }), 400);
  }

  // ------------------------------------------------------------------ each frame
  input() {
    const I = this.g.input, k = I.keys, has = (...c) => c.some(x => k.has(x));
    let x = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0) + this.pad, y = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    const press = JUMP.some(c => I.wasPressed(c)) || this.tapped; this.tapped = false;
    return { x: clamp(x, -1, 1), y, press, jump: has(...JUMP) || this.jumpHeld, down: has('KeyS', 'ArrowDown') };
  }
  update(dt) {
    this.t += dt; const g = this.g;
    if (!this.on) {
      const P = g.player.pos;
      for (const D of this.doors) { const d = Math.hypot(P.x - D.spot.x, P.z - D.spot.z); D.mark.visible = d < 120 && g.state === 'play' && !g.indoors; if (D.mark.visible) this.at(D, D.L.door[0], 3.75 + Math.abs(Math.sin(this.t * 2.6)) * 0.14, 0.5, D.mark.position); }
      return;
    }
    const p = this.play; this.mt += dt;
    if (this.mode === 'in' && this.mt > 0.85) { this.mode = 'run'; this.mt = 0; }
    const inp = this.bot ? this.bot() : this.input();
    if (this.mode === 'in') { inp.press = inp.jump = false; inp.x = 0; }
    p.step(dt, this.mode === 'end' ? { x: 0, y: 0, press: false, jump: false, down: false } : inp);
    this.chainT -= dt; this.flash = Math.max(0, this.flash - dt * 6); this.shake = Math.max(0, this.shake - dt);
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.ui.tip.classList.remove('on');
    if (this.mode === 'run') { this.astray(dt); const s = p.clock, m = Math.floor(s / 60); this.ui.time.textContent = `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; this.sound.update(p.phrase > 3 ? 1.07 : 1); }
    if (this.mode === 'end') {                       // the whole speech once more, word by word, over the whole wall
      const n = Math.floor((this.mt - 1.1) / 0.105);
      while (this.note <= n && this.note < p.words.length) { const w = p.words[this.note]; w.lit = true; w.up = true; w.k = 1; w.st = 0; w.fy = 0; w.hit = 1.6; this.sound.word(this.L.tune[this.note]); this.note++; }
      if (this.mt > 5.4 && !this.show) { this.show = true; this.card(); }
    }
    this.camera(dt); this.draw(dt);
  }
  camera(dt) {
    const g = this.g, p = this.play, c = g.camera, D = this.D, asp = c.aspect, L = this.L;
    const tall = asp < 0.8; let dist = Math.max(FAR, (tall ? 4.7 : 5.4) / (TAN * asp)); const riding = p.gust && p.gust.on, half = dist * TAN;
    // across: a little ahead of you. Up: it waits until you land (or leave the middle), so jumps don't rock the picture
    const ahead = riding ? -5 : clamp(p.vx / RULES.run, -1, 1) * Math.min(3, half * asp * 0.3);
    this.lead = (this.lead || 0) + (ahead - (this.lead || 0)) * (1 - Math.exp(-dt * (riding ? 3 : 2.2)));
    const tx = p.x + this.lead; this.cx += (tx - this.cx) * (1 - Math.exp(-dt * 9));
    if (p.ground || p.back) this.gy = p.y; else if (p.y > this.gy + half * 0.42) this.gy = p.y - half * 0.42; else if (p.y < this.gy) this.gy = p.y;
    this.cy += (this.gy + half * (tall ? 0.1 : 0.3) - this.cy) * (1 - Math.exp(-dt * 5));
    let x = this.cx, y = Math.max(half * (tall && byHand() ? 0.52 : 0.84), this.cy), d = dist, skew = clamp(this.lead, -3, 3) * -0.32;
    if (this.mode === 'end') { const k = ss(0.4, 2.6, this.mt), far = Math.max(L.w * 0.56 / (TAN * asp), 15 / TAN); x += (L.w / 2 - x) * k; d = dist + (far - dist) * k; y += (far * TAN * 0.985 - y) * k; skew *= 1 - k; }
    x = this.mode === 'end' ? x : clamp(x, Math.min(half * asp * 0.8, L.w / 2), Math.max(L.w - half * asp * 0.8, L.w / 2));
    const sh = this.shake > 0 ? this.shake * 0.5 : 0, pos = this.at(D, x + skew + (Math.random() - 0.5) * sh, y + (Math.random() - 0.5) * sh, d + OUT, this.v), look = this.at(D, x, y, OUT, this.look);
    let fov = FOV;
    if (this.mode === 'in') { const k = ss(0, 0.85, this.mt), c0 = this.cam0; pos.lerpVectors(c0.p, pos.clone(), k); c.position.copy(pos); c.lookAt(look); c.quaternion.slerpQuaternions(c0.q, c.quaternion.clone(), k); fov = c0.fov + (FOV - c0.fov) * k; }
    else { c.position.copy(pos); c.lookAt(look); }
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    // the elms and everyone in front of the wall are nearer than the near plane: nothing hides the run
    if (this.mode !== 'in' || this.mt > 0.85 * 0.75) this.trees(true);
    const R = g.rig; (R._nearAt || (R._nearAt = new THREE.Vector3())).copy(c.position); R.setNear(this.mode === 'in' ? R.near0 + (d - CLIP) * ss(0.75, 1, this.mt / 0.85) : d - CLIP);
    this.vb = y - d * TAN; this.v3 = x; this.vh = d * TAN; this.vw = this.vh * asp;
  }
  draw(dt) {
    const p = this.play, B = this.back, F = this.front, t = this.t, ph = p.phrase, gust = p.gust && p.gust.on; B.begin(); F.begin();
    const see = (x, r) => Math.abs(x - this.v3) < this.vw + r;
    // ---- wind from the open windows
    for (const w of p.winds) {
      if (w.p > ph || !see((w.x0 + w.x1) / 2, 3)) continue; const wd = w.x1 - w.x0, h = w.y1 - w.y0;
      B.put('glow', (w.x0 + w.x1) / 2, w.y0 + 0.6, wd * 1.2, 1.5, '#bfe6ff', 0.3);
      for (let i = 0; i < 9; i++) { const k = (t * (0.5 + (i % 3) * 0.13) + i * 0.377) % 1, x = w.x0 + wd * (0.1 + 0.8 * ((i * 0.618) % 1)) + Math.sin(k * 5 + i) * 0.16; B.put('streak', x, w.y0 + k * h, 0.2, 2.1, '#eaf7ff', 0.75 * Math.sin(k * Math.PI)); }
      for (let i = 0; i < 4; i++) { const k = (t * 0.42 + i * 0.25) % 1; B.put('dot', (w.x0 + w.x1) / 2 + Math.sin(k * 9 + i * 2) * wd * 0.33, w.y0 + k * h, 0.24, 0.18, '#fff6e2', Math.sin(k * Math.PI), t * 3 + i); }
    }
    // ---- the beam between two words that balance
    for (const w of p.words) if (w.pair && w.up && w.x0 < w.pair.x0 && see(w.px, 8)) {
      const o = w.pair, mx = (w.x0 + o.x0) / 2, my = (w.y0 + o.y0) / 2 - 1.35, ax = w.px, ay = w.py - 1.25, bx = o.px, by = o.py - 1.25, k = Math.min(w.k, o.k);
      B.put('dot', (ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) + 0.4, 0.34, '#101d36', k, Math.atan2(by - ay, bx - ax)); B.put('dot', (ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) + 0.24, 0.16, '#fff6e2', k, Math.atan2(by - ay, bx - ax));
      B.put('fulcrum', mx, my - 0.42, 1.2, 1.1, '#ffffff', k);
    }
    // ---- the next word calls: light behind it, a little hop now and then
    const N = this.mode === 'run' && !gust ? p.next : null; this.calls = N && !p.back ? (this.calls || 0) + dt : 0;
    if (N && N.k >= 1 && see(N.px, N.hw + 1)) { const a = Math.min(1, this.calls * 0.8) * (0.34 + 0.12 * Math.sin(t * 4)); B.put('glow', N.px, N.py - N.h / 2, N.hw * 2 + 3.4, N.h + 3, '#ffd27a', a); }
    // ---- the way to the hat that has come to fetch you: a run of sparks along the grass
    const H = p.help; if (H && !H.off) { const d = H.x - p.x, m = Math.min(26, Math.floor(Math.abs(d) / 0.9)); for (let i = 1; i <= m; i++) { const k = (t * 1.6 - i * 0.13) % 1, u = k < 0 ? k + 1 : k, o = 0.35 + 0.65 * Math.max(0, 1 - u * 3); B.put('dot', p.x + Math.sign(d) * i * 0.9, 0.42 + Math.max(0, 0.3 - Math.abs(u - 0.15)) * 0.9, 0.24, 0.24, '#ffcf5a', o * H.k, Math.PI / 4); } B.put('rays', H.x, 1, 5.6 * H.k, 5.6 * H.k, '#ffe08a', 0.55, t * 0.6); }
    // ---- the words
    for (const w of p.words) {
      if (!w.up || w.k <= 0 || !see(w.px, w.hw + 1)) continue;
      w.hit = Math.max(0, (w.hit || 0) - dt * 3.2);
      const id = 'w:' + w.s, [ex, eb, et] = wordPad(w.h), on = p.ground === w, k = pop(w.k) * (1 + 0.12 * Math.sin(Math.min(1, w.hit) * Math.PI)), warn = w.st === 1 ? Math.sin(t * 70) * 0.05 : 0;
      const W = (w.hw * 2 + ex * 2) * k, H = (w.h + eb + et) * k, x = w.px + warn, y = w.py - (w.h + eb - et) / 2 - (on ? 0.05 : 0) - (w.fy || 0) + (w === N && !on && this.calls > 1.5 ? Math.max(0, Math.sin(t * 3.4)) ** 6 * 0.3 : 0), o = w.st === 2 ? Math.max(0, 1 - (w.fy || 0) / 5) : 1, a = w.st === 2 ? (w.fy || 0) * 0.05 * (w.i % 2 ? 1 : -1) : 0;
      B.put(id, x + 0.13, y - 0.17, W, H, '#000000', 0.34 * o, a);
      B.put(id, x, y, W, H, w.lit ? (w.hit > 0.55 ? '#ffd84a' : '#ff8a3c') : w.falls ? '#bfe6ff' : '#fff6e2', o, a);
    }
    // ---- pennies
    const pp = gust ? ph + 1 : ph;
    for (let i = 0; i < p.pennies.length; i++) { const c = p.pennies[i]; if (c.got || c.p > pp || !see(c.x, 1)) continue; const s = Math.cos(t * 3.4 + i * 0.35), w = 0.62 * Math.max(0.16, Math.abs(s)); B.put('penny', c.x + 0.07, c.y - 0.09, w, 0.62, '#000000', 0.3); B.put('penny', c.x, c.y, w, 0.62, s < 0 ? '#ffd9b8' : '#ffffff'); }
    // ---- hats and pigeons
    for (const h of p.hats) { if (h.p > ph || !see(h.x, 2)) continue; const hk = h.help ? pop(h.k) : 1, q = h.sq > 0 ? Math.sin(h.sq * 16) * h.sq * 0.35 : Math.sin(t * 3) * 0.025, hh = 1.5 * (1 - q) * hk, ww = 1.74 * (1 + q * 0.7) * (0.6 + 0.4 * hk); if (hk <= 0.02) continue; B.put('hat', h.x + 0.12, h.y + hh / 2 - 0.2, ww, hh, '#000000', 0.32); B.put('hat', h.x, h.y + hh / 2 - 0.08, ww, hh); }
    for (const b of p.birds) {
      if (b.p > ph) continue; let x = b.x, y = b.y + 0.52, id = 'bird' + (Math.floor(t * 7) % 2), d = b.dir, o = 1;
      if (b.off > 0) { const u = 6 - b.off; if (u > 2) { if (b.off > 0.4) continue; o = 1 - b.off / 0.4; } else { x = b.fx + d * u * 5; y = b.fy + 0.52 + u * 3.4 + u * u; id = 'bird' + (2 + Math.floor(t * 14) % 2); o = 1 - ss(1.4, 2, u); } }
      if (see(x, 1)) { B.put(id, x + 0.1, y - 0.12, d * 1.2, 1.06, '#000000', 0.3 * o); B.put(id, x, y, d * 1.2, 1.06, '#ffffff', o); }
    }
    // ---- the way out
    if (ph === this.L.phrases.length - 1 && !p.done) { const E = this.L.finish, r = E.r * (1 + Math.sin(t * 4) * 0.04); B.put('rays', E.x, E.y, r * 5, r * 5, '#ffe08a', 0.75, t * 0.5); B.put('gold', E.x + 0.12, E.y - 0.15, r * 2, r * 2, '#000000', 0.3); B.put('gold', E.x, E.y, r * 2 * Math.max(0.3, Math.abs(Math.cos(t * 1.1))), r * 2); }
    // ---- the next word is out of the picture: it waits at the edge on that side
    if (N && this.calls > 0.6 && Math.abs(N.px - this.v3) > this.vw + N.hw * 0.4) {
      const s = Math.sign(N.px - this.v3), k = pop(Math.min(1, (this.edge = (this.edge || 0) + dt * 4))), [ex, eb, et] = wordPad(N.h), u = Math.min(this.vh / 6.4, this.vw * 0.62 / ((N.hw * 2 + ex * 2) * 0.62 + 1.25)), W = (N.hw * 2 + ex * 2) * 0.62 * u * k, H1 = (N.h + eb + et) * 0.62 * u * k, x = this.v3 + s * (this.vw - W / 2 - 1.25 * u + Math.sin(t * 5) * 0.12); let y = clamp(N.py - N.h / 2, this.vb + this.vh * 0.5, this.vb + this.vh * 1.5); if (Math.abs(x - p.x) < W / 2 + 0.9 && y < p.y + 3.2 && y > p.y - 0.8) y = p.y + 3.2;      // (never over you)
      F.put('w:' + N.s, x + 0.1, y - 0.13, W, H1, '#000000', 0.34); F.put('w:' + N.s, x, y, W, H1, '#ffd84a'); F.put('fulcrum', x + s * (W / 2 + 0.45 * u), y, 0.85 * u * k, 0.78 * u * k, '#ffffff', 1, -s * Math.PI / 2);
    } else this.edge = 0;
    // ---- you: the cut-out, or the plane
    this.sqv += (-this.sq * 260 - this.sqv * 17) * dt; this.sq += this.sqv * dt; const sq = clamp(this.sq, -0.32, 0.32), folded = p.fold > 0 || (p.back && p.back.t < 0.5);
    const ang = Math.atan2(p.vy, Math.abs(p.vx) + 0.01), M = this.cut.mesh, hide = this.mode === 'end' && this.mt > 0.25; this.phase += Math.abs(p.vx) * dt / 2.3 * Math.PI * 2;
    if (folded) {
      if (!hide) { const w = 2.3 * (1 + this.flash * 0.25), a = clamp(ang, -0.5, 0.7) * p.dir; B.put('plane', p.x + 0.14, p.y + 0.66, w * p.dir, 1.26, '#000000', 0.3, a); F.put('plane', p.x, p.y + 0.8, w * p.dir, 1.26, '#ffffff', 1, a); }
      this.trail.push({ x: p.x - p.dir * 0.8, y: p.y + 0.85, t: 0 }); if (this.trail.length > 26) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i > 0; i--) { const a = this.trail[i], b = this.trail[i - 1]; a.t += dt; const o = 0.6 * (1 - a.t / 0.42), l = Math.hypot(a.x - b.x, a.y - b.y); if (o > 0 && l < 2) B.put('dot', (a.x + b.x) / 2, (a.y + b.y) / 2, l + 0.02, 0.07, '#fff6e2', o, Math.atan2(a.y - b.y, a.x - b.x)); }
    while (this.trail.length && this.trail[0].t > 0.42) this.trail.shift(); if (this.trail.length) this.trail[0].t += dt;
    M.visible = !folded && !hide;
    if (M.visible) {
      const s01 = Math.min(2, Math.abs(p.vx) < 3 ? Math.abs(p.vx) / 3 : 1 + (Math.abs(p.vx) - 3) / 4), air = p.ground ? 0 : 1, blink = p.safe > 0 && p.stun <= 0 && Math.sin(t * 40) > 0.3;
      this.cut.draw(dt, this.at(this.D, p.x, p.y, OUT, this.v), p.dir, (ch) => ch.pose(this.phase, s01, t, air, 0, Math.max(0, -sq * 2), clamp(p.vx * p.dir * 0.012, 0, 0.12)));
      this.cut.place(p.x, p.y, OUT, (1 - sq * 0.6) * BIG, (1 + sq) * BIG, p.stun > 0 ? Math.sin(t * 30) * 0.12 : clamp(-p.vx * 0.006, -0.06, 0.06)); this.cut.mesh.material.uniforms.flash.value = Math.max(this.flash * 0.8, blink ? 0.5 : 0);
    }
    // ---- a strip of paper lawn along the foot of the wall (nothing nearer than the wall is drawn, so the picture would end there)
    if (this.vb < 0.3) {
      const n = Math.min(1, (U.uNight.value || 0) * 1.1), tw = 1.5, x0 = Math.floor((this.v3 - this.vw * 1.1) / tw) * tw, m = Math.ceil(this.vw * 2.3 / tw) + 1;
      for (let k = 0; k < 3; k++) {                    // three rows of blades, each nearer and darker than the last
        const top = 0.16 - k * 0.42, f = 1 - k * 0.24, col = '#' + this.grass.setRGB(0.05 * f, 0.098 * f, 0.022 * f).lerp(this.dark, n).getHexString();
        for (let i = 0; i < m; i++) F.put('lawn', x0 + (i + 0.5 - k * 0.37) * tw, top, tw * 1.03, 0.5, col); F.put('dot', this.v3, top - 8.2, this.vw * 2.4, 16, col);
      }
    }
    // ---- scraps
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.t += dt; if (b.t > b.life) { this.bits.splice(i, 1); continue; } b.vy -= b.g * dt; b.vx *= 1 - 1.6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const k = 1 - b.t / b.life; F.put(b.id, b.x, b.y, b.s * (b.id === 'puff' ? 1.4 - k * 0.5 : 1), b.s * (b.id === 'dot' ? 0.7 : 1), b.col, Math.min(1, k * 2.4), b.a); }
    if (gust) for (let i = 0; i < 12; i++) { const k = (t * (1.1 + (i % 4) * 0.2) + i * 0.29) % 1; F.put('streak', this.v3 + this.vw - k * this.vw * 2.2, p.gust.lo + ((i * 0.618) % 1) * (p.gust.hi - p.gust.lo + 1), 0.16, 5, '#ffffff', 0.55 * Math.sin(k * Math.PI), Math.PI / 2); }
    B.end(); F.end();
  }
}

