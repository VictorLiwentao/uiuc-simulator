// Up in the air there is something to do, too (sky-rules.js says what and how): balloons somebody let go of, a trail of
// bunches to burst one after another, on the hoverboard or in the Illini Suit; and on the board a V of wild geese
// you can join. All of it counts for the combo. One thing at a time, and never during anything timed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fogify } from '../env.js';
import { S, Trail, Flock, ease } from './sky-rules.js';
import { goose, birds } from './geese.js';

const { sin, cos, hypot, min, max, PI, random } = Math;
const COLORS = ['#e84a27', '#2456a6', '#f7f3ea', '#ff7a45', '#e84a27', '#2f6fc9', '#f7f3ea'], GOLD = ['#ffc62e', '#ffd84f', '#fff0b0', '#ffc62e', '#ffb81c', '#ffd84f', '#ffe48a'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color();
// a bunch: seven round balloons and their strings, tied together a good way down
function bunch(cols) {
  const AT = [[0, 1.5, 0], [1.35, 0.7, 0.2], [-1.3, 0.8, -0.3], [0.25, 0.55, 1.3], [-0.2, 0.6, -1.35], [0.75, -0.35, -0.75], [-0.7, -0.3, 0.75]], out = [], tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(c); for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  AT.forEach(([x, y, z], i) => {
    const g = new THREE.SphereGeometry(1.02, 18, 13), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const h = P.getY(k); if (h < 0) { const u = -h / 1.02; P.setX(k, P.getX(k) * (1 - 0.16 * u * u)); P.setZ(k, P.getZ(k) * (1 - 0.16 * u * u)); P.setY(k, h * (1 + 0.2 * u)); } } g.computeVertexNormals(); g.translate(x, y, z); out.push(tint(g, cols[i]));
    const knot = new THREE.ConeGeometry(0.12, 0.2, 7); knot.translate(x, y - 1.28, z); out.push(tint(knot, cols[i]));
    const a = new THREE.Vector3(x, y - 1.35, z), b = new THREE.Vector3(0, -4.6, 0), d = b.clone().sub(a), l = d.length(), s = new THREE.CylinderGeometry(0.018, 0.018, l, 4, 1, true); s.applyQuaternion(_q.setFromUnitVectors(_p.set(0, 1, 0), d.normalize())); s.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); out.push(tint(s, '#e9e4d8'));
  });
  const g = mergeGeometries(out); g.computeBoundingSphere(); return g;
}

export class Sky {
  constructor(g, toys) { this.g = g; this.T = toys; this.on = null; this.wait = S.first; this.t = 0; this.deck = []; this.loose = []; this.told = {}; try { this.told = Object.fromEntries((localStorage.getItem('uiuc.sky') || '').split(',').filter(Boolean).map(k => [k, 1])); } catch { /* private mode */ } this.roof = (x, z) => g.collision.floorAt(x, z, 1e4)[0]; this.me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, suit: false }; }
  // how you are up here: 'board', 'suit' or null
  get way() { const P = this.g.player, H = this.g.gadgets, s = this.g.streak; if (!s || !s.open()) return null; if (P.boarding) return P.alt > S.low && !this.T.slide.on ? 'board' : null; return H && H.suit.on && H.air.mode && P.pos.y > S.low ? 'suit' : null; }
  // what to do with it: said while you can see it, once a time up here, until you have done it (did)
  hint(k, title, text) { if (this.told[k] || this.saidK === this.r || this.g.hud.saying()) return; this.saidK = this.r; this.g.hud.toast(title, text, 4200); }
  // on the screen, not behind you? (x, y, z over the ground)
  inView(o, far) { const g = this.g, c = g.camera.position; if (hypot(o.x - c.x, o.z - c.z) > far) return false; _p.set(o.x, o.y + (g.terrain ? g.terrain.warp(o.x, o.z) : 0), o.z).project(g.camera); return _p.z < 1 && Math.abs(_p.x) < 0.8 && Math.abs(_p.y) < 0.8; }
  // out of sight since it came: it goes, and the next comes up in front of you soon
  lookout(dt, o, far, title, text) { if (this.inView(o, far)) { this.blind = 0; this.hint(this.on, title, text); return true; } if ((this.blind = (this.blind || 0) + dt) < 4) return true; this.end(); this.wait = 3; return false; }
  did(k) { if (this.told[k]) return; this.told[k] = 1; try { localStorage.setItem('uiuc.sky', Object.keys(this.told).join(',')); } catch { /* private mode */ } }

  // ------------------------------------------------------------------ what it looks like, made once, ready ahead
  make() {
    if (this.mesh) return; const g = this.g, mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0 }), (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * .2;'); });   // (light goes through a balloon)
    const geo = bunch(COLORS), gold = bunch(GOLD); this.mesh = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(i === 3 ? gold : geo, mat); m.name = 'sky-balloons'; m.visible = false; m.castShadow = false; m.userData.gold = i === 3; g.scene.add(m); return m; });
    this.V = birds(g, goose(), S.flock.n, 'sky-geese'); this.V.m.castShadow = false; this.V.m.material.color.setScalar(1.75); this.beats = Array.from({ length: S.flock.n }, () => ({ ph: random(), glide: 0, x: 0, y: 0, z: 0, up: 0, burst: 0 }));
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.075, 8, 40), fogify(new THREE.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: 0.9, depthWrite: false }))); this.ring.name = 'sky-place'; this.ring.visible = false; g.scene.add(this.ring);
    if (g.warmCompile) for (const o of [this.mesh[0], this.V.m, this.ring]) g.warmCompile(o).catch(() => {});
  }

  // ------------------------------------------------------------------ every frame (vx, vz: how you really moved)
  update(dt, vx, vz) {
    const w = this.way, P = this.g.player.pos, M = this.me; this.t += dt; M.x = P.x; M.y = P.y; M.z = P.z; M.vx = vx; M.vz = vz; M.suit = w === 'suit';
    if (this.loose.length) this.drift(dt);
    if (!w) { this.down = (this.down || 0) + dt; if (this.on && this.down > 3) this.end(); if (!this.on) return; } else this.down = 0;
    if (!this.on) { if (hypot(vx, vz) < 5) return; if (!this.mesh) this.make(); if ((this.wait -= dt) > 0 || (this.g.social && this.g.social.cardCur)) return; if (!this.deck.length) this.deck = ['trail', 'flock']; let k = this.deck.shift(); if (k === 'flock' && w === 'suit') k = 'trail'; this.start(k); return; }
    if (this.on === 'trail') this.trail(dt, M); else this.flock(dt, M);
  }
  start(k) {
    this.on = k; this.blind = 0; if (k === 'trail') this.r = new Trail(this.roof, this.me);
    else { this.r = new Flock(this.roof, this.me); for (const b of this.beats) b.up = 0; const s = this.T.snd; if (s) s.flock(0); }
  }
  end() {
    if (this.on === 'trail') { for (const o of this.r.list) this.letGo(o); } if (this.V) this.V.m.visible = false; if (this.ring) this.ring.visible = false; this.on = null; this.r = null; this.wait = S.rest[0] + random() * (S.rest[1] - S.rest[0]);
  }

  // ------------------------------------------------------------------ balloons
  trail(dt, M) {
    const R = this.r, ev = R.step(dt, M), X = this.g.fun.fx, s = this.T.snd; if (!R.n && R.list[0] && !ev && !this.lookout(dt, R.list[0], 260, 'Loose balloons', 'Fly through them.')) return;
    for (const o of R.missed.splice(0)) this.letGo(o);   // (flown past on the way to the next: up they go)
    if (ev === 'pop' || ev === 'gold') {
      this.did('trail');
      const o = R.got, gold = ev === 'gold', n = R.n; if (o.m) { o.m.visible = false; o.m.userData.o = null; o.m = null; }
      this.T.add('balloon', gold ? 'Golden Balloons' : `Balloons ${n} of ${S.trail.n}`, gold ? 260 : 50 + n * 15); if (s) s.burst(n, gold);
      // (they burst where you see it: carried along with you for a moment)
      const x = (o.x + M.x) / 2 + M.vx * 0.42, y = (o.y + M.y) / 2 + 0.6, z = (o.z + M.z) / 2 + M.vz * 0.42, F = this.T.fx;
      if (X) { X.confetti(x, y, z, gold ? 120 : 34); for (const c of gold ? ['#ffd84f', '#fff0b0'] : ['#ff7a45', '#6aa3ff', '#ffffff']) X.burst('spark', x, y, z, gold ? 16 : 8, { speed: 11, size: 0.5, life: 0.5, color: c }); if (gold && F) F.ring(x, y, z, 9, 0.6, '#ffd84f'); }
      if (gold) { this.g.fun.ui.callout('Golden balloons!', '#ffd25a'); this.g.fun.award(12, 'Balloon trail'); }
    }
    if (R.over) { this.end(); return; }
    for (const o of R.list) {
      if (!o.m) { o.m = this.mesh.find((m) => !m.userData.o && m.userData.gold === o.gold); if (!o.m) continue; o.m.userData.o = o; o.at = this.t; }
      const u = this.t - o.at, k = ease(u / 0.9), sw = this.t * 0.9 + o.i * 2; o.m.visible = true; o.m.position.set(o.x + sin(sw) * 0.4, o.y - 15 * (1 - k) + sin(sw * 1.3) * 0.35, o.z + cos(sw * 0.8) * 0.4); o.m.rotation.set(sin(sw * 0.9) * 0.09, o.i * 1.3 + this.t * 0.12, cos(sw) * 0.09); o.m.scale.setScalar((0.25 + 0.75 * k) * (o.gold ? 1.12 : 1) * (1 + 0.03 * sin(this.t * 3 + o.i)));
    }
  }
  // left alone, a bunch goes up and away
  letGo(o) { if (o.m) this.loose.push({ m: o.m, t: 0 }); }
  drift(dt) { this.loose = this.loose.filter((q) => { q.t += dt; q.m.position.y += dt * (2 + q.t * 4); q.m.scale.setScalar(max(0.001, 1 - q.t / 4)); if (q.t < 4) return true; q.m.visible = false; q.m.userData.o = null; return false; }); }

  // ------------------------------------------------------------------ geese
  flock(dt, M) {
    const R = this.r, F = S.flock, X = this.g.fun.fx, s = this.T.snd, ev = R.step(dt, M), V = this.V; if (R.st === 'fly' && !ev && !this.lookout(dt, R.place, 160, 'Wild geese', 'Fly into the ring and join their V.')) return;
    if (ev === 'in') { this.did('flock'); this.T.add('flock', 'Flying in Formation', 80); if (s) s.flock(1); if (this.T.fx) this.T.fx.ring(M.x + M.vx * 0.3, M.y + 0.6, M.z + M.vz * 0.3, 4, 0.5, '#ffd25a'); this.g.fun.ui.callout('In the flock!', '#ffd25a'); }
    else if (ev === 'step') { this.T.add('flock', `Flock ×${R.k + 1}`, 50 + R.k * 20); if (s) s.flock(R.k + 1); const b = this.beats[R.k % F.n]; b.burst = 1; if (X) X.burst('star', b.x, b.y + 0.4, b.z, 8, { speed: 3, size: 0.34, life: 0.5 }); }
    else if (ev === 'done') { this.T.add('flock', 'One of the Flock', 320); if (s) { s.honk(); s.win(); } this.g.fun.ui.callout('One of the flock!', '#ffd25a'); this.g.fun.award(15, 'Flew with the geese'); if (X) for (const b of this.beats) X.burst('star', b.x, b.y + 0.4, b.z, 7, { speed: 4, size: 0.36, life: 0.6 }); }
    if (R.over) { this.end(); return; }
    // each flies to its place a little late, on its own beat, and glides now and then
    const born = ease(this.r.t / 1.2), at = this.at || (this.at = {}); V.m.visible = true; V.uT.value += dt; V.uGlow.value = 0.04 + 1.1 * (this.g.env.night || 0);
    this.beats.forEach((b, i) => {
      R.slot(i, at); const w = this.t * 0.7 + b.ph * 6.3, out = R.st === 'off' ? R.up : 0, a = i ? (i % 2 ? -1 : 1) * R.side : 0; at.x += cos(R.yaw) * a * out * out * 0.9; at.z += sin(R.yaw) * a * out * out * 0.9; at.y += sin(w) * 0.22;
      if (!b.up) { b.x = at.x; b.y = at.y; b.z = at.z; b.up = 1; } const e = min(1, dt * (7 - i * 0.35)); b.x += (at.x - b.x) * e + sin(R.yaw) * R.v * dt * (1 - e); b.y += (at.y - b.y) * e; b.z += (at.z - b.z) * e - cos(R.yaw) * R.v * dt * (1 - e); b.burst = max(0, b.burst - dt * 1.4);
      _e.set(0.05 * sin(w), PI - R.yaw, a * 0.06 * sin(w * 1.3)); V.m.setMatrixAt(i, _m.compose(_p.set(b.x, b.y - 0.6, b.z), _q.setFromEuler(_e), _s.setScalar(1.8 * born * max(0, 1 - max(0, out - 4.5) / 1.5) * (1 + 0.15 * b.burst)))); V.aF.setXYZW(i, sin(w * 1.7 + 1) > 0.88 ? 0.4 : 1, b.ph, 0, 0);
    });
    V.m.instanceMatrix.needsUpdate = V.aF.needsUpdate = true;
    const q = this.ring, k = R.place; q.visible = R.st === 'fly'; if (q.visible) { q.position.set(k.x, k.y, k.z); q.rotation.set(0, -R.yaw, 0); q.scale.setScalar(born * (1 + 0.08 * sin(this.t * 6))); q.material.opacity = 0.65 + 0.3 * sin(this.t * 6); }
  }
}
