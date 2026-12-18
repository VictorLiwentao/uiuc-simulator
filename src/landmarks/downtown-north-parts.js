// Helpers for downtown-north.js (not a landmark module itself, never listed in index.js MODULES).
//  - makeBlocks: a private copy of the parametric block builder in green-street-edge-parts.js (so edits there cannot
//    break downtown): any OSM outline walked edge by edge and floor by floor, each bay a cell (punched window, tall
//    window, storefront, lobby, loggia, oriel, solid), bands, fins, parapet or mansard, rooftop plant, a dark core,
//    plus lettering (with digits), shop doors with boards and awnings, canopies, porches and an emissive bucket for
//    signs and lit rooms. Everything goes through the facade kit's vertex-coloured buckets.
//  - makeStreets: map checks (roads by class, building walls, map trees, StreetLife's furniture), the kerb runs, a
//    decal mesh for paving, brick bands, tree grates and lot striping, and downtown street furniture.
import { U, fogify } from '../env.js';

export function makeBlocks(kit, F) {
  const { THREE } = kit;
  const P = F.P, GL = F.GL;
  F.BK.emis = { t: new Map(), g: [], vc: true };
  const B = (c) => P('brick', c), S = (c) => P('stone', c), R = (c) => P('roof', c), E = (c) => P('emis', c);
  const LIT = [E('#d9c39a'), E('#e2cfa6'), E('#cdb68d')];
  const X = {};

  // ---------------------------------------------------------------- polygon helpers
  X.simplify = (r, tol = 0.3) => {
    const pts = r.map(p => [p[0], p[1]]);
    let changed = true;
    while (changed && pts.length > 3) {
      changed = false;
      for (let i = 0; i < pts.length; i++) {
        const n = pts.length, a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
        const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
        const d = L < 1e-6 ? 0 : Math.abs((b[0] - a[0]) * dz - (b[1] - a[1]) * dx) / L;
        if (d < tol || Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.25) { pts.splice(i, 1); changed = true; break; }
      }
    }
    return pts;
  };
  // clip a ring to a half-plane a*x + b*z <= c (Sutherland-Hodgman)
  X.clip = (r, a, b, c) => {
    const out = [], ins = (p) => a * p[0] + b * p[1] <= c + 1e-6;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], pi = ins(p), qi = ins(q);
      if (pi) out.push(p);
      if (pi !== qi) { const dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c, t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  };
  X.clipBox = (r, x0, x1, z0, z1) => { let o = r; if (x0 != null) o = X.clip(o, -1, 0, -x0); if (x1 != null) o = X.clip(o, 1, 0, x1); if (z0 != null) o = X.clip(o, 0, -1, -z0); if (z1 != null) o = X.clip(o, 0, 1, z1); return o; };
  X.inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  X.bbox = (r) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; };
  // deterministic noise
  X.h = (a, b = 0, c = 0) => { let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (c * 83492791), 0x27d4eb2d); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

  // edges of a ring as outward frames; inner = a courtyard ring (its outside is the court)
  function edgesOf(ring, inner) {
    let r = F.wind(ring); if (inner) r = r.slice().reverse();
    const out = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) continue;
      const fr = F.edge(a, b);
      out.push({ fr, L, a, b, nx: fr.n[0], nz: fr.n[2], inner: !!inner, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 });
    }
    return out;
  }
  X.edgesOf = edgesOf;

  // ---------------------------------------------------------------- lettering (facade-kit font plus the digits it lacks)
  const DIG = {
    '2': [[0, 0.8, 0.2, 1], [0.2, 1, 0.8, 1], [0.8, 1, 1, 0.8], [1, 0.8, 1, 0.6], [1, 0.6, 0, 0], [0, 0, 1, 0]],
    '3': [[0, 1, 1, 1], [1, 1, 0.45, 0.55], [0.45, 0.55, 0.8, 0.55], [0.8, 0.55, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.8, 0], [0.8, 0, 0, 0]],
    '4': [[0.75, 0, 0.75, 1], [0.75, 1, 0, 0.3], [0, 0.3, 1, 0.3]],
    '5': [[1, 1, 0, 1], [0, 1, 0, 0.55], [0, 0.55, 0.8, 0.55], [0.8, 0.55, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.8, 0], [0.8, 0, 0, 0]],
    '6': [[0.9, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0], [0, 0, 1, 0], [1, 0, 1, 0.5], [1, 0.5, 0, 0.5]],
    '7': [[0, 1, 1, 1], [1, 1, 0.35, 0]], '8': [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0], [0, 0.52, 1, 0.52]],
    '9': [[0.1, 0, 0.8, 0], [0.8, 0, 1, 0.25], [1, 0.25, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5]],
  };
  X.text = (p, fr, text, uc, yb, hgt, pitch, dep = -0.03) => {
    const u0 = uc - pitch * text.length / 2, lw = Math.min(pitch * 0.78, hgt * 0.72), t = hgt * 0.14;
    [...text.toUpperCase()].forEach((ch, i) => {
      const cu = u0 + pitch * (i + 0.5);
      if (!DIG[ch]) { if (ch !== ' ') F.letters(p, fr, ch, cu, yb, hgt, pitch, dep); return; }
      const o = cu - lw / 2;
      for (const [x0, y0, x1, y1] of DIG[ch]) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yb2 = yb + y1 * hgt;
        let du = ub - ua, dy = yb2 - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb2 += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        F.quad(p, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb2 - py, dep), fr.P(ub + pu, yb2 + py, dep), fr.n);
      }
    });
  };

  // ---------------------------------------------------------------- wall strips, merged along a floor
  // Wall quads at depth 0 of the same paint and height band that touch end to end become one quad (the dark core
  // behind the walls hides any T-junction hairline).
  const pend = new Map();
  let pfr = null;
  const flushStrips = () => { for (const q of pend.values()) F.fq(q.p, q.fr, q.u0, q.u1, q.y0, q.y1); pend.clear(); };
  const wq = (p, fr, u0, u1, y0, y1) => {
    if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return;
    if (fr !== pfr) { flushStrips(); pfr = fr; }
    const key = p.m + p.c + '|' + y0.toFixed(3) + '|' + y1.toFixed(3);
    const q = pend.get(key);
    if (q && Math.abs(q.u1 - u0) < 1e-3) { q.u1 = u1; return; }
    if (q) F.fq(q.p, q.fr, q.u0, q.u1, q.y0, q.y1);
    pend.set(key, { p, fr, u0, u1, y0, y1 });
  };
  X.flushStrips = flushStrips;

  // ---------------------------------------------------------------- cells
  // an opening in a cell u0..u1 x y0..y1: the wall round it (paint wp), reveals (rp) to depth D, glass at the back
  function opening(fr, u0, u1, y0, y1, ua, ub, ya, yb, wp, rp, D, o = {}) {
    if (o.baseP && o.baseTop) { const bt = Math.min(o.baseTop, ya); wq(o.baseP, fr, u0, u1, y0, bt); if (ya > bt + 0.005) wq(wp, fr, u0, u1, bt, ya); }
    else if (ya > y0 + 0.005) wq(wp, fr, u0, u1, y0, ya);
    if (yb < y1 - 0.005) wq(wp, fr, u0, u1, yb, y1);
    if (ua > u0 + 0.005) wq(wp, fr, u0, ua, ya, yb);
    if (ub < u1 - 0.005) wq(wp, fr, ub, u1, ya, yb);
    // reveals: head (faces down), sill (up), jambs
    F.quad(rp, fr.P(ua, yb, 0), fr.P(ub, yb, 0), fr.P(ub, yb, D), fr.P(ua, yb, D), [0, -1, 0]);
    if (!o.noSill) F.quad(rp, fr.P(ua, ya, 0), fr.P(ub, ya, 0), fr.P(ub, ya, D), fr.P(ua, ya, D), [0, 1, 0]);
    F.quad(rp, fr.P(ua, ya, 0), fr.P(ua, yb, 0), fr.P(ua, yb, D), fr.P(ua, ya, D), fr.d);
    F.quad(rp, fr.P(ub, ya, 0), fr.P(ub, yb, 0), fr.P(ub, yb, D), fr.P(ub, ya, D), [-fr.d[0], 0, -fr.d[2]]);
    if (!o.noGlass) F.fq(o.glassP || GL, fr, ua, ub, ya, yb, D);
    // mullions and transoms in the frame paint
    const mp = o.mullP || rp, md = D - 0.025, bw = o.bar || 0.06;
    const nm = o.mull ?? (ub - ua > 1.75 ? Math.max(1, Math.round((ub - ua) / 1.5) - 1) : 0);
    for (let i = 1; i <= nm; i++) { const u = ua + (ub - ua) * i / (nm + 1); F.fq(mp, fr, u - bw / 2, u + bw / 2, ya, yb, md); }
    if (o.transom) { const y = o.transom; F.fq(mp, fr, ua, ub, y - bw / 2, y + bw / 2, md); }
  }
  X.opening = opening;

  // ---------------------------------------------------------------- the block
  // spec: { ring, holes?, H, gf, fh, par, bay, front:[nx,nz], wall(e,k,f,nf)->paint, cell(e,k,f,nf)->type,
  //   rev (reveal/frame paint), D, win:{w,h,sill}, bands?, baseP, copeP, roofP, coreP, ground(e)->'lobby'|'retail'|'units',
  //   lobby:{bays, canopy paint, sign, signP}, rail paint, slab paint, glassRail, edgeY0(e)->y, mansard:{h, inset, p},
  //   rtu: n, pent: {w, d, h, p}, fins(e,k)->paint|null, oriel paint }
  X.block = (s) => {
    const H = s.H, par = s.par ?? 0.9, gf = s.gf ?? 4.2, fhT = s.fh ?? 3.1;
    const mans = s.mansard || null;
    const wallTop = H - (mans ? mans.h : 0);
    const roofY = mans ? H : H - par;
    const topF = mans ? wallTop - 0.3 : roofY;
    const nf = Math.max(1, Math.round((topF - gf) / fhT) + 1);
    const fh = nf > 1 ? (topF - gf) / (nf - 1) : topF;
    const ys = [0]; for (let f = 0; f < nf; f++) ys.push(f === 0 ? Math.min(gf, topF) : gf + fh * f);
    const ring = X.simplify(s.ring, s.tol ?? 0.3);
    const holes = (s.holes || []).map(h => X.simplify(h, s.tol ?? 0.3)).filter(h => h.length >= 3);
    const D = s.D ?? 0.2, rev = s.rev, win = Object.assign({ w: 1.5, h: 1.75, sill: 0.85 }, s.win || {});
    const bayW = s.bay ?? 3.2;
    const all = edgesOf(ring, false).concat(...holes.map(h => edgesOf(h, true)));
    // front edge: the long outer edge whose normal best matches s.front
    let front = null, best = -1e9;
    if (s.front) for (const e of all) { if (e.inner || e.L < 6) continue; const sc = e.nx * s.front[0] + e.nz * s.front[1] + Math.min(e.L, 40) * 0.01; if (sc > best) { best = sc; front = e; } }
    const info = { nf, ys, fh, gf, roofY, wallTop, ring, holes, front, edges: all };
    for (const e of all) {
      e.isFront = e === front;
      const y0e = s.edgeY0 ? s.edgeY0(e) : 0;
      if (y0e === Infinity) continue;
      const fr = e.fr;
      const n = e.L < (s.minBay ?? 2.2) ? 0 : Math.max(1, Math.round(e.L / (s.bayFn ? s.bayFn(e) : bayW)));
      e.n = n; e.bw = n ? e.L / n : e.L;
      const gmode = s.ground ? s.ground(e) : 'units';
      // the lobby bays on the front edge
      let lob0 = -1, lob1 = -1;
      if (e.isFront && s.lobby && n >= 1) {
        const nb = Math.min(n, s.lobby.bays || 2), c = s.lobby.at != null ? Math.round(s.lobby.at * (n - 1)) : Math.floor((n - 1) / 2);
        lob0 = Math.max(0, Math.min(n - nb, c - Math.floor((nb - 1) / 2))); lob1 = lob0 + nb - 1;
      }
      e.lob0 = lob0; e.lob1 = lob1;
      for (let f = 0; f < nf; f++) {
        let y0 = ys[f], y1 = ys[f + 1];
        if (f === nf - 1) y1 = wallTop - (mans ? 0 : 0);   // the top floor runs to the parapet (or the mansard)
        if (y1 <= y0e + 0.01) continue;
        const partial = y0 < y0e;
        if (partial) y0 = y0e;
        if (!n) { wq(s.wall(e, -1, f, nf), fr, 0, e.L, y0, y1); continue; }
        for (let k = 0; k < n; k++) {
          const u0 = k * e.bw, u1 = (k + 1) * e.bw, wp = s.wall(e, k, f, nf);
          if (partial) { wq(wp, fr, u0, u1, y0, y1); continue; }
          const yTopWin = f === nf - 1 ? Math.min(y1 - (mans ? 0.4 : par) - 0.35, ys[f] + fh - 0.35) : y1 - 0.35;
          if (f === 0 && (gmode === 'retail' || (k >= lob0 && k <= lob1))) {
            // storefront / lobby glazing
            const isL = k >= lob0 && k <= lob1;
            const ua = u0 + (isL && k > lob0 ? 0 : 0.3), ub = u1 - (isL && k < lob1 ? 0 : 0.3);
            const yb = Math.min(y1 - 0.75, 3.6);
            opening(fr, u0, u1, y0, y1, ua, ub, 0.32, yb, wp, s.shopFrame || S('#26282b'), 0.25, { transom: yb - 0.6, mull: Math.max(1, Math.round((ub - ua) / 1.6) - 1), bar: 0.07, baseP: s.baseP, baseTop: 0.32, glassP: s.shopGlass });
            if (s.shopGlow && !isL) { F.fq(s.shopGlow, fr, ua + 0.1, ub - 0.1, yb - 0.55, yb - 0.08, 0.235); F.fq(S('#3b3734'), fr, ua + 0.1, ub - 0.1, 0.34, 0.95, 0.235); }
            if (isL && k === Math.floor((lob0 + lob1) / 2)) {
              const uc = lob1 > lob0 && (lob1 - lob0) % 2 === 1 ? u1 : (u0 + u1) / 2;
              // double door: darker leaves with push bars
              F.fq(S('#1d2023'), fr, uc - 1.0, uc + 1.0, 0.32, 2.45, 0.2);
              F.fq(GL, fr, uc - 0.9, uc - 0.06, 0.4, 2.35, 0.19); F.fq(GL, fr, uc + 0.06, uc + 0.9, 0.4, 2.35, 0.19);
              F.fq(S('#b9bcbf'), fr, uc - 0.75, uc - 0.15, 1.0, 1.05, 0.17); F.fq(S('#b9bcbf'), fr, uc + 0.15, uc + 0.75, 1.0, 1.05, 0.17);
            }
            continue;
          }
          let type = s.cell ? s.cell(e, k, f, nf) : 'win';
          if (f === 1 && k >= lob0 && k <= lob1 && (type === 'door' || type === 'loggia')) type = 'win';   // keep the lobby canopy clear
          if (type === 'solid' || e.bw < 1.4) { wq(wp, fr, u0, u1, y0, y1); continue; }
          const rp = s.revFn ? s.revFn(e, k, f) : rev;
          const ground = f === 0 ? { baseP: s.baseP, baseTop: Math.min(0.55, win.sill * 0.7) } : {};
          if ((type === 'win' || type === 'tall' || type === 'wide' || type === 'pair') && s.flat && s.flat(e, k, f)) {
            // a cheap window where nobody looks closely (backs, high floors): glass and a mullion laid on the wall
            const w = type === 'wide' ? Math.min(e.bw - 0.5, win.w * 1.7) : type === 'pair' ? Math.min(e.bw - 0.45, win.w * 1.45) : Math.min(e.bw - 0.6, win.w);
            const ya = y0 + (type === 'tall' ? 0.35 : win.sill), yb = Math.min(yTopWin, ya + (type === 'tall' ? win.h + win.sill - 0.35 : win.h));
            const uc = (u0 + u1) / 2;
            wq(wp, fr, u0, u1, y0, y1);
            const lit = f >= 1 && !e.inner && X.h(k + 7, f * 13 + 5, Math.round(e.mx * 7 + e.mz * 3)) < (s.lit ?? 0.16);
            F.fq(lit ? LIT[(k + f) % LIT.length] : (s.flatGlass || GL), fr, uc - w / 2, uc + w / 2, ya, yb, -0.025);   // 2.5 cm off the wall, the bar 1.5 cm off the glass
            if (type === 'pair' || w > 1.75) F.fq(rev, fr, uc - 0.04, uc + 0.04, ya, yb, -0.04);
            continue;
          }
          if (type === 'win' || type === 'tall' || type === 'wide' || type === 'pair' || type === 'slot') {
            const w = type === 'wide' ? Math.min(e.bw - 0.5, win.w * 1.7) : type === 'slot' ? Math.min(0.6, e.bw - 0.6) : type === 'pair' ? Math.min(e.bw - 0.45, win.w * 1.45) : Math.min(e.bw - 0.6, win.w);
            const ya = y0 + (type === 'tall' ? 0.35 : win.sill), yb = Math.min(yTopWin, ya + (type === 'tall' ? win.h + win.sill - 0.35 : win.h) + (f === 0 ? 0.25 : 0));
            const uc = (u0 + u1) / 2 + (s.offU ? s.offU(e, k, f) : 0);
            opening(fr, u0, u1, y0, y1, uc - w / 2, uc + w / 2, ya, yb, wp, rp, D, Object.assign({ mull: type === 'pair' ? 1 : type === 'slot' ? 0 : undefined, transom: s.transom ? ya + (yb - ya) * 0.72 : 0, noSill: f >= 2 && !s.sill }, ground));
            if (s.sill) { F.fq(s.sill, fr, uc - w / 2 - 0.06, uc + w / 2 + 0.06, ya - 0.1, ya, -0.07); F.hq(s.sill, fr, uc - w / 2 - 0.06, uc + w / 2 + 0.06, ya, -0.07, 0, 1); }
            // a share of the rooms have their blinds down and the light on (lit at night by the sign mesh)
            if (f >= 1 && type !== 'slot' && !e.inner && X.h(k + 7, f * 13 + 5, Math.round(e.mx * 7 + e.mz * 3)) < (s.lit ?? 0.16)) F.fq(LIT[(k + f) % LIT.length], fr, uc - w / 2 + 0.08, uc + w / 2 - 0.08, ya + 0.08, yb - 0.08, D - 0.015);
          } else if (type === 'door' || type === 'juliet') {
            const w = Math.min(e.bw - 0.7, type === 'juliet' ? 1.3 : 1.9), ya = y0 + 0.08, yb = Math.min(yTopWin + 0.1, y0 + 2.45);
            const uc = (u0 + u1) / 2;
            opening(fr, u0, u1, y0, y1, uc - w / 2, uc + w / 2, ya, yb, wp, rp, D, Object.assign({ mull: 1 }, ground));
            if (type === 'juliet') { const rl = s.rail || S('#222'); F.fbox(rl, fr, uc - w / 2 - 0.1, uc + w / 2 + 0.1, y0 + 1.0, y0 + 1.06, -0.18, -0.1); F.fbox(rl, fr, uc - w / 2 - 0.1, uc + w / 2 + 0.1, y0 + 0.12, y0 + 0.18, -0.18, -0.1); for (let i = 0; i <= 6; i++) { const u = uc - w / 2 - 0.05 + (w + 0.1) * i / 6; F.fq(rl, fr, u - 0.015, u + 0.015, y0 + 0.15, y0 + 1.03, -0.14); } }
            else if (f > 0) balcony(fr, uc, Math.min(e.bw - 0.3, Math.max(2.4, w + 0.8)), y0, s);
          } else if (type === 'loggia') {
            const ua = u0 + 0.25, ub = u1 - 0.25, ya = y0 + 0.02, yb = Math.min(yTopWin + 0.15, y0 + 2.6), dd = 1.5;
            opening(fr, u0, u1, y0, y1, ua, ub, ya, yb, wp, s.logRev || wp, dd, Object.assign({ mull: 2, mullP: rev }, ground));
            if (f > 0) { const rl = s.rail || S('#222'); if (s.glassRail) { F.fq(GL, fr, ua, ub, ya, ya + 1.0, 0.08); F.fbox(rl, fr, ua, ub, ya + 1.0, ya + 1.06, 0.03, 0.12); } else F.fbox(rl, fr, ua, ub, ya, ya + 1.0, 0.02, 0.1); }
          } else if (type === 'oriel') {
            // a projecting bay window: a panel box out 0.75 m with glass on three sides
            const op = s.oriel || S('#e9e7e2'), ua = u0 + 0.35, ub = u1 - 0.35, ya = y0 + 0.3, yb = Math.min(yTopWin + 0.2, y1 - 0.15), pr = 0.75;
            wq(wp, fr, u0, u1, y0, y1);
            const y2 = ya - 0.3, y3 = yb + 0.25;
            F.fq(op, fr, ua, ub, y2, ya, -pr); F.fq(op, fr, ua, ub, yb, y3, -pr);              // front frame, bottom and top
            F.hq(op, fr, ua, ub, y3, -pr, 0, 1); F.hq(op, fr, ua, ub, y2, -pr, 0, -1);          // roof and soffit
            F.sq(op, fr, ua, y2, ya, -pr, 0, -1); F.sq(op, fr, ub, y2, ya, -pr, 0, 1); F.sq(op, fr, ua, yb, y3, -pr, 0, -1); F.sq(op, fr, ub, yb, y3, -pr, 0, 1);
            F.fq(GL, fr, ua, ub, ya, yb, -pr);
            F.sq(GL, fr, ua, ya, yb, -pr, 0, -1); F.sq(GL, fr, ub, ya, yb, -pr, 0, 1);
            for (const u of [ua + 0.05, (ua + ub) / 2, ub - 0.05]) F.fq(op, fr, u - 0.05, u + 0.05, ya, yb, -pr - 0.02);
          } else wq(wp, fr, u0, u1, y0, y1);
        }
      }
      flushStrips();
      // floor bands (slab edges) and vertical fins
      if (s.bands && n) for (let f = 1; f < nf; f++) { const bp = s.bands(e, f, nf); if (!bp || ys[f] < y0e) continue; F.fbox(bp, fr, -0.06, e.L + 0.06, ys[f] - 0.12, ys[f] + 0.16, -0.07, -0.01); }   // stops 1 cm short of the wall: a party wall's far side has windows 2.5 cm out
      if (s.fins && n) for (let k = 0; k <= n; k++) { const fp = s.fins(e, k); if (!fp) continue; const u = k * e.bw; F.fbox(fp, fr, Math.max(-0.02, u - 0.18), Math.min(e.L + 0.02, u + 0.18), Math.max(y0e, s.finY0 ?? gf), wallTop - 0.05, -0.3, 0.02); }
      // parapet cap band and ground plinth line
      if (y0e < wallTop) F.fbox(s.copeP || S('#c9c6bf'), fr, -0.05, e.L + 0.05, wallTop - 0.02, wallTop + 0.12, -0.06, 0.32);
      e.gmode = gmode;
    }
    // inner faces of the parapet (seen from above) and the roof
    const rr = F.wind(ring);
    if (!mans) {
      for (const e of edgesOf(kit.offset(rr, -0.3), false)) F.quad(s.wall(e, 0, nf - 1, nf), e.fr.P(0, roofY, 0), e.fr.P(e.L, roofY, 0), e.fr.P(e.L, wallTop, 0), e.fr.P(0, wallTop, 0), [-e.nx, 0, -e.nz]);
      for (const h of holes) for (const e of edgesOf(kit.offset(F.wind(h), 0.3), true)) F.quad(s.wall(e, 0, nf - 1, nf), e.fr.P(0, roofY, 0), e.fr.P(e.L, roofY, 0), e.fr.P(e.L, wallTop, 0), e.fr.P(0, wallTop, 0), [-e.nx, 0, -e.nz]);
    } else {
      // mansard: a sloped shingle band from the wall top in to the flat roof
      const inR = kit.offset(rr, -mans.inset);
      const n = rr.length;
      for (let i = 0; i < n; i++) {
        const a = rr[i], b = rr[(i + 1) % n], a2 = inR[i], b2 = inR[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.05) continue;
        const fr = F.edge(a, b);
        F.quad(mans.p, [a[0], wallTop, a[1]], [b[0], wallTop, b[1]], [b2[0], H, b2[1]], [a2[0], H, a2[1]], [fr.n[0], 0.8, fr.n[2]]);
      }
      F.flatPoly(s.roofP || R('#8d8c88'), inR, H - 0.02, 1, holes.map(h => kit.offset(F.wind(h), mans.inset)));
      for (const h of holes) { const hr = F.wind(h), hi = kit.offset(hr, mans.inset); for (let i = 0; i < hr.length; i++) { const a = hr[i], b = hr[(i + 1) % hr.length], a2 = hi[i], b2 = hi[(i + 1) % hr.length]; F.quad(mans.p, [a[0], wallTop, a[1]], [b[0], wallTop, b[1]], [b2[0], H, b2[1]], [a2[0], H, a2[1]], [0, 1, 0]); } }
    }
    // dark core behind every wall, so no crack ever shows the sky
    F.ext(s.coreP || S('#2a2b2c'), kit.offset(rr, -0.45), s.coreY0 ?? 0, roofY - 0.05, holes.map(h => kit.offset(F.wind(h), 0.45)));
    if (!mans) F.flatPoly(s.roofP || S('#8f8e8a'), kit.offset(rr, -0.29), roofY, 1, holes.map(h => kit.offset(F.wind(h), 0.29)));
    // rooftop: stair/lift penthouse and mechanical units, placed inside the outline
    const bb = X.bbox(ring), seed = Math.floor(Math.abs(bb.x0 * 7 + bb.z0 * 13));
    const okAt = (x, z, w, d) => [[x - w / 2 - 1, z - d / 2 - 1], [x + w / 2 + 1, z - d / 2 - 1], [x + w / 2 + 1, z + d / 2 + 1], [x - w / 2 - 1, z + d / 2 + 1], [x, z]].every(([px, pz]) => X.inside(ring, px, pz) && !holes.some(h => X.inside(h, px, pz)));
    const ry = mans ? H : roofY;
    if (s.pent !== false) {
      const pw = s.pent?.w ?? 6, pd = s.pent?.d ?? 4.5, ph = s.pent?.h ?? 3.4;
      for (let t = 0; t < 30; t++) {
        const x = bb.x0 + (bb.x1 - bb.x0) * (t ? X.h(seed, t, 1) : 0.5), z = bb.z0 + (bb.z1 - bb.z0) * (t ? X.h(seed, t, 2) : 0.5);
        if (okAt(x, z, pw, pd)) { F.boxr(s.pent?.p || s.wall(front || all[0], 0, nf - 1, nf), x, z, pw, pd, ry - 0.1, ry + ph); F.boxr(s.copeP || S('#c9c6bf'), x, z, pw + 0.2, pd + 0.2, ry + ph, ry + ph + 0.15); info.pent = [x, z]; break; }
      }
    }
    const nr = s.rtu ?? Math.min(3, Math.max(1, Math.round((bb.x1 - bb.x0) * (bb.z1 - bb.z0) / 600)));
    for (let i = 0, t = 0; i < nr && t < 60; t++) {
      const x = bb.x0 + (bb.x1 - bb.x0) * X.h(seed, t, 3), z = bb.z0 + (bb.z1 - bb.z0) * X.h(seed, t, 4), w = 1.6 + X.h(seed, t, 5) * 1.6, d = 1.2 + X.h(seed, t, 6) * 1.0;
      if (!okAt(x, z, w, d)) continue;
      if (info.pent && Math.hypot(x - info.pent[0], z - info.pent[1]) < 6) continue;
      F.boxr(S(i % 3 === 2 ? '#a9aaa6' : '#c3c4c0'), x, z, w, d, ry - 0.1, ry + 1.1 + X.h(seed, t, 7) * 0.5);
      if (i === 0) F.boxr(S('#6d6f70'), x + w * 0.2, z, w * 0.35, d * 0.6, ry + 1.1, ry + 1.35);
      i++;
    }
    return info;
  };

  // a projecting balcony at a wall frame: slab, railing on three sides
  function balcony(fr, uc, w, y0, s) {
    const dp = s.balcD ?? 1.5, sl = s.slab || S('#cfccc4'), rl = s.rail || S('#262729');
    const ua = uc - w / 2, ub = uc + w / 2;
    F.fbox(sl, fr, ua, ub, y0 - 0.2, y0 + 0.02, -dp, 0.02);
    if (s.glassRail) {
      F.fq(GL, fr, ua + 0.04, ub - 0.04, y0 + 0.08, y0 + 1.0, -dp + 0.04);
      F.quad(GL, fr.P(ua + 0.04, y0 + 0.08, -0.02), fr.P(ua + 0.04, y0 + 0.08, -dp + 0.04), fr.P(ua + 0.04, y0 + 1.0, -dp + 0.04), fr.P(ua + 0.04, y0 + 1.0, -0.02), [-fr.d[0], 0, -fr.d[2]]);
      F.quad(GL, fr.P(ub - 0.04, y0 + 0.08, -dp + 0.04), fr.P(ub - 0.04, y0 + 0.08, -0.02), fr.P(ub - 0.04, y0 + 1.0, -0.02), fr.P(ub - 0.04, y0 + 1.0, -dp + 0.04), fr.d);
      F.fbox(rl, fr, ua, ub, y0 + 1.0, y0 + 1.06, -dp, -dp + 0.07);
    } else if (s.picket) {
      // top rail, bottom rail and pickets (cheap flat strips)
      F.fbox(rl, fr, ua, ub, y0 + 1.0, y0 + 1.06, -dp, -dp + 0.06);
      for (const u of [ua, ub - 0.05]) F.fbox(rl, fr, u, u + 0.05, y0 + 1.0, y0 + 1.06, -dp, 0);
      const np = Math.max(2, Math.round(w / 0.5));
      for (let i = 1; i < np; i++) { const u = ua + w * i / np; F.fq(rl, fr, u - 0.014, u + 0.014, y0 + 0.02, y0 + 1.0, -dp + 0.02); }
      F.fq(rl, fr, ua, ub, y0 + 0.1, y0 + 0.14, -dp + 0.02);
    } else {
      F.fbox(rl, fr, ua, ub, y0 + 0.02, y0 + 1.02, -dp, -dp + 0.05);
      F.fbox(rl, fr, ua, ua + 0.05, y0 + 0.02, y0 + 1.02, -dp, 0);
      F.fbox(rl, fr, ub - 0.05, ub, y0 + 0.02, y0 + 1.02, -dp, 0);
    }
  }
  X.balcony = balcony;

  // a canopy over an entrance on edge e: slab out 'out' metres, fascia with the name lit at night
  X.canopy = (e, u0, u1, y, out, p, sign, signP) => {
    const fr = e.fr;
    F.fbox(p, fr, u0, u1, y, y + 0.35, -out, 0.02);
    if (sign) { const hgt = Math.min(0.3, (u1 - u0 - 0.6) / sign.length / 0.95 * 1.1); X.text(signP || E('#f6f1e4'), fr, sign, (u0 + u1) / 2, y + 0.04, hgt, hgt * 0.95, -out - 0.03); }
  };

  // ---------------------------------------------------------------- output: the emissive bucket (signs)
  X.finishEmis = () => {
    flushStrips();
    const Bk = F.BK.emis; delete F.BK.emis;
    const gs = Bk.g.slice();
    for (const [c, T] of Bk.t) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals(); kit.tint(g, c); gs.push(g); }
    if (!gs.length) return null;
    const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.05 }), EMIS_PATCH);
    const mesh = kit.merge(gs, mat, { shadow: false });
    mesh.userData.night = emisNight(mat);
    return mesh;
  };
  // ---------------------------------------------------------------- local frames, roofs, porches, shop fronts
  // dominant direction of a ring (longest edge folded into -45..45 deg), as facade-kit's phiOf
  X.phiRing = (r) => {
    let best = 0, a = 0;
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
    while (a > Math.PI / 4) a -= Math.PI / 2; while (a < -Math.PI / 4) a += Math.PI / 2;
    return -a;
  };
  // a frame squared to a ring: W(x, z) local -> world, L(x, z) world -> local, bb = local bounding box
  X.frameOf = (ring, phi = null) => {
    if (phi == null) phi = X.phiRing(ring);
    let ox = 0, oz = 0; for (const q of ring) { ox += q[0]; oz += q[1]; } ox /= ring.length; oz /= ring.length;
    const c = Math.cos(phi), s = Math.sin(phi);
    const W = (x, z) => [ox + x * c + z * s, oz - x * s + z * c];
    const L = (x, z) => { const dx = x - ox, dz = z - oz; return [dx * c - dz * s, dx * s + dz * c]; };
    return { phi, ox, oz, W, L, bb: X.bbox(ring.map(([x, z]) => L(x, z))), use: () => F.site(ox, oz, phi), done: () => F.site(0, 0, 0) };
  };
  // a hipped / gabled roof squared to a ring (or to the local box lb = {x0, x1, z0, z1} of frame fr)
  X.roofFit = (p, ring, y, o = {}, fr = null, lb = null) => {
    const q = fr || X.frameOf(ring);
    q.use(); const b = lb || q.bb; const r = F.roof(p, b.x0, b.x1, b.z0, b.z1, y, o); q.done(); return r;
  };
  // the nearest outer edge of a block to (x, z): { e, u, d }
  X.edgeAt = (info, x, z) => {
    let be = null, bd = 1e9, bu = 0;
    for (const e of info.edges) {
      if (e.inner) continue;
      const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / L2));
      const d = Math.hypot(x - e.a[0] - dx * t, z - e.a[1] - dz * t); if (d < bd) { bd = d; be = e; bu = t * e.L; }
    }
    return { e: be, u: bu, d: bd };
  };
  // vertical stack of letters (top letter first), centred on u
  X.vtext = (p, fr, text, u, ytop, hgt, pitch, dep = -0.03) => { [...text.toUpperCase()].forEach((ch, i) => { if (ch !== ' ') X.text(p, fr, ch, u, ytop - (i + 1) * pitch, hgt, hgt, dep); }); };
  const colAng = (fr) => -Math.atan2(fr.d[2], fr.d[0]);
  X.colAng = colAng;
  // a solid box in wall space (u0..u1 along, d0..d1 out from the face, negative = outside) that the player bumps into
  X.collideWall = (fr, u0, u1, d0, d1, h) => { const c = fr.P((u0 + u1) / 2, 0, (d0 + d1) / 2); kit.collideBox(c[0], c[2], Math.abs(u1 - u0), Math.abs(d1 - d0), colAng(fr), h); };
  // An entrance porch on wall frame fr at u: deck (deckH high, d deep, w wide), columns, entablature, then a flat roof
  // with a railed balcony (o.rail) or a little gable (o.gable). o: { colP, trimP, deckP, roofP, railP, cols, sign, signP }
  X.porch = (fr, u, w, d, h, o = {}) => {
    const dh = o.deckH ?? 0.45, colP = o.colP || S('#f4f2ec'), trimP = o.trimP || colP, deckP = o.deckP || S('#c9c4b8');
    F.fbox(deckP, fr, u - w / 2, u + w / 2, 0, dh, -d, 0.02);
    F.steps(deckP, fr, u - Math.min(1.2, w / 2 - 0.2), u + Math.min(1.2, w / 2 - 0.2), dh, Math.max(1, Math.round(dh / 0.16)), 0.3, -d);
    const n = o.cols ?? 4;
    for (let i = 0; i < n; i++) {
      const uu = u - w / 2 + 0.3 + (w - 0.6) * i / Math.max(1, n - 1), p = fr.P(uu, 0, -d + 0.3);
      F.cyl(colP, 0.15, 0.18, h - dh, p[0], dh, p[2], 8);
      F.cyl(trimP, 0.24, 0.24, 0.12, p[0], dh, p[2], 8);
      kit.collideCircle(p[0], p[2], 0.25, h);
    }
    F.fbox(trimP, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, h, h + 0.42, -d - 0.12, 0.02);
    if (o.sign) { const hg = Math.min(0.26, (w - 0.6) / o.sign.length / 0.95); X.text(o.signP || S('#2a2a2a'), fr, o.sign, u, h + 0.09, hg, hg * 0.95, -d - 0.15); }
    if (o.gable) {
      const rp = o.roofP || R('#3e3f42'), top = h + 0.42, rise = (w / 2 + 0.3) * 0.75;
      const A = (du, y, dd) => fr.P(u + du, y, dd);
      F.quad(rp, A(-w / 2 - 0.3, top, -d - 0.3), A(-w / 2 - 0.3, top, 0), A(0, top + rise, 0), A(0, top + rise, -d - 0.3), [-fr.d[0], 1, -fr.d[2]]);
      F.quad(rp, A(w / 2 + 0.3, top, 0), A(w / 2 + 0.3, top, -d - 0.3), A(0, top + rise, -d - 0.3), A(0, top + rise, 0), [fr.d[0], 1, fr.d[2]]);
      F.tri(trimP, A(-w / 2 - 0.1, top, -d - 0.12), A(w / 2 + 0.1, top, -d - 0.12), A(0, top + rise - 0.08, -d - 0.12), fr.n);
      F.quad(trimP, A(-w / 2 - 0.3, top, -d - 0.3), A(w / 2 + 0.3, top, -d - 0.3), A(w / 2 + 0.3, top, 0), A(-w / 2 - 0.3, top, 0), [0, -1, 0]);
    } else {
      F.fbox(o.roofP || trimP, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, h + 0.42, h + 0.5, -d - 0.12, 0.02);
      if (o.rail !== false) {
        const rl = o.railP || colP, y = h + 0.5, top = y + 0.95;
        F.fbox(rl, fr, u - w / 2, u + w / 2, top - 0.08, top, -d, -d + 0.14);
        for (const s of [-1, 1]) F.fbox(rl, fr, u + s * w / 2 - (s > 0 ? 0.14 : 0), u + s * w / 2 + (s < 0 ? 0.14 : 0), top - 0.08, top, -d, 0);
        const nb = Math.max(3, Math.round(w / 0.32));
        for (let i = 0; i <= nb; i++) { const uu = u - w / 2 + 0.08 + (w - 0.16) * i / nb; F.fbox(rl, fr, uu - 0.045, uu + 0.045, y, top - 0.08, -d + 0.02, -d + 0.11); }
        for (const s of [-1, 1]) for (let i = 1; i < Math.round(d / 0.35); i++) { const dd = -d + i * 0.35; F.fbox(rl, fr, u + s * (w / 2 - 0.07) - 0.045, u + s * (w / 2 - 0.07) + 0.045, y, top - 0.08, dd - 0.045, dd + 0.045); }
      }
    }
    X.collideWall(fr, u - w / 2, u + w / 2, -d, 0, dh + 0.2);
  };
  // a shop door at (x, z) on the nearest edge: door leaves inside the storefront glass, a sign board and an awning
  X.shopDoor = (info, x, z, name, board, awn, o = {}) => {
    const { e: be, u, d } = X.edgeAt(info, x, z);
    if (!be || d > 3) return;
    const fr = be.fr, dd = o.dep ?? 0.19;
    if (o.recess) {      // a framed entry: bronze jambs and head round the door, a transom light and a concrete step
      const lp = o.recessP || S('#3a3532');
      for (const sgn of [-1, 1]) F.fbox(lp, fr, u + sgn * 1.0 - 0.09, u + sgn * 1.0 + 0.09, 0.16, 2.9, -0.06, dd - 0.01);
      F.fbox(lp, fr, u - 1.09, u + 1.09, 2.5, 2.62, -0.06, dd - 0.01);
      F.fq(o.glassP || GL, fr, u - 0.91, u + 0.91, 2.62, 2.9, dd - 0.005);
      F.fbox(lp, fr, u - 1.09, u + 1.09, 2.9, 3.0, -0.06, dd - 0.01);
      F.fbox(S('#b7b3aa'), fr, u - 1.2, u + 1.2, 0, 0.16, -0.5, dd);
    }
    const ddo = dd;
    F.fq(S('#1b1d20'), fr, u - 0.95, u + 0.95, 0.32, 2.5, ddo);
    F.fq(o.glassP || GL, fr, u - 0.85, u - 0.06, 0.4, 2.4, ddo - 0.01); F.fq(o.glassP || GL, fr, u + 0.06, u + 0.85, 0.4, 2.4, ddo - 0.01);
    F.fq(S('#c9ccce'), fr, u - 0.7, u - 0.2, 1.0, 1.05, ddo - 0.03); F.fq(S('#c9ccce'), fr, u + 0.2, u + 0.7, 1.0, 1.05, ddo - 0.03);
    const half = o.half ?? Math.min(3.0, (be.bw || 6) / 2 - 0.15), yb = o.yb ?? Math.min(3.65, info.ys[1] - 0.7);
    if (board) {
      F.fbox(board, fr, u - half, u + half, yb + 0.05, yb + 0.62, -0.14, 0.0);
      const hgt = Math.min(0.42, (2 * half - 0.4) / name.length / 0.92);
      X.text(o.textP || E('#fff3d6'), fr, name, u, yb + 0.33 - hgt / 2, hgt, hgt * 0.92, -0.17);
    }
    if (awn) {
      const y = yb - 0.02, out = 1.25, a = u - half + 0.1, b = u + half - 0.1;
      F.quad(awn, fr.P(a, y, 0), fr.P(b, y, 0), fr.P(b, y - 0.55, -out), fr.P(a, y - 0.55, -out), [fr.n[0], 1.5, fr.n[2]]);
      F.quad(awn, fr.P(a, y, 0), fr.P(a, y - 0.55, -out), fr.P(b, y - 0.55, -out), fr.P(b, y, 0), [-fr.n[0], -1.5, -fr.n[2]]);
      F.fq(awn, fr, a, b, y - 0.85, y - 0.55, -out);
      F.quad(awn, fr.P(a, y, 0), fr.P(a, y - 0.55, -out), fr.P(a, y - 0.85, -out), fr.P(a, y - 0.3, 0), [-fr.d[0], 0, -fr.d[2]]);
      F.quad(awn, fr.P(b, y, 0), fr.P(b, y - 0.3, 0), fr.P(b, y - 0.85, -out), fr.P(b, y - 0.55, -out), fr.d);
    }
    return { e: be, u };
  };
  // the lobby canopy over the lobby bays of the front edge, with the building's name lit at night
  X.lobbyFront = (info, sign, o = {}) => {
    const e = info.front; if (!e || e.lob0 < 0) return;
    const u0 = e.lob0 * e.bw - (o.wide ?? 0.4), u1 = (e.lob1 + 1) * e.bw + (o.wide ?? 0.4), y = Math.min(o.y ?? 3.3, info.ys[1] - 0.45);
    X.canopy(e, Math.max(-0.2, u0), Math.min(e.L + 0.2, u1), y, o.out ?? 1.7, o.p || S('#2b2d30'), sign, o.signP);
    return { e, u0, u1, y };
  };
  X.paints = { B, S, R, E };
  return X;
}

// ==================================================================================================== the streetscape
// Map checks and street pieces for downtown-north.js: distance to roads (by class) and to building walls, the kerb
// runs StreetLife lays (street.curbs) with where their kerb line is, a decal mesh (one polygon-offset material,
// vertex colours) for paving, brick bands, tree grates and lot striping, and small furniture drawn into the facade
// kit's stone bucket.
export function makeStreets(kit, F, X, BOX) {
  const { THREE } = kit;
  const world = kit.world, S = X.paints.S;
  const inBox = (x, z, m = 0) => x > BOX[0] - m && x < BOX[2] + m && z > BOX[1] - m && z < BOX[3] + m;
  const T = { inBox };
  // ---------------------------------------------------------------- roads (grid of segments)
  const CELL = 24, key = (i, j) => i * 4096 + j, segs = [], sgrid = new Map();
  const lines = new Map();
  (world.roads || []).forEach((r, ri) => {
    const [cls, wdm, flat] = r;
    let hit = false; for (let i = 0; i < flat.length; i += 2) if (inBox(flat[i] / 10, flat[i + 1] / 10, 80)) { hit = true; break; }
    if (!hit) return;
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 10, flat[i + 1] / 10]);
    lines.set(ri, { pts, hw: wdm / 20, cls, name: r[3] >= 0 ? world.names[r[3]] : '' });
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], s = segs.length; segs.push([ax, az, bx, bz, wdm / 20, cls]);
      const i0 = Math.floor(Math.min(ax, bx) / CELL), i1 = Math.floor(Math.max(ax, bx) / CELL), j0 = Math.floor(Math.min(az, bz) / CELL), j1 = Math.floor(Math.max(az, bz) / CELL);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 900) continue;
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) { const k = key(a, b); let L = sgrid.get(k); if (!L) sgrid.set(k, L = []); L.push(s); }
    }
  });
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  // distance from (x, z) to the edge of the nearest road ribbon with class c0..c1 (negative: on it)
  T.roadDist = (x, z, c0 = 0, c1 = 2) => {
    let best = 99; const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const L = sgrid.get(key(a, b)); if (!L) continue;
      for (const s of L) { const g = segs[s]; if (g[5] < c0 || g[5] > c1) continue; const d = segD(x, z, g[0], g[1], g[2], g[3]) - g[4]; if (d < best) best = d; }
    }
    return best;
  };
  // ---------------------------------------------------------------- buildings
  const blds = [];
  for (const b of world.b || []) {
    const f = b[0]; if (typeof f[0] !== 'number') continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 < BOX[0] - 40 || x0 > BOX[2] + 40 || z1 < BOX[1] - 40 || z0 > BOX[3] + 40) continue;
    const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, f[i + 1] / 10]);
    blds.push({ r, x0, x1, z0, z1, id: b[7] });
  }
  T.blds = blds;
  const edgeD = (x, z, r) => { let d = 1e9; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; d = Math.min(d, segD(x, z, a[0], a[1], b[0], b[1])); } return d; };
  T.bldDist = (x, z, pad = 8) => {
    let best = 99;
    for (const B of blds) { if (x < B.x0 - pad || x > B.x1 + pad || z < B.z0 - pad || z > B.z1 + pad) continue; const d = edgeD(x, z, B.r), s = X.inside(B.r, x, z) ? -d : d; if (s < best) best = s; }
    return best;
  };
  // ---------------------------------------------------------------- extra keep-outs (doors, things placed)
  const keep = [];
  T.keepOut = (x, z, r) => keep.push([x, z, r]);
  T.clear = (x, z, r = 0) => !keep.some(([a, b, rr]) => Math.hypot(a - x, b - z) < rr + r);
  // map trees (trees.js draws them) near the area
  const mapTrees = [];
  { const A = world.trees || []; for (let i = 0; i + 1 < A.length; i += 4) { const x = A[i] / 10, z = A[i + 1] / 10; if (inBox(x, z, 10)) mapTrees.push([x, z]); } }
  T.mapTrees = mapTrees;
  // street furniture StreetLife already stands (meters, hydrants, bins, news boxes, bus stops, stop signs, blades)
  const furn = [];
  { const St = world.street || {};
    for (const [k, st] of [['meters', 3], ['hydrants', 3], ['cans', 3], ['boxes', 3], ['stops', 4], ['blades', 6], ['bus', 5]]) { const A = St[k] || []; for (let i = 0; i + 1 < A.length; i += st) { const x = A[i] / 10, z = A[i + 1] / 10; if (inBox(x, z, 10)) furn.push([x, z, k]); } } }
  T.furn = furn;
  T.nearFurn = (x, z, r) => furn.some(([a, b]) => Math.hypot(a - x, b - z) < r) || mapTrees.some(([a, b]) => Math.hypot(a - x, b - z) < r);

  // ---------------------------------------------------------------- kerb runs (StreetLife's curbs)
  // each: { name, ri, side, pts (the kerb line, sidewalk side), park, nx/nz per point }
  T.kerbs = [];
  { const C = (world.street && world.street.curbs) || [];
    for (let i = 0; i < C.length; i += 5) {
      const L = lines.get(C[i]); if (!L) continue;
      const side = C[i + 1], s0 = C[i + 2] / 10, s1 = C[i + 3] / 10, park = C[i + 4];
      const off = L.hw + (park ? 2.57 : 0.17) + 0.12;
      // walk the polyline from s0 to s1
      const pts = []; let cum = 0;
      for (let k = 0; k + 1 < L.pts.length; k++) {
        const [ax, az] = L.pts[k], [bx, bz] = L.pts[k + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1e-6) continue;
        const tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz * side, nz = tx * side;   // side +1 = left of travel
        const a = Math.max(s0, cum), b = Math.min(s1, cum + l);
        if (b > a + 0.05) for (const s of [a, b]) { const t = s - cum; pts.push({ x: ax + tx * t + nx * off, z: az + tz * t + nz * off, nx, nz, tx, tz }); }
        cum += l;
      }
      if (pts.length >= 2) T.kerbs.push({ name: L.name, ri: C[i], side, park, pts, off, hw: L.hw });
    }
  }

  // ---------------------------------------------------------------- the decal mesh (ground paint, polygon offset)
  const dec = [], dcol = [];
  const DY = 0.035;
  const dq = (a, b, c, d, hex, y = DY) => {   // four [x, z] corners, any winding (faces up)
    const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const P = cr < 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    const col = new THREE.Color(hex);
    for (const p of P) { dec.push(p[0], y, p[1]); dcol.push(col.r, col.g, col.b); }
  };
  T.dq = dq;
  // a strip of decal along a line a -> b, w wide to the side (nx, nz) from offset o0
  T.dstrip = (a, b, nx, nz, o0, o1, hex, y = DY) => dq([a[0] + nx * o0, a[1] + nz * o0], [b[0] + nx * o0, b[1] + nz * o0], [b[0] + nx * o1, b[1] + nz * o1], [a[0] + nx * o1, a[1] + nz * o1], hex, y);
  T.dpoly = (ring, hex, y = DY) => { // convex-ish ring as a fan (earcut for safety)
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const col = new THREE.Color(hex);
    for (const t of tris) { const [p, q, r] = t.map(i => ring[i]); const cr = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); for (const v of cr < 0 ? [p, q, r] : [p, r, q]) { dec.push(v[0], y, v[1]); dcol.push(col.r, col.g, col.b); } }
  };
  T.finishDecals = () => {
    if (!dec.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(dec, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(dcol, 3));
    const n = dec.length / 3, nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    // a material of its own (the cache key carries a tag the material ignores), lifted over the ground by polygon offset
    const m2 = kit.material({ color: '#ffffff', kind: 2, rough: 0.92, vertexColors: true, dtnDecal: 1 });
    m2.polygonOffset = true; m2.polygonOffsetFactor = -2; m2.polygonOffsetUnits = -2;
    const mesh = new THREE.Mesh(g, m2); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'downtown-north-decals';
    return mesh;
  };

  // ---------------------------------------------------------------- small furniture (stone bucket, world frame)
  const MET = S('#1e2124'), MET2 = S('#2b2f33'), CONC = S('#b9b4aa'), WOOD = S('#6f5238');
  const yawBox = (p, x, z, w, d, y0, y1, ang) => F.boxr(p, x, z, w, d, y0, y1, -ang);
  // ang: the heading of the item's long axis (atan2(dz, dx))
  T.bench = (x, z, ang) => {
    const c = Math.cos(ang), s = Math.sin(ang), nx = -s, nz = c;
    for (const k of [-0.75, 0.75]) yawBox(MET, x + c * k, z + s * k, 0.08, 0.55, 0, 0.44, ang);
    yawBox(MET2, x, z, 1.8, 0.48, 0.42, 0.47, ang);
    yawBox(MET2, x + nx * 0.25, z + nz * 0.25, 1.8, 0.05, 0.5, 0.86, ang);
    kit.collideBox(x, z, 1.85, 0.6, ang, 0.6);
  };
  T.planter = (x, z, r = 0.75, h = 0.6, p = CONC) => { F.cyl(p, r, r * 0.92, h, x, 0, z, 10); F.cyl(S('#4a3a2c'), r - 0.08, r - 0.08, 0.02, x, h - 0.06, z, 10); kit.collideCircle(x, z, r, h); };
  T.boxPlanter = (x, z, w, d, ang, h = 0.5, p = CONC) => { yawBox(p, x, z, w, d, 0, h, ang); yawBox(S('#4a3a2c'), x, z, w - 0.2, d - 0.2, h, h + 0.02, ang); kit.collideBox(x, z, w, d, ang, h); };
  T.bin = (x, z) => { F.cyl(MET, 0.3, 0.27, 0.95, x, 0, z, 8); F.cyl(MET2, 0.33, 0.33, 0.06, x, 0.93, z, 8); kit.collideCircle(x, z, 0.33, 1); };
  // post-and-ring bike rack (the downtown kind)
  T.ringRack = (x, z, ang) => {
    F.cyl(MET, 0.04, 0.04, 0.95, x, 0, z, 6);
    const c = Math.cos(ang), s = Math.sin(ang);
    for (let i = 0; i < 10; i++) { const a0 = i / 10 * Math.PI * 2, a1 = (i + 1) / 10 * Math.PI * 2, r = 0.25; F.beam(MET, [x + c * Math.cos(a0) * r, 0.68 + Math.sin(a0) * r, z + s * Math.cos(a0) * r], [x + c * Math.cos(a1) * r, 0.68 + Math.sin(a1) * r, z + s * Math.cos(a1) * r], 0.035, 0.035); }
    kit.collideCircle(x, z, 0.12, 0.9);
  };
  T.payStation = (x, z, ang) => { yawBox(S('#2a3f5f'), x, z, 0.45, 0.32, 0, 1.55, ang); yawBox(S('#d9d6cf'), x, z, 0.3, 0.34, 1.0, 1.3, ang); F.cyl(S('#e6c03a'), 0.12, 0.12, 0.04, x, 1.6, z, 8); kit.collideBox(x, z, 0.5, 0.36, ang, 1.6); };
  T.sign = (x, z, ang, hex = '#f2f2ee', h = 2.3) => { F.cyl(MET2, 0.03, 0.03, h, x, 0, z, 6); yawBox(S(hex), x, z, 0.46, 0.04, h - 0.6, h, ang); kit.collideCircle(x, z, 0.06, h); };
  T.bollard = (x, z, p = MET) => { F.cyl(p, 0.11, 0.12, 0.95, x, 0, z, 8); F.cyl(p, 0.13, 0.13, 0.06, x, 0.95, z, 8); kit.collideCircle(x, z, 0.13, 1); };
  // cafe set: a round table, two or three chairs, an optional umbrella
  T.cafe = (x, z, ang, umb = null, chairP = MET) => {
    F.cyl(MET, 0.03, 0.03, 0.72, x, 0, z, 6); F.cyl(S('#3a3d40'), 0.36, 0.36, 0.03, x, 0.72, z, 10); F.cyl(MET, 0.22, 0.22, 0.02, x, 0, z, 8);
    for (const a of [0, 2.2, 4.2]) {
      const cx = x + Math.cos(ang + a) * 0.62, cz = z + Math.sin(ang + a) * 0.62;
      yawBox(chairP, cx, cz, 0.4, 0.4, 0.43, 0.47, ang + a);
      for (const [u, v] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) { const ca = Math.cos(ang + a), sa = Math.sin(ang + a); F.cyl(chairP, 0.015, 0.015, 0.45, cx + ca * u - sa * v, 0, cz + sa * u + ca * v, 4); }
      const bx = cx + Math.cos(ang + a) * 0.2, bz = cz + Math.sin(ang + a) * 0.2;
      yawBox(chairP, bx, bz, 0.04, 0.4, 0.45, 0.85, ang + a);
    }
    if (umb) { F.cyl(S('#d6d4cf'), 0.025, 0.025, 2.3, x, 0.72, z, 6); F.cyl(umb, 0.03, 1.15, 0.38, x, 2.6, z, 8); }
    kit.collideCircle(x, z, 0.55, 0.9);
  };
  // A-frame chalk board
  T.aframe = (x, z, ang) => { const c = Math.cos(ang), s = Math.sin(ang); for (const k of [-0.17, 0.17]) F.beam(S('#2b2622'), [x - s * k, 0.0, z + c * k], [x, 0.95, z], 0.6, 0.04, [0, 1, 0]); kit.collideCircle(x, z, 0.3, 1); };
  // a wheel stop
  T.wheelStop = (x, z, ang) => yawBox(S('#c9c4b8'), x, z, 1.8, 0.2, 0, 0.12, ang);
  // black steel picket fence from a to b (with posts), h tall
  T.fence = (a, b, h = 1.1, p = MET, collide = true) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    F.beam(p, [a[0], h - 0.05, a[1]], [b[0], h - 0.05, b[1]], 0.05, 0.05);
    F.beam(p, [a[0], 0.15, a[1]], [b[0], 0.15, b[1]], 0.04, 0.04);
    const np = Math.round(L / 0.14);
    for (let i = 0; i <= np; i++) { const t = L * i / np; F.boxr(p, a[0] + tx * t, a[1] + tz * t, 0.022, 0.022, 0.1, h, 0); }
    const npost = Math.max(1, Math.round(L / 2.4));
    for (let i = 0; i <= npost; i++) { const t = L * i / npost; F.boxr(p, a[0] + tx * t, a[1] + tz * t, 0.07, 0.07, 0, h + 0.08, 0); }
    if (collide) kit.collideBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.12, Math.atan2(tz, tx), h);
  };
  T.dumpster = (x, z, ang, hex = '#2f4f3a') => { yawBox(S(hex), x, z, 1.9, 1.2, 0.15, 1.35, ang); yawBox(S('#1d1f21'), x, z, 1.95, 1.25, 1.35, 1.42, ang); yawBox(MET, x, z, 1.7, 1.0, 0, 0.15, ang); kit.collideBox(x, z, 2.0, 1.3, ang, 1.5); };
  T.paints = { MET, MET2, CONC, WOOD };
  return T;
}

const EMIS_PATCH = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };
function emisNight(mat) { return () => { const n = U.uNight ? U.uNight.value : 0; mat.emissiveIntensity = 0.05 + 1.1 * n; }; }
