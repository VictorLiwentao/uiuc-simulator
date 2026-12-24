// Boneyard Creek's open channel along the south edge of the Bardeen Quad: where it runs, how wide the water is and how
// far the terraced banks reach on each side, worked out once from the map data. The ground cuts a hole along this
// outline (ground.js), the lawn mask leaves it bare (grass.js), and the boneyard-creek landmark builds the stone
// terraces, water and bridges inside it. Everything else stays on the flat map: the hole is only drawn, and the
// channel is a water polygon for collision, so paths crossing it (the bridges) stay walkable.
import { ring } from './ring.js';

const BOX = [-140, -470, 130, -410];        // the open stretch between the Wright St and Mathews Ave culverts
const STEP = 1.0;                           // centreline sample spacing (m)
export const CREEK_DEPTH = 2.3;             // ground to water surface (m)
const BANK_MIN = 1.1, BANK_MAX = 6.5;        // water's edge to the top of the terraces (m)

const inBox = (x, z) => x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3];

// (tenths of a millimetre: the built game's map carries the result along, tools/lay.mjs)
const fine = (o) => { for (const k in o) if (typeof o[k] === 'number') o[k] = Math.round(o[k] * 1e4) / 1e4; };

export function creekChannel(world) {
  if (world._creek !== undefined) return world._creek;
  world._creek = null;
  // the creek line: the longest waterway inside the box
  let wi = -1, best = 0;
  (world.water || []).forEach(([, f], i) => {
    const r = ring(f); if (!r.every(p => inBox(p[0], p[1]))) return;
    let L = 0; for (let k = 1; k < r.length; k++) L += Math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]);
    if (L > best) { best = L; wi = i; }
  });
  if (wi < 0 || best < 100) return null;
  // its water surface polygon
  let ai = -1;
  world.areas.forEach(([cls, f], i) => { if (cls === 'water' && ai < 0) { const r = ring(f); if (r.length > 8 && r.every(p => inBox(p[0], p[1] + 0))) ai = i; } });
  const line = ring(world.water[wi][1]);
  const wpoly = ai >= 0 ? ring(world.areas[ai][1]) : null;

  // resample the centreline evenly, with a lightly smoothed tangent
  const pts = [];
  let acc = 0;
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az);
    while (acc <= L) { const t = acc / L; pts.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t }); acc += STEP; }
    acc -= L;
  }
  pts.push({ x: line[line.length - 1][0], z: line[line.length - 1][1] });
  const n = pts.length;
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < n - 1; i++) { pts[i].sx = (pts[i - 1].x + pts[i].x * 2 + pts[i + 1].x) / 4; pts[i].sz = (pts[i - 1].z + pts[i].z * 2 + pts[i + 1].z) / 4; }
  for (let i = 1; i < n - 1; i++) if (pts[i].sx !== undefined) { pts[i].x = pts[i].sx; pts[i].z = pts[i].sz; }
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 3)], b = pts[Math.min(n - 1, i + 3)];
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;
    pts[i].tx = dx / L; pts[i].tz = dz / L; pts[i].nx = -dz / L; pts[i].nz = dx / L;   // n: left of the flow
    pts[i].s = i * STEP;
  }

  // roads and paths that cross the line become bridges; the rest limit how far the banks reach
  const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return null;
    const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  };
  const bridges = [], near = [];
  world.roads.forEach(([cls, wdm, f], ri) => {
    const r = ring(f); if (!r.some(p => Math.abs(p[0] - (BOX[0] + BOX[2]) / 2) < 160 && p[1] > BOX[1] - 20 && p[1] < BOX[3] + 20)) return;
    let crossed = false;
    for (let k = 0; k + 1 < r.length && !crossed; k++) for (let i = 0; i + 1 < n; i++) {
      const t = segX(r[k][0], r[k][1], r[k + 1][0], r[k + 1][1], pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
      if (t === null) continue;
      const x = r[k][0] + (r[k + 1][0] - r[k][0]) * t, z = r[k][1] + (r[k + 1][1] - r[k][1]) * t;
      const L = Math.hypot(r[k + 1][0] - r[k][0], r[k + 1][1] - r[k][1]) || 1;
      bridges.push({ x, z, ax: (r[k + 1][0] - r[k][0]) / L, az: (r[k + 1][1] - r[k][1]) / L, w: Math.max(3.2, wdm / 10 + 1.2), road: ri, cls, i });
      crossed = true; break;
    }
    if (!crossed) near.push([r, wdm / 20]);
  });
  const blds = [];
  for (const b of world.b) { const r = ring(b[0]); if (r.some(p => inBox(p[0], p[1]))) blds.push(r); }
  const plazas = [];
  world.areas.forEach(([cls, f], i) => { if (i !== ai && cls !== 'grass') { const r = ring(f); if (r.some(p => inBox(p[0], p[1]))) plazas.push(r); } });
  const inPoly = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
  // a path that carries on in line with a bridge (the next piece of the same walk) does not limit the banks near it
  const inLine = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    return bridges.some(b => Math.abs((dx * b.ax + dz * b.az) / L) > 0.9 && segD(b.x, b.z, ax, az, bx, bz) < 14); };
  const nearSegs = [];
  for (const [r, hw] of near) for (let k = 0; k + 1 < r.length; k++) if (!inLine(r[k][0], r[k][1], r[k + 1][0], r[k + 1][1])) nearSegs.push([r[k][0], r[k][1], r[k + 1][0], r[k + 1][1], hw]);
  // (asked at some thousands of points: what a point is well clear of is passed over by its bounds)
  const box = (r, m) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const p of r) { x0 = Math.min(x0, p[0]); z0 = Math.min(z0, p[1]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[1]); } return [x0 - m, z0 - m, x1 + m, z1 + m]; };
  const clear = (b, x, z) => x < b[0] || z < b[1] || x > b[2] || z > b[3];
  const segB = nearSegs.map(s => box([[s[0], s[1]], [s[2], s[3]]], s[4] + 0.8)), bldB = blds.map(r => box(r, 1.7)), plazaB = plazas.map(r => box(r, 0.1));
  const blocked = (x, z) => {
    for (let i = 0; i < nearSegs.length; i++) { if (clear(segB[i], x, z)) continue; const s = nearSegs[i]; if (segD(x, z, s[0], s[1], s[2], s[3]) < s[4] + 0.7) return true; }
    for (let i = 0; i < blds.length; i++) { if (clear(bldB[i], x, z)) continue; const r = blds[i]; if (inPoly(r, x, z)) return true; for (let k = 0; k < r.length; k++) { const q = r[(k + 1) % r.length]; if (segD(x, z, r[k][0], r[k][1], q[0], q[1]) < 1.6) return true; } }
    for (let i = 0; i < plazas.length; i++) if (!clear(plazaB[i], x, z) && inPoly(plazas[i], x, z)) return true;
    return false;
  };
  // water's edge on each side (where the normal leaves the water polygon), then the bank out to the first obstacle
  const edgeAt = (p, sg) => {
    if (!wpoly) return 2.4;
    let bestS = Infinity;
    for (let k = 0; k < wpoly.length; k++) {
      const a = wpoly[k], b = wpoly[(k + 1) % wpoly.length];
      const t = segX(p.x, p.z, p.x + p.nx * sg * 15, p.z + p.nz * sg * 15, a[0], a[1], b[0], b[1]);
      if (t !== null) bestS = Math.min(bestS, t * 15);
    }
    return bestS < 15 ? bestS : 2.4;
  };
  for (const p of pts) {
    for (const sg of [1, -1]) {
      const we = Math.min(4.5, Math.max(1.4, edgeAt(p, sg)));
      let s = we;
      while (s < we + BANK_MAX && !blocked(p.x + p.nx * sg * (s + 0.25), p.z + p.nz * sg * (s + 0.25))) s += 0.25;
      p[sg > 0 ? 'wl' : 'wr'] = we; p[sg > 0 ? 'bl' : 'br'] = Math.max(BANK_MIN, s - we);
    }
  }
  // smooth: water widths gently, banks by a running minimum then an average, so terraces never jump
  const smooth = (key, r, pass) => { for (let q = 0; q < pass; q++) { const v = pts.map(p => p[key]); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { a += v[j]; c++; } pts[i][key] = a / c; } } };
  const runMin = (key, r) => { const v = pts.map(p => p[key]); for (let i = 0; i < n; i++) { let m = Infinity; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) m = Math.min(m, v[j]); pts[i][key] = m; } };
  smooth('wl', 3, 2); smooth('wr', 3, 2);
  runMin('bl', 4); runMin('br', 4); smooth('bl', 4, 2); smooth('br', 4, 2);
  // the terraces close in to a plain abutment wall at each bridge, so the deck spans little more than the water
  for (const b of bridges) for (const p of pts) {
    const d = Math.abs(p.s - pts[b.i].s), cap = BANK_MIN + Math.max(0, d - b.w / 2 - 0.6) * 0.7;
    p.bl = Math.min(p.bl, cap); p.br = Math.min(p.br, cap);
  }
  for (const p of pts) { p.ol = p.wl + p.bl; p.or = p.wr + p.br; }

  // the hole: left edge forward, right edge back
  const outline = [];
  for (const p of pts) outline.push([p.x + p.nx * p.ol, p.z + p.nz * p.ol]);
  for (let i = n - 1; i >= 0; i--) { const p = pts[i]; outline.push([p.x - p.nx * p.or, p.z - p.nz * p.or]); }
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of outline) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const flat = []; for (const [x, z] of outline) flat.push(Math.round(x * 10), Math.round(z * 10));
  for (const p of pts) fine(p); for (const p of outline) fine(p); for (const b of bridges) fine(b);
  world._creek = { pts, outline, flat, bbox: [x0, z0, x1, z1], bridges, waterLine: wi, waterArea: ai, depth: CREEK_DEPTH };
  return world._creek;
}

// A canvas mask of the hole for the ground shader: white inside the channel. Returns { texture data, box } or null.
export function creekMask(world, THREE, res = 0.2) {
  const c = creekChannel(world); if (!c) return null;
  const [x0, z0, x1, z1] = c.bbox, pad = 1;
  const W = Math.ceil((x1 - x0 + 2 * pad) / res), H = Math.ceil((z1 - z0 + 2 * pad) / res);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
  g.beginPath(); c.outline.forEach(([x, z], i) => { const u = (x - x0 + pad) / res, v = (z - z0 + pad) / res; i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.flipY = false;
  return { texture: tex, rings: [c.outline], box: new THREE.Vector4(x0 - pad, z0 - pad, W * res, H * res) };
}

// ---------------------------------------------------------------- the Urbana stretches east of Goodwin (round 15)
// East of Goodwin Avenue the creek comes up between the buildings three more times before Lincoln Avenue: between
// Loomis and the Materials Research Lab, behind Daniels Hall, and on to Lincoln. The map draws each as a water area
// (5 to 8 m wide) with its waterway line down the middle. These were flat sheets of water lying on the lawn; now the
// ground is cut away along each water area (ground.js) and the creek landmark builds a walled channel inside it.
// Returns [{ ai, wi, ring, pts: [{ x, z, nx, nz, tx, tz, wl, wr }], depth }], or [].
const EAST = [280, -460, 680, -425];
export const EAST_DEPTH = 1.9;                 // ground to the channel floor at its walls (m)
const inEast = (x, z) => x > EAST[0] && x < EAST[2] && z > EAST[1] && z < EAST[3];
const pip = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export function creekCuts(world) {
  if (world._creekCuts !== undefined) return world._creekCuts;
  const out = world._creekCuts = [];
  const lines = [];
  (world.water || []).forEach(([, f], wi) => { const r = ring(f); if (r.length >= 2 && r.every(p => inEast(p[0], p[1]))) lines.push([wi, r]); });
  world.areas.forEach(([cls, f], ai) => {
    if (cls !== 'water') return;
    const r = ring(f); if (r.length < 4 || !r.every(p => inEast(p[0], p[1]))) return;
    // its waterway: the line whose middle lies inside the area
    const L = lines.find(([, l]) => { const m = l[Math.floor(l.length / 2)], a = l[0], b = l[l.length - 1]; return pip(r, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) || pip(r, m[0], m[1]); });
    if (!L) return;
    // the centreline runs from the area's west end to its east end (the waterway, clipped to the area and
    // extended to its ends), resampled every metre
    let xs = r.map(p => p[0]); const x0 = Math.min(...xs) + 0.02, x1 = Math.max(...xs) - 0.02;
    const zAt = (x) => {   // the mid-depth of the area at x (between its north and south edges)
      const hits = [];
      for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) hits.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
      return hits.length >= 2 ? [Math.min(...hits), Math.max(...hits)] : null;
    };
    const pts = [];
    const n = Math.max(2, Math.round(x1 - x0));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, e = zAt(Math.min(x1, Math.max(x0, x))); if (!e) continue;
      pts.push({ x, z: (e[0] + e[1]) / 2, half: (e[1] - e[0]) / 2 });
    }
    if (pts.length < 3) return;
    // smooth the line and the widths a little, then the frame: t along the flow (east), n to its left (north)
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < pts.length - 1; i++) { pts[i].z = (pts[i - 1].z + 2 * pts[i].z + pts[i + 1].z) / 4; pts[i].half = (pts[i - 1].half + 2 * pts[i].half + pts[i + 1].half) / 4; }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      const p = pts[i]; p.tx = dx / l; p.tz = dz / l; p.nx = dz / l; p.nz = -dx / l;   // n points north (left of an eastward flow)
      p.wl = p.wr = Math.max(1.8, Math.min(4.6, p.half * Math.abs(p.tx)));
    }
    for (const p of pts) fine(p);
    out.push({ ai, wi: L[0], ring: r, pts, depth: EAST_DEPTH });
  });
  return out;
}

// A canvas mask of the east cuts for the ground shader (white inside): { texture, box } or null.
export function creekCutMask(world, THREE, res = 0.12) {
  const cuts = creekCuts(world); if (!cuts.length) return null;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const c of cuts) for (const [x, z] of c.ring) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const pad = 1, W = Math.ceil((x1 - x0 + 2 * pad) / res), H = Math.ceil((z1 - z0 + 2 * pad) / res);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
  for (const c of cuts) { g.beginPath(); c.ring.forEach(([x, z], i) => { const u = (x - x0 + pad) / res, v = (z - z0 + pad) / res; i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); g.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.flipY = false;
  return { texture: tex, rings: cuts.map(c => c.ring), box: new THREE.Vector4(x0 - pad, z0 - pad, W * res, H * res) };
}
