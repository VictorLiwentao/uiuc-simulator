// The Long Lane: you are the ball. track.js is where it runs, play.js the rules, draw.js the lane and the pins, sound.js what
// you hear. This file is the way in and out, the camera, the hands, the words on the screen and the result.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { byHand } from '../input.js';
import { bus } from '../bus.js';
import { ACORN } from '../fun/ui.js';
import { LEN, RAMP, LAND, IN, HALF, air, at, frame, wide } from './track.js';
import { LanePlay, FRAMES, MEDALS, P as RULES, total, aim } from './play.js';
import { makeLane, makePins, makeBall, makeArrows, makeFence } from './draw.js';
import { LaneSound } from './sound.js';

export const SPOT = { x: 5.5, z: -159, yaw: 0 };   // below the Union's south terrace
const ORDER = ['none', 'bronze', 'silver', 'gold'], clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (k, dt) => 1 - Math.exp(-k * dt);
const CSS = `
#lane { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; } #lane.on { display: block; }
#lane .grab { position: absolute; inset: 0; touch-action: none; } #lane.touch .grab { pointer-events: auto; }
#lane .top { position: absolute; top: calc(16px + var(--sat)); left: calc(20px + var(--sal, 0px)); display: flex; align-items: stretch; gap: 10px; }
#lane .sum { background: rgba(12,22,40,.84); border-radius: 18px; padding: 6px 20px 8px; min-width: 74px; text-align: center; font-variant-numeric: tabular-nums; } #lane .sum span { display: block; font-size: calc(12.5px * var(--s)); font-weight: 700; opacity: .72; } #lane .sum b { font-size: calc(34px * var(--s)); font-weight: 900; line-height: 1.05; }
#lane .fr { display: flex; gap: 4px; align-items: stretch; background: rgba(12,22,40,.84); border-radius: 18px; padding: 8px; } #lane .fr i { font-style: normal; width: calc(38px * var(--s)); display: flex; align-items: center; justify-content: center; border-radius: 10px; background: rgba(255,246,226,.1); font-size: calc(21px * var(--s)); font-weight: 900; font-variant-numeric: tabular-nums; }
#lane .fr i.now { box-shadow: inset 0 0 0 2.5px #ffcf5a; } #lane .fr i.x { background: #ff5f05; color: #fff; } #lane .fr i.pop { animation: lanePop .4s; } @keyframes lanePop { 35% { transform: scale(1.45); } }
#lane .x0 { position: absolute; top: calc(18px + var(--sat)); right: calc(20px + var(--sar)); pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); color: #fff6e2; background: rgba(12,22,40,.84); border: 1px solid rgba(255,246,226,.2); border-radius: 999px; padding: 0 18px; min-height: 44px; cursor: pointer; }
#lane kbd { font-family: var(--ui); font-weight: 800; font-size: .86em; border: 1.5px solid currentColor; border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; margin: 0 2px; }
#lane .shout { position: absolute; left: 0; right: 0; top: 23%; text-align: center; font-size: calc(78px * var(--s)); font-weight: 900; line-height: 1; opacity: 0; color: #fff6e2; text-shadow: 0 4px 0 #13294b, 0 0 30px rgba(12,22,40,.75); } #lane .shout small { display: block; font-size: .32em; font-weight: 800; color: #ffcf5a; margin-top: 8px; text-shadow: 0 2px 0 #13294b, 0 0 14px rgba(12,22,40,.8); }
#lane .shout.go { animation: laneShout 1.25s ease-out; } #lane .shout.sm { font-size: calc(46px * var(--s)); } #lane .shout.hot { color: #ffcf5a; } @keyframes laneShout { 0% { opacity: 0; transform: scale(.5) rotate(-4deg); } 14% { opacity: 1; transform: scale(1.12) rotate(-2deg); } 24% { transform: scale(1) rotate(-2deg); } 74% { opacity: 1; transform: scale(1) rotate(-2deg); } 100% { opacity: 0; transform: translateY(-34px) rotate(-2deg); } }
#lane .name { position: absolute; left: 0; right: 0; top: 30%; text-align: center; opacity: 0; transition: opacity .4s; text-shadow: 0 3px 24px rgba(0,0,0,.6); } #lane .name.on { opacity: 1; } #lane .name b { display: block; font-size: calc(64px * var(--s)); font-weight: 900; letter-spacing: -.01em; } #lane .name span { font-size: calc(19px * var(--s)); font-weight: 700; }
#lane .tip { position: absolute; left: 50%; bottom: calc(34px + var(--sab)); transform: translate(-50%, 10px); padding: 13px 24px; border-radius: 16px; background: #fff6e2; color: #101d36; font-weight: 750; font-size: calc(18px * var(--s)); max-width: 86vw; text-align: center; opacity: 0; transition: opacity .25s, transform .25s; } #lane .tip.on { opacity: 1; transform: translate(-50%, 0); }
#lane.end .top, #lane.end .x0, #lane.end .tip, #lane.in .top, #lane.in .tip { opacity: 0; visibility: hidden; }
@media (max-height: 500px) { #lane .top { top: calc(8px + var(--sat)); gap: 6px; } #lane .sum { padding: 3px 14px 4px; min-width: 54px; border-radius: 14px; } #lane .sum b { font-size: 23px; } #lane .sum span { font-size: 11px; } #lane .fr { padding: 6px; border-radius: 14px; } #lane .fr i { width: 27px; font-size: 16px; border-radius: 8px; } #lane .x0 { top: calc(8px + var(--sat)); } #lane .shout { font-size: 50px; } #lane .shout.sm { font-size: 34px; } #lane .name b { font-size: 46px; } #lane .tip { bottom: calc(14px + var(--sab)); padding: 9px 18px; font-size: 15.5px; } }
@media (orientation: portrait) and (max-width: 700px) { #lane .top { left: 10px; right: 10px; top: calc(62px + var(--sat)); gap: 6px; } #lane .fr { flex: 1; gap: 3px; padding: 6px; } #lane .fr i { flex: 1; width: auto; font-size: 15px; border-radius: 7px; } #lane .sum { padding: 4px 12px; min-width: 50px; } #lane .sum b { font-size: 22px; } #lane .x0 { top: calc(10px + var(--sat)); right: 12px; } #lane .shout { font-size: 52px; top: 20%; } #lane .shout.sm { font-size: 36px; } #lane .name b { font-size: 46px; } #lane .tip { bottom: calc(60px + var(--sab)); width: max-content; } }
`;
const RUN = ['', 'Strike!', 'Double!', 'Turkey!', 'Four in a row!', 'Five in a row!', 'Six in a row!', 'Seven in a row!', 'Eight in a row!', 'Nine in a row!', 'All ten!'];

export class LongLane {
  constructor(fun) {
    this.fun = fun; this.g = fun.g; this.on = false; this.t = 0; this.mood = 'band'; this.aim = aim; const g = this.g;   // (mood: the music it asks for, music.js; aim: for the checks' robot)
    this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.a = [0, 0, 0]; this.F = { p: [0, 0, 0], t: [0, 0, 0], n: [0, 0, 0], r: [0, 0, 0] };
    const mk = this.mark = fun.fx.marker('★', 0.045); mk.visible = false; mk.position.set(SPOT.x, 3.2, SPOT.z); g.scene.add(mk);
    // the way in: a ball as tall as you on the grass below the terrace, looking for company
    const d = this.door = new THREE.Group(); d.name = 'lane-door'; d.position.set(SPOT.x, 0, SPOT.z); g.scene.add(d); this.built = false;
  }
  get rec() { const s = this.fun.s; return s.lane || (s.lane = {}); }
  prompt(P) { if (this.on || this.g.indoors || P.y > 1.5) return null; const d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z); return d < 4 ? { d: Math.max(0.6, d - 1.2), label: 'Be the ball: The Long Lane', onInteract: () => this.enter() } : null; }

  // ------------------------------------------------------------------ in and out
  enter() {
    const g = this.g, fun = this.fun; if (this.on) return; if (fun.races.run || fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    if (g.player.boarding) g.player.dismount(true); if (g.player.riding) g.player.setBike(false);
    this.on = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes'; if (document.pointerLockElement) document.exitPointerLock(); if (g.input.showTouch) g.input.showTouch(false); g.hud.root.classList.add('hidden'); this.mark.visible = false;
    if (!this.field) this.build(); this.field.visible = true; this.door.visible = false; this.seen = g.player.obj.visible; g.player.obj.visible = false;
    this.cam0 = { p: g.camera.position.clone(), q: g.camera.quaternion.clone(), fov: g.camera.fov };
    fun.fx.burst('spark', g.player.pos.x, 1.2, g.player.pos.z, 26, { speed: 4 }); this.el.classList.add('on'); this.el.classList.toggle('touch', byHand());
    addEventListener('keydown', this.onKey, true); addEventListener('keyup', this.offKey, true); addEventListener('blur', this.letGo); this.letGo();
    this.play = new LanePlay(); this.wire(); this.begin(true); fun.sfx.secret(); fun.bump('lane');
  }
  begin(first) {
    this.play.reset(); this.mode = 'in'; this.mt = first ? 0 : 1.9; this.lastS = 0; this.slow = 1; this.slowT = 0; this.shake = 0; this.turn = new THREE.Quaternion(); this.camS = -4; this.camU = 0; this.camH = 3; this.fov = 60; this.tipT = 0; this.said = {}; this.roll0 = 0; this.showed = false; this.unroll = first ? 0 : 1; this.flash = 0; this.squash = 0; this.squashV = 0; this.last = 0; this.trail = 0;
    this.lane.show(this.unroll); this.el.classList.add('in'); this.el.classList.remove('end'); this.ui.name.classList.add('on'); this.boxes(); this.sound.start(); bus.emit('lane', { phase: 'start' });
  }
  leave() {
    if (!this.on) return; const g = this.g, P = g.player; this.on = false; this.sound.stop(); this.field.visible = false; this.door.visible = true; this.el.classList.remove('on', 'end', 'in'); removeEventListener('keydown', this.onKey, true); removeEventListener('keyup', this.offKey, true); removeEventListener('blur', this.letGo); this.letGo(); if (this.card) { this.card.close(); this.card = null; }
    P.obj.visible = this.seen !== false; P.pos.set(SPOT.x, 0, SPOT.z + 4); P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true; P.facing = SPOT.yaw; P.obj.position.copy(P.pos); g.rig.yaw = SPOT.yaw; g.rig.pitch = 0.1; g.rig.hasHead = false; g.rig.setNear(g.rig.near0); g.camera.up.set(0, 1, 0); g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix();
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true); if (g.state === 'chimes') g.state = this.prev || 'play';
  }
  build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const el = this.el = document.createElement('div'); el.id = 'lane';
    el.innerHTML = `<div class="grab"></div><div class="top"><div class="sum"><span>Score</span><b>0</b></div><div class="fr">${'<i></i>'.repeat(10)}</div></div><button class="x0">Leave${isTouch ? '' : ' <kbd>Esc</kbd>'}</button><div class="name"><b>The Long Lane</b><span>One roll. Ten racks. You are the ball.</span></div><div class="shout"></div><div class="tip"></div>`;
    document.body.append(el); const q = (s) => el.querySelector(s); this.ui = { sum: q('.sum b'), fr: [...el.querySelectorAll('.fr i')], shout: q('.shout'), tip: q('.tip'), name: q('.name') }; q('.x0').onclick = () => this.leave(); this.hands(q('.grab')); this.sound = new LaneSound(this.fun.sfx);
    const F = this.field = new THREE.Group(); F.name = 'lane-field'; this.lane = makeLane(); this.pins = makePins(100); this.ball = makeBall(); this.arrows = makeArrows(13); this.fence = makeFence(); F.add(this.lane, this.pins, this.ball, this.arrows, this.fence); this.g.scene.add(F); this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.place(this.fence, FRAMES[6].at - FRAMES[6].fence, 0, 0);
  }
  place(o, s, u, h) { const F = frame(s, this.F); o.position.fromArray(at(s, u, h, this.a)); frame(s, F); this.m.makeBasis(this.v.fromArray(F.r), this.w.fromArray(F.n), new THREE.Vector3(-F.t[0], -F.t[1], -F.t[2])); o.quaternion.setFromRotationMatrix(this.m); }

  // ------------------------------------------------------------------ hands
  hands(grab) {
    this.keys = new Set(); this.letGo = () => { this.keys.clear(); this.finger = null; if (this.play) { this.play.x = 0; this.play.want = null; } }; const L = ['ArrowLeft', 'KeyA'], R = ['ArrowRight', 'KeyD'], J = ['Space', 'ArrowUp', 'KeyW'];
    const steer = () => { const h = (a) => a.some(k => this.keys.has(k)); this.play.want = null; this.play.x = (h(R) ? 1 : 0) - (h(L) ? 1 : 0); };
    this.onKey = (e) => {
      if (document.querySelector('.fun-card') || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code; if (c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.leave(); return; }
      if (c === 'KeyR') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && this.mode !== 'in') this.begin(false); return; }
      if (![...L, ...R, ...J, 'KeyS', 'ArrowDown', 'KeyE'].includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (this.mode === 'in' && this.mt > 0.5 && J.includes(c)) { this.mt = Math.max(this.mt, 3.9); this.unroll = 1; return; } this.keys.add(c); if (J.includes(c)) this.play.jump(); else steer();
    };
    this.offKey = (e) => { if (this.keys.delete(e.code)) steer(); };
    // a finger: the ball goes where you slide, a tap hops
    grab.addEventListener('pointerdown', (e) => { if (this.mode === 'in') { if (this.mt > 0.5) { this.mt = Math.max(this.mt, 3.9); this.unroll = 1; } } this.finger = { id: e.pointerId, x: e.clientX, u: this.play.b.u, t: performance.now(), far: 0 }; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', (e) => { const f = this.finger; if (!f || f.id !== e.pointerId) return; const d = e.clientX - f.x, w = wide(this.play.b.s); f.far = Math.max(f.far, Math.abs(d)); if (f.far > 5) { const k = 2.4 * HALF / Math.min(innerWidth * 0.42, 300), z = f.u + d * k; this.play.want = clamp(z, -w - 0.4, w + 0.4); if (z !== this.play.want) { f.x = e.clientX; f.u = this.play.want; } } });
    const up = (e) => { const f = this.finger; if (!f || f.id !== e.pointerId) return; this.finger = null; if (f.far < 14 && performance.now() - f.t < 260 && e.type === 'pointerup') this.play.jump(); this.play.want = null; this.play.x = 0; }; grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  }

  // ------------------------------------------------------------------ what happens
  wire() {
    const p = this.play, s = this.sound, on = p.on, fx = this.fun.fx; const here = (u = 0, h = 0, d = 0) => at(p.b.s + d, u, h, this.a);
    on.hop = () => { s.hop(); this.squashV = 5; }; on.down = (v) => { s.down(v); this.squashV = -v * 0.7; this.shake = Math.max(this.shake, Math.min(0.25, v * 0.02)); }; on.gutter = () => { s.gutter(); this.shake = 0.2; if (!this.said.gut) { this.said.gut = 1; this.tip(byHand() ? 'Slide back to hop out of the gutter.' : 'Steer back to hop out of the gutter.', 3); } }; on.out = () => s.hop();
    on.leap = () => { s.leap(); this.squashV = 6; this.say('Over the dome!', '', 'sm'); }; on.landed = () => { if (p.b.s < LAND - 5) return; s.crash(false); this.shake = 0.35; this.squashV = -9; }; on.fence = () => { s.crash(false); this.shake = 0.4; this.say('Bump!', byHand() ? 'Tap to hop' : 'Space hops', 'sm'); };
    on.crash = (f) => { const big = f.i === 9; s.crash(big); this.shake = big ? 0.9 : 0.32; this.slowT = big ? 1.5 : 0.22; this.slow = big ? 0.16 : 0.32; this.flash = 1; const a = here(p.b.u, 1, 1.5); fx.burst('spark', a[0], a[1], a[2], big ? 60 : 16, { speed: big ? 12 : 6, size: big ? 0.9 : 0.5 }); };
    on.pin = (q) => { if (this.t - this.last > 0.028) { this.last = this.t; s.pin(q.k > 1.5); } };
    on.frame = (f, n) => {
      this.boxes(f.i); const R = this.rec; R.seen = Math.max(R.seen || 0, f.i + 1); const a = here(p.b.u * 0.5, 3, 9);
      if (n === 10) { s.strike(p.streak); this.say(f.i === 9 ? (p.streak === 10 ? 'Perfect!' : 'Strike!') : RUN[Math.min(10, p.streak)], p.streak > 1 && f.i < 9 ? 'Bigger and faster' : '', p.streak > 1 ? 'hot' : ''); if (f.i !== 9) fx.burst('confetti', a[0], a[1], a[2], 24 + p.streak * 6, { speed: 7, up: 0.9 }); if (this.fun.sfx.crowd && p.streak > 1) this.fun.sfx.crowd(1.2); this.squashV = 7; }
      else if (n) { s.some(n); this.say(`${n}`, n === 9 ? 'So close!' : '', 'sm'); } else { s.none(); this.say('Missed!', '', 'sm'); }
    };
    on.over = () => this.finish();
  }
  boxes(pop = -1) { const R = this.play.rolls; this.ui.sum.textContent = total(R); this.ui.fr.forEach((e, i) => { const n = R[i]; e.textContent = n === undefined ? '' : n === 10 ? 'X' : n || '–'; e.className = n === 10 ? 'x' : n === undefined && i === R.length ? 'now' : ''; if (i === pop) { void e.offsetWidth; e.classList.add('pop'); } }); }
  say(t, small = '', cls = '') { const e = this.ui.shout; e.innerHTML = `${t}${small ? `<small>${small}</small>` : ''}`; e.className = 'shout ' + cls; void e.offsetWidth; e.classList.add('go'); }
  tip(t, sec = 4) { this.ui.tip.innerHTML = t; this.ui.tip.classList.add('on'); this.tipT = sec; }

  // ------------------------------------------------------------------ the end
  finish() {
    const p = this.play, R = this.rec, fun = this.fun, t = p.score, medal = (MEDALS.find(m => t >= m[1]) || ['none'])[0], first = !R.rounds, best = t > (R.best || 0), had = R.best; let pts = Math.round(t / 6) + (first ? 30 : 0); if (ORDER.indexOf(medal) > ORDER.indexOf(R.medal || 'none')) { pts += { gold: 150, silver: 80, bronze: 40 }[medal]; R.medal = medal; }
    R.rounds = (R.rounds || 0) + 1; if (best) R.best = t; if (t === 300) R.perfect = 1; fun.save(); this.result = { t, medal, best: best && had !== undefined, pts, x: p.rolls.filter(n => n === 10).length }; this.mode = 'end'; this.mt = 0; this.letGo(); this.sound.bells(this.result.x); this.ui.tip.classList.remove('on'); bus.emit('lane', { phase: 'done', score: t, strikes: this.result.x });
    const a = at(LEN - 30, 0, 6, this.a); if (p.rolls[9] === 10) { fun.fx.confetti(a[0], a[1], a[2], 150); if (fun.sfx.crowd) fun.sfx.crowd(3); }
  }
  results() {
    const r = this.result, next = [...MEDALS].reverse().find(m => r.t < m[1]); this.el.classList.add('end');
    this.card = this.fun.ui.card(`<div class="k">The Long Lane</div><h2>${r.t === 300 ? 'A perfect game!' : r.medal === 'gold' ? 'You were born round' : r.medal === 'silver' ? 'That is how to roll' : r.medal === 'bronze' ? 'On a roll' : 'The pins send their regards'}</h2>${r.medal === 'none' ? '' : `<div class="medal" style="background:${{ gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }[r.medal]}">${r.medal[0].toUpperCase()}</div>`}
      <div class="big">${r.t}</div><div class="k" style="opacity:.8">of 300</div>${r.best ? '<div class="nb">Best score</div>' : ''}<div class="rows"><div><span>Strikes</span><b>${r.x} of 10</b></div><div><span>Most in a row</span><b>${this.play.best}</b></div>${next ? `<div><span>${next[0][0].toUpperCase() + next[0].slice(1)} medal</span><b>${next[1]}</b></div>` : ''}</div><div class="rew">${ACORN}+${r.pts}</div>`,
    [{ label: 'Roll again', key: 'R', code: 'KeyR', gold: true, fn: () => { this.card = null; this.begin(false); } }, { label: 'Leave', key: 'Esc', code: 'Escape', fn: () => { this.card = null; this.leave(); } }]); setTimeout(() => this.fun.award(r.pts, 'The Long Lane', { noFx: true }), 400);
  }

  // ------------------------------------------------------------------ each frame
  update(dt) {
    this.t += dt; const g = this.g;
    if (!this.on) { const P = g.player.pos, d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z), out = g.state === 'play' && !g.indoors; if (!this.built && d < 160 && out) this.doorway(); this.mark.visible = out && d < 140 && d > 3; if (this.toy && d < 160) { const k = Math.sin(this.t * 2.4), look = Math.atan2(P.x - SPOT.x, P.z - SPOT.z); this.toy.rotation.y += Math.atan2(Math.sin(look - this.toy.rotation.y), Math.cos(look - this.toy.rotation.y)) * near(4, dt); this.toy.scale.set(0.95 * (1 - k * 0.025), 0.95 * (1 + k * 0.03), 0.95 * (1 - k * 0.025)); this.toy.position.y = 0.95 * (1 + k * 0.03) + 0.12; this.mark.position.y = 2.75 + Math.abs(Math.sin(this.t * 2.6)) * 0.14; } return; }
    const p = this.play, b = p.b; this.mt += dt;
    if (this.mode === 'in') {
      if (this.unroll < 1) { const o = Math.floor(this.unroll * 60); this.unroll = Math.min(1, ss(0.35, 3.1, this.mt)); this.lane.show(this.unroll); const n = Math.floor(this.unroll * 60); if (n !== o) this.sound.board(n % 12); } else this.lane.show(1);
      if (this.mt > 3.5) this.ui.name.classList.remove('on'); if (this.mt > 4.1) { this.mode = 'run'; this.mt = 0; this.el.classList.remove('in'); this.sound.hop(); if (this.unroll < 1) { this.unroll = 1; this.lane.show(1); } }
    } else {
      if (this.bot) this.bot(p); if (this.slowT > 0) this.slowT -= dt; const want = this.slowT > 0 ? this.slow : 1; this.k = (this.k ?? 1) + (want - (this.k ?? 1)) * near(want < 1 ? 40 : 6, dt); p.step(dt * this.k); if (!this.on) return;
      const f = FRAMES[p.f]; if (this.mode === 'run' && f && f.say && !this.said[p.f] && b.s > f.at - 62 && (this.rec.rounds || 0) < 3) { this.said[p.f] = 1; this.tip(f.say[byHand() ? 1 : 0], 3.6); }
      if (this.mode === 'end' && this.mt > 3.6 && !this.showed) { this.showed = true; this.results(); }
    }
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.ui.tip.classList.remove('on'); this.sound.roll(b.v, this.mode !== 'in' && b.h < 0.02 && !air(b.s) && b.v > 1, !!b.gut, b.s, this.k ?? 1);
    this.draw(dt); this.camera(dt);
  }
  doorway() {
    this.built = true; const d = this.door, t = this.toy = makeBall(); t.scale.setScalar(0.95); t.position.y = 1.07; const wood = new THREE.MeshStandardMaterial({ color: '#c98f4a', roughness: 0.5 }), base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.16, 36), [new THREE.MeshStandardMaterial({ color: '#13294b', roughness: 0.6 }), wood, wood]); base.position.y = 0.08; base.castShadow = base.receiveShadow = true; const pins = makePins(3); [[-1.75, 0.35], [1.7, 0.1], [1.35, -0.95]].forEach(([x, z], i) => { this.m.makeScale(0.62, 0.62, 0.62).setPosition(x, 0, z); pins.setMatrixAt(i, this.m); }); d.add(t, base, pins); d.updateMatrixWorld(true);
  }
  draw(dt) {
    const p = this.play, b = p.b, o = this.o, F = frame(b.s, this.F), run = this.mode !== 'in';
    // the ball rolls with the ground under it, squashes when it lands, stretches when it leaps
    const d = (b.s - this.lastS), du = b.u - (this.lastU || 0); this.lastS = b.s; this.lastU = b.u; this.v.fromArray(F.r).multiplyScalar(-d).addScaledVector(this.w.fromArray(F.t), du); const l = this.v.length(); if (l > 1e-5 && l < 6) this.turn.premultiply(this.q.setFromAxisAngle(this.v.divideScalar(l), l / b.r));
    this.squashV += (-this.squash * 260 - this.squashV * 16) * dt; this.squash = clamp(this.squash + this.squashV * dt, -0.3, 0.3); const r = this.size = (this.size || b.r) + (b.r - (this.size || b.r)) * near(8, dt), sy = 1 + this.squash, sx = 1 - this.squash * 0.5; const idle = run ? 0 : Math.abs(Math.sin(this.t * 5)) * 0.25;
    this.ball.position.fromArray(at(b.s, b.u, (b.gut && !air(b.s) ? -0.36 : 0) + r * sy + b.h + idle, this.a)); this.ball.matrixAutoUpdate = false; this.m.makeBasis(this.v.fromArray(F.r), this.w.fromArray(F.n), new THREE.Vector3(-F.t[0], -F.t[1], -F.t[2])); const S = new THREE.Matrix4().makeScale(r * sx, r * sy, r * sx), B = this.m.clone(), Bi = B.clone().transpose(); this.ball.matrix.copy(B).multiply(S).multiply(Bi).multiply(this.m.makeRotationFromQuaternion(this.turn)).setPosition(this.ball.position); this.ball.matrixWorldNeedsUpdate = true;
    // sparks behind it, more with every strike in a row
    this.trail += dt * (run && p.streak > 0 && !p.over ? 10 + p.streak * 9 : b.gut ? 30 : 0); while (this.trail > 1) { this.trail -= 1; const a = at(b.s - r * 0.6, b.u + (Math.random() - 0.5) * r, r * (0.3 + Math.random()) + b.h, this.a); this.fun.fx.emit('spark', a[0], a[1], a[2], { speed: 1.2, size: 0.45 + p.streak * 0.05, life: 0.5, color: p.streak > 4 ? '#8fd4ff' : p.streak > 2 ? '#ffe08a' : '#ff9a3c' }); }
    // pins
    let n = 0; const G = p.frames, out = this.mode === 'in' ? this.unroll * LEN : 1e9;
    for (const f of G) { if (f.scored > 2 || f.at > out) continue; for (const q of f.pins) { if (q.down && q.fly > 2.6) continue; const pop = this.mode === 'in' ? ss(0, 26, out - q.s) : 1, k = q.k * pop; const E = frame(clamp(q.s, 0, LEN - 1), this.F); at(clamp(q.s, 0, LEN - 1), q.u, q.h + (q.hop || 0) - (q.down && q.fly > 2 ? (q.fly - 2) * 4 : 0), this.a);
      this.m.makeBasis(this.v.fromArray(E.r), this.w.fromArray(E.n), o.up.set(-E.t[0], -E.t[1], -E.t[2])); o.quaternion.setFromRotationMatrix(this.m); if (q.down) { o.quaternion.multiply(this.q.setFromAxisAngle(this.v.set(-Math.cos(q.ax), 0, -Math.sin(q.ax)), q.tilt)); } o.position.fromArray(this.a); if (q.down) { this.w.set(0, 0.9 * k, 0); o.position.addScaledVector(this.v.fromArray(E.n), 0.9 * k).sub(this.w.applyQuaternion(o.quaternion)); } o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); this.pins.setMatrixAt(n++, o.matrix); } }
    this.pins.count = n; this.pins.instanceMatrix.needsUpdate = true; o.up.set(0, 1, 0);
    // the fence goes over when you run into it
    const fe = G[6]; this.fence.visible = this.mode !== 'in' || this.unroll * LEN > fe.at; if (fe.jumped === 2) { this.fenceT = (this.fenceT || 0) + dt; this.fence.children.forEach((c, i) => { c.position.y = 0.36 + this.fenceT * (5 + i % 3) - this.fenceT * this.fenceT * 12; c.position.z = -this.fenceT * (12 + i % 4 * 3); c.rotation.x = -this.fenceT * (6 + i % 3 * 2); }); } else if (this.fenceT || this.fenceT === undefined) { this.fenceT = 0; this.fence.children.forEach((c, i) => { c.position.set((i - 4) * 0.8, 0.36, 0); c.rotation.x = 0; }); }
    // the line: arrows that run up to the next rack
    const f = p.frames[p.f], A = this.arrows; let k = 0; if (run && f && !p.over && !f.move && b.s < f.at - 3) { const up = !!f.up, u1 = p.f === 2 ? 0 : f.pins[0].u + 0.6 * f.pins[0].k ** 0.7 * (f.pins[0].u > 0 ? -1 : 1), slide = (this.t * 1.6) % 1; for (let i = 0; i < 13; i++) { const s = f.at - 3.5 - (13 - i - slide) * 3.9; if (s < b.s + 3 || (!up && air(s))) continue; const e = (i + slide) / 13, fade = Math.sin(Math.min(1, e * 1.02) * Math.PI) ** 0.6; const u = p.f === 2 ? 2.1 * Math.sin((s - f.at) / 3.1 * 0.66 + 0.4) * ss(f.at - 26, f.at - 4, s) : u1; this.place(o, s, u, up ? 0.9 : 0.03); o.scale.setScalar((1.5 + (f.i === 9 ? 1 : 0)) * (0.4 + 0.6 * Math.max(0, fade))); o.updateMatrix(); A.setMatrixAt(k, o.matrix); A.setColorAt(k, this.c.set('#ff5f05')); k++; } }
    A.count = k; if (k) { A.instanceMatrix.needsUpdate = true; A.instanceColor.needsUpdate = true; } o.scale.setScalar(1);
  }
  camera(dt) {
    const g = this.g, c = g.camera, p = this.play, b = p.b, tall = innerWidth < innerHeight; this.shake = Math.max(0, this.shake - dt * 1.4 * (this.k ?? 1)); const up = air(b.s) && this.mode !== 'in';
    const back = (tall ? 9.5 : 7.2) + b.v * 0.05 + (up ? 5 : 0) + (b.r - RULES.r0) * 4 + (this.ringK || 0) * 1.5, high = (tall ? 4.6 : 3.3) + (up ? 1.6 : 0) + (b.r - RULES.r0) * 2; this.back = (this.back ?? back) + (back - (this.back ?? back)) * near(3, dt); this.camH += (high - this.camH) * near(3, dt); this.camU += (b.u * 0.72 - this.camU) * near(6, dt);
    const s0 = b.s - this.back, F = frame(Math.max(0, s0), this.F), pos = this.v.fromArray(at(Math.max(0, s0), this.camU, this.camH, this.a)); if (s0 < 0) pos.addScaledVector(this.w.fromArray(F.t), s0); const upv = this.w.fromArray(F.n).clone(), ring = ss(IN - 8, IN + 6, b.s) * (1 - ss(IN + 80, IN + 92, b.s)), look = new THREE.Vector3().fromArray(at(Math.min(LEN - 1, b.s + 8 - ring * 6), b.u * 0.55, 0.9 + b.h * 0.3 + ring * 0.6, this.a)); this.ringK = ring; let fov = clamp(56 + (b.v - 17) * 1.1, 56, 74) + (tall ? 12 : 0) + (up ? 5 : 0);
    if (this.mode === 'in') {                 // from high over the Union: the lane runs out to the bell tower; then down behind you
      const k = ss(2.5, 4.05, this.mt), z = ss(0, 3.2, this.mt), hp = new THREE.Vector3(tall ? 30 : 46, 74 - z * 12, -232 + z * 18), hl = new THREE.Vector3(-4, 0, -110 + z * 190); const e = ss(0, 0.9, this.mt); if (e < 1 && this.cam0) { hp.lerpVectors(this.cam0.p, hp, e); }
      pos.lerpVectors(hp, pos.clone(), k); look.lerpVectors(hl, look.clone(), k); upv.lerpVectors(new THREE.Vector3(0, 1, 0), upv.clone(), k).normalize(); fov = 52 + (fov - 52) * k + (tall ? 14 * (1 - k) : 0);
    }
    if (p.f >= 9 && this.mode !== 'in') {     // the last rack: low and to the side, then up to the bells
      const L = FRAMES[9].at, k = ss(L - 20, L - 4, b.s), e = this.mode === 'end' ? ss(0.6, 3.4, this.mt) : 0, side = new THREE.Vector3(tall ? 7 : 12.5, 4.2 + e * 7, 0).add(new THREE.Vector3(0, 0, 0)); const a = at(L - 17 - e * 12, 0, 0, this.a); side.x += a[0]; side.y += a[1]; side.z += a[2]; const t = at(L + 3, 0, 3 + e * 17, this.a);
      pos.lerp(side, k); look.lerp(new THREE.Vector3(t[0] + (tall ? 0 : e * 9), t[1], t[2] + e * 30), k); fov += (60 - fov) * k;
    }
    const sh = this.shake * this.shake * 0.9; pos.x += (Math.random() - 0.5) * sh; pos.y += (Math.random() - 0.5) * sh; c.position.copy(pos); c.up.copy(upv); c.lookAt(look); if (this.mode === 'in' && this.mt < 0.9 && this.cam0) { this.q.copy(c.quaternion); c.quaternion.slerpQuaternions(this.cam0.q, this.q, ss(0, 0.9, this.mt)); }
    this.fov += (fov - this.fov) * near(this.mode === 'in' ? 20 : 5, dt); if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } const R = g.rig; (R._nearAt || (R._nearAt = new THREE.Vector3())).copy(c.position); R.setNear(0.3);
  }
}
void RAMP; void IN;
