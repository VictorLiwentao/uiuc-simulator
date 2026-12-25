// Quad Tag: chain tag on the Main Quad, round a giant pile of leaves. play.js has the rules and everybody's head, draw.js the pile,
// the leaves and the marks, sound.js what you hear; here are the way in, your hands, the bodies (yours and theirs, hand in hand),
// the camera, the words and the result. (Online, the hourly event is still played between people: ../social/jobs.js.)
import * as THREE from 'three';
import { bus } from '../bus.js';
import { Stage } from '../fun/stage.js';
import { byHand } from '../input.js';
import { reach } from '../player.js';
import { FootPose } from '../footpose.js';
import { TagPlay, ARENA, PILE, HEAPS, MEDALS, CAST, LAST, DIVE, lift } from './play.js';
import { makeField, makeHeap, makeMarks, Leaves, squash } from './draw.js';
import { TagSound } from './sound.js';

export const PAD = [1, -70];
const WHO = [0, 2, 3, 1, 4, 5, 6, 7];                             // which of ../fun/actors.js PLAYERS plays the i-th of CAST
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (k, dt) => 1 - Math.exp(-k * dt), hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), any = (L) => L[Math.floor(Math.random() * L.length)], cap = (t) => t[0].toUpperCase() + t.slice(1);
const TEASE = ['Over here!', 'Too slow!', 'Catch me!', 'Yoo-hoo!', 'Nice try!', 'I had a nap!'], JOIN = { sprint: 'Fast, but soon out of breath', hide: 'Hides in the leaves', rover: 'Runs through your chain', champ: 'Your pile counts double' }, SMALL = ['Got you!', 'Gotcha!', 'Come along!'], RUNS = ['', '', 'Two in a row!', 'Three in a row!', 'Four in a row!', 'Five in a row!', 'Unstoppable!'];
const ROLL = { mode: 'jump', stage: 2, t: 0, vy: 0 }, HIGH = { mode: 'jump', stage: 1, t: 0, vy: 0 }, SPLIT = { mode: 'leap', t: 0.2, vy: 0 };
const CSS = `
.tag .top .sum b small { display: block; font-size: .36em; font-weight: 750; color: #ffcf5a; line-height: 1.2; } .tag .sum.hot { background: #c8321e; } .tag .sum.hot b { animation: tagBeat 1s infinite; } @keyframes tagBeat { 12% { transform: scale(1.18); } 30% { transform: scale(1); } }
.tag .row { position: absolute; left: 50%; bottom: calc(26px + var(--sab)); transform: translateX(-50%); display: flex; align-items: center; gap: 7px; background: rgba(12,22,40,.84); border-radius: 999px; padding: 8px 18px 8px 12px; transition: opacity .25s; }
.tag .row i { width: calc(26px * var(--s)); height: calc(26px * var(--s)); border-radius: 50%; box-sizing: border-box; border: 2.5px dashed var(--c); position: relative; } .tag .row i.no { opacity: .35; border-color: rgba(255,246,226,.5); } .tag .row i.on { border: 2.5px solid #fff6e2; background: var(--c); animation: tagPop .35s; } .tag .row i.on + i.on::before { content: ''; position: absolute; left: calc(-9px - 2.5px); top: calc(50% - 2px); width: 9px; height: 4px; background: #fff6e2; } .tag .row i.champ::after { content: ''; position: absolute; left: 50%; top: -11px; width: 15px; height: 10px; transform: translateX(-50%); background: #ffcf5a; clip-path: polygon(0 100%, 0 20%, 27% 60%, 50% 0, 73% 60%, 100% 20%, 100% 100%); }
@keyframes tagPop { 40% { transform: scale(1.5); } } .tag .row b { min-width: calc(62px * var(--s)); text-align: right; font-size: calc(25px * var(--s)); font-weight: 900; color: #ffcf5a; font-variant-numeric: tabular-nums; } .tag .row b.no { opacity: .35; }
.tag .plus { position: absolute; left: 0; top: 0; font-size: calc(30px * var(--s)); font-weight: 900; color: #fff6e2; text-shadow: 0 3px 0 #13294b, 0 0 16px rgba(12,22,40,.8); opacity: 0; white-space: nowrap; will-change: transform; } .tag .plus.big { color: #ffcf5a; font-size: calc(40px * var(--s)); }
.tag .stick { position: absolute; width: 116px; height: 116px; margin: -58px 0 0 -58px; border-radius: 50%; border: 3px solid rgba(255,246,226,.5); background: rgba(12,22,40,.22); display: none; } .tag .stick u { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%; background: rgba(255,246,226,.85); } .tag .stick.on { display: block; }
.tag .go2 { display: none; position: absolute; right: calc(26px + var(--sar)); bottom: calc(44px + var(--sab)); width: 104px; height: 104px; border-radius: 50%; border: 4px solid #fff6e2; background: #ff5f05; color: #fff; font: 900 23px var(--ui); pointer-events: auto; touch-action: none; } .tag.touch .go2 { display: block; } .tag .go2.sure { background: #ffb420; color: #13294b; box-shadow: 0 0 0 7px rgba(255,180,32,.4); } .tag .go2:active { transform: scale(.93); }
.tag .shout { top: 17%; } .tag .tip { bottom: calc(92px + var(--sab)); } .tag.end .row, .tag.in .row, .tag.end .go2, .tag.in .go2, .tag.end .stick { opacity: 0; visibility: hidden; }
@media (max-height: 500px) { .tag .row { bottom: auto; top: calc(10px + var(--sat)); padding: 5px 12px 5px 8px; gap: 5px; } .tag .row i { width: 20px; height: 20px; } .tag .row b { font-size: 19px; min-width: 46px; } .tag .tip { bottom: calc(12px + var(--sab)); } .tag .shout { top: 19%; } .tag .go2 { width: 92px; height: 92px; bottom: calc(22px + var(--sab)); } }
@media (orientation: portrait) and (max-width: 700px) { .tag .row { bottom: auto; top: calc(124px + var(--sat)); padding: 6px 12px 6px 9px; gap: 5px; } .tag .row i { width: 22px; height: 22px; } .tag .row b { font-size: 20px; min-width: 50px; } .tag .shout { top: 25%; } .tag .tip { bottom: calc(176px + var(--sab)); } }
`;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const LEAP = { mode: 'dive', t: 0.3, vy: 0 }, BELLY = { mode: 'slide', t: 0.2, vy: 0 }, WALK = { mode: 'walk', t: 0, vy: 0 };

const air = (m, t, vy) => { m.t = t; m.vy = vy; return m; };

export class QuadTag extends Stage {
  constructor(fun) {
    super(fun, { id: 'tag', name: 'Quad Tag', line: 'Catch them. Run them into the leaves.', css: CSS, mouse: true, html: '<div class="sum tm"><span>Time</span><b>80</b></div><div class="sum sc"><span>Score</span><b>0</b></div>' });
    // the way in: a small pile of leaves on the lawn with a sign over it
    const g = this.g, pad = this.pad = new THREE.Group(); pad.name = 'fun-tag'; pad.position.set(PAD[0], 0, PAD[1]); pad.visible = false; g.scene.add(pad);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = 'rgba(13,26,48,0.94)'; x.beginPath(); x.roundRect(96, 12, 320, 104, 40); x.fill(); x.strokeStyle = '#ff7a2a'; x.lineWidth = 4; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffb27a'; x.font = '800 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.letterSpacing = '4px'; x.fillText('INTO THE LEAVES', 256, 39); x.letterSpacing = '0px'; x.fillStyle = '#f4ead8'; x.font = '800 40px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.fillText('QUAD TAG', 256, 80);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.label.renderOrder = 6; pad.add(this.label);
  }
  prompt(P) { if (this.on || this.g.indoors || P.y > 1.5) return null; const d = hyp(P.x - PAD[0], P.z - PAD[1]), R = this.rec; return d < 3 ? { d: Math.max(0.3, d - 0.8), label: `Play Quad Tag${R.best ? ` · best ${R.best}` : ''}`, onInteract: () => this.enter() } : null; }
  idle() {
    const g = this.g, P = g.player.pos, d = hyp(P.x - PAD[0], P.z - PAD[1]), out = g.state !== 'title' && !g.indoors && d < 220; this.pad.visible = out; if (!out) return;
    if (!this.toy && d < 160) { this.toy = makeHeap(1.25, 0.75, 170, 23); this.pad.add(this.toy); } const k = Math.max(1, Math.min(4, d / 16)); this.label.visible = d < 90 && d > 1; this.label.scale.set(3 * k, 0.75 * k, 1); this.label.position.y = 1.9 + 0.35 * k;
    if (this.toy && d < 60 && Math.sin(this.t * 0.9) > 0.995) this.toy.userData.v = 2.2; if (this.toy) squash(this.toy, 1 / 60);   // (somebody is in there)
    if (d < 26 && this.got && !this.asked) { this.asked = true; g.chores.add(() => this.props()); } if (d < 30 && !this.got) { this.got = true; for (const i of WHO) this.fun.actors.get(i).prepare(null); }
  }

  // ------------------------------------------------------------------ in and out
  make() {
    const q = this.$, fun = this.fun; Object.assign(this.ui, { tm: q('.tm b'), tmb: q('.tm'), sc: q('.sc b') }); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<i class="no"></i>'.repeat(CAST.length) + '<b class="no">0</b>'; this.ui.dots = [...row.querySelectorAll('i')]; this.ui.pot = row.querySelector('b');
    const st = document.createElement('div'); st.className = 'stick'; st.innerHTML = '<u></u>'; this.ui.stick = st; const go = document.createElement('button'); go.className = 'go2'; go.textContent = 'Dive'; this.ui.go = go; this.el.append(row, st, go); this.ui.plus = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'plus'; this.el.append(e); return { e, t: 0, x: 0, y: 0, z: 0 }; }); this.plusI = 0;
    this.sound = new TagSound(fun.sfx); this.props();
    this.play = new TagPlay(1); this.wire(); this.hands(q('.grab'), go); this.pose = new FootPose(); this.cols = [];
  }
  // the lawn and all that is on it; built, and its shaders made ready, while you are still walking up to it
  props() { if (this.field) return; const g = this.g, rich = g.quality.props >= 0.6; this.field = makeField(rich); this.big = this.field.userData.big; this.heaps = this.field.userData.heaps; this.leaves = new Leaves(rich ? 640 : 260); const M = this.marks = makeMarks(); this.field.add(this.leaves.mesh, M.who, M.foot, M.home, M.red, M.redRing, M.way); g.scene.add(this.field); this.field.updateMatrixWorld(true); this.field.visible = false; if (g.warmCompile) for (const s of [false, true]) g.warmCompile(this.field, undefined, s); }
  start() {
    const g = this.g, fun = this.fun, T = g.activities && g.activities.traffic; this.field.visible = true; this.pad.visible = false; const here = (x, z) => hyp(x - ARENA.x, z - ARENA.z) < ARENA.r + 5; this.cleared = T && !T.hush; if (this.cleared) T.hush = here; if (fun.golf) { fun.golf.shut = here; this.tees = fun.golf.tees; if (this.tees) this.tees.visible = false; }
    this.act = WHO.map((i, k) => { const a = fun.actors.get(i).show(null); a.tagFar = 60; a.near = 9; a.tagCol = null; a.drawTag(); a.bub = 0; a.quiet = true; a.fp = a.fp || new FootPose(); a.fp.reset(); a.ph = null; a.jump = 0; this.cols[k] = a.col; return a; });
    for (let i = 0; i < 9; i++) this.marks.who.setColorAt(i, _c.set(i < 8 ? this.cols[i] : '#ff5f05')); this.act[7].obj.add(this.marks.crown); this.begin(true);
  }
  again() { if (this.mode !== 'in') this.begin(false); }
  begin(first) {
    const p = this.play; p.reset((Math.random() * 1e9) | 0); this.mode = 'in'; this.mt = 0; this.len = first ? 3.1 : 1.3; this.first = first; this.letGo(); this.cam = { x: 0, z: 8, d: 1, k: 0 }; this.shake = 0; this.slow = 1; this.slowT = 0; this.stop0 = 0; this.showed = false; this.res = null; this.told = {}; this.lastS = 99; this.hero = 0; this.vy = 0; this.phase = 0; this.lean = 0; this.pose.reset(); this.big.userData.q = this.big.userData.v = 0; this.tipQ = null;
    this.el.classList.add('in'); this.el.classList.remove('end'); if (first) this.ui.name.classList.add('on'); this.newbie = (this.rec.rounds || 0) < 3 || !this.rec.best; this.act.forEach((a, i) => { a.quiet = true; a.char.setAct(CAST[i][1] ? null : ['wave', 'dance', 'cheer', 'dance'][i % 4]); a.lean.rotation.set(0, 0, 0); a.fp.reset(); a.jump = 0; });
    for (const e of this.ui.plus) { e.t = 0; e.e.style.opacity = 0; } this.hud(true); bus.emit('tag', { phase: 'start' }); if (first) this.sound.taunt();
  }
  end() {
    this.field.visible = false; const T = this.g.activities && this.g.activities.traffic; if (this.cleared) T.hush = null; if (this.fun.golf) this.fun.golf.shut = null; if (this.tees) this.tees.visible = true; for (const a of this.act) { a.char.setAct(null); a.quiet = false; a.near = 0; a.lean.rotation.set(0, 0, 0); a.fp.reset(); a.hide(); } this.act[7].obj.remove(this.marks.crown);
    const P = this.g.player, R = P.char.root; this.pose.reset(); R.rotation.x = 0; R.position.set(0, 0, 0); P.leanG.rotation.set(0, 0, 0); P.obj.rotation.set(0, Math.PI - P.facing, 0); P.char.pose(0, 0, 0);
  }
  put(P) { P.pos.set(PAD[0] + 1.6, 0, PAD[1] + 2.1); return -0.6; }

  // ------------------------------------------------------------------ hands: keys, a finger that is a stick, or the mouse button held: run to it
  hands(grab, go) {
    this.keys = new Set(); this.inp = { x: 0, z: 0, dive: false }; this.fing = null; this.ptr = null; this.letGo = () => { this.keys.clear(); this.fing = this.ptr = null; this.inp.x = this.inp.z = 0; this.inp.dive = false; this.ui.stick.classList.remove('on'); };
    const L = ['ArrowLeft', 'KeyA'], R = ['ArrowRight', 'KeyD'], U = ['ArrowUp', 'KeyW'], D = ['ArrowDown', 'KeyS'], J = ['Space', 'KeyE', 'KeyF', 'ShiftLeft', 'ShiftRight'], all = [...L, ...R, ...U, ...D, ...J], h = (a) => a.some(k => this.keys.has(k));
    this.key = (c, down, again) => { if (!all.includes(c)) return false; if (!down) { this.keys.delete(c); return true; } if (again) return true; if (this.mode === 'in' && this.mt > 0.6 && J.includes(c)) this.skip(); this.keys.add(c); if (J.includes(c)) this.inp.dive = true; return true; };
    this.read = () => {
      const i = this.inp; let x = (h(R) ? 1 : 0) - (h(L) ? 1 : 0), z = (h(D) ? 1 : 0) - (h(U) ? 1 : 0); const f = this.fing, m = this.play.me;
      if (!x && !z && f) { const l = hyp(f.dx, f.dy); if (l > 9) { x = f.dx / l; z = f.dy / l; const k = Math.min(1, l / 40); x *= k; z *= k; } } else if (!x && !z && this.ptr && performance.now() - this.ptr.t > 170) { this.ground(this.ptr.x, this.ptr.y, _v); const dx = _v.x - ARENA.x - m.x, dz = _v.z - ARENA.z - m.z, l = hyp(dx, dz); if (l > 0.5) { x = dx / l; z = dz / l; } }
      const l = hyp(x, z); i.x = l > 1 ? x / l : x; i.z = l > 1 ? z / l : z; return i;
    };
    grab.addEventListener('pointerdown', (e) => { if (this.mode === 'in' && this.mt > 0.6) this.skip(); if (e.pointerType === 'mouse') { if (e.button === 0) this.ptr = { x: e.clientX, y: e.clientY, t: performance.now() }; return; } if (this.fing) { this.inp.dive = true; return; } this.fing = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now(), far: 0 }; const s = this.ui.stick; s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`; s.firstChild.style.transform = ''; s.classList.add('on'); try { grab.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
    grab.addEventListener('pointermove', (e) => { if (this.ptr && e.pointerType === 'mouse') { this.ptr.x = e.clientX; this.ptr.y = e.clientY; return; } const f = this.fing; if (!f || f.id !== e.pointerId) return; f.dx = e.clientX - f.x; f.dy = e.clientY - f.y; const l = hyp(f.dx, f.dy); f.far = Math.max(f.far, l); if (l > 70) { f.x += f.dx * (1 - 70 / l); f.y += f.dy * (1 - 70 / l); f.dx *= 70 / l; f.dy *= 70 / l; const s = this.ui.stick; s.style.left = `${f.x}px`; s.style.top = `${f.y}px`; } const k = Math.min(1, 44 / (l || 1)); this.ui.stick.firstChild.style.transform = `translate(${f.dx * k}px, ${f.dy * k}px)`; });
    const up = (e) => { if (e.pointerType === 'mouse') { if (this.ptr && performance.now() - this.ptr.t < 200) this.inp.dive = true; this.ptr = null; return; } const f = this.fing; if (!f || f.id !== e.pointerId) return; if (f.far < 14 && performance.now() - f.t < 230 && e.type === 'pointerup') this.inp.dive = true; this.fing = null; this.ui.stick.classList.remove('on'); }; grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
    go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.inp.dive = true; });
  }
  ground(x, y, out) { const c = this.g.camera; out.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(c).sub(c.position); const k = out.y < -0.01 ? -(c.position.y - 0.9) / out.y : 60; return out.multiplyScalar(k).add(c.position); }
  skip() { this.mt = Math.max(this.mt, this.len - 0.35); }

  // ------------------------------------------------------------------ what happens
  bub(p, t, s = 1.3) { const a = this.act[p.i]; a.drawTag(t); a.bub = s; a.quiet = false; }
  // points over a place on the lawn; i: which of several at once (they stand side by side, four to a row)
  plus(t, x, y, z, big = false, i = -1) { const e = this.ui.plus[this.plusI = (this.plusI + 1) % this.ui.plus.length]; e.t = big ? 1.3 : 0.95; e.x = x; e.y = y; e.z = z; e.ox = i < 0 ? 0 : (i % 4 - 1.5) * 1.75; e.oy = i < 0 ? 0 : -(i >> 2) * 1.15; e.e.textContent = t; e.e.className = 'plus' + (big ? ' big' : ''); }
  wire() {
    const p = this.play, on = p.on, s = this.sound, fun = this.fun, L = this.leaves, m = p.me, fx = fun.fx, burst = (k, x, y, z, n, o) => fx.burst(k, x + ARENA.x, y, z + ARENA.z, n, o), name = (q) => this.act[q.i].name;
    on.take = ({ p: q, how, was, dive, n, run, extra }) => {
      s.take(n); this.shake = Math.max(this.shake, dive ? 0.34 : 0.2); this.stop0 = dive || how === 'whip' ? 0.075 : 0.04; this.act[q.i].pop = 1; this.act[q.i].char.setAct(null); burst('star', q.x, 1.2, q.z, dive ? 14 : 8, { speed: 5, size: 0.26, colors: ['#ffd84d', '#ffffff', this.cols[q.i]] }); L.burst(q.x, q.z, 8, 3.4, 0.5, q.vx * 0.3, q.vz * 0.3); fun.bump('tags');
      if (was === 'hid') { L.burst(HEAPS.reduce((b, h) => (hyp(h.x - q.x, h.z - q.z) < hyp(b.x - q.x, b.z - q.z) ? h : b)).x, q.z, 60, 6.5, 1.2); s.plough(); this.say('Found you!', '', 'sm hot'); this.bub(q, 'Aw, my shoes!'); }
      else if (was === 'wind' || was === 'charge') { s.denied(); this.slowT = 0.35; this.say('Denied!', '+30', 'sm hot'); this.bub(q, 'Oof!'); } else if (how === 'whip') { s.whip(); this.slowT = 0.3; this.say('Whip!', '+20', 'sm hot'); this.bub(q, 'Whoa!'); } else if (q.kind === 'champ') { s.everybody(); this.slowT = 0.4; this.say('The champ!', 'Your pile counts double', 'hot'); this.bub(q, 'No way!'); fx.confetti(q.x + ARENA.x, 1.6, q.z + ARENA.z, 60); }
      else if (run >= 2) this.say(RUNS[Math.min(6, run)], extra ? `+${extra}` : '', 'sm hot'); else this.bub(q, any(SMALL.slice(0, 1).concat(['Hey!', 'Fine!', 'You got me!'])), 0.9);
      if (this.newbie) { if (!this.told.take) { this.told.take = 1; this.hint('Now you are a chain. <b>Catch more</b>, then run through the <b>big pile!</b>', 5); } else if (n === 4 && !this.told.whip) { this.told.whip = 1; this.hint('Turn hard: the end of the chain swings out and catches too.', 4); } }
    };
    on.dive = ({ sure }) => { s.dive(); this.pose.jumped(); if (sure) this.g.camera.userData.k = 1; }; on.miss = ({ p: q, d }) => { s.miss(); this.shake = 0.18; L.burst(m.x + m.fx, m.z + m.fz, 7, 2.4, 0.4, m.fx * 3, m.fz * 3); if (q && d < 2.4) this.bub(q, any(['Whoa!', 'Close!', 'Ha! Missed!'])); if (this.newbie && !p.caught && !this.told.miss) { this.told.miss = 1; this.hint('Wait for the <b>gold ring</b>, then dive.', 3.5); } };
    on.step = ({ p: q }) => { s.step(); this.bub(q, any(['Nope!', 'Olé!', 'Not today!']), 0.8); L.burst(q.x, q.z, 6, 2.2, 0.3); }; on.wobble = ({ p: q }) => { this.bub(q, 'Whoa, whoa...', 0.9); if (this.newbie && !this.told.wob) { this.told.wob = 1; this.hint(`${name(q)} lost their balance. <b>Dive again!</b>`, 2.6); } };
    on.puff = ({ p: q }) => { s.puff(); this.bub(q, q.kind === 'sprint' ? 'Need... air...' : 'Phew!', 1.5); }; on.taunt = ({ p: q }) => { const a = this.act[q.i]; this.bub(q, any(TEASE), 1.4); a.char.setAct(any(['dance', 'wave', 'cheer', 'clap'])); if (Math.random() < 0.4) s.taunt(); };
    on.join = ({ p: q }) => { const a = this.act[q.i]; a.fp.reset(); this.say(`${name(q)} joins in!`, JOIN[q.kind] || '', 'sm'); this.bub(q, q.kind === 'champ' ? 'Try me!' : `Hi, I'm ${name(q)}!`, 2.2); s.out(); if (q.kind === 'champ') s.horn(); }; on.hide = ({ p: q }) => { s.giggle(); const h = HEAPS[q.heap]; this.heaps[q.heap].userData.v = -3; L.burst(h.x, h.z, 24, 4, 1); if (!this.told.hide) this.bub(q, 'Shh! Not here!', 1.6); }; on.up = ({ p: q }) => { L.burst(q.x, q.z, 24, 4, 1); this.bub(q, 'Bored now!', 1); };
    on.wind = ({ p: q }) => { s.horn(); this.act[q.i].char.setAct(null); this.bub(q, 'RED ROVER!', 1.6); if (!this.told.red) { this.told.red = 1; this.hint(`${name(q)} wants to break your chain. <b>Tag them first</b>, or get to the pile!`, 4); } }; on.charge = () => { s.dive(); };
    on.snap = ({ p: q, n }) => { s.snap(); this.shake = 0.6; this.slowT = 0.45; this.say('Snap!', n > 1 ? `${n} got away` : 'One got away', 'sm'); this.bub(q, 'Red Rover wins!', 1.6); burst('star', q.x, 1, q.z, 18, { speed: 7, size: 0.3 }); L.burst(q.x, q.z, 26, 5, 1); if (fun.sfx.crowd) fun.sfx.crowd(0.8); }; on.past = ({ p: q }) => this.bub(q, any(['Missed! Dizzy...', 'Where did it go?']), 1.4);
    on.vault = () => s.vault(); on.heap = ({ h }) => { L.burst(h.x, h.z, 26, 4.6, 1.1, m.vx * 0.4, m.vz * 0.4); this.heaps[HEAPS.indexOf(h)].userData.v = -3; s.plough(); }; on.plough = () => { s.plough(); L.burst(0, 0, 46, 6, 1.8, m.vx * 0.5, m.vz * 0.5, 0.9); this.big.userData.v = -2.4; };
    on.bank = ({ n, all, x2 }) => { s.bank(n); this.shake = 0.3 + n * 0.05; L.burst(0, 0, 40 + n * 8, 7 + n * 0.4, 1.9, m.vx * 0.5, m.vz * 0.5, 1); this.big.userData.v = -3 - n * 0.4; if (n >= 4) this.slowT = 0.25 + n * 0.05; if (all) { this.say('Everybody!', x2 ? 'Double, and +200' : '+100', 'hot'); s.everybody(); fx.confetti(ARENA.x, 3, ARENA.z, 130); if (fun.sfx.crowd) fun.sfx.crowd(2.4); } else if (n >= 6) this.say('What a pile!', '', 'hot'); else if (n >= 4) this.say('Into the leaves!', '', 'sm hot'); this.told.bank = 1; };
    on.in = ({ p: q, k, pts, bonus, end, n }) => { s.into(k); this.plus(`+${pts}`, 0, 2.1, 0, k > 3, k); L.burst(0, 0, 22 + k * 5, 6 + k * 0.5, 1.5, -q.vx * 0.12, -q.vz * 0.12, 1.1); this.big.userData.v = -2.6 - k * 0.25; this.shake = Math.max(this.shake, 0.14 + k * 0.03); if (end) { if (bonus) this.plus(`+${bonus} bonus`, 0, 3.3, 0, true, -1); if (n >= 3 && fun.sfx.crowd) fun.sfx.crowd(0.6 + n * 0.15); this.medalAt(); } };
    on.out = ({ p: q }) => { const a = this.act[q.i]; a.jump = 0.5; a.fp.reset(); a.char.setAct(p.last ? 'cheer' : null); s.out(); L.burst(q.x, q.z, 18, 4.4, 0.6, q.vx * 0.5, q.vz * 0.5, 0.7); this.big.userData.v = 2; if (Math.random() < 0.55) this.bub(q, any(['Again!', 'Leaves in my socks!', 'Wheee!', 'Ha ha!', 'Crunchy!']), 1.1); };
    on.hurry = () => { this.say('Ten seconds!', '', 'sm'); }; on.bell = ({ n }) => { s.bell(); if (n) { this.say('Last chain!', 'Into the leaves, quick!', 'hot'); } };
    on.late = () => { this.say('Too late!', '', 'sm'); s.snap(); }; on.over = () => this.finish();
  }
  // a medal reached is told once, when its points are in
  medalAt() { const n = this.play.score, w = [...MEDALS].reverse().filter(x => x[1] <= n).at(-1); if (w && this.told.medal !== w[0]) { this.told.medal = w[0]; this.say(`${cap(w[0])}!`, '', 'hot'); this.fun.sfx.fanfare(w[0]); } }
  finish() {
    const p = this.play, r = this.rec; this.mode = 'end'; this.mt = 0; this.letGo(); this.hush(); const res = this.res = this.settle(p.score, MEDALS, { per: 30 }); const win = res.medal === 'gold' || res.medal === 'silver'; if (win) { r.wins = (r.wins || 0) + 1; this.fun.bump('tagWins'); } r.chain = Math.max(r.chain || 0, p.long); this.fun.save();
    bus.emit('tag', { phase: 'end', place: win ? 1 : res.medal === 'bronze' ? 2 : 3, best: res.best }); this.fun.emit('tag-round', { place: win ? 1 : 3 }); for (const [i, a] of this.act.entries()) a.char.setAct(['cheer', 'clap', 'dance', 'cheer'][i % 4]); if (res.medal !== 'none') { this.fun.fx.confetti(ARENA.x, 3, ARENA.z, 130); if (this.fun.sfx.crowd) this.fun.sfx.crowd(2.4); }
  }
  results() { const p = this.play, r = this.res; this.result(r, { title: { gold: 'Leaf legend!', silver: 'What a chain!', bronze: 'Nice catching!', none: 'They will be back' }[r.medal], big: r.score.toLocaleString(), small: 'points', rows: [['Longest chain', `${p.long} of ${CAST.length}`], ['Caught', p.caught], ...(p.whips ? [['Whip catches', p.whips]] : []), ...(p.denied ? [['Red Rovers stopped', p.denied]] : [])], again: 'Again', fmt: (n) => n.toLocaleString() }); }

  // ------------------------------------------------------------------ each frame
  each(dt) {
    const p = this.play, s = this.sound; this.mt += dt; dt = Math.min(dt, 0.05); this.dt0 = dt;
    if (this.mode === 'in') { if (this.mt > this.len - 0.5) this.ui.name.classList.remove('on'); if (this.mt > this.len) { this.mode = 'run'; this.mt = 0; this.el.classList.remove('in'); this.say('Go!', '', 'hot'); this.fun.sfx.beep(true); for (const a of this.act) a.char.setAct(null); if (this.newbie) this.hint(byHand() ? 'Slide a finger to run. Get close and tap <b>Dive</b>.' : 'Run with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrows. <kbd>Space</kbd> dives.', 6); } }
    let k = 1; if (this.stop0 > 0) { this.stop0 -= dt; k = 0.02; } else if (this.slowT > 0) { this.slowT -= dt; k = 0.42; } if (p.last && p.pour) k = Math.min(k, 0.55); this.slow += (k - this.slow) * near(k < this.slow ? 60 : 10, dt); const d = dt * this.slow;
    if (this.mode === 'run') { if (this.bot) this.bot(p, this.inp); else this.read(); p.step(d, this.inp); if (d > 1e-3) this.inp.dive = false; if (!this.on) return; const left = Math.ceil(p.left); if (left !== this.lastS) { this.lastS = left; if (left <= 5 && left > 0) s.tick(left); } }
    else if (this.mode === 'end') { for (const q of p.folk) p.one(q, d); if (this.mt > (this.res && this.res.medal !== 'none' ? 2.6 : 1.9) && !this.showed) { this.showed = true; this.results(); } }
    this.hud(); this.body(d, dt); for (const q of p.folk) this.other(q, d); this.join(); this.things(d, dt); this.pluses(dt);
  }
  hud(all) {
    const p = this.play, U = this.ui, left = p.last ? Math.max(0, Math.ceil(LAST - p.last)) : Math.ceil(p.left); if (left !== this._l || all) { this._l = left; U.tm.textContent = left; U.tmb.classList.toggle('hot', (left <= 10 || p.last > 0) && this.mode === 'run'); }
    if (p.score !== this._s || all) { this._s = p.score; const nx = [...MEDALS].reverse().find(m => m[1] > p.score); U.sc.innerHTML = `${p.score.toLocaleString()}<small>${nx ? `${cap(nx[0])} ${nx[1].toLocaleString()}` : 'Gold!'}</small>`; }
    const pot = p.pot, key = pot * 64 + p.n * 4 + (p.t > 0 ? 1 : 0); if (key !== this._p || all || this.t - (this._pt || 0) > 0.5) { this._p = key; this._pt = this.t; const C = p.chain; let k = C.length; for (const q of p.folk) if (q.s !== 'link' && q.s !== 'away') this.dot(k++, '', q); for (; k < CAST.length;) this.dot(k++, 'no', null); C.forEach((q, i) => this.dot(i, 'on', q)); U.pot.textContent = C.length ? `+${pot}` : '0'; U.pot.className = C.length ? '' : 'no'; }
  }
  // the row: whoever holds your hand first, in order; then who is still free, then those who have yet to come
  dot(i, cl, q) { const e = this.ui.dots[i], c = cl + (q && q.kind === 'champ' ? ' champ' : ''), col = q ? this.cols[q.i] : ''; if (e.className !== c) e.className = c; if (e._c !== col) { e._c = col; e.style.setProperty('--c', col || 'transparent'); } }
  // you: running, headlong through the air, on your belly; the hand behind you holds on to the first of the chain
  body(d, dt) {
    const P = this.g.player, m = this.play.me, C = P.char, D = m.dive, v = hyp(m.vx, m.vz), t = this.t; if (!C || !C.arms) return; P.obj.visible = true; this.phase += v * d / (v > 3.5 ? 2.3 : 1.45) * Math.PI * 2;
    let y = lift(m.x, m.z); const r = hyp(m.x, m.z); if (r < PILE.r + 0.6) y = Math.max(y, 1.55 * ss(PILE.r + 0.6, 0.6, r)); if (D) y = Math.max(y, D.t < DIVE.t ? 0.55 * Math.sin(clamp(D.t / DIVE.t, 0, 1) * Math.PI) : 0); this.hero += (y - this.hero) * near(30, d || 1e-3);
    P.pos.set(m.x + ARENA.x, 0, m.z + ARENA.z); P.facing = m.f; P.obj.position.set(P.pos.x, this.hero, P.pos.z); P.obj.rotation.set(0, Math.PI - m.f, 0); P.obj.scale.setScalar(1); const S = this.g.surface; if (S && this.hero < 0.3) P.obj.position.y += S.stand(P.pos.x, P.pos.z, Math.sin(m.f), -Math.cos(m.f));
    const turn = this.pf === undefined ? 0 : wrap(m.f - this.pf) / Math.max(d, 0.004); this.pf = m.f; this.lean += (clamp(turn * v * 0.008, -0.42, 0.42) - this.lean) * near(9, d); P.leanG.rotation.set(0, 0, D ? 0 : this.lean); if (r < PILE.r + 0.6 && !D) this.airT = (this.airT || 0) + d; else if (this.airT && this.hero < 0.25) this.airT = 0; const s01 = v < 3 ? v / 3 : Math.min(2, 1 + (v - 3) / 4);
    if (this.pose.char !== C || this.pose.hips !== C.hips) this.pose.bind(C); if (d > 1e-5) this.pose.update(d, D ? (D.t < DIVE.t ? LEAP : BELLY) : this.airT > 0 && this.hero > 0.2 ? air(this.play.pour ? ROLL : HIGH, this.airT, r > 1 && this.airT > 0.2 ? -2 : 2) : this.hero > 0.3 ? air(HIGH, 0.2, 1.5) : WALK, { t, walk: () => C.pose(this.phase, s01, t, 0) });
    if (D && d > 0) { const a = this.leaves; if (Math.random() < 0.6) a.burst(m.x, m.z, 1, 2, 0.4, -m.vx * 0.1, -m.vz * 0.1, 0.1); this.fun.fx.emit('spark', P.pos.x, P.obj.position.y + 0.6, P.pos.z, ZOOM); }
  }
  other(q, d) {
    const a = this.act[q.i], C = a.char, away = q.s === 'away' || q.s === 'pile', t = this.t, v = d > 0 ? hyp(q.vx, q.vz) : 0; if (a.bub > 0) { a.bub -= this.dt0; if (a.bub <= 0) a.quiet = true; } if (away) { a.obj.visible = false; a.ph = null; return; } if (!a.on) a.on = true;
    // where they are drawn: a jump out of the pile, one into it, over the benches
    let y = lift(q.x, q.z), rx = 0, mode = null; const r = hyp(q.x, q.z), T = a.lean; if (a.jump > 0) { a.jump -= d; y = Math.max(y, 1.5 * Math.sin(clamp(a.jump / 0.5, 0, 1) * Math.PI * 0.62)); mode = a.jump > 0 ? air(q.i % 2 ? ROLL : HIGH, (0.5 - a.jump) * 1.5, 2 - (0.5 - a.jump) * 6) : null; } if (q.s === 'pour' && r < 3.6) { y = 1.45 * Math.sin(clamp((3.6 - r) / 2.1, 0, 1) * Math.PI * 0.7); a.pt = (a.pt || 0) + d; mode = q.i % 3 === 0 ? LEAP : q.i % 3 === 1 ? air(ROLL, a.pt * 1.5, 1) : air(SPLIT, a.pt, 1); } else a.pt = 0;
    if (q.s === 'link' && v > 9.5) y = Math.max(y, Math.min(0.42, (v - 9.5) * 0.09)); if (q.s === 'tumble') { mode = BELLY; y = Math.max(0, Math.sin(clamp(q.t / 0.8, 0, 1) * Math.PI) * 0.5); }
    const turn = a.pf == null ? 0 : wrap(q.f - a.pf) / Math.max(d, 0.004); a.pf = q.f; a.yy = (a.yy || 0) + (y - (a.yy || 0)) * near(26, d); const X = q.x + ARENA.x, Z = q.z + ARENA.z;
    if (q.s === 'hid') { this.lying(a, q, d); return; }
    const aloft = mode || a.yy > 0.3; a.at(d, X, a.yy, Z, q.f, Math.min(v, 9.4), clamp(turn, -5, 5) * 0.5, mode ? 1 : aloft ? 0.7 : 0); if (!a.obj.visible) return;
    // their bodies say what they are up to
    if (mode) { if (a.fp.char !== C || a.fp.hips !== C.hips) a.fp.bind(C); if (d > 1e-5) a.fp.update(d, mode, { t, walk: () => {} }); a.flat = true; } else if (a.flat) { a.flat = false; a.fp.reset(); C.root.rotation.x = 0; C.root.position.set(0, 0, 0); }
    if (q.s === 'run' && q.puff > 0) { const k = Math.sin(t * 7) * 0.05; if (v < 3.2) { C.chest.rotateX(0.62 + k); C.head.rotateX(-0.35); for (const A of C.arms) reach(C, A, A.s * 0.17, 0.62, 0.34, [0.9, -0.5, -0.2]); } if (Math.random() < d * 9) this.fun.fx.emit('bubble', X, 1.75, Z, SWEAT); }
    else if (q.off > 0) { rx = Math.sin(t * 13) * 0.14; for (const A of C.arms) reach(C, A, A.s * 0.62, 1.35 + Math.sin(t * 15 + A.s * 1.6) * 0.42, 0.12 + Math.cos(t * 15 + A.s * 1.6) * 0.3); T.rotation.z = Math.sin(t * 11) * 0.24; }
    else if (q.step > 0) T.rotation.z += q.side * 0.42; else if (q.s === 'wind') { C.chest.rotateX(0.5); C.head.rotateX(-0.4); for (const A of C.arms) reach(C, A, A.s * 0.34, 0.95, -0.28 - 0.1 * Math.sin(t * 14 + A.s)); if (Math.random() < d * 16) this.leaves.burst(q.x, q.z, 1, 2, 0.3, 0, 0, 0.1); } else if (q.s === 'charge') { C.chest.rotateX(0.62); C.head.rotateX(-0.45); for (const A of C.arms) reach(C, A, A.s * 0.16, 1.12, 0.62); if (Math.random() < 0.5) this.fun.fx.emit('spark', X, 0.5 + Math.random(), Z, REDS); }
    else if (q.s === 'dizzy') { T.rotation.z = Math.sin(t * 5) * 0.17; const b = t * 6; if (Math.random() < d * 22) this.fun.fx.emit('star', X + Math.cos(b) * 0.38, a.pos.y + 1.95, Z + Math.sin(b) * 0.38, DIZZY); } T.rotation.x = rx; a.pop = Math.max(0, (a.pop || 0) - d * 4); const u = 1 + Math.sin(a.pop * Math.PI) * 0.18; T.scale.set(1 / Math.sqrt(u), u, 1 / Math.sqrt(u));
    if (q.kind === 'champ' && q.s !== 'link' && Math.random() < d * 14) this.fun.fx.emit('spark', X, 0.5 + Math.random() * 1.4, Z, GOLD);
  }
  // hidden: flat on their front in the heap, and the shoes stick out towards you
  lying(a, q, d) {
    const h = HEAPS[q.heap] || q, C = a.char, m = this.play.me, to = Math.atan2(h.x - m.x, -(h.z - m.z)); if (a.ph == null) a.ph = Math.round(to / 0.6) * 0.6; const f = a.ph, X = h.x + Math.sin(f) * -0.72, Z = h.z + Math.cos(f) * 0.72; a.at(d, X + ARENA.x, 0.13, Z + ARENA.z, f, 0, 0, 1); a.yy = 0; if (!a.obj.visible) return; if (a.fp.char !== C || a.fp.hips !== C.hips) a.fp.bind(C); if (d > 1e-5) a.fp.update(d, BELLY, { t: this.t, walk: () => {} }); a.flat = true; a.lean.rotation.set(0, 0, 0);
    const k = Math.sin(this.t * 9) > 0.2 && this.t % 2.4 < 0.8 ? 1 : 0; for (const l of C.legs) { l.foot.rotateZ(Math.sin(this.t * 12 + l.s) * 0.3 * k); l.knee.rotateX(0.35 * k * (l.s > 0 ? 1 : 0.4)); } if (Math.random() < d * 1.1) { this.heaps[q.heap] && (this.heaps[q.heap].userData.v = 1.5); this.leaves.burst(h.x, h.z, 3, 2.6, 0.7, 0, 0, 0.7); if (Math.random() < 0.4) this.sound.giggle(); }
  }
  // hand in hand: everyone's front hand and back hand meet halfway to the next
  join() {
    const p = this.play, L = p.chain; if (!L.length || this.mode === 'in') return; const P = this.g.player, m = p.me; let ax = m.x, az = m.z, ay = P.obj.position.y;
    for (let i = 0; i < L.length; i++) { const q = L[i], a = this.act[q.i], by = a.pos.y, hx = (ax + q.x) / 2, hz = (az + q.z) / 2, hy = (ay + by) / 2 + 1.02; if (i === 0) { if (!m.dive) this.hold(P.char, P.obj.position, m.f, hx, hy, hz, -1); } else { const b = L[i - 1]; this.hold(this.act[b.i].char, this.act[b.i].pos, b.f, hx, hy, hz, -1); } if (a.obj.visible) this.hold(a.char, a.pos, q.f, hx, hy, hz, 1); ax = q.x; az = q.z; ay = by; }
    const z = L[L.length - 1], b = this.act[z.i], v = hyp(z.vx, z.vz); if (b.obj.visible && L.length > 1) { const A = b.char.arms.find(e => e.s < 0); reach(b.char, A, -0.5, 1.5 + Math.sin(this.t * 12) * 0.12, -0.1); if (v > 9 && Math.random() < 0.7) this.fun.fx.emit('spark', b.pos.x, b.pos.y + 1, b.pos.z, v > 11 ? ZOOM : TAIL); }
  }
  hold(C, at, f, hx, hy, hz, s) { const A = C.arms.find(e => e.s === s); if (!A) return; const h = Math.PI - f, dx = hx + ARENA.x - at.x, dz = hz + ARENA.z - at.z, c = Math.cos(h), n = Math.sin(h); reach(C, A, dx * c - dz * n, hy - at.y, dx * n + dz * c, [0.5, -1, -0.1]); }
  things(d, dt) {
    const p = this.play, M = this.marks, m = p.me, run = this.mode === 'run', t = this.t; this.leaves.update(d); squash(this.big, d); for (const h of this.heaps) squash(h, d); this.shake = Math.max(0, this.shake - dt * 1.7);
    // whom you would get: a pale ring under them, gold and beating when a dive can't miss
    const A = run && !p.last ? p.aim : null, sure = !!A && (m.dive ? m.dive.sure : p.sure(A)); M.foot.visible = !!A && A.s !== 'link'; if (M.foot.visible) { const k = sure ? 1.1 + Math.sin(t * 16) * 0.1 : 0.82; M.foot.position.x = A.x; M.foot.position.z = A.z; M.foot.scale.setScalar(k); M.foot.material.color.set(sure ? '#ffb420' : '#ffffff').multiplyScalar(sure ? 2 : 1.1); M.foot.material.opacity = sure ? 1 : 0.55; if (sure && this.was !== A.i) this.fun.sfx.tick(); } this.was = sure && A ? A.i : -1; if (this._sure !== sure) { this._sure = sure; this.ui.go.classList.toggle('sure', sure); }
    // home: the ring round the pile beats faster the more there is to bring, and arrows run to it
    const n = p.n; M.home.visible = run && n > 0; if (n) { const k = Math.sin(t * (5 + n)) * 0.5 + 0.5; M.home.material.opacity = 0.35 + 0.6 * k; M.home.scale.setScalar(1 + 0.05 * k + n * 0.012); } const r = hyp(m.x, m.z); let c = 0; if (run && n > 0 && r > PILE.r + 1.6 && (n >= 3 || p.last || this.newbie && !this.told.bank)) { const f = Math.atan2(-m.x, m.z), slide = (t * 1.7) % 1, max = Math.min(9, Math.floor((r - PILE.r - 1.2) / 1.1)); _q.setFromAxisAngle(UP, -f); for (let i = 0; i < max; i++) { const e = 1.2 + (i + slide) * 1.1, u = (i + slide) / max, z = 0.62 * Math.sin(Math.min(1, u) * Math.PI) ** 0.5; _w.set(m.x + Math.sin(f) * e, 0, m.z - Math.cos(f) * e); _s.setScalar(Math.max(0.01, z)); M.way.setMatrixAt(c++, _m.compose(_w, _q, _s)); } } M.way.count = c; if (c) M.way.instanceMatrix.needsUpdate = true;
    // Red Rover: where they are going to run
    const q = p.charge, w = q && (q.s === 'wind' || q.s === 'charge'); M.red.visible = M.redRing.visible = !!w && run; if (w) { const e = p.link(), l = hyp(e.x - q.x, e.z - q.z), f = Math.atan2(e.x - q.x, -(e.z - q.z)), b = q.s === 'wind' ? 1 - q.t / 1.05 : 1; M.redRing.position.x = M.red.position.x = q.x; M.redRing.position.z = M.red.position.z = q.z; M.red.rotation.y = -f; M.red.scale.set(1, 1, Math.max(0.1, l * b)); M.red.material.opacity = 0.7 + 0.22 * Math.sin(t * 20); M.redRing.scale.setScalar(1.1 + Math.sin(t * 18) * 0.12); }
    for (let i = 0; i < 9; i++) { const q = i < 8 ? p.folk[i] : m, a = this.act[i], on = i === 8 || a.obj.visible && q.s !== 'hid'; _s.setScalar(on ? 1 - 0.35 * Math.min(1, i < 8 ? a.yy || 0 : this.hero) : 0.0001); M.who.setMatrixAt(i, _m.compose(_w.set(q.x, 0, q.z), _q.identity(), _s)); } M.who.instanceMatrix.needsUpdate = true;
    const K = this.act[7]; M.crown.visible = K.obj.visible; if (M.crown.visible) { K.char.head.getWorldPosition(_v); K.obj.worldToLocal(_v); M.crown.position.set(_v.x, _v.y + 0.21, _v.z); M.crown.rotation.y = t * 0.8; M.crown.scale.setScalar(1.05); }
  }
  pluses(dt) { const c = this.g.camera; for (const e of this.ui.plus) { if (e.t <= 0) continue; e.t -= dt; if (e.t <= 0) { e.e.style.opacity = 0; continue; } e.y += dt * 1.3; _v.set(e.x + ARENA.x, e.y, e.z + ARENA.z).project(c); const k = Math.min(1, e.t * 3); e.e.style.opacity = k; const em = innerWidth < innerHeight ? 34 : 42, half = 2.6 * em; e.e.style.transform = `translate(${(clamp((_v.x + 1) / 2 * innerWidth, half, innerWidth - half) + e.ox * em).toFixed(1)}px, ${(Math.max(90, (1 - _v.y) / 2 * innerHeight) + e.oy * em).toFixed(1)}px) translate(-50%, -50%) scale(${(0.8 + 0.4 * Math.min(1, (1 - e.t) * 6 + 0.4)).toFixed(2)})`; } }
  // from the south, a little above, and always the same way round: up on the screen is north, to the Union
  camera(dt, c) {
    const p = this.play, m = p.me, tall = innerWidth < innerHeight, K = this.cam, n = p.n; let tx = m.x * 0.86 + m.vx * 0.22, tz = m.z * 0.86 + m.vz * 0.2, w = 1; if (p.aim && !p.aim.off) { tx += (p.aim.x - m.x) * 0.16; tz += (p.aim.z - m.z) * 0.16; } for (const q of p.chain) { tx += q.x * 0.05; tz += q.z * 0.05; w += 0.05; } tx /= w; tz /= w; if (p.pour) { tx *= 0.4; tz *= 0.4; } const end = this.mode === 'end'; if (end) { tx = 0; tz = 1.5; } const lim = tall ? 13 : 8.5; tx = clamp(tx, -lim, lim);
    K.x += (tx - K.x) * near(end ? 2.4 : 4.2, dt); K.z += (tz - K.z) * near(end ? 2.4 : 4.2, dt); const back = (1 + n * 0.028) * (end ? 0.82 : 1); K.d += (back - K.d) * near(2.4, dt); const D = (tall ? 13.6 : 10) * K.d, H = (tall ? 8.8 : 5.7) * K.d, s = this.shake * this.shake * 1.2; let x = K.x + ARENA.x, y = H, z = K.z + ARENA.z + D, lx = K.x + ARENA.x, ly = tall ? 0.2 : 0.75, lz = K.z + ARENA.z - (tall ? 1.2 : 1.6);
    if (this.mode === 'in') { const k = ss(0, this.len, this.mt), e = this.first ? 1 - k : 0, a = (1 - k) * 1.2; if (e > 0) { x += Math.sin(a) * 13 * e; y += 5.5 * e; z += -6 * e; lx += (ARENA.x - lx) * e; lz += (ARENA.z - lz) * e; ly += 1.5 * e; } }
    c.up.set(0, 1, 0); c.position.set(x + (Math.random() - 0.5) * s, y + (Math.random() - 0.5) * s, z); c.lookAt(_w.set(lx, ly, lz)); if (this.mode === 'in' && this.first && this.mt < 0.8) { const k = ss(0, 0.8, this.mt); _q.copy(c.quaternion); c.quaternion.slerpQuaternions(this.cam0.q, _q, k); c.position.lerpVectors(this.cam0.p, _v.copy(c.position), k); }
    const f = (tall ? 62 : 50) + (m.dive ? 3 : 0) - (this.slow < 0.7 && this.mode === 'run' ? 3 : 0); this.fov += (f - this.fov) * near(8, dt); return this.fov;
  }
}
const ZOOM = { speed: 0.6, size: 0.24, life: 0.35, colors: ['#ffd84d', '#ffe2a0'] }, TAIL = { speed: 0.4, size: 0.18, life: 0.3, colors: ['#fff6e2', '#ffe2a0'] }, REDS = { speed: 0.8, size: 0.26, life: 0.4, colors: ['#ff5a3c', '#ff9a6c'] }, GOLD = { speed: 0.5, size: 0.2, life: 0.6, colors: ['#ffd84d', '#fff2c0'] }, SWEAT = { speed: 1.4, size: 0.14, life: 0.5, grav: 5, up: 0.9 }, DIZZY = { speed: 0.1, size: 0.16, life: 0.45, grav: 0 };
