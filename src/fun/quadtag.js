// Quad Tag against computer students (actors.js), any time: walk up to the orange ring on the Main Quad. One of you is IT; least
// time as IT when the 75 seconds are up wins. tag-rules.js is the game and their heads; this draws it, keeps you in it and
// keeps the records. (Online, the hourly event is still played between people: ../social/jobs.js.)
import * as THREE from 'three';
import { GROUND } from '../layers.js';
import { ACORN } from './ui.js';
import { say } from '../input.js';
import { bus } from '../bus.js';
import { TagRound, ARENA, ROUND, LAST } from './tag-rules.js';

export const PAD = [1, -70];
const ORD = ['1st', '2nd', '3rd', '4th'], TAUNTS = ['Over here!', 'Too slow!', 'Catch me!', 'Yoo-hoo!'];
const glow = (c, k, o = 0.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

export class QuadTag {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g; this.on = false; this.round = null; this.t0 = 0; this.me = { x: 0, z: 0, vx: 0, vz: 0 };
    // the way in: a ring on the lawn with a sign over it
    this.pad = new THREE.Group(); this.pad.name = 'fun-tag'; this.pad.position.set(PAD[0], 0, PAD[1]); this.pad.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 40).rotateX(-Math.PI / 2), glow('#ff7a2a', 1.6)); ring.position.y = GROUND.mark; ring.renderOrder = 2;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = 'rgba(13,26,48,0.94)'; x.beginPath(); x.roundRect(96, 12, 320, 104, 40); x.fill(); x.strokeStyle = '#ff7a2a'; x.lineWidth = 4; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffb27a'; x.font = '800 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.letterSpacing = '4px'; x.fillText('75 SECONDS', 256, 39); x.letterSpacing = '0px'; x.fillStyle = '#f4ead8'; x.font = '800 40px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.fillText('QUAD TAG', 256, 80);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.label.renderOrder = 6;
    this.pad.add(ring, this.label); g.scene.add(this.pad);
    // the edge of the lawn you play on, the ring under whoever is IT with an arrow over them, and the acorns
    this.edge = new THREE.Mesh(new THREE.RingGeometry(ARENA.r - 0.25, ARENA.r + 0.05, 160).rotateX(-Math.PI / 2), glow('#ff7a2a', 1.1, 0.55)); this.edge.position.set(ARENA.x, GROUND.mark, ARENA.z);
    this.foot = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.9, 32).rotateX(-Math.PI / 2), glow('#ff5f05', 2));
    this.over = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 4).rotateX(Math.PI), glow('#ff5f05', 1.7, 1));
    this.dash = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 4).rotateX(-Math.PI / 2).translate(0, 0, -2), glow('#ff5f05', 1.2, 0.35));
    const nut = new THREE.SphereGeometry(0.3, 14, 10); nut.scale(1, 1.25, 1); this.nuts = [0, 1, 2].map(() => { const m = new THREE.Mesh(nut, glow('#ffc845', 1.5, 1)); return m; });
    for (const m of [this.edge, this.foot, this.over, this.dash, ...this.nuts]) { m.visible = false; m.renderOrder = 2; g.scene.add(m); }
  }
  rec() { return this.fun.s.tag || (this.fun.s.tag = { rounds: 0, wins: 0, best: null, dodges: 0 }); }
  world() { const T = [], g = this.g; g.trees.forEachNear(ARENA.x, ARENA.z, ARENA.r + 8, (x, z) => { if (Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 6) T.push([x, z]); }); return { trees: T, solid: (x, z) => !!g.collision.inside(x, z, 0.8) }; }
  prompt(P) {
    if (this.on || this.fun.busy()) return null; const d = Math.hypot(P.x - PAD[0], P.z - PAD[1]); if (d > 2.2) return null;
    const R = this.rec(); return { d: d - 0.3, label: `Play Quad Tag${R.wins ? ` · won ${R.wins}` : ''}`, onInteract: () => this.start() };
  }
  goal() { if (!this.on || !this.round) return null; const p = this.round.it ? this.round.p[this.round.it] : this.nearest(); return { label: this.round.it ? `${this.name(this.round.it)} is IT: get away` : "You're IT: catch someone", x: p.x, z: p.z }; }
  name(i) { return i ? this.act[i].name : 'You'; }
  nearest() { const R = this.round, y = R.p[0]; let b = null, bd = 1e9; for (const p of R.p) if (p.i && p.safe <= 0) { const d = Math.hypot(p.x - y.x, p.z - y.z); if (d < bd) { bd = d; b = p; } } return b || R.p[1]; }

  start(again = false) {
    const g = this.g, fun = this.fun, P = g.player, G = g.gadgets;
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (fun.quests.timed()) { g.hud.toast('Busy', 'Finish your timed quest first!', 3000); return; }
    if (g.social && g.social.jobs.busy()) { g.hud.toast('Busy', 'Finish your current game first.', 2500); return; }
    if (fun.golf.round) fun.golf.end(true); if (fun.races.run) fun.races.stop();
    if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true); if (G && G.suit && G.suit.on) G.setSuit(false);
    const n = g.quality && g.quality.props < 0.6 ? 4 : 5, wins = this.rec().wins;
    this.round = new TagRound({ n, seed: (Math.random() * 1e9) | 0, skill: Math.min(1, 0.1 + wins * 0.12), world: this.world() });
    this.act = Array.from({ length: n }, (_, i) => i ? fun.actors.get(i - 1).show(null) : null); for (const a of this.act) if (a) { a.tagFar = 80; a.tagCol = null; a.drawTag(); }
    const y = this.round.p[0]; P.pos.set(y.x, 0, y.z); P.speed = 0; P.facing = g.rig.yaw = y.f; g.rig.pitch = 0.16; g.rig.hasHead = false; this.me.x = y.x; this.me.z = y.z;
    this.on = true; this.count = again ? 2.05 : 3.4; this.cd = 9; this.beat = 0; this.msg = ''; this.calls = 0; this.act.forEach(a => { if (a) a.bub = 0; });
    this.edge.visible = true; this.pad.visible = false;
    fun.gameHud.open(this, [{ id: 'retry', label: 'Restart', key: 'R', code: 'KeyR', fn: () => { this.stop(); this.start(true); } }, { id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => { this.stop(); g.hud.toast('Quad Tag', 'The ring on the lawn starts a new round.', 2600); } }]);
    if (!again) fun.ui.showSplash('75 seconds', 'Quad Tag', `Least time as IT wins. ${say('Hold Shift to run', 'Push the stick to the rim to run')}. Acorns make you faster.`, '', true);
    fun.track(); bus.emit('tag', { phase: 'start' });
  }
  stop() {
    this.on = false; this.round = null; for (const a of this.act || []) if (a) { a.tagCol = null; a.hide(); }
    for (const m of [this.edge, this.foot, this.over, this.dash, ...this.nuts]) m.visible = false; this.vig(false);
    const A = this.g.activities; this.g.player.boost = A && A.luck > 0 ? 1.12 : 1; this.fun.gameHud.close(this);
  }
  vig(on) { const S = this.g.social; if (S && S.vig && this._vig !== on) { this._vig = on; S.vig.classList.toggle('on', on); } }

  update(dt) {
    const g = this.g, fun = this.fun, P = g.player, dp = Math.hypot(P.pos.x - PAD[0], P.pos.z - PAD[1]);
    this.pad.visible = !this.on && dp < 220 && g.state !== 'title' && !fun.golf.round && !fun.races.run;
    if (this.pad.visible) { const k = Math.max(1, Math.min(4, dp / 16)); this.label.visible = dp < 75; this.label.scale.set(3 * k, 0.75 * k, 1); this.label.position.y = 2.3 + 0.35 * k; if (dp < 25 && !this.got) { this.got = true; for (let i = 0; i < 4; i++) fun.actors.get(i).prepare(null); } }
    if (!this.on || g.state !== 'play') return;
    const R = this.round, y = R.p[0], A = g.activities; g.activities.stillT = 0;
    if (P.riding || P.boarding || Math.hypot(P.pos.x - ARENA.x, P.pos.z - ARENA.z) > ARENA.r + 45) { this.stop(); g.hud.toast('Quad Tag', 'You left the game. The ring on the lawn starts a new round.', 3000); return; }
    if (this.count > 0) {
      const b = Math.ceil(this.count); this.count -= dt; const n = Math.ceil(this.count); P.stun = 0.1; P.speed = 0;
      if (n !== b || this.cd === 9) { this.cd = n; if (n >= 1 && n <= 3) { fun.ui.countdown(String(n)); fun.sfx.beep(); } }
      if (this.count <= 0) { fun.ui.countdown('GO!', true); fun.sfx.beep(true); this.callIt(null); }
      this.draw(dt); fun.gameHud.set(String(ROUND), `${this.name(R.it)} is IT first`, 'Least time as IT wins', true); return;
    }
    const m = this.me; m.vx += ((P.pos.x - m.x) / Math.max(dt, 1e-3) - m.vx) * Math.min(1, dt * 14); m.vz += ((P.pos.z - m.z) / Math.max(dt, 1e-3) - m.vz) * Math.min(1, dt * 14); m.x = P.pos.x; m.z = P.pos.z;
    for (const e of R.step(Math.min(dt, 0.05), m)) this.event(e);
    if (!this.on) return;
    P.boost = (A && A.luck > 0 ? 1.12 : 1) * (y.zoom > 0 ? 1.25 : 1); if (y.stun > 0) P.stun = Math.max(P.stun, 0.06);
    if (y.zoom > 0) fun.fx.emit('spark', P.pos.x, 0.15, P.pos.z, ZOOM);
    this.draw(dt); this.hud(dt);
  }
  event(e) {
    const fun = this.fun, R = this.round, a = this.act;
    if (e.k === 'tag') {
      const v = R.p[e.who]; fun.fx.burst('star', v.x, 1.2, v.z, 22, { speed: 4, size: 0.24 });
      if (e.who === 0) { fun.ui.callout(`${this.name(e.by)} got you! You're IT`, '#ff9a5a'); fun.sfx.thunk(); this.g.rig.ext && (this.g.rig.ext.shake = 0.12); }
      else if (e.by === 0) { fun.ui.callout(`Got ${this.name(e.who)}!`, '#7dffa8'); fun.sfx.ring(5); fun.bump('tags'); fun.award(5, 'Tag', { quiet: true, noFx: true }); }
      this.callIt(e.by);
    } else if (e.k === 'dodge' && e.who === 0) { fun.ui.callout('Dodged!', '#9fe8ff'); fun.sfx.whoosh(); fun.bump('dodges'); this.rec().dodges++; }
    else if (e.k === 'lunge' && e.who === 0) fun.sfx.whoosh();
    else if (e.k === 'taunt') { const c = a[e.who]; if (c) { c.drawTag(TAUNTS[(this.calls++) % TAUNTS.length]); c.bub = 1.8; c.waveT = 1.8; } }
    else if (e.k === 'acorn') { fun.fx.burst('spark', e.x, 0.6, e.z, 14, { speed: 3 }); if (e.who === 0) { fun.sfx.pickup ? fun.sfx.pickup() : fun.sfx.coin(5); fun.ui.callout('Speed!', '#ffd84d'); } }
    else if (e.k === 'last') { fun.ui.callout('Last 15 seconds count double!', '#ffd84d'); fun.sfx.beep(true); }
    else if (e.k === 'end') this.finish();
  }
  callIt() { const it = this.round.it; for (const a of this.act) if (a) { const on = a === this.act[it]; a.tagCol = on ? '#ff8a3d' : null; a.bub = 0; a.drawTag(on ? `${a.name} is IT` : a.name); } this.vig(it === 0); }
  draw(dt) {
    const R = this.round, g = this.g, fun = this.fun;
    for (const p of R.p) {
      if (!p.i) continue; const a = this.act[p.i], v = this.count > 0 ? 0 : Math.hypot(p.vx, p.vz), turn = a.pf == null ? 0 : Math.atan2(Math.sin(p.f - a.pf), Math.cos(p.f - a.pf)) / Math.max(dt, 0.004); a.pf = p.f;
      if (a.bub > 0) { a.bub -= dt; if (a.bub <= 0) a.drawTag(R.it === p.i ? `${a.name} is IT` : a.name); }
      a.at(dt, p.x, 0, p.z, p.f, Math.min(v, 9), Math.max(-4, Math.min(4, turn)) * 0.5);
      if (p.wind > 0 || p.dash > 0) { a.lean.rotation.x = 0.35; } else a.lean.rotation.x = 0;
    }
    const I = R.p[R.it], q = I.i ? I : { x: g.player.pos.x, z: g.player.pos.z }, t = fun.t;
    this.foot.visible = true; this.foot.position.set(q.x, GROUND.mark + 0.01, q.z); this.foot.scale.setScalar(1 + Math.sin(t * 7) * 0.1);
    this.over.visible = I.i > 0; this.over.position.set(q.x, 2.55 + Math.abs(Math.sin(t * 5)) * 0.18, q.z); this.over.rotation.y = t * 3;
    // a lunge at somebody shows on the grass a moment before it comes
    this.dash.visible = I.i > 0 && I.wind > 0; if (this.dash.visible) { this.dash.position.set(I.x, GROUND.mark + 0.01, I.z); this.dash.rotation.y = -Math.atan2(I.wx, -I.wz); }
    R.acorns.forEach((a, i) => { const m = this.nuts[i]; m.visible = a.up > 0; if (m.visible) { m.position.set(a.x, 0.75 + Math.sin(t * 3 + i * 2) * 0.1, a.z); m.rotation.y = t * 2; } });
    this.edge.material.opacity = Math.hypot(g.player.pos.x - ARENA.x, g.player.pos.z - ARENA.z) > ARENA.r - 4 ? 0.95 : 0.5;
  }
  hud(dt) {
    const R = this.round, y = R.p[0], fun = this.fun, out = !R.inside(y.x, y.z, -1.5); let line;
    if (out) line = '<b style="color:#ff9a7a">Back onto the lawn!</b>';
    else if (R.it === 0) { const v = this.nearest(), d = Math.hypot(v.x - y.x, v.z - y.z); line = `<b style="color:#ff9a5a">You're IT</b> · ${this.name(v.i)} is ${Math.round(d)} m away ${this.way(v)}`; }
    else {
      const I = R.p[R.it], d = Math.hypot(I.x - y.x, I.z - y.z); line = `<b>${this.name(R.it)} is IT</b> · ${Math.round(d)} m away ${this.way(I)}`;
      // you hear them coming
      this.beat -= dt; if (d < 11 && I.prey === 0 && this.beat <= 0) { this.beat = 0.18 + d * 0.045; fun.sfx.tone(d < 5 ? 120 : 90, 0, 0.09, 'sine', 0.12); }
    }
    const T = R.table(), left = Math.ceil(R.left);
    if (left <= 5 && left !== this.lastS && left > 0) { this.lastS = left; fun.sfx.beep(); } else if (left > 5) this.lastS = 0;
    const tip = R.it && this.rec().dodges < 3 && Math.hypot(R.p[R.it].x - y.x, R.p[R.it].z - y.z) < 12 ? 'They lunge in a straight line: turn sharply!' : '';
    fun.gameHud.set(left <= LAST ? `<span style="color:#ffd84d">${left}</span>` : String(left), line, tip || `Time as IT: ${T.map(x => `<span style="white-space:nowrap${x.i ? '' : ';color:#ffd84d'}">${this.name(x.i)} ${Math.floor(x.t)}</span>`).join(' · ')}`, true);
  }
  // an arrow the way they are from where you look
  way(p) { const g = this.g, a = Math.atan2(p.x - g.player.pos.x, -(p.z - g.player.pos.z)) - g.rig.yaw, k = Math.round(Math.atan2(Math.sin(a), Math.cos(a)) / (Math.PI / 4)); return ['↓', '↙', '←', '↖', '↑', '↗', '→', '↘', '↓'][k + 4]; }
  finish() {
    const fun = this.fun, g = this.g, R = this.round, T = R.table(), place = T.findIndex(x => x.i === 0) + 1, rec = this.rec(), mine = R.p[0].itT, names = T.map(x => ({ n: this.name(x.i), t: x.t, me: !x.i, tags: x.tags }));
    rec.rounds++; const win = place === 1, best = win && (rec.best == null || mine < rec.best); if (win) rec.wins++; if (best) rec.best = +mine.toFixed(1); if (win) fun.bump('tagWins');
    const pts = win ? 80 + (rec.wins === 1 ? 70 : 0) : place === 2 ? 40 : 20; fun.save();
    fun.ui.countdown(win ? 'You win!' : 'Time!', win); fun.sfx.fanfare(win ? 'gold' : place === 2 ? 'silver' : 'none'); if (fun.sfx.crowd) fun.sfx.crowd(win ? 2.4 : 1.2); const P = g.player.pos; if (win) fun.fx.confetti(P.x, 2, P.z, 140);
    bus.emit('tag', { phase: 'end', place, best }); fun.emit('tag-round', { place });
    for (const p of R.p) p.vx = p.vz = 0; for (const a of this.act) if (a) a.waveT = 2; this.on = false; fun.gameHud.close(this); this.vig(false); this.ending = 1.3; this.keep = () => {
      this.stop(); const prev = g.state; g.state = 'paused';
      const html = `<div class="k">Quad Tag</div><h2>${win ? 'You win!' : `${ORD[place - 1] || place + 'th'} place`}</h2><div class="big">${mine.toFixed(1)} s</div><div class="k" style="opacity:.8">as IT</div>${best && rec.wins > 1 ? '<div class="nb">New record</div>' : ''}
        <div class="rows">${names.map((x, i) => `<div${x.me ? ' style="color:#ffd84d"' : ''}><span>${i + 1} · ${x.n}</span><b>${x.t.toFixed(1)} s</b></div>`).join('')}</div><div class="rew">${ACORN}+${pts}</div>`;
      fun.ui.card(html, [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.start(true) }, { label: 'Done', key: 'Esc', code: 'Escape' }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; });
      setTimeout(() => fun.award(pts, win ? 'Tag win' : 'Quad Tag'), 600);
    };
  }
  // the moment after the whistle
  after(dt) { if (!(this.ending > 0) || this.g.state !== 'play') return; this.ending -= dt; if (this.round) this.draw(dt); if (this.ending <= 0) { const f = this.keep; this.keep = null; if (f) f(); } }
}
const ZOOM = { speed: 0.5, size: 0.2, life: 0.4, colors: ['#ffd84d', '#ffe2a0'] };
