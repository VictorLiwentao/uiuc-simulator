// What happens on a big round world: pieces of glass to find in any order, and the things they are made of. Rules only:
// index.js draws and sounds them (w.on.*), tools/world-check.mjs has a robot fetch every piece.
//
// A world is a definition { id, name, R, height(d), paint(d, h), water(d), ground, build(w), ... } (quad.js is the example).
// build(w) puts everything there with the methods below: w.site(...) for a building place, then
//   w.leaf / w.leaves     golden leaves                w.goal({...})      a piece of glass and how to get it
//   w.rail, w.vine, w.wind, w.goose, w.roller          things to use and to mind
//   w.thing({ step(dt, w), reset(w), draw... })        anything of a world's own
//   w.bed.strip / disc / on / wall / round             leaves to dive into (leaves.js), if the world says leaves: true
// and these on any solid: bounce: m/s upwards   launch: { to, high } a throw to a place   drum: m/s upwards, a drum
//   falls: seconds until it drops   plate: a stone to stomp   belt: m/s along e2   surf: 'ice' | 'wood' | ...  nosafe
import * as THREE from 'three';
import { Land, Site, dir, V, smooth, TALL } from './land.js';
import { Body, Rail, Vine, flight } from './body.js';
import { Leaves } from './leaves.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const LEAF_R = 1.15, PIECE_R = 1.5;

// ---- somebody who runs about on the ground: a squirrel, a goose
export class Walker {
  constructor(land, p, o = {}) { this.land = land; this.home = p.clone(); this.pos = p.clone(); this.up = V(); this.fwd = V(0.3, 0.5, 0.8); this.speed = 0; this.vy = 0; this.rad = o.rad || 0.35; this.t1 = V(); this.t2 = V(); this.t3 = V(); this.reset(); }
  reset() { this.pos.copy(this.home); this.speed = 0; this.vy = 0; this.set(); const L = this.land; this.h = L.floor(this.pos, this.pos.length() - L.R, 1.5); this.pos.setLength(L.R + this.h); }
  set() { this.up.copy(this.pos).normalize(); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)); if (this.fwd.lengthSq() < 1e-6) this.fwd.set(this.up.y, this.up.z, this.up.x).addScaledVector(this.up, -(this.up.x * this.up.y + this.up.y * this.up.z + this.up.z * this.up.x)); this.fwd.normalize(); }
  steer(w, k) { w.addScaledVector(this.up, -w.dot(this.up)); if (w.lengthSq() < 1e-6) return; w.normalize(); const a = Math.atan2(this.t3.crossVectors(this.fwd, w).dot(this.up), clamp(this.fwd.dot(w), -1, 1)); this.fwd.applyAxisAngle(this.up, a * Math.min(1, k)); }
  // goes on over the ground; true when something was in the way
  go(dt) {
    const L = this.land, p = this.pos; let hit = false; if (this.speed > 0.01) { const x = p.x, y = p.y, z = p.z; p.addScaledVector(this.fwd, this.speed * dt).setLength(L.R + this.h); if (L.resolve(p, this.h, this.rad, 0.9)) { hit = true; const k = this.fwd.dot(L.n); if (k < 0) { this.fwd.addScaledVector(L.n, -k * 1.02); if (this.fwd.lengthSq() < 0.05) this.fwd.crossVectors(L.n, this.up); } } const g = L.ground(p.x, p.y, p.z), wet = L.water(this.t1.copy(p).normalize()); if (g > this.h + 0.45 || wet > g + 0.3) { p.set(x, y, z); hit = true; this.fwd.applyAxisAngle(this.up, wet > g ? 2.2 : 1.1); } p.setLength(L.R + this.h); }
    const f = L.floor(p, this.h, 0.5); if (this.h > f + 0.05 || this.vy > 0) { this.vy -= 22 * dt; this.h = Math.max(f, this.h + this.vy * dt); if (this.h === f) this.vy = 0; } else { this.h = f; this.vy = 0; } p.setLength(L.R + this.h); this.set(); return hit;
  }
}

export class World {
  constructor(def, save = {}) {
    this.def = def; this.id = def.id; this.on = {}; this.land = new Land(def); this.body = new Body(this.land); this.save = save; this.solids = this.land.solids; this.leafs = []; this.goals = []; this.things = []; this.rails = []; this.vines = []; this.winds = []; this.geese = []; this.rollers = []; this.plates = []; this.fallers = []; this.signs = []; this.mid = V(); this.t1 = V(); this.t2 = V(); this.beatAt = null; this.bpm = def.bpm || 100;
    this.body.onMove = (k, d) => this.moved(k, d); if (def.leaves) this.bed = new Leaves(this); def.build(this); if (!this.start) this.start = this.site(90, 0); for (const s of this.solids) { if (s.falls) { s.falls *= 1.7; this.fallers.push(s); } if (s.plate) this.plates.push(s); if ((s.plate || s.launch || s.drum) && s.k === 'cyl' && !s.move && s.h - s.y0 < 0.8) { let g = -99; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, p = this.t1.copy(s.n).multiplyScalar(this.land.R).addScaledVector(s.e1, s.ox + Math.cos(a) * s.r).addScaledVector(s.e2, s.oz + Math.sin(a) * s.r); g = Math.max(g, this.land.ground(p.x, p.y, p.z)); } s.h = Math.max(s.h, g + (s.plate ? 0.12 : 0.35)); } }   // (on a slope: high enough to stand clear of the grass all round)
    this.land.index(); this.reset();
  }
  emit(k, ...a) { if (this.on[k]) this.on[k](...a); }
  fx(kind, p, o = {}) { this.emit('fx', kind, p, o); }                 // 'burst' { n, c: [colours], sp } | 'puff' { n, k } | 'ring' { r }
  sfx(name, ...a) { this.emit('sfx', name, ...a); }                    // a method of world-sound.js
  tip(keys, touch, sec) { this.emit('tip', keys, touch || keys, sec); }
  shake(k) { this.emit('shake', k); }

  // ---------------------------------------------------------------- building
  site(lat, lon, turn = 0) { const n = dir(lat, lon), a = dir(Math.min(89.9, lat + 0.5), lon).sub(n); if (lat > 89) a.set(0, 0, -1); const s = new Site(this.land, n, a); return turn ? s.at(0, 0, turn) : s; }     // (ahead: north, then turned)
  siteOn(d, ahead, y0) { return new Site(this.land, d, ahead, y0); }
  leaf(p) { this.leafs.push({ p, got: false, up: p.clone().normalize(), free: 0 }); return p; }
  // a row of leaves from a to b (points): n of them, `hop` higher in the middle
  leaves(a, b, n, hop = 0) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5, ra = a.length(), rb = b.length(), p = a.clone().normalize().lerp(b.clone().normalize(), u).normalize().multiplyScalar(ra + (rb - ra) * u + hop * 4 * u * (1 - u)); this.leaf(p); } }
  // leaves over the ground along a Line: from u0 to u1, h above it
  leafLine(line, n, h = 0.9, u0 = 0.05, u1 = 0.95) { for (let i = 0; i < n; i++) { const d = line.at(u0 + (u1 - u0) * (n > 1 ? i / (n - 1) : 0.5)); this.leaf(d.multiplyScalar(this.land.R + this.land.gd(d) + h)); } }
  thing(o) { this.things.push(o); return o; }
  rail(pts, o) { const r = new Rail(pts, o); this.rails.push(r); return r; }
  vine(top, len, o) { const v = new Vine(top, len, o); this.vines.push(v); return v; }
  // a column of rising air over a place: r wide, from h0 to h1 above the ground there, carrying you up at up m/s
  wind(site, r, h0, h1, up = 7, o = {}) { const w = { d: site.n.clone(), site, r, h0: site.y0 + h0, h1: site.y0 + h1, up, on: true, ...o }; this.winds.push(w); return w; }
  goose(p, o = {}) { const g = { w: new Walker(this.land, p), home: p.clone(), r: o.r || 9, state: 'walk', t: 0, out: false, hits: 0, flock: o.flock, look: o.look || 'goose', scale: o.scale || 1, fast: o.fast || 6.2 }; this.geese.push(g); return g; }
  // something round that rolls down a line of points again and again
  roller(pts, o = {}) { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), r = { c, len: c.getLength(), r: o.r || 0.9, v: o.v || 9, every: o.every || 4, phase: o.phase || 0, look: o.look || 'acorn', pos: V(), up: V(), tan: V(), spin: 0, k: 0, hit: 0 }; this.rollers.push(r); return r; }
  // A piece of glass. { id, name, hint, p: where it is (a point) or null, kind, ... }:
  //   spot   it is simply there (getting there is the game)       plates { plates: [solids], within: seconds (all of them in time) }
  //   trail  { from: point, notes: [points], time }               chase  { fast, slips, keep: { p, r } }  a squirrel has it
  //   race   { path: [points], time | speed, from: point }        flock  { flock: 'name' }                all geese with that name
  //   touch  { spots: [{ p, r?, s? }] } all of them, in any order: near is enough, or (s: a solid) land on it
  //   order  { bells: [solids], tune: [index, ...] }              bank   { cost } leaves                  custom  the world calls w.show(id)
  goal(g) { const q = { kind: 'spot', hint: '', ...g, got: false, out: false, prog: 0 }; if (q.p) q.up = q.p.clone().normalize(); if (q.kind === 'chase') q.who = new Walker(this.land, q.from || q.p); if (q.kind === 'race') { const c = q.c = new THREE.CatmullRomCurve3(q.path, false, 'centripetal'); q.len = c.getLength(); if (!q.speed) q.speed = q.len / q.time; q.who = { pos: V(), up: V(), fwd: V(), speed: 0, u: 0 }; q.end = q.path.at(-1); if (!q.p) { q.p = q.end.clone(); q.up = q.p.clone().normalize(); q.p.addScaledVector(q.up, 1.2); } if (!q.from) q.from = q.path[0]; } this.goals.push(q); return q; }
  // is there room for a tree here? nothing solid, no leaf, no goal within r of it
  free(d, r) { const R = this.land.R, p = this.t1.copy(d).multiplyScalar(R + this.land.gd(d)); for (const s of this.solids) { const k = Math.max(s.r || 0, s.w || 0, s.l || 0) + r + (s.range || 0), q = this.t2.copy(s.n).multiplyScalar(R + (s.y0 || 0)).addScaledVector(s.e1, s.ox || 0).addScaledVector(s.e2, s.oz || 0); if (q.distanceToSquared(p) < k * k) return false; } for (const l of this.leafs) if (l.p.distanceToSquared(p) < (r + 1) ** 2) return false; for (const g of this.goals) { if (g.p && g.p.distanceToSquared(p) < (r + 3) ** 2) return false; for (const q of g.path || g.notes || []) if (q.distanceToSquared(p) < (r + 1.5) ** 2) return false; } for (const o of this.rollers) for (const q of o.c.points) if (q.distanceToSquared(p) < (r + 3) ** 2) return false; for (const s of this.signs) if (s.p.distanceToSquared(p) < (r + 1) ** 2) return false; return true; }
  find(id) { return this.goals.find(g => g.id === id); }
  sign(p, text, touch) { this.signs.push({ p, text, touch: touch || text, on: false }); }

  // ---------------------------------------------------------------- playing
  reset() {
    this.t = 0; this.stun = 0; this.safeT = 0; this.fell = 0; this.pause = 0; this.wallet = this.save.leaves || 0; this.found = this.save.got || (this.save.got = {}); this.land.T.t = 0; this.land.T.beat = 0; this.chain = 0; if (this.bed) this.bed.reset();
    this.perch = this.wind2 = null; for (const l of this.leafs) l.got = false; for (const s of this.fallers) { s.off = false; s.ft = 0; s.fy = 0; } for (const g of this.goals) this.wind0(g); for (const g of this.geese) this.gooseHome(g); for (const o of this.things) if (o.reset) o.reset(this);
    this.body.past.length = 0; this.homeT = -99; this.body.place(this.start.n, this.start.e2, this.def.drop || 0); this.body.safe.p.copy(this.start.p(0, 0, 0)); this.body.safe.fwd.copy(this.start.e2);
  }
  wind0(g) { g.state = ''; g.cool = 0; g.said = 0; g.away = false; g.outT = 0; g.got = false; g.prog = 0; g.run = 0; g.out = g.kind === 'spot'; g.slow = 0; if (g.who) { if (g.kind === 'chase') { g.who.reset(); g.slips0 = g.slips ?? 1; g.tired = 0; g.free = 0; g.juke = 0; g.scared = false; } else this.runner(g, 0); } if (g.plates) for (const s of g.plates) { s.lit = 0; s.goal = g; } if (g.bells) for (const s of g.bells) s.goal = g; if (g.spots) for (const q of g.spots) { q.lit = 0; if (q.s) q.s.spot = [g, q]; } }
  spot(g, q) { if (q.lit || g.got || g.out) return; q.lit = this.t + 0.001; g.prog++; this.emit('touch', g, g.prog, g.spots.length, q); if (g.prog === g.spots.length) { const b = this.body; this.show(g, g.p || b.pos.clone().addScaledVector(b.up, 1.6).addScaledVector(b.fwd, 4)); } }
  have(id) { return !!this.found[id]; }
  get count() { let n = 0; for (const g of this.goals) if (this.found[g.id]) n++; return n; }
  // a piece comes out (into the open)
  show(id, p) { const g = typeof id === 'string' ? this.find(id) : id; if (g.out || g.got) return; if (p) { g.p = p.clone(); g.up = g.p.clone().normalize(); } g.out = true; g.outT = this.t; this.emit('show', g); }
  // where a piece is, or what leads to it: the guide's arrow (stage.js) points there. A goal says it with `at` (a point, or a function)
  // when nothing here can tell; world-check.mjs sees to it that every piece has a place
  where(g) { const w = this, b = w.body.pos; if (g.at) return typeof g.at === 'function' ? g.at(w) : g.at; if (g.out || g.kind === 'spot') return g.p; if (g.kind === 'boss' && w.king) return w.king.pos; if (g.kind === 'chase' && g.who) return g.who.pos; if (g.spots) { let best = g.p, d = 1e9; for (const q of g.spots) if (!q.lit) { const k = q.p.distanceToSquared(b); if (k < d) { d = k; best = q.p; } } return best; } if (g.bells) { const s = g.bells[g.tune[g.prog] ?? 0]; return V().copy(s.n).multiplyScalar(w.land.R + s.h).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz); } if (g.plates && g.plates.length) { const s = g.plates.find(q => !q.lit) || g.plates[0]; return w.land.B ? w.land.B(s) : V().copy(s.n).multiplyScalar(w.land.R + s.h).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz); } if (g.kind === 'flock') { let best = null, d = 1e9; for (const q of w.geese) if (!q.out && !q.done) { const k = q.w.pos.distanceToSquared(b); if (k < d) { d = k; best = q.w.pos; } } if (best) return best; } return g.from || g.p; }
  // the next step on the way to p: a drum that throws you there, if that saves a long walk
  via(p) { const b = this.body.pos, R = this.land.R, far = (a, c) => a.angleTo(c) * R, d = far(b, p); if (d < 38 || this.body.ride) return null; this.drums = this.drums || this.solids.filter(s => s.launch && !s.move); let best = null, k = d * 0.75; for (const s of this.drums) { if (s.needs && !s.needs(this)) continue; const at = s.viaP || (s.viaP = s.n.clone().multiplyScalar(R + s.h).addScaledVector(s.e1, s.ox).addScaledVector(s.e2, s.oz)), e = far(b, at) + far(s.launch.to, p); if (e < k) { k = e; best = s; } } return best; }
  // which piece next: the first you haven't got, in the order the world was made to be played
  next() { const o = this.def.order || []; const has = (id) => this.have(id); for (const id of o) if (!has(id) && this.find(id) && !(this.def.later && this.def.later(this, id))) return this.find(id); return this.goals.find(g => !has(g.id) && !o.includes(g.id)) || null; }
  take(g) { this.tookT = this.t; g.got = true; g.out = false; const first = !this.found[g.id]; this.found[g.id] = 1; this.emit('piece', g, first, this.count); }
  // onto something, or off a wall: what the body does, and what the world does about it
  moved(k, d) {
    const b = this.body; if (k === 'land' || k === 'stompland' || k === 'slide') { const s = b.fellOn; b.fellOn = null; if (s) this.touch(s, k === 'stompland', d); if (this.def.landed) this.def.landed(this, s, k, d); }
    if (this.def.moved) this.def.moved(this, k, d);
    if (k === 'stompland') for (const g of this.geese) if (!g.out && g.w.pos.distanceTo(b.pos) < 2.2) this.gooseOut(g); this.emit('move', k, d);
  }
  touch(s, stomp, d) {
    const b = this.body; s.hitT = this.t; if (s.drum || s.bounce) { if (s.needs && !s.needs(this)) { this.emit('dull', s); return; } this.after = () => { b.push.multiplyScalar(0.3); b.throwUp((s.drum || s.bounce) * (stomp ? 1.22 : 1)); this.emit('bounce', s, stomp); }; }
    else if (s.launch) { if (s.needs && !s.needs(this)) { this.emit('dull', s); return; } this.after = () => { this.emit('launch', s); flight(b, s.launch.to, s.launch); }; }
    if (s.plate) this.plate(s); if (s.spot) this.spot(...s.spot);   // (land on it, and it counts: no second button)
     if (s.onland) s.onland(this, s, stomp, d);
  }
  plate(s) {
    const g = s.goal; if (g && g.bells) { if (g.got || g.out) return; const i = g.bells.indexOf(s); if (g.tune[g.prog] === i) { g.prog++; this.emit('plate', s, g.prog, g.tune.length, g); if (g.prog === g.tune.length) this.show(g); } else this.emit('plate', s, 0, g.tune.length, g); return; }   // (a wrong one takes nothing away)
    if (s.lit) return; s.lit = 1; if (!g) { this.emit('plate', s, 1, 1, null); return; } if (g.within) g.run = Math.max(g.run, g.within);   // (every stone fills the clock again)
     g.prog = g.plates.filter(q => q.lit).length; this.emit('plate', s, g.prog, g.plates.length, g); if (g.prog === g.plates.length) { g.run = 0; this.show(g); }
  }
  runner(g, u) { const w = g.who, k = clamp(u, 0, 1); w.u = k; g.c.getPointAt(k, w.pos); w.up.copy(w.pos).normalize(); g.c.getTangentAt(k, w.fwd); w.fwd.addScaledVector(w.up, -w.fwd.dot(w.up)).normalize(); }

  // Second wind: fall off a climb, and leaves begin to turn close to where you came down. Run into them and they carry you back to
  // the last thing you stood on. Nobody has to: whoever would rather climb again, climbs again
  second(dt) {
    const b = this.body, q = this.wind2; if (q) { q.t += dt; const v = this.t1.subVectors(b.pos, q.p), h = v.dot(b.up); if (q.t > 0.3 && !b.ride && Math.abs(h) < 2.2 && v.lengthSq() - h * h < 1.7) { this.wind2 = null; const s = q.s, to = V().copy(s.n).multiplyScalar(this.land.R + this.land.top(s, [q.x, q.z]) + 0.5).addScaledVector(s.e1, s.ox + q.x).addScaledVector(s.e2, s.oz + q.z); this.emit('second', q); flight(b, to, { high: 2.5, out: 0, vy: 0, T: clamp(b.pos.distanceTo(to) / 16, 0.7, 1.7) }); return; } if (q.t > 16) this.wind2 = null; }
    if (b.ride || b.m.airborne) return; const s = b.on; if (s && !s.move && !s.falls && !s.own && !s.bounce && !s.launch && !s.drum && b.h > this.land.gd(b.up) + 2.2) { const P = this.perch || (this.perch = { x: 0, z: 0 }), v = this.t1.copy(b.pos); P.s = s; P.h = b.h; P.t = this.t; P.x = clamp(v.dot(s.e1) - s.ox, -(s.r || s.w) * 0.5, (s.r || s.w) * 0.5); P.z = clamp(v.dot(s.e2) - s.oz, -(s.r || s.l) * 0.5, (s.r || s.l) * 0.5); if (s.k === 'ramp') P.s = null; if (q && b.h > q.h - 1) this.wind2 = null; return; }
    const P = this.perch; if (!P || !P.s || b.h > P.h - 2.5) return; this.perch = null; if (this.t - P.t > 7 || (this.tookT || -9) > P.t - 1.5) return;
    // two steps away, on the side you fell from, where there is room to stand
    const L = this.land, f = this.t1.copy(P.s.n).multiplyScalar(L.R).sub(b.pos); f.addScaledVector(b.up, -f.dot(b.up)); if (f.lengthSq() < 0.01) f.copy(b.fwd); f.normalize(); for (const a of [0.6, -0.6, 1.3, -1.3, 2, -2, 0, 2.7, -2.7, 3.14]) { const p = V().copy(f).applyAxisAngle(b.up, a).multiplyScalar(2.7).add(b.pos); p.normalize().multiplyScalar(L.R + b.h); const y = L.floor(p, b.h + 0.6, 0.6); if (Math.abs(y - b.h) < 0.7 && L.water(this.t2.copy(p).normalize()) < y && !L.blocked(p, y + 0.1, 0.45)) { p.setLength(L.R + y); this.wind2 = { p, s: P.s, x: P.x, z: P.z, h: P.h, t: 0 }; this.emit('wind2', this.wind2); return; } }
  }
  step(dt, inp) {
    this.t += dt; const b = this.body, L = this.land, T = L.T; if (this.pause > 0) { this.pause -= dt; return; } if (this.still) inp = { ...inp, dir: null, mag: 0, press: false, duckPress: false };
    this.follow(T, dt); b.world(dt); this.stun = Math.max(0, this.stun - dt);
    // wind
    b.lift = 0; b.gust.set(0, 0, 0); for (const w of this.winds) if (w.on) { const d = b.up.dot(w.d); if (d < 0.9) continue; const r = Math.acos(Math.min(1, d)) * L.R; if (r < w.r && b.h > w.h0 - 0.5 && b.h < w.h1) { b.lift = w.up * (b.h > w.h1 - 3 ? Math.max(0.05, (w.h1 - b.h) / 3) : 1); if (w.along) b.gust.addScaledVector(w.along, w.push || 6); w.used = this.t; } }
    { const q = this.stun > 0 ? { ...inp, dir: null, mag: 0, press: false, duckPress: false, held: false } : inp, B = this.bed; b.step(dt, B ? B.before(dt, q) : q); if (B) B.after(dt, q); } if (this.after) { const f = this.after; this.after = null; f(); }
    if (!b.m.airborne && !b.ride && b.on && b.on.bounce && !this.after) { this.touch(b.on, false); const f = this.after; this.after = null; if (f) f(); }   // (walked onto it: it throws you all the same)
    if (!b.ride && b.m.airborne) { for (const r of this.rails) if (r.catch(b)) break; if (!b.ride) for (const v of this.vines) if (v.catch(b)) break; } for (const v of this.vines) v.step(dt);
    this.mid.copy(b.pos).addScaledVector(b.up, 0.85); this.second(dt);
    for (const l of this.leafs) if (!l.got && Math.abs(l.p.x - this.mid.x) < 2 && l.p.distanceToSquared(this.mid) < LEAF_R * LEAF_R) { l.got = true; this.wallet++; this.emit('leaf', l); }
    // steps that drop
    for (const s of this.fallers) { if (!s.off && b.on === s && !b.m.airborne && !s.ft) { s.ft = 1e-3; this.emit('crumble', s); } if (s.ft) { s.ft += dt; if (s.ft > s.falls && !s.off) { s.off = true; if (b.on === s) { b.m.mode = 'fall'; b.m.air = 1; b.on = null; } } if (s.ft > s.falls + (s.again || 3)) { s.ft = 0; s.off = false; } } }
    for (const g of this.goals) this.goalStep(g, dt); for (const g of this.geese) this.gooseStep(g, dt); for (const r of this.rollers) this.rollStep(r, dt); for (const o of this.things) if (o.step) o.step(dt, this);
    // water: a splash, and back to the bank
    if (!b.ride && L.water(b.up) > b.h + 0.7) { this.fell++; this.emit('splash', this.mid.clone()); this.home(); } if (b.airT > 9) this.home();
    for (const s of this.signs) { const near = s.p.distanceToSquared(b.pos) < 9; if (near && !s.on && !this.goals.some(g => g.state === 'go' || (g.notes && g.run > 0))) this.emit('tip', s.text, s.touch, 4); s.on = near; }
  }
  // The beat for everything that moves: it goes on by itself at the pace (so a pause of the world never makes a platform jump) and
  // runs up to a third faster or slower until its place in the bar is the music's again
  follow(T, dt) { const k = this.bpm / 60; T.beat = (T.beat || 0) + dt * k; if (!this.beatAt) return; const e = (((this.beatAt() - T.beat) % 4) + 6) % 4 - 2, m = dt * k / 3; T.beat += clamp(e, -m, m); }
  // back to the last firm ground
  // (again and again at one place: further back each time, and in the end to the start)
  home() { const b = this.body; this.again = this.t - (this.homeT || -99) < 3.5 ? (this.again || 0) + 1 : 0; this.homeT = this.t; if (this.again) { const q = b.past.pop(); b.safe.p.copy(q && this.again < 5 ? q : this.start.p(0, 0, 0)); } b.back(b.safe.p, b.safe.fwd, 1.6); this.emit('back'); }
  hurt(from, k = 1) { if (this.bed && this.bed.in) return false; if (this.stun > 0 || (this.safeT || 0) > this.t) return false; if (!this.body.knock(from, k)) return false; this.stun = 0.45; this.safeT = this.t + 1.3; this.emit('hurt', from); return true; }

  // ---------------------------------------------------------------- the pieces of glass
  goalStep(g, dt) {
    const b = this.body; if (g.got) return; if (g.kind === 'plates' && !g.out && b.on && b.on.goal === g && !b.on.lit && !b.m.airborne) this.plate(b.on);   // (walking onto a stone counts as well)
    if (g.out && this.t - (g.outT || -9) > 0.6 && g.p.distanceToSquared(this.mid) < (g.kind === 'spot' ? 1 : 3.2) * PIECE_R * PIECE_R)   // (one that you have won comes to you from further off)
      { this.take(g); return; } if (g.out) return;
    if (g.kind === 'trail') {
      if (!g.run) { if (g.from.distanceToSquared(b.pos) < 2.6) { g.fill = Math.max(5, 3 * g.time / g.notes.length); g.run = Math.max(g.time, g.fill); g.prog = 0; for (const n of g.notes) n.got = false; this.emit('trail', g, 'start'); } return; } const w = Math.ceil(g.run); g.run -= dt; if (Math.ceil(g.run) !== w) this.emit('trail', g, 'tick', w - 1);
      for (const n of g.notes) if (!n.got && n.distanceToSquared(this.mid) < (g.rings ? 5 : 3.2)) { n.got = true; g.prog++; g.run = Math.max(g.run, g.fill); this.emit('trail', g, 'note', g.prog, n); } if (g.prog >= (g.enough || g.notes.length)) { g.run = 0; this.emit('trail', g, 'win'); this.show(g); } else if (g.run <= 0) { g.run = 0; g.prog = 0; this.emit('trail', g, 'lose'); }
    } else if (g.kind === 'plates' && g.within && g.run > 0) { const w = Math.ceil(g.run); g.run -= dt; if (Math.ceil(g.run) !== w) this.emit('trail', g, 'tick', w - 1); if (g.run <= 0) { g.run = 0; g.prog = 0; for (const s of g.plates) s.lit = 0; this.emit('trail', g, 'lose'); } }
    else if (g.kind === 'touch') { for (const q of g.spots) if (!q.lit && !q.s) { const v = this.t1.subVectors(b.pos, q.p), h = v.dot(b.up); if (h < 7 && v.lengthSq() - h * h < (q.r || 2.2) ** 2) this.spot(g, q); } }
    else if (g.kind === 'chase') this.thief(g, dt);
    else if (g.kind === 'race') this.race(g, dt);
    else if (g.kind === 'flock') { const all = this.geese.filter(q => q.flock === g.flock); g.need = all.length; g.prog = all.filter(q => q.done).length; if (g.prog === g.need) this.show(g, g.p || this.mid.clone().addScaledVector(b.up, 1.6)); }
    else if (g.kind === 'bank') { if (g.p.distanceToSquared(this.mid) < 5 && !b.m.airborne) { if (this.wallet >= g.cost) { this.wallet -= g.cost; this.emit('buy', g); this.take(g); } else if (this.t - (g.said || -9) > 6) { g.said = this.t; this.emit('poor', g); } } }
  }
  thief(g, dt) {
    const s = g.who, b = this.body, w = this.t1, dist = s.pos.distanceTo(b.pos); if (g.away) return; g.juke -= dt; g.free -= dt; const m = b.m.mode;
    if (dist < 1.7 + (m === 'dive' || m === 'slide' ? 0.7 : 0) && g.free <= 0) { if (g.slips0 > 0) { g.slips0--; g.free = 1.2; s.speed = 10.5; s.vy = 4; s.fwd.copy(b.fwd).addScaledVector(this.t2.crossVectors(s.up, b.fwd), g.slips0 % 2 ? 0.7 : -0.7); s.set(); g.tired = 0; this.emit('slip', g); } else { g.p = s.pos.clone().addScaledVector(s.up, 1); this.emit('caught', g); this.take(g); return; } }
    const run = dist < (g.scared ? 11 : 7.5); g.scared = run; g.tired = clamp(g.tired + (run ? dt / 9 : -dt / 40), 0, 1); w.subVectors(s.pos, b.pos); w.addScaledVector(s.up, -w.dot(s.up)); if (w.lengthSq() > 1e-6) w.normalize();
    if (!run) { s.speed = Math.max(0, s.speed - dt * 14); if (dist < 20) s.steer(w.negate(), dt * 5); if (g.keep && s.pos.distanceTo(g.keep.p) > g.keep.r) { s.steer(w.subVectors(g.keep.p, s.pos), dt * 6); s.speed = 3; } }
    else { s.speed += ((g.fast || 6.3) * (1 - 0.4 * g.tired) * (g.free > 0 ? 1.5 : 1) - s.speed) * Math.min(1, dt * 6); w.addScaledVector(s.fwd, 0.9); if ((dist < 2.6 || ((m === 'leap' || m === 'dive') && dist < 5.5)) && g.juke <= 0) { g.juke = 2.4 + 0.7 * Math.sin(this.t * 7.3); g.side = Math.sin(this.t * 13.7) > 0 ? 1 : -1; } if (g.juke > 1.9) w.addScaledVector(this.t2.crossVectors(s.up, s.fwd), 1.3 * (g.side || 1)); if (g.keep) { const q = this.t2.subVectors(g.keep.p, s.pos), k = q.length() / g.keep.r; if (k > 0.6) w.addScaledVector(q.normalize(), (k - 0.6) * 5); } s.steer(w, dt * 9); }
    if (g.path0) g.path0(g, dt, this); s.go(dt);
  }
  race(g, dt) {
    const b = this.body, w = g.who; if (g.state !== 'go') { this.runner(g, 0); w.speed = 0; if (g.state === 'set') { g.run -= dt; if (g.from.distanceToSquared(b.pos) > 42) { g.state = ''; g.run = 0; return; } const n = Math.ceil(g.run); if (n !== g.said) { g.said = n; if (n > 0) this.emit('race', g, 'count', n); } if (g.run <= 0) { g.state = 'go'; g.run = 0; g.clock = 0; this.emit('race', g, 'go'); } } else if (g.from.distanceToSquared(b.pos) < 14 && (g.cool || 0) < this.t) { g.state = 'set'; g.run = 3; g.said = 0; this.emit('race', g, 'meet'); } return; }
    g.clock += dt; // (each race you lose tires the rival a little, without a word; the rival looks back: well ahead they take it easy, so it is a race to the last metre)
    const lead = g.end.distanceTo(b.pos) - g.end.distanceTo(w.pos), sp = g.speed * (1 - 0.07 * Math.min(4, g.lost || 0)) * (lead > 3 ? Math.max(0.62, 1 - (lead - 3) * 0.035) : 1), u = w.u + sp * dt / g.len; this.runner(g, u); w.speed = sp; g.run = 1; const mine = g.end.distanceTo(b.pos) < (g.near || 2.6), theirs = u >= 1; if (mine || theirs) { g.state = ''; g.run = 0; g.cool = this.t + 3; if (!mine) g.lost = (g.lost || 0) + 1; this.emit('race', g, mine ? 'win' : 'lose'); if (mine) this.show(g); }
  }
  // ---------------------------------------------------------------- geese
  gooseHome(g) { g.w.home.copy(g.home); g.w.reset(); g.state = 'walk'; g.out = false; g.done = false; g.t = 0; g.w.fwd.applyAxisAngle(g.w.up, g.home.x * 7); }
  gooseOut(g) { g.out = true; g.done = true; g.t = 0; this.emit('goose', g, 'out'); this.wallet += 2; }
  gooseStep(g, dt) {
    const b = this.body, w = g.w; g.t += dt; if (g.out) { if (g.t > (g.flock && !this.goals.some(q => q.flock === g.flock && (q.out || q.got)) ? 1e9 : 30) && w.home.distanceTo(b.pos) > 25) this.gooseHome(g); return; } const dx = w.pos.distanceTo(b.pos); if (dx > 60) return; const v = this.t1.subVectors(b.pos, w.pos), up = v.dot(w.up); v.addScaledVector(w.up, -up); const d = v.length(), far = w.pos.distanceTo(g.home);
    if (d < 1.15 * g.scale && up < 1.5 * g.scale && up > -1) { const m = b.m; if ((m.airborne && m.vy < 0 && up > 0.45 * g.scale) || m.mode === 'stomp' || m.mode === 'dive' || m.mode === 'slide') { if (m.airborne && m.mode !== 'dive') b.throwUp(m.mode === 'stomp' ? 12 : 9.5, 0); this.gooseOut(g); return; } if (g.state !== 'dizzy' && this.hurt(w.pos, 0.9)) { g.state = 'proud'; g.t = 0; this.emit('goose', g, 'bite'); } }
    if (g.state === 'walk') { w.speed = 0.9 + 0.5 * Math.sin(this.t * 0.7 + g.home.x); if (far > g.r * 0.6) w.steer(this.t2.subVectors(g.home, w.pos), dt * 2); else w.fwd.applyAxisAngle(w.up, Math.sin(this.t * 0.9 + g.home.z) * dt * 1.2); if (d < g.r && Math.abs(up) < 3 && this.stun <= 0) { g.state = 'see'; g.t = 0; this.emit('goose', g, 'honk'); } }
    else if (g.state === 'see') { w.speed = 0; w.steer(v, dt * 10); if (g.t > 0.55) { g.state = 'run'; g.t = 0; } }
    else if (g.state === 'run') { w.speed = Math.min(g.fast, w.speed + dt * 14); w.steer(v, dt * 2.6); if (g.t > 2.6 || far > g.r * 1.7) { g.state = 'proud'; g.t = 0; } }
    else { w.speed = Math.max(0, w.speed - dt * 9); if (g.t > 1.1) { g.state = far > g.r ? 'walk' : 'walk'; g.t = 0; } }
    w.go(dt);
  }
  rollStep(o, dt) {
    const T = (this.t + o.phase) % o.every, s = T * o.v, u = s / o.len; o.hit -= dt; if (u >= 1) { o.k = 0; return; } o.k = Math.min(1, u * 12, (1 - u) * 12); o.c.getPointAt(u, o.pos); o.c.getTangentAt(u, o.tan); o.up.copy(o.pos).normalize(); o.pos.addScaledVector(o.up, o.r * o.k); o.spin = s / o.r; if (o.hit > 0 || o.k < 0.6) return; const b = this.body; if (this.mid.distanceTo(o.pos) < o.r + 0.42) { if (b.m.mode === 'stomp' || (b.m.vy < -1 && this.mid.clone().sub(o.pos).dot(o.up) > o.r * 0.55)) { b.throwUp(10.5, 0); o.hit = 0.6; this.emit('hop', o); } else if (this.hurt(o.pos)) o.hit = 0.8; }
  }
}
export { Site, dir, V, smooth, TALL, flight, clamp };
