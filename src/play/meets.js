// Chance encounters on campus: somebody runs up and races you to the next heap of leaves, a gust takes their notes across
// the lawn, or a squirrel is off with their sandwich (meets-rules.js has the rules). It starts by itself while you roam on
// foot or by bike, says what to do in one line, and there is always another go. Nobody pops up in the picture: they come
// running from behind you, and leave the same way.
import * as THREE from 'three';
import { E, YAW, clear, open, goal, pace, nest, Runner, Notes, Thief, Brood } from './meets-rules.js';
import { Family } from './geese.js';
import { piles } from './rules.js';
import { beam } from '../social/fx.js';
import { fogify } from '../env.js';
import { POSES } from '../acts/squirrels.js';

const { hypot, sin, cos, abs, min, max, random, PI } = Math, pick = (a) => a[Math.floor(random() * a.length)];
const SAY = {
  race: ['Race you to the glowing leaves!', 'Bet I beat you to that glowing pile!', 'First one in the glowing leaves wins!'], again: ['Again! To that one!', 'One more! The next glowing pile!', 'Rematch! Over there!'], early: ['Hey! Head start!', 'I didn’t say go!'],
  beaten: ['Whoa, you’re fast!', 'No way!', 'Okay. Okay. You win.'], ahead: ['Ha! Gotcha!', 'Leaves are mine!', 'So close!'], shy: ['Maybe next time!', 'Fine, I’ll race myself.'],
  brood: ['They lost their mom! They’ll follow you!', 'These goslings need their mom! You lead!'], fast: ['Slow down! Little legs!', 'Not so fast! They’re tiny!'], stray: ['One stopped! Go back for it!', 'Wait, you lost one!'], reunion: ['Aww. I’m not crying.', 'Best part of my day.', 'She only hissed once!'], mine: ['I’ll walk them from here!'],
  notes: ['My notes! Grab them!', 'No no no, my notes!', 'My notes! Help!'], thief: ['That squirrel has my sandwich!', 'Hey! My lunch! Stop it!', 'Stop that squirrel!'], got: ['My hero! Is that a bite mark?', 'Lunch is saved! Minus a corner.', 'You’re the best. Want half?'], fled: ['It earned it, honestly.', 'Fine. Enjoy it, fuzzball.'],
};
const GRADE = ['There goes my GPA.', 'One page. That’s an F. Still, thanks!', 'Two pages. The doodles, too.', 'Three. I can pass with three!', 'Four of seven: that’s a C!', 'Five of seven: a solid B!', 'Six! That’s an A!', 'All of them! A-plus! You’re a lifesaver!'];
const STEP = { race: 'race', notes: 'notesGo', thief: 'thiefGo', brood: 'broodGo' }, RIDE = { foot: 1, bike: 2.05 }, REACH = 1.95, UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _x = new THREE.Vector3(), _f = new THREE.Vector3();

export class Meets {
  constructor(g, toys) {
    this.g = g; this.T = toys; this.wait = E.first; this.on = null; this.deck = []; this.n = 0; this.score = [0, 0]; this.free = this.free.bind(this); this.grass = (x, z) => { const S = g.surface; return !S || S.kind(x, z) === 'grass' || S.kind(x, z) === 'snow'; };
    this.did = {}; try { const o = JSON.parse(localStorage.getItem('uiuc.meets')); if (o && typeof o === 'object' && !Array.isArray(o)) this.did = o; } catch { /* fresh */ }
  }
  done(k) { this.did[k] = (this.did[k] || 0) + 1; try { localStorage.setItem('uiuc.meets', JSON.stringify(this.did)); } catch { /* private mode */ } }
  // may someone r wide stand here: no wall, tree or water, and nobody runs along a street
  free(x, z, r = 0.4) {
    const C = this.g.collision, S = this.g.surface; if (C.inside(x, z, 0.1)) return false; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; if (C.inside(x + cos(a) * r, z + sin(a) * r, 0.1)) return false; } return !S || S.kind(x, z) !== 'street';
  }
  get ride() { const P = this.g.player, G = this.g.gadgets; return P.boarding || (G && G.suit && G.suit.on) || P.pos.y > 2.5 ? null : P.riding ? 'bike' : 'foot'; }
  heaps() { const up = this.T.leaves.up; return up.size ? piles.filter((p) => !up.has(p.i)) : piles; }   // (the ones that lie there now)
  get idle() { const g = this.g, f = g.fun, J = g.social; return !(f && f.taken && f.taken(true)) && !(g.guide && g.guide.run) && !(J && (J.cardCur || (J.events && J.events.inside()))); }
  say(o, t) { const c = this.g.chatter; if (c && c.enabled && c.say(o, t, false, true)) return; this.g.hud.toast(this.a.name, t, 2600); }
  // somewhere behind the camera to come from, d metres off, with a way to you
  from(d0, d1) {
    const g = this.g, P = g.player.pos, c = g.camera.position, back = YAW(c.x - P.x, c.z - P.z); for (let i = 0; i < 16; i++) { const a = back + (random() - 0.5) * (0.5 + i * 0.11), d = d0 + random() * (d1 - d0), x = P.x + sin(a) * d, z = P.z - cos(a) * d; if (this.free(x, z, 0.5) && clear(this.free, x, z, P.x, P.z, 0.4) && !this.seen(x, z)) return [x, z]; } return null;
  }
  seen(x, z) { const c = this.g.camera; c.getWorldDirection(_f); const dx = x - c.position.x, dz = z - c.position.z, d = hypot(dx, dz) || 1; return d < 90 && (dx * _f.x + dz * _f.z) / d / (hypot(_f.x, _f.z) || 1) > 0.3; }
  deal() { if (!this.deck.length) this.deck = ['race', 'notes', 'thief', 'brood'].sort(() => random() - 0.5); }
  // the next ones built, and their shaders with them, some seconds ahead: nothing to wait for when they turn up
  prepare() { this.set = true; this.deal(); const g = this.g; if (!g.fun || !g.fun.actors) return; g.fun.actors.get(5 + this.n % 5).prepare(this.deck[0] === 'race' && this.ride === 'bike' ? 'bike' : null); if (this.deck[0] === 'notes') this.paper(); if (this.deck[0] === 'thief') this.critter(); if (this.deck[0] === 'brood') this.birds(); }
  warm(o) { const g = this.g; o.visible = false; if (g.warmCompile) g.warmCompile(o).catch(() => {}); }
  // ---------------------------------------------------------------- one begins
  start(kind) {
    const g = this.g, P = g.player, ride = this.ride; if (!ride) return false; const at = this.from(...(kind === 'race' ? E.from : [9, 14])); if (!at) return false; const ahead = this.ahead();
    if (kind === 'race') { if (!goal(this.heaps(), this.free, P.pos.x, P.pos.z, ahead)) return false; } else if (open(this.free, P.pos.x, P.pos.z, 13).n < 6) return false;
    if (kind === 'brood' && (ride !== 'foot' || this.br || !nest(this.free, this.grass, P.pos.x, P.pos.z, ahead))) return false;
    const a = this.a = g.fun.actors.get(5 + this.n++ % 5); a.show(kind === 'race' && ride === 'bike' ? 'bike' : null); a.tagFar = 40; a.quiet = false; a.drawTag(); this.r = new Runner(at[0], at[1], YAW(P.pos.x - at[0], P.pos.z - at[1])); this.r.col = new THREE.Color(a.col); this.k = RIDE[ride]; this.on = kind; this.st = 'come'; this.t = 0; this.rounds = 0; this.score[0] = this.score[1] = 0; this.said = false;
    if (kind === 'notes') { this.notes = null; this.paper(); } if (kind === 'thief') { this.th = null; this.critter(); }
    if (kind === 'brood') { this.birds(); const B = this.br = new Brood(at[0], at[1], this.r.yaw, this.free); B.rush = true; this.nest = nest(this.free, this.grass, P.pos.x, P.pos.z, ahead); this.fam.visible = true; this.flap = 0; this.told = 0; this.got = 0; } return true;
  }
  ahead() { const P = this.g.player; if (P.speed > 1.5) return P.facing; this.g.camera.getWorldDirection(_f); return YAW(_f.x, _f.z); }
  // it is over: they run off, and are gone once you can't see them
  leave() { this.st = 'leave'; this.t = 0; this.lift(null); if (this.sheets) this.sheets.visible = false; if (this.sq && !(this.th && this.th.st === 'caught')) this.stow(); const P = this.g.player.pos, r = this.r, a = YAW(r.x - P.x, r.z - P.z), o = open(this.free, r.x, r.z, 14, a); this.off = o.best === null ? a : o.best; this.wait = E.every[0] + random() * (E.every[1] - E.every[0]); }
  end() { if (!this.on) return; this.on = null; this.lift(null); if (this.a) this.a.hide(); if (this.sheets) this.sheets.visible = false; this.stow(); this.wait = max(this.wait, 30); }
  stow() { if (this.sq) { this.sq.mesh.visible = false; this.food.visible = false; } }
  // ---------------------------------------------------------------- every frame
  update(dt, roam) {
    if (!roam) { if (this.on) this.end(); if (this.br) this.bye(); return; } if (this.toss) this.fly(dt); if (this.br && this.on !== 'brood') this.rest(dt);
    if (!this.on) { if ((this.wait -= dt) > 0) { if (this.wait < 14 && !this.set) this.prepare(); return; } this.wait = 2.5; if (!this.ride || !this.idle || this.T.people.a) return; this.deal(); const k = this.deck[0]; if (this.start(k)) { this.deck.shift(); this.set = false; return; } this.deck.push(this.deck.shift()); return; }
    this.T.people.wait = max(this.T.people.wait, 5);   // (no hand goes up meanwhile)
    const P = this.g.player, ride = this.ride, r = this.r, d = hypot(r.x - P.pos.x, r.z - P.pos.z); this.t += dt; if (this.st !== 'leave' && (!ride || d > 70 || (this.g.fun.taken && this.g.fun.taken(true)))) { if (d > 70) return this.end(); this.leave(); }
    if (this.st === 'leave') { r.go(dt, r.x + sin(this.off) * 9, r.z - cos(this.off) * 9, 6.4 * (this.a.ride ? 1.8 : 1), this.free); if (d > 48 || (d > 10 && !this.seen(r.x, r.z)) || this.t > 16) { this.end(); return; } }
    else this[STEP[this.on]](dt, P, d);
    if (this.on) this.a.at(dt, r.x, 0, r.z, r.yaw, r.v, r.turn / max(dt, 1e-3) * 0.12);
  }
  // running up to you: true once they are there
  come(dt, P, d) { const r = this.r, f = P.facing, tx = P.pos.x + cos(f) * 1.7 + sin(f) * 1.6, tz = P.pos.z + sin(f) * 1.7 - cos(f) * 1.6; r.go(dt, tx, tz, max(E.come, P.speed + 1.8), this.free); if (this.t > E.late) { this.leave(); return false; } return d < E.near; }
  // somebody who has something to say to you: in front of you, a little to one side, and turned to you. true: there
  talk(dt, P) {
    const r = this.r, f = this.g.camera.getWorldDirection(_f) && YAW(_f.x, _f.z), u = 2.7, w = 1.05; let x = P.pos.x + sin(f) * u + cos(f) * w, z = P.pos.z - cos(f) * u + sin(f) * w; if (!this.free(x, z, 0.4)) { x = P.pos.x + sin(f) * u - cos(f) * w; z = P.pos.z - cos(f) * u - sin(f) * w; }
    if (hypot(x - r.x, z - r.z) > (this.there ? 1.6 : 0.5) && this.free(x, z, 0.4)) { this.there = false; r.go(dt, x, z, 6.6, this.free, 0.2); } else { this.there = true; r.face(dt, YAW(P.pos.x - r.x, P.pos.z - r.z)); } return this.there || hypot(P.pos.x - r.x, P.pos.z - r.z) < 3.4;
  }
  pin(x, y, z, label, icon) { const S = this.g.social; if (S && S.mark) S.mark({ x, y, z, label, color: '#ffb13d', icon, shape: 'diamond' }); }
  // ---------------------------------------------------------------- the race
  race(dt, P, d) {
    const r = this.r, s = this.T.snd, U = this.g.fun.ui, G = this.goal;
    if (this.st === 'come') { if (this.come(dt, P, d)) this.ask(P, SAY.race); return; }
    const at = this.st !== 'over' && this.pin(G.x, 2.6, G.z, 'Leaves', '!'), mine = hypot(G.x - P.pos.x, G.z - P.pos.z), theirs = hypot(G.x - r.x, G.z - r.z), to = YAW(G.x - r.x, G.z - r.z), k = P.riding ? RIDE.bike : this.k;
    if (this.st === 'set') {
      r.face(dt, to); const c = Math.floor(this.t / 0.7); if (c !== this.c && c > 0 && c < 3) { this.c = c; if (s) s.count(false); }
      const early = mine < this.d0 - 5; if (early && !this.said) { this.said = true; this.say(r, pick(SAY.early)); } if (this.t < E.race.set && !early) return; this.st = 'run'; this.t = 0; this.d0 = mine; if (s) s.count(true); U.callout('Go!', '#ffd25a'); return;
    }
    if (this.st === 'run') {
      const ux = (G.x - r.x) / (theirs || 1), uz = (G.z - r.z) / (theirs || 1); r.go(dt, G.x + ux * 2.2, G.z + uz * 2.2, pace(mine, theirs, this.lost) * k, this.free, 0); if (P.riding && this.k === 1) this.k = RIDE.bike;
      const won = mine < REACH, lost = theirs < REACH * 0.8; if (won || lost) return this.finish(P, won, abs(mine - theirs)); if ((this.t > 5 && mine > this.d0 - 3) || mine > this.d0 + 12 || this.t > E.race.max) { this.say(r, pick(SAY.shy)); this.a.waveT = 1.2; this.leave(); } return;
    }
    // over: they catch their breath by the heap, then want another
    if (this.t > 14) return this.leave(); this.talk(dt, P); const n = d;
    if (!this.said && this.t > 0.7) { this.said = true; const [y, t] = this.score, tail = this.rounds > 1 ? ` That’s ${y === t ? `${y} all` : y > t ? `${y}–${t} to you` : `${t}–${y} to me`}.` : ''; this.say(r, pick(this.won ? SAY.beaten : SAY.ahead) + tail); this.a.waveT = 1; }
    if (this.t > E.after + 1.4 && n < 7) { if (this.rounds >= 3 || d > 16) return this.leave(); this.ask(P, SAY.again, this.goal); }
  }
  ask(P, lines, not = null) { const G = goal(this.heaps(), this.free, P.pos.x, P.pos.z, this.ahead(), not) || (not && goal(this.heaps(), this.free, P.pos.x, P.pos.z, this.ahead() + PI, not)); if (!G) return this.leave(); this.goal = G; this.st = 'set'; this.t = 0; this.c = 0; this.said = false; this.d0 = hypot(G.x - P.pos.x, G.z - P.pos.z); this.lift(G); this.say(this.r, pick(lines)); if (this.T.snd) this.T.snd.hey(); }
  finish(P, won, gap) {
    const s = this.T.snd, X = this.g.fun.fx, U = this.g.fun.ui, G = this.goal; this.st = 'over'; this.t = 0; this.said = false; this.won = won; this.lost = won ? 0 : (this.lost || 0) + 1; this.rounds++; this.score[won ? 0 : 1]++; this.lift(null);
    if (won) { this.done('race'); U.callout(gap < 1.5 ? 'By a nose!' : 'You win!', '#ffd25a'); X.confetti(P.pos.x, P.pos.y + 1.4, P.pos.z, 90); this.T.add('race', gap < 1.5 ? 'Photo Finish' : 'Leaf Race', 160 + 60 * this.score[0]); this.g.fun.award(10 + 5 * this.score[0], 'Leaf race'); if (s) s.win(); if (this.T.sfx) this.T.sfx.crowd(1.4); }
    else { const l = hypot(sin(this.r.yaw), cos(this.r.yaw)) || 1; this.T.leaves.burst(G, sin(this.r.yaw) / l, -cos(this.r.yaw) / l); U.callout(gap < 4 ? 'So close!' : 'Beaten to it!', '#f4ead8'); if (s) s.beaten(); }
  }
  lift(G) { if (!G) { if (this.mark) this.mark.visible = false; return; } if (!this.mark) { this.mark = beam('#ffb13d', 24, 0.95); this.mark.name = 'meet-goal'; this.g.scene.add(this.mark); } this.mark.position.set(G.x, this.T.leaves.y(G), G.z); this.mark.visible = true; this.mark.userData.ring.scale.setScalar(max(1, G.r)); }
  // ---------------------------------------------------------------- the notes
  paper() {
    if (this.sheets) return; const cv = document.createElement('canvas'); cv.width = 96; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 96, 128); c.strokeStyle = '#a9c4e8'; c.lineWidth = 1.5; for (let y = 22; y < 124; y += 11) { c.beginPath(); c.moveTo(4, y); c.lineTo(92, y); c.stroke(); } c.strokeStyle = '#e78a8a'; c.beginPath(); c.moveTo(17, 0); c.lineTo(17, 128); c.stroke();
    c.strokeStyle = '#27406e'; c.lineWidth = 2.2; let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let y = 20; y < 108; y += 11) { c.beginPath(); let x = 22; c.moveTo(x, y); const e = 50 + R() * 40; while (x < e) { x += 3 + R() * 4; c.lineTo(x, y - 1 - R() * 6); } c.stroke(); } c.strokeStyle = '#e8641b'; c.lineWidth = 3; c.beginPath(); c.arc(72, 104, 12, 0, 6.3); c.stroke();
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(0.5, 0.66, 3, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * cos(p.getX(i) * 9) + 0.04 * sin(p.getY(i) * 8)); geo.computeVertexNormals();
    this.sheets = new THREE.InstancedMesh(geo, fogify(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8, emissive: '#fff6da', emissiveMap: map, emissiveIntensity: 0.34 })), E.notes.n); this.sheets.name = 'meet-notes'; this.sheets.frustumCulled = false; this.sheets.castShadow = true; this.g.scene.add(this.sheets); this.warm(this.sheets);
  }
  notesGo(dt, P, d) {
    const r = this.r, s = this.T.snd;
    if (this.st === 'come') { this.st = 'blow'; this.t = 0; this.notes = new Notes(r.x + sin(r.yaw) * 1.2, r.z - cos(r.yaw) * 1.2, YAW(P.pos.x - r.x, P.pos.z - r.z), this.free); this.sheets.visible = true; if (s) s.gust(); }
    const N = this.notes, S = this.g.surface;
    if (this.st === 'blow') {
      N.step(dt); if (!this.said && this.t > 0.35) { this.said = true; this.say(r, pick(SAY.notes)); this.a.waveT = 1.6; }
      const y = S ? S.height(P.pos.x, P.pos.z) : 0; for (const o of N.take(P.pos.x, P.pos.z, P.pos.y - y, P.riding ? 1.7 : undefined)) this.page(o, N, P);
      const my = N.near(P.pos.x, P.pos.z); if (my && this.t > 1) this.pin(my.x, y + my.y + 0.5, my.z, 'Notes', '✎'); const q = N.near(r.x, r.z); if (q) { const e = hypot(q.x - r.x, q.z - r.z); if (e > 2.4) r.go(dt, q.x, q.z, 5.1, this.free, 1.8); else { r.face(dt, YAW(q.x - r.x, q.z - r.z)); if (this.a.waveT <= 0) this.a.waveT = 0.9; } }
      if (this.g.fun.fx && random() < dt * 5 && q) this.g.fun.fx.burst('leaf', q.x, 0.3 + y, q.z, 1, { speed: 2.2 });
      if (!N.left || (N.t > E.notes.life + 2.5)) { this.st = 'over'; this.t = 0; this.said = false; }
      // the pages you have, over their head
      if (N.got !== this.got) { this.got = N.got; this.a.drawTag(this.a.name, N.got ? `${N.got}/${E.notes.n}` : ''); }
    } else {
      const near = this.talk(dt, P); if (!this.said && (near || this.t > 4)) { this.said = true; this.t = 7; this.say(r, GRADE[N.got]); this.a.waveT = 1.2; if (N.got) this.g.fun.award(N.got * 3 + (N.got === E.notes.n ? 9 : 0), 'Notes saved'); if (N.got === E.notes.n) this.big(P, 'A+', 'All Seven Pages', 200, 'notes'); }
      if (this.t > 10.5) this.leave();
    }
    this.drawPaper(N, S);
  }
  page(o, N, P) { const s = this.T.snd, X = this.g.fun.fx, h = P.pos.y + 1; this.T.add('page', `Page ${N.got} of ${E.notes.n}`, 30 + N.got * 10); if (s) s.page(N.got); if (X) X.burst('star', o.x, max(h - 0.4, o.y), o.z, 6, { speed: 2.4, size: 0.24, life: 0.4 }); P.waveT = max(P.waveT || 0, 0.3); }
  drawPaper(N, S) { N.list.forEach((o, i) => { const on = o.st === 'fly' && N.t > o.wait, y = S ? S.height(o.x, o.z) : 0, t = N.t; _e.set(sin(t * 5 + o.p) * 0.9 + (o.y < 0.35 ? -1.2 : 0), t * (0.7 + o.k) + o.p, cos(t * 4.1 + o.p) * 0.7); _m.compose(_p.set(o.x, y + o.y, o.z), _q.setFromEuler(_e), _s.setScalar(on ? 1 : 0)); this.sheets.setMatrixAt(i, _m); }); this.sheets.instanceMatrix.needsUpdate = true; }
  // ---------------------------------------------------------------- the squirrel and the sandwich
  critter() {
    if (!this.sq) { const sq = this.g.activities && this.g.activities.squirrels; if (!sq || !sq.troupe) return; this.sq = sq.troupe(1, { surf: 'ground' }, 12); this.sq.mesh.name = 'meet-squirrel'; this.sq.mesh.castShadow = false; this.g.scene.add(this.sq.mesh); this.warm(this.sq.mesh); }
    if (!this.food) { const G = this.food = new THREE.Group(), slab = (w, h, l, y, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l, 2, 1, 2), fogify(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }))); m.position.y = y; m.castShadow = true; G.add(m); return m; }; slab(0.2, 0.035, 0.2, -0.045, '#dca75f'); slab(0.225, 0.014, 0.225, -0.02, '#6fae3a'); slab(0.2, 0.018, 0.2, -0.004, '#d8452e'); slab(0.21, 0.012, 0.21, 0.012, '#f3c84b'); slab(0.2, 0.045, 0.2, 0.042, '#e3b069'); G.name = 'meet-sandwich'; this.g.scene.add(G); this.warm(G); }
    this.sq.mesh.visible = this.food.visible = false;
  }
  thiefGo(dt, P, d) {
    const r = this.r, s = this.T.snd; if (!this.sq) return this.leave();
    if (this.st === 'come') { this.st = 'chase'; this.t = 0; const a = this.ahead(), T = this.th = new Thief(r.x + sin(r.yaw) * 1.5, r.z - cos(r.yaw) * 1.5, r.yaw, this.free); T.lead = { x: P.pos.x + sin(a) * 7 + cos(a) * 1.2, z: P.pos.z - cos(a) * 7 + sin(a) * 1.2 }; this.sq.mesh.visible = this.food.visible = true; if (s) s.chatter(); }
    const T = this.th, a = this.sq.list[0], S = this.g.surface;
    if (this.st === 'chase') {
      T.step(dt, P.pos.x, P.pos.z); if (!T.lead && T.st === 'run') this.pin(T.x, 1.1, T.z, 'Sandwich', '!'); if (!this.said && this.t > 0.35) { this.said = true; this.say(r, pick(SAY.thief)); this.a.waveT = 1.4; }
      const m = P.foot && P.foot.m, dive = !P.riding && m && (m.mode === 'dive' || m.mode === 'slide' || m.mode === 'leap'); if (P.pos.y < 1.4 && T.caught(P.pos.x, P.pos.z, dive || P.riding)) this.snatch(P, T, dive);
      else if (T.st === 'away') { this.st = 'over'; this.t = 0; this.said = false; this.stow(); } else if (d > 5) r.go(dt, T.x, T.z, 5, this.free, 3); else r.face(dt, YAW(T.x - r.x, T.z - r.z));
      if (T.dash && random() < dt * 14 && this.g.fun.fx) this.T.fx && this.T.fx.dust(T.x, S ? S.height(T.x, T.z) : 0, T.z, 0.05);
    } else {
      const near = this.talk(dt, P); if (!this.said && (near || this.t > 4)) { this.said = true; this.t = 7; this.say(r, pick(T.st === 'caught' ? SAY.got : SAY.fled)); this.a.waveT = 1.2; if (T.st === 'caught') this.g.fun.award(20, 'Sandwich saved'); }
      if (this.t > 10.5) { this.leave(); return; } if (T.st === 'caught' && this.t < 0.6) { const f = YAW(this.g.camera.getWorldDirection(_f).x, _f.z), x = P.pos.x + sin(f) * 1 - cos(f) * 1.35, z = P.pos.z - cos(f) * 1 - sin(f) * 1.35, k = min(1, dt * 9); if (this.free(x, z, 0.2)) { T.x += (x - T.x) * k; T.z += (z - T.z) * k; } }
    }
    if (!this.sq.mesh.visible) return; const y = S ? S.height(T.x, T.z) : 0, sit = T.st === 'caught'; a.wp.set(T.x, y, T.z); _f.set(sin(T.yaw), 0, -cos(T.yaw)); if (sit) { _f.set(P.pos.x - T.x, 0, P.pos.z - T.z).normalize(); } _m.makeBasis(_x.crossVectors(UP, _f), UP, _f); a.q.slerp(_q.setFromRotationMatrix(_m), min(1, dt * 14)); a.moving = !sit && T.v > 0.6; a.spd = min(7, T.v); a.scale = 1.55; a.tgt.set(sit ? POSES.SIT : POSES.MOVE); if (!sit && random() < dt * 0.8) a.flick = a.flickDur; this.sq.draw(dt);
    if (!sit && !this.toss) { this.food.position.set(T.x, y + 0.34 + 0.03 * sin(this.t * 24), T.z).addScaledVector(_f, 0.27); this.food.rotation.set(0.25 * sin(this.t * 24), Math.atan2(_f.x, _f.z), 0.2); }
  }
  snatch(P, T, dive) {
    const X = this.g.fun.fx, s = this.T.snd; this.st = 'over'; this.t = 0; this.said = false; this.toss = { t: 0, x: this.food.position.x, y: this.food.position.y, z: this.food.position.z }; if (X) X.burst('star', T.x, 0.6, T.z, 10, { speed: 3, size: 0.28, life: 0.5 }); if (s) s.squeak();
    this.big(P, dive ? 'What a dive!' : 'Got it!', dive ? 'Diving Catch' : 'Sandwich Saved', dive ? 260 : 200, 'thief');
  }
  // the sandwich, up in an arc and into your hands
  fly(dt) { const o = this.toss, P = this.g.player, u = min(1, (o.t += dt) / 0.75), h = P.pos.y + 2.2, fx = 0, fz = 0; P.waveT = max(P.waveT || 0, o.t < 2 ? 0.5 : 0); this.food.position.set(o.x + (P.pos.x + fx - o.x) * u, o.y + (h - o.y) * u + sin(u * PI) * 1.2, o.z + (P.pos.z + fz - o.z) * u); this.food.rotation.set(0.35, o.t * 3, 0); this.food.scale.setScalar(1 + 0.7 * u); if (o.t > 2.6) { this.toss = null; this.food.visible = false; this.food.scale.setScalar(1); } }
  // ---------------------------------------------------------------- the goslings
  birds() { if (!this.fam) { this.fam = new Family(this.g, E.brood.n); this.fam.visible = false; this.g.warmCompile && this.g.warmCompile(this.fam.kids.m).catch(() => {}); } }
  bye() { this.br = null; this.fam.visible = false; }
  broodGo(dt, P, d) {
    const r = this.r, s = this.T.snd, B = this.br, M = this.nest; if (!M) { const a = this.ahead(); this.nest = nest(this.free, this.grass, P.pos.x, P.pos.z, a); if (!this.nest && this.t > 3) { this.leave(); return; } }
    if (this.st === 'come') { B.step(dt, r.x, r.z); if (this.come(dt, P, d) && this.nest) { this.nest = nest(this.free, this.grass, P.pos.x, P.pos.z, this.ahead()) || this.nest; this.st = 'walk';   // (chosen again from where you stand by now: a straight way there)
      this.t = 0; B.t = 0; B.rush = false; B.mum = this.nest; this.lift({ x: this.nest.x, z: this.nest.z, r: 1.3 }); this.say(r, pick(SAY.brood)); this.a.waveT = 1; if (s) { s.hey(); s.peep(4); } } this.family(dt, r.x, r.z); return; }
    if (this.st === 'walk') {
      const n0 = B.home, ev = B.step(dt, P.pos.x, P.pos.z), c = B.astray(P.pos.x, P.pos.z), y = this.g.surface ? this.g.surface.height(M.x, M.z) : 0;
      if (ev === 'lost' || ev === 'stray') { if (s) s.peep(3); if (!this.told || this.t - this.told > 9) { this.told = this.t; this.say(r, pick(ev === 'lost' ? SAY.fast : SAY.stray)); } } else if (ev === 'back') { if (s) s.peep(1); if (this.g.fun.fx) this.g.fun.fx.burst('star', P.pos.x, 0.5 + P.pos.y, P.pos.z, 4, { speed: 1.6, size: 0.18, life: 0.4 }); }
      for (let n = n0 + 1; n <= B.home; n++) { this.T.add('gosling', `Gosling ${n} of ${E.brood.n}`, 40 + n * 10); if (s) s.page(n); if (this.g.fun.fx) this.g.fun.fx.burst('star', M.x, y + 0.7, M.z, 6, { speed: 2.4, size: 0.24, life: 0.45 }); }
      if (B.home !== n0 || B.home !== this.got) { this.got = B.home; this.a.drawTag(this.a.name, B.home ? `${B.home}/${E.brood.n}` : ''); }
      if (c && c.t > 1) this.pin(c.x, y + 1, c.z, 'Gosling', '!'); else if (!B.all) this.pin(M.x, y + 1.7, M.z, 'Mother goose', '♥'); if (this.mark) this.mark.visible = hypot(M.x - P.pos.x, M.z - P.pos.z) > 13;
      r.go(dt, P.pos.x + cos(P.facing) * 2.7 - sin(P.facing) * 1.2, P.pos.z + sin(P.facing) * 2.7 + cos(P.facing) * 1.2, max(3.4, min(6.8, P.speed + 0.8)), this.free, 0.8); if (r.v < 0.4) r.face(dt, YAW(M.x - r.x, M.z - r.z));
      if (B.all) { this.st = 'over'; this.t = 0; this.said = false; this.flap = 1.6; this.lift(null); this.big(P, 'Family reunion!', 'Goslings Home', 220, 'brood'); this.g.fun.award(22, 'Goslings home'); if (s) s.honk(); }
      else if (B.t > E.brood.max || hypot(M.x - P.pos.x, M.z - P.pos.z) > 95) { this.st = 'over'; this.t = 4; this.said = true; this.lift(null); B.go(); this.say(r, pick(SAY.mine)); this.a.waveT = 1.4; }
    } else { B.step(dt, P.pos.x, P.pos.z); const near = this.talk(dt, P); if (!this.said && (near || this.t > 4)) { this.said = true; this.t = 7; this.say(r, pick(SAY.reunion)); this.a.waveT = 1.2; } if (this.t > 10.5) { if (!B.all) B.go(); this.leave(); return; } }
    this.family(dt, P.pos.x, P.pos.z);
  }
  // they stay on their lawn, until you are far off and look elsewhere
  rest(dt) { if (!this.br.mum) return this.bye(); const B = this.br, P = this.g.player.pos, M = this.nest; if (!B.all) B.go(); B.step(dt, P.x, P.z); const d = hypot(M.x - P.x, M.z - P.z); if (d > 75 || (d > 34 && !this.seen(M.x, M.z))) return this.bye(); this.family(dt, P.x, P.z); }
  family(dt, px, pz) {
    const F = this.fam, S = this.g.surface, M = this.nest, t = F.t; for (const c of this.br.list) { const w = min(1, c.v / 1.4), f = t * (7 + c.v * 2.2) + c.i * 1.7, hop = c.st === 'lost' ? max(0, sin(t * 7 + c.i)) * 0.03 : 0; c.dn = (c.dn || 0) + ((c.st === 'home' && c.v < 0.2 ? (sin(t * 0.7 + c.i * 2) > 0.2 ? 0.8 : 0) : c.down * 0.9) - (c.dn || 0)) * min(1, dt * 5); F.pose(c.i, c.x, (S ? S.height(c.x, c.z) : 0) + abs(sin(f)) * 0.022 * w + hop, c.z, c.yaw, 0.5 - c.i * 0.012, c.st === 'lost' ? 0.55 : 0, c.dn, sin(f) * 0.17 * w); }
    if (M) { this.flap = max(0, this.flap - dt); const first = this.br.line[0], at = first && this.st !== 'come' ? first : { x: px, z: pz }, want = YAW(at.x - M.x, at.z - M.z); if (M.yaw === undefined) M.yaw = want; M.yaw += Math.atan2(sin(want - M.yaw), cos(want - M.yaw)) * min(1, dt * 2.5); F.pose(F.n, M.x, S ? S.height(M.x, M.z) : 0, M.z, M.yaw, 1.25, min(1, this.flap) * 0.8, this.br.all && !this.flap ? max(0, sin(t * 0.45)) * 0.7 : 0, 0); } else F.pose(F.n, 0, -9, 0, 0, 0);
    F.draw(dt);
  }
  big(P, word, name, pts, kind) { const s = this.T.snd; this.done(kind); this.g.fun.ui.callout(word, '#ffd25a'); this.g.fun.fx.confetti(P.pos.x, P.pos.y + 1.4, P.pos.z, 90); this.T.add('saved', name, pts); if (s) s.win(); if (this.T.sfx) this.T.sfx.crowd(1.2); }
}
