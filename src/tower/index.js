// The Full Peal: the falling-brick game in the gap of the McFarland bell tower. play.js has the rules, songs.js what the
// tower asks for, draw.js the bricks, the bells and the lights, sound.js the bells' voices. This file is the way in and
// out, the camera, the controls, the words on screen, the result, and the lights your best round leaves on the tower.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { byHand } from '../input.js';
import { bus } from '../bus.js';
import { U } from '../env.js';
import { ACORN } from '../fun/ui.js';
import { TowerPlay, W, H, P as RULES, SHAPES, KINDS, joins } from './play.js';
import { SONGS } from './songs.js';
import { Sprites, SP, LIN, lin, light, makeBricks, makeBells, makeRopes, makePane, makeFrame, lightLine } from './draw.js';
import { TowerSound } from './sound.js';
import { freeMouse } from '../mouse.js';
import { onLandmarks } from '../lmwatch.js';

// where the gap is (src/landmarks/carillon.js: CX, CZ, PHI, the foot of the U, its width)
const CX = 0.775, CZ = 499.725, PHI = 0.014, FOOT = 20.45, S = 4.7 / W, FACE = 1;             // (FACE: 1 the camera stands south of the tower, -1 north of it)
const FOV = 30, TAN = Math.tan(FOV * Math.PI / 360), LOW = -0.85, HIGH = H + 2.15, SIDE = 6.35; // what has to be in the picture, in bricks: the foot, the headstock, the ropes and the next pieces
export const MEDALS = [['gold', 28000], ['silver', 12000], ['bronze', 4000]], ORDER = ['none', 'bronze', 'silver', 'gold'];
const GOLD = lin('#ffc23c'), OAK = lin('#c9b48c'), CREAM = lin('#fff1d2'), ORANGE = lin('#ff6a14'), NAVY = lin('#28497f'), BRONZE = lin('#a8752e'), BLACK = [0, 0, 0], WARM = lin('#ffb14a'), DUST = lin('#cbb99a'), RED = lin('#ff5a2a');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (k, dt) => 1 - Math.exp(-k * dt);
const JO = SHAPES.map(t => t.map(joins)), MID = KINDS.map(k => (k.n - 1) / 2), EXT = SHAPES.map(t => t.map(c => { const x = c.map(a => a[0]), y = c.map(a => a[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2, Math.max(...x) - Math.min(...x) + 1, Math.max(...y) - Math.min(...y) + 1]; }));

const CSS = `
#tower { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; --half: 330px; }
#tower.on { display: block; }
#tower .grab { position: absolute; inset: 0; pointer-events: none; touch-action: none; } #tower.touch .grab { pointer-events: auto; }
#tower .box { background: rgba(12,22,40,.82); border-radius: 18px; box-sizing: border-box; }
#tower .nums { position: absolute; top: calc(18px + var(--sat)); left: calc(20px + var(--sal, 0px)); padding: 11px 20px 13px; font-variant-numeric: tabular-nums; display: grid; grid-template-columns: auto auto; column-gap: 26px; }
#tower .goal { grid-column: 1 / -1; margin-top: 8px; font-size: calc(16px * var(--s)); font-weight: 800; display: flex; align-items: center; gap: 9px; white-space: nowrap; } #tower .goal u { flex: 0 0 auto; width: 1.25em; height: 1.25em; border-radius: 50%; } #tower .goal s { flex: 1; min-width: 60px; height: 8px; border-radius: 8px; background: rgba(255,246,226,.2); overflow: hidden; text-decoration: none; } #tower .goal s i { display: block; height: 100%; background: #ffcf5a; transform-origin: 0 50%; transform: scaleX(0); transition: transform .3s; }
#tower .nums b { display: block; font-size: calc(32px * var(--s)); font-weight: 800; line-height: 1.12; } #tower .nums span { font-size: calc(16px * var(--s)); font-weight: 700; opacity: .8; }
#tower .pop { animation: towerPop .3s; } @keyframes towerPop { 40% { transform: scale(1.12); } }
#tower .song { position: absolute; right: calc(50% + var(--half) + 18px); top: 34%; width: min(calc(50vw - var(--half) - 40px), 340px); padding: 14px 20px 16px; }
#tower .song span { font-size: calc(16px * var(--s)); font-weight: 700; opacity: .8; display: block; margin-bottom: 5px; }
#tower .song p { margin: 0; font-size: calc(28px * var(--s)); line-height: 1.32; font-weight: 800; }
#tower .song i { font-style: normal; opacity: .42; transition: opacity .15s, color .15s; display: inline-block; } #tower .song i.lit { opacity: 1; color: #ffcf5a; } #tower .song i.ask { opacity: 1; animation: towerAsk 1s infinite; } #tower .song i.sung { animation: towerSung .34s; color: #fff; }
@keyframes towerAsk { 50% { opacity: .55; } } @keyframes towerSung { 35% { transform: translateY(-.28em) scale(1.12); color: #fff; } }
#tower .x { position: absolute; top: calc(18px + var(--sat)); right: calc(20px + var(--sar)); pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); color: #fff6e2; background: rgba(12,22,40,.82); border: 1px solid rgba(255,246,226,.2); border-radius: 999px; padding: 0 18px; min-height: 44px; cursor: pointer; }
#tower kbd { font-family: var(--ui); font-weight: 800; font-size: .86em; border: 1.5px solid currentColor; border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; opacity: .8; margin: 0 2px; }
#tower .keys { position: absolute; left: calc(50% + var(--half) + 18px); bottom: calc(26px + var(--sab)); padding: 14px 18px; font-size: calc(17px * var(--s)); font-weight: 700; line-height: 1.95; } #tower.touch .keys { display: none; }
#tower .rope { position: absolute; left: 0; top: 0; pointer-events: auto; border: 0; font: 800 calc(16px * var(--s)) var(--ui); color: #101d36; background: #ffcf5a; border-radius: 999px; padding: 0 16px; min-height: 44px; cursor: pointer; opacity: 0; visibility: hidden; transition: opacity .2s; white-space: nowrap; }
#tower .rope.on { opacity: 1; visibility: visible; } #tower .rope.hot { animation: towerHot .6s infinite; } @keyframes towerHot { 50% { background: #fff6e2; } }
#tower .shout { position: absolute; left: calc(50% + var(--half) + 18px); top: 34%; font-size: calc(40px * var(--s)); font-weight: 900; line-height: 1.05; opacity: 0; color: #fff6e2; text-shadow: 0 2px 0 #101d36, 0 0 22px rgba(12,22,40,.9), 0 0 5px rgba(12,22,40,.9); }
#tower .shout small { display: block; font-size: .55em; font-weight: 800; color: #ffcf5a; } #tower .shout.go { animation: towerShout 1.6s ease-out; transform-origin: 0 50%; } @keyframes towerShout { 0% { opacity: 0; transform: scale(.6); } 12% { opacity: 1; transform: scale(1.08); } 20% { transform: none; } 72% { opacity: 1; } 100% { opacity: 0; transform: translateY(-26px); } }
#tower .tip { position: absolute; right: calc(50% + var(--half) + 18px); width: min(calc(50vw - var(--half) - 40px), 340px); box-sizing: border-box; top: 56%; transform: translateY(8px); padding: 10px 20px; border-radius: 14px; background: #fff6e2; color: #101d36; font-weight: 700; font-size: calc(19px * var(--s)); line-height: 1.35; opacity: 0; transition: opacity .25s, transform .25s; } #tower .tip.on { opacity: 1; transform: none; }
#tower .pad { display: none; } #tower.touch .pad { display: flex; position: absolute; left: 14px; right: 14px; bottom: calc(42px + var(--sab)); justify-content: space-between; pointer-events: none; } #tower .pad div { display: flex; gap: 10px; }
#tower .pad button { pointer-events: auto; touch-action: none; width: 68px; height: 58px; border-radius: 20px; background: rgba(12,22,40,.72); border: 2px solid rgba(255,246,226,.5); color: #fff6e2; display: flex; align-items: center; justify-content: center; padding: 0; } #tower .pad button.dn { background: #ff5f05; } #tower .pad svg { width: 28px; height: 28px; }
#tower.end .song, #tower.end .rope, #tower.end .x, #tower.end .pad, #tower.end .tip, #tower.end .keys, #tower.in .song, #tower.in .rope, #tower.in .pad, #tower.in .keys, #tower.in .nums { opacity: 0; visibility: hidden; }
@media (max-width: 1020px) and (orientation: landscape) { #tower .keys { display: none; } #tower .song { width: calc(50vw - var(--half) - 34px); } #tower .song p { font-size: 18px; } }
@media (max-height: 500px) { #tower .nums { padding: 5px 14px 7px; column-gap: 14px; top: calc(10px + var(--sat)); } #tower .nums b { font-size: 20px; line-height: 1.05; } #tower .nums span { font-size: 13px; } #tower .goal { margin-top: 3px; font-size: 14px; gap: 6px; } #tower .goal s { min-width: 34px; height: 6px; } #tower .song { top: calc(94px + var(--sat)); padding: 8px 14px; } #tower .song span { font-size: 13px; } #tower .song p { font-size: 16px; } #tower.touch .pad { flex-direction: row; } #tower .x { top: calc(10px + var(--sat)); } #tower .shout { font-size: 30px; } #tower .tip { top: calc(176px + var(--sat)); font-size: 15px; padding: 8px 14px; } }
@media (orientation: portrait) { #tower .keys { display: none; } #tower .nums { top: calc(10px + var(--sat)); left: 12px; padding: 5px 15px 6px; column-gap: 16px; border-radius: 15px; display: flex; align-items: center; } #tower .nums b { font-size: 20px; line-height: 1.05; } #tower .nums span { font-size: 13px; } #tower .goal { margin: 0; font-size: 14px; gap: 6px; } #tower .goal s { display: none; } #tower .x { top: calc(12px + var(--sat)); right: 12px; }
  #tower .song { top: calc(66px + var(--sat)); left: 12px; right: 12px; width: auto; padding: 5px 14px 6px; text-align: center; border-radius: 15px; } #tower .song span { display: none; } #tower .song p { font-size: clamp(16px, 5vw, 24px); line-height: 1.3; white-space: nowrap; }
  #tower .tip { left: 12px; right: 12px; width: auto; top: calc(66px + var(--sat)); text-align: center; font-size: 15px; padding: 7px 14px; z-index: 1; } #tower .shout { left: 0; right: 0; top: calc(107px + var(--sat)); text-align: center; font-size: 24px; } #tower .shout small { display: inline; font-size: .85em; margin-left: 8px; } #tower .shout.go { transform-origin: 50% 50%; } }
`;
const TIPS = {
  row: ['Fill a row and it rings.', 'Fill a row and it rings. Drag to slide, tap to turn, flick down to drop.'],
  bell: ['Every piece has a little gold bell. Land it under the glowing bell and the song goes on.', 'Every piece has a little gold bell. Land it under the glowing bell and the song goes on.'],
  rope: ['Press <kbd>E</kbd> to pull the rope: the pile shakes down into its gaps.', 'Tap Pull: the rope shakes the pile down into its gaps.'],   // words-check: say
};

export class TowerGame {
  constructor(fun) {
    this.fun = fun; this.g = fun.g; this.on = false; this.t = 0; const g = this.g;
    const grp = this.at = new THREE.Group(); grp.name = 'tower-game'; grp.position.set(CX, 0, CZ); grp.rotation.y = PHI; g.scene.add(grp);
    const mk = this.mark = fun.fx.marker('♪', 0.045); mk.visible = false; mk.position.set(CX, 3.4, CZ + FACE * 6.6); g.scene.add(mk);
    this.spot = { x: CX, z: CZ + FACE * 7.2, yaw: FACE > 0 ? 0 : Math.PI };
  }
  get rec() { const s = this.fun.s; return s.tower || (s.tower = {}); }
  prompt(P) {
    if (this.on || this.g.indoors || P.y > 1.5) return null; const d = Math.hypot(P.x - CX, P.z - CZ);
    return d < 10 ? { d: Math.max(1.4, d - 5), label: 'Ring the bell tower: The Full Peal', onInteract: () => this.enter() } : null;
  }

  // ------------------------------------------------------------------ in and out
  enter() {
    const g = this.g, fun = this.fun; if (this.on) return;
    if (fun.races.run || fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    if (g.player.boarding) g.player.dismount(true); if (g.player.riding) g.player.setBike(false);
    this.on = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes';
    freeMouse();
    if (g.input.showTouch) g.input.showTouch(false);
    g.hud.root.classList.add('hidden'); this.mark.visible = false;
    if (!this.field) { this.build(); onLandmarks(g, () => { if (this.on) this.clear(); }); } this.clear();   // (the tower itself may still be on its way: looked for again with every batch of buildings that arrives)
    this.field.visible = true; this.outer(true);
    this.cam0 = { p: g.camera.position.clone(), q: g.camera.quaternion.clone(), fov: g.camera.fov };
    this.play = new TowerPlay(); this.wire(); this.reset(); this.mode = 'in'; this.mt = 0; this.away = 0;
    this.el.classList.add('on', 'in'); this.el.classList.remove('end'); this.el.classList.toggle('touch', byHand());
    addEventListener('keydown', this.onKey, true); addEventListener('keyup', this.offKey, true); addEventListener('blur', this.letGo); this.letGo();
    this.sound.start(); fun.sfx.secret(); fun.bump('tower'); bus.emit('tower', { phase: 'start' });
  }
  // the tower's own stairs and landings, out of the way of the board while you play
  clear() { const s = this.gap || (this.gap = this.g.scene.getObjectByName('carillon-gap')); if (s) s.visible = false; }
  leave() {
    if (!this.on) return; const g = this.g, P = g.player; this.on = false; this.sound.stop(); this.field.visible = false; if (this.gap) this.gap.visible = true;
    this.el.classList.remove('on', 'end', 'in'); removeEventListener('keydown', this.onKey, true); removeEventListener('keyup', this.offKey, true); removeEventListener('blur', this.letGo); this.letGo();
    if (this.card) { this.card.close(); this.card = null; }
    const f = this.spot.yaw; P.pos.set(this.spot.x, 0, this.spot.z); P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true; P.facing = f; P.obj.position.copy(P.pos);
    g.rig.yaw = f; g.rig.pitch = 0.1; g.rig.hasHead = false; g.rig.setNear(g.rig.near0); g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix();
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true);
    if (g.state === 'chimes') g.state = this.prev || 'play';
  }
  // made the first time you go in, and kept
  build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const el = this.el = document.createElement('div'); el.id = 'tower';
    const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    el.innerHTML = `<div class="grab"></div><div class="nums box"><div><span>Score</span><b class="sc">0</b></div><div><span>Rows</span><b class="ro">0</b></div><div class="goal"><u></u><span></span><s><i></i></s></div></div><div class="song box"><span></span><p></p></div>
      <div class="keys box"${isTouch ? ' hidden' : ''}>${isTouch ? '' : '<kbd>←</kbd><kbd>→</kbd> slide<br><kbd>↑</kbd> turn<br><kbd>↓</kbd> faster<br><kbd>Space</kbd> drop<br><kbd>E</kbd> pull the rope<br><kbd>R</kbd> start again'}</div>
      <div class="shout"></div><div class="tip"></div><button class="x">Leave${isTouch ? '' : ' <kbd>Esc</kbd>'}</button><button class="rope">Pull${isTouch ? '' : ' <kbd>E</kbd>'}</button>
      <div class="pad"><div><button data-k="l" aria-label="Left">${ic('M15 5l-7 7 7 7')}</button><button data-k="r" aria-label="Right">${ic('M9 5l7 7-7 7')}</button></div><div><button data-k="d" aria-label="Drop">${ic('M12 4v12M6 11l6 6 6-6M5 21h14')}</button><button data-k="t" aria-label="Turn">${ic('M19 12a7 7 0 1 1-2.2-5.1M19 3v4.4h-4.4')}</button></div></div>`;
    document.body.append(el); const q = (s) => el.querySelector(s); this.ui = { sc: q('.sc'), ro: q('.ro'), nums: q('.nums'), song: q('.song'), title: q('.song span'), words: q('.song p'), shout: q('.shout'), tip: q('.tip'), rope: q('.rope'), goal: q('.goal'), coin: q('.goal u'), aim: q('.goal span'), bar: q('.goal s i') };
    q('.x').onclick = () => this.leave(); this.ui.rope.onclick = () => this.pull();
    this.controls(q('.grab'), el.querySelectorAll('.pad button'));
    this.sound = new TowerSound(this.fun.sfx);
    const F = this.field = new THREE.Group(); F.name = 'tower-field'; F.position.y = FOOT; F.rotation.y = FACE > 0 ? 0 : Math.PI; F.scale.setScalar(S);
    this.pane = makePane(); this.frame = makeFrame(); this.bricks = makeBricks(); this.bells = makeBells(); this.ropes = makeRopes(); this.under = new Sprites(260, 41, 'tower-shadows'); this.over = new Sprites(420, 60, 'tower-sparks', false);
    const edge = [1, -1].map(s => { const o = []; for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 * i / 16; o.push([s * 3.6 * Math.sin(a), 3.5 - 3.6 * Math.cos(a), 0.36]); } o.push([s * 3.6, H + 0.4, 0.36]); let l = 0; o.forEach((p, i) => { if (i) l += Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]); p.push(l); }); o.forEach(p => { p[3] /= l; }); return o; });
    this.edge = lightLine(edge, 0.075, false); this.edge.renderOrder = 58; this.halo = lightLine(edge, 0.5, true); this.halo.renderOrder = 57; for (const m of [this.edge, this.halo]) { m.frustumCulled = false; m.name = 'tower-edge'; }
    F.add(this.pane, this.frame, this.under.mesh, this.bricks.mesh, this.bells.mesh, this.ropes.mesh, this.edge, this.halo, this.over.mesh); this.at.add(F); F.updateMatrixWorld(true);
    this.v = new THREE.Vector3(); this.look = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.sun = new THREE.Vector3(); this.inv = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PHI + F.rotation.y).invert(); this.bits = [];
  }
  // the lights along both faces of the gap: your best round's, by night; this round's while you play
  outer(make = false) {
    if (!this.lights) {
      if (!make) return; const paths = [], R = 5.22, r = 3.14, y0 = 22.8 - r, y1 = 39.2;
      for (const sx of [1, -1]) for (const sz of [1, -1]) { const o = []; for (let i = 0; i <= 14; i++) { const a = 0.17 + (Math.PI / 2 - 0.17) * i / 14; o.push([r * Math.sin(a), 22.8 - r * Math.cos(a)]); } o.push([r, y1]); paths.push(o.map(([x, y]) => [sx * (x + 0.05), y, sz * (R - x), (y - y0) / (y1 - y0)])); }
      const g = this.lights = new THREE.Group(); g.name = 'tower-lights'; const deep = (x, z) => Math.sign(z) * (R - Math.abs(x) + 0.09), a = lightLine(paths, 0.1, false, deep), b = lightLine(paths, 1.5, true, deep); a.renderOrder = 38; b.renderOrder = 37; g.add(b, a); this.at.add(g); g.updateMatrixWorld(true);
    }
  }
  reset() {
    const p = this.play; this.swing = Array.from({ length: W }, () => ({ a: 0, v: 0, f: 0 })); this.vp = null; this.sq = { k: 0, v: 0 }; this.bits.length = 0; this.shake = 0; this.flash = 0; this.fill = 0; this.high = 0; this.tug = 0; this.tipT = 0; this.said = {}; this.nx = [0, 0, 0]; this.sung = null; this.shown = -1; this.level = 0; this.ropeK = [0, 0]; this.trail = 0; this.aimed = undefined; this.beaten = false;
    this.words(p.song, p.line); this.nums(); this.entered(p.p); this.ui.tip.classList.remove('on'); this.ui.shout.classList.remove('go');
  }
  again() { if (this.card) { this.card.close(); this.card = null; } this.play.reset(Math.random() * 1e9 | 0); this.reset(); this.mode = 'run'; this.mt = 0; this.el.classList.remove('end'); this.sound.start(); this.fun.sfx.tick(); bus.emit('tower', { phase: 'start' }); }

  // ------------------------------------------------------------------ hands
  controls(grab, btns) {
    this.hold = { d: 0, t: 0 }; this.keys = new Set();
    this.letGo = () => { this.hold.d = 0; this.keys.clear(); if (this.play) this.play.soft = false; btns.forEach(b => b.classList.remove('dn')); this.finger = null; };
    const L = ['ArrowLeft', 'KeyA'], R = ['ArrowRight', 'KeyD'], T = ['ArrowUp', 'KeyW', 'KeyX'], B = ['KeyZ', 'KeyQ'], D = ['ArrowDown', 'KeyS'], all = new Set([...L, ...R, ...T, ...B, ...D, 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight']);
    this.onKey = (e) => {
      if (document.querySelector('.fun-card') || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, p = this.play;
      if (c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.leave(); return; }
      if (c === 'KeyR') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && this.mode === 'run') this.again(); return; }
      if (!all.has(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || this.mode !== 'run') { if (!e.repeat) this.keys.add(c); return; } this.keys.add(c);
      if (L.includes(c)) this.go(-1); else if (R.includes(c)) this.go(1); else if (T.includes(c)) p.turn(1); else if (B.includes(c)) p.turn(-1); else if (D.includes(c)) p.soft = true; else if (c === 'Space') p.drop(); else this.pull();
    };
    this.offKey = (e) => {
      const c = e.code; if (!this.keys.delete(c)) return; const h = (a) => a.some(k => this.keys.has(k));
      if (D.includes(c) && !h(D)) this.play.soft = false; if (L.includes(c) || R.includes(c)) { const d = (h(R) ? 1 : 0) - (h(L) ? 1 : 0); if (d !== this.hold.d) { this.hold.d = 0; if (d) this.go(d); } }
    };
    // a finger anywhere: drag to slide, tap to turn, flick down to drop (a slow pull down: faster)
    grab.addEventListener('pointerdown', (e) => { if (this.finger || this.mode !== 'run') return; this.finger = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0, slid: false, vy: 0, ly: e.clientY, lt: performance.now() }; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', (e) => {
      const f = this.finger, p = this.play; if (!f || e.pointerId !== f.id) return; const px = this.px * 0.92, now = performance.now(); f.far = Math.max(f.far, Math.hypot(e.clientX - f.x0, e.clientY - f.y0));
      if (now > f.lt) { f.vy = f.vy * 0.4 + (e.clientY - f.ly) / (now - f.lt) * 0.6; f.ly = e.clientY; f.lt = now; }
      while (Math.abs(e.clientX - f.x) > px) { const d = Math.sign(e.clientX - f.x); p.move(d); f.x += d * px; f.slid = true; f.y = e.clientY; }
      p.soft = e.clientY - f.y > px * 1.3 && f.vy < 1.1;
    });
    const up = (e) => { const f = this.finger, p = this.play; if (!f || e.pointerId !== f.id) return; this.finger = null; p.soft = false; if (e.type === 'pointercancel') return; const down = e.clientY - f.y0, now = performance.now(); if (now - f.lt > 130) f.vy = 0; if (f.far < 12 && now - f.t < 350) p.turn(1); else if (f.vy > 0.55 && down > 38 && down > Math.abs(e.clientX - f.x0) * 1.3) p.drop(); };
    grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
    for (const b of btns) {
      const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('dn'); if (this.mode !== 'run') return; if (k === 'l') this.go(-1); else if (k === 'r') this.go(1); else if (k === 't') this.play.turn(1); else this.play.drop(); });
      const off = () => { b.classList.remove('dn'); if (k === 'l' || k === 'r') this.hold.d = 0; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    }
  }
  go(d) { this.play.move(d); this.hold.d = d; this.hold.t = -0.17; }
  pull() { if (this.mode === 'run') this.play.pull(); }

  // ------------------------------------------------------------------ what happens, seen and heard
  wire() {
    const p = this.play, s = this.sound, on = p.on;
    on.spawn = (q) => { this.entered(q); if (p.landed === 0) this.tip('row'); else if (p.landed === 3) this.tip('bell'); else if (p.ropes && p.top >= 8) this.tip('rope'); };
    on.move = () => s.move(); on.turn = (d) => { s.turn(); this.vp.a += d * Math.PI / 2; }; on.rest = () => s.rest();
    on.land = (d) => {
      s.land(d); const a = { k: d.hard ? 0.2 : 0.1, v: 0, x: 0, y: 1e9 }; let x0 = 99, x1 = -99; const V = this.vp;
      for (const c of d.cells) { c.sq = a; c.x = c.c - 3; c.y = c.r; a.y = Math.min(a.y, c.r); x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); c.fl = 0.5; } a.x = (x0 + x1) / 2;
      if (d.hard && d.fell > 1) for (let x = x0; x <= x1; x++) this.bit({ k: SP.beam, x, y: a.y + d.fell / 2 + 0.5, w: 0.8, h: d.fell + 1, col: LIN[d.cells[0].k], o: 0.4, life: 0.22, add: 1 });
      for (let i = 0; i < (d.hard ? 9 : 4); i++) { const l = i % 2 ? 1 : -1; this.bit({ k: SP.puff, x: l > 0 ? x1 + 0.4 : x0 - 0.4, y: a.y + 0.15, z: 0.4, w: 0.7, col: DUST, o: 0.4, vx: l * (0.6 + Math.random() * 2.4), vy: Math.random() * 1.2, drag: 4, grow: 1.6, life: 0.45 }); }
      if (d.hard) this.shake = Math.max(this.shake, 0.05 + 0.012 * d.cells.length); this.vp = null;
      const w = this.swing[d.c], g = d.cells[0]; w.v += d.hit ? 5 : 1.4; w.f = Math.max(w.f, d.hit ? 1 : 0.25); g.ring = d.hit ? 1.3 : 0.6;
      if (d.hit) {                                        // the note goes up to its bell
        this.bit({ k: SP.note, x: g.x, y: g.r + 0.3, z: 0.6, w: 0.95, col: GOLD, o: 1, vy: Math.max(5, (H - g.r) * 1.7), life: 0.55 }); this.bit({ k: SP.ring, x: g.x, y: g.r, z: 0.6, w: 0.7, col: GOLD, o: 1, grow: 5, life: 0.4, add: 1 }); this.stars(g.x, g.r, 7, 4);
        this.bit({ k: SP.ring, x: g.x, y: H + 0.7, z: 0.2, w: 0.8, col: GOLD, o: 0.9, grow: 4, life: 0.5, add: 1, wait: 0.12 }); this.light();
      }
      if (V && d.hit && p.notes === 1) this.tipT = Math.min(this.tipT, 0.6); this.nums();
    };
    on.line = (l) => {
      const at = s.line(l); this.sung = { ...l, at, t: 0, i: 0 }; this.ropeK[p.ropes - 1] = -0.4; setTimeout(() => { if (this.on) s.ropeReady(); }, 60);
      this.swing.forEach(w => { w.f = Math.max(w.f, 0.4); });
    };
    on.rows = (d) => {
      s.rows(d); this.ui.ro.textContent = p.rows; this.bump(this.ui.nums); this.flash = Math.min(1, 0.25 * d.n); this.shake = Math.max(this.shake, d.n > 1 ? 0.06 * d.n : 0.03);
      d.rows.forEach((r, i) => { for (const n of d.tune[i]) { const x = n.c - 3 + (n.n - 1) / 2; this.bit({ k: SP.star, x, y: r, z: 0.5, w: 1.5, col: CREAM, o: 1, life: 0.3, wait: n.c * 0.045, add: 1 }); if (n.gold) this.bit({ k: SP.note, x: n.b - 3, y: r, z: 0.6, w: 0.8, col: GOLD, o: 1, vy: 7, life: 0.6, wait: n.b * 0.045 }); } for (let c = 0; c < W; c++) { const x = p.grid[r][c]; if (x) x.go = c * 0.045 + i * 0.012; } });
      d.tune.forEach(t => t.forEach(n => { const w = this.swing[n.b]; w.v += n.gold ? 3 : 1.2; w.f = Math.max(w.f, n.gold ? 0.8 : 0.4); }));
      if (d.n > 1) this.say(['', '', 'Two rows!', 'Three rows!', 'Four rows!', 'Five rows!'][Math.min(5, d.n)] && (d.n > 5 ? `${d.n} rows!` : ['', '', 'Two rows!', 'Three rows!', 'Four rows!', 'Five rows!'][d.n]), `+${d.pts.toLocaleString()}`);
      const l = p.level; if (l > this.level) { this.level = l; if (d.n < 2) this.say('Faster!', `${p.rows} rows`); } this.nums();
    };
    on.cleared = (rows) => { for (const r of rows) for (let c = 0; c < W; c++) for (let i = 0; i < 2; i++) this.bit({ k: i ? SP.puff : SP.star, x: c - 3 + (Math.random() - 0.5) * 0.7, y: r + (Math.random() - 0.5) * 0.6, z: 0.4, w: i ? 0.8 : 0.42, col: i ? DUST : GOLD, o: i ? 0.25 : 1, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 5, g: i ? 0 : 9, drag: 1.5, life: 0.55, add: i ? 0 : 1 }); s.settle(rows.length); };
    on.pull = (d) => { s.pull(); this.tug = 1; this.shake = 0.32; this.swing.forEach((w, i) => { w.v += (i % 2 ? -1 : 1) * 9; w.f = 1; }); this.drops = true; for (const row of p.grid) for (const x of row) if (x) x.wait = 0.34 + x.c * 0.022 + Math.random() * 0.05; if (d.saved) this.say('Saved by the bell!', 'The rope pulled itself'); if (this.said.rope) this.tipT = Math.min(this.tipT, 0.3); };
    on.over = () => this.finish();
  }
  entered(q) { if (q) this.vp = { x: q.x, y: q.y + 2.2, a: 0, s: 0.55 }; this.nx = [1, 1, 1]; }
  words(song, line) { const L = SONGS[song].lines[line], u = this.ui; u.title.textContent = SONGS[song].name; u.words.innerHTML = L.map(n => `<i>${n.s.replace(/-$/, '')}</i>${n.s.endsWith('-') ? '' : ' '}`).join(''); this.syl = [...u.words.children]; this.showing = [song, line]; this.light(); }
  light() { const p = this.play; if (this.sung || this.showing[0] !== p.song || this.showing[1] !== p.line) return; this.syl.forEach((e, i) => { e.className = i < p.note ? 'lit' : i === p.note ? 'ask' : ''; }); }
  nums() { this.ui.sc.textContent = this.play.score.toLocaleString(); this.ui.ro.textContent = this.play.rows; this.goal(); }
  // the next thing to beat: a medal, or your own best once you have gold; reaching it is worth a cheer
  goal() {
    const v = this.play.score, up = [...MEDALS].reverse(), i = up.findIndex(m => v < m[1]), best = this.rec.best || 0, at = i < 0 ? up.length : i;
    if (this.aimed !== undefined && at > this.aimed) { const n = up[at]; this.cheer(up[at - 1][0][0].toUpperCase() + up[at - 1][0].slice(1) + '!', n ? `Next: ${n[0]}, ${n[1].toLocaleString()}` : 'A full peal'); }
    else if (best > 4000 && v > best && !this.beaten) { this.beaten = true; this.cheer('Your best yet!'); }
    const same = this.aimed === at; this.aimed = at; const from = at ? up[at - 1][1] : 0, m = up[at], to = m ? m[1] : Math.max(best, v);
    if (!same) { this.ui.coin.style.background = { bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)' }[m ? m[0] : 'gold']; this.ui.aim.textContent = m ? to.toLocaleString() : 'Gold!'; this.ui.bar.style.transition = 'none'; }
    this.ui.bar.style.transform = `scaleX(${m ? clamp((v - from) / (to - from), 0, 1).toFixed(3) : 1})`; if (!same) { void this.ui.bar.offsetWidth; this.ui.bar.style.transition = ''; }
  }
  cheer(t, small) { setTimeout(() => { if (!this.on || this.mode !== 'run') return; this.say(t, small); this.fun.sfx.fanfare('silver'); this.swing.forEach((w, i) => { w.v += (i % 2 ? -1 : 1) * 6; w.f = 1; }); for (let c = 0; c < W; c++) this.stars(c - 3, H, 4, 5); }, 900); }
  bump(e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  say(t, small = '') { const e = this.ui.shout; e.innerHTML = `${t}${small ? `<small>${small}</small>` : ''}`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  tip(k) { if (this.said[k] || (this.rec.rounds || 0) > 2 || this.tipT > 0) return; this.said[k] = true; this.ui.tip.innerHTML = TIPS[k][byHand() ? 1 : 0]; this.ui.tip.classList.add('on'); this.tipT = 6; }
  bit(b) { if (this.bits.length > 380) return; b.t = -(b.wait || 0); b.a = b.a || 0; this.bits.push(b); }
  stars(x, y, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3; this.bit({ k: SP.star, x, y, z: 0.6, w: 0.35 + Math.random() * 0.3, col: GOLD, o: 1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 1.5, g: 7, drag: 1.6, life: 0.6, add: 1 }); } }

  // ------------------------------------------------------------------ the end
  finish() {
    const p = this.play, R = this.rec, fun = this.fun, medal = (MEDALS.find(m => p.score >= m[1]) || ['none'])[0], first = !R.rounds, best = p.score > (R.best || 0), old = R.best;
    let pts = Math.min(80, Math.round(p.rows * 1.2)) + (first ? 40 : 0); if (ORDER.indexOf(medal) > ORDER.indexOf(R.medal || 'none')) { pts += { gold: 150, silver: 80, bronze: 40 }[medal]; R.medal = medal; }
    R.rounds = (R.rounds || 0) + 1; if (best) R.best = p.score; R.rows = Math.max(R.rows || 0, p.rows); fun.save(); this.letGo();
    this.result = { medal, best: best && !!old, pts }; this.mode = 'end'; this.mt = 0; this.shown = -1; this.showed = false; this.sound.stop(); this.sound.over(); this.shake = 0.3; this.el.classList.add('end'); this.ui.tip.classList.remove('on');
    bus.emit('tower', { phase: 'done', score: p.score, rows: p.rows });
  }
  results() {
    const p = this.play, r = this.result, next = [...MEDALS].reverse().find(m => p.score < m[1]), n = p.lines, S = this.fun.g.share, vs = S && S.versus('tower', p.score);
    this.card = this.fun.ui.card(`<div class="k">McFarland Bell Tower</div><h2>${r.medal === 'gold' ? 'A full peal!' : r.medal === 'none' ? 'The bells are quiet again' : 'Well rung!'}</h2>
      ${r.medal === 'none' ? '' : `<div class="medal" style="background:${{ gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }[r.medal]}">${r.medal[0].toUpperCase()}</div>`}
      <div class="big">${p.score.toLocaleString()}</div>${vs && vs.won ? '<div class="nb">You beat your friend!</div>' : r.best ? '<div class="nb">Best score</div>' : ''}
      <div class="rows">${vs ? `<div><span>Your friend</span><b>${vs.beat.toLocaleString()}</b></div>` : ''}<div><span>Rows</span><b>${p.rows}</b></div><div><span>Most rows at once</span><b>${p.best}</b></div><div><span>Lines of song</span><b>${n}</b></div>${next ? `<div><span>${next[0][0].toUpperCase() + next[0].slice(1)} medal</span><b>${next[1].toLocaleString()}</b></div>` : ''}</div><div class="rew">${ACORN}+${r.pts}</div>`,
    [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => { this.card = null; this.again(); } }, ...this.fun.games.onward('tower', () => { this.card = null; this.leave(); }), { label: 'Leave', key: 'Esc', code: 'Escape', fn: () => { this.card = null; this.leave(); } }]);
    if (S && p.score > 0) this.fun.ui.dare(this.card, (b) => S.game('tower', p.score, b)); setTimeout(() => this.fun.award(r.pts, 'The Full Peal', { noFx: true }), 400);
  }

  // ------------------------------------------------------------------ each frame
  update(dt) {
    this.t += dt; const g = this.g, night = U.uNight.value;
    if (!this.on) {
      const P = g.player.pos, d = Math.hypot(P.x - this.spot.x, P.z - this.spot.z), mk = this.mark; mk.visible = d < 140 && g.state === 'play' && !g.indoors; if (mk.visible) mk.position.y = 3.4 + Math.abs(Math.sin(this.t * 2.6)) * 0.14;
      const lit = Math.min(1, (this.rec.rows || 0) / 80), show = lit > 0 && night > 0.05 && !g.indoors; if (show) this.outer(true);
      if (this.lights) { this.lights.visible = show; if (show) this.lamp(lit, night, 0); }
      return;
    }
    const p = this.play; this.mt += dt; light.uT.value = this.t;
    if (this.mode === 'in' && this.mt > 1.7) { this.mode = 'run'; this.mt = 0; this.el.classList.remove('in'); this.entered(p.p); this.tip('row'); }
    if (this.mode === 'run') {
      if (this.bot) this.bot(dt);
      if (this.hold.d) { this.hold.t += dt; while (this.hold.t > 0) { this.hold.t -= 0.042; if (!p.move(this.hold.d)) { this.hold.t = Math.min(this.hold.t, 0); break; } } }
      p.step(dt); if (!this.on) return; if (this.mode === 'run') this.sound.update(p.level);
    }
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.ui.tip.classList.remove('on');
    if (this.sung) { const s = this.sung; s.t += dt; if (this.showing[0] === s.song && this.showing[1] === s.line) while (s.i < s.at.length && s.t >= s.at[s.i]) { const e = this.syl[s.i], c = SONGS[s.song].lines[s.line][s.i].c; if (e) { e.className = 'lit sung'; } this.swing[c].v += 4; this.swing[c].f = 1; s.i++; } if (s.t > s.at[s.at.length - 1] + 0.7) { this.sung = null; this.words(p.song, p.line); } }
    if (this.mode === 'end') {
      const n = Math.min(H + 3, Math.floor((this.mt - 0.5) / 0.07)); while (this.shown < n) { const r = ++this.shown; const row = p.grid[r]; if (row && row.some(Boolean)) { for (const x of row) if (x) { x.fl = 1.4; } if (r % 2 === 0) this.sound.ring((r >> 1) % W, 0.12); } }
      if (this.mt > 3.2 && !this.showed) { this.showed = true; this.results(); }
    }
    this.camera(dt); this.draw(dt);
  }
  lamp(fill, on, pulse) { for (const m of this.lights.children) { const u = m.material.uniforms; u.uFill.value = fill * 1.02; u.uOn.value = on; u.uPulse.value = pulse; } }
  camera(dt) {
    const g = this.g, c = g.camera, w = innerWidth, h = innerHeight, tall = w < h, hand = byHand();
    const T = tall ? 112 : h < 500 ? 8 : 16, B = tall && hand ? 112 : h < 500 ? 8 : 16, room = (h - T - B) / h;
    let dist = Math.max((HIGH - LOW) * S / (2 * TAN * room), SIDE * S / (TAN * c.aspect)); this.px = h / (2 * TAN * dist / S);
    const mid = (HIGH + LOW) / 2 * S + FOOT, yc = (B - T) / h; let cy = mid - yc * TAN * dist, cx = 0, rise = -2.6;
    this.away += ((this.mode === 'end' ? 1 : 0) - this.away) * near(this.mode === 'end' ? 1.5 : 6, dt); const a = ss(0, 1, this.away); dist *= 1 + a * 1.35; cy += ((tall ? 34 : 32) - cy) * a; rise += a * -8; cx = a * dist * 0.22; const aside = tall ? 0 : a * dist * TAN * c.aspect * 0.62;      // (at the end the tower stands beside the card)
    const V = this.vp, lean = V ? (V.x + MID[this.play.p ? this.play.p.k : 0] - 3) * 0.055 : 0; this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * near(5, dt); this.shake = Math.max(0, this.shake - dt * 0.55);
    const sh = this.shake * 0.5, lift = g.terrain && g.terrain.k ? g.terrain.warp(CX, CZ) : 0, place = (x, y, z, out) => out.set(x * FACE, y, z * FACE).applyAxisAngle(THREE.Object3D.DEFAULT_UP, PHI).add(this.look.set(CX, lift, CZ));
    const pos = place(cx + aside + this.lean + (Math.random() - 0.5) * sh, cy + rise + Math.sin(this.t * 31) * sh, dist, this.v), px = pos.x, py = pos.y, pz = pos.z, look = place(this.lean * 0.3 + aside, cy + Math.sin(this.t * 31) * sh, 0, this.sun); let fov = FOV;
    c.position.set(px, py, pz); c.lookAt(look);
    if (this.mode === 'in') {                            // up from where you stood, out over the lawn and round to the gap
      const k = ss(0, 1.6, this.mt), o = this.cam0, e = 1 - k, mx = o.p.x + (px - o.p.x) * 0.75, my = o.p.y + (py - o.p.y) * 0.15, mz = pz + (pz - CZ) * 0.35; this.q.copy(c.quaternion);
      c.position.set(o.p.x * e * e + 2 * mx * e * k + px * k * k, o.p.y * e * e + 2 * my * e * k + py * k * k, o.p.z * e * e + 2 * mz * e * k + pz * k * k); c.lookAt(look); this.q.copy(c.quaternion); c.quaternion.slerpQuaternions(o.q, this.q, ss(0, 0.6, this.mt / 1.6)); fov = o.fov + (FOV - o.fov) * k;
    }
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    const R = g.rig; (R._nearAt || (R._nearAt = new THREE.Vector3())).copy(c.position); R.setNear(this.mode === 'in' ? R.near0 : Math.max(R.near0, dist - 7));
    this.tall = tall; const half = Math.round(7.35 * this.px); if (half !== this.half) { this.half = half; this.el.style.setProperty('--half', half + 'px'); }
    // the Pull button hangs at the rope's grip
    c.updateMatrixWorld(); const y = 5.1, rx = tall ? -4.9 : -5.3, rp = place(rx * S, y * S + FOOT, 4.1 * S, this.v).project(c), rb = this.ui.rope; const X = Math.max(46, Math.round((rp.x + 1) / 2 * w)), Y = Math.round((1 - rp.y) / 2 * h); if (X !== this.rX || Y !== this.rY) { this.rX = X; this.rY = Y; rb.style.transform = `translate(${X}px,${Y}px) translate(-50%,0)`; }
    rb.classList.toggle('on', this.play.ropes > 0 && this.mode === 'run'); rb.classList.toggle('hot', this.play.top > 10);
    // where the sun and you are, seen from the bricks
    light.uSun.value.copy(U.uSunDir.value).applyQuaternion(this.inv); light.uSun.value.z = Math.max(0.35, light.uSun.value.z); light.uSun.value.normalize();
    light.uCam.value.copy(c.position).sub(this.look.set(CX, FOOT + lift, CZ)).applyQuaternion(this.inv).divideScalar(S);
  }
  draw(dt) {
    const p = this.play, B = this.bricks, Q = this.bells, R = this.ropes, F = this.under, O = this.over, t = this.t, night = U.uNight.value, run = this.mode !== 'end'; B.begin(); Q.begin(); R.begin(); F.begin(); O.begin();
    const inK = this.mode === 'in' ? ss(0.8, 1.7, this.mt) : 1, ask = p.ask.c, jit = p.phase === 'pull' && p.pt > 0.45 ? Math.sin(t * 70) * 0.07 : 0;
    const little = (x, y, z, s, sw, fl, dim = 1) => Q.put(x, y + 0.22 * s, z, 0.175 * s, 0.2 * s, 0.175 * s, sw, GOLD, 0, Math.max(fl, 0.05 + 0.2 * night), 1, 0, dim);
    // ---- the pile
    let settled = 0;
    for (let r = 0; r < p.grid.length; r++) for (let c = 0; c < W; c++) {
      const b = p.grid[r][c]; if (!b) continue; if (b.y === undefined) { b.y = b.r; b.x = b.c - 3; b.v = 0; }
      b.v = b.v || 0; if (b.wait > 0) b.wait -= dt; else if (b.y > b.r) { b.v += 95 * dt; b.y -= b.v * dt; if (b.y <= b.r) { b.y = b.r; if (b.v > 5) { settled++; b.fl = Math.max(b.fl || 0, 0.12); if (p.phase === 'pull') { b.sq = { k: 0.12, v: 0, x: b.x, y: b.r }; this.bit({ k: SP.puff, x: b.x, y: b.r - 0.4, z: 0.4, w: 0.7, col: DUST, o: 0.3, vx: (Math.random() - 0.5) * 3, vy: 0.5, drag: 4, grow: 1.5, life: 0.4 }); } } b.v = 0; } }
      let sx = 1, sy = 1, x = b.x, y = b.y; const a = b.sq;
      if (a) { if (a.tt !== t) { a.tt = t; a.v += (-a.k * 420 - a.v * 19) * dt; a.k += a.v * dt; } sy = 1 - a.k; sx = 1 + a.k * 0.45; y = a.y - 0.5 + (y - a.y + 0.5) * sy; x = a.x + (x - a.x) * sx; if (Math.abs(a.k) < 0.002 && Math.abs(a.v) < 0.05) b.sq = null; }
      b.fl = Math.max(0, (b.fl || 0) - dt * 3.2); b.ring = Math.max(0, (b.ring || 0) - dt * 1.4); let fl = b.fl;
      if (b.go !== undefined) { b.go -= dt; if (b.go < 0) { const k = -b.go; fl = Math.max(fl, k < 0.07 ? k / 0.07 : 1.15); const z = 1 + 0.10 * Math.sin(Math.min(1, k / 0.16) * Math.PI); sx *= z; sy *= z; if (b.r >= 2 && p.pt < 0.1) { const e = Math.max(0.02, p.pt / 0.1); sy *= e; } } if (b.foot || p.phase !== 'ring') b.go = undefined; }
      const f = b.foot ? 0.10 + 0.05 * Math.sin(t * 2 + b.c) : 0, col = b.foot ? GOLD : LIN[b.k]; x += jit * (r % 2 ? 1 : -1) * Math.min(1, r / 5);
      F.put(SP.shade, x + 0.13, y + 0.5 - 0.16, -0.36, 1.5, 1.5, BLACK, 0.55);
      B.put(x, y + 0.5, 0, sx, sy, 1, 0, col, b.j, Math.max(fl, f) + (b.gold ? 10 : 0), b.foot ? 1 : 0.62, b.id % 13); if (b.gold) little(x, y + 0.5, 0.3, 1, Math.sin(t * 17) * b.ring * 0.7, Math.min(1, fl), 1);
    }
    if (settled) this.sound.settle(settled);
    // ---- the piece on its way, and where it will land
    const q = p.p, V = this.vp;
    if (q && V && run) {
      V.x += (q.x - V.x) * near(34, dt); V.y += (q.y - V.y) * near(p.soft ? 45 : 26, dt); V.a *= 1 - near(26, dt); V.s += (1 - V.s) * near(16, dt);
      const C = SHAPES[q.k][q.turn], J = JO[q.k][q.turn], m = MID[q.k], ca = Math.cos(V.a), sa = Math.sin(V.a), y0 = p.under(), g0 = C[0], hit = q.x + g0[0] === ask, col = LIN[q.k];
      if (inK > 0.99) {
        if (y0 !== q.y || p.phase === 'fall') C.forEach(([a, b], i) => { O.put(SP.ghost, q.x + a - 3, y0 + b + 0.5, 0.02, 1, 1, i === 0 && hit ? GOLD : col, i === 0 && hit ? 1 : 0.85, 0, 0, J[i]); });
        O.put(SP.ring, q.x + g0[0] - 3, y0 + g0[1] + 0.5, 0.05, 0.62 + (hit ? 0.1 * Math.sin(t * 9) : 0), 0.62 + (hit ? 0.1 * Math.sin(t * 9) : 0), GOLD, hit ? 1 : 0.75);
        const xs = new Map(); C.forEach(([a, b]) => { const k = xs.get(a); if (k === undefined || b < k) xs.set(a, b); }); for (const [a, b] of xs) { const top = V.y + b, bot = y0 + b; if (top - bot > 0.3) F.put(SP.beam, V.x + a - 3, (top + bot) / 2, -0.3, 0.9, top - bot, col, 0.13, 0.6); }
      }
      C.forEach(([a, b], i) => {
        const dx = (a - m) * V.s, dy = (b - m) * V.s, x = V.x + m - 3 + dx * ca - dy * sa, y = V.y + m + 0.5 + dx * sa + dy * ca, rest = p.lt > 0 ? 0.10 + 0.08 * Math.sin(t * 24) : 0;
        F.put(SP.shade, x + 0.2, y - 0.26, -0.35, 1.6, 1.6, BLACK, 0.45); B.put(x, y, 0.05, V.s, V.s, 1, V.a, col, J[i], rest + (i ? 0 : 10), 0.62, q.k); if (!i) little(x, y, 0.36, V.s, Math.sin(t * 5) * 0.16 - (q.x - V.x) * 0.5, hit ? 0.3 + 0.2 * Math.sin(t * 9) : 0);
      });
    }
    // ---- the next ones, hanging at the right
    const nx = this.tall ? 4.92 : 5.62; F.put(SP.shade, nx, 10.6, 3.7, 3.3, 12.6, BLACK, 0.62 * inK);
    for (let i = 0; i < 3; i++) {
      this.nx[i] *= 1 - near(9, dt); const k = p.next[i], [mx, my, ew, eh] = EXT[k][0], s = Math.min(i ? 0.42 : 0.56, (i ? 1.35 : 1.7) / ew), y = [12.6, 9.4, 6.8][i] - this.nx[i] * 2.6, sw = Math.sin(t * 1.6 + i) * 0.03 + this.nx[i] * 0.12 * Math.sin(t * 14), J = JO[k][0], x0 = nx, top = H + 0.4;
      R.put(x0, (top + y + eh * s / 2) / 2, 3.95, 0.03, top - y - eh * s / 2, 0.03, 0, OAK, 0, 0, 0.3);
      SHAPES[k][0].forEach(([a, b], j) => { const dx = (a - mx) * s, dy = (b - my) * s, x = x0 + dx - dy * sw, yy = y + dy + dx * sw; B.put(x, yy, 4.1, s, s, s, sw, LIN[k], J[j], j ? 0 : 10, 0.62, k, i ? 0.85 : 1); if (!j) little(x, yy, 4.1 + 0.3 * s, s, sw * 2, 0); });
    }
    // ---- the seven bells
    for (let c = 0; c < W; c++) {
      const w = this.swing[c], on = run && inK > 0.99 && c === ask, r = 0.455 - c * 0.018, y = H + 1.42; w.v += (-w.a * 95 - w.v * 2.1) * dt; w.a = clamp(w.a + w.v * dt * 0.55, -0.62, 0.62); w.f = Math.max(0, w.f - dt * 1.8);
      if (on) O.put(SP.puff, c - 3, y - 0.45, -0.2, 2.7, 2.7, WARM, 0.42 + 0.16 * Math.sin(t * 5), 1);
      Q.put(c - 3, y, -0.45, r, r * 1.18, r, w.a + (on ? Math.sin(t * 5) * 0.05 : 0), on ? GOLD : BRONZE, 0, Math.min(1, w.f * 0.6 + (on ? 0.32 + 0.16 * Math.sin(t * 5) : 0)), 0.85, c); Q.put(c - 3 + Math.sin(w.a * 1.7) * 0.62, y - 0.15 - Math.cos(w.a * 1.7) * 0.66, -0.45, 0.075, 0.09, 0.075, 0, OAK, 0, 0, 0.6);
    }
    // ---- the ropes: one that is ready hangs low and bright
    this.tug = Math.max(0, this.tug - dt * 1.4); const tug = Math.sin(Math.min(1, (1 - this.tug) * 2.2) * Math.PI) * (this.tug > 0 ? 1.7 : 0);
    for (let i = 0; i < 2; i++) {
      const on = p.ropes > i, k = this.ropeK[i] += ((on ? 1 : 0) - this.ropeK[i]) * near(7, dt), x = this.tall ? -4.62 - i * 0.62 : -4.9 - i * 0.85 + Math.sin(t * 1.3 + i * 2) * 0.05, y = 9.6 - k * 2.2 - (i === Math.max(0, p.ropes) ? tug : 0), z = 4.1, dim = 0.32 + 0.68 * clamp(k, 0, 1), gl = on ? 0.05 + 0.05 * Math.sin(t * 4) : 0;
      R.put(x, (y + 1.6 + H + 16) / 2, z, 0.05, H + 14.4 - y, 0.05, 0, OAK, 0, 0, 0.05, 0, 0.4 + 0.6 * dim); for (let j = 0; j < 6; j++) R.put(x, y + 1.45 - j * 0.31, z, 0.17 - Math.abs(j - 2.5) * 0.012, 0.32, 0.17 - Math.abs(j - 2.5) * 0.012, 0, [ORANGE, CREAM, NAVY][j % 3], 0, gl, 0.05, 0, dim); R.put(x, y - 0.75, z, 0.045, 0.9, 0.045, 0, OAK, 0, 0, 0.05, 0, dim);
      if (on) O.put(SP.puff, x, y + 0.65, z + 0.1, 1.7, 3.4, WARM, 0.22 + 0.08 * Math.sin(t * 4), 1);
    }
    // ---- sparks and dust
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.t += dt; if (b.t < 0) continue; const k = b.t / b.life; if (k >= 1) { this.bits[i] = this.bits[this.bits.length - 1]; this.bits.pop(); continue; } const d = Math.max(0, 1 - (b.drag || 0) * dt); b.vx = (b.vx || 0) * d; b.vy = (b.vy || 0) * d - (b.g || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt; const s = 1 + (b.grow || 0) * k, o = b.o * (b.k === SP.note ? Math.min(1, (1 - k) * 3) : 1 - k); O.put(b.k, b.x, b.y + (b.k === SP.beam ? 0 : 0.5), b.z || 0.3, b.w * s, (b.h || b.w) * s, b.col, o, b.add || 0, b.a); }
    B.end(); Q.end(); R.end(); F.end(); O.end();
    // ---- the light round the gap: how far to the next step up; and up the tower outside
    const every = RULES.every, to = p.over ? 1 : (p.rows % every) / every; this.fill += (to - this.fill) * near(to < this.fill ? 14 : 5, dt); this.flash = Math.max(0, this.flash - dt * 1.7); this.high += ((run && p.top > 10 ? Math.min(1, (p.top - 10) / 3) : 0) - this.high) * near(4, dt);
    if (run && p.top > 12 && (this.beat = (this.beat || 0) - dt) < 0) { this.beat = 0.9; this.sound.danger(); }
    for (const m of [this.edge, this.halo]) { const u = m.material.uniforms; u.uFill.value = this.fill; u.uBase.value = 0.24; u.uOn.value = inK; u.uPulse.value = this.flash * 2; }
    const u = this.pane.material.uniforms; u.uAsk.value += (ask - u.uAsk.value) * near(18, dt); u.uAskOn.value = run && inK > 0.99 ? 1 : 0; u.uHigh.value = this.high; u.uFlash.value = this.flash;
    this.lights.visible = true; const best = Math.min(1, p.rows / 80); this.lit = this.mode === 'end' ? this.lit + (Math.max(best, 0.06) - this.lit) * near(1.6, dt) : best; this.lamp(this.lit, 0.35 + 0.65 * Math.max(night, this.away), this.flash * 1.5);
  }
}
