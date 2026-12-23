// Helpers for green-street-edge.js (not a landmark itself; never listed in index.js MODULES). The block builder is a
// private copy of the one in campustown-towers-mid-parts.js (so edits there cannot break this module), plus house
// pieces: hipped and gabled roofs, porches, storefront strips.
// A parametric mid-rise block: any OSM outline (courtyards included) is walked edge by edge and floor by floor, and
// each bay gets a cell: a punched window, a balcony door with a projecting balcony, a recessed loggia, a projecting
// bay window, a solid panel, a storefront or a lobby. Paints come from the spec per edge, bay and floor, so one
// builder gives brick-and-panel mixes, accent stripes, top-floor changes and so on. Everything is drawn through the
// facade kit's vertex-coloured buckets (world coordinates, site at the origin), plus one emissive bucket for signs.
import { U, fogify } from '../env.js';
import { noteSign } from '../block.js';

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
      if (s.bands && n) for (let f = 1; f < nf; f++) { const bp = s.bands(e, f, nf); if (!bp || ys[f] < y0e) continue; F.fbox(bp, fr, -0.06, e.L + 0.06, ys[f] - 0.12, ys[f] + 0.16, -0.07, 0.03); }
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
    const nr = s.rtu ?? Math.min(7, Math.max(1, Math.round((bb.x1 - bb.x0) * (bb.z1 - bb.z0) / 420)));
    for (let i = 0, t = 0; i < nr && t < 60; t++) {
      const x = bb.x0 + (bb.x1 - bb.x0) * X.h(seed, t, 3), z = bb.z0 + (bb.z1 - bb.z0) * X.h(seed, t, 4), w = 1.6 + X.h(seed, t, 5) * 1.6, d = 1.2 + X.h(seed, t, 6) * 1.0;
      if (!okAt(x, z, w, d)) continue;
      if (info.pent && Math.hypot(x - info.pent[0], z - info.pent[1]) < 6) continue;
      const uy = ry + 1.1 + X.h(seed, t, 7) * 0.5;   // the fan housing sits on the unit's own top (it once shared it)
      F.boxr(S(i % 3 === 2 ? '#a9aaa6' : '#c3c4c0'), x, z, w, d, ry - 0.1, uy);
      F.boxr(S('#6d6f70'), x + w * 0.2, z, w * 0.35, d * 0.6, uy, uy + 0.25);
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
    for (const [c, T] of Bk.t) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals(); kit.tint(g, c); gs.push(g); }
    if (!gs.length) return null;
    const mat = fogify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.05 }), (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;');
    });
    const mesh = kit.merge(gs, mat, { shadow: false });
    mesh.userData.night = () => { const n = U.uNight ? U.uNight.value : 0; mat.emissiveIntensity = 0.05 + 1.1 * n; };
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
    noteSign(fr.P(u, 3, 0), fr.n, name);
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
