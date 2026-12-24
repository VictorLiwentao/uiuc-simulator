// Through the Observatory's telescope: a star map, four big round worlds (world/), and the Four Moons: small round worlds you run all the way round. body.js has the walking on a ball,
// play.js what happens, quad.js the first world, draw.js how it looks. This file is the telescope on the lawn, the way in
// and out, the camera, the words on screen and the result. While you are up there the campus stands still (main.js:
// game.space), and you stand by the telescope on it.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { byHand } from '../input.js';
import { freeMouse } from '../mouse.js';
import { bus } from '../bus.js';
import { U } from '../env.js';
import { TU } from '../terrain.js';
import { ACORN, fmtTime } from '../fun/ui.js';
import { FootPose } from '../footpose.js';
import { Play } from './play.js';
import { quadPlanet } from './quad.js';
import { PlanetScene, chamfer } from './draw.js';
import { PlanetSound } from './sound.js';
import { Stage, starMap, loadPictures } from './world/stage.js';
import { SkyWorlds } from './skyworlds.js';
import { WORLDS } from './world/list.js';

export const SPOT = { x: 71.5, z: 236.5, yaw: 0.9 };   // (the telescope, on the lawn by the Observatory)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = () => new THREE.Vector3();
const LEAF = '<svg viewBox="0 0 24 24"><path d="M12 2c6 4 7 11 0 17C5 13 6 6 12 2z" fill="#ffb52e" stroke="#b8620c" stroke-width="1.4"/><path d="M12 7v15" stroke="#b8620c" stroke-width="1.6" stroke-linecap="round"/></svg>', SHARD = '<svg viewBox="0 0 24 24"><path d="M12 2l6 8-6 12L6 10z" fill="currentColor" stroke="#dff8ff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const CSS = `
#planet { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; } #planet.on { display: block; }
#planet .tl { position: absolute; top: calc(18px + var(--sat)); left: calc(20px + var(--sal, 0px)); display: flex; gap: 10px; align-items: center; }
#planet .chip { display: flex; align-items: center; gap: 8px; padding: 7px 16px 7px 10px; border-radius: 999px; background: rgba(10,18,36,.72); font-weight: 800; font-size: calc(19px * var(--s)); font-variant-numeric: tabular-nums; } #planet .chip svg { width: 1.25em; height: 1.25em; } #planet .chip small { font-weight: 700; opacity: .7; font-size: .72em; }
#planet .gl { padding: 7px 12px; gap: 4px; } #planet .gl svg { color: rgba(160,220,255,.16); transition: color .3s; } #planet .gl svg.got { color: #7fe3ff; filter: drop-shadow(0 0 5px #5fd8ff); }
#planet .chip.pop { animation: planetPop .3s; } @keyframes planetPop { 40% { transform: scale(1.16); } } #planet .time { padding: 7px 16px; }
#planet .tip { position: absolute; left: 0; right: 0; margin: 0 auto; width: fit-content; box-sizing: border-box; bottom: calc(26px + var(--sab)); transform: translateY(8px); padding: 10px 20px; border-radius: 14px; background: #fff6e2; color: #101d36; font-weight: 700; font-size: calc(17px * var(--s)); opacity: 0; transition: opacity .25s, transform .25s; max-width: min(88vw, 620px); text-align: center; text-wrap: balance; } #planet .tip.on { opacity: 1; transform: none; }
#planet .tip kbd { font-family: var(--ui); font-weight: 800; font-size: .88em; border: 1.5px solid rgba(16,29,54,.45); border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; }
#planet .name { position: absolute; left: 0; right: 0; top: 21%; text-align: center; font: 800 calc(46px * var(--s))/1.1 var(--ui); letter-spacing: .01em; text-shadow: 0 2px 18px rgba(0,0,20,.7); opacity: 0; transition: opacity .5s; } #planet .name.on { opacity: 1; }
#planet .x { position: absolute; top: calc(18px + var(--sat)); right: calc(20px + var(--sar)); pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); color: #fff6e2; background: rgba(10,18,36,.72); border: 1px solid rgba(255,246,226,.2); border-radius: 999px; padding: 0 18px; min-height: 44px; cursor: pointer; } #planet .x kbd { font-family: var(--ui); opacity: .65; margin-left: 6px; }
#planet.touch .tip { bottom: auto; top: calc(84px + var(--sat)); } #planet.end .tip, #planet.end .x { display: none; }
body.offworld #ttravel, body.offworld #tbtns .tb:not([data-role="jump"]):not([data-role="wave"]), body.offworld.off-end #touch { display: none !important; } body.offworld #tbtns { grid-template-columns: repeat(2, 84px); gap: 14px; } body.offworld #tbtns .tb { width: 84px; height: 84px; font-size: 16px; }
#lens { position: fixed; inset: 0; z-index: 90; pointer-events: none; display: none; }
@media (pointer: coarse) and (max-height: 500px) { #planet .chip { font-size: 15px; padding: 5px 12px 5px 8px; } #planet .tl { gap: 6px; } #planet .tip { font-size: 14px; } #planet.touch .tip { top: calc(62px + var(--sat)); } }
@media (max-width: 700px) and (orientation: portrait) { #planet .chip { font-size: 15px; padding: 6px 11px 6px 8px; } #planet .tl { gap: 6px; left: 12px; } #planet .name { font-size: 34px; } }
`;

export class Planets {
  get level() { return this.play ? this.play.pieces : 0; }   // (the music adds players: music.js)
  constructor(fun) { this.fun = fun; this.g = fun.g; this.on = false; this.t = 0; this.pose = new FootPose(); this.v = V(); this.v2 = V(); this.v3 = V(); this.scope(); this.high = new SkyWorlds(fun); }
  rec() { const s = this.fun.s; s.planets = s.planets || {}; return s.planets.quad || (s.planets.quad = {}); }
  // the public telescope: brass on an iron stand, on a round of paving, looking up
  scope() {
    const g = this.g, G = this.stand = new THREE.Group(); G.name = 'telescope'; const parts = [], br = new THREE.MeshStandardMaterial({ color: '#c8923a', metalness: 0.8, roughness: 0.3 }), iron = new THREE.MeshStandardMaterial({ color: '#23282e', metalness: 0.5, roughness: 0.5 }), add = (geo, m, p = G) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
    add(chamfer(1.7, 0.1, 1.7, 0.03), new THREE.MeshStandardMaterial({ color: '#b9b0a0', roughness: 0.9 })).position.y = -0.02; add(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 24), iron).position.y = 0.13; add(new THREE.CylinderGeometry(0.075, 0.11, 1.0, 16), iron).position.y = 0.66; add(new THREE.SphereGeometry(0.13, 18, 12), br).position.y = 1.2;
    const T = this.tube = new THREE.Group(); T.position.y = 1.36; T.rotation.x = 0.62; G.add(T);   // (the glass up at the sky, the eyepiece at your eye; it pointed at the lawn)
     const cyl = (r0, r1, l, z, m = br) => { const q = add(new THREE.CylinderGeometry(r0, r1, l, 28).rotateX(Math.PI / 2), m, T); q.position.z = z; return q; }; cyl(0.125, 0.115, 0.8, -0.35); cyl(0.15, 0.15, 0.16, -0.78); cyl(0.09, 0.085, 0.5, 0.28); cyl(0.105, 0.105, 0.05, 0.05); cyl(0.055, 0.055, 0.18, 0.6); cyl(0.075, 0.05, 0.05, 0.71, iron);
    const lens = add(new THREE.CircleGeometry(0.13, 28).rotateY(Math.PI), new THREE.MeshStandardMaterial({ color: '#0d2238', emissive: '#3fb8ff', emissiveIntensity: 0.6, roughness: 0.05, metalness: 0.6 }), T); lens.position.z = -0.862;
    G.position.set(SPOT.x, 0, SPOT.z); G.rotation.y = -SPOT.yaw; g.scene.add(G);
    this.mark = this.fun.fx.marker('★', 0.045); this.mark.position.set(SPOT.x, 2.6, SPOT.z); this.mark.visible = false; g.scene.add(this.mark);
  }
  prompt(P) { if (this.on || this.g.indoors) return null; const d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z); return d < 2.4 && P.y < 1.5 ? { d: d - 0.2, label: 'Look into the telescope', onInteract: () => this.choose() } : null; }
  // where to? Then there
  async choose() {
    const g = this.g, fun = this.fun; if (this.on || this.busy || this.choosing) return; if (fun.races.run || fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    this.choosing = true; const was = g.state; g.state = 'chimes'; if (document.pointerLockElement && !document.pointerLockElement.id) freeMouse(); fun.sfx.secret(); const r = this.rec(), id = await loadPictures().then(() => starMap(fun, r.time ? fmtTime(r.time) : '')); this.choosing = false; g.state = was === 'chimes' ? 'play' : was; if (id) this.enter(id);
  }
  // a big world: built the first time, let go when you go to another one
  async world(id) { if (this.stage && this.stage.id === id) return this.stage; if (this.stage) { if (this.stage.view) this.stage.view.dispose(); this.stage = null; } const s = new Stage(this, WORLDS.find(w => w.id === id)); await s.build(); return (this.stage = s); }

  // ------------------------------------------------------------------ in and out
  // the screen parts (the lens closes before the world is built)
  dress() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const el = this.el = document.createElement('div'); el.id = 'planet';
    el.innerHTML = `<div class="tl"><div class="chip lf">${LEAF}<span>0</span><small></small></div><div class="chip gl">${SHARD.repeat(3)}</div><div class="chip time">0:00.0</div></div><div class="name"></div><div class="tip"></div><button class="x">Leave${isTouch ? '' : '<kbd>Esc</kbd>'}</button>`;
    document.body.append(el); const q = (s) => el.querySelector(s); this.ui = { lf: q('.lf'), n: q('.lf span'), of: q('.lf small'), gl: q('.gl'), time: q('.time'), tip: q('.tip'), name: q('.name') }; q('.x').onclick = () => this.leave();
    this.lens = document.createElement('div'); this.lens.id = 'lens'; document.body.append(this.lens);
    this.onKey = (e) => { if (this.W) { this.W.key(e); return; } if (document.querySelector('.fun-card')) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.leave(); } else if (e.code === 'KeyR' && !e.repeat && this.mode === 'run') { e.preventDefault(); this.again(); } };
  }
  build() {
    this.play = new Play(quadPlanet()); this.view = new PlanetScene(this.g, this.play); this.sound = new PlanetSound(this.fun.sfx); this.wire(); this.ui.of.textContent = '/ ' + this.play.leaves.length;
  }
  // the round of the telescope closing (k 1 to 0) and opening again
  iris(k) { const s = this.lens.style; if (k >= 1) { s.display = 'none'; return; } const r = Math.max(0, k) ** 1.6 * 72; s.display = 'block'; s.background = `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, r - 0.4)}vmax, #b98a3c ${r}vmax, #3a2a14 ${r + (r > 0 ? 0.7 : 0)}vmax, #04060c ${r + (r > 0 ? 1.6 : 0)}vmax)`; }
  wipe(from, to, sec) { return new Promise((ok) => { const t0 = performance.now(), f = () => { const u = Math.min(1, (performance.now() - t0) / 1000 / sec); this.iris(from + (to - from) * u); if (u < 1) requestAnimationFrame(f); else ok(); }; f(); }); }
  async enter(id = 'moons') {
    const g = this.g, fun = this.fun, P = g.player; if (this.on || this.busy) return; if (fun.races.run || fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    if (P.boarding) P.dismount(true); if (P.riding) P.setBike(false); this.busy = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes'; if (document.pointerLockElement && !document.pointerLockElement.id) freeMouse();
    fun.sfx.secret(); if (!this.lens) this.dress(); await this.wipe(1, 0, 0.7);
    let W = null; try { if (id !== 'moons') W = await this.world(id); else if (!this.view) this.build(); } catch (e) { console.error(e); if (id === 'moons') this.view = null; else this.stage = null; this.busy = false; g.state = this.prev; this.iris(1); g.hud.toast('The Observatory', 'Clouds in the way. Try again in a moment.', 3500); return; }   // (built in the dark; never leaves you stuck)
    this.W = W; const view = W ? W.view : this.view; this.on = true; this.saved = { terrain: g.terrain.k, snow: U.uSnow.value, wet: U.uWet.value, grey: TU.uIblGrey ? TU.uIblGrey.value : 0, exp: g.renderer.toneMappingExposure, pos: P.obj.position.clone(), rot: P.obj.rotation.clone() }; if (g.terrain.k) g.terrain.setEnabled(false); U.uSnow.value = U.uWet.value = 0; if (TU.uIblGrey) TU.uIblGrey.value = 0;
    g.space = this; P.foot.away = true; P.foot.pose.reset(); P.leanG.rotation.x = 0; view.scene.add(P.obj); this.pose.bind(P.char); g.post.setScene(view.scene); if (g.post.setAORadius) g.post.setAORadius(0.8);
    g.hud.root.classList.add('hidden'); g.input.showTouch(true); const el = W ? W.el : this.el; el.classList.add('on'); el.classList.toggle('touch', byHand()); document.body.classList.add('offworld'); addEventListener('keydown', this.onKey, true); bus.emit('space', W ? { on: true, world: W.id } : { on: true }); if (W) W.begin(); else this.again(true); this.update(1 / 60);
    try { await g.renderer.compileAsync(view.scene, g.camera); } catch { /* older drivers: compile on first draw */ }
    if (W) W.mode = 'run'; else this.mode = 'run'; fun.bump('planets'); bus.emit('planet', { level: W ? 'w-' + W.id : 'quad', what: 'start' }); this.busy = false; await this.wipe(0, 1, 0.9);
  }
  async leave() {
    if (!this.on || this.busy) return; const g = this.g, P = g.player; this.busy = true; await this.wipe(1, 0, 0.6); const s = this.saved; if (this.W) { this.W.gone(); this.W.el.classList.remove('on'); }
    this.on = false; g.space = null; removeEventListener('keydown', this.onKey, true); this.el.classList.remove('on', 'end'); document.body.classList.remove('offworld', 'off-end'); this.pose.reset(); g.scene.add(P.obj); P.obj.quaternion.identity(); P.obj.rotation.set(0, Math.PI - P.facing, 0); P.obj.position.copy(P.pos); P.obj.scale.setScalar(1); P.foot.away = true; P.foot.m.reset(); P.vy = 0; P.speed = 0;
    if (s.terrain) g.terrain.setEnabled(true); U.uSnow.value = s.snow; U.uWet.value = s.wet; if (TU.uIblGrey) TU.uIblGrey.value = s.grey; g.renderer.toneMappingExposure = s.exp; g.post.setScene(g.scene); if (g.post.setAORadius) g.post.setAORadius(1.4);
    g.rig.hasHead = false; g.camera.up.set(0, 1, 0); g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix(); g.hud.root.classList.remove('hidden'); if (g.input.setMove) g.input.setMove(''); bus.emit('space', { on: false }); if (g.state === 'chimes') g.state = this.prev || 'play'; g.renderer.shadowMap.needsUpdate = true;
    await this.wipe(0, 1, 0.7); this.busy = false;
  }
  again(first) {
    this.play.reset(); this.el.classList.remove('end'); document.body.classList.remove('off-end'); this.mode = first ? 'in' : 'run'; const b = this.play.body; this.up = b.up.clone(); this.cf = b.fwd.clone(); this.pitch = 0.5; this.dist = this.dist || 8.2; this.cur = 14; this.look = b.pos.clone(); this.shake = 0; this.phase = 0; this.landA = 0; this.chain = 0; this.chainT = 0; this.shown = false; this.camT = 0; this.air = 0; this.ui.n.textContent = '0'; for (const s of this.ui.gl.children) s.classList.remove('got'); this.ui.tip.classList.remove('on'); this.tipT = 0; this.pose.reset(); this.lastBall = null;
  }
  tip(h, sec = 6) { this.ui.tip.innerHTML = h; this.ui.tip.classList.add('on'); this.tipT = sec; }
  bump(e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  wire() {
    const p = this.play, b = p.body, s = this.sound, o = p.on, D = this.view.dust, G = this.view.glow, v = this.v, w = this.v2;
    const puff = (n, k = 1, c) => { for (let i = 0; i < n; i++) { w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).addScaledVector(b.up, 0); w.addScaledVector(b.up, -w.dot(b.up)).normalize(); D.put(v.copy(b.pos).addScaledVector(b.up, 0.1).addScaledVector(w, 0.25), { v: w.multiplyScalar(2.6 * k).addScaledVector(b.up, 0.8), sp: 0.6, life: 0.5, s: 0.5 * k, c: c || (b.ball.kind === 'grass' ? '#b7c08c' : b.ball.kind === 'brick' ? '#cfa389' : '#ddd3bf'), a: 0.4, grow: 1.2, drag: 4 }); } }, burst = (at, n, cs, sp = 7) => { for (let i = 0; i < n; i++) { G.put(at, { v: w.copy(b.up).multiplyScalar(2.5), sp: sp * 2, life: 0.8, s: 0.26, c: cs[i % cs.length], drag: 2.2, up: b.up, g: 5 }); } };
    o.move = (k, d) => { const hard = d && d.hard || 0; this.pose.jumped(k); bus.emit('move', { k, hard, x: 0, y: 0, z: 0, planet: true, ground: b.ball.kind || 'plastic' }); if (k === 'land') { this.landA = clamp((hard - 3) / 12, 0.1, 0.9); this.landT = 0; if (hard > 5) puff(6, 0.8); } else if (k === 'stompland') { puff(16, 1.4); this.shake = 0.22; } else if (/leap|jump[23]|flip|stompjump/.test(k)) puff(7, 0.9); else if (k === 'slide') puff(8, 0.8); if (/jump3|leap|flip|dive|stompjump/.test(k)) this.streak = 0.6; };
    o.leaf = (l) => { this.chain = this.chainT > 0 ? this.chain + 1 : 0; this.chainT = 1.1; s.leaf(this.chain); this.ui.n.textContent = p.got; this.bump(this.ui.lf); burst(l.p, 9, ['#ffd06a', '#fff1c4', '#ff9a2e'], 3); };
    o.slip = (t) => { s.slip(); burst(t.pos, 12, ['#9fecff', '#ffffff'], 4); this.shake = 0.1; }; o.piece = (t, n) => { s.piece(n); this.ui.gl.children[n - 1].classList.add('got'); this.bump(this.ui.gl); burst(v.copy(t.pos).addScaledVector(t.up, 1), 44, ['#9fecff', '#ffffff', '#5fd8ff', '#ffd06a'], 8); this.shake = 0.15; this.tip(n === 3 ? 'That is all the glass' : `${n} of 3 pieces of glass`, 3); };
    o.plate = (q, n) => { s.plate(n); burst(v.copy(q.d).multiplyScalar(p.L.B.R + 0.3).add(p.L.B.c), 18, ['#ffb45a', '#fff0cf'], 5); if (n < 4) this.tip(`${n} of 4 lamps`, 2); }; o.drumready = () => { s.ready(); this.tip(this.words('drum'), 6); };
    o.drum = (q) => { s.drum(); this.shake = 0.2; burst(v.copy(q.s.d).multiplyScalar(q.b.R + 0.6).add(q.b.c), 30, ['#ffc873', '#ff8a3c', '#fff3dc'], 7); }; o.drumdull = () => s.dull(); o.bonk = (n, mine) => { if (mine) s.hop(); else { s.bonk(); this.shake = 0.3; } burst(n.pos, 8, ['#e0a35a', '#fff0cf'], 4); };
    o.fly = () => s.fly(true); o.dock = () => s.fly(false); o.fell = () => { s.back(); this.up.copy(b.up); this.wipe(0.25, 1, 0.45); }; o.say = (k) => { this.tip(this.words(k), k === 'start' ? 5 : 7); }; o.ball = (q) => { this.camT = 1; if (!q.slab && q !== this.lastBall) { if (this.lastBall) s.world(); this.lastBall = q; this.ui.name.textContent = q.name; this.ui.name.classList.add('on'); this.nameT = 2.2; } }; o.done = () => this.finish();
  }
  words(k) { const t = this.play.L.say[k]; return t ? t[byHand() ? 1 : 0] : ''; }

  // ------------------------------------------------------------------ the end
  finish() {
    const p = this.play, R = this.rec(), L = p.L, m = L.medals, t = p.clock, medal = t <= m[0] ? 'gold' : t <= m[1] ? 'silver' : t <= m[2] ? 'bronze' : 'none', order = ['none', 'bronze', 'silver', 'gold'], full = p.got === p.leaves.length, first = !R.done, old = R.time, best = !old || t < old, up = order.indexOf(medal) > order.indexOf(R.medal || 'none');
    let pts = 20; if (first) pts += 120; if (up) pts += { gold: 120, silver: 70, bronze: 40, none: 0 }[medal]; if (full && !R.full) pts += 150; R.done = true; if (best) R.time = +t.toFixed(2); if (up) R.medal = medal; R.full = R.full || full; R.leaves = Math.max(R.leaves || 0, p.got); this.fun.save(); bus.emit('planet', { level: 'quad', what: 'done', t: R.time });
    this.result = { t, medal, full, best: best && !!old, pts }; this.mode = 'end'; this.mt = 0; this.el.classList.add('end'); document.body.classList.add('off-end'); this.fun.sfx.fanfare('gold'); this.endUp = p.body.up.clone(); const g = this.view.glow, at = p.body.pos.clone(); for (let i = 0; i < 120; i++) g.put(at, { v: this.v.copy(this.endUp).multiplyScalar(5), sp: 18, life: 1.8, s: 0.34, c: ['#ff8a3c', '#fff3dc', '#8fe6ff', '#ffd06a'][i % 4], drag: 1.6, up: this.endUp, g: 4 });
  }
  card() {
    const p = this.play, r = this.result, m = p.L.medals, next = r.medal === 'gold' ? null : r.medal === 'silver' ? ['Gold', m[0]] : r.medal === 'bronze' ? ['Silver', m[1]] : ['Bronze', m[2]];
    this.fun.ui.card(`<div class="k">The Observatory</div><h2>${r.full ? 'Every last leaf!' : 'The telescope sees again!'}</h2>${r.medal === 'none' ? '' : `<div class="medal" style="background:${{ gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }[r.medal]}">${r.medal[0].toUpperCase()}</div>`}
      <div class="big">${fmtTime(r.t)}</div>${r.best ? '<div class="nb">Best time</div>' : ''}<div class="rows"><div><span>Golden leaves</span><b>${p.got} of ${p.leaves.length}</b></div>${next ? `<div><span>${next[0]} medal</span><b>under ${fmtTime(next[1]).replace(/\.00$/, '')}</b></div>` : ''}</div><div class="rew">${ACORN}+${r.pts}</div>`,
    [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.again() }, { label: 'Back to campus', key: 'Esc', code: 'Escape', fn: () => this.leave() }]); setTimeout(() => this.fun.award(r.pts, p.L.name, { noFx: true }), 400);
  }

  // ------------------------------------------------------------------ each frame
  input(dt) {
    const I = this.g.input, [x, y] = I.axis(), mag = Math.hypot(x, y), b = this.play.body, cf = this.v.copy(this.cf); void dt;
    cf.addScaledVector(b.up, -cf.dot(b.up)); if (cf.lengthSq() < 0.01) cf.copy(b.fwd); cf.normalize(); const r = this.v2.crossVectors(cf, b.up), dir = mag > 0.08 ? (this.dir || (this.dir = V())).copy(cf).multiplyScalar(y).addScaledVector(r, x).normalize() : null;
    return { dir, mag: dir ? Math.min(1, mag) : 0, press: I.wasPressed('Space'), held: I.keys.has('Space'), duckPress: I.wasPressed('KeyC') || I.wasPressed('ControlLeft'), duck: I.keys.has('KeyC') || I.keys.has('ControlLeft'), sprint: true };
  }
  update(dt) {
    this.high.update(dt);
    this.t += dt; const g = this.g;
    if (!this.on) { const P = g.player.pos, d = Math.hypot(P.x - SPOT.x, P.z - SPOT.z); this.mark.visible = d < 130 && g.state === 'play' && !g.indoors; if (this.mark.visible) this.mark.position.y = 2.55 + Math.abs(Math.sin(this.t * 2.6)) * 0.14; return; }
    if (this.W) { this.W.update(dt); return; }
    const p = this.play, b = p.body; if (this.mode === 'run') { let left = Math.min(dt, 0.1); const inp = this.bot ? this.bot(left) : this.input(dt); for (let first = true; left > 1e-5 && !p.done; first = false) { const h = Math.min(left, 1 / 50); p.step(h, first ? inp : { ...inp, press: false, duckPress: false }); left -= h; } const s = p.clock, m = Math.floor(s / 60); this.ui.time.textContent = `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; }
    if (this.mode === 'end') { this.mt += dt; b.pos.addScaledVector(this.endUp, dt * (5 + this.mt * 9) * (this.mt < 2.4 ? 1 : 0)); b.fwd.applyAxisAngle(this.endUp, dt * 5); if (this.mt > 3.2 && !this.shown) { this.shown = true; this.card(); } }
    this.chainT -= dt; if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.ui.tip.classList.remove('on'); if (this.nameT > 0 && (this.nameT -= dt) <= 0) this.ui.name.classList.remove('on');
    this.person(dt); this.camera(dt); this.view.update(dt, g.camera); g.renderer.toneMappingExposure = 1.02;
    if (g.input.setMove) { const m = b.m, mag = g.input.axis(); g.input.setMove(m.airborne ? (m.mode === 'dive' || m.mode === 'stomp' ? 'Dive' : Math.hypot(...mag) > 0.25 ? 'Dive' : 'Stomp') : m.mode === 'crouch' ? 'Crouch' : b.speed > m.k.leapMin ? 'Leap' : 'Crouch'); }
  }
  person(dt) {
    const P = this.g.player, b = this.play.body, m = b.m, O = P.obj, ch = P.char, M = this.M || (this.M = new THREE.Matrix4()); if (this.pose.char !== ch) this.pose.bind(ch); this.pu = this.pu || b.up.clone(); this.pu.lerp(b.up, 1 - Math.exp(-dt * 9)); if (this.pu.lengthSq() < 0.02) this.pu.copy(b.up); this.pu.normalize();
    O.position.copy(b.pos); const f = this.v.copy(b.fwd).addScaledVector(this.pu, -b.fwd.dot(this.pu)).normalize(), x = this.v2.crossVectors(this.pu, f); M.makeBasis(x, this.pu, f); O.quaternion.setFromRotationMatrix(M); O.visible = true;
    if (!m.airborne && m.mode !== 'slide') { const p0 = Math.floor(this.phase / Math.PI); this.phase += Math.max(0, b.speed) * dt / (b.speed > 3.5 ? 2.3 : 1.45) * Math.PI * 2; if (Math.floor(this.phase / Math.PI) !== p0 && b.speed > 0.6) this.sound.step(b.ball.kind || 'plastic', b.speed); }
    let land = 0; if (this.landA > 0) { this.landT += dt; const u = this.landT; land = this.landA * (u < 0.06 ? u / 0.06 : 1 - ss(0.06, 0.32, u)); if (u > 0.32 || m.airborne) this.landA = 0; }
    const v = Math.max(0, b.speed), s01 = Math.min(2, v / 3 > 1 ? 1 + (v - 3) / 4 : v / 3); this.pose.update(dt, m, { t: this.t, walk: () => ch.pose(this.phase, s01, this.t, 0, 0, land, m.airborne ? 0 : clamp(v * 0.012, 0, 0.1)) });
    if ((this.streak = Math.max(0, (this.streak || 0) - dt)) > 0 && m.airborne) for (const a of ch.arms) { a.el.updateWorldMatrix(true, false); this.view.glow.put(this.v3.set(0, -0.25, 0).applyMatrix4(a.el.matrixWorld), { v: ZERO, life: 0.35, s: 0.13, c: '#cfe9ff', a: 0.8 }); }
    if (m.mode === 'slide' && b.speed > 2 && Math.random() < dt * 30) this.view.dust.put(b.pos, { v: this.v.copy(b.up), sp: 1, life: 0.5, s: 0.45, c: '#cfc8a8', a: 0.35, grow: 1 });
  }
  camera(dt) {
    const g = this.g, c = g.camera, I = g.input, b = this.play.body, end = this.mode === 'end', s = 0.0024 * I.sens, up = this.up, old = this.v.copy(up), tall = innerHeight > innerWidth;
    // which way is up goes over slowly when you change worlds, at once otherwise
    this.camT = Math.max(0, (this.camT || 0) - dt / 1.1); const rate = 11 - 8.2 * Math.min(1, this.camT * 1.6); if (up.dot(b.up) < -0.97) up.addScaledVector(this.cf, 0.1).normalize(); up.lerp(b.up, 1 - Math.exp(-dt * rate)).normalize(); this.cf.applyQuaternion(Q.setFromUnitVectors(old, up)); this.cf.addScaledVector(up, -this.cf.dot(up)).normalize();
    const lx = I.look.dx * s, ly = I.look.dy * s * (I.invert ? -1 : 1); if (lx) this.cf.applyAxisAngle(up, -lx); this.pitch = clamp(this.pitch + ly, -0.05, 1.25); this.dist = clamp(this.dist + I.zoom * 0.6, 4.5, 13);
    if (!end && performance.now() - I.lastLook > 1300 && b.speed > 1.5 && !this.bot0) { const f = this.v2.copy(b.fwd).addScaledVector(up, -b.fwd.dot(up)); if (f.lengthSq() > 0.05) { f.normalize(); const a = Math.atan2(this.v3.crossVectors(this.cf, f).dot(up), this.cf.dot(f)); if (Math.abs(a) < 2.5) this.cf.applyAxisAngle(up, a * Math.min(1, dt * 1.15 * Math.min(1, b.speed / 5))); } } if (end) this.cf.applyAxisAngle(up, dt * 0.35 * Math.max(0, 1 - this.mt));
    const fly = b.ball.slab ? 1 : ss(3, 9, b.h) , want = this.dist * (tall ? 1.16 : 1) + (b.ball.slab ? 3.4 : fly * 6) + (end ? 3 : 0); this.cur += (want - this.cur) * (1 - Math.exp(-dt * 2.6));
    const head = this.v2.copy(b.pos).addScaledVector(b.up, 1.15); if (this.look.distanceTo(head) > 14) this.look.copy(head); const hop = b.m.airborne && !b.ball.slab && b.h < 4 ? 7 : 16; const dl = this.v3.subVectors(head, this.look), vert = dl.dot(up); this.look.addScaledVector(dl.addScaledVector(up, -vert), 1 - Math.exp(-dt * 16)).addScaledVector(up, vert * (1 - Math.exp(-dt * hop)));
    const p = this.pitch + fly * 0.12, pos = c.position.copy(this.look).addScaledVector(this.cf, -Math.cos(p) * this.cur).addScaledVector(up, Math.sin(p) * this.cur); for (const q of this.play.L.balls) if (!q.slab) { const d = pos.distanceTo(q.c), m = q.R + 0.7; if (d < m) pos.sub(q.c).multiplyScalar(m / Math.max(d, 1e-3)).add(q.c); }
    if (end) {   // out to where all the little worlds are in the picture, going round them
      const k = ss(0.7, 3.4, this.mt), m = this.mid || (this.mid = this.play.L.balls.filter(q => !q.slab).reduce((a, q) => a.add(q.c), V()).multiplyScalar(0.25)), a = this.mt * 0.09, far = tall ? 118 : 74; this.v3.set(Math.sin(a + 0.6), 0.42, Math.cos(a + 0.6)).normalize().multiplyScalar(far).add(m);
      pos.lerp(this.v3, k); this.look.lerp(m, k); up.lerp(this.v3.set(0, 1, 0), k * 0.2).normalize(); }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); const k = this.shake * 0.5; pos.x += (Math.random() - 0.5) * k; pos.y += (Math.random() - 0.5) * k; pos.z += (Math.random() - 0.5) * k; }
    c.up.copy(up); c.lookAt(this.v.copy(this.look).addScaledVector(this.cf, end ? 0 : 0.8)); const fov = tall ? 72 : 55 + (this.streak > 0 ? 3 : 0); this.fov = (this.fov || fov) + (fov - (this.fov || fov)) * Math.min(1, dt * 4); if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } g.rig.setNear(g.rig.near0); c.updateMatrixWorld();
  }
}
const Q = new THREE.Quaternion(), ZERO = V();
