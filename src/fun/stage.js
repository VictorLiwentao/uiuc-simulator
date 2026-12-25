// What every game that takes the whole screen shares: the way in and out (the player, the campus screen, the camera, the
// lens and the keys are put away and given back as they were), the big words, the hint at the bottom, Leave and the result.
//   class MyGame extends Stage { constructor(fun) { super(fun, { id, name, line, css, html }) } }
// and it brings: make() once, start(first), each(dt) every frame, camera(dt, c), key(code, down, again) -> true if it was its key,
// put() where the player stands afterwards. enter(), leave(), say(), hint() and result() are here.
import { outside } from '../interiors/out.js';
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { byHand } from '../input.js';
import { bus } from '../bus.js';
import { ACORN } from './ui.js';
import { freeMouse } from '../mouse.js';

export const ORDER = ['none', 'bronze', 'silver', 'gold'], MEDAL = { gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }, PRIZE = { gold: 150, silver: 80, bronze: 40 };
const CSS = `
.stg { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; } .stg.on { display: block; }
.stg .grab { position: absolute; inset: 0; touch-action: none; } .stg.touch .grab, .stg.mouse .grab { pointer-events: auto; }
.stg .top { position: absolute; top: calc(16px + var(--sat)); left: calc(20px + var(--sal, 0px)); display: flex; align-items: stretch; gap: 10px; }
.stg .sum { background: rgba(12,22,40,.84); border-radius: 18px; padding: 6px 20px 8px; min-width: 74px; text-align: center; font-variant-numeric: tabular-nums; } .stg .sum span { display: block; font-size: calc(12.5px * var(--s)); font-weight: 700; opacity: .72; white-space: nowrap; } .stg .sum b { font-size: calc(34px * var(--s)); font-weight: 900; line-height: 1.05; white-space: nowrap; }
.stg .x0 { position: absolute; top: calc(18px + var(--sat)); right: calc(20px + var(--sar)); pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); color: #fff6e2; background: rgba(12,22,40,.84); border: 1px solid rgba(255,246,226,.2); border-radius: 999px; padding: 0 18px; min-height: 44px; cursor: pointer; }
.stg kbd { font-family: var(--ui); font-weight: 800; font-size: .86em; border: 1.5px solid currentColor; border-bottom-width: 3px; border-radius: 6px; padding: 0 7px; margin: 0 2px; }
.stg .shout { position: absolute; left: 0; right: 0; top: 23%; text-align: center; font-size: calc(78px * var(--s)); font-weight: 900; line-height: 1; opacity: 0; color: #fff6e2; text-shadow: 0 4px 0 #13294b, 0 0 30px rgba(12,22,40,.75); } .stg .shout small { display: block; font-size: .32em; font-weight: 800; color: #ffcf5a; margin-top: 8px; text-shadow: 0 2px 0 #13294b, 0 0 14px rgba(12,22,40,.8); }
.stg .shout.go { animation: stgShout 1.25s ease-out; } .stg .shout.sm { font-size: calc(46px * var(--s)); } .stg .shout.hot { color: #ffcf5a; } @keyframes stgShout { 0% { opacity: 0; transform: scale(.5) rotate(-4deg); } 14% { opacity: 1; transform: scale(1.12) rotate(-2deg); } 24% { transform: scale(1) rotate(-2deg); } 74% { opacity: 1; transform: scale(1) rotate(-2deg); } 100% { opacity: 0; transform: translateY(-34px) rotate(-2deg); } }
.stg .name { padding: 0 18px; box-sizing: border-box; position: absolute; left: 0; right: 0; top: 30%; text-align: center; opacity: 0; transition: opacity .4s; text-shadow: 0 3px 24px rgba(0,0,0,.6); } .stg .name.on { opacity: 1; } .stg .name b { display: block; font-size: calc(64px * var(--s)); font-weight: 900; letter-spacing: -.01em; } .stg .name span { font-size: calc(19px * var(--s)); font-weight: 700; }
.stg .tip { position: absolute; left: 50%; bottom: calc(34px + var(--sab)); transform: translate(-50%, 10px); padding: 13px 24px; border-radius: 16px; background: #fff6e2; color: #101d36; font-weight: 750; font-size: calc(18px * var(--s)); max-width: 86vw; text-align: center; opacity: 0; transition: opacity .25s, transform .25s; } .stg .tip.on { opacity: 1; transform: translate(-50%, 0); }
.stg.end .top, .stg.end .x0, .stg.end .tip, .stg.in .top, .stg.in .tip { opacity: 0; visibility: hidden; }
@media (max-height: 500px) { .stg .top { top: calc(8px + var(--sat)); gap: 6px; } .stg .sum { padding: 3px 14px 4px; min-width: 54px; border-radius: 14px; } .stg .sum b { font-size: 23px; } .stg .sum span { font-size: 11px; } .stg .x0 { top: calc(8px + var(--sat)); } .stg .shout { font-size: 50px; } .stg .shout.sm { font-size: 34px; } .stg .name b { font-size: 46px; } .stg .tip { bottom: calc(14px + var(--sab)); padding: 9px 18px; font-size: 15.5px; } }
@media (orientation: portrait) and (max-width: 700px) { .stg .top { left: 10px; right: 10px; top: calc(62px + var(--sat)); gap: 6px; } .stg .sum { padding: 4px 12px; min-width: 50px; } .stg .sum b { font-size: 22px; } .stg .x0 { top: calc(10px + var(--sat)); right: 12px; } .stg .shout { font-size: 52px; top: 20%; } .stg .shout.sm { font-size: 36px; } .stg .name b { font-size: 46px; } .stg .tip { bottom: calc(60px + var(--sab)); width: max-content; } }
`;
let styled = false;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

export class Stage {
  // mood: the campus tune it plays to (music.js); mouse: the mouse plays too (clicks and moves reach .grab); inside: it is played in a room
  constructor(fun, { id, name, line, css = '', html = '', mood = 'race', mouse = false, game = id, inside = false }) {
    this.fun = fun; this.g = fun.g; this.opt = { id, name, line, css, html, mouse, game, inside }; this.id = id; this.mood = mood; this.on = false; this.t = 0; this.tipT = 0; this.fov = 60; this.card = null;
    this.onKey = (e) => {
      if (document.querySelector('.fun-card') || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code;
      const mine = c === 'Escape' ? (this.leave(), true) : c === 'KeyR' && !e.repeat ? (this.again && this.again(), true) : this.key(c, true, e.repeat); if (mine) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    this.offKey = (e) => { this.key(e.code, false, false); }; this.blur = () => { if (this.letGo) this.letGo(); };
  }
  get rec() { const s = this.fun.s; return s[this.id] || (s[this.id] = {}); }
  key() { return false; } prompt() { return null; }
  enter(...a) {
    const g = this.g, fun = this.fun; if (this.on) return false; if (fun.races.run || fun.golf.round || (g.activities && g.activities.pp) || (fun.quests && fun.quests.timed()) || (g.social && g.social.jobs.busy())) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return false; }   // (a passing period, a timed quest, a game with friends: they would go on without you)
    // under the open sky unless opt.inside: out of the building that is still around you, and not while a door is opening (its room would be drawn over the game)
    if (!this.opt.inside && !outside(g.interiors)) return false;
    const A = g.gadgets && g.gadgets.air; if (A && A.mode) A.toGround(); if (g.player.boarding) g.player.dismount(true); if (g.player.riding) g.player.setBike(false);
    this.on = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes'; freeMouse(); if (g.input.showTouch) g.input.showTouch(false); g.hud.root.classList.add('hidden'); if (this.mark) this.mark.visible = false;
    if (!this.el) this.dom(); if (!this.made) { this.made = true; this.make(...a); }
    this.seen = g.player.obj.visible; this.cam0 = { p: g.camera.position.clone(), q: g.camera.quaternion.clone(), fov: g.camera.fov }; this.fov = g.camera.fov;
    this.el.classList.add('on'); this.el.classList.toggle('touch', byHand()); this.el.classList.toggle('mouse', this.opt.mouse && !byHand()); addEventListener('keydown', this.onKey, true); addEventListener('keyup', this.offKey, true); addEventListener('blur', this.blur);
    fun.sfx.secret(); fun.bump(this.id); this.start(true, ...a); return true;
  }
  leave() {
    if (!this.on) return; const g = this.g, P = g.player; this.on = false; this.pay(); if (this.card) { const c = this.card; this.card = null; c.close(); } this.blur(); this.el.classList.remove('on', 'end', 'in'); this.ui.name.classList.remove('on'); this.ui.tip.classList.remove('on');
    removeEventListener('keydown', this.onKey, true); removeEventListener('keyup', this.offKey, true); removeEventListener('blur', this.blur); if (this.end) this.end();
    P.obj.visible = this.seen !== false; P.vel.set(0, 0, 0); P.speed = 0; P.vy = 0; P.onGround = true; const yaw = this.put(P); P.obj.position.copy(P.pos); if (yaw !== undefined) { P.facing = yaw; g.rig.yaw = yaw; } g.rig.pitch = 0.1; g.rig.hasHead = false; g.rig.setNear(g.rig.near0); g.camera.up.set(0, 1, 0); g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix();
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true); if (g.state === 'chimes') g.state = this.prev || 'play';
  }
  dom() {
    if (!styled) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); } if (this.opt.css) { const s = document.createElement('style'); s.textContent = this.opt.css; document.head.append(s); }
    const el = this.el = document.createElement('div'); el.id = this.id + '-stage'; el.className = 'stg ' + this.id; el.innerHTML = `<div class="grab"></div><div class="top">${this.opt.html}</div><button class="x0">Leave${isTouch ? '' : ' <kbd>Esc</kbd>'}</button><div class="name"><b>${this.opt.name}</b><span>${this.opt.line}</span></div><div class="shout"></div><div class="tip"></div>`;
    document.body.append(el); const q = this.$ = (s) => el.querySelector(s); this.ui = { shout: q('.shout'), tip: q('.tip'), name: q('.name') }; q('.x0').onclick = () => this.leave();
  }
  say(t, small = '', cls = '') { const e = this.ui.shout; e.innerHTML = `${t}${small ? `<small>${small}</small>` : ''}`; e.className = 'shout ' + cls; void e.offsetWidth; e.classList.add('go'); }
  hint(t, sec = 4) { this.ui.tip.innerHTML = t; this.ui.tip.classList.add('on'); this.tipT = sec; }
  hush() { this.tipT = 0; this.ui.tip.classList.remove('on'); }
  // what a round earned, once: with its card, or without when you are off before the card is up
  pay() { const n = this.owed; this.owed = 0; if (n) this.fun.award(n, this.opt.name, { noFx: true }); }
  // the result: how many points, the medals [[name, points]...], what the rows say. The medal and the best are kept, the acorns come once for each medal
  settle(score, medals, { per = 5, first = 30, less = false } = {}) {
    const R = this.rec, fun = this.fun, medal = (medals.find(m => (less ? score <= m[1] : score >= m[1])) || ['none'])[0], had = R.best, best = had === undefined || (less ? score < had : score > had); let pts = Math.round(per ? score / per : 0) + (R.rounds ? 0 : first);
    if (ORDER.indexOf(medal) > ORDER.indexOf(R.medal || 'none')) { pts += PRIZE[medal]; R.medal = medal; } R.rounds = (R.rounds || 0) + 1; if (best) R.best = score; fun.save(); const next = [...medals].reverse().find(m => (less ? score > m[1] : score < m[1])); bus.emit(this.id, { phase: 'done', score }); this.pay(); this.owed = pts; this.owedT = 4; return { score, medal, best: best && had !== undefined, pts, next };
  }
  result(r, { title, big, small = '', rows = [], again = 'Again', fmt = String }) {
    this.el.classList.add('end'); this.hush(); const L = [...rows], S = this.g.share, vs = S && S.versus(this.opt.game, r.score); if (vs) L.unshift(['Your friend', fmt(vs.beat)]); if (r.next) L.push([`${cap(r.next[0])} medal`, fmt(r.next[1])]);
    this.card = this.fun.ui.card(`<div class="k">${this.opt.name}</div><h2>${title}</h2>${r.medal === 'none' ? '' : `<div class="medal" style="background:${MEDAL[r.medal]}">${r.medal[0].toUpperCase()}</div>`}<div class="big">${big}</div>${small ? `<div class="k" style="opacity:.8">${small}</div>` : ''}${vs && vs.won ? '<div class="nb">You beat your friend!</div>' : r.best ? '<div class="nb">Best so far</div>' : ''}<div class="rows">${L.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><div class="rew">${ACORN}+${r.pts}</div>`,
      [{ label: again, key: 'R', code: 'KeyR', gold: true, fn: () => { this.card = null; if (this.on) this.again(); } }, ...this.fun.games.onward(this.opt.game, () => { this.card = null; this.leave(); }), { label: 'Leave', key: 'Esc', code: 'Escape', fn: () => { this.card = null; this.leave(); } }]); if (S && r.score > 0) this.fun.ui.dare(this.card, (b) => S.game(this.opt.game, r.score, b)); this.owedT = 0.4;
  }
  update(dt) { this.t += dt; if (this.owed && (this.owedT -= dt) <= 0) this.pay(); if (!this.on) { if (this.idle) this.idle(dt); return; } if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.ui.tip.classList.remove('on'); this.each(dt); if (this.on) this.lens(dt); }
  // the camera: camera(dt, c) places it and says how wide it sees
  lens(dt) {
    const g = this.g, c = g.camera, f = this.camera(dt, c); if (f && Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix(); } const R = g.rig; (R._nearAt || (R._nearAt = new THREE.Vector3())).copy(c.position); R.setNear(0.3);
  }
}
