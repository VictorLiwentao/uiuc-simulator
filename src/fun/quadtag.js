// Quad Tag, any time: walk up to the orange ring on the Main Quad. You are IT. Four students run, you run faster and you dive: the
// ring under somebody turns gold when you can't miss. Every catch puts time on the clock and tags close together are a streak.
// tag-rules.js is the game and their heads; this is the controls, the picture, the sounds and the records. (Online, the hourly event is
// still played between people: ../social/jobs.js.)
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { ACORN } from './ui.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { TagRound, ARENA, CLOCK, MOST, DIVE, RUN_V, MEDALS } from './tag-rules.js';

export const PAD = [1, -70];
const TAUNTS = ['Over here!', 'Too slow!', 'Catch me!', 'Yoo-hoo!'];
const glow = (c, k, o = 0.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

export class QuadTag {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g; this.on = false; this.round = null; this.t0 = 0; this.me = { x: 0, z: 0, vx: 0, vz: 0 };
    // the way in: a ring on the lawn with a sign over it
    this.pad = new THREE.Group(); this.pad.name = 'fun-tag'; this.pad.position.set(PAD[0], 0, PAD[1]); this.pad.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 40).rotateX(-Math.PI / 2), glow('#ff7a2a', 1.6)); ring.position.y = GROUND.mark; ring.renderOrder = 2;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = 'rgba(13,26,48,0.94)'; x.beginPath(); x.roundRect(96, 12, 320, 104, 40); x.fill(); x.strokeStyle = '#ff7a2a'; x.lineWidth = 4; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffb27a'; x.font = '800 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.letterSpacing = '4px'; x.fillText('CATCH THEM ALL', 256, 39); x.letterSpacing = '0px'; x.fillStyle = '#f4ead8'; x.font = '800 40px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.fillText('QUAD TAG', 256, 80);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.label.renderOrder = 6;
    this.pad.add(ring, this.label); g.scene.add(this.pad);
    // the edge of the lawn you play on, the ring under the one you would dive at (gold: you can't miss), the glow of the golden one, a long shadow of your dive
    this.edge = new THREE.Mesh(new THREE.RingGeometry(ARENA.r - 0.25, ARENA.r + 0.05, 160).rotateX(-Math.PI / 2), glow('#ff7a2a', 1.1, 0.55)); this.edge.position.set(ARENA.x, GROUND.mark, ARENA.z);
    this.foot = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 36).rotateX(-Math.PI / 2), glow('#ffffff', 1.6)); this.foot.material.depthTest = true;
    this.over = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4).rotateX(Math.PI), glow('#ffc845', 1.8, 1));
    for (const m of [this.edge, this.foot, this.over]) { m.visible = false; m.renderOrder = 2; g.scene.add(m); }
    // the mouse button dives, as F and Space do; so does a tap on the picture
    const pic = g.renderer.domElement; let t0 = 0, x0 = 0, y0 = 0; this.tap = false;
    addEventListener('pointerdown', (e) => { if (!this.on || g.state !== 'play') return; if (e.pointerType === 'touch') { if (e.target.id === 'look-zone') { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; } } else if (e.button === 0 && (e.target === pic || document.pointerLockElement === pic)) this.tap = true; });
    addEventListener('pointerup', (e) => { if (t0 && e.pointerType === 'touch') { if (performance.now() - t0 < 260 && Math.hypot(e.clientX - x0, e.clientY - y0) < 14) this.tap = true; t0 = 0; } });
  }
  rec() { return this.fun.s.tag || (this.fun.s.tag = { rounds: 0, wins: 0, best: null, dodges: 0 }); }
  world() { const T = [], g = this.g; g.trees.forEachNear(ARENA.x, ARENA.z, ARENA.r + 8, (x, z) => { if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 6) T.push([x, z]); }); return { trees: T, solid: (x, z) => !!g.collision.inside(x, z, 0.8) }; }
  prompt(P) {
    if (this.on || this.fun.busy()) return null; const d = Math.hypot(P.x - PAD[0], P.z - PAD[1]); if (d > 2.2) return null;
    const R = this.rec(); return { d: d - 0.3, label: `Play Quad Tag${R.top ? ` · best ${R.top}` : ''}`, onInteract: () => this.start() };
  }
  goal() { return this.on ? { label: 'Catch them', x: ARENA.x, z: ARENA.z } : null; }

  start(again = false) {
    const g = this.g, fun = this.fun, P = g.player, G = g.gadgets;
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (fun.quests.timed()) { g.hud.toast('Busy', 'Finish your timed quest first!', 3000); return; }
    if (g.social && g.social.jobs.busy()) { g.hud.toast('Busy', 'Finish your current game first.', 2500); return; }
    if (fun.golf.round) fun.golf.end(true); if (fun.races.run) fun.races.stop();
    if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true); if (G && G.suit && G.suit.on) G.setSuit(false);
    this.round = new TagRound({ n: 5, seed: (Math.random() * 1e9) | 0, world: this.world() }); const R = this.round;
    this.act = R.p.map((_, i) => i ? fun.actors.get(i - 1).show(null) : null); for (const a of this.act) if (a) { a.tagFar = 60; a.tagCol = null; a.drawTag(); a.bub = 0; a.lean.rotation.x = 0; }
    const y = R.p[0]; P.pos.set(y.x, 0, y.z); P.speed = 0; P.facing = g.rig.yaw = 0; g.rig.pitch = 0.2; g.rig.hasHead = false; const m = this.me; m.x = y.x; m.z = y.z; m.vx = m.vz = 0; m.f = 0;
    this.on = true; this.count = again ? 1.2 : 2.4; this.cd = 9; this.calls = 0; this.stop0 = 0; this.tap = false; this.best0 = this.rec().top || 0; this.gone = false; this.dives = 0; this.dv = null;
    this.edge.visible = true; this.pad.visible = false;
    fun.gameHud.open(this, [{ id: 'retry', label: 'Again', key: 'R', code: 'KeyR', fn: () => { this.stop(); this.start(true); } }, { id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => { this.stop(); g.hud.toast('Quad Tag', 'The ring on the lawn starts a new round.', 2600); } }]);
    const B = g.input.touchRoot && g.input.touchRoot.querySelector('[data-role="throw"]'); if (B && !this.btn) { this.btn = B; this.word = B.textContent; B.textContent = 'Dive'; }
    fun.track(); bus.emit('tag', { phase: 'start' });
  }
  stop() {
    this.on = false; this.round = null; for (const a of this.act || []) if (a) { a.tagCol = null; a.lean.rotation.x = 0; a.hide(); }
    for (const m of [this.edge, this.foot, this.over]) m.visible = false; this.vig(false); this.g.input.sprint = false; if (this.btn) { this.btn.textContent = this.word; this.btn = null; } this.fun.ui.meter.classList.remove('on');
    const A = this.g.activities; this.g.player.boost = A && A.luck > 0 ? 1.12 : 1; this.fun.gameHud.close(this);
  }
  vig(on) { const S = this.g.social; if (S && S.vig && this._vig !== on) { this._vig = on; S.vig.classList.toggle('on', on); } }

  update(dt) {
    const g = this.g, fun = this.fun, P = g.player, dp = Math.hypot(P.pos.x - PAD[0], P.pos.z - PAD[1]);
    this.pad.visible = !this.on && dp < 220 && g.state !== 'title' && !fun.golf.round && !fun.races.run;
    if (this.pad.visible) { const k = Math.max(1, Math.min(4, dp / 16)); this.label.visible = dp < 75; this.label.scale.set(3 * k, 0.75 * k, 1); this.label.position.y = 2.3 + 0.35 * k; if (dp < 25 && !this.got) { this.got = true; for (let i = 0; i < 4; i++) fun.actors.get(i).prepare(null); } }
    if (!this.on || g.state !== 'play') return;
    const R = this.round, I = g.input, T = g.tracker; g.activities.stillT = 0; if (T && T.beacon) T.beacon.visible = false;
    if (P.riding || P.boarding || Math.hypot(P.pos.x - ARENA.x, P.pos.z - ARENA.z) > ARENA.r + 45) { this.stop(); g.hud.toast('Quad Tag', 'You left the game. The ring on the lawn starts a new round.', 3000); return; }
    if (this.count > 0) {
      const b = Math.ceil(this.count / 0.8); this.count -= dt; const n = Math.ceil(this.count / 0.8); P.stun = 0.1; P.speed = 0;
      if (n !== b || this.cd === 9) { this.cd = n; if (n >= 1 && n <= 3) { fun.ui.countdown(n === 1 ? 'Ready' : String(n)); fun.sfx.beep(); } }
      if (this.count <= 0) { fun.ui.countdown('Catch them!', true); fun.sfx.beep(true); }
      this.draw(dt); this.hud(dt); return;
    }
    // you always run, a little faster than any of them, and never off the lawn
    I.sprint = true; P.boost = RUN_V / 7; const m = this.me, ex = P.pos.x - ARENA.x, ez = P.pos.z - ARENA.z, el = Math.hypot(ex, ez); if (el > ARENA.r) { P.pos.x = ARENA.x + ex * ARENA.r / el; P.pos.z = ARENA.z + ez * ARENA.r / el; }
    m.vx += ((P.pos.x - m.x) / Math.max(dt, 1e-3) - m.vx) * Math.min(1, dt * 14); m.vz += ((P.pos.z - m.z) / Math.max(dt, 1e-3) - m.vz) * Math.min(1, dt * 14); m.x = P.pos.x; m.z = P.pos.z; const ax = I.axis(); m.f = Math.hypot(ax[0], ax[1]) > 0.2 ? P.facing : g.rig.yaw;
    m.dive = this.tap || I.wasPressed('KeyF') || I.wasPressed('Space') || I.wasPressed('KeyC') || I.wasPressed('KeyE'); this.tap = false;
    if (this.stop0 > 0) this.stop0 -= dt;   // (a tag: the whole game holds its breath)
    else for (const e of R.step(Math.min(dt, 0.05), m)) this.event(e);
    if (!this.on) return;
    const D = R.dive, F = P.foot.m; if (D) {   // the body: headlong, straight at them; a miss ends on the belly
      if (this.dv !== D) { this.dv = D; F.mode = 'dive'; F.vy = 3; F.t = 0; F.air = 1; F.buf = 0; F.stage = 0; F.cut = true; }   // (set by hand: it is the game's dive, not one of your moves to collect)
      P.facing = D.f; P.speed = this.stop0 > 0 ? 0 : DIVE.v; fun.fx.emit('spark', P.pos.x, P.pos.y + 0.7, P.pos.z, ZOOM);
    } else if (this.dv) { this.dv = null; }
    this.draw(dt); this.hud(dt);
  }
  event(e) {
    const fun = this.fun, R = this.round, a = this.act, g = this.g;
    if (e.k === 'tag') {
      const v = R.p[e.who], P = g.player, F = P.foot.m; this.stop0 = 0.07; fun.fx.burst('star', v.x, 1.2, v.z, e.gold ? 40 : 22, { speed: 6, size: 0.3, colors: e.gold ? ['#ffd84d', '#fff2c0'] : ['#ffb27a', '#ffffff', '#ffd84d'] }); fun.fx.burst('leaf', v.x, 0.3, v.z, 14, { speed: 4, up: 1 });
      F.mode = 'ground'; F.vy = 0; P.pos.y = 0; P.speed = RUN_V; this.dv = null; if (g.rig.fovKick !== undefined) g.rig.fovKick += 7;
      fun.sfx.ring(Math.min(12, e.n - 1)); fun.sfx.thunk(); fun.sfx.whoosh(); if (e.gold) fun.sfx.sparkle(); fun.ui.callout(e.gold ? 'The golden one! +3' : e.n >= 5 ? `×${e.n}! +2` : e.n > 1 ? `×${e.n}` : `Got ${a[e.who].name}!`, e.gold || e.n >= 5 ? '#ffd84d' : '#fff2d0'); fun.bump('tags');
      if (this.best0 && !this.gone && R.score > this.best0) { this.gone = true; fun.sfx.fanfare('silver'); fun.ui.countdown('New best!', true); }
      const next = MEDALS.find(m => m[1] <= R.score && m[1] > R.score - e.pts); if (next) { fun.ui.countdown(`${next[0][0].toUpperCase() + next[0].slice(1)}!`, true); fun.sfx.fanfare(next[0]); }
      a[e.who].waveT = 0.8;
    } else if (e.k === 'dive') { fun.sfx.throw(); fun.sfx.whoosh(); this.dives++; if (g.rig.fovKick !== undefined) g.rig.fovKick += 5; }
    else if (e.k === 'miss') { g.player.speed = Math.min(g.player.speed, 7); fun.sfx.thud(); if (e.who > 0) fun.ui.callout('Too far!', '#9fe8ff'); }
    else if (e.k === 'gold') { fun.sfx.sparkle(); fun.ui.callout(`${a[e.who].name} is golden!`, '#ffd84d'); }
    else if (e.k === 'taunt') { const c = a[e.who]; if (c) { c.drawTag(TAUNTS[(this.calls++) % TAUNTS.length]); c.bub = 1.5; c.waveT = 1.5; } }
    else if (e.k === 'hurry') fun.sfx.beep(true);
    else if (e.k === 'end') this.finish();
  }
  draw(dt) {
    const R = this.round, g = this.g, fun = this.fun, t = fun.t, hold = this.stop0 > 0;
    for (const p of R.p) {
      if (!p.i) continue; const a = this.act[p.i], v = this.count > 0 || hold ? 0 : Math.hypot(p.vx, p.vz), turn = a.pf == null ? 0 : Math.atan2(Math.sin(p.f - a.pf), Math.cos(p.f - a.pf)) / Math.max(dt, 0.004); a.pf = p.f;
      if (a.bub > 0) { a.bub -= dt; if (a.bub <= 0) a.drawTag(); }
      a.at(dt, p.x, 0, p.z, p.f, Math.min(v, 9), Math.max(-4, Math.min(4, turn)) * 0.5); a.lean.rotation.x = p.stun > 0 ? -0.22 * Math.sin(Math.min(1, p.stun / 0.75) * Math.PI) : 0;
    }
    const A = this.count > 0 ? null : R.aim, sure = A && (R.dive ? R.dive.sure : R.sure(A)); this.foot.visible = !!A;
    if (A) { const k = sure ? 1.15 + Math.sin(t * 16) * 0.09 : 0.85; this.foot.position.set(A.x, GROUND.mark + 0.01, A.z); this.foot.scale.setScalar(k); this.foot.material.color.set(sure ? '#ffb420' : '#ffffff').multiplyScalar(sure ? 2 : 1.1); this.foot.material.opacity = sure ? 1 : 0.55; if (sure && this.was !== A.i) fun.sfx.tick(); } this.was = sure ? A.i : 0;
    const G = R.gold ? R.p[R.gold] : null; this.over.visible = !!G; if (G) { this.over.position.set(G.x, 2.75 + Math.abs(Math.sin(t * 5)) * 0.18, G.z); this.over.rotation.y = t * 3; fun.fx.emit('spark', G.x, 1, G.z, GOLD); }
    this.edge.material.opacity = Math.hypot(g.player.pos.x - ARENA.x, g.player.pos.z - ARENA.z) > ARENA.r - 4 ? 0.95 : 0.5;
  }
  hud() {
    const R = this.round, fun = this.fun, left = Math.ceil(R.left), M = fun.ui.meter, next = [...MEDALS].reverse().find(m => m[1] > R.score);
    if (left <= 5 && left !== this.lastS && left > 0) { this.lastS = left; fun.sfx.beep(); } else if (left > 5) this.lastS = 0;
    M.classList.toggle('on', this.count <= 0 && R.t > 0.9); M.querySelector('.lb').textContent = left <= 5 ? `Hurry! ${left}` : `Time ${left}`; M.querySelector('i').style.width = (R.left / MOST * 100).toFixed(1) + '%'; M.querySelector('b').style.display = 'none'; this.vig(left <= 5 && this.count <= 0);
    fun.gameHud.set(`${R.score}`, `points${R.chain > 1 ? ` · <span style="color:#ffcf5a">×${R.chain}</span>` : ''}`, this.tip(), true);
    fun.gameHud.goal && fun.gameHud.goal(next ? `${next[0][0].toUpperCase() + next[0].slice(1)} at ${next[1]}` : this.best0 ? `Your best ${Math.max(this.best0, R.score)}` : '');
  }
  tip() { const R = this.round; if (R.score >= 2 || (this.rec().rounds || 0) > 3) return ''; return this.dives && !R.score ? 'Wait for the gold ring, then dive' : say('Run up to someone. <kbd>F</kbd> or the mouse button dives', 'Run up to someone. Dive when the ring is gold'); }
  finish() {
    const fun = this.fun, g = this.g, R = this.round, rec = this.rec(), n = R.score, medal = (MEDALS.find(m => n >= m[1]) || ['none'])[0], win = medal === 'gold' || medal === 'silver', best = n > (rec.top || 0), had = rec.medal, order = ['none', 'bronze', 'silver', 'gold'];
    rec.rounds = (rec.rounds || 0) + 1; if (win) { rec.wins = (rec.wins || 0) + 1; fun.bump('tagWins'); } if (best) rec.top = n; const up = order.indexOf(medal) > order.indexOf(had || 'none'); if (up) rec.medal = medal;
    const pts = Math.min(60, n * 2) + (up ? { bronze: 40, silver: 70, gold: 120 }[medal] : 0), next = [...MEDALS].reverse().find(m => m[1] > n); fun.save();
    fun.ui.countdown('Time!', win); fun.sfx.fanfare(medal); if (fun.sfx.crowd) fun.sfx.crowd(win ? 2.4 : 1.2); const P = g.player.pos; if (win) fun.fx.confetti(P.x, 2, P.z, 140);
    const place = win ? 1 : medal === 'bronze' ? 2 : 3; bus.emit('tag', { phase: 'end', place, best }); fun.emit('tag-round', { place });
    for (const p of R.p) p.vx = p.vz = 0; for (const a of this.act) if (a) a.waveT = 2; this.on = false; g.input.sprint = false; g.player.boost = 1; fun.gameHud.close(this); fun.ui.meter.classList.remove('on'); this.vig(false); this.foot.visible = false; this.ending = 1.1; this.keep = () => {
      this.stop(); const prev = g.state; g.state = 'paused';
      const html = `<div class="k">Quad Tag</div>${medal === 'none' ? '' : `<div class="medal" style="background:${{ gold: 'linear-gradient(180deg,#ffe58a,#e0a92b)', silver: 'linear-gradient(180deg,#f2f4f7,#a9b6c6)', bronze: 'linear-gradient(180deg,#f0b98a,#a8652f)' }[medal]}"></div>`}<h2>${medal === 'none' ? 'They got away' : `${medal[0].toUpperCase() + medal.slice(1)}!`}</h2><div class="big">${n}</div><div class="k" style="opacity:.8">points</div>${best && rec.rounds > 1 ? '<div class="nb">New best</div>' : ''}
        <div class="rows"><div><span>Longest streak</span><b>×${R.best}</b></div>${best ? '' : `<div><span>Your best</span><b>${rec.top || n}</b></div>`}${next ? `<div><span>${next[0][0].toUpperCase() + next[0].slice(1)}</span><b>${next[1]}</b></div>` : ''}</div><div class="rew">${ACORN}+${pts}</div>`;
      fun.ui.card(html, [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.start(true) }, ...fun.games.onward('tag'), { label: 'Done', key: 'Esc', code: 'Escape' }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; });
      setTimeout(() => fun.award(pts, 'Quad Tag'), 600);
    };
  }
  // the moment after the whistle
  after(dt) { if (!(this.ending > 0) || this.g.state !== 'play') return; this.ending -= dt; if (this.round) this.draw(dt); if (this.ending <= 0) { const f = this.keep; this.keep = null; if (f) f(); } }
}
const ZOOM = { speed: 0.5, size: 0.22, life: 0.35, colors: ['#ffd84d', '#ffe2a0'] }, GOLD = { speed: 0.8, size: 0.24, life: 0.6, colors: ['#ffd84d', '#fff2c0'] };
