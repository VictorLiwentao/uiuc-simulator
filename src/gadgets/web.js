// Web lines and where they stick.
//   WebLine: a camera-facing ribbon from the wrist to its anchor that shoots out (a fast tip with a wave running down
//     the line), pulls taut while you hang on it, and snaps back and fades when you let go. It keeps a readable width
//     at any distance.
//   findAnchor: picks the swing point the way a good swinging game does: ahead of you (further at speed), above, a
//     little to one side (sides alternate for a rhythm), on a real wall or roof edge of the campus, or high in a big
//     tree where there are no buildings (the Quad's elms). Scored so the arc is long and the bottom clears the ground.
//     Above the rooftops (Champaign is low: half the buildings are under 13 m) it catches a roof corner or a treetop
//     AHEAD even when it's lower than you, if you will have fallen under it by the time you get there: the line stays
//     slack until then. Only the Boosted suit gets sky anchors (high and ahead, when nothing real is in reach).
//   findTarget: what the crosshair is on, for a point launch: the top edge of the wall you aim at, or the roof.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);

// the line is a twisted cord: strands across it, round in the light, soft at its edges
let _cord = null;
function cordTexture() {
  if (_cord) return _cord;
  const c = document.createElement('canvas'); c.width = 16; c.height = 32; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 16, 0); g.addColorStop(0, '#93a9c6'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.65, '#f4f8ff'); g.addColorStop(1, '#8198b8'); x.fillStyle = g; x.fillRect(0, 0, 16, 32);
  x.strokeStyle = 'rgba(80,102,140,0.55)'; x.lineWidth = 2.4; for (let y = -32; y < 64; y += 16) { x.beginPath(); x.moveTo(-2, y + 18); x.lineTo(18, y); x.stroke(); }
  _cord = new THREE.CanvasTexture(c); _cord.wrapT = THREE.RepeatWrapping; _cord.colorSpace = THREE.SRGBColorSpace; _cord.anisotropy = 4; return _cord;
}
export class WebLine {
  constructor(scene, n = 22) {
    this.n = n; this.P = new Float32Array(n * 2 * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    this.U = new Float32Array(n * 4); for (let i = 0; i < n; i++) this.U[i * 4 + 2] = 1; g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), map: cordTexture(), transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, fog: false, forceSinglePass: true });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 4; this.mesh.name = 'web-line';
    scene.add(this.mesh);
    this.gold = 0; this.S = new THREE.Vector3(); this.E = new THREE.Vector3(); this.state = 'off'; this.t = 0; this.p = 0; this.wave = 0; this.fade = 1; this.dur = 0.1;
    this.side = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.view = new THREE.Vector3(); this.pt = new THREE.Vector3();
  }
  shoot(from, to, speed = 240) { this.S.copy(from); this.E.copy(to); this.state = 'shoot'; this.t = 0; this.p = 0; this.wave = 0.35; this.fade = 1; this.dur = Math.max(0.05, from.distanceTo(to) / speed); this.mesh.visible = true; }
  // a miss: the line flies out and drops
  fizzle(from, dir, len = 30) { this.shoot(from, _a.copy(from).addScaledVector(dir, len)); this.state = 'miss'; }
  bend(to) { this.E.copy(to); }   // (round a building's edge: the rest of it is out of sight behind)
  release() { if (this.state === 'off') return; this.state = 'snap'; this.t = 0; }
  off() { this.state = 'off'; this.mesh.visible = false; }
  get attached() { return this.state === 'shoot' && this.p >= 1 || this.state === 'hold'; }
  // gold: letting go right now would be perfect (the line says so)
  update(dt, from, cam, time, gold = false) {
    if (this.state === 'off') return; this.gold += ((gold || (this.state === 'snap' && this.gold > 0.6) ? 1 : 0) - this.gold) * Math.min(1, dt * (gold ? 26 : 12)); this.mat.color.setRGB(1, 1 - 0.36 * this.gold, 1 - 0.93 * this.gold);
    this.t += dt;
    if (from) this.S.copy(from);
    let tip = this.p, slack = 0, startU = 0;
    if (this.state === 'shoot' || this.state === 'miss') {
      this.p = Math.min(1, this.t / this.dur); tip = this.p;
      if (this.p >= 1 && this.state === 'shoot') { this.state = 'hold'; this.t = 0; }
      if (this.state === 'miss' && this.p >= 1) { slack = Math.min(1, (this.t - this.dur) * 2.5) * 4; this.fade = Math.max(0, 1 - (this.t - this.dur) * 2.2); if (this.fade <= 0) { this.off(); return; } }
    } else if (this.state === 'hold') { tip = 1; }
    else if (this.state === 'snap') {   // the free end whips back toward the anchor and fades
      const u = Math.min(1, this.t / 0.22); startU = u * u; tip = 1; this.fade = 1 - u; slack = u * 1.5;
      if (u >= 1) { this.off(); return; }
    }
    this.wave *= Math.exp(-dt * 7);
    const n = this.n, P = this.P, cam0 = cam.position;
    this.dir.subVectors(this.E, this.S);
    const L = this.dir.length() || 1;
    for (let i = 0; i < n; i++) {
      const u = startU + (tip - startU) * i / (n - 1);
      const pt = this.pt.copy(this.S).addScaledVector(this.dir, u);
      // a travelling wave (shooting), sag (slack), a faint hum while taut
      const w = this.wave * Math.sin(u * 18 - time * 40) * Math.sin(Math.PI * Math.min(1, u / Math.max(tip, 1e-3))) * Math.min(1, L / 8);
      _c.crossVectors(this.dir, UP); if (_c.lengthSq() < 1e-6) _c.set(1, 0, 0); _c.normalize();
      pt.addScaledVector(_c, w); pt.y -= slack * Math.sin(Math.PI * u) + (this.state === 'hold' ? 0.004 * Math.sin(time * 90 + u * 30) : 0);
      // ribbon: perpendicular to the line and the view, width growing with distance so it never vanishes
      this.view.subVectors(cam0, pt); const dist = this.view.length();
      this.side.crossVectors(this.dir, this.view); const sl = this.side.length() || 1;
      const width = Math.max(0.015, dist * 0.0019) * (1 + 0.9 * this.gold) * (0.85 + 0.3 * (1 - u));
      this.side.multiplyScalar(width / sl); this.U[i * 4 + 1] = this.U[i * 4 + 3] = u * L / Math.max(0.16, dist * 0.02);
      P[i * 6] = pt.x + this.side.x; P[i * 6 + 1] = pt.y + this.side.y; P[i * 6 + 2] = pt.z + this.side.z;
      P[i * 6 + 3] = pt.x - this.side.x; P[i * 6 + 4] = pt.y - this.side.y; P[i * 6 + 5] = pt.z - this.side.z;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.uv.needsUpdate = true;
    this.mat.opacity = 0.95 * this.fade;
  }
}

// trees tall enough to swing from, near a point
export function treesNear(trees, x, z, r, out) {
  out.length = 0; if (!trees || !trees.grid) return out;
  const c = trees.cell;
  for (let gx = Math.floor((x - r) / c); gx <= Math.floor((x + r) / c); gx++)
    for (let gz = Math.floor((z - r) / c); gz <= Math.floor((z + r) / c); gz++) {
      const a = trees.grid.get(gx + ',' + gz); if (!a) continue;
      for (const i of a) if (trees.h[i] >= 8 && (trees.x[i] - x) ** 2 + (trees.z[i] - z) ** 2 < r * r) out.push(i);
    }
  return out;
}
const _trees = [];

// com: body centre; vel: velocity; fwd: camera forward (used when slow); side: preferred side (+1 right, -1 left)
export function findAnchor(sky, trees, com, vel, fwd, wish, side, ground = 0, boost = false) {
  const sp = Math.hypot(vel.x, vel.z);
  const h = sp > 4 ? _d.set(vel.x, 0, vel.z).normalize() : _d.set(fwd.x, 0, fwd.z).normalize();
  if (sp > 4 && wish) { h.x += wish.x * 0.7; h.z += wish.z * 0.7; if (h.lengthSq() > 0.05) h.normalize(); else h.set(wish.x, 0, wish.z).normalize(); }   // (where you steer counts too)
  if (h.lengthSq() < 0.5) h.set(0, 0, -1);
  const right = _e.set(-h.z, 0, h.x);
  const f0 = Math.min(26, Math.max(9, 8 + sp * 0.45));
  const best = { s: 1e9, p: new THREE.Vector3(), n: new THREE.Vector3(), kind: '', L: 0, side: side };
  const consider = (p, n, kind, wide) => {
    _a.subVectors(p, com); const L = _a.length();
    if (L < 6 || L > (wide ? 78 : 58)) return;
    const up = p.y - com.y; if (up < 3.5 || up / L < (wide ? 0.26 : 0.33)) return;
    const f = _a.x * h.x + _a.z * h.z, lat = _a.x * right.x + _a.z * right.z;
    if (f < 1.5) return;
    const bottom = p.y - L;                                // the lowest point of the arc, before any reeling in
    let s = Math.abs(f - f0) + Math.abs(up - (12 + sp * 0.15)) * 0.45 + Math.abs(lat - side * 5) * 0.3;
    if (bottom < ground + 1.2) s += (ground + 1.2 - bottom) * 0.25;
    if (kind === 'tree') s += 3.5;
    if (kind === 'wall') s += 7 * Math.max(0, -(n.x * h.x + n.z * h.z) - 0.55) * (Math.abs(lat) < 7 ? 1 : 0.4);   // (a wall you'd fly straight into: rather one beside the way)
    if (wide) s += 10;
    if (s < best.s) { best.s = s; best.p.copy(p); best.n.copy(n); best.kind = kind; best.L = L; best.side = lat >= 0 ? 1 : -1; }
  };
  const hit = {};
  const cast = (fm, o, u, wide) => {
    const tx = com.x + h.x * f0 * fm + right.x * o * side, ty = com.y + u, tz = com.z + h.z * f0 * fm + right.z * o * side;
    _b.set(tx - com.x, ty - com.y, tz - com.z); const len = _b.length(); _b.divideScalar(len);
    const r = sky.ray(com, _b, Math.min(wide ? 80 : 60, len * 1.6), hit);
    if (r) consider(r.p, r.n, r.n.y > 0.5 ? 'roof' : 'wall', wide);
  };
  for (const fm of [0.7, 1, 1.35]) for (const o of [5, 2, 10, -5, -2, -10]) for (const u of [10, 15, 22]) cast(fm, o, u, false);
  // tree crowns where no building is in reach
  if (best.s > 8) {
    for (const i of treesNear(trees, com.x + h.x * f0, com.z + h.z * f0, 34, _trees)) {
      const p = _c.set(trees.x[i], trees.h[i] * 0.8, trees.z[i]);
      _b.subVectors(p, com); const len = _b.length(); _b.divideScalar(len);
      if (sky.ray(com, _b, len - 0.5, hit)) continue;            // a building in the way
      consider(p, DOWN, 'tree', false);
    }
  }
  // open ground: look further out and wider for anything at all
  if (best.s > 1e8) {
    for (const fm of [1.8, 2.6, 3.4]) for (const o of [14, 24, -14, -24, 0]) for (const u of [16, 26, 36]) cast(fm, o, u, true);
    if (best.s > 1e8) for (const i of treesNear(trees, com.x + h.x * f0 * 1.6, com.z + h.z * f0 * 1.6, 44, _trees)) {
      const p = _c.set(trees.x[i], trees.h[i] * 0.8, trees.z[i]);
      _b.subVectors(p, com); const len = _b.length(); _b.divideScalar(len);
      if (sky.ray(com, _b, len - 0.5, hit)) continue;
      consider(p, DOWN, 'tree', true);
    }
  }
  // high over low roofs, or nothing good above: catch a real roof corner or treetop ahead, even below you
  if (best.s > 6) {
    const floor = sky.floor(com.x + h.x * f0, com.z + h.z * f0, com.y, 0)[0];
    const cx = com.x + h.x * f0 * 1.3, cz = com.z + h.z * f0 * 1.3, f1 = f0 * 1.3;
    const catchAt = (p, kind) => {
      _a.subVectors(p, com); const L = _a.length();
      if (L < 8 || L > 62 || p.y < floor + 6 || p.y < com.y - 24) return;
      const f = _a.x * h.x + _a.z * h.z, lat = _a.x * right.x + _a.z * right.z;
      if (f < 6 || f > 55 || Math.abs(lat) > 32) return;
      const tf = f / Math.max(9, sp), fall = com.y + vel.y * tf - 12 * tf * tf;   // (how high you will be when you get there)
      if (Math.max(floor + 1.7, fall) > p.y - 3) return;
      let s = 6 + Math.abs(f - f1) * 0.5 + Math.max(0, com.y - p.y) * 0.35 + Math.abs(lat - side * 6) * 0.25 + (kind === 'tree' ? 2 : 0);
      if (s >= best.s) return;
      _b.copy(_a).divideScalar(L);
      if (sky.ray(com, _b, L - 0.6, hit)) return;                 // something in the way
      best.s = s; best.p.copy(p); best.n.copy(kind === 'tree' ? DOWN : UP); best.kind = kind; best.L = L; best.side = lat >= 0 ? 1 : -1;
    };
    const blocks = sky.near(cx, cz, 30).slice();
    for (const b of blocks) {
      if (b.h < floor + 6) continue;
      const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, o = b.outer, st = Math.max(1, Math.floor(o.length / 24));
      for (let i = 0; i < o.length; i += st) {
        const [x, z] = o[i], dx = x - mx, dz = z - mz, dl = Math.hypot(dx, dz) || 1;
        const t = b.hf ? sky.topAt(b, x - dx / dl * 0.9, z - dz / dl * 0.9) : b.h;   // the roof just inside that corner
        if (t < floor + 6) continue;
        catchAt(_c.set(x + dx / dl * 0.3, t + 0.1, z + dz / dl * 0.3), 'edge');   // just outside the corner, at the roofline
      }
    }
    for (const i of treesNear(trees, cx, cz, 34, _trees)) catchAt(_c.set(trees.x[i], trees.h[i] * 0.85, trees.z[i]), 'tree');
  }
  if (best.s < 1e8) return best;
  if (!boost) return null;
  // Boosted: nothing in reach, but you're among buildings or trees (high over low rooftops, crossing a lawn): a sky anchor
  // ahead and above, so a chain of swings never just stops. Out in empty country there is none.
  const top = Math.min(ground + 44, Math.max(ground + 20, com.y + 13));   // a ceiling: ~40 m up you fall back into range
  if (top - com.y > 6 && (sky.near(com.x, com.z, 45).length || treesNear(trees, com.x, com.z, 55, _trees).length)) {
    const f = f0 * 1.15, up = top - com.y;
    for (const o of [4, -4, 14, -14]) {   // (nothing between you and it, and nothing just beyond the swing)
      best.p.set(com.x + h.x * f + right.x * side * o, com.y + up, com.z + h.z * f + right.z * side * o);
      _b.subVectors(best.p, com); best.L = _b.length(); if (sky.ray(com, _b.divideScalar(best.L), best.L, hit)) continue;
      best.n.copy(DOWN); best.kind = 'sky'; best.side = o > 0 ? side : -side; best.s = 50;
      return best;
    }
  }
  return null;
}

// the crosshair's target for a point launch: from the camera through the screen centre
export function findTarget(sky, cam, com, maxD = 75) {
  const d = _d; cam.getWorldDirection(d);
  const hit = sky.ray(cam.position, d, maxD + cam.position.distanceTo(com));
  if (!hit) return null;
  const p = hit.p.clone(), n = hit.n.clone();
  const top = hit.top;
  if (n.y > 0.5) { p.y = top; }                               // a roof: land there
  else {                                                      // a wall: go to the top edge above where you aimed
    if (top - p.y > 40) return null;
    p.y = top; p.addScaledVector(n, -0.6);                    // just over the parapet, onto the roof
    if (hit.b.hf) p.y = Math.max(top, sky.topAt(hit.b, p.x, p.z));
  }
  if (p.distanceTo(com) > maxD || p.y < com.y - 30) return null;
  return { p, n, b: hit.b, wall: n.y < 0.5, edge: hit.p.clone().setY(top).addScaledVector(n, 0.35) };
}
