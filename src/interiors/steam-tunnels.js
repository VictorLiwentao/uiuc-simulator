// The steam tunnels under the Main Quad: a secret level.
//
// Campus has been heated from a central plant through utility tunnels since the 1930s (one stretch was dug near the
// Observatory and Freer Gym in 1934); facilities staff put the network at about nine miles. Inside: insulated steam
// mains and bare condensate returns on brackets, 200-400 °F pipes, bare bulbs, sump pumps, damp and heat. They are
// strictly off-limits (the only legitimate visits were supervised tours). Student folklore fills in the rest: a Quad
// network everybody once used as a winter shortcut between buildings, now sealed; the tunnel between the Undergrad
// Library and the Main Library; a hand-drawn tunnel map passed down between students; and something that lives down
// there that nobody quite sees (generations of students have called it the Wumpus).
//
// The level follows the surface: the interior's local frame is the world shifted to the secret hatch on the Quad
// (door 0, under the trees on the west side), so the tunnels run under the real walks and come up beside real
// buildings. A trunk under the Quad's west walk runs from the Illini Union to the Undergrad Library / Main Library
// tunnel, with spurs up to ladders at Altgeld Hall, the Union, Lincoln Hall and Foellinger Auditorium:
//   - the Union run (1960s concrete), the Quad junction (the hatch's shaft, valves, a workbench), the Quad run, the
//     Foellinger junction (a reducing station), the 1934 brick run (wet, leaking, one valve that blows), the
//     library run, and the clean, painted UGL - Main Library tunnel with its book conveyor, out by the stairs;
//   - two old dark side passages (toward Noyes Lab, collapsed; toward the Observatory, to a den), where the Wumpus
//     is glimpsed (three sightings; its den is the 'wumpus' secret), and a dead end under Gregory Hall where the
//     hand-drawn map is tucked behind a pipe (it turns the minimap, dead underground, into the map).
//
// Lighting is baked: every bulb lights the vertices it can see (a ray through the plan), written into the vertex
// colours and drawn as emission (the materials ignore ambient light); a few real point lights follow the bulbs
// nearest the player, so the player and the pipes' highlights are lit by the bulbs actually there. Steam, the flicker
// of a failing bulb, the moving book trays and the Wumpus are their own small meshes.
import * as THREE from 'three';
import { fogify, U } from '../env.js';
import { mergeGeometries } from './kit.js';

const OX = -30, OZ = -40;                       // the Quad hatch: the interior's origin (local = world - this)
const SP = (x, z, yaw) => [x - OX, z - OZ, Math.PI - yaw];   // a spawn ('local' of a door): where you land, facing
const E = Math.PI / 2, W = -Math.PI / 2;

// ---------------------------------------------------------------------------------------------- the plan (world m)
// styles: 1 concrete run, 2 the Quad junction, 3 Foellinger junction, 4 brick (1934), 5 old dark passage, 6 library
const STY = [null,
  { h: 2.6, wall: 'conc', ceil: 'conc', floor: 'floor', bands: [[0, 0.95, '#b0a99b'], [0.95, 9, '#c0b9aa']], cc: '#938d81', fc: '#a59f93' },
  { h: 3.4, wall: 'conc', ceil: 'conc', floor: 'floor', bands: [[0, 1.25, '#87856a'], [1.25, 1.3, '#5d5c49'], [1.3, 9, '#c4bdab']], cc: '#8d887d', fc: '#a29c90' },
  { h: 3.0, wall: 'conc', ceil: 'conc', floor: 'floor', bands: [[0, 1.25, '#87856a'], [1.25, 1.3, '#5d5c49'], [1.3, 9, '#c4bdab']], cc: '#8d887d', fc: '#a29c90' },
  { h: 2.35, wall: 'brick', ceil: 'conc', floor: 'wet', bands: [[0, 0.95, '#9c8f82'], [0.95, 9, '#bcb0a2']], cc: '#6e6961', fc: '#8b867c' },
  { h: 2.3, wall: 'brick', ceil: 'conc', floor: 'wet', bands: [[0, 0.95, '#7c7166'], [0.95, 9, '#958879']], cc: '#58544e', fc: '#756f67' },
  { h: 2.7, wall: 'block', ceil: 'paint', floor: 'tile', bands: [[0, 1.1, '#6d8a70'], [1.1, 1.16, '#3c5241'], [1.16, 9, '#e7e0ce']], cc: '#dad6cb', fc: '#c9c2b1' },
];
const OVH = [0, 6.0, 5.6];                       // overlays: 1 a ladder shaft (up to the hatch), 2 a library stairwell
const RECTS = [
  { id: 'n1', r: [-34.5, -200, -32, -46], s: 1, loc: 'the Union run' },
  { id: 'alt', r: [-64, -197, -34.5, -195], s: 1, loc: 'under Altgeld Hall' },
  { id: 'uni', r: [-45, -159, -34.5, -157], s: 1, loc: 'under the Illini Union' },
  { id: 'q', r: [-37, -46, -29, -34], s: 2, loc: 'the Quad junction' },
  { id: 'n2', r: [-34.5, -34, -32, 110], s: 1, loc: 'under the Quad' },
  { id: 'w1', r: [-32, 19, 8, 21], s: 5, loc: 'somewhere dark' },
  { id: 'lin', r: [-46, 87, -34.5, 89], s: 1, loc: 'under Lincoln Hall' },
  { id: 'f', r: [-36, 110, -29, 118], s: 3, loc: 'the Foellinger junction' },
  { id: 'foe', r: [-29, 112, -7, 114], s: 1, loc: 'under Foellinger' },
  { id: 'b', r: [-34.5, 118, -32, 250], s: 4, loc: 'the 1934 brick run' },
  { id: 'map', r: [-42, 190, -34.5, 192], s: 4, loc: 'under Gregory Hall' },
  { id: 'lair', r: [-32, 233, 6, 235], s: 5, loc: 'somewhere dark' },
  { id: 'den', r: [6, 230, 13, 238], s: 5, loc: 'somewhere very dark' },
  { id: 's', r: [-34.5, 250, -32, 284.5], s: 1, loc: 'the library run' },
  { id: 'lib', r: [-88, 284.5, -20, 288], s: 6, loc: 'UGL - Main Library tunnel' },
];
// ladder shafts (2 x 2 m, up 6 m to a hatch) and the library stairs; door = the meta door they lead out by
const SHAFTS = [
  { door: 0, r: [-31, -41, -29, -39], ladder: [-29, -40, -1, 0], mh: 'MH-3 · QUAD', to: 'Climb up to the Quad' },
  { door: 1, r: [-45, -159, -43, -157], ladder: [-44.9, -158, 1, 0], mh: 'MH-7 · UNION', to: 'Climb up by the Illini Union' },
  { door: 2, r: [-64, -197, -62, -195], ladder: [-63.9, -196, 1, 0], mh: 'MH-9 · ALTGELD', to: 'Climb up by Altgeld Hall' },
  { door: 3, r: [-46, 87, -44, 89], ladder: [-45.9, 88, 1, 0], mh: 'MH-12 · LINCOLN', to: 'Climb up by Lincoln Hall' },
  { door: 4, r: [-9, 112, -7, 114], ladder: [-7.1, 113, -1, 0], mh: 'MH-15 · FOELLINGER', to: 'Climb up by Foellinger Auditorium' },
];
const STAIRS = [
  { door: 5, r: [-23.5, 284.5, -20, 288], dir: 1, name: 'UNDERGRADUATE LIBRARY', short: 'UGL', to: 'Take the stairs up to the Undergrad Library' },
  { door: 6, r: [-88, 284.5, -84.5, 288], dir: -1, name: 'MAIN LIBRARY', short: 'MAIN LIBRARY', to: 'Take the stairs up to the Main Library' },
];

const found = (f) => !!f.tunnels;
export const meta = {
  id: 'tunnels', name: 'Steam tunnels', world: true,
  doors: [
    { at: [-30, -40], n: [0, -1], label: 'Lift the steam-tunnel hatch', local: SP(-30.35, -40, W), wait: 'Climbing down…', hint: 'Hot, dark and strictly off-limits. Any ladder takes you back up.' },
    { at: [-44, -158], n: [0, 1], label: 'Climb down into the steam tunnels', when: found, local: SP(-43.5, -158, E), wait: 'Climbing down…', hint: 'Back under the Union.' },
    { at: [-63, -196], n: [1, 0], label: 'Climb down into the steam tunnels', when: found, local: SP(-62.5, -196, E), wait: 'Climbing down…', hint: 'Back under Altgeld.' },
    { at: [-45, 88], n: [1, 0], label: 'Climb down into the steam tunnels', when: found, local: SP(-44.5, 88, E), wait: 'Climbing down…', hint: 'Back under Lincoln Hall.' },
    { at: [-8, 113], n: [0, -1], label: 'Climb down into the steam tunnels', when: found, local: SP(-8.5, 113, W), wait: 'Climbing down…', hint: 'Back under Foellinger.' },
    { at: [-18.5, 290], n: [1, 0], stair: true, label: 'Take the stairs down to the tunnels', when: found, local: SP(-25.3, 286.25, W), wait: 'Heading down…', hint: 'The UGL - Main Library tunnel.' },
    { at: [-82, 280], n: [1, 0], stair: true, label: 'Take the stairs down to the tunnels', when: found, local: SP(-82.7, 286.25, E), wait: 'Heading down…', hint: 'The UGL - Main Library tunnel.' },
  ],
};

// ---------------------------------------------------------------------------------------------- the grid
const CS = 0.5, GX0 = -100, GZ0 = -206, NX = 240, NZ = 1004;
let GRID = null;
function grid() {
  if (GRID) return GRID;
  const bs = new Uint8Array(NX * NZ), ov = new Uint8Array(NX * NZ);
  const paint = (a, [x0, z0, x1, z1], v) => {
    const i0 = Math.round((x0 - GX0) / CS), i1 = Math.round((x1 - GX0) / CS), k0 = Math.round((z0 - GZ0) / CS), k1 = Math.round((z1 - GZ0) / CS);
    for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) a[k * NX + i] = v;
  };
  for (const R of RECTS) paint(bs, R.r, R.s);
  for (const S of SHAFTS) paint(ov, S.r, 1);
  for (const S of STAIRS) paint(ov, S.r, 2);
  const at = (x, z) => { const i = Math.floor((x - GX0) / CS), k = Math.floor((z - GZ0) / CS); return i < 0 || k < 0 || i >= NX || k >= NZ ? 0 : bs[k * NX + i]; };
  GRID = { bs, ov, at, open: (x, z) => at(x, z) > 0 };
  return GRID;
}
const rectAt = (x, z) => RECTS.find(R => x >= R.r[0] && x <= R.r[2] && z >= R.r[1] && z <= R.r[3]);

// ---------------------------------------------------------------------------------------------- textures
let TX = null;
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
function canvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function grain(g, w, h, amp, r) {
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
function blotches(g, w, h, n, r, col, a0, a1, s0, s1) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = s0 + r() * (s1 - s0);
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, col.replace('A', (a0 + r() * (a1 - a0)).toFixed(3))); gr.addColorStop(1, col.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s);
    for (const [dx, dy] of [[w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); g.restore(); }   // wrap
  }
}
function textures() {
  if (TX) return TX;
  const r = rng(1934);
  TX = {
    // board-formed concrete: form lines, tie holes, water streaks (2.4 m)
    conc: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#c4c0b8'; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 40, r, 'rgba(120,110,95,A)', 0.04, 0.12, 20, 90);
      blotches(g, w, h, 20, r, 'rgba(235,232,225,A)', 0.05, 0.12, 15, 60);
      for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(60,55,48,0.10)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, y + 2, w, 1); }
      for (let x = 40; x < w; x += 128) for (let y = 32; y < h; y += 128) { g.fillStyle = 'rgba(40,36,30,0.45)'; g.beginPath(); g.arc(x, y, 3.2, 0, 6.3); g.fill(); g.fillStyle = 'rgba(120,80,50,0.12)'; g.fillRect(x - 2, y + 3, 4, 26 + r() * 40); }
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h * 0.6, L = 60 + r() * 260, wd = 4 + r() * 18; const gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, 'rgba(90,72,52,0.16)'); gr.addColorStop(1, 'rgba(90,72,52,0)'); g.fillStyle = gr; g.fillRect(x, y, wd, L); }
      grain(g, w, h, 18, r);
    }),
    // old red brick in running bond, sooty and salted (1.6 m)
    brick: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#8f877b'; g.fillRect(0, 0, w, h);
      const bw = 64, bh = 512 / 21, pal = ['#8a4a36', '#97533b', '#7d4330', '#a05c42', '#6e3b2c', '#8f5039', '#7a4634'];
      for (let row = 0; row < 21; row++) {
        const y = row * bh, off = row % 2 ? bw / 2 : 0;
        for (let x = -bw; x < w + bw; x += bw) {
          g.fillStyle = pal[Math.floor(r() * pal.length)]; g.fillRect(x + off + 1.5, y + 1.5, bw - 3, bh - 3);
          g.fillStyle = `rgba(0,0,0,${(r() * 0.18).toFixed(3)})`; g.fillRect(x + off + 1.5, y + 1.5, bw - 3, bh - 3);
        }
      }
      blotches(g, w, h, 30, r, 'rgba(30,24,20,A)', 0.08, 0.22, 20, 80);
      blotches(g, w, h, 14, r, 'rgba(235,230,215,A)', 0.08, 0.2, 10, 50);
      grain(g, w, h, 22, r);
    }),
    // painted cinder block (1.6 m)
    block: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const y = row * 64, off = row % 2 ? 64 : 0;
        g.fillStyle = 'rgba(70,65,55,0.28)'; g.fillRect(0, y, w, 3);
        for (let x = off; x < w + 128; x += 128) g.fillRect(x % w, y, 3, 64);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y + 3, w, 1);
      }
      blotches(g, w, h, 20, r, 'rgba(120,110,90,A)', 0.03, 0.07, 20, 70);
      grain(g, w, h, 12, r);
    }),
    // floor concrete: joints, cracks, oil and water stains (3 m)
    floor: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#b9b4aa'; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 40, r, 'rgba(70,62,52,A)', 0.05, 0.16, 15, 80);
      blotches(g, w, h, 8, r, 'rgba(25,22,20,A)', 0.12, 0.3, 10, 30);
      g.strokeStyle = 'rgba(40,36,32,0.35)'; g.lineWidth = 2;
      for (const y of [0, 256]) { g.beginPath(); g.moveTo(0, y + 1); g.lineTo(w, y + 1); g.stroke(); }
      for (const x of [0, 256]) { g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, h); g.stroke(); }
      g.strokeStyle = 'rgba(40,36,32,0.4)'; g.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 30; y += (r() - 0.3) * 22; g.lineTo(x, y); } g.stroke(); }
      grain(g, w, h, 16, r);
    }),
  };
  return TX;
}
// the hatch's diamond plate (outside)
let DIAMOND = null;
function diamond() {
  return DIAMOND || (DIAMOND = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#9a9ca0'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w + 16; x += 16) {
      g.save(); g.translate(x, y); g.rotate((y / 16) % 2 ? 0.8 : -0.8);
      g.fillStyle = '#c3c5c8'; g.fillRect(-5, -1.6, 10, 3.2); g.fillStyle = '#6d6f73'; g.fillRect(-5, 1.6, 10, 1); g.restore();
    }
    const r = rng(7); grain(g, w, h, 16, r);
    blotches(g, w, h, 10, r, 'rgba(110,70,40,A)', 0.1, 0.3, 6, 22);
  }));
}

// ---------------------------------------------------------------------------------------------- geometry helpers
const _c = new THREE.Color();
// a tube along a -> b (local), r, indexed straight into a kit bucket; stations every step metres
function tube(ik, m, a, b, r, color, seg = 10, step = 1.5) {
  const B = ik.material(m), base = B.count, C = _c.set(color);
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-3) return; d.divideScalar(L);
  const u = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const v1 = new THREE.Vector3().crossVectors(d, u).normalize(), v2 = new THREE.Vector3().crossVectors(d, v1).normalize();
  const n = Math.max(1, Math.ceil(L / step)), circ = 2 * Math.PI * r;
  for (let s = 0; s <= n; s++) {
    const t = L * s / n, px = a[0] + d.x * t, py = a[1] + d.y * t, pz = a[2] + d.z * t;
    for (let j = 0; j <= seg; j++) {
      const th = j / seg * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      const nx = v1.x * cs + v2.x * sn, ny = v1.y * cs + v2.y * sn, nz = v1.z * cs + v2.z * sn;
      B.p.push(px + nx * r, py + ny * r, pz + nz * r); B.n.push(nx, ny, nz); B.u.push(j / seg * circ, t); B.c.push(C.r, C.g, C.b);
    }
  }
  for (let s = 0; s < n; s++) for (let j = 0; j < seg; j++) {
    const i0 = base + s * (seg + 1) + j, i1 = i0 + seg + 1;
    B.i.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1);
  }
  ik.bounds.expandByPoint(new THREE.Vector3(...a)); ik.bounds.expandByPoint(new THREE.Vector3(...b));
}
// a disc (flange face / cap) at c facing n
function disc(ik, m, c, n, r, color, seg = 12) {
  const B = ik.material(m), base = B.count, C = _c.set(color), N = new THREE.Vector3(...n).normalize();
  const u = Math.abs(N.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const v1 = new THREE.Vector3().crossVectors(N, u).normalize(), v2 = new THREE.Vector3().crossVectors(N, v1).normalize();
  B.p.push(c[0], c[1], c[2]); B.n.push(N.x, N.y, N.z); B.u.push(0, 0); B.c.push(C.r, C.g, C.b);
  for (let j = 0; j <= seg; j++) {
    const th = j / seg * Math.PI * 2, x = Math.cos(th) * r, y = Math.sin(th) * r;
    B.p.push(c[0] + v1.x * x + v2.x * y, c[1] + v1.y * x + v2.y * y, c[2] + v1.z * x + v2.z * y); B.n.push(N.x, N.y, N.z); B.u.push(x, y); B.c.push(C.r, C.g, C.b);
  }
  for (let j = 0; j < seg; j++) B.i.push(base, base + 1 + j, base + 2 + j);
}
// three.js geometry, indexed, into a bucket (no un-indexing)
function addGeo(ik, m, g, x, y, z, color, o = {}) {
  if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
  if (o.scale) g.scale(...o.scale);
  g.translate(x, y, z);
  const B = ik.material(m), base = B.count, C = _c.set(color), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { B.p.push(P.getX(i), P.getY(i), P.getZ(i)); B.n.push(N.getX(i), N.getY(i), N.getZ(i)); B.u.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0); B.c.push(C.r, C.g, C.b); }
  if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) B.i.push(base + i);
  g.computeBoundingBox(); ik.bounds.union(g.boundingBox);
  g.dispose();
}

// ---------------------------------------------------------------------------------------------- light
const AMB = [0.022, 0.018, 0.015];
const TUNG = [1.0, 0.64, 0.34], FLUO = [0.86, 0.95, 1.0], DAY = [0.72, 0.82, 1.0];
function lighter(lights) {
  const G = grid(), C = 10, H = new Map();
  for (const L of lights) { if (!L.I) continue; L.R2 = L.R * L.R; L.r02 = L.r0 * L.r0; const k = Math.floor(L.x / C) * 4096 + Math.floor(L.z / C); let a = H.get(k); if (!a) H.set(k, a = []); a.push(L); }
  const los = (ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.35);
    for (let s = 1; s < n; s++) { const t = s / n; if (!G.at(ax + dx * t, az + dz * t)) return false; }
    return true;
  };
  return (x, y, z, nx, ny, nz, out, skip) => {
    let r = AMB[0], g = AMB[1], b = AMB[2];
    const cx = Math.floor(x / C), cz = Math.floor(z / C), ox = x + nx * 0.12, oz = z + nz * 0.12;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = H.get((cx + i) * 4096 + cz + j); if (!a) continue;
      for (let q = 0; q < a.length; q++) {
        const L = a[q]; if (L === skip) continue;
        const dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > L.R2) continue;
        const d = Math.sqrt(d2) || 1e-3;
        const lam = 0.3 + 0.7 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d);
        const k = L.I * lam / (1 + d2 / L.r02) * Math.min(1, (L.R - d) / (L.R * 0.4));
        if (k < 0.003) continue;
        if (!los(ox, oz, L.x, L.z)) continue;
        r += L.c[0] * k; g += L.c[1] * k; b += L.c[2] * k;
      }
    }
    out[0] = r; out[1] = g; out[2] = b; return out;
  };
}
// kit materials: draw the baked vertex light as emission; the bulbs nearest you (real lights) add a little more
// diffuse and their highlights; no ambient (that's for the player)
const BK = { uDirK: { value: 0.35 } };
function bakeMat(m) {
  if (m.userData.tunnel) return; m.userData.tunnel = true;
  const prev = m.__tObc;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uDirK = BK.uDirK;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDirK;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directDiffuse *= uDirK;\n\treflectedLight.indirectDiffuse *= 0.0;');
  };
  m.customProgramCacheKey = () => 'tunnel-bake:' + (prev ? 'p' + String(prev).length : '0');
}

// ---------------------------------------------------------------------------------------------- fonts
const STENCIL = '"Arial Black", "Helvetica Neue", Impact, sans-serif';
const MARKER = '"Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive';
const CHALK = '"Chalkduster", "Bradley Hand", "Segoe Print", cursive';
const HAND = '"Bradley Hand", "Segoe Print", "Marker Felt", "Comic Sans MS", cursive';
// an arrow toward t, for a sign on a wall facing n (as the reader standing in front of it sees it)
function arrowTo(nx, nz, tx, tz) {
  const R = tx * nz - tz * nx, F = -(tx * nx + tz * nz);
  return Math.abs(F) > Math.abs(R) * 1.5 ? (F > 0 ? '↑' : '↓') : (R > 0 ? '→' : '←');
}

// ============================================================================================== build
export function build(ik, ctx) {
  const g = ctx.game, I = ctx.interiors, flags = ctx.flags, G = grid(), T = textures();
  const q = g.quality && g.quality.key;
  ik.ambient = { sky: '#ffd2a0', ground: '#2e241b', k: 0.2, env: 0 };   // no room reflections: wet floors would glow
  ik.keyK = 0; ik.exposure = 1.05; ik.range = 420;
  ik.fog = new THREE.Fog('#100c09', 6, q === 'low' ? 44 : 60);
  ik.underground = true; ik.stepKind = 'tunnel';
  ik.locLabel = (x, z) => { const R = rectAt(x, z); return 'Steam tunnels · ' + (R ? R.loc : 'underground'); };
  const L3 = (x, y, z) => [x - OX, y, z - OZ];
  const M = {
    conc: { map: T.conc, tile: 2.4, rough: 0.92 }, floor: { map: T.floor, tile: 3, rough: 0.78 }, wet: { map: T.floor, tile: 3, rough: 0.3 },
    brick: { map: T.brick, tile: 1.6, rough: 0.9 }, block: { map: T.block, tile: 1.6, rough: 0.8 }, tile: 'tile', paint: { rough: 0.7 },
    jacket: { rough: 0.82 }, rust: { rough: 0.6, metal: 0.35 }, steel: 'steel', metal: 'metal', dark: { rough: 1 }, wood: 'wood', glow: 'glow', glass: { rough: 0.2, metal: 0.1 },
  };
  const lights = [];                                     // baked: { x, y, z (world), I, c, r0, R }
  const bulb = (x, y, z, o = {}) => { const L = { x, y, z, I: o.I ?? 2.3, c: o.c || TUNG, r0: o.r0 ?? 1.15, R: o.R ?? 9.5, kind: o.kind || 'bulb', flick: o.flick, dead: o.dead }; lights.push(L); return L; };

  // ------------------------------------------------------------------ shell: floors, ceilings, walls (from the grid)
  const { bs, ov } = G;
  const inside = (i, k) => i >= 0 && k >= 0 && i < NX && k < NZ && bs[k * NX + i] > 0;
  const hAt = (i, k) => { const o = ov[k * NX + i]; return o ? OVH[o] : STY[bs[k * NX + i]].h; };
  const X0 = (i) => GX0 + i * CS, Z0 = (k) => GZ0 + k * CS;
  // floors and ceilings: 1 m squares where four cells agree, else per cell
  const ceilOf = (i, k) => { const o = ov[k * NX + i], s = STY[bs[k * NX + i]]; return o === 1 ? ['steel', '#55595e'] : o === 2 ? ['paint', '#d6d2c6'] : [M[s.ceil] === M.paint ? 'paint' : s.ceil, s.cc]; };
  for (let k = 0; k < NZ; k += 2) for (let i = 0; i < NX; i += 2) {
    const c = [[i, k], [i + 1, k], [i, k + 1], [i + 1, k + 1]].filter(([a, b]) => inside(a, b));
    if (!c.length) continue;
    const key = (a, b) => bs[b * NX + a] + ':' + ov[b * NX + a];
    const one = c.length === 4 && c.every(([a, b]) => key(a, b) === key(i, k));
    const cells = one ? [[i, k, 2]] : c.map(([a, b]) => [a, b, 1]);
    for (const [a, b, n] of cells) {
      const s = STY[bs[b * NX + a]], x0 = X0(a) - OX, z0 = Z0(b) - OZ, x1 = x0 + CS * n, z1 = z0 + CS * n, h = hAt(a, b);
      ik.quad(M[s.floor] || s.floor, [x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], s.fc);
      const [cm, cc] = ceilOf(a, b);
      ik.quad(M[cm] || cm, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], cc);
    }
  }
  // walls (to rock: from the floor) and headers (to a lower neighbour: from its ceiling up), facing into the cell;
  // runs merged along each edge line, cut into <= 1.5 m pieces for the light; collision behind rock edges
  const wallOf = (i, k) => { const o = ov[k * NX + i]; if (o === 1) return ['conc', [[0, 9, '#b3ac9e']]]; if (o === 2) return ['block', [[0, 9, '#e7e0ce']]]; const s = STY[bs[k * NX + i]]; return [s.wall, s.bands]; };
  const face = (m, bands, sx, sz, len, nx, nz, y0, y1) => {
    const dx = -nz, dz = nx;
    for (let s = 0; s < len - 1e-4; s += 1.5) {
      const l = Math.min(1.5, len - s), ax = sx + dx * s - OX, az = sz + dz * s - OZ, bx = ax + dx * l, bz = az + dz * l;
      for (const [b0, b1, col] of bands) {
        const ya = Math.max(y0, b0), yb = Math.min(y1, b1); if (yb - ya < 1e-3) continue;
        ik.quad(M[m] || m, [ax, ya, az], [ax, yb, az], [bx, yb, bz], [bx, ya, bz], col);
      }
    }
  };
  const DIRS = [{ di: 0, dk: -1, nx: 0, nz: 1 }, { di: 0, dk: 1, nx: 0, nz: -1 }, { di: -1, dk: 0, nx: 1, nz: 0 }, { di: 1, dk: 0, nx: -1, nz: 0 }];
  for (const D of DIRS) {
    const alongX = D.dk !== 0, outer = alongX ? NZ : NX, inner = alongX ? NX : NZ;
    for (let o = 0; o < outer; o++) {
      let run = null;
      const flush = () => {
        if (!run) return;
        const a = run.a, b = run.b, line = run.line, L = b - a;
        const dirPos = alongX ? -D.nz > 0 : D.nx > 0;    // the face runs along (-nz, nx)
        const sx = alongX ? (dirPos ? a : b) : line, sz = alongX ? line : (dirPos ? a : b);
        face(run.m, run.y0 > 0 ? [[run.y0, run.y1, run.bands[run.bands.length - 1][2]]] : run.bands, sx, sz, L, D.nx, D.nz, run.y0, run.y1);
        if (run.y0 === 0) {                              // rock: a solid 0.4 m behind the face
          const t = 0.4;
          if (alongX) { const z = line - OZ, zz = D.nz > 0 ? [z - t, z] : [z, z + t]; ik.solidBox(a - OX, zz[0], b - OX, zz[1], 0, 7); }
          else { const x = line - OX, xx = D.nx > 0 ? [x - t, x] : [x, x + t]; ik.solidBox(xx[0], a - OZ, xx[1], b - OZ, 0, 7); }
        }
        run = null;
      };
      for (let n = 0; n < inner; n++) {
        const i = alongX ? n : o, k = alongX ? o : n;
        let key = null, y0 = 0, y1 = 0;
        if (inside(i, k)) {
          const ni = i + D.di, nk = k + D.dk, h = hAt(i, k);
          if (!inside(ni, nk)) { y0 = 0; y1 = h; } else { const hn = hAt(ni, nk); if (hn < h - 0.01) { y0 = hn; y1 = h; } }
          if (y1 > 0) { const [m, bands] = wallOf(i, k); key = m + '|' + y0 + '|' + y1 + '|' + bands.map(b => b[2]).join(); if (!run || run.key !== key) { flush(); run = { key, m, bands, y0, y1, a: alongX ? X0(i) : Z0(k), line: alongX ? (D.dk < 0 ? Z0(k) : Z0(k + 1)) : (D.di < 0 ? X0(i) : X0(i + 1)) }; } run.b = alongX ? X0(i + 1) : Z0(k + 1); continue; }
        }
        flush();
      }
      flush();
    }
  }
  // walking and the camera: a floor and a ceiling per room of the plan
  for (const R of RECTS) {
    const [x0, z0, x1, z1] = R.r, ring = [[x0 - OX, z0 - OZ], [x1 - OX, z0 - OZ], [x1 - OX, z1 - OZ], [x0 - OX, z1 - OZ]];
    ik.floorZone(ring, 0); ik.ceilZone(ring, STY[R.s].h);
  }

  // ------------------------------------------------------------------ pipes
  // [kind, ax, az, bx, bz, y, r, wall side (dx, dz) or null]; low pipes stop where the wall behind them opens
  const PK = {
    main: { m: 'jacket', c: '#d9d3c4', band: '#b5b9bd' }, old: { m: 'jacket', c: '#b7a78b', band: '#7a5c45' },
    ret: { m: 'rust', c: '#6e5445' }, cond: { m: 'steel', c: '#8c9095' },
  };
  const PIPES = [
    ['main', -32.3, -199.9, -32.3, 118, 2.0, 0.16, [1, 0]], ['old', -32.3, 118, -32.3, 250, 1.98, 0.16, [1, 0]], ['main', -32.3, 250, -32.3, 284.3, 2.0, 0.16, [1, 0]],
    ['ret', -32.2, -199.9, -32.2, 284.5, 1.45, 0.075, [1, 0]],
    ['cond', -34.37, -199.9, -34.37, 110, 2.46, 0.03, [-1, 0]], ['cond', -34.37, 118, -34.37, 250, 2.22, 0.03, [-1, 0]], ['cond', -34.37, 250, -34.37, 284.5, 2.46, 0.03, [-1, 0]],
    ['ret', -34.28, 118, -34.28, 250, 0.3, 0.1, [-1, 0], 'low'],
    ['main', -63.9, -196.74, -32.3, -196.74, 1.95, 0.11, [0, -1]], ['ret', -63.9, -196.84, -34.5, -196.84, 1.5, 0.06, [0, -1]],
    ['main', -44.9, -158.74, -32.3, -158.74, 1.95, 0.1, [0, -1]], ['ret', -44.9, -158.84, -34.5, -158.84, 1.5, 0.06, [0, -1]],
    ['main', -45.9, 87.26, -32.3, 87.26, 1.95, 0.1, [0, -1]], ['ret', -45.9, 87.16, -34.5, 87.16, 1.5, 0.06, [0, -1]],
    ['main', -32.3, 112.26, -7.1, 112.26, 1.95, 0.11, [0, -1]], ['ret', -29, 112.16, -7.1, 112.16, 1.5, 0.06, [0, -1]],
    ['old', -31.9, 20.76, 4.2, 20.76, 2.06, 0.12, [0, 1]],
    ['old', -31.9, 234.76, 5.6, 234.76, 2.06, 0.12, [0, 1]],
    ['ret', -41.9, 191.84, -34.5, 191.84, 1.3, 0.06, [0, 1]],
  ];
  const walled = (x, z, w, off) => !G.open(x + w[0] * (off + 0.25), z + w[1] * (off + 0.25));
  for (const [kind, ax, az, bx, bz, y, r, w, tag] of PIPES) {
    const K = PK[kind], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const off = w ? Math.abs((w[0] ? (w[0] > 0 ? Math.ceil(ax * 2) / 2 - ax : ax - Math.floor(ax * 2) / 2) : (w[1] > 0 ? Math.ceil(az * 2) / 2 - az : az - Math.floor(az * 2) / 2))) : 0;
    const free = !w || y - r > 1.8;                      // high pipes run on across openings (on hangers)
    // spans backed by wall (low pipes) or the whole run
    const spans = [];
    if (free) spans.push([0, L]);
    else { let s0 = null; for (let t = 0; t <= L + 1e-6; t += 0.25) { const ok = walled(ax + ux * t, az + uz * t, w, off); if (ok && s0 === null) s0 = t; if ((!ok || t + 0.25 > L) && s0 !== null) { const e = ok ? L : t - 0.25; if (e - s0 > 0.6) spans.push([s0, e]); s0 = null; } } }
    for (const [s, e] of spans) {
      const A = L3(ax + ux * s, y, az + uz * s), Bp = L3(ax + ux * e, y, az + uz * e);
      tube(ik, K.m, A, Bp, r, K.c, r > 0.1 ? 12 : r > 0.05 ? 9 : 6);
      // insulation bands, flanges at the joints
      if (K.band) for (let t = s + 0.75; t < e; t += 1.5) tube(ik, 'metal', L3(ax + ux * (t - 0.02), y, az + uz * (t - 0.02)), L3(ax + ux * (t + 0.02), y, az + uz * (t + 0.02)), r + 0.006, K.band, 12, 1);
      if (kind === 'ret') for (let t = s + 3; t < e - 0.5; t += 6) {
        tube(ik, 'rust', L3(ax + ux * (t - 0.03), y, az + uz * (t - 0.03)), L3(ax + ux * (t + 0.03), y, az + uz * (t + 0.03)), r * 1.45, '#5d4638', 10, 1);
        for (const sg of [-1, 1]) disc(ik, 'rust', L3(ax + ux * (t + sg * 0.03), y, az + uz * (t + sg * 0.03)), [ux * sg, 0, uz * sg], r * 1.45, '#5d4638', 10);   // flange faces
      }
      // ends that stop short of the end of the run turn into the wall
      for (const [t, isEnd] of [[s, 0], [e, 1]]) {
        if (!w || (isEnd ? e >= L - 0.01 : s <= 0.01)) continue;
        const P0 = L3(ax + ux * t, y, az + uz * t);
        tube(ik, K.m, P0, [P0[0] + w[0] * (off + 0.02), y, P0[2] + w[1] * (off + 0.02)], r, K.c, 9);
        ik.geo(K.m, new THREE.SphereGeometry(r, 9, 6), P0[0], y, P0[2], { color: K.c });
        tube(ik, 'rust', [P0[0] + w[0] * (off - 0.05), y, P0[2] + w[1] * (off - 0.05)], [P0[0] + w[0] * off, y, P0[2] + w[1] * off], r * 1.6, '#4f3d33', 10, 1);
        disc(ik, 'rust', [P0[0] + w[0] * (off - 0.05), y, P0[2] + w[1] * (off - 0.05)], [-w[0], 0, -w[1]], r * 1.6, '#4f3d33', 10);   // (its face)
      }
      // supports: wall brackets every 3 m, or hangers from the ceiling where nothing is behind
      for (let t = s + 1.2; t < e - 0.3; t += 3) {
        const x = ax + ux * t, z = az + uz * t, R = rectAt(x, z), H = R ? STY[R.s].h : 2.6;
        if (w && walled(x, z, w, off)) {
          const wx = x + w[0] * off, wz = z + w[1] * off;
          if (tag === 'low') { ik.boxC('steel', x - OX, 0, z - OZ, 0.3, y - r, 0.12, { color: '#4b4b4b' }); continue; }
          const ylo = y - r - 0.05;
          ik.box('steel', Math.min(wx, x) - OX - (w[0] ? 0 : 0.025), ylo - 0.04, Math.min(wz, z) - OZ - (w[1] ? 0 : 0.025), Math.max(wx, x) - OX + (w[0] ? 0 : 0.025), ylo, Math.max(wz, z) - OZ + (w[1] ? 0 : 0.025), { color: '#6a6e72' });
        } else if (y + r < H - 0.05) {
          ik.boxC('steel', x - OX, y + r, z - OZ, 0.025, H - y - r, 0.025, { color: '#5b5f63' });
        }
      }
      // low pipes are solid; return pipes at shoulder height too
      if (w && !free) {
        const a2 = ax + ux * s, b2 = ax + ux * e, c2 = az + uz * s, d2 = az + uz * e, ext = r + 0.08;
        const x0 = Math.min(a2, b2) - (w[0] ? ext : 0), x1 = Math.max(a2, b2) + (w[0] ? ext : 0), z0 = Math.min(c2, d2) - (w[1] ? ext : 0), z1 = Math.max(c2, d2) + (w[1] ? ext : 0);
        ik.solidBox(x0 - OX, z0 - OZ, x1 - OX, z1 - OZ, Math.max(0, y - r - 0.1), y + r + 0.05);
      }
    }
  }
  // unistrut posts behind the trunk's pipes
  for (let z = -198.6; z < 284; z += 3) { const x = -32.02; if (G.open(x + 0.3, z) || (rectAt(-33, z) || {}).s === 2 || (rectAt(-33, z) || {}).s === 3) continue; ik.box('steel', x - 0.04 - OX, 1.2, z - 0.025 - OZ, x - OX, 2.3, z + 0.025 - OZ, { color: '#6a6e72' }); }
  // the main's ends: into the north end wall; up into the ceiling at the library door
  tube(ik, 'jacket', L3(-32.3, 2.0, 284.3), L3(-32.3, 2.6, 284.3), 0.16, PK.main.c, 12);
  tube(ik, 'jacket', L3(5.6, 2.06, 234.76), L3(5.6, 2.3, 234.76), 0.12, PK.old.c, 12);
  tube(ik, 'rust', L3(-32.3, 2.52, 284.3), L3(-32.3, 2.6, 284.3), 0.25, '#4f3d33', 12, 1);
  disc(ik, 'rust', L3(-32.3, 2.52, 284.3), [0, -1, 0], 0.25, '#4f3d33', 12);
  for (const [x, y, z, r, c] of [[-32.3, 2.0, 284.3, 0.16, PK.main.c], [5.6, 2.06, 234.76, 0.12, PK.old.c]]) ik.geo('jacket', new THREE.SphereGeometry(r, 12, 8), x - OX, y, z - OZ, { color: c });   // elbows

  // ------------------------------------------------------------------ bulbs
  const cage = (x, y, z) => {                          // a bare bulb in a wire cage under a junction box
    const [lx, , lz] = L3(x, 0, z);
    ik.boxC('paint', lx, y - 0.06, lz, 0.11, 0.06, 0.11, { color: '#5a5c58' });
    ik.geo('steel', new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8), lx, y - 0.09, lz, { color: '#333' });
    for (const [dx, dz] of [[0.055, 0], [-0.055, 0], [0, 0.055], [0, -0.055]]) ik.boxC('steel', lx + dx, y - 0.24, lz + dz, 0.007, 0.15, 0.007, { color: '#2c2c2c' });
    ik.boxC('steel', lx, y - 0.245, lz, 0.115, 0.007, 0.007, { color: '#2c2c2c' }); ik.boxC('steel', lx, y - 0.245, lz, 0.007, 0.007, 0.115, { color: '#2c2c2c' });
  };
  const glowBulb = (x, y, z, k = 1) => ik.geo('glow', new THREE.SphereGeometry(0.045, 8, 6), x - OX, y - 0.17, z - OZ, { color: new THREE.Color(1, 0.72, 0.44).multiplyScalar(5.5 * k) });
  const run = (x0, z0, x1, z1, step, y, skip = []) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = L < 0.5 ? 0 : Math.max(1, Math.round(L / step));
    for (let s = 0; s <= n; s++) { const x = n ? x0 + (x1 - x0) * s / n : x0, z = n ? z0 + (z1 - z0) * s / n : z0; if (skip.some(([a, b]) => z >= a && z <= b && x0 === x1)) continue; cage(x, y, z); glowBulb(x, y, z); bulb(x, y - 0.17, z); }
  };
  run(-33.25, -197.5, -33.25, -49, 7, 2.6);
  run(-58, -196, -38, -196, 7, 2.6); run(-39.5, -158, -39.5, -158, 7, 2.6); run(-40, 88, -40, 88, 7, 2.6);
  for (const [x, z] of [[-35.6, -43.5], [-30.6, -43.5], [-35.6, -36.5], [-30.6, -36.5]]) { cage(x, 3.4, z); glowBulb(x, 3.4, z, 1.1); bulb(x, 3.23, z, { I: 2.6, R: 11 }); }
  run(-33.25, -30.5, -33.25, 107, 6.9, 2.6);
  for (const [x, z] of [[-34, 114], [-30.5, 114]]) { cage(x, 3.0, z); glowBulb(x, 3.0, z); bulb(x, 2.83, z, { I: 2.4 }); }
  run(-25, 113, -12, 113, 6.5, 2.6);
  run(-33.25, 121, -33.25, 247, 6.3, 2.35, [[200, 204], [163, 171]]);
  // the 1934 run's failing bulb, and a dim one over the burst valve
  const FLICK = [];
  const flick = (x, y, z, o = {}) => { cage(x, y, z); const L = bulb(x, y - 0.17, z, { I: (o.I ?? 2.3) * 0.45, flick: true }); FLICK.push({ x, y: y - 0.17, z, L, seed: FLICK.length * 3.7 + 1, k: o.k ?? 1 }); };
  flick(-33.25, 2.35, 202);
  cage(-33.25, 2.35, 167); glowBulb(-33.25, 2.35, 167, 0.8); bulb(-33.25, 2.18, 167, { I: 1.8 });
  cage(-38.2, 2.35, 191); glowBulb(-38.2, 2.35, 191, 0.75); bulb(-38.2, 2.18, 191, { I: 1.5 });
  run(-33.25, 253.5, -33.25, 281, 6.9, 2.6);
  // the dark passages: one light by the trunk, then failing and dead bulbs
  const dead = (x, y, z) => { cage(x, y, z); ik.geo('glass', new THREE.SphereGeometry(0.045, 8, 6), x - OX, y - 0.17, z - OZ, { color: '#3b3632' }); };
  cage(-29, 2.3, 20); glowBulb(-29, 2.3, 20, 0.9); bulb(-29, 2.13, 20, { I: 2.0 }); flick(-16, 2.3, 20, { I: 1.6, k: 0.8 }); dead(-3, 2.3, 20);
  cage(-28.5, 2.3, 234); glowBulb(-28.5, 2.3, 234, 0.85); bulb(-28.5, 2.13, 234, { I: 1.9 }); flick(-14, 2.3, 234, { I: 2.0, k: 0.75 }); dead(0, 2.3, 234);
  bulb(10, 2.05, 234.5, { I: 2.1, c: DAY, r0: 1.8, R: 11 });           // the den: grey light through a storm grate
  // fluorescent tubes in the library tunnel
  for (let x = -82; x <= -26; x += 4) {
    const [lx, , lz] = L3(x, 0, 286.25);
    ik.boxC('steel', lx, 2.62, lz, 1.26, 0.08, 0.2, { color: '#cfd1cf' });
    ik.boxC('glow', lx, 2.6, lz, 1.18, 0.025, 0.1, { color: new THREE.Color(0.86, 0.95, 1).multiplyScalar(3.2) });
    bulb(x - 0.4, 2.55, 286.25, { I: 1.25, c: FLUO, r0: 1.5, R: 9 }); bulb(x + 0.4, 2.55, 286.25, { I: 1.25, c: FLUO, r0: 1.5, R: 9 });
  }
  for (const S of STAIRS) { const x = (S.r[0] + S.r[2]) / 2; const [lx, , lz] = L3(x, 0, 286.25); ik.boxC('steel', lx, 5.5, lz, 0.6, 0.06, 0.6, { color: '#cfd1cf' }); ik.boxC('glow', lx, 5.48, lz, 0.52, 0.02, 0.52, { color: new THREE.Color(0.86, 0.95, 1).multiplyScalar(2.6) }); bulb(x, 5.3, 286.25, { I: 2.2, c: FLUO, r0: 2, R: 9 }); }
  // daylight round the edges of every hatch
  for (const S of SHAFTS) { const [x0, z0, x1, z1] = S.r; bulb((x0 + x1) / 2, 5.5, (z0 + z1) / 2, { I: 0.7, c: DAY, r0: 1.6, R: 7 }); }

  // ------------------------------------------------------------------ shafts and ladders
  const rims = [];                                      // the light leaking round the hatches (their own mesh: day / night)
  for (const S of SHAFTS) {
    const [x0, z0, x1, z1] = S.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // the hatch: a steel plate in a frame, its seams glowing
    const [lx, , lz] = L3(cx, 0, cz);
    ik.box('steel', lx - 0.62, 5.86, lz - 0.62, lx + 0.62, 6.0, lz + 0.62, { color: '#3e4246', skip: 't' });
    rims.push([lx, lz]);
    // the ladder: two rails and rungs against one wall
    const [ax, az, nx, nz] = S.ladder, px = -nz, pz = nx, [Lx, , Lz] = L3(ax + nx * 0.16, 0, az + nz * 0.16);
    for (const sgn of [-1, 1]) {
      ik.tube('steel', [Lx + px * 0.22 * sgn, 0, Lz + pz * 0.22 * sgn], [Lx + px * 0.22 * sgn, 5.9, Lz + pz * 0.22 * sgn], 0.022, 8);
      for (let y = 0.6; y < 5.8; y += 1.4) ik.tube('steel', [Lx + px * 0.22 * sgn, y, Lz + pz * 0.22 * sgn], [Lx + px * 0.22 * sgn - nx * 0.16, y, Lz + pz * 0.22 * sgn - nz * 0.16], 0.014, 6);
    }
    for (let y = 0.32; y < 5.8; y += 0.3) ik.tube('steel', [Lx - px * 0.22, y, Lz - pz * 0.22], [Lx + px * 0.22, y, Lz + pz * 0.22], 0.015, 6);
    ik.exit(cx - OX, cz - OZ, { door: S.door, r: 1.35, label: S.to, auto: false });
  }
  const rimMesh = (() => {
    const gs = [];
    for (const [x, z] of rims) for (const [w, d, ox, oz] of [[1.24, 0.03, 0, -0.62], [1.24, 0.03, 0, 0.62], [0.03, 1.24, -0.62, 0], [0.03, 1.24, 0.62, 0]]) {
      const b = new THREE.BoxGeometry(w, 0.02, d); b.translate(x + ox, 5.85, z + oz); gs.push(b);
    }
    const me = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 0.9).multiplyScalar(3) }));
    gs.forEach(b => b.dispose()); me.name = 'tunnel-rims'; ik.root.add(me); return me;
  })();
  // library stairs: up to a door (you leave by walking up them)
  for (const S of STAIRS) {
    const [x0, z0, x1, z1] = S.r, n = 17, run2 = x1 - x0, tr = run2 / n;
    for (let s = 0; s < n; s++) {
      const xa = S.dir > 0 ? x0 + s * tr : x1 - (s + 1) * tr, xb = xa + tr, top = (s + 1) * 0.17;
      ik.box('terrazzo', xa - OX, 0, z0 + 0.05 - OZ, xb - OX, top, z1 - 0.05 - OZ, { color: '#bdb7a8' });
      ik.box('steel', (S.dir > 0 ? xa : xb - 0.035) - OX, top - 0.012, z0 + 0.05 - OZ, (S.dir > 0 ? xa + 0.035 : xb) - OX, top + 0.004, z1 - 0.05 - OZ, { color: '#d1b26a' });
    }
    const xe = S.dir > 0 ? x1 : x0, top = n * 0.17;
    for (const z of [z0 + 0.12, z1 - 0.12]) ik.tube('steel', L3(xe - S.dir * run2, 1.0, z), L3(xe, top + 0.95, z), 0.022, 8);
    // the door at the top, its sign
    const dx = xe - S.dir * 0.06;
    ik.box('paint', Math.min(dx, xe) - OX - 0.02, top, 285.55 - OZ, Math.max(dx, xe) - OX + 0.02, top + 2.15, 286.95 - OZ, { color: '#6d8a70' });
    ik.box('glass', Math.min(dx, xe) - OX - 0.03, top + 1.3, 286.0 - OZ, Math.max(dx, xe) - OX + 0.03, top + 1.85, 286.5 - OZ, { color: '#2b3236' });
    ik.box('steel', Math.min(dx, xe) - OX - 0.05, top + 1.0, 286.75 - OZ, Math.max(dx, xe) - OX + 0.05, top + 1.04, 286.9 - OZ, { color: '#c9c9c4' });
    ik.solidBox(x0 - OX, z0 - OZ, x1 - OX, z1 - OZ, 0, 6);
    const ex = S.dir > 0 ? x0 - 0.5 : x1 + 0.5;
    ik.exit(ex - OX, 286.25 - OZ, { door: S.door, r: 1.3, label: S.to });
  }

  // ------------------------------------------------------------------ the rooms' things
  const signs = [];
  const sign = (str, x, y, z, nx, nz, o = {}) => {
    const me = ik.text(str, x + nx * 0.014 - OX, y, z + nz * 0.014 - OZ, { bg: null, px: o.px || 64, ry: Math.atan2(nx, nz), font: STENCIL, weight: 900, fg: 'rgba(238,224,178,0.82)', ...o });
    signs.push({ me, x, y, z, nx, nz, k: o.k ?? 1 }); return me;
  };
  const point = (str, x, y, z, nx, nz, tx, tz, o = {}) => { const a = arrowTo(nx, nz, tx - x, tz - z); return sign(a === '←' || a === '↑' ? `${a} ${str}` : `${str} ${a}`, x, y, z, nx, nz, o); };
  // north end: the old way into the Union, bricked up
  ik.box(M.brick, -34.45 - OX, 0, -199.98 - OZ, -32.05 - OX, 2.6, -199.84 - OZ, { color: '#b39c8c' });
  sign('SEALED 1971', -33.25, 1.55, -199.84, 0, 1, { w: 1.9, h: 0.32 });
  sign('NO ACCESS TO ILLINI UNION', -33.25, 1.15, -199.84, 0, 1, { w: 2.0, h: 0.16 });
  // junction signs
  point('UNION', -34.5, 1.75, -155.7, 1, 0, -34.5, -158, { w: 1.2, h: 0.24 }); point('UNION', -34.5, 1.75, -160.3, 1, 0, -34.5, -158, { w: 1.2, h: 0.24 });
  point('ALTGELD', -34.5, 1.75, -193.7, 1, 0, -34.5, -196, { w: 1.3, h: 0.24 }); point('ALTGELD', -34.5, 1.75, -198.3, 1, 0, -34.5, -196, { w: 1.3, h: 0.24 });
  point('LINCOLN HALL', -34.5, 1.75, 85.7, 1, 0, -34.5, 88, { w: 1.7, h: 0.24 }); point('LINCOLN HALL', -34.5, 1.75, 90.3, 1, 0, -34.5, 88, { w: 1.7, h: 0.24 });
  point('FOELLINGER', -29, 2.1, 115.6, -1, 0, -29, 113, { w: 1.6, h: 0.26 });
  point('NOYES LAB', -32, 1.75, 17.7, -1, 0, -32, 20, { w: 1.4, h: 0.24, fg: 'rgba(238,224,178,0.5)' }); sign('CLOSED', -32, 1.45, 17.7, -1, 0, { w: 0.9, h: 0.22, fg: 'rgba(214,80,60,0.7)' });
  point('OBSERVATORY', -32, 1.75, 231.7, -1, 0, -32, 234, { w: 1.6, h: 0.24, fg: 'rgba(238,224,178,0.42)' });
  point('GREGORY HALL', -34.5, 1.75, 188.6, 1, 0, -34.5, 191, { w: 1.7, h: 0.24, fg: 'rgba(238,224,178,0.6)' });
  sign('TUNNEL Q · MAIN QUAD', -37, 1.78, -40, 1, 0, { w: 2.6, h: 0.32 });
  point('UNION · ALTGELD', -37, 1.75, -44.6, 1, 0, -37, -80, { w: 2.0, h: 0.24 }); point('LIBRARY', -37, 1.75, -35.4, 1, 0, -37, 0, { w: 1.3, h: 0.24 });
  sign('DANGER', -29, 2.25, -35.6, -1, 0, { w: 0.9, h: 0.26, bg: '#e9c03a', fg: '#1d1b16', px: 80 }); sign('HIGH PRESSURE STEAM', -29, 1.98, -35.6, -1, 0, { w: 0.9, h: 0.2, bg: '#1d1b16', fg: '#e9c03a', px: 64 });
  sign('AUTHORIZED PERSONNEL ONLY', -35.75, 1.9, -46, 0, 1, { w: 1.4, h: 0.22, bg: '#f2efe6', fg: '#b3261e', px: 64 });
  sign('1934', -33.25, 2.66, 118, 0, -1, { w: 0.8, h: 0.3, bg: '#9c968b', fg: 'rgba(60,55,48,0.9)', px: 80, font: 'Georgia, serif' });
  sign('TUNNEL B · 1934', -32, 1.8, 121.5, -1, 0, { w: 1.6, h: 0.24 });
  sign('LIBRARY 250 M', -32, 1.8, 30, -1, 0, { w: 1.4, h: 0.22, fg: 'rgba(238,224,178,0.6)' });
  for (const S of SHAFTS) { const [ax, az, nx, nz] = S.ladder, px = -nz, pz = nx; sign(S.mh, ax + px * 0.62, 1.7, az + pz * 0.62, nx, nz, { w: 0.72, h: 0.13, fg: 'rgba(238,224,178,0.75)' }); }
  // the library tunnel
  sign('MAIN LIBRARY  →', -36.5, 1.75, 288, 0, -1, { w: 2.2, h: 0.28, fg: '#2f4a36', bg: null, font: 'Helvetica, Arial, sans-serif', weight: 700, px: 72 });
  sign('←  UNDERGRADUATE LIBRARY', -30.2, 1.75, 288, 0, -1, { w: 2.6, h: 0.28, fg: '#2f4a36', bg: null, font: 'Helvetica, Arial, sans-serif', weight: 700, px: 72 });
  sign('STEAM TUNNEL', -33.25, 2.48, 284.5, 0, 1, { w: 2.0, h: 0.2, bg: '#b3261e', fg: '#fff', font: 'Helvetica, Arial, sans-serif', weight: 800, px: 64 });
  sign('AUTHORIZED PERSONNEL ONLY', -33.25, 2.3, 284.5, 0, 1, { w: 2.0, h: 0.15, bg: '#f2efe6', fg: '#b3261e', font: 'Helvetica, Arial, sans-serif', weight: 800, px: 56 });
  sign('BOOK CONVEYOR · KEEP CLEAR', -55, 2.2, 284.5, 0, 1, { w: 2.0, h: 0.16, fg: '#3c5241', bg: null, font: 'Helvetica, Arial, sans-serif', weight: 700, px: 56 });
  for (const S of STAIRS) { const xe = S.dir > 0 ? S.r[2] : S.r[0], top = 17 * 0.17; sign(S.short, xe - S.dir * 0.08, top + 2.45, 286.25, -S.dir, 0, { w: 1.6, h: 0.3, bg: '#3c5241', fg: '#f3efe4', font: 'Helvetica, Arial, sans-serif', weight: 800, px: 72 }); }
  // graffiti, a few generations of it
  const tag = (str, x, y, z, nx, nz, o = {}) => sign(str, x, y, z, nx, nz, { font: MARKER, weight: 700, px: 72, ...o });
  tag("ILLINI '79", -34.5, 1.3, 131, 1, 0, { w: 1.3, h: 0.36, fg: 'rgba(40,70,160,0.85)' });
  tag('THE WUMPUS IS REAL', -34.5, 1.15, 176, 1, 0, { w: 2.2, h: 0.36, fg: 'rgba(196,40,30,0.85)' });
  tag('CS 225 SURVIVOR', -34.5, 1.35, 224, 1, 0, { w: 1.9, h: 0.32, fg: 'rgba(250,250,245,0.8)' });
  tag('J + K  1986  ♥', -32, 1.2, 141, -1, 0, { w: 1.5, h: 0.3, fg: 'rgba(210,60,130,0.8)' });
  tag('TURN BACK', -32, 1.0, 238.5, -1, 0, { w: 1.4, h: 0.36, fg: 'rgba(196,40,30,0.9)' });
  tag('HOT HOT HOT', -34.5, 1.1, 2, 1, 0, { w: 1.6, h: 0.3, fg: 'rgba(255,140,40,0.85)' });
  tag('KILROY WAS HERE', -34.5, 1.25, 60, 1, 0, { w: 2.0, h: 0.3, fg: 'rgba(30,30,30,0.85)' });
  tag('I ♥ UGL', -32, 1.3, 96, -1, 0, { w: 1.1, h: 0.32, fg: 'rgba(40,120,70,0.85)' });
  tag('FINALS WEEK SURVIVOR', -34.5, 1.3, -121, 1, 0, { w: 2.3, h: 0.3, fg: 'rgba(250,250,245,0.75)' });
  tag('SEE YOU AT QUAD DAY', -32, 1.2, -82, -1, 0, { w: 2.2, h: 0.3, fg: 'rgba(255,95,5,0.85)' });
  tag('IT WATCHES', -10, 1.2, 21, 0, -1, { w: 1.4, h: 0.32, font: CHALK, fg: 'rgba(235,235,230,0.6)' });
  tag('I SMELL A WUMPUS', -6, 1.25, 233, 0, 1, { w: 2.0, h: 0.32, font: CHALK, fg: 'rgba(235,235,230,0.62)' });
  tag('ALMOST THERE', -34.5, 1.3, 270, 1, 0, { w: 1.6, h: 0.3, fg: 'rgba(40,70,160,0.8)' });

  // the Quad junction: valve manifold, gauges, a workbench, a phone, a steam grate
  for (const [z, c] of [[-44.9, '#b8b2a2'], [-43.8, '#7a5a45'], [-42.7, '#b8b2a2']]) {
    tube(ik, c === '#7a5a45' ? 'rust' : 'jacket', L3(-29.25, 0, z), L3(-29.25, 3.4, z), 0.09, c, 10);
    tube(ik, 'rust', L3(-29.25, 1.0, z), L3(-29.25, 1.28, z), 0.14, '#6b4f40', 12, 1);
    ik.geo('steel', new THREE.TorusGeometry(0.17, 0.018, 6, 18), -29.25 - 0.22 - OX, 1.14, z - OZ, { ry: Math.PI / 2, color: '#b3261e' });
    tube(ik, 'steel', L3(-29.25, 1.14, z), L3(-29.47, 1.14, z), 0.016, '#777', 6, 1);
    disc(ik, 'paint', L3(-29.33, 1.85, z), [-1, 0, 0], 0.1, '#f1ede2', 16);
    tube(ik, 'steel', L3(-29.25, 1.85, z), L3(-29.33, 1.85, z), 0.11, '#2f3133', 14, 1);
  }
  ik.solidBox(-29.45 - OX, -45.1 - OZ, -29 - OX, -42.5 - OZ, 0, 3.4);
  sign('VALVES 4 · 5 · 6', -29, 2.45, -41.7, -1, 0, { w: 1.1, h: 0.18 });
  ik.boxC('wood', -30.5 - OX, 0.88, -45.55 - OZ, 2.2, 0.05, 0.75, { color: '#7a5b3e' });
  for (const [x, z] of [[-31.5, -45.85], [-29.5, -45.85], [-31.5, -45.25], [-29.5, -45.25]]) ik.boxC('steel', x - OX, 0, z - OZ, 0.05, 0.88, 0.05, { color: '#555' });
  ik.boxC('paint', -31.1 - OX, 0.93, -45.6 - OZ, 0.5, 0.2, 0.24, { color: '#b3261e' });
  ik.cyl('paint', -30.1 - OX, 0.93, -45.5 - OZ, 0.045, 0.045, 0.26, { color: '#2f5f3e', seg: 10 });
  ik.boxC('wood', -29.7 - OX, 0.935, -45.4 - OZ, 0.24, 0.012, 0.32, { color: '#c9b48a' });
  ik.boxC('paint', -31.5 - OX, 1.45, -45.94 - OZ, 0.22, 0.3, 0.1, { color: '#2a2b2a' });
  ik.solidBox(-31.65 - OX, -46 - OZ, -29.35 - OX, -45.1 - OZ, 0, 1);
  sign('F&S EXT. 3-3121', -30.5, 1.95, -46, 0, 1, { w: 1.1, h: 0.16, fg: 'rgba(238,224,178,0.75)' });
  ik.box('steel', -34.2 - OX, 0.001, -36.6 - OZ, -32.8 - OX, 0.012, -35.4 - OZ, { color: '#2a2b2c' });
  for (let x = -34.1; x < -32.8; x += 0.12) ik.box('dark', x - OX, 0.012, -36.55 - OZ, x + 0.04 - OX, 0.016, -35.45 - OZ, { color: '#0b0b0b' });
  // a gate valve on the main where it crosses the junction
  const GV = -43.4;
  tube(ik, 'rust', L3(-32.3, 2.0, GV - 0.25), L3(-32.3, 2.0, GV + 0.25), 0.26, '#5f4637', 14, 1);
  for (const sg of [-1, 1]) disc(ik, 'rust', L3(-32.3, 2.0, GV + sg * 0.25), [0, 0, sg], 0.26, '#5f4637', 14);
  tube(ik, 'steel', L3(-32.3, 2.0, GV), L3(-32.3, 2.72, GV), 0.03, '#888', 8, 1);
  ik.geo('steel', new THREE.TorusGeometry(0.22, 0.02, 6, 20), -32.3 - OX, 2.74, GV - OZ, { rx: Math.PI / 2, color: '#b3261e' });
  // Foellinger junction: a reducing station (a tank, gauges, a relief valve that puffs)
  ik.geo('rust', new THREE.CylinderGeometry(0.42, 0.42, 3.2, 16, 1), -35.35 - OX, 1.15, 114 - OZ, { rx: Math.PI / 2, color: '#6f6a5e' });
  for (const z of [112.6, 115.4]) ik.boxC('steel', -35.35 - OX, 0, z - OZ, 0.5, 0.75, 0.12, { color: '#4b4d4f' });
  ik.solidBox(-35.95 - OX, 112.3 - OZ, -34.85 - OX, 115.7 - OZ, 0, 1.6);
  tube(ik, 'steel', L3(-35.35, 1.55, 115.2), L3(-35.35, 2.4, 115.2), 0.04, '#7a7d80', 8, 1);
  tube(ik, 'rust', L3(-35.35, 2.35, 115.2), L3(-35.35, 2.5, 115.2), 0.07, '#8a6a3a', 10, 1);
  disc(ik, 'paint', L3(-35.35, 1.62, 112.42), [0, 0, -1], 0.11, '#f1ede2', 16);
  // the 1934 run: brick ribs across the ceiling, a drain channel, puddles
  for (let z = 119.5; z < 249; z += 3) ik.box(M.brick, -34.5 - OX, 2.22, z - 0.14 - OZ, -32 - OX, 2.35, z + 0.14 - OZ, { color: '#a99686' });
  ik.box('dark', -34.12 - OX, 0.002, 118 - OZ, -33.88 - OX, 0.008, 250 - OZ, { color: '#2a2622' });
  const rp = rng(41);
  for (let i = 0; i < 18; i++) { const z = 120 + rp() * 128, x = -33.9 + rp() * 1.4, w2 = 0.5 + rp() * 1.1, d2 = 0.4 + rp() * 1.6; ik.geo({ rough: 0.06, metal: 0.1 }, new THREE.CircleGeometry(1, 14), x - OX, 0.006, z - OZ, { rx: -Math.PI / 2, scale: [w2, 1, d2], color: '#5d574e' }); }
  for (const z of [168, 214]) { ik.box('steel', -33.8 - OX, 0.001, z - 0.35 - OZ, -32.7 - OX, 0.012, z + 0.35 - OZ, { color: '#2a2b2c' }); for (let x = -33.7; x < -32.75; x += 0.11) ik.box('dark', x - OX, 0.012, z - 0.3 - OZ, x + 0.04 - OX, 0.016, z + 0.3 - OZ, { color: '#0a0a0a' }); }
  // the burst valve on the return (it blows across the run every few seconds)
  tube(ik, 'rust', L3(-32.2, 1.45, 167.82), L3(-32.2, 1.45, 168.18), 0.12, '#7d5435', 12, 1);
  tube(ik, 'steel', L3(-32.2, 1.45, 168), L3(-32.5, 1.45, 168), 0.035, '#6b5b4b', 8, 1);
  sign('VALVE 17 · LEAKS', -32, 2.0, 169.6, -1, 0, { w: 1.4, h: 0.2, font: MARKER, fg: 'rgba(250,250,245,0.7)' });
  // under Gregory: the dead end, a steel door, a crate, a lantern - and the map behind the pipe
  ik.box('paint', -41.98 - OX, 0, 190.4 - OZ, -41.88 - OX, 2.1, 191.6 - OZ, { color: '#46624c' });
  ik.box('steel', -41.9 - OX, 0.95, 191.4 - OZ, -41.8 - OX, 1.0, 191.5 - OZ, { color: '#aaa' });
  sign('GREGORY HALL', -41.88, 1.55, 191, 1, 0, { w: 1.1, h: 0.18 }); sign('NO ACCESS', -41.88, 1.32, 191, 1, 0, { w: 0.9, h: 0.15, fg: 'rgba(214,80,60,0.8)' });
  ik.boxC('wood', -40.9 - OX, 0, 190.45 - OZ, 0.6, 0.42, 0.45, { color: '#6d5236', ry: 0.2 });
  ik.cyl('rust', -40.9 - OX, 0.42, 190.45 - OZ, 0.07, 0.07, 0.22, { color: '#8a3a22', seg: 10 });
  ik.solidBox(-41.25 - OX, 190.1 - OZ, -40.55 - OX, 190.8 - OZ, 0, 0.5);
  // the Noyes passage ends in a collapse
  const rr = rng(77);
  for (let i = 0; i < 26; i++) { const x = 4.4 + rr() * 3.6, h = Math.max(0.15, (x - 4.2) * 0.6 * (0.6 + rr() * 0.6)), y = rr() * h; ik.boxC(M.conc, x - OX, y, 19.2 + rr() * 1.6 - OZ, 0.3 + rr() * 0.6, 0.2 + rr() * 0.35, 0.3 + rr() * 0.6, { color: '#8f8a80', ry: rr() * 3 }); }
  ik.solidBox(4.6 - OX, 19 - OZ, 8 - OX, 21 - OZ, 0, 2.3);
  // the den: a storm grate, a nest of shredded Daily Illinis, acorn shells, claw marks, a gap in the wall
  ik.box('steel', 9.3 - OX, 2.27, 233.9 - OZ, 10.7 - OX, 2.3, 235.1 - OZ, { color: '#202224' });
  for (let x = 9.4; x < 10.65; x += 0.14) ik.box('glow', x - OX, 2.296, 234 - OZ, x + 0.06 - OX, 2.299, 235 - OZ, { color: new THREE.Color(0.55, 0.66, 0.8).multiplyScalar(1.6) });
  const rn = rng(5);
  for (let i = 0; i < 70; i++) { const a = rn() * 6.3, d = Math.sqrt(rn()) * 0.75, x = 10.6 + Math.cos(a) * d, z = 235.6 + Math.sin(a) * d; ik.boxC('paint', x - OX, 0.01 + rn() * 0.12 * (1 - d), z - OZ, 0.05 + rn() * 0.12, 0.004, 0.04 + rn() * 0.2, { color: ['#dcd8cc', '#c9c4b5', '#e8e4da', '#b8b3a4'][i % 4], ry: rn() * 3 }); }
  for (let i = 0; i < 26; i++) { const a = rn() * 6.3, d = 0.5 + rn() * 0.9; ik.geo('wood', new THREE.SphereGeometry(0.022, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), 10.6 + Math.cos(a) * d - OX, 0.003, 235.6 + Math.sin(a) * d - OZ, { color: '#6a4a2c', rx: rn() > 0.5 ? Math.PI : 0 }); }
  const claws = ik.text('', 9.6 - OX, 1.05, 230.012 - OZ, { bg: null, w: 1.3, h: 0.9, px: 128, draw: (c, w, h) => { c.strokeStyle = 'rgba(225,220,205,0.75)'; c.lineCap = 'round'; for (let s = 0; s < 2; s++) for (let k = 0; k < 4; k++) { c.lineWidth = 3.2 - k * 0.4; c.beginPath(); const x0 = w * (0.25 + s * 0.4) + k * 9, y0 = h * 0.12 + s * 12; c.moveTo(x0, y0); c.bezierCurveTo(x0 + 6, y0 + h * 0.3, x0 - 4, y0 + h * 0.5, x0 + 10, y0 + h * 0.72); c.stroke(); } } });
  signs.push({ me: claws, x: 9.6, y: 1.05, z: 230, nx: 0, nz: 1, k: 1 });
  const hole = ik.text('', 12.99 - OX, 0.26, 232.4 - OZ, { bg: null, w: 0.8, h: 0.56, px: 128, ry: -Math.PI / 2, draw: (c, w, h) => { c.fillStyle = '#030302'; c.beginPath(); c.moveTo(w * 0.08, h); for (let a = 0; a <= 20; a++) { const t = a / 20 * Math.PI, rr2 = 0.9 + Math.sin(a * 2.7) * 0.08; c.lineTo(w / 2 - Math.cos(t) * w * 0.42 * rr2, h - Math.sin(t) * h * 0.88 * rr2); } c.closePath(); c.fill(); } });
  hole.material.depthWrite = false;

  // the library tunnel: book carts, a bulletin board, the conveyor's rails and lifts
  for (const x of [-61, -46]) {
    const [lx, , lz] = L3(x, 0, 287.45);
    ik.boxC('steel', lx, 0.12, lz, 1.0, 0.03, 0.42, { color: '#9aa0a5' }); ik.boxC('steel', lx, 0.55, lz, 1.0, 0.03, 0.42, { color: '#9aa0a5' }); ik.boxC('steel', lx, 0.95, lz, 1.0, 0.03, 0.42, { color: '#9aa0a5' });
    for (const ex of [-0.48, 0.48]) for (const ez of [-0.19, 0.19]) ik.boxC('steel', lx + ex, 0.06, lz + ez, 0.025, 0.92, 0.025, { color: '#7d8287' });
    const rb = rng(x * -7);
    for (const y of [0.135, 0.565]) { let bx = lx - 0.46; while (bx < lx + 0.44) { const bw = 0.03 + rb() * 0.035, bh = 0.2 + rb() * 0.12; ik.boxC('paint', bx + bw / 2, y, lz + (rb() - 0.5) * 0.04, bw, bh, 0.24 + rb() * 0.06, { color: ['#7a2b2b', '#2b4a7a', '#2f5a3a', '#c9b27a', '#3a3a3a', '#8a5a2a', '#e0dccf'][Math.floor(rb() * 7)] }); bx += bw + 0.004; } }
    ik.solidBox(lx - 0.55, lz - 0.25, lx + 0.55, lz + 0.25, 0, 1);
  }
  ik.boxC('wood', -70 - OX, 1.0, 287.97 - OZ, 1.7, 1.0, 0.04, { color: '#b58b5a' });
  const board = ik.text('', -70 - OX, 1.5, 287.94 - OZ, { bg: null, w: 1.6, h: 0.9, px: 256, ry: Math.PI, draw: (c, w, h) => {
    const fl = [['#fff7d6', 'STUDY ROOMS', 'reserve online'], ['#d9ecff', 'LOST: TI-84', 'reward! ask at circ.'], ['#ffe0e0', 'QUIET FLOOR', 'phones off ↑'], ['#e6ffe0', 'BOOK SALE', 'Saturday 10-2'], ['#fff', 'TUTORING', 'MATH 221 · CHEM 102']];
    fl.forEach(([bg, a, b], i) => { const x = 16 + (i % 3) * (w / 3), y = 16 + Math.floor(i / 3) * (h / 2), fw = w / 3 - 30, fh = h / 2 - 36; c.save(); c.translate(x + fw / 2, y + fh / 2); c.rotate((i % 2 ? 1 : -1) * 0.04); c.fillStyle = bg; c.fillRect(-fw / 2, -fh / 2, fw, fh); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(0, -fh / 2 + 8, 5, 0, 6.3); c.fill(); c.fillStyle = '#1d1d1d'; c.textAlign = 'center'; c.font = `800 ${fw * 0.13}px Helvetica, Arial, sans-serif`; c.fillText(a, 0, -4); c.font = `500 ${fw * 0.09}px Helvetica, Arial, sans-serif`; c.fillText(b, 0, fh * 0.25); c.restore(); });
  } });
  signs.push({ me: board, x: -70, y: 1.5, z: 288, nx: 0, nz: -1, k: 1 });
  for (const z of [284.78, 285.32]) ik.box('steel', -84.3 - OX, 2.36, z - 0.03 - OZ, -23.7 - OX, 2.4, z + 0.03 - OZ, { color: '#7d8287' });
  for (let x = -83; x < -24; x += 3) ik.boxC('steel', x - OX, 2.4, 285.05 - OZ, 0.04, 0.3, 0.6, { color: '#7d8287' });
  for (const x of [-84.2, -23.8]) ik.boxC('paint', x - OX, 2.0, 285.05 - OZ, 0.7, 0.7, 0.8, { color: '#6d8a70' });
  // the fire doors between the library tunnel and the steam run, held open
  ik.box('steel', -34.5 - OX, 0, 284.4 - OZ, -34.38 - OX, 2.35, 284.6 - OZ, { color: '#7a7e80' }); ik.box('steel', -32.12 - OX, 0, 284.4 - OZ, -32 - OX, 2.35, 284.6 - OZ, { color: '#7a7e80' });
  ik.box('steel', -34.5 - OX, 2.35, 284.4 - OZ, -32 - OX, 2.6, 284.6 - OZ, { color: '#7a7e80' });
  ik.box('paint', -34.48 - OX, 0.02, 283.2 - OZ, -34.43 - OX, 2.3, 284.38 - OZ, { color: '#8e3b2e' }); ik.box('paint', -32.07 - OX, 0.02, 283.2 - OZ, -32.02 - OX, 2.3, 284.38 - OZ, { color: '#8e3b2e' });

  // ------------------------------------------------------------------ bake the light
  const lit = lighter(lights), out = [0, 0, 0];
  const open = G.open;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const [, b] of ik.buckets) {
    const sp = b.spec; if (sp.glow || sp.clear !== undefined || sp.window) continue;
    const P = b.p, N = b.n, C = b.c;
    for (let v = 0; v < P.length; v += 3) {
      const x = P[v] + OX, y = P[v + 1], z = P[v + 2] + OZ, nx = N[v], ny = N[v + 1], nz = N[v + 2];
      lit(x, y, z, nx, ny, nz, out);
      let ao;
      if (Math.abs(ny) < 0.5) ao = 0.6 + 0.4 * sm(0, 0.8, y);
      else { let rk = 0; if (!open(x + 0.32, z)) rk++; if (!open(x - 0.32, z)) rk++; if (!open(x, z + 0.32)) rk++; if (!open(x, z - 0.32)) rk++; ao = 1 - 0.13 * rk; }
      const hsh = Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453, n = 0.92 + 0.12 * (hsh - Math.floor(hsh));
      const k = ao * n;
      C[v] *= out[0] * k; C[v + 1] *= out[1] * k; C[v + 2] *= out[2] * k;
    }
    bakeMat(b.mat);
  }
  for (const s of signs) {                              // signs glow with the light where they hang
    lit(s.x, s.y, s.z, s.nx, 0, s.nz, out);
    const m = s.me.material; m.emissive = new THREE.Color(out[0], out[1], out[2]).multiplyScalar(0.85 * s.k); m.emissiveMap = m.map; m.color.setScalar(0.2);
  }
  ik.lights.push(...[0, 1, 2, 3].map(() => ({ x: 0, y: 2, z: 0, color: '#ffb46a', k: 0, dist: 8 })));   // the pool the manager lends (placed per frame)

  // ------------------------------------------------------------------ things that move
  const R = ik.tunnel = { lights, lit, flags, I, g, FLICK, rimMesh, t: 0, sights: null, assign: [], want: null, lightT: 0, hotT: 0, knockT: 6, dripT: 1, rustleT: 14 };
  // failing bulbs
  for (const f of FLICK) {
    const me = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    me.position.set(f.x - OX, f.y, f.z - OZ); ik.root.add(me); f.me = me;
  }
  // the book conveyor's trays (one mesh slid along, a tray-spacing at a time)
  {
    const gs = [], rb = rng(9);
    for (let x = -84; x <= -26.4; x += 2.5) {
      const t = new THREE.BoxGeometry(0.42, 0.04, 0.34); t.translate(x - OX, 2.26, 285.05 - OZ); gs.push(t);
      for (const s of [-1, 1]) { const w = new THREE.BoxGeometry(0.42, 0.1, 0.015); w.translate(x - OX, 2.31, 285.05 + s * 0.165 - OZ); gs.push(w); }
      const n = Math.floor(rb() * 4); for (let k = 0; k < n; k++) { const bw = 0.05 + rb() * 0.05, bk = new THREE.BoxGeometry(bw, 0.2 + rb() * 0.06, 0.26); bk.translate(x - 0.15 + k * 0.09 - OX, 2.38, 285.05 - OZ); gs.push(bk); }
      gs.push(new THREE.BoxGeometry(0.02, 0.14, 0.02).translate(x - OX, 2.36, 284.85 - OZ));
    }
    const geo = mergeGeometries(gs); gs.forEach(x => x.dispose());
    lit(-55, 2.3, 285.05, 0, -1, 0, out);
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7d8287', roughness: 0.6, metalness: 0.3, emissive: new THREE.Color(out[0], out[1], out[2]).multiplyScalar(0.55) }));
    ik.root.add(me); R.trays = me;
  }
  // the map, tucked behind the pipe (and its glint)
  {
    const tex = canvasTex(128, 96, (c, w, h) => { c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a3f22'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 10); c.lineTo(20, 86); c.moveTo(20, 30); c.lineTo(70, 30); c.moveTo(20, 60); c.lineTo(100, 60); c.lineTo(100, 80); c.stroke(); c.fillStyle = '#a33'; c.font = '700 14px serif'; c.fillText('X', 66, 36); c.strokeStyle = 'rgba(90,63,34,0.35)'; c.beginPath(); c.moveTo(64, 0); c.lineTo(64, h); c.moveTo(0, 48); c.lineTo(w, 48); c.stroke(); });
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.008), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.32 }));
    paper.position.set(-39.2 - OX, 1.43, 191.93 - OZ); paper.rotation.set(0.12, Math.PI, -0.18); ik.root.add(paper);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.25, 'rgba(255,230,170,0.5)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(30, 4, 4, 56); c.fillRect(4, 30, 56, 4); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    gl.material.fog = false;                            // (the game's fog chunk is for meshes)
    gl.position.set(-39.15 - OX, 1.58, 191.85 - OZ); gl.scale.setScalar(0.28); ik.root.add(gl);
    R.paper = paper; R.glint = gl;
    paper.visible = gl.visible = !flags['tunnels-map'];
  }
  // steam
  R.steam = makeSteam(ik, q === 'low' ? 90 : 160);
  R.emit = [
    { x: -33.5, y: 0.05, z: -36, v: [0, 0.7, 0], s: 0.9, rate: 5, life: 2.6, k: 1 },          // the junction's grate
    { x: -32.4, y: 2.0, z: 40, v: [-0.3, 0.25, 0], s: 0.5, rate: 3, life: 1.8, k: 0.8 },     // a weeping flange
    { x: -32.45, y: 1.98, z: 145, v: [-0.5, 0.3, 0], s: 0.6, rate: 8, life: 2.0, k: 1 },     // the 1934 main
    { x: -33.3, y: 0.05, z: 214, v: [0, 0.6, 0], s: 0.8, rate: 3, life: 2.4, k: 0.9 },       // a drain
    { x: -35.35, y: 2.5, z: 115.2, v: [0, 1.1, 0], s: 0.5, rate: 0, life: 1.4, k: 1, puff: 9 }, // relief valve
    { x: -10, y: 0.05, z: 234, v: [0, 0.45, 0], s: 0.7, rate: 1.5, life: 2.6, k: 0.7 },      // the dark passage
    { x: -32.5, y: 1.45, z: 168, v: [-5.2, 0.35, 0], s: 0.5, rate: 0, life: 0.9, k: 1.3, burst: true },
  ];
  // the Wumpus
  R.wumpus = makeWumpus(); R.wumpus.visible = false; ik.root.add(R.wumpus);
  ik.onUpdate((dt, t, game, it) => update(R, dt, t, game, it));
  // spots: the map, the den
  ik.spot('tunnels-map', -39.2 - OX, 191.2 - OZ, 'Pull out the folded paper', (game, s, mgr) => takeMap(R, game, mgr), { r: 1.4 });
  ik.spot('wumpus-den', 10.6 - OX, 235.4 - OZ, 'Look closer at the nest', (game) => den(game), { r: 1.6 });
  ik.spot('tunnel-phone', -31.3 - OX, -45.2 - OZ, 'Pick up the phone', (game) => game.hud.toast('Wall phone', 'A dial tone, then a click and a tired voice: "Plant. Who is this?" You hang up very quietly.', 4200), { r: 1.3 });
  ik.spot('tunnel-valve17', -32.9 - OX, 168 - OZ, 'Read the note on the valve', (game) => game.hud.toast('Valve 17', 'Taped to the pipe: "BLOWS EVERY FEW SECONDS. WAIT FOR THE HISS, THEN GO."', 4000), { r: 1.2 });
}

// ---------------------------------------------------------------------------------------------- steam particles
function makeSteam(ik, N) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), al = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(al, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 400 }, uFog: { value: new THREE.Vector3(6, 60, 0) }, uFogCol: { value: new THREE.Color('#100c09') } },
    vertexShader: /* glsl */`
      attribute vec3 aCol; attribute float aSize; attribute float aAlpha; uniform float uScale;
      varying vec3 vCol; varying float vA; varying float vD;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vD = -mv.z;
        gl_PointSize = aSize * uScale / max(0.3, -mv.z); vCol = aCol; vA = aAlpha; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uFog; uniform vec3 uFogCol; varying vec3 vCol; varying float vA; varying float vD;
      void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard;
        float a = vA * (1.0 - r) * (1.0 - r); float f = smoothstep(uFog.x, uFog.y, vD);
        gl_FragColor = vec4(mix(vCol, uFogCol, f), a * (1.0 - f)); }`,
  });
  const me = new THREE.Points(geo, mat); me.frustumCulled = false; me.renderOrder = 4; me.name = 'tunnel-steam';
  ik.root.add(me);
  const P = []; for (let i = 0; i < N; i++) P.push({ life: 0, t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, k: 0, c: [0, 0, 0] });
  return { me, P, pos, col, sz, al, geo, next: 0 };
}
function spawn(S, e, R, k = 1) {
  const p = S.P[S.next]; S.next = (S.next + 1) % S.P.length;
  const j = () => (Math.random() - 0.5);
  p.x = e.x + j() * 0.1; p.y = e.y + j() * 0.06; p.z = e.z + j() * 0.1;
  p.vx = e.v[0] * (0.8 + Math.random() * 0.4) + j() * 0.25; p.vy = e.v[1] * (0.8 + Math.random() * 0.4) + j() * 0.12; p.vz = e.v[2] + j() * (e.burst ? 1.2 : 0.25);
  p.life = e.life * (0.75 + Math.random() * 0.5); p.t = 0; p.s = e.s * (0.8 + Math.random() * 0.4); p.k = e.k * k;
  R.lit(p.x, p.y + 0.3, p.z, 0, 1, 0, p.c);
}

// ---------------------------------------------------------------------------------------------- the Wumpus
function makeWumpus() {
  const g = new THREE.Group(); g.name = 'wumpus';
  const fur = new THREE.MeshStandardMaterial({ color: '#2b211a', roughness: 1 });
  const shag = (geo, amp, seed) => { const r = rng(seed), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * amp; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
  const body = new THREE.Mesh(shag(new THREE.IcosahedronGeometry(0.3, 2), 0.28, 3), fur); body.scale.set(0.85, 0.72, 1.45); body.position.y = 0.26; g.add(body);
  const head = new THREE.Mesh(shag(new THREE.IcosahedronGeometry(0.17, 1), 0.3, 4), fur); head.position.set(0, 0.36, 0.42); g.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), fur); e.position.set(s * 0.09, 0.5, 0.4); e.rotation.z = -s * 0.35; g.add(e); }
  const tail = new THREE.Mesh(shag(new THREE.ConeGeometry(0.09, 0.62, 7), 0.3, 5), fur); tail.position.set(0, 0.3, -0.62); tail.rotation.x = -1.2; g.add(tail);
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.72, 0.22).multiplyScalar(5), fog: false });   // eyes shine through the dark
  const gc = document.createElement('canvas'); gc.width = gc.height = 64;
  const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,200,110,1)'); gr.addColorStop(0.25, 'rgba(255,170,60,0.55)'); gr.addColorStop(1, 'rgba(255,140,30,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const glowM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  glowM.map.colorSpace = THREE.SRGBColorSpace;
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), eyeM); e.position.set(s * 0.065, 0.4, 0.56); g.add(e); eyes.push(e);
    const h = new THREE.Sprite(glowM); h.scale.set(0.2, 0.2, 1); e.add(h);           // a glint you can see from down the passage
  }
  g.userData = { body: [body, head, tail, ...g.children.filter(c => c.geometry && c.geometry.type === 'ConeGeometry')], eyes, eyeM };
  return g;
}
const SIGHTS = [
  { id: 1, zone: (x, z) => (x > -34.6 && x < -31.9 && z > 6 && z < 34) || (z > 18.9 && z < 21.1 && x > -32 && x < 1), peek: [5.3, 1.1, 20.2], path: [[5.3, 20.2], [6.4, 20.1], [7.8, 19.8]], y0: 0.95, look: true,
    say: 'Two eyes, low in the rubble at the end of the passage. Then nothing.' },
  { id: 2, zone: (x, z) => x > -34.6 && x < -31.9 && ((z > 166 && z < 183) || (z > 199 && z < 216)), dyn: true,
    say: 'Something low and fast just shot out of the side passage and down the tunnel.' },
  { id: 3, zone: (x, z) => z > 232.9 && z < 235.1 && x > -31 && x < -7, peek: [4.6, 0, 234], path: [[4.6, 234], [8.2, 233.6], [12.7, 232.4]], y0: 0, look: true,
    say: 'It went into the dark at the end of the passage.' },
];

// ---------------------------------------------------------------------------------------------- enter / exit
let AUD = null;
export function outside(game, interiors) {
  // the hatches in the lawn and paving: diamond plate in a frame, a lift ring; door 0 breathes steam
  const gs = [];
  for (const d of meta.doors) {
    const [x, z] = d.at;
    if (d.stair) {
      // a stairway's cellar doors: two sloping diamond-plate leaves on a concrete curb, low end toward you
      const ry = Math.atan2(d.n[0], d.n[1]) - Math.PI / 2;     // local +x = the door's outward normal
      const put = (gg) => { gg.rotateY(ry); gg.translate(x, 0, z); gs.push(gg); };
      const curb = new THREE.BoxGeometry(1.9, 0.12, 1.6); curb.translate(0, 0.06, 0); put(curb);
      for (const s of [-1, 1]) {
        const lf = new THREE.BoxGeometry(1.7, 0.05, 0.69), p = lf.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.12 + 0.3 * (0.5 - p.getX(i) / 1.7));   // high at the back
        lf.computeVertexNormals(); lf.translate(0, 0, s * 0.355); put(lf);
        const hd = new THREE.TorusGeometry(0.07, 0.013, 5, 12, Math.PI); hd.rotateY(Math.PI / 2); hd.translate(0.55, 0.2, s * 0.12); put(hd);
      }
      continue;
    }
    const fr = new THREE.BoxGeometry(1.16, 0.05, 1.16); fr.translate(x, 0.0, z); gs.push(fr);
    const pl = new THREE.BoxGeometry(1.0, 0.05, 1.0); pl.translate(x, 0.012, z); gs.push(pl);
    const ring = new THREE.TorusGeometry(0.06, 0.012, 5, 12); ring.rotateX(Math.PI / 2); ring.translate(x + 0.36, 0.04, z); gs.push(ring);
    for (const s of [-1, 1]) { const h = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8); h.rotateZ(Math.PI / 2); h.translate(x + s * 0.3, 0.035, z - 0.52); gs.push(h); }
  }
  // keep the grass blades off the plates and curbs
  if (game.grass && game.grass.cut) game.grass.cut(meta.doors.map((d) => {
    const [x, z] = d.at, hx = d.stair ? 1.0 : 0.62, hz = d.stair ? 0.85 : 0.62;
    const ux = d.stair ? d.n[0] : 1, uz = d.stair ? d.n[1] : 0;           // a stair curb's long side runs along its normal
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [(x + a * hx * ux - b * hz * uz) * 10, (z + a * hx * uz + b * hz * ux) * 10]);
  }));
  const nonIdx = gs.map(x => x.index ? x.toNonIndexed() : x); gs.forEach(x => x.dispose());
  for (const x of nonIdx) { const uv = x.attributes.uv, p = x.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 2, p.getZ(i) * 2 + p.getY(i)); }
  const geo = mergeGeometries(nonIdx); nonIdx.forEach(x => x.dispose());
  const mat = fogify(new THREE.MeshStandardMaterial({ map: diamond(), color: new THREE.Color(1.4, 1.42, 1.45), metalness: 0.05, roughness: 0.65 }));   // (pale galvanised steel, worn, not a mirror: the texture alone is so dark that the plate read as a hole at night)
  const me = new THREE.Mesh(geo, mat); me.receiveShadow = true; me.name = 'tunnel-hatches'; game.scene.add(me);
  // warm light from the seams of the Quad hatch at night
  const seamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.58, 0.25).multiplyScalar(2.2), transparent: true, opacity: 0 });
  const seam = new THREE.Mesh(new THREE.RingGeometry(0.69, 0.72, 4, 1), seamM); seam.rotation.set(-Math.PI / 2, 0, Math.PI / 4); seam.position.set(-30, 0.04, -40); seam.scale.set(1, 1, 1); game.scene.add(seam);
  // the steam plume
  const N = 22, pos = new Float32Array(N * 3), al = new Float32Array(N), sz = new Float32Array(N), P = [];
  for (let i = 0; i < N; i++) P.push({ t: i / N * 3.2, life: 3.2, x: 0, y: 0, z: 0, s: 1 });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aAlpha', new THREE.BufferAttribute(al, 1).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aSize', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 400 }, uCol: { value: new THREE.Color('#e9ecef') } },
    vertexShader: /* glsl */`
      #include <common>
      attribute float aAlpha; attribute float aSize; uniform float uScale; varying float vA;
      void main() { vec4 w = terrainLift(modelMatrix * vec4(position, 1.0)); vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uScale / max(0.5, -mv.z); vA = aAlpha; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCol; varying float vA;
      void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; gl_FragColor = vec4(uCol, vA * (1.0 - r) * (1.0 - r)); }`,
  });
  const plume = new THREE.Points(pg, pm); plume.frustumCulled = false; plume.renderOrder = 3; plume.name = 'tunnel-plume'; game.scene.add(plume);
  const day = new THREE.Color('#e7eaee'), night = new THREE.Color('#6b6058');
  interiors.on('enter', (e) => { if (e.id === meta.id) onEnter(game, interiors); });
  interiors.on('exit', (e) => { if (e.id === meta.id) onExit(game, interiors); });
  return (dt, inside) => {
    const pl = game.player.pos, near = !inside && Math.hypot(pl.x + 30, pl.z + 40) < 110;
    plume.visible = near; me.visible = !inside;
    const n = U.uNight ? U.uNight.value : 0;
    seamM.opacity = inside ? 0 : Math.max(0, (n - 0.35) * 1.6) * (0.75 + 0.25 * Math.sin(performance.now() * 0.003));
    if (!near) return;
    pm.uniforms.uCol.value.copy(day).lerp(night, n);
    pm.uniforms.uScale.value = game.renderer.domElement.height * 0.5 * game.camera.projectionMatrix.elements[5];
    const wind = game.weather && game.weather.cur ? Math.min(1.5, (game.weather.cur.wind || 0) * 0.15) : 0.2;
    for (let i = 0; i < N; i++) {
      const p = P[i]; p.t += dt;
      if (p.t >= p.life) { p.t = 0; p.x = -30 + (Math.random() - 0.5) * 0.7; p.z = -40 + (Math.random() - 0.5) * 0.7; p.y = 0.04; p.s = 0.6 + Math.random() * 0.5; }
      const u = p.t / p.life;
      p.y += dt * (0.55 - u * 0.25); p.x += dt * (0.12 + wind * 0.4); p.z += dt * 0.05;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      al[i] = Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u) * 0.22; sz[i] = p.s * (0.5 + u * 1.6);
    }
    pg.attributes.position.needsUpdate = pg.attributes.aAlpha.needsUpdate = pg.attributes.aSize.needsUpdate = true;
  };
}
function onEnter(game, I) {
  const it = I.inside && I.inside.it, R = it && it.ik.tunnel; if (!R) return;
  R.sights = SIGHTS.map(s => ({ ...s, st: 'wait', t: 0 }));
  if (I.flags['tunnels-map']) { const sp = it.spotsW.find(s => s.id === 'tunnels-map'); if (sp) sp.r = -1; }
  R.burstT = 2; R.hotT = 0; R.knockT = 6; R.dripT = 1; R.rustleT = 14; R.lightT = 0; R.assign = [];
  if (!I.flags.tunnels) { I.setFlag('tunnels'); setTimeout(() => game.fun && game.fun.secrets && game.fun.secrets.found('tunnels'), 900); }
  const A = game.activities && game.activities.audio;
  if (A) { AUD = AUD || new TunnelAudio(A); AUD.start(); }
  game.hud.miniOverride = (c, H) => drawMap(game, I, c, H);
}
function onExit(game) {
  if (AUD) AUD.stop();
  game.hud.miniOverride = null;
}
function takeMap(R, game, I) {
  if (I.flags['tunnels-map']) return;
  I.setFlag('tunnels-map');
  R.paper.visible = R.glint.visible = false;
  const sp = I.inside && I.inside.it.spotsW.find(s => s.id === 'tunnels-map'); if (sp) sp.r = -1;
  const F = game.fun;
  if (F) {
    F.ui.showSplash('Found', 'The Tunnel Map', 'Hand-drawn in four colours of ink by students who came before you: every run, every ladder, and a note in the corner. Your minimap works down here now.', '<span style="font-size:44px">🗺</span>');
    F.sfx.itemGet(); setTimeout(() => F.award(150, 'The Tunnel Map'), 1400);
  } else game.hud.toast('The Tunnel Map', 'Hand-drawn by students who came before you. Your minimap works down here now.', 4000);
}
function den(game) {
  const F = game.fun;
  if (F && F.secrets && !F.secrets.s.wumpus) { F.secrets.found('wumpus'); if (AUD) AUD.shot('rustle', 0.6, 1.2); return; }
  game.hud.toast('The nest', 'Still warm. Whatever it is, it isn\'t coming back while you\'re here.', 3200);
}

// ---------------------------------------------------------------------------------------------- per frame
const _v = new THREE.Vector3(), _f = new THREE.Vector3();
function update(R, dt, t, g, it) {
  R.t += dt;
  const P = g.player.pos, cam = g.camera, I = R.I;
  const px = P.x, pz = P.z;
  cam.getWorldDirection(_f);
  const right = [-_f.z, _f.x];                       // the camera's right, for panning sounds
  const panTo = (x, z) => { const dx = x - cam.position.x, dz = z - cam.position.z, d = Math.hypot(dx, dz) || 1; return Math.max(-0.9, Math.min(0.9, (dx * right[0] + dz * right[1]) / d)); };
  // the lights the manager lends: the bulbs nearest you (that you can see), faded across as you walk
  const pool = I.pool.slice(0, Math.min(4, g.quality.key === 'low' ? 3 : 8));
  R.lightT -= dt;
  if (R.lightT <= 0) {
    R.lightT = 0.2;
    const G = grid(), cand = [];
    for (const L of R.lights) {
      if (!L.I || L.kind !== 'bulb' && L.c !== FLUO) continue;
      const d = Math.hypot(L.x - px, L.z - pz); if (d > 16) continue;
      let ok = true; const n = Math.ceil(d / 0.5); for (let s = 1; s < n && ok; s++) { const u = s / n; if (!G.at(px + (L.x - px) * u, pz + (L.z - pz) * u)) ok = false; }
      if (ok) cand.push([d, L]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    R.want = cand.slice(0, pool.length).map(c => c[1]);
  }
  pool.forEach((l, i) => {
    const a = R.assign[i] || (R.assign[i] = { L: null, k: 0 });
    const keep = a.L && R.want && R.want.includes(a.L);
    if (!keep && a.k < 0.02) { a.L = (R.want || []).find(L => !R.assign.some(b => b.L === L)) || null; }
    const target = keep || (a.L && !R.assign.some((b, j) => j !== i && b.L === a.L) && R.want && R.want.includes(a.L)) ? 1 : 0;
    a.k += (target - a.k) * Math.min(1, dt * (target ? 5 : 8));
    if (!a.L) { l.intensity = 0; return; }
    const fl = a.L.flick ? flickAt(R.t, 1) : 1, fluo = a.L.c === FLUO;
    l.position.set(a.L.x, a.L.y, a.L.z); l.color.setRGB(...(fluo ? [0.86, 0.95, 1] : [1, 0.7, 0.42])); l.distance = 8; l.decay = 2;
    l.intensity = a.k * fl * (fluo ? 1.6 : 2.6);
  });
  // failing bulbs
  for (const f of R.FLICK) { const k = flickAt(R.t + f.seed, f.k); f.me.material.color.setRGB(1, 0.72, 0.44).multiplyScalar(0.25 + 5.2 * k); }
  // daylight (or streetlight) round the hatches
  const n = U.uNight ? U.uNight.value : 0;
  R.rimMesh.material.color.setRGB(1, 0.96, 0.88).multiplyScalar(3.2 * (1 - n) + 0.5 * n);
  // the book trays creep toward the UGL
  if (R.trays) R.trays.position.x = (R.t * 0.4) % 2.5;
  if (R.glint.visible) { const s = 0.2 + 0.12 * Math.max(0, Math.sin(R.t * 2.2)) ** 6; R.glint.scale.setScalar(s); R.glint.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(R.t * 2.2)) ** 4; }
  // steam: emitters near you
  const S = R.steam;
  R.burstT -= dt;
  const cyc = 7, ph = ((R.t + 3) % cyc), bursting = ph > 5.2 && ph < 6.5, warn = ph > 4.5 && ph < 5.2;
  let hiss = 0, hissPan = 0;
  for (const e of R.emit) {
    const d = Math.hypot(e.x - px, e.z - pz); if (d > 24) continue;
    let rate = e.rate;
    if (e.burst) rate = bursting ? 46 : 0;
    if (e.puff) { e.pt = (e.pt ?? 3) - dt; if (e.pt < 0) { e.pt = 5 + Math.random() * 4; for (let i = 0; i < e.puff; i++) spawn(S, e, R); if (AUD) AUD.shot('puff', panTo(e.x, e.z), 1 / (1 + d / 5)); } }
    e.acc = (e.acc || 0) + rate * dt; while (e.acc >= 1) { e.acc -= 1; spawn(S, e, R); }
    const h = (e.burst ? (bursting ? 1.6 : warn ? 0.35 : 0) : rate * 0.03) / (1 + d * d / 16);
    if (h > hiss) { hiss = h; hissPan = panTo(e.x, e.z); }
  }
  if (AUD) { AUD.hiss(Math.min(0.5, hiss * 0.5), hissPan); if (warn && !R.warned) { R.warned = true; const d = Math.hypot(-32.5 - px, 168 - pz); if (d < 24) AUD.shot('whistle', panTo(-32.5, 168), 1 / (1 + d / 6)); } if (!warn) R.warned = false; }
  // the burst: walk into it and it shoves you back
  R.hotT -= dt;
  if (bursting && ph > 5.35 && px > -34.6 && px < -31.9 && Math.abs(pz - 168) < 0.9 && P.y < 1.6) {
    const s = pz < 168 ? -1 : 1; g.player.pos.z = 168 + s * 1.0; g.player.speed = 0; g.player.stun = 0.45;
    if (R.hotT <= 0) { R.hotT = 12; g.hud.toast('Hot!', 'Valve 17 blows right across the tunnel. Steam in these pipes runs to 400 °F. Wait for it to stop.', 3200); if (AUD) AUD.shot('burst', 0, 1.2); }
  }
  // integrate the particles
  const scale = g.renderer.domElement.height * 0.5 * cam.projectionMatrix.elements[5];
  S.me.material.uniforms.uScale.value = scale;
  for (let i = 0; i < S.P.length; i++) {
    const p = S.P[i];
    if (p.t >= p.life) { S.al[i] = 0; continue; }
    p.t += dt; const u = Math.min(1, p.t / p.life);
    p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; p.vy += dt * 0.35;
    p.x += p.vx * dt; p.y = Math.min(2.5, p.y + p.vy * dt); p.z += p.vz * dt;
    S.pos[i * 3] = p.x - OX; S.pos[i * 3 + 1] = p.y; S.pos[i * 3 + 2] = p.z - OZ;
    S.col[i * 3] = p.c[0] * 0.75 + 0.03; S.col[i * 3 + 1] = p.c[1] * 0.75 + 0.03; S.col[i * 3 + 2] = p.c[2] * 0.75 + 0.035;
    S.sz[i] = p.s * (0.35 + u * 1.3); S.al[i] = p.k * 0.42 * Math.min(1, u * 5) * (1 - u);
  }
  for (const k of ['position', 'aCol', 'aSize', 'aAlpha']) S.geo.attributes[k].needsUpdate = true;
  // the Wumpus
  wumpus(R, dt, g, panTo);
  // sounds of the place: water hammer, drips in the old runs, something moving behind you
  if (AUD) {
    const Rc = rectAt(px, pz), old = Rc && (Rc.s === 4 || Rc.s === 5);
    R.knockT -= dt; if (R.knockT < 0) { R.knockT = 9 + Math.random() * 14; AUD.shot('knock', (Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 0.5); }
    if (old) { R.dripT -= dt; if (R.dripT < 0) { R.dripT = 0.8 + Math.random() * 2.4; AUD.shot('drip', (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.6); } }
    R.rustleT -= dt; if (R.rustleT < 0) { R.rustleT = 14 + Math.random() * 18; if (old) AUD.shot('rustle', Math.random() > 0.5 ? 0.85 : -0.85, 0.35); }
  }
}
function flickAt(t, k) {
  const a = Math.sin(t * 13.1) * Math.sin(t * 7.3 + 1.3) + Math.sin(t * 2.1) * 0.6;
  const on = a > -0.35 ? 1 : 0.05, buzz = 0.85 + 0.15 * Math.sin(t * 120);
  return on * buzz * k;
}
function wumpus(R, dt, g, panTo) {
  const W = R.wumpus, U2 = W.userData, P = g.player.pos, cam = g.camera, I = R.I;
  if (!R.sights) return;
  let any = false;
  for (const s of R.sights) {
    if (s.st === 'gone') continue;
    if (s.st === 'wait') {
      if (!s.zone(P.x, P.z) || R.sights.some(o => o !== s && (o.st === 'peek' || o.st === 'run'))) continue;
      if (s.dyn) {
        if (P.x < -34.6 || (P.z > 189 && P.z < 193)) continue;
        const north = P.z < 191;
        s.path = [[-39.6, 191], [-33.6, 191], [-33.3, north ? 213.8 : 168.2]]; s.y0 = 0;
        s.st = 'run'; s.t = 0; s.seg = 0; s.u = 0;
        if (AUD) AUD.shot('scurry', panTo(-35, 191), 1);
      } else { s.st = 'peek'; s.t = 0; if (AUD) AUD.shot('rustle', panTo(s.peek[0], s.peek[2]), 0.7); }
      W.position.set(s.path[0][0] - OX, s.y0 || 0, s.path[0][1] - OZ);
    }
    any = true; s.t += dt;
    if (s.st === 'peek') {
      const [x, y, z] = s.peek;
      W.position.set(x - OX, s.y0, z - OZ);
      W.rotation.y = Math.atan2(P.x - x, P.z - z);
      for (const b of U2.body) b.visible = true;
      const blink = (s.t > 1.1 && s.t < 1.22) || (s.t > 2.7 && s.t < 2.8);
      for (const e of U2.eyes) e.scale.set(1, blink ? 0.1 : 1, 1);
      _v.set(x, y + 0.4, z).sub(cam.position).normalize();
      const looking = _v.dot(cam.getWorldDirection(_f)) > 0.93, d = Math.hypot(P.x - x, P.z - z);
      s.seen = (s.seen || 0) + (looking ? dt : 0);
      if (d < 9 || s.seen > 1.3 || s.t > 8) { s.st = 'run'; s.t = 0; s.seg = 0; s.u = 0; if (AUD) AUD.shot('scurry', panTo(x, z), 1); }
    } else if (s.st === 'run') {
      const a = s.path[s.seg], b = s.path[s.seg + 1];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sp = s.dyn ? 7.5 : 5;
      s.u += dt * sp / L;
      if (s.u >= 1) { s.u = 0; s.seg++; if (s.seg >= s.path.length - 1) { s.st = 'fade'; s.t = 0; } }
      const a2 = s.path[Math.min(s.seg, s.path.length - 2)], b2 = s.path[Math.min(s.seg + 1, s.path.length - 1)], u = s.st === 'fade' ? 1 : s.u;
      const x = a2[0] + (b2[0] - a2[0]) * u, z = a2[1] + (b2[1] - a2[1]) * u;
      const y = (s.y0 || 0) * (1 - (s.seg + u) / (s.path.length - 1));
      W.position.set(x - OX, y + Math.abs(Math.sin(R.t * 22)) * 0.05, z - OZ);
      W.rotation.y = Math.atan2(b2[0] - a2[0], b2[1] - a2[1]);
      for (const e of U2.eyes) e.scale.set(1, 1, 1);
      if (!s.counted) {
        s.counted = true;
        if (!I.flags['wumpus-' + s.id]) { I.setFlag('wumpus-' + s.id); g.hud.toast('What was that?', s.say, 3400); }
      }
    } else if (s.st === 'fade') {
      const k = Math.max(0, 1 - s.t / 0.3);
      for (const e of U2.eyes) e.scale.setScalar(k);
      for (const b of U2.body) b.visible = k > 0.5;
      if (k <= 0) { s.st = 'gone'; any = false; W.visible = false; continue; }
    }
    W.visible = true;
    break;
  }
  if (!any && !R.sights.some(s => s.st === 'peek' || s.st === 'run' || s.st === 'fade')) W.visible = false;
}

// ---------------------------------------------------------------------------------------------- the map (minimap)
let MAPCV = null;
const MS = 3;                                          // map pixels per metre
function mapCanvas() {
  if (MAPCV) return MAPCV;
  const G = grid(), w = NX * CS * MS, h = NZ * CS * MS, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'), r = rng(12);
  c.fillStyle = 'rgba(120,86,48,0.16)';
  for (const R of RECTS) c.fillRect((R.r[0] - GX0) * MS, (R.r[1] - GZ0) * MS, (R.r[2] - R.r[0]) * MS, (R.r[3] - R.r[1]) * MS);
  c.strokeStyle = '#4a321c'; c.lineWidth = 1.6; c.lineCap = 'round';
  c.beginPath();
  const edge = (x0, z0, x1, z1) => { const j = () => (r() - 0.5) * 0.7; c.moveTo((x0 - GX0) * MS + j(), (z0 - GZ0) * MS + j()); c.lineTo((x1 - GX0) * MS + j(), (z1 - GZ0) * MS + j()); };
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) {
    if (!G.bs[k * NX + i]) continue;
    const x = GX0 + i * CS, z = GZ0 + k * CS;
    if (!G.at(x + CS * 0.5, z - CS * 0.5)) edge(x, z, x + CS, z);
    if (!G.at(x + CS * 0.5, z + CS * 1.5)) edge(x, z + CS, x + CS, z + CS);
    if (!G.at(x - CS * 0.5, z + CS * 0.5)) edge(x, z, x, z + CS);
    if (!G.at(x + CS * 1.5, z + CS * 0.5)) edge(x + CS, z, x + CS, z + CS);
  }
  c.stroke();
  // ladders: little rungs; the burst valve; the collapse
  c.strokeStyle = '#7a2a1c'; c.lineWidth = 1.2;
  for (const S of SHAFTS) { const x = ((S.r[0] + S.r[2]) / 2 - GX0) * MS, z = ((S.r[1] + S.r[3]) / 2 - GZ0) * MS; c.strokeRect(x - 3, z - 3, 6, 6); c.beginPath(); c.moveTo(x - 3, z); c.lineTo(x + 3, z); c.stroke(); }
  MAPCV = cv; return cv;
}
const MAP_LABELS = [
  [-44, -164, 'UNION'], [-63, -201, 'ALTGELD'], [-25, -40, 'the hatch ✕'], [-50, 88, 'LINCOLN'], [-6, 108, 'FOELLINGER'],
  [-44, 191, 'Gregory (sealed)'], [6, 15, 'caved in'], [-30, 168, 'HOT!'], [-33, 124, '1934'], [9, 240, 'here be Wumpus'],
  [-22, 292, 'UGL'], [-84, 292, 'MAIN LIB'], [-33, -203, 'sealed'],
];
function drawMap(g, I, c, H) {
  const P = g.player.pos, yaw = g.rig.yaw, S = 3.4;
  c.save(); c.clearRect(0, 0, 2 * H, 2 * H); c.beginPath(); c.roundRect(0, 0, 2 * H, 2 * H, 40); c.clip();
  if (!I.flags['tunnels-map']) {
    c.fillStyle = '#16130f'; c.fillRect(0, 0, 2 * H, 2 * H);
    c.fillStyle = 'rgba(255,240,210,0.08)'; for (let i = 0; i < 70; i++) c.fillRect(Math.random() * 2 * H, Math.random() * 2 * H, 3, 3);
    c.fillStyle = 'rgba(244,234,216,0.75)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 34px -apple-system, Arial, sans-serif'; c.fillText('NO SIGNAL', H, H - 20);
    c.font = '500 25px -apple-system, Arial, sans-serif'; c.fillStyle = 'rgba(244,234,216,0.5)'; c.fillText('underground', H, H + 20);
    c.restore(); return true;
  }
  const gr = c.createRadialGradient(H, H, H * 0.2, H, H, H * 1.3); gr.addColorStop(0, '#efe3c6'); gr.addColorStop(1, '#cdb88f');
  c.fillStyle = gr; c.fillRect(0, 0, 2 * H, 2 * H);
  c.save(); c.translate(H, H); c.rotate(-yaw); c.scale(S / MS, S / MS);
  c.drawImage(mapCanvas(), -(P.x - GX0) * MS, -(P.z - GZ0) * MS);
  c.restore();
  c.font = '700 25px "Bradley Hand", "Segoe Print", "Marker Felt", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  for (const [x, z, s] of MAP_LABELS) {
    const dx = (x - P.x) * S, dz = (z - P.z) * S, sx = H + cs * dx + sn * dz, sy = H - sn * dx + cs * dz;
    if (sx < -60 || sx > 2 * H + 60 || sy < -20 || sy > 2 * H + 20) continue;
    c.fillStyle = s === 'here be Wumpus' || s === 'HOT!' ? '#8a1c12' : '#3e2a16'; c.fillText(s, sx, sy);
  }
  c.save(); c.translate(H, H); c.rotate(g.player.facing - yaw);
  c.fillStyle = '#ff5f05'; c.strokeStyle = '#f4ead8'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke();
  c.restore();
  c.restore(); return true;
}

// ---------------------------------------------------------------------------------------------- sound
class TunnelAudio {
  constructor(a) { this.a = a; this.on = false; }
  start() {
    const c = this.a.ensure && this.a.ensure(); if (!c || this.on) return;
    this.c = c; this.on = true;
    const out = this.out = c.createGain(); out.gain.value = 0.0001; out.connect(this.a.master); out.gain.setTargetAtTime(1, c.currentTime, 0.6);
    if (!this.buf) { const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; br = (br + 0.02 * w) / 1.02; d[i] = w * 0.5 + br * 3; } this.buf = b; }
    const src = (off) => { const s = c.createBufferSource(); s.buffer = this.buf; s.loop = true; s.start(c.currentTime, off); return s; };
    const r = src(0), rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 90; rf.Q.value = 0.9; const rg = c.createGain(); rg.gain.value = 0.42; r.connect(rf); rf.connect(rg); rg.connect(out);
    const h = src(1.3), hf = c.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 5200; hf.Q.value = 0.55; const hg = this.hg = c.createGain(); hg.gain.value = 0; const hp = this.hp = c.createStereoPanner(); h.connect(hf); hf.connect(hg); hg.connect(hp); hp.connect(out);
    const o = c.createOscillator(); o.frequency.value = 120; const og = c.createGain(); og.gain.value = 0.006; o.connect(og); og.connect(out); o.start();
    this.srcs = [r, h, o];
  }
  stop() {
    if (!this.on) return; this.on = false;
    const c = this.c, out = this.out, srcs = this.srcs;
    out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
    setTimeout(() => { for (const s of srcs) { try { s.stop(); } catch { /* stopped */ } } out.disconnect(); }, 800);
  }
  hiss(level, pan) { if (!this.on) return; const t = this.c.currentTime; this.hg.gain.setTargetAtTime(level, t, 0.15); this.hp.pan.setTargetAtTime(pan, t, 0.15); }
  shot(kind, pan = 0, k = 1) {
    if (!this.on) return;
    const c = this.c, t0 = c.currentTime, p = c.createStereoPanner(); p.pan.value = pan; p.connect(this.out);
    const noise = (t, dur, f0, f1, gain, type = 'bandpass', q = 1) => {
      const s = c.createBufferSource(); s.buffer = this.buf; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(gain * k, t + Math.min(0.04, dur * 0.25)); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(gg); gg.connect(p); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
    };
    const tone = (t, dur, f, f1, gain, type = 'sine') => {
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const gg = c.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(gain * k, t + 0.006); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gg); gg.connect(p); o.start(t); o.stop(t + dur + 0.05);
    };
    switch (kind) {
      case 'knock': for (const dt of [0, 0.34]) { tone(t0 + dt, 0.32, 78, 42, 0.3); noise(t0 + dt, 0.18, 700, 300, 0.12, 'lowpass'); tone(t0 + dt, 0.5, 410, 400, 0.025, 'triangle'); } break;
      case 'drip': tone(t0, 0.09, 1500 + Math.random() * 900, 700, 0.05); tone(t0 + 0.07, 0.16, 2600 + Math.random() * 600, 2400, 0.012); break;
      case 'rustle': for (let i = 0; i < 9; i++) noise(t0 + Math.random() * 0.7, 0.04 + Math.random() * 0.06, 2600 + Math.random() * 3000, 2200, 0.05, 'bandpass', 1.4); break;
      case 'scurry': for (let i = 0; i < 16; i++) noise(t0 + i * 0.045 + Math.random() * 0.02, 0.03, 3200 + Math.random() * 2500, 3000, 0.07, 'bandpass', 2); noise(t0, 0.5, 1800, 900, 0.03); break;
      case 'puff': noise(t0, 0.7, 4200, 2600, 0.14, 'bandpass', 0.5); break;
      case 'whistle': tone(t0, 0.7, 1800, 2900, 0.02, 'sine'); noise(t0, 0.7, 6000, 6000, 0.05, 'bandpass', 3); break;
      case 'burst': noise(t0, 1.3, 3200, 2400, 0.4, 'bandpass', 0.4); noise(t0, 0.3, 200, 120, 0.2, 'lowpass'); break;
      case 'clank': tone(t0, 0.3, 520, 0, 0.08, 'triangle'); tone(t0, 0.2, 1390, 0, 0.04); break;
    }
    if ((kind === 'knock' || kind === 'drip' || kind === 'clank' || kind === 'scurry') && this.a.verb) { const sd = c.createGain(); sd.gain.value = 0.5; p.connect(sd); sd.connect(this.a.verb); setTimeout(() => sd.disconnect(), 4000); }   // the tunnel rings
    setTimeout(() => p.disconnect(), 4000);
  }
}
