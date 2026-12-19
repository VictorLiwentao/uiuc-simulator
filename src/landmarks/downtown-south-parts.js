// Helpers and the everyday building fabric for downtown-south.js (not a landmark module itself, never listed in index.js).
// Downtown Champaign between Church / Main Street and University Avenue is mostly 1880s-1920s two- and three-storey
// brick commercial fronts with a shop on the ground floor (refs: scratchpad r12/dts/refs/NOTES.md, photos of the 100
// blocks of N Neil, N Walnut, Taylor and Chester streets), plus a ring of 1960s-2010s offices, banks and clinics west of
// Neil. Everything here draws into one facade-kit (four vertex-coloured buckets: brick, stone, glass, roof) plus one
// unlit bucket for bulbs and lit signs, so the whole fabric is five draw calls.
//  - makeEnv(kit): map lookups (street segments, building rings, shop spans) shared with the streets in the main module;
//  - block(rec, spec): a footprint-true commercial block. Each wall is classified from the map: a street front (an
//    unobstructed street within ~18 m outward), a party wall (a neighbour within half a metre: drawn only above the
//    neighbour), or an exposed side or back (blank brick with a few flush windows, a back door, a ghost sign now and
//    then). Street fronts get a storefront ground floor (display windows on a bulkhead, transom bar, a recessed door,
//    sign band with the shop's name from the map, an awning on some), punched upper windows (flat stone lintels,
//    segmental brick arches, round heads, or paired), and a cornice (corbelled brick, bracketed metal, or stone).
//  - modern(rec, spec): 1960s-2010s offices and clinics: precast spandrel bands and ribbon glazing on every exposed side.
import { makeFacadeKit } from './facade-kit.js';
import { fogify } from '../env.js';
import { FACE } from '../layers.js';

export const hash01 = (s) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
export const rnd = (seed) => { let s = Math.floor(hash01(seed) * 4294967295) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------------------------------------------------------------- map lookups
export function makeEnv(kit) {
  const W = kit.world;
  const CELL = 24, key = (i, j) => i * 8192 + j;
  const segs = [], sgrid = new Map();
  const BOX = [-1760, -1290, -1040, -820];
  const inBox = (x, z, m = 0) => x > BOX[0] - m && x < BOX[2] + m && z > BOX[1] - m && z < BOX[3] + m;
  W.roads.forEach(([cls, wdm, flat], ri) => {
    for (let i = 0; i + 3 < flat.length; i += 2) {
      const ax = flat[i] / 10, az = flat[i + 1] / 10, bx = flat[i + 2] / 10, bz = flat[i + 3] / 10;
      if (!inBox(ax, az, 60) && !inBox(bx, bz, 60)) continue;
      const s = segs.length; segs.push([ax, az, bx, bz, wdm / 20, cls, ri]);
      const r = wdm / 20 + 2;
      for (let gi = Math.floor((Math.min(ax, bx) - r) / CELL); gi <= Math.floor((Math.max(ax, bx) + r) / CELL); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - r) / CELL); gj <= Math.floor((Math.max(az, bz) + r) / CELL); gj++) {
          const k = key(gi, gj); let a = sgrid.get(k); if (!a) sgrid.set(k, a = []); a.push(s);
        }
    }
  });
  const segD = (x, z, s) => {
    const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    return Math.hypot(ax + dx * t - x, az + dz * t - z);
  };
  // distance from (x, z) to the edge of the nearest road ribbon of class c0..c1 (negative inside it)
  const roadDist = (x, z, c0 = 0, c1 = 1, exRi = -1) => {
    const L = sgrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!L) return 99;
    let best = 99; for (const si of L) { const s = segs[si]; if (s[5] < c0 || s[5] > c1 || s[6] === exRi) continue; const d = segD(x, z, s) - s[4]; if (d < best) best = d; }
    return best;
  };
  // buildings
  const blds = [], BC = 32, bgrid = new Map(), byId = new Map();
  W.b.forEach((b, bi) => {
    const f = b[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const r = [];
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; r.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (!inBox((x0 + x1) / 2, (z0 + z1) / 2, 80)) return;
    const B = { id: b[7], bi, r, h: b[2] / 10, x0, x1, z0, z1 }; blds.push(B); byId.set(b[7], B);
    for (let i = Math.floor(x0 / BC); i <= Math.floor(x1 / BC); i++) for (let j = Math.floor(z0 / BC); j <= Math.floor(z1 / BC); j++) { const k = key(i, j); let a = bgrid.get(k); if (!a) bgrid.set(k, a = []); a.push(B); }
  });
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bldAt = (x, z, exceptId = null) => {
    const L = bgrid.get(key(Math.floor(x / BC), Math.floor(z / BC))); if (!L) return null;
    for (const B of L) if (B.id !== exceptId && x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1 && pip(x, z, B.r)) return B;
    return null;
  };
  const edgeDist = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; d = Math.min(d, segD(x, z, [a[0], a[1], b[0], b[1]])); } return d; };
  // signed distance to the nearest building wall (negative inside one)
  const bldDist = (x, z, pad = 6) => {
    let best = pad; const seen = new Set();
    for (let i = Math.floor((x - pad) / BC); i <= Math.floor((x + pad) / BC); i++) for (let j = Math.floor((z - pad) / BC); j <= Math.floor((z + pad) / BC); j++) {
      const L = bgrid.get(key(i, j)); if (!L) continue;
      for (const B of L) { if (seen.has(B)) continue; seen.add(B); if (x < B.x0 - pad || x > B.x1 + pad || z < B.z0 - pad || z > B.z1 + pad) continue; const d = edgeDist(x, z, B.r), s = pip(x, z, B.r) ? -d : d; if (s < best) best = s; }
    }
    return best;
  };
  // shop spans per building id (from the map's storefronts; the game's shop doors sit on these spans)
  const shops = new Map(), S = W.street;
  if (S && S.shops) S.shops.forEach((s, i) => {
    const b = W.b[s[9]]; if (!b) return;
    const name = (s[6] & 2) ? null : (S.names[s[5]] || null);
    const e = { a: [s[0] / 10, s[1] / 10], b: [s[2] / 10, s[3] / 10], name, cat: s[4], i };
    let a = shops.get(b[7]); if (!a) shops.set(b[7], a = []); a.push(e);
  });
  // street-life points (so new props keep clear of meters, hydrants, bins, stops, blades and lamps)
  const pts = [];
  if (S) for (const [name, n] of [['meters', 3], ['hydrants', 3], ['cans', 3], ['boxes', 3], ['stops', 4], ['blades', 6], ['bus', 5]]) {
    const a = S[name]; if (!a) continue;
    for (let i = 0; i < a.length; i += n) { const x = a[i] / 10, z = a[i + 1] / 10; if (inBox(x, z, 10)) pts.push([x, z, name]); }
  }
  for (const k of ['lamp', 'bench', 'bike']) for (const p of (W.props[k] || [])) { const x = p[0] / 10, z = p[1] / 10; if (inBox(x, z, 10)) pts.push([x, z, k]); }
  const mapTrees = [];
  for (let i = 0; i + 3 < W.trees.length; i += 4) { const x = W.trees[i] / 10, z = W.trees[i + 1] / 10; if (inBox(x, z, 10)) mapTrees.push([x, z]); }   // x, z, h, kind
  const near = (list, x, z, r) => { for (const p of list) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true; return false; };
  return { W, segs, roadDist, bldAt, bldDist, pip, byId, blds, shops, pts, mapTrees, near, segD, inBox };
}

// ---------------------------------------------------------------- letters: the facade font has A-Z, 0, 1, ' . &
export const signText = (s) => (s || '').toUpperCase().replace(/[ÉÈ]/g, 'E').replace(/[’`]/g, "'").replace(/\+/g, '&').replace(/[^A-Z01'.& ]/g, '').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------- the fabric builder
export function makeFabric(kit, env) {
  const F = makeFacadeKit(kit), { THREE } = kit, P = F.P, GL = F.GL;
  const glow = [];   // unlit geometries (bulbs, lit sign faces), tinted
  const glowBox = (hex, g) => { glow.push(kit.tint(g, hex)); };
  const C = {
    roof: P('roof', '#55575a'), roofL: P('roof', '#7b7c7b'), gravel: P('roof', '#8a877f'), rtu: P('stone', '#a9aba8'), rtuD: P('stone', '#7d807f'),
    black: P('stone', '#232323'), dark: P('stone', '#2f2c29'), steel: P('stone', '#6f7275'), alu: P('stone', '#b9bcbc'),
    cream: P('stone', '#e6e0d1'), lime: P('stone', '#d8d1c0'), limeD: P('stone', '#c9c0ae'), concrete: P('stone', '#b8b3a8'),
    white: P('stone', '#efede6'), letter: P('stone', '#f3ead2'), gold: P('stone', '#d9b25a'), letterD: P('stone', '#1c1c1c'),
  };
  const paint = (m, c) => P(m, c);
  // a box in wall space with only its visible faces (front, top, bottom, ends): no back face against the wall
  const fb = (p, fr, u0, u1, y0, y1, d0, d1) => {
    F.fq(p, fr, u0, u1, y0, y1, d0);
    F.hq(p, fr, u0, u1, y1, d0, d1, 1); F.hq(p, fr, u1, u0, y0, d0, d1, -1);
    F.sq(p, fr, u0, y0, y1, d0, d1, -1); F.sq(p, fr, u1, y0, y1, d1, d0, 1);
  };
  F.fbv = fb;
  // flush window (for backs and sides): glass, frame strips, a sill
  const flushWin = (fr, u, y0, y1, w, frameP, trimP) => {
    // glass 2 cm off the wall, the rails over it 1.4 cm off the glass (at 1.2 cm and 4 mm they fought from 75-130 m)
    F.fq(GL, fr, u - w / 2, u + w / 2, y0, y1, -0.02);
    F.fq(frameP, fr, u - w / 2 - 0.06, u - w / 2, y0, y1, -0.024); F.fq(frameP, fr, u + w / 2, u + w / 2 + 0.06, y0, y1, -0.024);
    F.fq(frameP, fr, u - w / 2, u + w / 2, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, -0.034);
    F.fq(frameP, fr, u - w / 2, u + w / 2, y1 - 0.06, y1, -0.034);
    F.fq(trimP, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0 - 0.1, y0, -0.07); F.hq(trimP, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0, -0.07, 0, 1);
  };
  F.flushWin = flushWin;
  // flat window for upper floors (from the fourth storey up): glass laid on the face with jambs, head, meeting rail and a
  // sill, no cut opening (14 triangles against ~36 for a punched one); cols > 1 adds mullions
  const flatWin = (fr, u, y0, y1, w, frameP, trimP, cols = 1) => {
    const a = u - w / 2, b = u + w / 2;
    F.fq(GL, fr, a, b, y0, y1, -0.02);   // 2 cm off the wall (at 1 cm it fought from ~120 m), the bars 1.4 cm off the glass
    F.fq(frameP, fr, a - 0.07, a, y0, y1 + 0.07, -0.024); F.fq(frameP, fr, b, b + 0.07, y0, y1 + 0.07, -0.024);
    F.fq(frameP, fr, a, b, y1, y1 + 0.07, -0.024);
    if (cols > 1) for (let k = 1; k < cols; k++) { const m = a + w * k / cols; F.fq(frameP, fr, m - 0.04, m + 0.04, y0, y1, -0.034); }
    else F.fq(frameP, fr, a, b, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, -0.034);
    F.fq(trimP, fr, a - 0.1, b + 0.1, y0 - 0.12, y0, -0.06); F.hq(trimP, fr, a - 0.1, b + 0.1, y0, -0.06, 0, 1);
  };
  F.flatWin = flatWin;
  // punched window, cheaper than F.win: hole (reveals, glass), sash, a sill (front and top) and a flat lintel face
  const win = (holes, fr, u, y0, y1, w, { trim, frameP, arch = false, seg = 0, lintel = true, sill = true, sash = { cols: 1, rows: 2 } } = {}) => {
    const h = { u, w, y0, y1, arch, seg, D: 0.2 };
    holes.push(h);
    if (sash) F.sash(frameP, fr, h, 0.2, sash);
    if (sill) { F.fq(trim, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0 - 0.12, y0, -0.07); F.hq(trim, fr, u - w / 2 - 0.08, u + w / 2 + 0.08, y0, -0.07, 0, 1); }
    if (lintel && !arch && !seg) F.fq(trim, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y1, y1 + 0.24, -0.03);
    return h;
  };
  F.win2 = win;

  // ------------------------------------------------------------ edge classification
  // front: a street (class 0/1) within reach outward with no building in between; kerb distance
  // party: a neighbour building just outside (its height); side: anything else (back: an alley or lot within 14 m)
  function classify(rec, a, b, fr) {
    const L = fr.L, out = { kind: 'side', kerb: 99, nh: 0, alley: false };
    let fronts = 0, party = 0, nh = 0;
    for (const t of [0.2, 0.5, 0.8]) {
      const mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t;
      const N = env.bldAt(mx + fr.n[0] * 0.6, mz + fr.n[2] * 0.6, rec.id);
      if (N) { party++; nh = Math.max(nh, N.h); continue; }
      for (let d = 1; d <= 19; d += 1) {
        const x = mx + fr.n[0] * d, z = mz + fr.n[2] * d;
        if (d > 1 && env.bldAt(x, z, rec.id)) break;
        if (env.roadDist(x, z, 0, 1) < 0) { fronts++; out.kerb = Math.min(out.kerb, d); break; }
      }
      if (env.roadDist(mx + fr.n[0] * 6, mz + fr.n[2] * 6, 2, 2) < 6) out.alley = true;
    }
    if (party >= 2) { out.kind = 'party'; out.nh = nh; }
    else if (fronts >= 2 || (fronts >= 1 && L < 9)) out.kind = 'front';
    return out;
  }
  F.classify = classify;

  // shop spans on an edge, as [u0, u1, name, cat]
  function spansOn(rec, a, b, fr) {
    const list = env.shops.get(rec.id) || [], out = [];
    for (const s of list) {
      const pu = (p) => (p[0] - a[0]) * fr.d[0] + (p[1] - a[1]) * fr.d[2], pv = (p) => (p[0] - a[0]) * fr.n[0] + (p[1] - a[1]) * fr.n[2];
      if (Math.abs(pv(s.a)) > 0.8 || Math.abs(pv(s.b)) > 0.8) continue;
      let u0 = pu(s.a), u1 = pu(s.b); if (u0 > u1) [u0, u1] = [u1, u0];
      if (u1 < -0.5 || u0 > fr.L + 0.5) continue;
      out.push([Math.max(0.3, u0), Math.min(fr.L - 0.3, u1), s.name, s.cat]);
    }
    return out.sort((p, q) => p[0] - q[0]);
  }
  F.spansOn = spansOn;

  // ------------------------------------------------------------ one storefront unit u0..u1 on a ground floor
  // o: { frameP, bulkP, signP, letterP, awnP, name, door: 'c' | 'l' | 'r' | null, gh, transom, recess }
  function storefront(fr, u0, u1, o, holes) {
    const gh = o.gh, top = Math.min(3.2, gh - 0.75), w = u1 - u0;
    if (w < 1.6) return;
    const D = 0.34;
    const h = { u: (u0 + u1) / 2, w, y0: 0.06, y1: top, D, rev: o.frameP };
    holes.push(h);
    const fp = o.frameP, a = u0, b = u1;
    // door position
    let du = null; const dw = Math.min(1.1, w * 0.3);
    if (o.door === 'c') du = (a + b) / 2; else if (o.door === 'l') du = a + 0.25 + dw / 2; else if (o.door === 'r') du = b - 0.25 - dw / 2;
    // bulkhead (split around the door)
    const bulk = (x0, x1) => { if (x1 - x0 > 0.05) { F.fq(o.bulkP, fr, x0, x1, 0.06, 0.62, D - 0.02); F.fq(fp, fr, x0, x1, 0.62, 0.7, D - 0.025); } };
    if (du === null) bulk(a, b); else { bulk(a, du - dw / 2 - 0.06); bulk(du + dw / 2 + 0.06, b); }
    // transom bar and head
    const ty = Math.min(top - 0.5, 2.45);
    F.fq(fp, fr, a, b, ty, ty + 0.09, D - 0.025);
    if (o.transom !== false) for (let u = a + 0.55; u < b - 0.3; u += 0.55) F.fq(fp, fr, u - 0.02, u + 0.02, ty + 0.09, top, D - 0.022);
    // mullions
    const nM = Math.max(1, Math.round(w / 1.7));
    for (let k = 1; k < nM; k++) { const u = a + w * k / nM; if (du !== null && Math.abs(u - du) < dw / 2 + 0.15) continue; F.fq(fp, fr, u - 0.045, u + 0.045, 0.62, ty, D - 0.025); }
    // door: frame, glass, push bar
    if (du !== null) {
      F.fq(fp, fr, du - dw / 2 - 0.06, du + dw / 2 + 0.06, 0.02, ty + 0.09, D - 0.03);
      F.fq(GL, fr, du - dw / 2 + 0.1, du + dw / 2 - 0.1, 0.3, ty - 0.12, D - 0.035);
      F.fq(C.alu, fr, du - dw / 2 + 0.12, du + dw / 2 - 0.12, 1.0, 1.05, D - 0.04);
    }
    // sign band
    if (o.signP) {
      const sy0 = top + 0.18, sy1 = Math.min(gh - 0.35, sy0 + 0.75);
      if (sy1 - sy0 > 0.35) {
        fb(o.signP, fr, a + 0.1, b - 0.1, sy0, sy1, -0.07, 0);
        const txt = signText(o.name);
        if (txt) {
          const hgt = Math.min(0.42, (sy1 - sy0) * 0.62), pitch = Math.min(hgt * 0.95, (w - 0.5) / Math.max(1, txt.length));
          if (pitch > 0.14) F.letters(o.letterP || C.letter, fr, txt, (a + b) / 2, sy0 + (sy1 - sy0 - Math.min(hgt, pitch * 1.25)) / 2, Math.min(hgt, pitch * 1.25), pitch, -0.085, 0.13);
        }
      }
    }
    // awning
    if (o.awnP) {
      const y = top + 0.12, dep = Math.min(1.5, o.awnDep ?? 1.25), drop = 0.62;
      F.quad(o.awnP, fr.P(a, y, -0.02), fr.P(b, y, -0.02), fr.P(b, y - drop, -dep), fr.P(a, y - drop, -dep), [fr.n[0], 1.6, fr.n[2]]);
      F.quad(o.awnP, fr.P(a, y - drop, -dep), fr.P(b, y - drop, -dep), fr.P(b, y - drop - 0.28, -dep), fr.P(a, y - drop - 0.28, -dep), fr.n);
      F.tri(o.awnP, fr.P(a, y, -0.02), fr.P(a, y - drop, -dep), fr.P(a, y - drop - 0.28, -dep), [-fr.d[0], 0, -fr.d[2]]);
      F.tri(o.awnP, fr.P(b, y, -0.02), fr.P(b, y - drop - 0.28, -dep), fr.P(b, y - drop, -dep), [fr.d[0], 0, fr.d[2]]);
      if (o.stripeP) for (let u = a + 0.3; u < b - 0.05; u += 0.6) {
        const u2 = Math.min(b, u + 0.3);
        F.quad(o.stripeP, fr.P(u, y + 0.004, -0.02 - 0.004), fr.P(u2, y + 0.004, -0.02 - 0.004), fr.P(u2, y - drop + 0.004, -dep - 0.004), fr.P(u, y - drop + 0.004, -dep - 0.004), [fr.n[0], 1.6, fr.n[2]]);
        F.fq(o.stripeP, fr, u, u2, y - drop - 0.28, y - drop, -dep - 0.006);
      }
      // underside
      F.quad(o.awnP, fr.P(b, y - 0.02, -0.02), fr.P(a, y - 0.02, -0.02), fr.P(a, y - drop - 0.02, -dep), fr.P(b, y - drop - 0.02, -dep), [0, -1, 0]);
    }
  }
  F.storefront = storefront;

  // ------------------------------------------------------------ the commercial block
  // spec: { brick, trim, frame, shop (storefront frame), bulk, sign, awn: [colours], cornice: 'corbel'|'metal'|'stone'|'flat',
  //         win: 'flat'|'seg'|'arch'|'pair'|'top-arch'|'chicago', pitch, gh, floors, h, roof, ghost: 'TEXT', noShop }
  function block(rec, sp) {
    const R = rnd(rec.id + 'blk');
    const H = sp.h ?? rec.h;
    const gh = sp.gh ?? Math.min(4.6, Math.max(3.8, H * 0.42));
    const corH = sp.cornice === 'flat' ? 0.35 : sp.cornice === 'stone' ? 0.6 : 1.0;
    const nUp = sp.floors ?? Math.max(0, Math.round((H - gh - corH) / 3.7));
    const fh = nUp ? (H - gh - corH) / nUp : 0;
    const brick = paint('brick', sp.brick), trim = paint('stone', sp.trim || '#d8d1c0'), frameP = paint('stone', sp.frame || '#e8e4da');
    const shopP = paint('stone', sp.shop || '#262626'), bulkP = paint('stone', sp.bulk || sp.shop || '#262626');
    const signs = sp.sign || ['#1d1d1d'];
    const awns = sp.awn || [];
    let nShop = 0, frontLen = 0;
    F.ringWalls(rec.r, (fr, i, a, b) => {
      const L = fr.L;
      if (L < 0.4) return;
      const cl = classify(rec, a, b, fr);
      if (cl.kind === 'party') {
        if (H > cl.nh + 0.25) F.wall(brick, fr, 0, L, Math.max(0, cl.nh - 0.05), H, []);
        return;
      }
      const sideFront = sp.sideWin && cl.kind === 'side' && L >= 4;
      if ((cl.kind === 'front' || sideFront) && L >= 2.2) {
        frontLen += L;
        // ground floor
        const holes = [];
        const spans = sp.noShop || sideFront ? [] : spansOn(rec, a, b, fr);
        const units = [];
        if (sideFront) {
          const n = Math.max(1, Math.round((L - 1) / 3.2));
          for (let k = 0; k < n; k++) win(holes, fr, 0.5 + (L - 1) * (k + 0.5) / n, 0.95, Math.min(gh - 0.7, 3.0), 1.2, { trim, frameP });
        } else if (spans.length) {
          let u = 0.45;
          for (const [s0, s1, name, cat] of spans) {
            if (s0 - u > 2.4) units.push([u, s0 - 0.35, null]);
            units.push([Math.max(u, s0), s1, name ?? '']);
            u = s1 + 0.45;
          }
          if (L - 0.45 - u > 2.0) units.push([u, L - 0.45, null]);
        } else if (L > 3) {
          const n = Math.max(1, Math.round((L - 0.9) / (sp.unit ?? 7.5)));
          for (let k = 0; k < n; k++) { const u0 = 0.45 + (L - 0.9) * k / n, u1 = 0.45 + (L - 0.9) * (k + 1) / n; units.push([u0 + (k ? 0.22 : 0), u1 - (k < n - 1 ? 0.22 : 0), k === 0 && R() < 0.7 ? '' : undefined]); }
        }
        for (const [u0, u1, name] of units) {
          const isShop = name !== null && name !== undefined;
          const sIdx = nShop++;
          storefront(fr, u0, u1, {
            gh, frameP: shopP, bulkP, transom: sp.transom,
            signP: isShop || R() < 0.35 ? paint('stone', signs[sIdx % signs.length]) : null,
            letterP: sp.letter ? paint('stone', sp.letter) : null,
            name: isShop ? name : '', door: isShop ? 'c' : (R() < 0.5 ? 'l' : 'r'),
            awnP: awns.length && (isShop ? R() < (sp.awnP ?? 0.6) : R() < 0.25) ? paint('stone', awns[sIdx % awns.length]) : null,
            stripeP: sp.stripe ? paint('stone', sp.stripe) : null,
          }, holes);
        }
        F.wall(sp.groundP ? paint('stone', sp.groundP) : brick, fr, 0, L, 0, gh, holes, 0.34);
        // a belt / storefront cornice over the ground floor
        fb(sp.beltP ? paint('stone', sp.beltP) : trim, fr, 0, L, gh - 0.28, gh, -0.14, 0);
        // upper floors
        if (nUp > 0) {
          const uh = [];
          const pitch = sp.pitch ?? (sp.win === 'pair' ? 3.6 : 2.7);
          const n = Math.max(1, Math.round((L - 1.0) / pitch)), bw = (L - 1.0) / n;
          const flatFrom = sp.flatFrom ?? 2;
          for (let f = 0; f < nUp; f++) {
            const y0 = gh + f * fh + 0.8, y1 = Math.min(gh + (f + 1) * fh - 0.45, y0 + 2.1);
            const top = f === nUp - 1, flat = f >= flatFrom;
            for (let k = 0; k < n; k++) {
              const u = 0.5 + bw * (k + 0.5);
              const style = f === 0 && sp.win2 ? sp.win2 : sp.win === 'top-arch' ? (top ? 'arch' : 'flat') : sp.win;
              if (flat) {
                // high up: the same rhythm, drawn flat on the face
                if (style === 'pair') {
                  const w = Math.min(0.95, bw * 0.27);
                  for (const s of [-1, 1]) flatWin(fr, u + s * (w / 2 + 0.12), y0, y1, w, frameP, trim);
                  if (sp.surround) { const sr = paint('stone', sp.surround), x0 = u - w - 0.12 - 0.3, x1 = u + w + 0.12 + 0.3; F.fq(sr, fr, x0, x1, y0 - 0.35, y0 - 0.12, -0.03); F.fq(sr, fr, x0, x1, y1 + 0.07, y1 + 0.35, -0.03); F.fq(sr, fr, x0, x0 + 0.3, y0 - 0.12, y1 + 0.07, -0.03); F.fq(sr, fr, x1 - 0.3, x1, y0 - 0.12, y1 + 0.07, -0.03); F.fq(sr, fr, u - 0.12, u + 0.12, y0, y1, -0.03); }
                } else if (style === 'chicago' && bw > 2.6) flatWin(fr, u, y0, y1, bw * 0.72, frameP, trim, 3);
                else { const w = Math.min(1.15, bw * 0.48); flatWin(fr, u, y0, y1, w, frameP, trim); F.fq(trim, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y1 + 0.07, y1 + 0.3, -0.03); }
                continue;
              }
              if (style === 'pair') {
                const w = Math.min(0.95, bw * 0.27);
                for (const s of [-1, 1]) win(uh, fr, u + s * (w / 2 + 0.12), y0, y1, w, { trim, frameP, lintel: !sp.surround, sill: !sp.surround });
                if (sp.surround) { const sr = paint('stone', sp.surround), x0 = u - w - 0.12 - 0.3, x1 = u + w + 0.12 + 0.3; F.fq(sr, fr, x0, x1, y0 - 0.35, y0, -0.03); F.fq(sr, fr, x0, x1, y1, y1 + 0.35, -0.03); F.fq(sr, fr, x0, x0 + 0.3, y0, y1, -0.03); F.fq(sr, fr, x1 - 0.3, x1, y0, y1, -0.03); F.fq(sr, fr, u - 0.12, u + 0.12, y0, y1, -0.03); }
              } else if (style === 'chicago' && bw > 2.6) {
                const w = bw * 0.72;
                win(uh, fr, u, y0, y1, w, { trim, frameP, sash: { cols: 3, rows: 1, meet: false } });
              } else {
                const w = Math.min(1.15, bw * 0.48);
                const arch = style === 'arch', seg = style === 'seg';
                win(uh, fr, u, y0, arch ? y1 - w / 2 : y1, w, { trim, frameP, arch, seg: seg ? 0.22 : 0 });
                if (arch || seg) F.archBand(trim, fr, u, arch ? y1 - w / 2 : y1, w / 2 + 0.01, w / 2 + 0.16, 0.05, 8);
              }
            }
          }
          F.wall(brick, fr, 0, L, gh, H, uh, 0.2);
          // sill band on some
          if (sp.bands) for (let f = 0; f < nUp; f++) fb(trim, fr, 0, L, gh + f * fh + 0.62, gh + f * fh + 0.8, -0.05, 0);
        } else F.wall(brick, fr, 0, L, gh, H, []);
        cornice(fr, L, H, sp, trim, brick);
        return;
      }
      // exposed side / back
      F.wall(brick, fr, 0, L, 0, H, []);
      if (L > 4 && H > 6 && !sp.blankSides) {
        const n = Math.floor((L - 1) / 3.4);
        for (let f = 0; f < nUp; f++) for (let k = 0; k < n; k++) if (R() < (cl.alley ? 0.55 : 0.3)) flushWin(fr, 0.5 + (L - 1) * (k + 0.5) / n, gh + f * fh + 0.85, gh + f * fh + 0.85 + Math.min(1.9, fh - 1.3), 0.95, frameP, trim);
      }
      if (cl.alley && L > 3) {   // a service door
        const u = 1 + R() * (L - 2);
        F.fq(C.dark, fr, u - 0.5, u + 0.5, 0, 2.2, -0.02); F.fq(trim, fr, u - 0.6, u + 0.6, 2.2, 2.32, -0.04);
      }
      if (sp.ghost && L > 8 && H > 7 && !sp._ghosted) {
        sp._ghosted = true;
        F.fq(paint('stone', sp.ghostBg || '#8b6c58'), fr, L * 0.15, L * 0.85, H - 3.6, H - 1.4, FACE.lap);
        F.letters(paint('stone', '#d9d2c2'), fr, sp.ghost, L / 2, H - 3.05, 1.1, Math.min(1.0, L * 0.6 / sp.ghost.length), FACE.accent, 0.15);
      }
      // a band at the top of exposed walls so they read as finished brick
      fb(trim, fr, 0, L, H - 0.12, H, -0.05, 0);
    });
    // roof
    F.flatRoof(rec.r, H - 0.75, H, { roofP: sp.roofP ? paint('roof', sp.roofP) : C.roof, copeP: trim, wallP: brick, t: 0.3 });
    // rooftop: units and a hatch
    const A = Math.abs(F.area(rec.r));
    if (A > 120) {
      let cx = 0, cz = 0; for (const p of rec.r) { cx += p[0]; cz += p[1]; } cx /= rec.r.length; cz /= rec.r.length;
      const nU = A > 600 ? 3 : A > 250 ? 2 : 1;
      for (let k = 0; k < nU; k++) {
        const x = cx + (R() - 0.5) * Math.sqrt(A) * 0.35, z = cz + (R() - 0.5) * Math.sqrt(A) * 0.35;
        if (!env.pip(x, z, rec.r)) continue;
        const w = 1.6 + R() * 1.4, d = 1.2 + R() * 1.0;
        F.boxr(k % 2 ? C.rtuD : C.rtu, x, z, w, d, H - 0.75, H + 0.5 + R() * 0.5, R() * 0.2);
      }
    }
    return { gh, nUp, fh, H, frontLen };
  }

  // cornice styles
  function cornice(fr, L, H, sp, trim, brick) {
    const c = sp.cornice || 'corbel';
    if (c === 'corbel') {
      fb(brick, fr, 0, L, H - 1.15, H - 0.95, -0.1, 0);
      const n = Math.max(2, Math.round(L / 0.9));
      for (let k = 0; k < n; k++) { const u = (k + 0.5) * L / n; F.fq(brick, fr, u - 0.16, u + 0.16, H - 0.95, H - 0.62, -0.1); F.hq(brick, fr, u + 0.16, u - 0.16, H - 0.95, -0.1, 0, -1); }
      fb(brick, fr, 0, L, H - 0.62, H - 0.36, -0.2, 0);
      fb(trim, fr, -0.05, L + 0.05, H - 0.1, H, -0.08, 0.3);
    } else if (c === 'metal') {
      const mp = paint('stone', sp.metal || '#3a3a38');
      fb(mp, fr, 0, L, H - 1.0, H - 0.75, -0.08, 0);
      fb(mp, fr, -0.1, L + 0.1, H - 0.3, H, -0.5, 0);
      const n = Math.max(2, Math.round(L / 1.5));
      for (let k = 0; k <= n; k++) { const u = 0.15 + (L - 0.3) * k / n; F.fq(mp, fr, u - 0.1, u + 0.1, H - 0.75, H - 0.3, -0.42); F.sq(mp, fr, u - 0.1, H - 0.75, H - 0.3, -0.42, 0, -1); F.sq(mp, fr, u + 0.1, H - 0.75, H - 0.3, 0, -0.42, 1); }
      F.fq(mp, fr, 0, L, H - 0.75, H - 0.3, -0.02);
    } else if (c === 'stone') {
      fb(trim, fr, 0, L, H - 0.6, H - 0.42, -0.12, 0);
      fb(trim, fr, -0.06, L + 0.06, H - 0.14, H, -0.12, 0.3);
    } else {
      fb(trim, fr, -0.04, L + 0.04, H - 0.1, H, -0.06, 0.3);
    }
  }

  // ------------------------------------------------------------ modern offices / clinics / banks
  // spec: { wall (brick or precast colour), wallM: 'brick'|'stone', band, glassFrame, floors, gh, ribbon (0..1), entry }
  function modern(rec, sp) {
    const R = rnd(rec.id + 'mod');
    const H = sp.h ?? rec.h;
    const gh = sp.gh ?? 4.2;
    const nUp = sp.floors ?? Math.max(0, Math.round((H - gh - 0.9) / 3.8));
    const fh = nUp ? (H - gh - 0.9) / nUp : 0;
    const wallP = paint(sp.wallM || 'brick', sp.wall), band = paint('stone', sp.band || '#cfc9bb'), mull = paint('stone', sp.mull || '#3a3c3e');
    F.ringWalls(rec.r, (fr, i, a, b) => {
      const L = fr.L; if (L < 0.4) return;
      const cl = classify(rec, a, b, fr);
      if (cl.kind === 'party') { if (H > cl.nh + 0.25) F.wall(wallP, fr, 0, L, Math.max(0, cl.nh - 0.05), H, []); return; }
      const front = cl.kind === 'front';
      if (L < 3) { F.wall(wallP, fr, 0, L, 0, H, []); return; }
      // ground floor: glass on fronts (with shop spans getting doors and names), punched on sides
      const gHoles = [];
      const spans = front ? spansOn(rec, a, b, fr) : [];
      if (front) {
        const n = Math.max(1, Math.round((L - 1.2) / 6));
        const unitW = (L - 1.2) / n;
        for (let k = 0; k < n; k++) {
          const u0 = 0.6 + unitW * k + 0.2, u1 = 0.6 + unitW * (k + 1) - 0.2;
          const sp0 = spans.find(s => s[1] > u0 && s[0] < u1);
          storefront(fr, u0, u1, { gh, frameP: mull, bulkP: band, transom: false, signP: sp0 && sp0[2] ? paint('stone', sp.sign || '#24303a') : null, name: sp0 ? sp0[2] : '', door: sp0 ? 'c' : (k === 0 && sp.entry !== false ? 'c' : null), letterP: C.white }, gHoles);
        }
      } else if (H > 5) {
        // sides and backs: flat windows (nobody sees them closely)
        const n = Math.floor((L - 1) / 3.2);
        for (let k = 0; k < n; k++) if (R() < 0.6) flatWin(fr, 0.5 + (L - 1) * (k + 0.5) / n, 0.9, 2.9, 1.4, mull, band);
      }
      F.wall(wallP, fr, 0, L, 0, gh, gHoles, 0.3);
      // upper floors: ribbon windows between spandrel bands (or punched pairs)
      const holes = [];
      for (let f = 0; f < nUp; f++) {
        const y0 = gh + f * fh + 0.9, y1 = gh + (f + 1) * fh - 0.55;
        if (sp.ribbon) {
          const m = 0.7, segN = Math.max(1, Math.round((L - 2 * m) / 9)), segW = (L - 2 * m) / segN;
          for (let k = 0; k < segN; k++) {
            const u0 = m + segW * k + 0.25, u1 = m + segW * (k + 1) - 0.25;
            if (front) { holes.push({ u: (u0 + u1) / 2, w: u1 - u0, y0, y1, D: 0.16, rev: mull }); for (let u = u0 + 1.5; u < u1 - 0.3; u += 1.5) F.fq(mull, fr, u - 0.04, u + 0.04, y0, y1, 0.15); }
            else { F.fq(GL, fr, u0, u1, y0, y1, -0.01); F.fq(mull, fr, u0 - 0.06, u1 + 0.06, y1, y1 + 0.08, -0.024); for (let u = u0 + 1.5; u < u1 - 0.3; u += 1.5) F.fq(mull, fr, u - 0.04, u + 0.04, y0, y1, -0.024); }
          }
        } else {
          const pitch = sp.pitch ?? 3.0, n = Math.max(1, Math.round((L - 1) / pitch));
          for (let k = 0; k < n; k++) { const u = 0.5 + (L - 1) * (k + 0.5) / n; if (front) { holes.push({ u, w: sp.winW ?? 1.5, y0, y1, D: 0.18, rev: mull }); F.fq(mull, fr, u - 0.03, u + 0.03, y0, y1, 0.17); } else flatWin(fr, u, y0, y1, sp.winW ?? 1.5, mull, band); }
        }
        if (sp.ribbon) fb(band, fr, 0, L, y0 - 0.9, y0 - 0.05, -0.06, 0);
      }
      F.wall(wallP, fr, 0, L, gh, H, holes, 0.18);
      fb(band, fr, 0, L, gh - 0.4, gh, -0.12, 0);
      fb(sp.capP ? paint('stone', sp.capP) : band, fr, -0.05, L + 0.05, H - 0.45, H, -0.1, 0.3);
    });
    F.flatRoof(rec.r, H - 0.6, H, { roofP: C.roofL, copeP: band, wallP, t: 0.3 });
    const A = Math.abs(F.area(rec.r));
    let cx = 0, cz = 0; for (const p of rec.r) { cx += p[0]; cz += p[1]; } cx /= rec.r.length; cz /= rec.r.length;
    if (A > 150) for (let k = 0; k < (A > 800 ? 4 : 2); k++) {
      const x = cx + (R() - 0.5) * Math.sqrt(A) * 0.4, z = cz + (R() - 0.5) * Math.sqrt(A) * 0.4;
      if (env.pip(x, z, rec.r)) F.boxr(C.rtu, x, z, 2 + R() * 2, 1.5 + R(), H - 0.6, H + 0.6 + R() * 0.6, 0);
    }
    return { gh, nUp, fh, H };
  }

  // ------------------------------------------------------------ small house (hip roof, siding) and shed
  function house(rec, sp) {
    const H = sp.h ?? 5.6, sid = paint('brick', sp.wall || '#d9d4c6'), trim = paint('stone', '#f2efe6');
    F.ringWalls(rec.r, (fr) => {
      const L = fr.L; if (L < 0.4) return;
      const holes = [];
      if (L > 3) { const n = Math.floor(L / 2.8); for (const f of [0, 1]) for (let k = 0; k < n; k++) win(holes, fr, (k + 0.5) * L / n, 0.9 + f * 2.8, 2.3 + f * 2.8, 0.85, { trim, frameP: trim }); }
      F.wall(sid, fr, 0, L, 0, H, holes, 0.12);
    });
    // a low hip roof over the bounding box of the ring (in its own frame)
    const phi = F.phiOf(rec.id); const c = Math.cos(phi), s = Math.sin(phi);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of rec.r) { const u = x * c - z * s, v = x * s + z * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
    F.site(0, 0, phi); F.roof(paint('roof', sp.roof || '#4d4a48'), x0, x1, z0, z1, H, { pitch: 0.55, ov: 0.4, type: 'hip', fascia: trim }); F.site(0, 0, 0);
  }

  // ------------------------------------------------------------ finish
  // (a generator: the facade kit's merge pauses between buckets)
  function* finish() {
    const group = yield* F.finishSteps();
    // the glass becomes shop glass (ground-floor windows get shop interiors after dark); its window tags (aWin/aRoom)
    // are left to tagWindows at load, which groups the panes into windows and gives each its room
    const shopGlass = kit.material({ color: '#1f272d', kind: 4, shops: true });
    group.traverse((o) => { if (o.isMesh && o.material && o.material.metalness === 0.55) o.material = shopGlass; });
    if (glow.length) {
      const m = kit.merge(glow, fogify(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true })), { shadow: false });
      m.name = 'dts-glow'; group.add(m);
    }
    return group;
  }
  return { F, C, block, modern, house, storefront, classify, spansOn, glowBox, finish, fb, win, cornice };
}

// ---------------------------------------------------------------- palettes
export const BR = {
  red: '#8e4434', brown: '#7a3d30', dark: '#6a3329', orange: '#a5503a', deep: '#5f342b', buff: '#cdb57e', tan: '#b89a70',
  paintRed: '#a8343c', paintCream: '#e2dacb', paintGrey: '#9d978c', paintGreen: '#5d6b58', cream: '#d9cdb4', brownBuff: '#a98a62',
};
export const FR = { black: '#232323', wood: '#3d2a1f', green: '#1f4e3d', cream: '#e8e4da', maroon: '#5a1f22', white: '#f2f0ea', bronze: '#4a3b2b' };
export const AW = { black: '#1e1e1e', maroon: '#7e1e2a', green: '#1f5e45', teal: '#2e8aa0', rust: '#a33a1c', navy: '#22324a', tan: '#b79d74', red: '#a8222c', grey: '#4a4a4a' };
