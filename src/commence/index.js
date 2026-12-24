// Commencement, the ending of the game: a ceremony on the Main Quad that you walk through yourself. Loaded by progress.js when
// you come near with a degree, thrown away when you leave.
//   visit   it is all set up; look round, talk to people, "Take your seat"
//   sit     the evening opens; your chair is in the very last row        speech  the Dean, about you (plan.js speech)
//   call    your name                                                   walk    you, down the aisle, past everyone you helped
//   hand    the diploma                                                 turn    round to face them all
//   hold    "Throw it!": hold and let go                                sky     every cap, the bells, fireworks, once over the Quad
//   photo   the picture, to save or share                               after    they stay and clap until you wander off
// What each part does is in PARTS below, one entry each: start, tick (true when it is over), and what Skip does is always the
// same: go on to the next. free() puts everything back the way it was, whenever it is called and from wherever.
import * as THREE from 'three';
import { bus } from '../bus.js';
import { Character, reach } from '../player.js';
import { preparePerson, peopleIndex } from '../avatars.js';
import { SITTING } from '../acts/squirrels.js';
import { isTouch } from '../config.js';
import { CLASSES, BY } from '../degree/classes.js';
import * as P from './plan.js';
import { buildCrowd, Caps, Dress, oneCap } from './people.js';
import { buildSet } from './set.js';
import { Processional } from './sound.js';
import { Screen } from './ui.js';
import { Fireworks } from './fireworks.js';

const { AX, STAGE, MARK, DEAN, SEAT, LANE, HOUR, LEN } = P, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const FIRE = ['#ffb000', '#ff4a1c', '#4d8bff', '#ff3d9a', '#3ddc7a', '#c06bff', '#fff0c8'];
const nameOf = () => { try { return (localStorage.getItem('uiuc.name') || '').trim(); } catch { return ''; } };
const v = new THREE.Vector3(), w = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), YUP = new THREE.Vector3(0, 1, 0);
// the keys that still do something while the ceremony has you: walking, looking, the one thing to do, the menu
const KEYS = /^(Key[WASD]|Arrow|Shift|Space|Escape|Tab)/, DO = /^(KeyE|KeyF|Enter|Space)$/;   // DO: any of these does the one thing there is to do

export class Commence {
  // host: progress.js ({ year, done() when the diploma is yours, over() after the picture, gone() when it is all put away })
  constructor(game, host) {
    this.g = game; this.host = host; this.on = false; this.at = ''; this.t = 0; this.ready = false; this.dead = false; this.clock = 0; this.expect = host.expect || 0; this.year = host.year; this.low = game.quality ? game.quality.props < 0.6 : false;
    this.ov = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }; this.sound = new Processional(game); this.group = new THREE.Group(); this.group.name = 'commence';
    this.offs = [bus.on('travel', () => { if (!this.expect || performance.now() > this.expect) this.free(); else this.expect = 0; })];
    // while it lasts the keys are ours: F would throw a frisbee and Enter open the chat (KEYS go on to the game: walking, the menu)
    this.down = new Set(); this.hit = false;
    this.keys = (e) => { if (!this.on || this.g.state !== 'play') { this.down.clear(); return; } if (e.type === 'keyup') { this.down.delete(e.code); return; } if (DO.test(e.code)) { if (!e.repeat) this.hit = true; this.down.add(e.code); e.preventDefault(); } if (!KEYS.test(e.code) || (e.code === 'Space' && this.at !== 'walk')) e.stopImmediatePropagation(); };
    addEventListener('keydown', this.keys, true); addEventListener('keyup', this.keys, true);
    this.building = this.build().catch((e) => { console.warn('commencement', e); this.free(); throw e; });
  }
  warp(x, z) { const T = this.g.terrain; return T ? T.warp(x, z) : 0; }

  // ------------------------------------------------------------------ putting it up
  async build() {
    const g = this.g, low = this.low, seats = P.seats(low), alive = () => !this.dead; await peopleIndex(); if (this.dead) return;
    // who came: everyone whose request is done, in the order you met them
    const Q = g.fun.quests, N = Q.npcs, ids = Object.keys(N).filter(id => { const d = Q.defs.find(d => d.giver === id && !d.hidden && Q.isDone(d.id)); return d && N[id]; });
    this.friends = ids.slice(0, P.MOST).map((id, i) => { const n = N[id], d = Q.defs.find(d => d.giver === id && Q.isDone(d.id)); return { id, n, name: n.name, line: P.cheer(id, d.title, d.cheer || n.def.cheer, i), said: false }; });
    { const G = g.guide, J = G && G.june; if (J && G.s.st === 'done') this.friends.unshift({ id: 'june', n: J, name: J.name, line: P.cheer('june'), said: false }); this.friends.length = Math.min(this.friends.length, P.MOST); }   // (whoever took Orientation is June's own freshman: she stands first)
    this.helped = ids.length;
    const C = await buildCrowd({ seats, families: P.families(low), faculty: P.faculty().map(f => ({ ...f, up: STAGE.h })), low, alive }); if (!C || this.dead) { if (C) C.free(); return; } this.crowd = C; this.group.add(C.mesh);
    this.set = buildSet({ year: this.year, name: nameOf(), low, collision: g.collision }); this.group.add(this.set.group); for (const f of P.faculty()) this.set.extra(f.x, STAGE.h, f.z + 0.02, PI);
    // (no blades of grass through the carpet; the lawn is as it was when it is taken up again)
    const R = g.grass; if (R && R.on && R.cut) { const x0 = (AX - 1.15) * 10, x1 = (AX + 1.15) * 10; R.cut([[x0, 807, x1, 807, x1, 1086, x0, 1086]]); const i = R.cuts.length - 1; this.mow = () => { R.cuts[i] = [0, 0, 0, 0, 0, 0]; R.job = null; R.mx0 = 1e9; }; }
    // the Dean
    const look = { av: 'f21' }; await preparePerson('f21').catch(() => {}); if (this.dead) { this.free(); return; }
    this.dean = new Character(look); this.deanO = new THREE.Group(); this.deanO.add(this.dean.root); this.group.add(this.deanO); this.deanDress = new Dress(this.dean, { stole: '#9c1f30', tone: 0.55 }); this.deanTo(DEAN.lectern);
    // the squirrels: in the places nobody took, and two on the stage. Caps on.
    const place = P.placeFriends(this.friends.length), S = g.activities && g.activities.squirrels; this.friends.forEach((f, i) => { f.spot = place.friends[i]; });
    this.sq = []; const at = [...place.empty.slice(0, low ? 6 : 8).map(o => ({ ...o, y: 0.46, chair: true })), { x: AX - 1.9, z: STAGE.z0 + 0.5, y: STAGE.h, yaw: PI + 0.2 }, { x: AX + 1.5, z: MARK.z + 0.9, y: STAGE.h + 0.74, yaw: PI - 0.3, desk: true }].slice(0, 10);
    for (const o of place.empty) this.set.extra(o.x, 0, o.z, o.yaw);
    if (S && S.troupe) { this.troupe = S.troupe(at.length, { surf: 'ground' }); this.troupe.mesh.name = 'commence-squirrels'; this.troupe.mesh.castShadow = false; this.group.add(this.troupe.mesh); at.forEach((o, i) => { const s = this.troupe.list[i]; s.scale = o.desk ? 1.25 : 1.75; s.wp.set(o.x, o.y, o.z); s.q.setFromAxisAngle(YUP, o.yaw); s.cur.set(SITTING); s.tgt.set(SITTING); s.hidden = false; this.sq.push({ ...o, s, name: '', line: P.SQUEAKS[i % P.SQUEAKS.length], said: !o.chair }); }); }
    this.caps = new Caps(C.caps, this.sq.length + 1); this.group.add(this.caps.mesh); this.sq.forEach((o, i) => this.capOn(i, o));
    this.works = new Fireworks({ low, warp: (x, z) => this.warp(x, z), heard: (w, k, z) => this.heard(w, k, z) }); this.group.add(this.works.mesh);
    this.scroll = this.roll(); this.scroll.visible = false; this.group.add(this.scroll);
    this.group.visible = false; g.scene.add(this.group); if (g.warmCompile) await Promise.race([g.warmCompile(this.group).catch(() => {}), new Promise(r => setTimeout(r, 4000))]); if (this.dead) return;
    this.group.visible = true; this.crowd.at(AX, 111, 0.25); this.arrive(); this.ui = new Screen(); this.ui.onSkip = () => this.skip();
    const T = g.activities && g.activities.traffic; const here = (x, z) => Math.abs(x - AX) < 12.5 && z > 77.8 && z < 117.5; if (T) T.hush = here; if (g.fun.golf) g.fun.golf.shut = here;   // (nobody strolls through it, and no sign of the disc golf stands among the chairs)
    if (g.fun.stages && !g.fun.stages.includes(this)) g.fun.stages.push(this);
    if (g.renderer) g.renderer.shadowMap.needsUpdate = true; this.at = 'visit'; this.ready = true;
  }
  // a squirrel's cap: on top of its head as it sits
  capOn(i, o) { const k = o.s.scale; q4.setFromAxisAngle(YUP, o.yaw); v.set(0, 0.214 * k, -0.004 * k).applyQuaternion(q4).add(o.s.wp); this.caps.set(i, m4.compose(v, q4, w.setScalar(0.3 * k))); }
  roll() { const g = new THREE.CylinderGeometry(0.032, 0.032, 0.36, 12).rotateZ(PI / 2), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f6eeda', roughness: 0.7 })), r = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: '#e8590c', roughness: 0.5 })); m.add(r); m.castShadow = true; return m; }
  deanTo(o) { this.deanAt = { ...o }; this.deanO.position.set(o.x, STAGE.h, o.z); this.deanO.rotation.y = o.yaw; }
  // the people you helped take their places (their own selves, moved here for the evening: npc.js); home() sends them back
  arrive() {
    for (const f of this.friends) {
      const n = f.n, P0 = this; f.was = { x: n.x, z: n.z, yaw0: n.yaw0, yaw: n.yaw, def: n.def, own: Object.prototype.hasOwnProperty.call(n, 'update') ? n.update : null }; this.stand(f, f.spot.x, f.spot.z, f.spot.yaw); const up = n.update;
      n.update = function (dt, Pl, done) { const d = up.call(n, dt, Pl, done); P0.friend(f, dt); return d; };
    }
  }
  stand(f, x, z, yaw, y = 0) { const n = f.n; n.x = x; n.z = z; n.yaw0 = n.yaw = yaw; f.y = y; if (n.obj) { n.obj.position.set(x, y, z); n.obj.rotation.y = yaw; } f.act = null; }
  friend(f) {
    const n = f.n, ch = n.char; if (n.marker) n.marker.visible = false; if (!n.obj) return; if (f.y) n.obj.position.y = f.y;
    if (this.low && (this.on || this.at === 'visit') && n.dist > (this.on ? 17 : 13) || this.low && this.at === 'sky' && !f.y) n.obj.visible = false;   // (a phone draws the ones near you)
    if (ch && ch.setAct && f.act !== this.mood(f)) { f.act = this.mood(f); delete ch.setAct; ch.setAct(f.act); ch.setAct = () => {}; }   // (what they do is the evening's to say, not the distance's)
  }
  mood(f) { return this.at === 'sky' || this.at === 'photo' || (f.said && this.at === 'walk') ? 'cheer' : this.at === 'visit' || this.at === 'speech' || this.at === 'sit' ? 'wait' : 'clap'; }
  home() { for (const f of this.friends || []) { const n = f.n, h = f.was; if (!h) continue; if (h.own) n.update = h.own; else delete n.update; n.x = h.x; n.z = h.z; n.yaw0 = h.yaw0; n.yaw = h.yaw; if (n.obj) { n.obj.position.set(h.x, 0, h.z); n.obj.rotation.y = h.yaw; } if (n.char) { delete n.char.setAct; if (n.char.setAct) n.char.setAct(null); } f.was = null; } }

  // everything as it was before it began (for the first time, and for "Walk again" while the caps still lie on the grass)
  reset() {
    const U = this.crowd.u; this.at = 'visit'; this.crowd.wave(-99); U.uStand.value = U.uCheer.value = U.uCaps.value = 0; this.crowd.at(AX, 111, 0.25); this.up = 0; this.deanUp = false; this.caps.t = -1; this.caps.fly(-1); this.works.clear(); this.scroll.visible = false; this.cap = null; this.cv3 = null; if (this.fly) { this.group.remove(this.fly); this.fly = null; }
    if (this.dress && this.dress.cap) this.dress.cap.visible = true; this.deanTo(DEAN.lectern); for (const f of this.friends) { if (f.was) this.stand(f, f.spot.x, f.spot.z, f.spot.yaw); f.said = false; } for (const o of this.sq) o.said = !!o.desk || !o.chair;
  }

  // ------------------------------------------------------------------ the fun layer's side (stages: prompt, update)
  prompt(Pl) {
    if (!this.ready || this.on || (this.at !== 'visit' && this.at !== 'after')) return null; const d = Math.min(Math.hypot(Pl.x - P.START.x, Pl.z - P.START.z) - P.START.r + 2.2, Math.hypot(Pl.x - SEAT.x, Pl.z - SEAT.z), Math.max(0, Math.abs(Pl.x - AX) - 1) + Math.max(0, 82 - Pl.z, Pl.z - 107) + 1.8);
    return d < 2.4 && this.at === 'visit' ? { d: Math.max(0.4, d), label: 'Take your seat', onInteract: () => this.begin() } : null;
  }
  record() {
    const g = this.g, D = g.degree, got = new Set(CLASSES.filter(c => D.has(c.id)).map(c => c.id)), n = (p) => [...got].filter(id => id.startsWith(p)).length, since = g.passport && g.passport.book.since;
    let days = null; if (since) { const a = Date.parse(since), b = Date.parse(g.passport.day()); if (a && b) days = Math.max(0, Math.round((b - a) / 864e5)); }
    return { hours: D.hours(), games: n('g:'), worlds: n('w1:'), places: g.passport ? Object.keys(g.passport.book.places || {}).length : 0, people: ((L) => (this.helped === L.length ? L.map(f => f.name) : Array(this.helped).fill('')))(this.friends.filter(f => f.id !== 'june')), days, silly: P.silliest(got, BY) };
  }
  begin() {
    const g = this.g, Pl = g.player, F = g.fun; if (this.on || F.busy()) return; if (Pl.boarding) Pl.setBoard(false, true); if (Pl.riding) Pl.setBike(false); if (g.gadgets && g.gadgets.suit && g.gadgets.suit.on) g.gadgets.setSuit(false);
    if (Pl.boarding || Pl.riding) { g.hud.toast('Almost', 'Step off first, then take your seat.', 2600); return; }
    this.on = true; this.speech = P.speech(this.record()); this.said = 0;
    // held while it lasts, and given back exactly: the clock and the weather
    const E = g.env, W = g.weather; if (!this.was) this.was = { real: E.real, hold: E.hold, hour: E.hour, doy: E.doy, off: E.utcOff, wx: W ? W.mode : null }; if (document.pointerLockElement) document.exitPointerLock();
    this.ui.show(true); this.ui.dark(true); if (g.input.showTouch) g.input.showTouch(false); Pl.stun = 1; F.sfx.whoosh();
    this.later = [0.4, () => { E.real = false; E.hold = true; E.doy = 268; E.utcOff = -5; E.setHour(HOUR.speech); this.hourTo = HOUR.speech; if (W) W.set('clear', true, false); g.hud.root.classList.add('hidden'); this.reset(); this.robe(); this.go('sit'); this.ui.dark(false); }];
  }
  robe() { const Pl = this.g.player; if (!this.dress) this.dress = new Dress(Pl.char, { stole: '#f2b33d' });   // (gold: so that you find yourself in any picture)
    const h = this.g.fun.shop && this.g.fun.shop.hat; if (h) h.visible = false; }
  lamp(on) { const P = this.g.player; if (P.chestLens) P.chestLens.visible = on; if (P.chestLamp) P.chestLamp.visible = on; }   // (the clip-on light would stick out of the gown)
  unrobe() { if (this.dress) { this.dress.off(); this.dress = null; this.lamp(true); } const h = this.g.fun.shop && this.g.fun.shop.hat; if (h) h.visible = true; }

  go(at) { this.at = at; this.t = 0; this.step = -1; const Pt = PARTS[at]; this.ui.skip(false); this.ui.act(); this.ui.hint(); this.ui.say(); this.ui.big(); this.ui.film(!!Pt.film); if (at !== 'walk') this.g.input.showTouch && this.g.input.showTouch(false); this.cut = true; Pt.start.call(this); }
  skip() { if (!this.on || this.t < P.SKIP_AFTER || this.later) return; const Pt = PARTS[this.at]; if (Pt.skip) Pt.skip.call(this); else this.go(Pt.next); }
  // the camera for this frame: from, to, how wide (portrait sees less to the sides, so it stands wider); points on the flat map
  shot(x, y, z, lx, ly, lz, fov, k = 0) {
    const o = this.ov; if (innerHeight > innerWidth) fov = Math.min(88, fov * 1.42); v.set(x, y + this.warp(x, z), z); w.set(lx, ly + this.warp(lx, lz), lz); const f = this.cut || !k ? 1 : 1 - Math.exp(-this.dt * k); o.pos.lerp(v, f); o.look.lerp(w, f); o.fov += (fov - o.fov) * f; this.cut = false;
    const g = this.g; if (!g.rig.ext) g.rig.ext = {}; g.rig.ext.override = o; const c = g.camera; c.position.copy(o.pos); c.up.set(0, 1, 0); c.lookAt(o.look); if (Math.abs(c.fov - o.fov) > 0.01) { c.fov = o.fov; c.updateProjectionMatrix(); } this.shotOn = true;
  }
  back() { const r = this.g.rig; if (r.ext && r.ext.override === this.ov) r.ext.override = null; r.hasHead = false; this.shotOn = false; }
  // you, somewhere, facing some way (0 is -z, as player.js)
  put(x, y, z, facing) { const Pl = this.g.player; Pl.pos.set(x, y, z); Pl.vy = 0; Pl.speed = 0; Pl.facing = facing; Pl.obj.position.set(x, y, z); Pl.obj.rotation.set(0, PI - facing, 0); }
  still() { const Pl = this.g.player; Pl.stun = Math.max(Pl.stun, 0.15); Pl.speed = 0; }
  arm(s) { return this.g.player.char.arms.find(a => (s < 0 ? a.s < 0 : a.s > 0)); }
  handAt(a, out) { return a.el.localToWorld(out.set(0, -a.fore - 0.06, 0.02)); }

  update(dt) {
    if (this.dead || !this.ready) return; const g = this.g, Pl = g.player, U = this.crowd.u; if (g.state !== 'play') return;
    this.dt = dt; this.clock += dt; U.uT.value = this.clock; this.set.u.uT.value = this.clock; if (this.caps.t >= 0) { this.caps.t += dt; this.caps.fly(this.caps.t); }
    // everything that glows, by how dark it is
    { const E = g.env, h = E.state ? E.state.el : 10, k = ss(5, -4, h); this.set.u.uGlow.value = k * 0.85; U.uWarm.value = k * (0.16 + this.works.flash * 0.35); this.lights(k); const B = g.tracker && g.tracker.beacon; if (B && this.on) B.visible = false; }
    this.life(dt); this.sound.update();
    if (this.later) { this.later[0] -= dt; if (this.on) this.still(); if (this.later[0] <= 0) { const f = this.later[1]; this.later = null; f(); } return; }
    if (this.on) {
      this.t += dt; if (this.hourTo && g.env.hold) { const E = g.env, d = this.hourTo - E.hour; if (Math.abs(d) > 1e-4) E.hour += clamp(d, -dt * 0.045, dt * 0.045); }
      if (this.dress) { this.dress.keep(); this.lamp(false); } const h = g.fun.shop && g.fun.shop.hat; if (h) h.visible = false;
      if (Pl.riding) Pl.setBike(false); const Pt = PARTS[this.at]; if (this.at !== 'photo') this.ui.skip(this.t > P.SKIP_AFTER);
      if (Pt.tick.call(this, dt) && this.on && PARTS[this.at] === Pt) this.go(Pt.next);
      if (this.on) this.ui.bubbles(dt, g.camera, v); this.hit = false;
    } else if (this.at === 'after') { if (this.dress) { this.dress.keep(); this.lamp(false); const h = g.fun.shop && g.fun.shop.hat; if (h) h.visible = false; if (Pl.riding || Pl.boarding || (g.gadgets && g.gadgets.suit && g.gadgets.suit.on)) this.unrobe(); } }
    this.works.update(dt, innerHeight * Math.min(2, devicePixelRatio || 1));
    // leaving: it is taken down out of sight, or at once when you go indoors
    if (!this.on && performance.now() > (this.expect || 0)) { const d = Math.hypot(Pl.pos.x - AX, Pl.pos.z - 95); if (g.indoors || d > (this.at === 'after' ? 75 : P.GONE)) this.leave(); }
  }
  // the Dean, the squirrels, the people who move
  life(dt) {
    const D = this.dean, t = this.clock, talk = this.at === 'speech' || this.at === 'call'; if (D) { D.setAct(talk ? 'talk' : this.at === 'hand' ? null : 'clap'); D.pose(0, 0, t); if (this.at === 'hand' && this.give > 0) { const a = D.arms.find(a => a.s < 0); reach(D, a, -0.16, 1.16, 0.2 + 0.2 * this.give); } }
    if (this.troupe) { if (this.on && this.at === 'walk') for (const o of this.sq) if (o.said && Math.random() < dt * 0.9) o.s.flick = o.s.flickDur; this.troupe.draw(dt); }
  }
  // ---- fireworks (fireworks.js), and what is heard of them
  shell(x, y, z, size = 1) { const n = this.shots = (this.shots || 0) + 1; this.works.shell(x, y, z, size, FIRE[n % FIRE.length], FIRE[(n * 3 + 2) % FIRE.length]); }
  heard(what, kind, size) { const S = this.g.fun.sfx; if (what === 'up') S.tone(500, 0, 0.8, 'sine', 0.012, 0.05, null, 1500); else { S.noise(0.16, 0.6, 240, 70, 0.17 * size, 'lowpass'); if (kind) S.noise(0.32, 0.9, 5200, 2400, 0.03, 'highpass'); } }
  // after dark: the player's own two lights are the stage's for the evening (nightlight.js; no light is ever added), one from in
  // front of the stage on it, one soft on your face
  lights(k) {
    const N = this.g.nightLight, p = this.g.player.pos; if (!N || k < 0.01 || (!this.on && p.y < 0.5)) return; const s = N.spot, f = N.fill; s.intensity = 19 * k; s.angle = 0.74; s.penumbra = 1; s.decay = 0.5; s.distance = 42; s.position.set(AX - 3, 6.4, 100.5); s.target.position.set(AX, 1.7, 111.6); s.target.updateMatrixWorld(); if (N.shadows) s.shadow.autoUpdate = true;
    N.beam.visible = false; if (N.lens) for (const m in N.lens) if (N.lens[m]) N.lens[m].userData.lamp = 0; if (p.y > 0.5) { f.position.set(p.x - 0.5, p.y + 1.9, p.z - 2.3); f.intensity = 3 * k; }
  }
  bells() { const S = this.g.fun.sfx; [659.3, 830.6, 740, 493.9, 0, 493.9, 740, 830.6, 659.3].forEach((f, i) => { if (f) S.bell(f, 0.11, 1.2 + i * 0.5); }); for (let i = 0; i < 4; i++) S.bell(329.6, 0.13, 6.6 + i * 1.7); }   // (a tune of eight, then the hour)

  // ------------------------------------------------------------------ the picture
  snap() {
    const g = this.g, r = g.renderer; this.ui.el.style.visibility = 'hidden'; if (g.post && g.post.render) g.post.render(0); else r.render(g.scene, g.camera); // (a phone held upright gives an upright picture: everybody is in the middle of it)
    const src = r.domElement, sw = src.width, sh = src.height, tall = sh > sw, A = tall ? 0.78 : 4 / 3, W = 1280, ph = Math.round((W - 56) / A), cv = document.createElement('canvas'); cv.width = W; cv.height = ph + 178; const e = cv.getContext('2d'), cw = Math.min(sw, sh * A), ch = cw / A;
    e.fillStyle = '#fbf7ee'; e.fillRect(0, 0, W, cv.height); e.drawImage(src, (sw - cw) / 2, (sh - ch) * (tall ? 0.6 : 0.5), cw, ch, 28, 28, W - 56, ph); this.ui.el.style.visibility = '';
    const font = (getComputedStyle(document.documentElement).getPropertyValue('--font') || 'Georgia').trim(), y = 28 + ph; e.fillStyle = '#13294b'; e.textBaseline = 'middle'; e.textAlign = 'left'; let s = 60; const n = nameOf() || 'Graduate'; do { e.font = `600 ${s}px ${font}`; s -= 2; } while (e.measureText(n).width > W * 0.56 && s > 18); e.fillText(n, 44, y + 62);
    e.textAlign = 'right'; e.font = `600 44px ${font}`; e.fillStyle = '#c14a08'; e.fillText(`Class of ${this.year}`, W - 44, y + 44); e.font = `500 26px ${font}`; e.fillStyle = '#5a6478'; e.fillText('Main Quad, illinoissimulator.com', W - 44, y + 86);
    this.cv = cv; const small = document.createElement('canvas'); small.width = 240; small.height = 180; small.getContext('2d').drawImage(cv, 28, 28 + (tall ? ph - (W - 56) * 0.75 : 0) * 0.8, W - 56, (W - 56) * 0.75, 0, 0, 240, 180);
    try { const al = JSON.parse(localStorage.getItem('uiuc.fun.album') || '[]').filter(a => a.name !== 'Commencement'); al.push({ url: small.toDataURL('image/jpeg', 0.72), name: 'Commencement' }); localStorage.setItem('uiuc.fun.album', JSON.stringify(al.slice(-6))); } catch { /* storage full */ }
    return cv.toDataURL('image/jpeg', 0.86);
  }
  save(btn) {
    const name = `commencement-${this.year}.jpg`; this.cv.toBlob(async (b) => {
      if (!b) return; if (isTouch && navigator.canShare) { const f = new File([b], name, { type: 'image/jpeg' }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: `Class of ${this.year}` }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); btn.textContent = 'Saved';
    }, 'image/jpeg', 0.92);
  }

  // ------------------------------------------------------------------ the end of it
  finish() {   // the ceremony is over; the evening is not
    const g = this.g; this.on = false; this.at = 'after'; this.back(); this.ui.show(false); g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true); g.player.stun = 0; g.rig.yaw = 0; g.rig.pitch = 0.1; this.crowd.at(AX, 111, 0.6); this.crowd.u.uCheer.value = 0.35; this.host.over();
  }
  leave() { if (this.left) return; this.left = true; if (!this.was) { this.free(); return; } this.ui.show(true); this.ui.dark(true); setTimeout(() => { const ui = this.ui; this.ui = null; this.free(); if (ui) { ui.dark(false); setTimeout(() => ui.free(), 450); } }, 380); }
  restore() { const W = this.was, g = this.g, E = g.env; if (!W) return; this.was = null; E.real = W.real; E.hold = W.hold; E.doy = W.doy; E.utcOff = W.off; E.setHour(W.hour); if (W.real) E.syncReal(); if (g.weather && W.wx) g.weather.set(W.wx, true, false); }
  free() {
    if (this.dead) return; this.dead = true; const g = this.g, was = this.on; this.on = false; this.ready = false; removeEventListener('keydown', this.keys, true); removeEventListener('keyup', this.keys, true); for (const f of this.offs) if (typeof f === 'function') f();
    const L = g.fun.stages, i = L ? L.indexOf(this) : -1; if (i >= 0) L.splice(i, 1); this.sound.stop(1.5); this.back(); this.home(); this.unrobe(); this.restore(); if (this.ui) { this.ui.show(false); this.ui.free(); this.ui = null; }
    if (was) { g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true); g.player.stun = 0; g.player.sitting = false; }
    const T = g.activities && g.activities.traffic; if (T) T.hush = null; if (g.fun.golf) g.fun.golf.shut = null; if (this.mow) this.mow(); g.scene.remove(this.group); if (this.set) this.set.free(); if (this.crowd) this.crowd.free(); if (this.caps) this.caps.free(); if (this.works) this.works.free(); if (this.deanDress) this.deanDress.off(); if (this.dean) this.dean.release && this.dean.release();
    if (this.troupe) { this.troupe.mesh.geometry.dispose(); this.troupe.mesh.material.dispose(); this.troupe.mesh.dispose(); } if (this.scroll) this.scroll.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });  this.host.gone(this);
  }
}

// ------------------------------------------------------------------------------------------------ the parts
const DOOR = Math.PI;   // facing Foellinger
const PARTS = {
  sit: { film: true, next: 'speech', start() { this.sound.start(0); this.crowd.u.uStand.value = 0; this.crowd.u.uCaps.value = 0; this.crowd.wave(-99); this.g.fun.sfx.bell(329.6, 0.14, 0.2); this.g.fun.sfx.bell(329.6, 0.12, 2.6); },
    tick() { const k = ss(0, LEN.sit, this.t); seated(this); this.crowd.at(AX, 111, 0.25); this.shot(mix(AX + 10, AX + 2.6, k), mix(8.5, 2.5, k), mix(70, 76.4, k), mix(AX, AX - 0.6, k), mix(3.6, 2.2, k), 104, mix(52, 46, k)); if (this.t > 1 && this.step < 0) { this.step = 0; this.ui.big('Main Quad', 'Commencement', `Class of ${this.year}`); } if (this.t > 4.7) this.ui.big(); return this.t > LEN.sit; } },
  speech: { film: true, next: 'call', start() { this.line = -1; this.lt = 0; this.step = -1; },
    tick(dt) {
      seated(this); const L = this.speech; if (this.line < 0 || this.lt > P.beat(L[this.line])) { this.line++; this.lt = 0; this.cut = true; if (this.line >= L.length) return true; this.ui.say(this.line ? P.DEAN_NAME : `${P.DEAN_NAME}, ${P.DEAN_ROLE}`, L[this.line]); }
      this.lt += dt; if (this.ui.type(this.lt * 46) && Math.random() < 0.34) this.g.fun.sfx.voice(1); const k = this.lt / P.beat(L[this.line]), D = DEAN.lectern, last = this.line === L.length - 1, S = STAGE.h;
      if (last) { this.crowd.at(AX, 111, 0.15); this.hourTo = HOUR.speech + 0.12; this.shot(mix(AX + 0.2, AX, k), mix(1.5, 2.1, k), mix(76.8, 80.2, k), AX, mix(1.8, 2.0, k), 108, 44); }
      else if (this.line === 0) { this.crowd.at(D.x, D.z, 0.5); const Q = this.sq.find(o => o.desk); if (k > 0.44 && Q) { if (this.step !== 0) { this.step = 0; this.cut = true; } this.shot(Q.x + mix(-0.35, -0.2, k), Q.y + 0.34, Q.z - 1.25, Q.x, Q.y + 0.2, Q.z, 30); } else this.shot(mix(D.x - 1.3, D.x - 1.0, k), S + 1.62, mix(D.z - 3.5, D.z - 3.0, k), D.x + 0.02, S + 1.5, D.z, 36); }
      else if (this.line === 1) { this.crowd.at(SEAT.x, SEAT.z, ss(0.2, 0.45, k)); if (k < 0.42) this.shot(D.x + 1.5, S + 1.75, D.z - 2.3, D.x, S + 1.52, D.z, 34); else { if (this.step !== 1) { this.step = 1; this.cut = true; } this.shot(mix(AX - 0.15, AX - 0.5, k), 1.38, mix(84.1, 83.9, k), SEAT.x - 0.1, 1.0, SEAT.z, 34); } }   // (every head turns round to look at you)
      else { this.crowd.at(SEAT.x, SEAT.z, 1); if (k < 0.5) this.shot(mix(D.x + 1.5, D.x + 1.2, k), S + 2.0, D.z + 1.6, mix(AX - 0.5, AX - 1, k), 0.9, 92, 42); else { if (this.step !== 2) { this.step = 2; this.cut = true; } this.shot(D.x - 0.9, S + 1.6, mix(D.z - 2.2, D.z - 1.9, k), D.x, S + 1.53, D.z, 34); } }
      return false; } },
  call: { film: true, next: 'walk', start() { this.c = P.called(nameOf()); this.ui.say(P.DEAN_NAME, this.c.line); this.hourTo = HOUR.walk; },
    tick() {
      const D = DEAN.lectern, S = STAGE.h; if (this.t < 2) { seated(this); this.ui.type(this.t * 40); this.crowd.at(AX, 111, 0.3); this.shot(D.x - 1.1, S + 1.62, D.z - 2.6, D.x, S + 1.52, D.z, 34); return false; }
      if (this.step < 0) { this.step = 0; this.cut = true; this.ui.say(); this.ui.big('', this.c.name, this.c.sub, true); this.g.fun.sfx.crowd(3.5); this.g.fun.sfx.fanfare('silver'); this.sound.tune(1); } const k = ss(2, LEN.call, this.t); this.crowd.at(SEAT.x, SEAT.z, 1);
      const up = ss(2.5, 3.4, this.t); if (up <= 0) seated(this); else { this.g.player.sitting = up < 0.4; this.still(); this.put(mix(SEAT.x, AX - 1.35, up), 0, SEAT.z + 0.15, DOOR - 0.3 * (1 - up)); }
      this.shot(mix(AX + 0.1, AX + 0.25, k), mix(1.4, 1.5, up), mix(84.2, 84.6, k), mix(SEAT.x + 0.15, AX - 1.2, up), mix(1.1, 1.42, up), SEAT.z, 38); return this.t > LEN.call; } },
  walk: { next: 'hand', start() {
      const g = this.g, Pl = g.player; Pl.sitting = false; Pl.stun = 0; this.put(AX, 0, SEAT.z + 0.6, DOOR); this.back(); g.rig.yaw = DOOR; g.rig.pitch = 0.1; g.rig.targetDist = 3.6; g.rig.cur = 3.6; if (g.input.showTouch) g.input.showTouch(true); this.moved = 0; this.sound.tune(1); this.hourTo = HOUR.stage; this.deanTo(DEAN.hand); this.crowd.u.uCheer.value = 0; },
    skip() { this.crowd.wave(200); this.sound.tune(2); this.put(MARK.x, STAGE.h, MARK.z, DOOR); this.go('hand'); },
    tick(dt) {
      const g = this.g, Pl = g.player, p = Pl.pos; if (Pl.speed > P.WALK_SPEED) Pl.speed = P.WALK_SPEED; this.moved += Pl.speed * dt; this.crowd.wave(p.z + 6); this.crowd.at(p.x, p.z, 0.9);
      // the aisle is yours and only the aisle; on the stage, the stage
      const lane = p.z < LANE.z1 ? LANE.half : p.z < STAGE.z0 ? STAGE.half - 0.3 : 5.5; p.x = clamp(p.x, AX - lane, AX + lane); p.z = clamp(p.z, 81.6, STAGE.z1 - 0.7); Pl.obj.position.x = p.x; Pl.obj.position.z = p.z; if (p.z > 95) this.sound.tune(2);
      for (const f of [...this.friends, ...this.sq]) { if (f.said) continue; const z = f.spot ? f.spot.z : f.z; if (z - p.z < 3.1 && z - p.z > -0.6) { f.said = true; f.at = f.n ? (o) => o.set(f.n.x, 1.98 + this.warp(f.n.x, f.n.z), f.n.z) : (o) => o.set(f.x, 1.12 + this.warp(f.x, f.z), f.z); this.ui.bubble(f, f.line, 3.2); if (f.n) { for (let i = 0; i < 4; i++) setTimeout(() => { if (!this.dead) g.fun.sfx.voice(f.n.voice); }, i * 85); if ((this.said++ & 3) === 0) g.fun.sfx.crowd(2); } else g.fun.sfx.tone(1500 + Math.random() * 500, 0, 0.07, 'triangle', 0.03, 0.003, null, 2300); } }
      const near = Math.hypot(p.x - MARK.x, p.z - MARK.z) < 1.25 && p.y > STAGE.h - 0.1; this.ui.hint(this.t > 1.2 && this.moved < 1.5 ? 'Walk up the aisle' : p.z > 104 && p.y < 0.2 ? 'Up the steps' : null);
      if (near) { if (this.step < 0) { this.step = 0; this.ui.act('Take the diploma', 'E'); g.fun.sfx.sparkle(); } if (this.ui.take() || (this.hit && !this.down.has('Space'))) return true; } else if (this.step === 0) { this.step = -1; this.ui.act(); } return false; } },
  hand: { film: true, next: 'turn', start() { this.host.done(); this.give = 0; this.crowd.wave(200); this.scroll.visible = true; this.ui.say(P.DEAN_NAME, 'Congratulations. It is a real one. I checked.'); this.g.fun.sfx.itemGet(); this.g.fun.sfx.crowd(3.5); },
    tick() {
      const Pl = this.g.player, S = STAGE.h, k = this.t / LEN.hand; this.still(); this.put(MARK.x - 0.15, S, MARK.z, PI / 2 - 0.2); this.ui.type(this.t * 40); this.give = ss(0.1, 0.8, this.t) * (1 - ss(2.3, 3, this.t)); this.crowd.at(p0.x, p0.z, 0.8);
      const a = this.arm(1), up = ss(0.7, 1.4, this.t); reach(Pl.char, a, 0.16, 1.16, 0.18 + 0.2 * up); Pl.char.root.updateMatrixWorld(true); const d = this.dean.arms.find(a => a.s < 0); this.dean.root.updateMatrixWorld(true);
      this.handAt(d, v); this.handAt(a, w); v.lerp(w, ss(1.5, 2.1, this.t)); this.scroll.position.copy(v); this.scroll.rotation.set(0, PI / 2, 0.2); const far = innerHeight > innerWidth ? 0.9 : 0; this.shot(mix(AX - 0.5, AX + 0.1, k), S + 1.5, mix(108.7, 108.9, k) - far, AX + 0.38, S + 1.33, MARK.z + 0.1, 38); return this.t > LEN.hand; } },
  turn: { film: true, next: 'hold', start() { this.sound.tune(2); this.hourTo = HOUR.throw; this.g.env.hour = Math.max(this.g.env.hour, HOUR.throw - 0.14); this.deanTo({ x: AX + 1.7, z: MARK.z + 0.35, yaw: PI + 0.35 }); this.ui.say(P.DEAN_NAME, 'Now turn around. All of that is for you.'); },
    tick() { const k = this.t / LEN.turn, S = STAGE.h; this.still(); this.carry(ss(0, 0.7, this.t)); this.put(MARK.x, S, MARK.z - 0.9, 0); this.ui.type(this.t * 40); this.crowd.at(AX, 111, 0.8); this.crowd.u.uCheer.value = 0.6; if (this.t < 1.5) this.shot(AX - 0.9, S + 1.15, mix(107.4, 107.2, k), AX, S + 1.5, 110.6, 42); else { if (this.step < 0) { this.step = 0; this.cut = true; } this.shot(mix(AX + 1.15, AX + 0.9, k), S + 1.95, mix(113.5, 113.2, k), AX - 0.5, 1.6, 98, 50); } return this.t > LEN.turn; } },
  hold: { film: true, next: 'sky', start() { this.pow = 0; this.act = false; this.ui.act('Throw it!', 'F', true); this.ui.hint(); this.g.fun.sfx.sparkle(); },
    skip() { this.pow = Math.max(this.pow, 0.7); this.go('sky'); },
    tick(dt) {
      const S = STAGE.h, held = this.ui.held || this.down.size > 0; this.still(); this.put(MARK.x, S, MARK.z - 0.9, 0); if (held && this.t > 0.25) { if (!this.act) { this.act = true; this.g.fun.sfx.tone(180, 0, 0.9, 'triangle', 0.04, 0.05, null, 420); } this.pow = Math.min(1, this.pow + dt * 0.95); }
      this.ui.power(this.pow); this.carry(1); const k = this.pow, take = ss(0, 0.22, k); this.wind(take, ss(0.2, 1, k)); this.crowd.at(AX, 111, 0.9); this.shot(AX - 0.75, S + mix(1.05, 0.8, k), mix(107.5, 107.9, k), AX + 0.05, S + mix(1.75, 1.95, k), 110.6, mix(44, 40, k), 5);
      return (this.act && !held && this.pow > 0.12) || this.t > 14; } },
  sky: { film: true, next: 'photo', start() { this.letGo(); this.finLen = this.sound.finish(); this.crowd.u.uStand.value = 1; this.hourTo = HOUR.end; this.shells = 0; this.behind = false; this.bells(); },
    tick(dt) {
      const S = STAGE.h, t = this.t, C = this.crowd.u; this.still(); this.put(MARK.x, S, MARK.z - 0.9, 0); this.carry(1); this.wind(1 - ss(0.3, 0.9, t), 0, ss(0, 0.14, t)); C.uCheer.value = 1; this.crowd.at(AX, 111, 0.6 * ss(5, 8, t)); this.capFly(dt);
      if (t > 0.55 && this.step < 0) { this.step = 0; C.uCaps.value = 0.001; this.caps.t = 0; this.g.fun.sfx.crowd(4); this.g.fun.sfx.whoosh(); setTimeout(() => { if (!this.dead) this.g.fun.sfx.crowd(4); }, 4200); } if (this.caps.t >= 0) C.uCaps.value = Math.min(1, C.uCaps.value + dt * 1.0);
      const T = [1.1, 1.9, 2.6, 3.1, 3.9, 4.6, 5.0, 5.8, 6.5, 7.0, 7.8, 8.4, 8.9, 9.6, 10.2, 10.6, 11.2, 11.5, 11.8, 12.1, 13.2, 14.4, 15.6]; while (this.shells < T.length && t > T[this.shells]) { const i = this.shells++; this.shell(AX + (((i * 7) % 5) - 2) * 7.5 + (i % 2) * 2, 33 + ((i * 5) % 4) * 4.5, 170 + ((i * 3) % 3) * 6, i > 15 && i < 20 ? 1.3 : 1); }
      // your cap from where you stand, theirs after it over the whole Quad; then up over everybody
      const c = this.cap ? this.cap.position : v.set(AX, 6, 110); if (t < 0.22) this.shot(AX - 0.75, S + 0.8, 107.9, AX + 0.05, S + 1.95, 110.6, 40); else if (t < 3.5) { if (this.step < 1 && t > 0.6) this.step = 1; if (!this.behind) this.behind = this.cut = true; const u = ss(0.22, 1.5, t); this.shot(AX + 0.95, S + 1.15, 113.75, mix(c.x, AX, u), S + mix(2.3, 6.2, u) - ss(2.2, 3.5, t) * 2.2, 103, 62, 7); }
      else { if (this.step < 2) { this.step = 2; this.cut = true; } this.gather(Math.floor((t - 3.6) / 0.55)); sweep(this, clamp((t - 3.5) / (LEN.sky - 3.5), 0, 1)); } return t > LEN.sky; } },
  photo: { film: false, start() {
      if (document.pointerLockElement) document.exitPointerLock(); if (this.step < 0) { this.gather(); this.shell(AX - 9, 27, 150, 1.1); this.shell(AX + 9, 29, 152, 1.1); this.shell(AX + 1, 36, 156, 1.2); } this.shown = false; },
    skip() {}, tick(dt) {
      const S = STAGE.h, t = this.t; this.still(); this.put(MARK.x, S, MARK.z - 1.2, 0); this.carry(1); this.wind(0, 0, 0); this.capFly(dt); const a = this.arm(-1); reach(this.g.player.char, a, -0.34, 1.95 + Math.sin(this.clock * 5) * 0.03, 0.12); this.crowd.u.uCheer.value = 0.8; const wide = innerHeight > innerWidth;
      this.shot(AX - 0.3, S + (wide ? 0.55 : 0.75), wide ? 102.8 : 104.2, AX, S + (wide ? 3.3 : 2.75), 112, wide ? 44 : 50);
      if (t > 1.22 && !this.shown) { this.shown = true; let url = ''; try { url = this.snap(); } catch (e) { console.warn('photo', e); } this.g.fun.sfx.shutter(); this.ui.flash(); if (!url) { this.finish(); return false; } const n = nameOf();
        this.later = [0.75, () => this.ui.picture({ url, aspect: this.cv.width / this.cv.height, text: P.GRAD_NOTE, save: isTouch && navigator.canShare ? 'Share picture' : 'Save picture', onSave: (b) => this.save(b), onGo: () => { this.ui.picture(null); this.finish(); } })]; }
      if (this.shown && this.ui.picE.classList.contains('on') && this.hit) { this.ui.picture(null); this.finish(); } return false; } },
};
const p0 = { x: MARK.x, z: MARK.z };
// on your folding chair in the last row
function seated(c) { const Pl = c.g.player; Pl.sitting = true; c.still(); c.put(SEAT.x, 0.1, SEAT.z - 0.02, DOOR); }
// once up over the Quad and back: over the last row, high above the lawn with the dome and the sky ahead, down the other side
const PATH = [[AX + 6.5, 3.0, 93, AX - 1, 7.5, 116], [AX + 11, 9, 80, AX, 9, 118], [AX + 7, 17, 65, AX, 9.5, 116], [AX - 7, 20, 59, AX, 9.5, 116], [AX - 14, 14, 72, AX, 9, 118], [AX - 6, 6, 90, AX, 7, 118], [AX - 0.3, 2.2, 101.5, AX, 4.6, 113]].map(a => [new THREE.Vector3(...a.slice(0, 3)), new THREE.Vector3(...a.slice(3))]);
const CP = new THREE.CatmullRomCurve3(PATH.map(a => a[0]), false, 'centripetal'), CL = new THREE.CatmullRomCurve3(PATH.map(a => a[1]), false, 'centripetal'), sa = new THREE.Vector3(), sb = new THREE.Vector3();
function sweep(c, k) { const u = k * k * (3 - 2 * k) * 0.55 + k * 0.45; CP.getPoint(u, sa); CL.getPoint(u, sb); c.shot(sa.x, sa.y, sa.z, sb.x, sb.y, sb.z, mix(64, 52, ss(0.75, 1, k))); }

Object.assign(Commence.prototype, {
  // the diploma in your left hand, down at your side (k: how far it has come round from the handshake)
  carry(k) { const Pl = this.g.player, a = this.arm(1); reach(Pl.char, a, mix(0.16, 0.3, k), mix(1.16, 0.98, k), mix(0.38, 0.2, k)); Pl.obj.updateMatrixWorld(true); this.handAt(a, v); this.scroll.position.copy(v); this.scroll.rotation.set(0.2, Pl.obj.rotation.y + PI / 2, 0.25); this.scroll.visible = true; },
  // the right hand: up to the cap (take), down with it to swing (down), and flung up (fling)
  wind(take, down, fling = 0) {
    const Pl = this.g.player, a = this.arm(-1); if (take <= 0 && fling <= 0) return; const x = mix(mix(-0.3, -0.17, take), -0.34, down), y = mix(mix(1.0, 1.74, take), 0.92, down), z = mix(mix(0.12, 0.1, take), 0.34, down); reach(Pl.char, a, mix(x, -0.24, fling), mix(y, 2.12, fling), mix(z, 0.2, fling));
    if (this.at === 'hold' && this.dress) { const cap = this.dress.cap; if (down > 0.001) { if (!this.cap) { this.cap = cap; cap.visible = false; this.fly = oneCap(); this.group.add(this.fly); } Pl.obj.updateMatrixWorld(true); this.handAt(a, v); this.fly.position.copy(v); this.fly.position.y -= this.warp(v.x, v.z) * 0; this.fly.rotation.set(0.5 + down * 0.5, 0.4, 0.3); this.fly.visible = true; } }
  },
  letGo() { const S = STAGE.h; if (this.dress) this.dress.cap.visible = false; if (!this.fly) { this.fly = oneCap(); this.group.add(this.fly); } this.cap = this.fly; this.fly.visible = true; this.fly.position.set(MARK.x + 0.24, S + 2.1, MARK.z - 1.1); this.cv3 = new THREE.Vector3(0.25, 11 + 5 * Math.max(0.3, this.pow || 0.7), -0.35); this.spin = 9; this.g.fun.sfx.throw(); this.g.fun.sfx.whoosh(); this.ui.act(); },
  capFly(dt) { const c = this.cap, V = this.cv3; if (!c || !V || c.userData.down) return; V.y -= 10.8 * dt; c.position.addScaledVector(V, dt); c.rotation.x += this.spin * dt; c.rotation.y += this.spin * 0.4 * dt; const f = c.position.z > STAGE.z0 ? STAGE.h : 0; if (V.y < 0 && c.position.y < f + 0.02) { c.position.y = f + 0.02; c.rotation.set(0, 0.6, 0.05); c.userData.down = true; } },
  // everyone up on the stage for the picture: friends on both sides of you, the Dean, whoever fits. One at a time (upto) while the
  // camera is far off: all of them at once would be a hitch on a phone
  gather(upto = 99) {
    const S = STAGE.h, L = this.friends.slice(0, 10); while (this.up < Math.min(upto, L.length)) { const i = this.up++, f = L[i], s = i & 1 ? 1 : -1, k = (i >> 1) + 1, row = k > 3 ? 1 : 0, kk = row ? k - 3.4 : k; this.stand(f, AX + s * (0.35 + kk * 0.78), MARK.z - 0.95 + row * 0.95 + (k % 2) * 0.12, PI - s * 0.12 * k, S); f.n.obj.visible = true; }
    if (upto > L.length && !this.deanUp) { this.deanUp = true; this.deanTo({ x: AX + (L.length > 1 ? 0.8 : 1.1), z: MARK.z + 0.05, yaw: PI + 0.1 }); }
  },
});
