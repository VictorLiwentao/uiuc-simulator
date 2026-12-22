// Activities and Recreation Center (ARC; opened 1971 as IMPE, rebuilt 2006-08 by VOA Associates with Hughes Group),
// 201 E Peabody Drive: the university's main gym, a long low slab of red-brown brick on the OSM outline (w137367429).
// From the Commons photo (Peabody Drive, Aug 2020) and the facility descriptions:
//  - the main (north) entrance on the spine axis: a full-height glass wall with a semicircular head under a white
//    half-round barrel vault (ribbed, translucent panels) that cantilevers out over the doors as the entry canopy and
//    runs south over the Winter Garden; a second, slightly lower vault behind it. Two tall round cream precast
//    columns stand in front of the glass on square pedestals and prop the canopy with white struts. Ten-odd steps with
//    stainless rails climb between cast-stone planters from a red-and-grey brick-paver plaza;
//  - brick towers flank the glass, with cream limestone bands, a darker brick band under a pale coping, curtain-glass
//    bays beside the vault and thin white flat "eyebrow" canopies on slim white posts;
//  - a continuous white flat-roofed colonnade on slim white columns and brick piers along Peabody (OSM roof
//    w900017355), wrapping west along the outdoor pool to a square brick corner pavilion (and a smaller one east);
//  - the outdoor pool in the north-west courtyard (OSM: 50 m pool with a diving / shallow bay, beige deck), behind a
//    fence, with a big blue-tinted curtain wall on the building face behind it, loungers, umbrellas, a lifeguard chair;
//  - the gyms rising behind the perimeter (Gym 1 east, Gym 2 and Gym 3 either side of the spine, the indoor pool wing
//    west), tall narrow window slots on the gym faces, high windows on the pool wing, rooftop air handlers.
// The entrance floor stands 1.12 m above the plaza (seven risers); the steps and landing are walkable (raised strips).
// The walk-in interior is src/interiors/arc.js (its door is the vault's glass wall).
import { GROUND } from '../layers.js';
import { raisedStrip } from '../surface.js';
import { waterMaterial } from '../ground.js';

const AX = -750.8;          // the spine / vault axis (x)
const ZG = 671.95;          // the entrance glass (z)
const FL = 1.12;            // entrance floor above the plaza
const HL = 10.4;            // perimeter parapet

export const meta = {
  name: 'Activities and Recreation Center',
  osm: ['w137367429', 'w900017355'],
  flyover: { r: 130, h: 46, y: 10, a0: -1.2, center: [AX, 700] },
};

export function build(kit) {
  const T = kit.THREE;
  // ---------------------------------------------------------------- material buckets (kind + vertex colour)
  const BK = new Map();
  const bucket = (k, hex) => { const key = k + hex; let b = BK.get(key); if (!b) BK.set(key, b = { k, hex, g: [], t: [] }); return b; };
  const C = {
    brick: bucket('b', '#8e4934'), brickB: bucket('b', '#874431'), dark: bucket('b', '#5e2e23'), buff: bucket('b', '#b0835f'),
    stone: bucket('s', '#d9cfb6'), cope: bucket('s', '#e6e1d4'), white: bucket('s', '#eef0ee'), whiteU: bucket('s', '#dfe3e3'),
    roof: bucket('s', '#62676b'), roof2: bucket('s', '#6f7376'), mech: bucket('s', '#b8bcbd'), mechD: bucket('s', '#4a4e52'),
    mull: bucket('s', '#e3e6e6'), mullD: bucket('s', '#3d4246'), steel: bucket('s', '#c9ced2'), conc: bucket('s', '#c9c3b5'),
    paver: bucket('s', '#9a5544'), paverG: bucket('s', '#8d8983'), deck: bucket('s', '#d8ccb2'), tile: bucket('s', '#dff0f2'),
    poolF: bucket('s', '#86d3de'), lane: bucket('s', '#1f3d74'), navy: bucket('s', '#1d2f5a'), orange: bucket('s', '#f06a22'),
    vault: bucket('s', '#f4f5f3'), vault2: bucket('s', '#e6e9e8'), col: bucket('s', '#d6cdb8'), planter: bucket('s', '#d1c6ad'),
    fence: bucket('s', '#24272a'), grass: bucket('s', '#6f8a4a'),
    glass: bucket('g', '#2e3c45'), blue: bucket('g', '#3c6b90'), door: bucket('g', '#26323a'),
  };
  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, h) { if (h && dot(crs(sub(b, a), sub(c, a)), h) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c); }
  function quad(M, a, b, c, d, h) { tri(M, a, b, c, h); tri(M, a, c, d, h); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, y0, y1, x, z, seg = 12) => M.g.push(kit.cyl(r0, r1, y1 - y0, x, y0, z, seg));
  function tube(M, a, b, r, seg = 6) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return;
    const g = new T.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    M.g.push(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
  }
  // horizontal polygon (ring [[x, z]]) at height y facing up (or down)
  function flatPoly(M, ring, y, down = false, holes = []) {
    const t = T.ShapeUtils.triangulateShape(ring.map(([x, z]) => new T.Vector2(x, z)), holes.map(h => h.map(([x, z]) => new T.Vector2(x, z))));
    const all = ring.concat(...holes);
    for (const [a, b, c] of t) tri(M, [all[a][0], y, all[a][1]], [all[b][0], y, all[b][1]], [all[c][0], y, all[c][1]], [0, down ? -1 : 1, 0]);
  }
  // A wall plane from (ax, az) to (bx, bz), outward normal (nx, nz); u runs a -> b, d is outward.
  function frame(ax, az, bx2, bz, nx, nz) {
    const L = Math.hypot(bx2 - ax, bz - az), dx = (bx2 - ax) / L, dz = (bz - az) / L;
    const P = (u, y, d = 0) => [ax + dx * u + nx * d, y, az + dz * u + nz * d];
    return { L, dx, dz, nx, nz, P, n: [nx, 0, nz], ang: Math.atan2(-dz, dx) };
  }
  function fbox(M, F, u0, u1, y0, y1, d0, d1) {
    const [x, , z] = F.P((u0 + u1) / 2, 0, (d0 + d1) / 2);
    M.g.push(kit.box(u1 - u0, y1 - y0, d1 - d0, x, y0, z, F.ang));
  }
  const fq = (M, F, u0, u1, y0, y1, d = 0, back = false) => quad(M, F.P(u0, y0, d), F.P(u1, y0, d), F.P(u1, y1, d), F.P(u0, y1, d), back ? [-F.nx, 0, -F.nz] : F.n);
  // Wall face with rectangular openings (reveals, recessed glass, mullions and transoms, optional stone sills)
  function wall(F, u0, u1, y0, y1, holes, M, D = 0.25) {
    const uniq = a => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((p, q) => p - q);
    const hs = holes.filter(h => h.u1 > u0 && h.u0 < u1 && h.y1 > y0 && h.y0 < y1);
    let us = [u0, u1]; hs.forEach(h => us.push(Math.max(u0, h.u0), Math.min(u1, h.u1))); us = uniq(us);
    let ys = [y0, y1]; hs.forEach(h => ys.push(Math.max(y0, h.y0), Math.min(y1, h.y1))); ys = uniq(ys);
    for (let i = 0; i < us.length - 1; i++) {
      const uc = (us[i] + us[i + 1]) / 2; let start = null;
      for (let j = 0; j < ys.length - 1; j++) {
        const yc = (ys[j] + ys[j + 1]) / 2, inHole = hs.some(h => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1);
        if (!inHole && start === null) start = ys[j];
        if (start !== null && (inHole || j === ys.length - 2)) { fq(M, F, us[i], us[i + 1], start, inHole ? ys[j] : ys[j + 1]); start = null; }
      }
    }
    for (const h of hs) {
      const dp = h.depth ?? D, rm = h.rm || M, a = Math.max(u0, h.u0), b = Math.min(u1, h.u1), ya = Math.max(y0, h.y0), yb = Math.min(y1, h.y1);
      const ud = [F.dx, 0, F.dz];
      if (h.u0 >= u0) quad(rm, F.P(a, ya, 0), F.P(a, ya, -dp), F.P(a, yb, -dp), F.P(a, yb, 0), ud);
      if (h.u1 <= u1) quad(rm, F.P(b, ya, 0), F.P(b, yb, 0), F.P(b, yb, -dp), F.P(b, ya, -dp), [-ud[0], 0, -ud[2]]);
      if (h.y0 > y0 + 0.01) quad(h.sm || rm, F.P(a, ya, 0), F.P(b, ya, 0), F.P(b, ya, -dp), F.P(a, ya, -dp), [0, 1, 0]);
      if (h.y1 <= y1) quad(rm, F.P(a, yb, 0), F.P(a, yb, -dp), F.P(b, yb, -dp), F.P(b, yb, 0), [0, -1, 0]);
      if (h.glass === false) continue;
      fq(h.gm || C.glass, F, a, b, ya, yb, -dp);
      const ms = h.ms ?? 1.2, n = Math.max(0, Math.round((h.u1 - h.u0) / ms) - 1), st = (h.u1 - h.u0) / (n + 1), mm = h.mm || C.mull;
      for (let k = 1; k <= n; k++) { const u = h.u0 + k * st; if (u > a && u < b) fq(mm, F, u - 0.045, u + 0.045, ya, yb, -dp + 0.04); }
      for (const ty of h.tr || []) if (ty > ya && ty < yb) fq(mm, F, a, b, ty - 0.045, ty + 0.045, -dp + 0.04);
      if (h.sill) fbox(C.stone, F, a - 0.08, b + 0.08, ya - 0.14, ya, -0.05, 0.08);
    }
  }
  // a projecting band (front, top, bottom, end caps) with gaps where openings cross it
  function band(M, F, u0, u1, y0, y1, pr, holes = []) {
    let segs = [[u0 - pr, u1 + pr]];
    for (const h of holes) if (h.y0 < y1 && h.y1 > y0) segs = segs.flatMap(([s, t]) => (h.u1 <= s || h.u0 >= t) ? [[s, t]] : [[s, h.u0], [h.u1, t]].filter(([p, q]) => q - p > 0.05));
    for (const [a, b] of segs) {
      fq(M, F, a, b, y0, y1, pr);
      quad(M, F.P(a, y1, 0), F.P(b, y1, 0), F.P(b, y1, pr), F.P(a, y1, pr), [0, 1, 0]);
      quad(M, F.P(a, y0, 0), F.P(b, y0, 0), F.P(b, y0, pr), F.P(a, y0, pr), [0, -1, 0]);
      quad(M, F.P(a, y0, 0), F.P(a, y0, pr), F.P(a, y1, pr), F.P(a, y1, 0), [-F.dx, 0, -F.dz]);
      quad(M, F.P(b, y0, 0), F.P(b, y0, pr), F.P(b, y1, pr), F.P(b, y1, 0), [F.dx, 0, F.dz]);
    }
  }
  // a row of n openings w wide at a pitch, centred on [a, b]
  function row(a, b, w, pitch, y0, y1, o = {}) {
    const L = b - a, n = Math.max(0, Math.floor((L - 2 * (o.m ?? 1.6) + (pitch - w)) / pitch));
    const tot = n * pitch - (pitch - w), s = a + (L - tot) / 2, out = [];
    for (let i = 0; i < n; i++) out.push({ u0: s + i * pitch, u1: s + i * pitch + w, y0, y1, ...(o.h || {}) });
    return out;
  }
  // A brick facade: base course, sill band, stone band and dark brick under a pale coping; inner parapet face.
  function facade(F, y0, h, holes, o = {}) {
    const dk = h - 0.8, sb = h - 1.15, M = o.M || C.brick;
    wall(F, 0, F.L, y0, sb, holes, M, o.D);
    band(C.stone, F, 0, F.L, sb, dk, 0.06, holes);
    wall(F, 0, F.L, dk, h, holes, C.dark);
    if (y0 < 0.5) band(C.stone, F, 0, F.L, 0, 0.75, 0.04, holes);
    if (y0 < 4.6 && sb > 5.5) band(C.stone, F, 0, F.L, 4.6, 4.95, 0.05, holes);
    fbox(C.cope, F, -0.2, F.L + 0.2, h, h + 0.12, -0.5, 0.1);
    fq(C.dark, F, 0, F.L, h - 0.55, h, -0.42, true);
    // white eyebrow canopies over chosen upper windows
    for (const e of o.brows || []) {
      fbox(C.white, F, e.u0, e.u1, e.y, e.y + 0.22, 0, e.d ?? 1.4);
      if (e.posts) for (const u of e.posts) { const [x, , z] = F.P(u, 0, (e.d ?? 1.4) - 0.2); cyl(C.white, 0.07, 0.07, e.py ?? 0, e.y, x, z, 8); kit.collideCircle(x, z, 0.15, e.y); }
    }
  }
  const WSTD = (a, b) => [...row(a, b, 3.0, 7.0, 1.2, 3.7, { h: { ms: 1.0, tr: [2.9], sill: true } }), ...row(a, b, 3.0, 7.0, 5.7, 8.2, { h: { ms: 1.0, tr: [7.4], sill: true } })];
  const WGYM = (a, b, top = 8.4) => row(a, b, 1.1, 4.2, 1.6, top, { h: { ms: 2, tr: [3.5, 5.4, 7.2], sill: true } });
  const WPOOL = (a, b) => [...row(a, b, 2.6, 6.0, 1.2, 3.4, { h: { ms: 0.9, sill: true } }), ...row(a, b, 4.6, 6.0, 5.8, 8.6, { h: { ms: 1.15, tr: [7.2] } }), ...row(a, b, 4.6, 6.0, 10.3, 11.9, { h: { ms: 1.15 } })];

  // ---------------------------------------------------------------- the perimeter (OSM outline), edge by edge
  const fp = kit.footprint('w137367429');
  const R = fp ? fp.outer : [[-652.6, 779.1], [-686.9, 779.4], [-686.9, 764.1], [-732.7, 764.6], [-732.6, 773.9], [-767.2, 774.3], [-767.3, 765.1], [-819.6, 765.7], [-819.4, 780.8], [-853.8, 781.1], [-854.4, 705.1], [-818.7, 704.6], [-818.4, 714.3], [-760.1, 713.5], [-760.1, 711.5], [-756.6, 711.4], [-756.9, 675.7], [-764.9, 675.7], [-764.9, 671.9], [-736.7, 671.6], [-736.6, 674.4], [-733.9, 674.4], [-733.9, 675.4], [-694.4, 675.1], [-694.4, 674.0], [-653.6, 673.6]];
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  // facade kind by edge midpoint: [mx, mz, kind, height]
  const SPEC = [
    [-669.8, 779.3, 'service'], [-709.8, 764.4, 'gym'], [-749.9, 774.1, 'climb'], [-793.4, 765.4, 'gym'],
    [-819.5, 773.2, 'plain', 13.2], [-836.6, 781.0, 'pool', 13.2], [-854.1, 743.1, 'pool', 13.2], [-836.6, 704.9, 'std', 13.2], [-818.6, 709.5, 'plain', 13.2],
    [-789.3, 713.9, 'curtain'], [-756.8, 693.6, 'std'],
    [-760.9, 675.7, 'skip'], [-764.9, 673.8, 'skip'], [-750.8, 671.8, 'skip'], [-736.7, 673.0, 'skip'],
    [-714.2, 675.3, 'colon'], [-674.0, 673.8, 'colon'], [-653.1, 726.4, 'east'],
  ];
  for (let i = 0; i < R.length; i++) {
    const [ax, az] = R[i], [bx2, bz] = R[(i + 1) % R.length], L = Math.hypot(bx2 - ax, bz - az); if (L < 0.3) continue;
    let nx = (bz - az) / L, nz = -(bx2 - ax) / L;
    if (pip((ax + bx2) / 2 + nx * 0.3, (az + bz) / 2 + nz * 0.3, R)) { nx = -nx; nz = -nz; }
    const mx = (ax + bx2) / 2, mz = (az + bz) / 2;
    let sp = null, bd = 3.0; for (const s of SPEC) { const d = Math.hypot(s[0] - mx, s[1] - mz); if (d < bd) { bd = d; sp = s; } }
    const kind = sp ? sp[2] : 'plain', h = sp && sp[3] ? sp[3] : HL;
    if (kind === 'skip') continue;
    const F = frame(ax, az, bx2, bz, nx, nz);
    let holes = [], brows = [];
    if (kind === 'std' || kind === 'colon') {
      holes = WSTD(0, L);
      if (kind === 'std' && L > 20) brows = holes.filter(q => q.y0 > 5).map(q => ({ u0: q.u0 - 0.5, u1: q.u1 + 0.5, y: 8.55, d: 1.2 }));
    } else if (kind === 'gym') holes = WGYM(0, L);
    else if (kind === 'pool') holes = WPOOL(0, L);
    else if (kind === 'east') { holes = [...WSTD(0, 17), ...WGYM(19, L)]; brows = WSTD(0, 17).filter(q => q.y0 > 5).map(q => ({ u0: q.u0 - 0.5, u1: q.u1 + 0.5, y: 8.55, d: 1.2 })); }
    else if (kind === 'service') holes = [...row(0, L, 2.4, 8, 1.2, 3.4, { h: { ms: 1.2, sill: true } }).filter(q => q.u0 > 11 || q.u1 < 4), { u0: 5.0, u1: 9.4, y0: 0, y1: 4.2, gm: C.mechD, ms: 9, tr: [1, 2, 3], depth: 0.2 }, ...row(0, L, 2.4, 8, 5.7, 8.0, { h: { ms: 1.2, sill: true } })];
    else if (kind === 'climb') holes = [{ u0: L / 2 - 4.5, u1: L / 2 + 4.5, y0: 1.2, y1: 8.8, ms: 1.5, tr: [4.4, 6.6], sill: true }, ...row(0, L / 2 - 6, 2.4, 6, 5.7, 8.0, { h: { ms: 1.2, sill: true } }), ...row(L / 2 + 6, L, 2.4, 6, 5.7, 8.0, { h: { ms: 1.2, sill: true } })];
    else if (kind === 'curtain') holes = [{ u0: 2.2, u1: L - 2.2, y0: 0.9, y1: 9.0, gm: C.blue, ms: 1.55, tr: [3.6, 6.3], depth: 0.16, rm: C.white, sm: C.white }];
    facade(F, 0, h, holes, { brows });
  }
  // the pool wing above the low roof, seen from the east (over Gym 3's roof): high windows
  { const F = frame(-818.45, 714.3, -819.55, 765.7, 1, 0); facade(F, HL - 0.5, 13.2, row(0, F.L, 4.6, 6.0, 10.3, 11.9, { h: { ms: 1.15 } })); }
  // roofs: the slab's membrane behind the parapet, the pool wing's higher roof
  flatPoly(C.roof, R, HL - 0.5);
  flatPoly(C.roof2, [[-854.0, 705.5], [-819.0, 705.0], [-819.2, 780.5], [-853.5, 780.7]], 12.7);

  // ---------------------------------------------------------------- the gyms rising behind the perimeter
  function mass(x0, z0, x1, z1, h, win) {
    const sides = [[x1, z0, x0, z0, 0, -1], [x0, z0, x0, z1, -1, 0], [x0, z1, x1, z1, 0, 1], [x1, z1, x1, z0, 1, 0]];
    for (const [ax, az, bx2, bz, nx, nz] of sides) { const F = frame(ax, az, bx2, bz, nx, nz); facade(F, HL - 0.5, h, win(F.L)); }
    flatPoly(C.roof2, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h - 0.5);
  }
  const clere = (h) => (L) => row(0, L, 3.2, 5.6, HL + 0.7, h - 1.5, { h: { ms: 1.05 } });
  mass(-799.8, 729.4, -760.2, 765.0, 14.2, clere(14.2));     // Gym 3
  mass(-738.8, 728.8, -699.0, 763.9, 14.2, clere(14.2));     // Gym 2
  mass(-693.6, 689.0, -654.4, 778.6, 14.0, clere(14.0));     // Gym 1 (five courts)

  // ---------------------------------------------------------------- the entrance towers either side of the glass
  const TW = { x0: -764.9, x1: AX - 6.4, z0: 671.87, z1: 675.7, h: 15.2 };   // 3 cm proud of the entrance frame (at 671.9 they fought)
  const TE = { x0: AX + 6.4, x1: -736.7, z0: 671.65, z1: 674.4, h: 12.8 };
  {
    // west tower: curtain-glass bay beside the vault, top windows, eyebrow canopies at two levels (photo)
    const N = frame(TW.x1, TW.z0, TW.x0, TW.z0, 0, -1), Wd = TW.x1 - TW.x0;
    const hN = [{ u0: 0.15, u1: 3.3, y0: FL, y1: 11.2, ms: 1.05, tr: [FL + 3.0, 6.5, 9.1], depth: 0.3 }, { u0: 4.4, u1: Wd - 0.9, y0: 11.7, y1: 13.4, ms: 0.95, sill: true }, { u0: 4.4, u1: Wd - 0.9, y0: 6.6, y1: 8.8, ms: 0.95, sill: true }];
    facade(N, 0, TW.h, hN, { brows: [{ u0: -0.3, u1: Wd + 0.2, y: 10.0, d: 2.4, posts: [0.6, Wd - 0.5], py: 6.0 }, { u0: 3.3, u1: Wd + 0.2, y: 5.8, d: 2.1, posts: [Wd - 0.5], py: 0.9 }] });
    const Wf = frame(TW.x0, TW.z0, TW.x0, TW.z1, -1, 0);
    facade(Wf, 0, TW.h, [{ u0: 0.6, u1: 3.2, y0: 11.7, y1: 13.4, ms: 0.9, sill: true }]);
    const S = frame(TW.x0, TW.z1, TW.x1, TW.z1, 0, 1);
    facade(S, 0, TW.h, [{ u0: 1.0, u1: 6.6, y0: 11.7, y1: 13.4, ms: 0.95, sill: true }]);
    const E = frame(TW.x1, TW.z1, TW.x1, TW.z0, 1, 0);
    facade(E, HL - 0.5, TW.h, []);
    flatPoly(C.roof2, [[TW.x0, TW.z0], [TW.x1, TW.z0], [TW.x1, TW.z1], [TW.x0, TW.z1]], TW.h - 0.5);
    // east tower: glass bay beside the vault, an eyebrow over it on two posts
    const N2 = frame(TE.x1, TE.z0, TE.x0, TE.z0, 0, -1), We = TE.x1 - TE.x0;
    facade(N2, 0, TE.h, [{ u0: We - 3.3, u1: We - 0.15, y0: FL + 0.02, y1: 9.0, ms: 1.05, tr: [FL + 3.0, 6.4], depth: 0.3 }, { u0: 0.9, u1: We - 4.4, y0: 5.6, y1: 8.2, ms: 0.95, sill: true }],
      { brows: [{ u0: -0.2, u1: We + 0.3, y: 9.35, d: 2.6, posts: [0.5, We - 3.6], py: 0 }] });
    const E2 = frame(TE.x1, TE.z0, TE.x1, TE.z1, 1, 0);
    facade(E2, 0, TE.h, []);
    const S2 = frame(TE.x1, TE.z1, TE.x0, TE.z1, 0, 1);
    facade(S2, HL - 0.5, TE.h, []);
    flatPoly(C.roof2, [[TE.x0, TE.z0], [TE.x1, TE.z0], [TE.x1, TE.z1], [TE.x0, TE.z1]], TE.h - 0.5);
  }

  // ---------------------------------------------------------------- the glass entrance wall with the arched head
  const RV = 6.4, YS1 = 13.4;          // front vault radius and springing
  const arcY = (x, r, ys) => ys + Math.sqrt(Math.max(0, r * r - x * x));
  {
    const z = ZG, zf = ZG - 0.05, x0 = AX - RV, x1 = AX + RV, n = 20;
    // glass: rectangle up to the springing, a fan for the half disc
    quad(C.glass, [x0, FL, z], [x1, FL, z], [x1, YS1, z], [x0, YS1, z], [0, 0, -1]);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * i / n, b = Math.PI * (i + 1) / n;
      tri(C.glass, [AX, YS1, z], [AX + RV * Math.cos(a), YS1 + RV * Math.sin(a), z], [AX + RV * Math.cos(b), YS1 + RV * Math.sin(b), z], [0, 0, -1]);
    }
    // the mullion grid (white), clipped to the arch; the white panel band over the doors
    const fz = (xa, xb, ya, yb, M = C.mull, dz = 0) => quad(M, [xa, ya, zf + dz], [xb, ya, zf + dz], [xb, yb, zf + dz], [xa, yb, zf + dz], [0, 0, -1]);
    for (let k = -4; k <= 4; k++) { const x = AX + k * 1.6, w = Math.abs(k) === 4 ? 0.18 : 0.07; fz(x - w, x + w, FL, arcY(x - AX, RV, YS1) - 0.05); }
    for (const y of [FL + 3.05, FL + 4.15, 7.9, 10.6, YS1, 15.6, 17.6, 19.1]) {
      const hw = y <= YS1 ? RV : Math.sqrt(Math.max(0, RV * RV - (y - YS1) ** 2)); if (hw < 0.4) continue;
      fz(AX - hw, AX + hw, y - 0.06, y + 0.06);
    }
    fz(AX - RV, AX + RV, FL + 3.05, FL + 4.15, C.whiteU, -0.012);   // the white band 12 mm in front of the mullions it crosses
    // the doors: two pairs of dark-framed glass doors in the middle, a vestibule behind
    for (const xc of [AX - 1.6, AX + 1.6]) {
      const dz = -0.012;   // (in front of the white mullion behind the meeting stiles)
      fz(xc - 1.5, xc + 1.5, FL, FL + 0.08, C.mullD, dz); fz(xc - 1.5, xc - 1.42, FL, FL + 2.7, C.mullD, dz); fz(xc + 1.42, xc + 1.5, FL, FL + 2.7, C.mullD, dz);
      fz(xc - 0.075, xc + 0.075, FL, FL + 2.7, C.mullD, dz); fz(xc - 1.5, xc + 1.5, FL + 2.62, FL + 2.72, C.mullD, dz);
      for (const s of [-1, 1]) fz(xc + s * 0.16 - 0.02, xc + s * 0.16 + 0.02, FL + 0.9, FL + 1.6, C.steel, -0.03);
    }
    // the arch's white edge beam against the towers
    for (let i = 0; i < n; i++) {
      const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, r0 = RV - 0.25, r1 = RV;
      const p = (r, t) => [AX + r * Math.cos(t), YS1 + r * Math.sin(t), zf - 0.01];
      quad(C.mull, p(r0, a), p(r1, a), p(r1, b), p(r0, b), [0, 0, -1]);
    }
  }

  // ---------------------------------------------------------------- the barrel vaults (white ribs, translucent panels)
  const NV = 18;
  // outer skin from za to zb (half cylinder radius r at springing ys), with ribs; inner skin where it is open below
  function vault(za, zb, r, ys, o = {}) {
    for (let i = 0; i < NV; i++) {
      const a = Math.PI * i / NV, b = Math.PI * (i + 1) / NV, M = i % 2 ? C.vault : C.vault2;
      const pa = [AX + r * Math.cos(a), ys + r * Math.sin(a)], pb = [AX + r * Math.cos(b), ys + r * Math.sin(b)];
      const hint = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
      quad(M, [pa[0], pa[1], za], [pb[0], pb[1], za], [pb[0], pb[1], zb], [pa[0], pa[1], zb], hint);
      if (o.under) { const zu = o.under; quad(C.whiteU, [pa[0], pa[1] - 0.02, za], [pb[0], pb[1] - 0.02, za], [pb[0], pb[1] - 0.02, zu], [pa[0], pa[1] - 0.02, zu], [-hint[0], -hint[1], 0]); }
    }
    // ribs: raised white bands round the barrel
    const nr = Math.max(1, Math.round((zb - za) / (o.rib || 4.2)));
    for (let k = 0; k <= nr; k++) {
      const zc = za + (zb - za) * k / nr, w = k === 0 || k === nr ? 0.0 : 0.14, t = 0.14;
      if (w === 0) continue;
      for (let i = 0; i < NV; i++) {
        const a = Math.PI * i / NV, b = Math.PI * (i + 1) / NV, R1 = r + t;
        const p = (rr, th, zz) => [AX + rr * Math.cos(th), ys + rr * Math.sin(th), zz];
        const hint = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
        quad(C.white, p(R1, a, zc - w), p(R1, b, zc - w), p(R1, b, zc + w), p(R1, a, zc + w), hint);
        quad(C.white, p(r, a, zc - w), p(r, b, zc - w), p(R1, b, zc - w), p(R1, a, zc - w), [0, 0, -1]);
        quad(C.white, p(r, a, zc + w), p(r, b, zc + w), p(R1, b, zc + w), p(R1, a, zc + w), [0, 0, 1]);
      }
    }
    // clerestory sides under the springing (white panels, a glass strip)
    if (o.sides) for (const s of [-1, 1]) {
      const x = AX + s * r, F = s > 0 ? frame(x, zb, x, o.sides, 1, 0) : frame(x, o.sides, x, zb, -1, 0);
      wall(F, 0, F.L, HL - 0.5, ys, [{ u0: 0.6, u1: F.L - 0.6, y0: HL + 0.5, y1: ys - 0.3, ms: 2.1, depth: 0.12, rm: C.white, sm: C.white }], C.white);
      fbox(C.white, F, 0, F.L, ys - 0.12, ys + 0.1, -0.1, 0.25);
    }
  }
  // a half disc (end of a vault) facing +z or -z
  function endDisc(M, z, r, ys, y0, dir) {
    const h = [0, 0, dir];
    for (let i = 0; i < NV; i++) { const a = Math.PI * i / NV, b = Math.PI * (i + 1) / NV; tri(M, [AX, ys, z], [AX + r * Math.cos(a), ys + r * Math.sin(a), z], [AX + r * Math.cos(b), ys + r * Math.sin(b), z], h); }
    if (ys > y0) quad(M, [AX - r, y0, z], [AX + r, y0, z], [AX + r, ys, z], [AX - r, ys, z], h);
  }
  const ZC = 666.2, ZV1 = 690.0, ZV2 = 770.6, YS2 = 12.6;
  vault(ZC, ZV1, RV, YS1, { under: ZG, rib: 4.0 });
  vault(ZV1, ZV2, RV, YS2, { sides: ZV1 - 18, rib: 5.0 });
  endDisc(C.vault2, ZV1, RV, YS1, YS2, 1);
  endDisc(C.vault2, ZV2, RV, YS2, HL - 0.5, 1);
  { // the front vault's clerestory sides between the towers and the back vault
    for (const s of [-1, 1]) { const x = AX + s * RV, F = s > 0 ? frame(x, ZV1, x, 674.2, 1, 0) : frame(x, 675.6, x, ZV1, -1, 0); wall(F, 0, F.L, HL - 0.5, YS1, [{ u0: 0.4, u1: F.L - 0.4, y0: HL + 0.5, y1: YS1 - 0.3, ms: 2.1, depth: 0.12, rm: C.white, sm: C.white }], C.white); }
  }
  // the canopy's front rim: a deep white arch beam
  {
    const r0 = RV - 0.04, r1 = RV + 0.24, za = ZC - 0.12, zb = ZC + 0.26;
    for (let i = 0; i < NV; i++) {
      const a = Math.PI * i / NV, b = Math.PI * (i + 1) / NV, p = (rr, th, zz) => [AX + rr * Math.cos(th), YS1 + rr * Math.sin(th), zz];
      const hint = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
      quad(C.white, p(r0, a, za), p(r1, a, za), p(r1, b, za), p(r0, b, za), [0, 0, -1]);
      quad(C.white, p(r1, a, za), p(r1, b, za), p(r1, b, zb), p(r1, a, zb), hint);
      quad(C.whiteU, p(r0, a, za), p(r0, b, za), p(r0, b, zb), p(r0, a, zb), [-hint[0], -hint[1], 0]);
      quad(C.white, p(r0, a, zb), p(r1, a, zb), p(r1, b, zb), p(r0, b, zb), [0, 0, 1]);
    }
    for (const s of [-1, 1]) bx(C.white, AX + s * (RV + 0.1) - 0.2, AX + s * (RV + 0.1) + 0.2, YS1 - 0.36, YS1, za, ZG);   // spring beams
    // slim ribs running front to back under the canopy (what you see looking up from the steps)
    for (let i = 2; i < NV - 1; i += 2) {
      const t = Math.PI * i / NV, c = Math.cos(t), sn = Math.sin(t), r = RV - 0.04, rr = RV - 0.2;
      const P = (R, z) => [AX + R * c, YS1 + R * sn, z], dt = 0.06, Q = (R, z, d) => [AX + R * Math.cos(t + d), YS1 + R * Math.sin(t + d), z];
      quad(C.white, Q(rr, ZC, -dt), Q(rr, ZC, dt), Q(rr, ZG, dt), Q(rr, ZG, -dt), [-c, -sn, 0]);
      quad(C.white, Q(r, ZC, -dt), Q(rr, ZC, -dt), Q(rr, ZG, -dt), Q(r, ZG, -dt), [-sn, c, 0]);
      quad(C.white, Q(rr, ZC, dt), Q(r, ZC, dt), Q(r, ZG, dt), Q(rr, ZG, dt), [sn, -c, 0]);
      void P;
    }
  }

  // ---------------------------------------------------------------- columns, struts, steps, planters, plaza
  const ZS0 = 663.3, NST = 7, RUN = 0.48, ZL = ZS0 + NST * RUN;     // steps from the plaza up to the landing
  {
    // landing and its stone front
    bx(C.conc, AX - 9.4, AX + 9.4, 0, FL, ZL, ZG + 0.05);
    for (let k = 0; k < NST; k++) bx(C.conc, AX - 5.4, AX + 5.4, 0, FL * (k + 1) / NST, ZS0 + k * RUN, ZL);
    for (let k = 0; k < NST; k++) quad(C.stone, [AX - 5.4, FL * (k + 1) / NST + 0.002, ZS0 + k * RUN], [AX + 5.4, FL * (k + 1) / NST + 0.002, ZS0 + k * RUN], [AX + 5.4, FL * (k + 1) / NST + 0.002, ZS0 + k * RUN + 0.06], [AX - 5.4, FL * (k + 1) / NST + 0.002, ZS0 + k * RUN + 0.06], [0, 1, 0]);
    for (let k = 0; k < NST; k++) raisedStrip(AX - 5.3, ZS0 + (k + 0.5) * RUN, AX + 5.3, ZS0 + (k + 0.5) * RUN, RUN / 2, FL * (k + 1) / NST);
    raisedStrip(AX - 9.2, (ZL + ZG) / 2, AX + 9.2, (ZL + ZG) / 2, (ZG - ZL) / 2 + 0.05, FL);
    // stainless handrails: both sides and the middle
    for (const x of [AX - 5.15, AX, AX + 5.15]) {
      tube(C.steel, [x, FL / NST + 0.92, ZS0 + 0.1], [x, FL + 0.92, ZL + 0.05], 0.03);
      tube(C.steel, [x, FL + 0.92, ZL + 0.05], [x, FL + 0.92, ZL + 0.6], 0.03);
      tube(C.steel, [x, FL / NST + 0.55, ZS0 + 0.1], [x, FL + 0.55, ZL + 0.05], 0.018);
      for (const f of [0.02, 0.5, 1]) { const zz = ZS0 + 0.1 + (ZL - ZS0 - 0.05) * f, yy = FL / NST + (FL - FL / NST) * f; tube(C.steel, [x, yy - 0.05, zz], [x, yy + 0.92, zz], 0.025); }
    }
    // cast-stone planters stepping down either side of the steps, shrubs in them
    for (const s of [-1, 1]) {
      const xa = AX + s * 5.45, xb = AX + s * 13.2, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      bx(C.planter, x0, x1, 0, 0.95, ZS0 - 1.0, ZL);
      bx(C.planter, x0 - 0.05, x1 + 0.05, 0.95, 1.05, ZS0 - 1.05, ZL);
      bx(C.planter, Math.min(AX + s * 9.4, AX + s * 13.2), Math.max(AX + s * 9.4, AX + s * 13.2), 0, FL + 0.55, ZL, ZG - 0.3);
      quad(C.grass, [x0 + 0.2, 1.0, ZS0 - 0.8], [x1 - 0.2, 1.0, ZS0 - 0.8], [x1 - 0.2, 1.0, ZL - 0.2], [x0 + 0.2, 1.0, ZL - 0.2], [0, 1, 0]);
      kit.collideBox((x0 + x1) / 2, (ZS0 - 1.0 + ZL) / 2, x1 - x0, ZL - ZS0 + 1.0, 0, 1.1);
      kit.collideBox((AX + s * 11.3), (ZL + ZG) / 2, 3.8, ZG - ZL, 0, 1.8);
      for (const f of [0.18, 0.5, 0.82]) kit.shrub(x0 + (x1 - x0) * f, 1.0, (ZS0 + ZL) / 2 - 0.3, 1.0 + f * 0.4, 1.6, [0.85, 0.95, 0.85]);
    }
    // the round cream columns on square pedestals, propping the canopy rim with white struts
    for (const s of [-1, 1]) {
      const cx = AX + s * 6.75, cz = ZL + 1.9;
      bx(C.col, cx - 1.0, cx + 1.0, 0, FL + 1.35, cz - 1.0, cz + 1.0);
      bx(C.col, cx - 1.08, cx + 1.08, FL + 1.35, FL + 1.5, cz - 1.08, cz + 1.08);
      const CT = 11.7;
      cyl(C.col, 0.7, 0.74, FL + 1.5, CT, cx, cz, 18);
      cyl(C.col, 0.82, 0.72, CT, CT + 0.3, cx, cz, 18);
      kit.collideBox(cx, cz, 2.0, 2.0, 0, 4);
      // a white steel bracket on the cap: a short post, a fork to the canopy's spring beam, a cross tie
      const top = [cx, CT + 0.3, cz], hub = [cx, CT + 0.95, cz];
      tube(C.white, top, hub, 0.16, 8);
      const fa = [AX + s * (RV + 0.1), YS1 - 0.2, ZC + 0.35], fb = [AX + s * (RV + 0.1), YS1 - 0.2, ZG - 0.4], fc = [AX + s * (RV - 1.0), YS1 + 2.3, cz];
      tube(C.white, hub, fa, 0.11, 8); tube(C.white, hub, fb, 0.11, 8); tube(C.white, hub, fc, 0.09, 8);
      tube(C.white, fa, fc, 0.06, 6); tube(C.white, fb, fc, 0.06, 6);
    }
    // the red-and-grey brick-paver plaza from the sidewalk to the steps, grey bands
    const pz0 = 661.4;
    quad(C.paver, [AX - 15.5, GROUND.over, pz0], [AX + 15.5, GROUND.over, pz0], [AX + 15.5, GROUND.over, ZS0], [AX - 15.5, GROUND.over, ZS0], [0, 1, 0]);
    for (const z of [pz0 + 0.25, ZS0 - 0.35]) quad(C.paverG, [AX - 15.5, GROUND.on(GROUND.over), z - 0.18], [AX + 15.5, GROUND.on(GROUND.over), z - 0.18], [AX + 15.5, GROUND.on(GROUND.over), z + 0.18], [AX - 15.5, GROUND.on(GROUND.over), z + 0.18], [0, 1, 0]);
    for (const x of [-15.3, -5.6, 5.6, 15.3]) quad(C.paverG, [AX + x - 0.18, GROUND.on(GROUND.over, 2), pz0], [AX + x + 0.18, GROUND.on(GROUND.over, 2), pz0], [AX + x + 0.18, GROUND.on(GROUND.over, 2), ZS0], [AX + x - 0.18, GROUND.on(GROUND.over, 2), ZS0], [0, 1, 0]);
  }

  // ---------------------------------------------------------------- the colonnade along Peabody and its corner pavilions
  {
    const CY = 4.35, CT = 0.42;
    function colonnade(x0, x1, zf, zb, zc, piers) {
      bx(C.white, x0, x1, CY, CY + CT, zf, zb);
      bx(C.whiteU, x0 + 0.1, x1 - 0.1, CY + CT, CY + CT + 0.08, zf + 0.1, zb);                 // a raised fascia lip
      quad(C.conc, [x0, GROUND.over, zf - 0.2], [x1, GROUND.over, zf - 0.2], [x1, GROUND.over, zb], [x0, GROUND.over, zb], [0, 1, 0]);
      const n = Math.round((x1 - x0) / 5.6);
      for (let i = 0; i <= n; i++) {
        const x = x0 + 0.35 + (x1 - x0 - 0.7) * i / n;
        if (piers.includes(i)) {
          bx(C.brick, x - 0.5, x + 0.5, 0, CY, zc - 0.5, zc + 0.5); bx(C.stone, x - 0.56, x + 0.56, 0, 0.6, zc - 0.56, zc + 0.56); bx(C.stone, x - 0.58, x + 0.58, CY - 0.3, CY, zc - 0.58, zc + 0.58);
          kit.collideBox(x, zc, 1.1, 1.1, 0, CY);
        } else { cyl(C.white, 0.12, 0.12, 0, CY, x, zc, 10); cyl(C.white, 0.2, 0.2, 0, 0.12, x, zc, 10); kit.collideCircle(x, zc, 0.2, CY); }
      }
    }
    colonnade(-736.6, -687.7, 667.9, 675.2, 668.45, [0, 3, 6, 9]);
    colonnade(-806.2, -764.9, 668.6, 673.5, 669.1, [0, 4, 7]);
    function pavilion(x0, x1, z0, z1, h) {
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        const xa = x === x0 ? x0 : x1 - 1.4, za = z === z0 ? z0 : z1 - 1.4;
        bx(C.brick, xa, xa + 1.4, 0, h, za, za + 1.4); bx(C.stone, xa - 0.06, xa + 1.46, 0, 0.7, za - 0.06, za + 1.46);
        bx(C.stone, xa - 0.06, xa + 1.46, h - 1.0, h - 0.7, za - 0.06, za + 1.46);
        kit.collideBox(xa + 0.7, za + 0.7, 1.5, 1.5, 0, h);
      }
      bx(C.brick, x0, x1, h - 0.7, h, z0, z1);                                    // brick beam ring (top band)
      bx(C.cope, x0 - 0.35, x1 + 0.35, h, h + 0.4, z0 - 0.35, z1 + 0.35);         // the flat white roof
      bx(C.white, x0 - 0.25, x1 + 0.25, h + 0.4, h + 0.55, z0 - 0.25, z1 + 0.25);
      quad(C.whiteU, [x0 + 1.4, h - 0.72, z0 + 1.4], [x1 - 1.4, h - 0.72, z0 + 1.4], [x1 - 1.4, h - 0.72, z1 - 1.4], [x0 + 1.4, h - 0.72, z1 - 1.4], [0, -1, 0]);
      quad(C.conc, [x0, GROUND.on(GROUND.over), z0], [x1, GROUND.on(GROUND.over), z0], [x1, GROUND.on(GROUND.over), z1], [x0, GROUND.on(GROUND.over), z1], [0, 1, 0]);
    }
    pavilion(-817.3, -806.2, 667.2, 675.0, 6.2);
    pavilion(-687.8, -679.4, 665.3, 674.1, 6.0);
  }

  // ---------------------------------------------------------------- the outdoor pool courtyard
  const DY = 0.55;                      // the deck stands a step above the colonnade
  const POOL = [[-809.4, 685.5], [-810.1, 685.6], [-810.5, 686.0], [-810.8, 686.6], [-810.6, 700.6], [-803.5, 700.5], [-803.2, 700.3], [-803.0, 699.7], [-802.7, 699.2], [-802.1, 698.9], [-779.8, 698.7], [-779.2, 698.8], [-778.7, 699.2], [-776.2, 706.9], [-776.0, 707.3], [-775.6, 707.6], [-775.1, 707.7], [-762.1, 707.6], [-761.4, 707.3], [-760.9, 706.6], [-761.1, 686.0], [-761.5, 685.3], [-762.3, 685.0]];
  const DECK = [[-818.8, 674.3], [-764.95, 674.3], [-764.95, 675.8], [-756.95, 675.8], [-756.7, 711.4], [-760.1, 711.5], [-760.1, 713.5], [-818.4, 714.3]];
  let water = null;
  {
    S_deck();
    function S_deck() {
      // deck slab with the pool cut out (its edge shows at the fence), pool floor, tiled walls, coping
      C.deck.g.push(kit.extrude(DECK, 0, DY, [POOL]));
      flatPoly(C.poolF, POOL, 0.06);
      for (let i = 0; i < POOL.length; i++) {
        const a = POOL[i], b = POOL[(i + 1) % POOL.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        if (!pip(mx + nx * 0.2, mz + nz * 0.2, POOL)) { nx = -nx; nz = -nz; }
        const o = 0.012;
        quad(C.tile, [a[0] + nx * o, 0.06, a[1] + nz * o], [b[0] + nx * o, 0.06, b[1] + nz * o], [b[0] + nx * o, DY, b[1] + nz * o], [a[0] + nx * o, DY, a[1] + nz * o], [nx, 0, nz]);
        quad(C.lane, [a[0] + nx * (o + 0.002), DY - 0.14, a[1] + nz * (o + 0.002)], [b[0] + nx * (o + 0.002), DY - 0.14, b[1] + nz * (o + 0.002)], [b[0] + nx * (o + 0.002), DY - 0.06, b[1] + nz * (o + 0.002)], [a[0] + nx * (o + 0.002), DY - 0.06, a[1] + nz * (o + 0.002)], [nx, 0, nz]);
      }
      C.cope.g.push(kit.extrude(kit.offset(POOL, 0.4), DY, DY + 0.035, [POOL]));
    }
    // lane stripes and T's on the floor of the 50 m lap pool (five lanes), ropes on the water
    const zA = 685.6, zB = 698.7, nL = 5, lw = (zB - zA) / nL, xW = -810.4, xE = -761.4;
    for (let k = 0; k < nL; k++) {
      const z = zA + lw * (k + 0.5);
      quad(C.lane, [xW + 2.0, 0.07, z - 0.13], [xE - 2.0, 0.07, z - 0.13], [xE - 2.0, 0.07, z + 0.13], [xW + 2.0, 0.07, z + 0.13], [0, 1, 0]);
      for (const x of [xW + 2.0, xE - 2.0]) quad(C.lane, [x - 0.13, 0.071, z - 0.5], [x + 0.13, 0.071, z - 0.5], [x + 0.13, 0.071, z + 0.5], [x - 0.13, 0.071, z + 0.5], [0, 1, 0]);
      bx(C.white, xW - 0.75, xW - 0.15, DY, DY + 0.45, z - 0.3, z + 0.3); bx(C.navy, xW - 0.8, xW - 0.1, DY + 0.45, DY + 0.5, z - 0.32, z + 0.32);   // starting blocks
    }
    const ropeC = [C.navy, C.white, C.orange, C.white];
    for (let k = 1; k < nL; k++) {
      const z = zA + lw * k, n = 28;
      for (let i = 0; i < n; i++) { const xa = xW + 0.3 + (xE - xW - 0.6) * i / n, xb = xW + 0.3 + (xE - xW - 0.6) * (i + 1) / n; bx(i < 3 || i >= n - 3 ? C.orange : ropeC[i % 4], xa, xb, 0.43, 0.52, z - 0.05, z + 0.05); }
    }
    // backstroke flags 5 m from each end
    for (const x of [xW + 5, xE - 5]) {
      for (const z of [zA - 1.2, zB + 1.2]) cyl(C.steel, 0.04, 0.04, DY, DY + 2.3, x, z, 6);
      tube(C.white, [x, DY + 2.2, zA - 1.2], [x, DY + 2.2, zB + 1.2], 0.012, 4);
      for (let i = 0; i < 16; i++) { const z = zA - 0.9 + (zB - zA + 1.8) * i / 16; tri(i % 2 ? C.orange : C.navy, [x, DY + 2.2, z], [x, DY + 2.2, z + 0.62], [x, DY + 1.85, z + 0.31], [1, 0, 0]); tri(i % 2 ? C.orange : C.navy, [x, DY + 2.2, z], [x, DY + 2.2, z + 0.62], [x, DY + 1.85, z + 0.31], [-1, 0, 0]); }
    }
    // two 1 m springboards over the diving bay from the south deck
    for (const x of [-771.5, -766.0]) {
      bx(C.mech, x - 0.6, x + 0.6, DY, DY + 0.75, 709.4, 711.6);
      const g = new T.BoxGeometry(0.52, 0.07, 4.8); g.rotateX(-0.03); g.translate(x, DY + 0.82, 707.7); C.white.g.push(g);
      for (const s of [-1, 1]) tube(C.steel, [x + s * 0.5, DY, 710.9], [x + s * 0.5, DY + 1.6, 710.4], 0.03);
      kit.collideBox(x, 710.5, 1.3, 2.4, 0, 1.6);
    }
    // the lifeguard chair (white, tall) on the north deck
    { const x = -786.0, z = 683.4;
      for (const [dx, dz] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]]) tube(C.white, [x + dx * 1.4, DY, z + dz * 1.4], [x + dx, DY + 2.0, z + dz], 0.05);
      bx(C.white, x - 0.5, x + 0.5, DY + 2.0, DY + 2.1, z - 0.45, z + 0.45); bx(C.white, x - 0.5, x + 0.5, DY + 2.1, DY + 2.9, z - 0.5, z - 0.42);
      cyl(C.steel, 0.025, 0.025, DY + 2.9, DY + 4.1, x, z - 0.2, 5); C.orange.g.push(new T.ConeGeometry(1.1, 0.5, 10, 1, true).translate(x, DY + 4.2, z - 0.2));
      kit.collideBox(x, z, 1.5, 1.5, 0, 3); }
    // loungers in rows along the north and south decks, umbrellas between them
    const lounger = (x, z, rot, M) => {
      const g1 = new T.BoxGeometry(0.66, 0.1, 1.35); g1.translate(0, 0.3, 0.2);
      const g2 = new T.BoxGeometry(0.66, 0.1, 0.75); g2.rotateX(-0.85); g2.translate(0, 0.55, -0.68);
      const fr = new T.BoxGeometry(0.7, 0.26, 1.9); fr.translate(0, 0.0, 0.0); fr.scale(1, 1, 1);
      for (const g of [g1, g2]) { g.rotateY(rot); g.translate(x, DY, z); M.g.push(g); }
      const leg = new T.BoxGeometry(0.62, 0.26, 0.06); for (const dz of [-0.4, 0.8]) { const l = leg.clone(); l.translate(0, 0.13, dz); l.rotateY(rot); l.translate(x, DY, z); C.white.g.push(l); }
      fr.dispose(); leg.dispose();
    };
    for (let i = 0; i < 13; i++) {
      const x = -809.0 + i * 3.6; if (Math.abs(x + 786) < 2.4) continue;
      lounger(x, 679.2, 0, i % 3 === 1 ? C.orange : C.navy);
      if (x < -781) lounger(x + 0.4, 711.2, Math.PI, i % 2 ? C.white : C.navy);
    }
    for (const [x, z, M] of [[-801.0, 678.4, C.orange], [-790.2, 678.4, C.navy], [-772.0, 678.4, C.orange], [-798.0, 712.0, C.navy], [-788.0, 712.0, C.orange], [-763.0, 680.0, C.navy]]) {
      cyl(C.steel, 0.035, 0.035, DY, DY + 2.5, x, z, 6); M.g.push(new T.ConeGeometry(1.45, 0.55, 12, 1, true).translate(x, DY + 2.55, z)); kit.collideCircle(x, z, 0.12, 2.5);
    }
    // planters with shrubs against the blue curtain wall and the spine
    for (const [x, z] of [[-815.0, 710.5], [-758.8, 690.0], [-758.8, 700.0], [-815.5, 690.0]]) { bx(C.planter, x - 1.0, x + 1.0, DY, DY + 0.6, z - 1.0, z + 1.0); kit.shrub(x, DY + 0.6, z, 1.3, 1.6); kit.collideBox(x, z, 2.0, 2.0, 0, 1.2); }
    // fence: a low brick wall under black pickets, a gate opposite the colonnade's middle; steps up to the deck
    const GX0 = -787.2, GX1 = -784.6;
    function fence(ax, az, bx2, bz, gate) {
      const L = Math.hypot(bx2 - ax, bz - az), dx = (bx2 - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
      const runs = gate ? [[0, gate[0]], [gate[1], L]] : [[0, L]];
      for (const [s, t] of runs) {
        const P = (u, y, d) => [ax + dx * u + nx * d, y, az + dz * u + nz * d];
        const g = kit.box(t - s, 0.75, 0.32, ...[0, 0, 0]); g.rotateY(Math.atan2(-dz, dx)); const [cx, , cz] = P((s + t) / 2, 0, 0); g.translate(cx, 0, cz); C.brick.g.push(g);
        const gc = kit.box(t - s + 0.06, 0.07, 0.4, 0, 0.75, 0); gc.rotateY(Math.atan2(-dz, dx)); gc.translate(cx, 0, cz); C.stone.g.push(gc);
        for (const y of [0.95, 1.85]) tube(C.fence, P(s, y, 0), P(t, y, 0), 0.025, 4);
        for (let u = s + 0.06; u < t; u += 0.16) { quad(C.fence, P(u - 0.012, 0.82, 0), P(u + 0.012, 0.82, 0), P(u + 0.012, 1.95, 0), P(u - 0.012, 1.95, 0), [nx, 0, nz]); quad(C.fence, P(u - 0.012, 0.82, 0), P(u + 0.012, 0.82, 0), P(u + 0.012, 1.95, 0), P(u - 0.012, 1.95, 0), [-nx, 0, -nz]); }
        for (let u = s; u <= t + 0.01; u += Math.max(0.5, (t - s) / Math.max(1, Math.round((t - s) / 2.4)))) { const [px, , pz] = P(u, 0, 0); bx(C.fence, px - 0.05, px + 0.05, 0.75, 2.0, pz - 0.05, pz + 0.05); }
        kit.collideBox(cx, cz, t - s, 0.4, Math.atan2(-dz, dx), 2.0);
      }
    }
    fence(-806.0, 674.25, -765.0, 674.25, [GX0 + 806.0, GX1 + 806.0]);
    fence(-817.2, 675.1, -806.2, 675.1);
    fence(-818.85, 675.1, -818.85, 704.6);
    for (const [z0, z1, y] of [[673.25, 673.8, DY / 2]]) { bx(C.conc, GX0, GX1, 0, y, z0, z1); raisedStrip(GX0 + 0.1, (z0 + z1) / 2, GX1 - 0.1, (z0 + z1) / 2, (z1 - z0) / 2, y); }
    raisedStrip(GX0 + 0.1, 674.05, GX1 - 0.1, 674.05, 0.25, DY);
    // the deck is walked on at its own height; the water blocks
    for (const [z0, z1] of [[674.3, 694.3], [694.3, 714.3]]) raisedStrip(-818.6, (z0 + z1) / 2, -757.0, (z0 + z1) / 2, (z1 - z0) / 2, DY);
    kit.collideWater(POOL);
    // the water: the game's rippling water, tinted pool-blue and see-through to the tiled floor
    const wm = waterMaterial();
    wm.color.set('#3fb5c8'); wm.transparent = true; wm.opacity = 0.62; wm.depthWrite = false; wm.metalness = 0.15; wm.roughness = 0.1; wm.forceSinglePass = true;   // flat water: one pass, not back-then-front
    const wg = new T.ShapeGeometry(new T.Shape(POOL.map(([x, z]) => new T.Vector2(x, -z))));
    wg.rotateX(-Math.PI / 2); wg.translate(0, DY - 0.1, 0);
    water = new T.Mesh(wg, wm); water.receiveShadow = true; water.renderOrder = 2; water.name = 'arc-pool';
  }

  // ---------------------------------------------------------------- rooftop air handlers, vents, the pool wing's units
  {
    const unit = (x, z, y, w, d, h, fans = 2) => {
      bx(C.mech, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
      bx(C.mechD, x - w / 2 + 0.1, x + w / 2 - 0.1, y + h, y + h + 0.05, z - d / 2 + 0.1, z + d / 2 - 0.1);
      for (let k = 0; k < fans; k++) cyl(C.mechD, 0.5, 0.5, y + h, y + h + 0.25, x - w / 2 + (k + 0.5) * w / fans, z, 12);
      bx(C.mechD, x - w / 2 - 0.1, x + w / 2 + 0.1, y - 0.02, y + 0.2, z - d / 2 - 0.1, z + d / 2 + 0.1);
    };
    const yr = HL - 0.5;
    for (const [x, z] of [[-790, 721], [-775, 721], [-722, 700], [-708, 700], [-722, 714], [-738, 772.6], [-783, 772.0], [-842, 790 - 20]]) unit(x, z, yr, 4.2, 2.2, 1.8);
    for (const [x, z] of [[-780, 747], [-718, 746], [-674, 712], [-674, 752]]) unit(x, z, 13.7, 5.0, 2.6, 2.0, 3);
    for (const [x, z] of [[-836, 724], [-836, 760]]) unit(x, z, 12.7, 8.0, 3.2, 2.6, 4);
    for (const [x, z] of [[-845, 742], [-828, 742], [-700, 690], [-765, 730], [-820, 718]]) cyl(C.mechD, 0.35, 0.35, x < -819 ? 12.7 : yr, (x < -819 ? 12.7 : yr) + 1.1, x, z, 8);
    // a duct run on the low roof to the vault's clerestory
    bx(C.mech, -742.4, -739.0, yr, yr + 1.2, 700, 728);
  }

  // ---------------------------------------------------------------- landscaping along Peabody
  for (const x of [-731.5, -722.0, -712.5, -703.0, -694.0]) kit.shrub(x, 0, 666.4, 1.1, 1.8, [0.95, 1.0, 0.9]);
  for (const x of [-802.0, -793.0, -778.0, -769.5]) kit.shrub(x, 0, 667.0, 1.0, 1.7);
  kit.shrub(AX - 16.5, 0, 668.8, 1.8, 2.6); kit.shrub(AX + 16.5, 0, 668.6, 1.6, 2.4, [0.85, 0.95, 0.85]);

  // ---------------------------------------------------------------- merge into four meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true, top: '#f0ece6', y0: 6, y1: 16 });
  const smooth = kit.material({ color: '#ffffff', kind: 2, vertexColors: true, rough: 0.72 });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const fin = (b) => {
    const out = b.g.slice();
    if (b.t.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.t, 3)); out.push(g); }
    for (const g of out) { if (!g.attributes.normal) g.computeVertexNormals(); kit.tint(g, b.hex); }
    return out;
  };
  const of = (k) => [...BK.values()].filter(b => b.k === k).flatMap(fin);
  const group = new T.Group();
  group.add(kit.merge(of('b'), brick), kit.merge(of('s'), smooth), kit.merge(of('g'), glass, { shadow: false }));
  if (water) group.add(water);
  return { object: group };
}
