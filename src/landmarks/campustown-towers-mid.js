// Campustown between Springfield Avenue and Healey Street, west of Wright (round 10): the student apartment blocks
// and the university buildings between Third and Wright, every one on its OSM footprint.
//  - Burnham 310 (2008, 18 storeys): a dark grey panel slab whose long faces step in a sawtooth of pilasters, an
//    orange panel shaft and a silver shaft with stacked corner glazing at each end, four-storey grey podiums to the
//    east and north with an orange stair block and the leasing office glazing on Springfield (Commons photos).
//  - ICON (six storeys): charcoal brick base, light panels above, projecting bay windows on its north and south
//    faces, ground units with their own doors, the lobby on Springfield.
//  - South 3rd Lofts: dark red brick lofts with big black-framed windows, steel balconies and three light courts.
//  - Niemanns: buff brick and white panel strips over a glazed grocery front on its north side and Fourth Street.
//  - Green Balconies, Boardwalk 501 and 505 (JSM): brick blocks with balconies; Green Balconies' are painted green.
//  - Shelford Vivarium: two storeys of dark red brick over a limestone basement, a slate hipped roof with dormers, a
//    door hood over the steps, and the glasshouse on its east end (Commons photo). The Computing Applications Building:
//    buff brick and concrete bands with ribbon windows.
//  - The unnamed blocks: a mix of 1960s-70s walk-ups (brown brick, slab bands, walk balconies, shingled mansards) and
//    2000s-2010s blocks (brick and fibre-cement panel mixes, glass-rail balconies, loggias, accent stripes), no two
//    neighbours alike; a three-storey row of four restaurants on Wright Street with a storefront at each shop door.
// Draw calls: brick, stone/panel, glass, roof, signs (5). Signs light at night.
import { makeFacadeKit } from './facade-kit.js';
import { makeBlocks } from './campustown-towers-mid-parts.js';

const IDS = ['r12338878', 'w1528372190', 'w238266836', 'w227769689', 'w513186963', 'r12383500', 'r12353049', 'w1338081589',
  'w259492707', 'w522211952', 'w245375027', 'r20204973', 'w259492706', 'r12353050', 'w275771389', 'w275771391', 'w522211959',
  'w522707696', 'w522707709', 'w245487833', 'w245487829', 'w245375030', 'w245487846', 'w245487839', 'w513185497', 'w245487851',
  'w562609202', 'w522211953', 'w245375034', 'w522707692', 'w245375024', 'w275859862', 'w522211954', 'w522329597', 'w513186962',
  'w245487845'];

export const meta = { name: 'Campustown between Springfield and Healey (round 10)', osm: IDS };

export function* build(kit) {
  const { THREE } = kit;
  const F = makeFacadeKit(kit); F.site(0, 0, 0);
  const X = makeBlocks(kit, F);
  const { B, S, R, E } = X.paints;
  const GL = F.GL;

  // ---------------------------------------------------------------- road clearance for planting
  const roads = [];
  for (const rd of kit.world.roads || []) {
    const [cls, wdm, flat] = rd; if (cls > 2) continue;
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 10, flat[i + 1] / 10]);
    if (!pts.some(([x, z]) => x > -800 && x < -60 && z > -760 && z < -320)) continue;
    roads.push({ pts, hw: wdm / 20 });
  }
  const roadClear = (x, z, m) => {
    for (const r of roads) for (let i = 0; i + 1 < r.pts.length; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.hw + m) return false;
    }
    return true;
  };
  let shrubs = 0;
  const plant = (info, every = 5.5, tint = null) => {
    for (const e of info.edges) {
      if (e.inner || e.L < 6 || e.gmode === 'retail' || shrubs > 330) continue;
      const n = Math.floor(e.L / every);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * e.L / n;
        if (e.isFront && e.lob0 >= 0 && u > e.lob0 * e.bw - 1 && u < (e.lob1 + 1) * e.bw + 1) continue;
        const p = e.fr.P(u, 0, -0.9);
        if (!roadClear(p[0], p[2], 3.2)) continue;
        kit.shrub(p[0], 0, p[2], 0.8 + X.h(i, Math.floor(u * 10), 3) * 0.5, 1.2, tint); shrubs++;
      }
    }
  };

  // ---------------------------------------------------------------- shared paint helpers
  const wallMix = ({ main, top = null, accent = null, every = 0, off = 0, inner = null, gfP = null, ends = null }) => (e, k, f, nf) => {
    if (e.inner && inner) return inner;
    if (f === 0 && gfP) return gfP;
    if (top && f === nf - 1) return top;
    if (ends && k >= 0 && e.n >= 4 && (k === 0 || k === e.n - 1)) return ends;
    if (accent && every && k >= 0 && e.n >= 3 && (k + off) % every === 0) return accent;
    return main;
  };
  const cellBalc = ({ every = 3, off = 1, kind = 'door', other = 'win', minN = 3, faces = null, gf = 'win' }) => (e, k, f, nf) => {
    if (f === 0) return typeof gf === 'function' ? gf(e, k) : gf;
    if (!e.inner && e.n >= minN && (!faces || faces(e)) && (k + off) % every === 0) return kind;
    return typeof other === 'function' ? other(e, k, f, nf) : other;
  };
  const fp = (id) => { try { return kit.footprint(id); } catch (err) { return null; } };
  const lobbyFront = (info, s, sign, o = {}) => {
    const e = info.front; if (!e || e.lob0 < 0) return;
    const u0 = e.lob0 * e.bw - (o.wide ?? 0.4), u1 = (e.lob1 + 1) * e.bw + (o.wide ?? 0.4), y = Math.min(o.y ?? 3.3, info.ys[1] - 0.45);
    X.canopy(e, Math.max(-0.2, u0), Math.min(e.L + 0.2, u1), y, o.out ?? 1.7, o.p || S('#2b2d30'), sign, o.signP);
  };
  // a shop door at (x, z) on the nearest edge: door leaves inside the storefront glass, a sign board and an awning
  const shopDoor = (info, x, z, name, board, awn) => {
    let be = null, bd = 1e9, bu = 0;
    for (const e of info.edges) {
      if (e.inner) continue;
      const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (z - e.a[1]) * dz) / L2));
      const d = Math.hypot(x - e.a[0] - dx * t, z - e.a[1] - dz * t); if (d < bd) { bd = d; be = e; bu = t * e.L; }
    }
    if (!be || bd > 3) return;
    const fr = be.fr, u = bu;
    F.fq(S('#1b1d20'), fr, u - 0.95, u + 0.95, 0.32, 2.5, 0.19);
    F.fq(GL, fr, u - 0.85, u - 0.06, 0.4, 2.4, 0.18); F.fq(GL, fr, u + 0.06, u + 0.85, 0.4, 2.4, 0.18);
    F.fq(S('#c9ccce'), fr, u - 0.7, u - 0.2, 1.0, 1.05, 0.16); F.fq(S('#c9ccce'), fr, u + 0.2, u + 0.7, 1.0, 1.05, 0.16);
    const half = Math.min(3.0, (be.bw || 6) / 2 - 0.15), yb = Math.min(3.65, info.ys[1] - 0.7);
    if (board) {
      F.fbox(board, fr, u - half, u + half, yb + 0.05, yb + 0.62, -0.14, 0.0);
      const hgt = Math.min(0.42, (2 * half - 0.4) / name.length / 0.92);
      X.text(E('#fff3d6'), fr, name, u, yb + 0.33 - hgt / 2, hgt, hgt * 0.92, -0.17);
    }
    if (awn) {
      const y = yb - 0.02, out = 1.25, a = u - half + 0.1, b = u + half - 0.1;
      F.quad(awn, fr.P(a, y, 0), fr.P(b, y, 0), fr.P(b, y - 0.55, -out), fr.P(a, y - 0.55, -out), [fr.n[0], 1.5, fr.n[2]]);
      F.quad(awn, fr.P(a, y, 0), fr.P(a, y - 0.55, -out), fr.P(b, y - 0.55, -out), fr.P(b, y, 0), [-fr.n[0], -1.5, -fr.n[2]]);
      F.fq(awn, fr, a, b, y - 0.85, y - 0.55, -out);
      F.quad(awn, fr.P(a, y, 0), fr.P(a, y - 0.55, -out), fr.P(a, y - 0.85, -out), fr.P(a, y - 0.3, 0), [-fr.d[0], 0, -fr.d[2]]);
      F.quad(awn, fr.P(b, y, 0), fr.P(b, y - 0.3, 0), fr.P(b, y - 0.85, -out), fr.P(b, y - 0.55, -out), fr.d);
    }
  };
  const run = (id, fn) => { const f = fp(id); if (!f || !f.outer || f.outer.length < 3) return null; try { return fn(f); } catch (err) { console.warn('campustown-towers-mid', id, err); return null; } };

  // palette
  const C = {
    red: B('#8e4632'), redDk: B('#7a3a29'), redOr: B('#9b5238'), brown: B('#6e3b2c'), choc: B('#5a4038'), tan: B('#b88a62'),
    buff: B('#c9ae86'), cream: B('#d6c4a0'), charB: B('#4a4746'), greyB: B('#8b8680'), rust70: B('#7d4a35'), mid70: B('#8b5a3c'),
    white: S('#e6e4de'), ltGrey: S('#bdbebb'), midGrey: S('#8a8c8c'), char: S('#4b4e52'), wood: S('#9a6a43'), orange: S('#c25a2c'),
    teal: S('#3e7c7a'), blue: S('#3f6a92'), green: S('#5c7f45'), sand: S('#d9c9a6'), creamS: S('#e3d8bf'), rustS: S('#a5543a'),
    navy: S('#2f4560'), conc: S('#c9c4b8'), concDk: S('#a19d94'), blk: S('#232427'), bronze: S('#4a3b2c'), wht: S('#f0eee8'),
    shing: R('#4c4743'), shingBr: R('#5a4a3e'), slate: R('#4b5257'), membrane: S('#a7a6a1'), tpo: S('#d0d0cb'),
  };
  yield;

  // ================================================================ Burnham 310
  run('w227769689', (f) => {
    const ring = f.outer, XC = -638.4, ZC = -621, podH = 15.4;
    const onCut = (e) => (Math.abs(e.a[0] - XC) < 0.05 && Math.abs(e.b[0] - XC) < 0.05) || (Math.abs(e.a[1] - ZC) < 0.05 && Math.abs(e.b[1] - ZC) < 0.05);
    const grey = S('#4b4e52'), pil = S('#5f6266'), silver = S('#b7babd'), orange = S('#c0582c');
    // the tower
    const tWall = (e, k, f2, nf) => {
      if (onCut(e)) return e.mx < -660 ? grey : silver;
      if (e.nx < -0.7 && e.mx < -684) return orange;
      if (Math.abs(e.nz) > 0.7 && k >= 0 && e.fr.P((k + 0.5) * e.bw, 0)[0] > -645) return orange;
      if (e.mx < -668 && e.mz > -612) return silver;
      if (e.L < 4.5) return pil;
      return grey;
    };
    const tower = X.block({
      ring: X.clipBox(ring, null, XC, ZC, null), H: f.h, gf: 5.0, fh: 3.05, par: 1.6, bay: 3.2, minBay: 2.0, tol: 0.3,
      wall: tWall, rev: S('#9ea2a6'), D: 0.16, win: { w: 1.25, h: 1.6, sill: 0.8 },
      cell: (e, k, f2) => {
        if (f2 === 0) return 'solid';
        if (e.nx < -0.7 && e.mx < -684) return 'slot';
        if (onCut(e)) return e.mx < -660 ? 'pair' : 'wide';
        if (Math.abs(e.nz) > 0.7 && e.fr.P((k + 0.5) * e.bw, 0)[0] > -645) return 'slot';
        if (e.mx < -668 && e.mz > -612) return 'wide';
        return e.L < 4.5 ? 'win' : 'pair';
      },
      edgeY0: (e) => (onCut(e) ? podH : 0), copeP: S('#a9acaf'), roofP: C.membrane, rtu: 5, pent: { w: 8, d: 6, h: 4, p: silver },
    });
    // ground floor of the tower: grey base with a glazed run on Springfield
    for (const e of tower.edges) {
      if (onCut(e) || e.L < 2) continue;
      const glaze = e.nz > 0.7 && e.L > 5;
      if (glaze) X.opening(e.fr, 0, e.L, 0, 5.0, 0.4, e.L - 0.4, 0.35, 3.9, S('#3f4246'), S('#26282b'), 0.25, { mull: Math.max(1, Math.round(e.L / 1.7) - 1), transom: 3.1 });
      else F.fq(S('#3f4246'), e.fr, 0, e.L, 0, 5.0, -0.02);   // 2 cm over the wall strips behind it
    }
    // the silver crown over the glazed south-west corner and the east end
    F.boxr(silver, -677.5, -615.5, 13, 9, f.h - 1.7, f.h + 3.2);
    F.boxr(S('#a9acaf'), -677.5, -615.5, 13.3, 9.3, f.h + 3.2, f.h + 3.4);
    F.boxr(silver, -641.3, -610.2, 5.2, 15.2, f.h - 1.7, f.h + 2.2);
    F.boxr(S('#a9acaf'), -641.3, -610.2, 5.5, 15.5, f.h + 2.2, f.h + 2.4);
    // podiums
    const pod = (r, front) => X.block({
      ring: r, H: podH, gf: 4.4, fh: 3.4, par: 1.0, bay: 3.3, front,
      wall: (e, k) => (e.mx > -646 && e.mx < -630 && e.nz > 0.5 ? orange : e.mx > -646 && e.mx < -630 && Math.abs(e.nx) > 0.5 ? orange : S('#6c6f73')),
      rev: S('#aeb1b4'), D: 0.18, win: { w: 1.6, h: 1.7 }, edgeY0: (e) => (onCut(e) ? Infinity : 0),
      cell: (e, k, f2) => (e.mx > -646 && e.mx < -630 ? (f2 === 0 ? 'solid' : 'slot') : f2 > 0 && k % 4 === 2 ? 'wide' : 'win'),
      ground: (e) => (e.nz > 0.7 && e.mx > -630 ? 'retail' : 'units'), lobby: { bays: 2, at: 0.75 },
      bands: (e, f2) => (e.mx > -646 && e.mx < -630 ? null : S('#56595d')), baseP: S('#3f4246'), copeP: S('#a9acaf'), roofP: C.membrane, pent: false, rtu: 3,
    });
    const pe = pod(X.clipBox(ring, XC, null, null, null), [0, 1]);
    lobbyFront(pe, null, 'BURNHAM 310', { p: S('#3a3d41') });
    const pn = pod(X.clipBox(ring, null, XC, null, ZC), [-1, 0]);
    plant(pn, 6);
  });
  yield;

  // ================================================================ ICON
  run('w1528372190', (f) => {
    const info = X.block({
      ring: f.outer, H: f.h, gf: 4.0, fh: 3.0, par: 1.0, bay: 3.7, front: [0, -1],
      wall: (e, k, f2, nf) => (f2 <= 1 ? C.charB : (Math.abs(e.nx) > 0.7 && e.n >= 4 && k % 5 === 2) ? C.char : (f2 === nf - 1 ? C.white : S('#c9cbc8'))),
      rev: C.blk, D: 0.2, win: { w: 1.5, h: 1.8 }, sill: null,
      cell: (e, k, f2) => {
        if (f2 === 0) return e.isFront ? 'win' : (k % 2 ? 'door' : 'win');
        if (Math.abs(e.nz) > 0.7 && !e.inner) return f2 >= 1 && k % 2 === 0 ? 'oriel' : 'win';
        if (Math.abs(e.nx) > 0.7 && e.n >= 4 && k % 5 === 2) return 'slot';
        if (Math.abs(e.nx) > 0.7 && k % 5 === 4 && f2 >= 2) return 'juliet';
        return 'win';
      },
      oriel: S('#f1f0ec'), rail: C.blk, lobby: { bays: 3 }, baseP: C.concDk, copeP: S('#d8d8d4'), roofP: C.tpo,
    });
    lobbyFront(info, null, 'ICON', { p: C.blk });
    plant(info, 6);
  });
  yield;

  // ================================================================ South 3rd Lofts
  run('r12338878', (f) => {
    const info = X.block({
      ring: f.outer, holes: f.holes, H: f.h, gf: 4.2, fh: 3.05, par: 1.1, bay: 4.0, front: [-1, 0],
      wall: wallMix({ main: C.redDk, inner: C.creamS, gfP: S('#3b3a39') }), rev: C.blk, D: 0.24,
      win: { w: 2.2, h: 2.0, sill: 0.6 }, transom: true,
      cell: cellBalc({ every: 4, off: 2, kind: 'door', other: (e, k) => (e.inner ? 'win' : 'wide'), gf: (e) => (e.inner ? 'win' : 'wide') }),
      bands: (e, f2, nf) => (f2 === 1 ? S('#3b3a39') : f2 === nf - 1 ? S('#5b2a1f') : null),
      rail: C.blk, picket: true, balcD: 1.2, slab: S('#2d2e30'), lobby: { bays: 3, at: 0.35 }, baseP: S('#2f2e2d'), copeP: S('#3b3a39'), roofP: C.membrane,
    });
    lobbyFront(info, null, 'SOUTH 3RD LOFTS', { p: C.blk });
    plant(info, 6);
  });
  yield;

  // ================================================================ Niemanns (grocery below apartments)
  run('w238266836', (f) => {
    const info = X.block({
      ring: f.outer, H: f.h, gf: 4.8, fh: 3.1, par: 1.0, bay: 3.3, front: [1, 0],
      wall: (e, k, f2, nf) => (f2 === 0 ? S('#3d3f42') : (e.n >= 4 && k % 3 === 1) ? C.white : C.buff),
      rev: S('#5b5e61'), D: 0.2, win: { w: 1.6, h: 1.75 },
      cell: (e, k, f2) => (f2 === 0 ? 'win' : (e.n >= 4 && k % 3 === 1) ? (f2 % 2 ? 'door' : 'wide') : 'win'),
      ground: (e) => (e.nz < -0.7 || (e.nx > 0.7 && e.mz < -630) ? 'retail' : 'units'),
      glassRail: true, rail: S('#cfd1d2'), slab: C.wht, baseP: S('#2e3033'), copeP: C.wht, roofP: C.tpo, lobby: { bays: 2, at: 0.2 },
    });
    lobbyFront(info, null, '', { p: C.char });
    shopDoor(info, -590.3, -663.6, 'NIEMANNS', S('#2c4f3a'), S('#2f6a44'));
  });

  // ================================================================ the blocks between Fourth and Fifth
  run('w522707696', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 3.0, bay: 3.2, front: [1, 0],
    wall: wallMix({ main: C.creamS, accent: C.teal, every: 4, off: 1, gfP: S('#8d8574') }), rev: C.wht, D: 0.18, win: { w: 1.4, h: 1.6 },
    cell: cellBalc({ every: 4, off: 3, kind: 'door' }), rail: C.wht, picket: true, slab: C.wht, lobby: { bays: 1 }, copeP: C.wht, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.teal }); plant(i); });
  yield;

  run('w245375034', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.0, front: [0, 1], mansard: { h: 2.2, inset: 1.1, p: C.shingBr },
    wall: wallMix({ main: C.brown }), rev: S('#ccc6b6'), D: 0.14, win: { w: 1.6, h: 1.3, sill: 0.95 },
    cell: (e, k, f2) => (e.isFront && f2 > 0 ? 'door' : (e.isFront && f2 === 0) ? 'door' : 'win'),
    bands: () => C.conc, rail: S('#3a3a38'), picket: true, balcD: 1.4, slab: C.conc, lobby: { bays: 1, at: 0 }, copeP: S('#3b3a38'),
  }); lobbyFront(i, null, '', { p: S('#3b3a38'), out: 1.2 }); plant(i, 4.5); });

  run('w522707692', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.6, fh: 2.95, bay: 3.0, front: [0, -1],
    wall: (e, k, f2) => (e.n >= 3 && k === 1 ? C.rustS : ((k + f2) % 2 ? C.midGrey : C.ltGrey)), rev: C.blk, D: 0.18, win: { w: 1.5, h: 1.6 },
    cell: (e, k, f2) => (e.n >= 3 && k === 1 ? 'slot' : f2 > 0 && k % 3 === 2 ? 'juliet' : 'win'), rail: C.blk,
    lobby: { bays: 1, at: 0.2 }, baseP: S('#55585b'), copeP: S('#6c6f72'), roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.rustS }); plant(i); });

  run('r12353050', (f) => { const i = X.block({
    ring: f.outer, holes: f.holes, H: f.h, gf: 3.6, fh: 3.0, bay: 3.3, front: [-1, 0],
    wall: wallMix({ main: C.red, top: C.char, inner: C.ltGrey, gfP: C.red }), rev: C.blk, D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: cellBalc({ every: 3, off: 1 }), sill: S('#cbc4b4'), glassRail: true, rail: C.blk, slab: C.conc, lobby: { bays: 2 },
    baseP: C.concDk, copeP: C.char, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.char }); plant(i); });
  yield;

  run('r12353049', (f) => { const i = X.block({
    ring: f.outer, holes: f.holes, H: f.h, gf: 4.0, fh: 3.0, bay: 3.4, front: [0, 1],
    wall: (e, k, f2, nf) => (e.inner ? C.white : f2 === nf - 1 ? C.white : (e.n >= 4 && (k === 0 || k === e.n - 1)) ? C.white : C.buff),
    rev: S('#5a4b3a'), D: 0.2, win: { w: 1.6, h: 1.7 },
    cell: (e, k, f2) => (f2 === 0 ? 'win' : (e.n >= 4 && (k === 0 || k === e.n - 1)) ? 'wide' : (!e.inner && k % 3 === 2 ? 'loggia' : 'win')),
    bands: (e, f2, nf) => (f2 === nf - 1 ? C.wht : null), rail: S('#5a4b3a'), glassRail: true, lobby: { bays: 2 }, baseP: C.concDk, copeP: C.wht, roofP: C.tpo,
  }); lobbyFront(i, null, '', { p: C.bronze }); plant(i); });

  run('w275859862', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 4.2, fh: 3.6, bay: 3.0, front: [1, 0],
    wall: wallMix({ main: C.red, gfP: S('#cfc6b2') }), rev: S('#e2ded4'), D: 0.22, win: { w: 1.9, h: 2.0, sill: 0.8 }, transom: true,
    cell: () => 'win', sill: S('#d8d0bd'), ground: (e) => (e.isFront ? 'retail' : 'units'), bands: (e, f2) => (f2 === 1 ? S('#d8d0bd') : null),
    baseP: S('#b6ad99'), copeP: S('#d8d0bd'), roofP: C.membrane, pent: false, rtu: 2,
  });
  const e = i.front; if (e) { F.fbox(S('#1f3b5c'), e.fr, e.L / 2 - 2.2, e.L / 2 + 2.2, 3.62, 4.12, -0.14, 0); X.text(E('#ffffff'), e.fr, 'JSM', e.L / 2, 3.7, 0.34, 0.36, -0.17); } plant(i, 5); });

  run('w522707709', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 4.4, fh: 3.0, par: 1.2, bay: 3.0, front: [0, 1],
    wall: (e, k, f2, nf) => (f2 === 0 ? C.char : (e.n >= 4 && (k === 0 || k === e.n - 1)) ? C.char : (Math.floor(k / 2) + Math.floor((f2 - 1) / 2)) % 2 ? C.white : S('#d4d5d2')),
    rev: C.blk, D: 0.2, win: { w: 1.45, h: 1.75 },
    cell: (e, k, f2) => (f2 === 0 ? 'win' : (e.n >= 4 && (k === 0 || k === e.n - 1)) ? 'loggia' : 'win'),
    logRev: S('#9a6a43'), rail: C.blk, glassRail: true, lobby: { bays: 2 }, baseP: S('#2e3033'), copeP: C.char, roofP: C.tpo, pent: { w: 7, d: 5, h: 3.6, p: C.char },
  }); lobbyFront(i, null, '', { p: C.char }); plant(i); });
  yield;

  // ================================================================ between Fifth and Sixth
  run('w522211954', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.2, fh: 2.95, bay: 3.1, front: [-1, 0],
    wall: wallMix({ main: C.sand, top: C.sand, accent: C.rustS, every: 0, gfP: C.sand }), rev: C.rustS, D: 0.16, win: { w: 1.4, h: 1.55 },
    cell: cellBalc({ every: 3, off: 2 }), rail: C.rustS, picket: true, slab: S('#efe7d3'), bands: (e, f2) => (f2 === 1 ? C.rustS : null),
    lobby: { bays: 1 }, baseP: S('#8c7a62'), copeP: C.rustS, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.rustS, out: 1.2 }); plant(i); });

  run('w522211953', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.2, front: [0, -1],
    wall: wallMix({ main: C.choc }), rev: S('#d8d2c2'), D: 0.12, win: { w: 2.2, h: 1.25, sill: 1.0 },
    cell: (e, k, f2) => (e.nx > 0.7 && e.n >= 3 ? 'door' : 'win'), bands: () => C.conc,
    rail: S('#c9c5bb'), slab: C.conc, balcD: 1.3, lobby: { bays: 1 }, copeP: C.conc, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.conc, out: 1.0 }); plant(i, 4.5); });
  yield;

  run('w522211952', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.8, fh: 3.0, bay: 3.5, front: [0, -1], tol: 0.25,
    wall: (e, k, f2, nf) => (e.L < 9 && Math.abs(e.nz) > 0.7 ? C.midGrey : f2 === nf - 1 ? C.midGrey : C.redOr),
    rev: C.blk, D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: (e, k, f2) => (f2 === 0 ? 'win' : (e.L < 9 && Math.abs(e.nz) > 0.7) ? 'door' : (k % 4 === 3 ? 'pair' : 'win')),
    glassRail: true, rail: C.blk, slab: C.conc, sill: S('#cbc4b4'), lobby: { bays: 2, at: 0.5 }, baseP: C.concDk, copeP: C.midGrey, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.char }); plant(i); });

  run('w245487845', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 2.95, bay: 3.3, front: [0, 1],
    wall: wallMix({ main: C.brown, gfP: C.brown }), rev: C.blk, D: 0.24, win: { w: 1.9, h: 1.9, sill: 0.65 }, transom: true,
    cell: (e, k, f2) => (f2 > 0 && k % 2 === 1 ? 'juliet' : 'win'), rail: C.blk, bands: (e, f2, nf) => (f2 === nf - 1 ? S('#2f2e2d') : null),
    lobby: { bays: 1 }, baseP: S('#2f2e2d'), copeP: S('#2f2e2d'), roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.blk, out: 1.2 }); plant(i); });

  run('w522211959', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.6, fh: 3.0, bay: 3.2, front: [0, 1],
    wall: (e, k, f2) => (f2 > 0 && e.n >= 3 && k % 3 === 1 ? C.wood : C.charB), rev: S('#1b1c1e'), D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: (e, k, f2) => (f2 > 0 && e.n >= 3 && k % 3 === 1 ? 'loggia' : 'win'), logRev: C.wood, rail: S('#1b1c1e'), glassRail: true,
    lobby: { bays: 1 }, baseP: S('#2a2a2b'), copeP: S('#2a2a2b'), roofP: C.tpo,
  }); lobbyFront(i, null, '', { p: C.wood, out: 1.4 }); plant(i); });
  yield;

  run('r20204973', (f) => { const i = X.block({
    ring: f.outer, holes: f.holes, H: f.h, gf: 3.6, fh: 3.0, bay: 3.2, front: [0, 1],
    wall: wallMix({ main: C.creamS, accent: C.blue, every: 5, off: 2, inner: C.creamS, gfP: S('#9c9279') }), rev: C.wht, D: 0.18, win: { w: 1.4, h: 1.6 },
    cell: cellBalc({ every: 5, off: 2, kind: 'door' }), rail: C.wht, picket: true, slab: C.wht, lobby: { bays: 1 }, copeP: C.wht, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.blue }); plant(i); });
  yield;

  run('r12383500', (f) => { const i = X.block({
    ring: f.outer, holes: f.holes, H: f.h, gf: 3.8, fh: 3.0, bay: 3.6, front: [0, 1],
    wall: wallMix({ main: C.tan, top: S('#e2dccd'), inner: S('#e2dccd'), gfP: C.tan }), rev: S('#3c3a36'), D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: cellBalc({ every: 2, off: 1, minN: 3 }), sill: S('#d8d0bd'), rail: S('#3f6b3a'), picket: true, balcD: 1.6, slab: S('#e8e4d8'),
    lobby: { bays: 2 }, baseP: S('#8e8676'), copeP: S('#3f6b3a'), roofP: C.membrane,
  }); lobbyFront(i, null, 'GREEN BALCONIES', { p: S('#3f6b3a') }); plant(i); });

  // ================================================================ Boardwalk 501 and 505 (Healey and Fifth)
  run('w275771389', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 3.0, bay: 3.3, front: [0, -1],
    wall: wallMix({ main: C.red, top: C.buff, gfP: C.red }), rev: S('#efebe2'), D: 0.18, win: { w: 1.4, h: 1.6 },
    cell: cellBalc({ every: 2, off: 0, faces: (e) => e.nx < -0.7 }), sill: S('#d8d0bd'), rail: C.blk, picket: true, slab: C.conc,
    bands: (e, f2, nf) => (f2 === nf - 1 ? S('#d8d0bd') : null), lobby: { bays: 1 }, baseP: C.concDk, copeP: S('#d8d0bd'), roofP: C.membrane,
  }); lobbyFront(i, null, 'BOARDWALK 501', { p: C.blk, out: 1.4 }); plant(i); });
  yield;

  run('w275771391', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 3.0, bay: 3.3, front: [0, -1],
    wall: wallMix({ main: C.brown, top: C.creamS, gfP: C.brown }), rev: S('#2f2a26'), D: 0.18, win: { w: 1.4, h: 1.6 },
    cell: cellBalc({ every: 2, off: 1, kind: 'loggia', faces: (e) => e.nx > 0.7 }), rail: C.wht, logRev: C.creamS,
    lobby: { bays: 1 }, baseP: C.concDk, copeP: C.wht, roofP: C.membrane,
  }); lobbyFront(i, null, 'BOARDWALK 505', { p: S('#2f2a26'), out: 1.4 }); plant(i); });

  run('w245487839', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.0, front: [1, 0], mansard: { h: 2.3, inset: 1.1, p: C.shing },
    wall: wallMix({ main: C.mid70 }), rev: S('#d4cfc2'), D: 0.14, win: { w: 1.7, h: 1.3, sill: 0.95 },
    cell: (e, k, f2) => (Math.abs(e.nz) > 0.7 && e.n >= 3 && f2 > 0 ? 'door' : 'win'), bands: () => C.conc,
    rail: S('#2e2e2c'), picket: true, balcD: 1.2, slab: C.conc, lobby: { bays: 1 }, copeP: S('#3b3a38'),
  }); lobbyFront(i, null, '', { p: S('#3b3a38'), out: 1.0 }); plant(i, 4.5); });

  run('w245487851', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 3.0, bay: 3.2, front: [1, 0],
    wall: (e, k, f2) => (f2 === 0 ? C.navy : (e.n >= 3 && k === e.n - 2) ? C.navy : S('#cfd0cb')), rev: C.wht, D: 0.18, win: { w: 1.4, h: 1.6 },
    cell: cellBalc({ every: 3, off: 0, faces: (e) => Math.abs(e.nz) > 0.7 }), rail: C.wht, picket: true, slab: C.wht,
    lobby: { bays: 1 }, copeP: C.wht, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.navy }); plant(i); });
  yield;

  // the twins at Healey near Third: one 1970s brick, one 2010s cream and charcoal
  run('w245487829', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.1, front: [0, -1],
    wall: wallMix({ main: C.rust70 }), rev: S('#d4cfc2'), D: 0.12, win: { w: 2.0, h: 1.25, sill: 1.0 },
    cell: (e, k, f2) => (e.nx > 0.7 && e.n >= 3 ? 'door' : 'win'), bands: () => C.conc, rail: S('#5b3a2a'), balcD: 1.4, slab: C.conc,
    lobby: { bays: 1 }, copeP: C.conc, roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: C.conc, out: 1.0 }); plant(i, 4.5); });

  run('w245487833', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.4, fh: 3.0, bay: 3.2, front: [0, -1],
    wall: (e, k, f2) => (e.n >= 3 && k % 3 === 0 && f2 > 0 ? C.char : C.cream), rev: C.blk, D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: (e, k, f2) => (e.n >= 3 && k % 3 === 0 && f2 > 0 ? 'door' : 'win'), glassRail: true, rail: C.blk, slab: C.char,
    lobby: { bays: 1 }, baseP: C.concDk, copeP: C.char, roofP: C.tpo,
  }); lobbyFront(i, null, '', { p: C.char }); plant(i); });
  yield;

  // ================================================================ north of Springfield
  run('w245375027', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 4.0, fh: 3.0, bay: 3.2, front: [0, 1], tol: 0.25,
    wall: (e, k, f2, nf) => (e.L < 10 && Math.abs(e.nz) > 0.7 && f2 > 0 ? C.wood : f2 === nf - 1 ? C.char : C.charB), rev: S('#1b1c1e'), D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: (e, k, f2) => (f2 > 0 && e.L < 10 && Math.abs(e.nz) > 0.7 ? 'loggia' : 'win'), logRev: C.wood, rail: S('#1b1c1e'), glassRail: true,
    lobby: { bays: 2, at: 0.5 }, baseP: S('#2a2a2b'), copeP: C.char, roofP: C.tpo,
  }); lobbyFront(i, null, '', { p: C.wood }); plant(i); });

  run('w513186962', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.2, fh: 2.9, bay: 3.0, front: [0, 1],
    wall: wallMix({ main: C.white, accent: C.green, every: 3, off: 1, gfP: S('#7c7f78') }), rev: S('#3a3c3d'), D: 0.16, win: { w: 1.3, h: 1.5 },
    cell: () => 'win', lobby: { bays: 1 }, copeP: S('#3a3c3d'), roofP: C.membrane, pent: false,
  }); lobbyFront(i, null, '', { p: C.green, out: 1.1 }); plant(i); });

  run('w513186963', (f) => {
    const acc = [S('#77889a'), S('#a8775a'), S('#869477'), S('#b39e78')];
    const i = X.block({
      ring: f.outer, H: f.h, gf: 4.0, fh: 3.0, bay: 3.5, front: [0, 1], tol: 0.25,
      wall: (e, k, f2, nf) => {
        if (f2 === 0) return S('#55585b');
        if (e.L < 10 && Math.abs(e.nz) > 0.7) return acc[Math.floor(((e.mx + 420) / 26)) & 3];
        return f2 === nf - 1 ? C.ltGrey : ((Math.floor((e.mx + 400) / 14) + f2) % 2 ? C.midGrey : S('#9fa1a0'));
      },
      rev: C.blk, D: 0.18, win: { w: 1.5, h: 1.65 },
      cell: (e, k, f2) => (f2 > 0 && e.L < 10 && Math.abs(e.nz) > 0.7 ? 'wide' : f2 > 0 && k % 4 === 1 ? 'juliet' : 'win'), rail: C.blk,
      lobby: { bays: 2, at: 0.35 }, baseP: S('#3a3c3e'), copeP: S('#6c6f72'), roofP: C.membrane,
    });
    lobbyFront(i, null, '', { p: C.blk }); plant(i);
  });
  yield;

  run('w1338081589', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.8, fh: 3.0, bay: 3.6, front: [0, -1], tol: 0.25,
    wall: wallMix({ main: C.brown, top: S('#c8c9c5'), gfP: C.brown }), rev: S('#e4e1d9'), D: 0.2, win: { w: 1.5, h: 1.7 },
    cell: cellBalc({ every: 3, off: 1 }), sill: S('#d8d0bd'), rail: S('#2b2c2e'), picket: true, slab: C.conc,
    lobby: { bays: 2 }, baseP: C.concDk, copeP: S('#c8c9c5'), roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: S('#2b2c2e') }); plant(i); });

  run('w245375024', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.0, front: [0, -1], mansard: { h: 2.2, inset: 1.0, p: C.shing },
    wall: wallMix({ main: C.redDk }), rev: S('#e0dbcf'), D: 0.14, win: { w: 1.6, h: 1.3, sill: 0.95 },
    cell: (e, k, f2) => (e.nx < -0.7 && e.n >= 3 && f2 > 0 && k % 2 === 0 ? 'door' : 'win'), bands: () => C.conc,
    rail: S('#2e2e2c'), picket: true, balcD: 1.2, slab: C.conc, lobby: { bays: 1 }, copeP: S('#3b3a38'),
  }); lobbyFront(i, null, '', { p: S('#3b3a38'), out: 1.0 }); plant(i, 4.5); });

  run('w245375030', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.1, front: [0, -1],
    wall: wallMix({ main: C.creamS, gfP: S('#a5543a') }), rev: S('#a5543a'), D: 0.16, win: { w: 1.4, h: 1.5 },
    cell: () => 'win', bands: (e, f2) => (f2 === 1 ? S('#a5543a') : null), lobby: { bays: 1 }, copeP: S('#a5543a'), roofP: C.membrane, pent: false,
  }); lobbyFront(i, null, '', { p: S('#a5543a'), out: 1.1 }); plant(i); });
  yield;

  run('w513185497', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.2, fh: 2.95, bay: 3.4, front: [0, -1],
    wall: wallMix({ main: C.choc, top: C.char }), rev: C.blk, D: 0.22, win: { w: 2.0, h: 1.8, sill: 0.7 }, transom: true,
    cell: (e, k, f2) => (e.nx > 0.7 && f2 > 0 && k % 2 === 0 ? 'door' : 'win'), glassRail: true, rail: C.blk, slab: C.char,
    lobby: { bays: 1 }, baseP: S('#2f2e2d'), copeP: C.char, roofP: C.tpo,
  }); lobbyFront(i, null, '', { p: C.blk, out: 1.2 }); plant(i); });

  run('w245487846', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 3.0, fh: 2.9, bay: 3.0, front: [0, -1],
    wall: wallMix({ main: C.greyB }), rev: S('#2e2e2c'), D: 0.12, win: { w: 2.1, h: 1.3, sill: 0.95 },
    cell: (e, k, f2) => (e.nx < -0.7 && e.n >= 3 ? 'door' : 'win'), bands: () => S('#e0ddd5'), rail: S('#1f3b5c'), balcD: 1.3, slab: S('#e0ddd5'),
    lobby: { bays: 1 }, copeP: S('#e0ddd5'), roofP: C.membrane,
  }); lobbyFront(i, null, '', { p: S('#1f3b5c'), out: 1.0 }); plant(i, 4.5); });

  // ================================================================ university buildings
  run('w259492706', (f) => { const i = X.block({
    ring: f.outer, H: f.h, gf: 4.4, fh: 4.0, par: 1.4, bay: 3.0, front: [0, -1],
    wall: (e, k, f2) => (f2 === 0 ? S('#bdb5a3') : S('#c8b08a')), rev: S('#5a5650'), D: 0.24, win: { w: 2.65, h: 1.6, sill: 1.0 },
    cell: () => 'win', bands: () => S('#d6d0c2'), fins: (e, k) => (e.n >= 4 && k % 4 === 0 ? S('#d6d0c2') : null), finY0: 0,
    lobby: { bays: 3 }, baseP: S('#9d9483'), copeP: S('#d6d0c2'), roofP: C.membrane, pent: { w: 10, d: 6, h: 3.4, p: S('#c8b08a') },
  }); lobbyFront(i, null, 'COMPUTING APPLICATIONS BUILDING', { p: S('#d6d0c2'), signP: E('#2a2d33'), out: 2.4 }); plant(i, 5); });

  run('w522329597', (f) => { X.block({
    ring: f.outer, H: f.h, gf: 4.0, fh: 3.5, par: 0.8, bay: 3.6, front: [0, 1],
    wall: () => B('#84432f'), rev: S('#d9d4c8'), D: 0.18, win: { w: 1.3, h: 1.6 },
    cell: (e, k, f2) => (k % 2 ? 'solid' : 'win'), baseP: S('#b8ae98'), copeP: S('#d2c9b4'), roofP: C.membrane, pent: false, rtu: 2,
  }); });
  yield;

  // Shelford Vivarium: brick over a limestone basement, a slate hip, and the glasshouse on the east end
  run('w259492707', (f) => {
    const ring = f.outer, XG = -195.2, ZG = -495.0;
    const brick = B('#7c3a2a'), lime = S('#cfc4ad'), trim = S('#ece8de');
    const common = {
      gf: 1.8, fh: 4.1, bay: 3.3, rev: trim, D: 0.16, win: { w: 1.9, h: 2.1, sill: 0.95 }, transom: true, rail: S('#2b2b2b'),
      wall: (e, k, f2) => (f2 === 0 ? lime : brick), baseP: lime, copeP: lime, coreP: S('#2a2b2c'), pent: false, rtu: 0,
      cell: (e, k, f2) => (e.isFront && f2 < 2 && e.n >= 4 && (k === e.n / 2 - 1 || k === e.n / 2 || k === (e.n - 1) / 2) ? 'solid' : f2 === 0 ? 'win' : (e.L < 5 ? 'solid' : 'pair')), sill: lime,
      bands: (e, f2) => (f2 === 1 ? lime : null),
    };
    // the hipped front block, and flat-roofed wings behind and to the west (cut walls between pieces are interior)
    const XW = -228.15, ZR = -495.45;   // (the front block ends where the two courts begin)
    const cutX = (e, x) => Math.abs(e.a[0] - x) < 0.04 && Math.abs(e.b[0] - x) < 0.04, cutZ = (e, z) => Math.abs(e.a[1] - z) < 0.04 && Math.abs(e.b[1] - z) < 0.04;
    const inner = (e) => (cutX(e, XW) || cutX(e, XG) || cutZ(e, ZR) || cutZ(e, ZG) ? Infinity : 0);
    const main = X.block(Object.assign({}, common, {
      ring: X.clipBox(ring, XW, XG, ZR, null), H: 14.3, front: [0, 1], mansard: { h: 3.8, inset: 4.0, p: C.slate }, edgeY0: (e) => (cutX(e, XG) ? 0 : inner(e)),
    }));
    const wing = (r) => { if (r.length >= 3) X.block(Object.assign({}, common, { ring: r, H: 10.6, par: 0.6, edgeY0: inner, roofP: C.membrane })); };
    wing(X.clipBox(ring, null, XW, -498, null)); wing(X.clipBox(ring, null, XW, null, -498));   // (either side of the west court's mouth)
    wing(X.clipBox(ring, XW, XG, null, ZR));
    wing(X.clipBox(ring, XG, null, null, ZG));
    // the entrance: door hood on brackets, steps with cheek walls and urn pedestals
    const e = main.front;
    if (e) {
      const fr = e.fr, u = e.L / 2;
      F.fbox(S('#2e2622'), fr, u - 2.4, u + 2.4, 5.0, 5.25, -1.3, 0.02);
      F.fbox(trim, fr, u - 1.0, u + 1.0, 1.8, 4.7, -0.08, 0.02);
      F.fq(S('#3b2a20'), fr, u - 0.8, u + 0.8, 1.8, 4.5, -0.1);
      F.fq(GL, fr, u - 0.65, u - 0.05, 2.0, 3.9, -0.11); F.fq(GL, fr, u + 0.05, u + 0.65, 2.0, 3.9, -0.11); F.fq(GL, fr, u - 0.75, u + 0.75, 4.0, 4.45, -0.11);
      for (const s2 of [-1, 1]) F.fq(S('#ece8de'), fr, u + s2 * 0.4 - 0.1, u + s2 * 0.4 + 0.1, 2.9, 2.95, -0.12);
      F.steps(lime, fr, u - 1.7, u + 1.7, 1.8, 6, 0.33, 0);
      for (const s of [-1, 1]) F.fbox(lime, fr, u + s * 2.05 - 0.35, u + s * 2.05 + 0.35, 0, 2.3, -2.2, 0);
      // urns on the cheek walls
      for (const s of [-1, 1]) { const p = fr.P(u + s * 2.05, 0, -1.9); F.cyl(lime, 0.5, 0.22, 0.45, p[0], 2.3, p[2], 8); }
      for (const s of [-1, 1]) { const c = fr.P(u + s * 2.05, 0, -1.1); kit.collideBox(c[0], c[2], 0.8, 2.3, -Math.atan2(fr.d[2], fr.d[0]), 2.4); }
      // dormers on the front slope
      for (const du of [-12, 12]) F.dormer(fr, u + du, main.wallTop + 0.6, 2.6, 1.6, 1.2, { wallP: S('#3a2d27'), roofP: C.slate, trimP: trim, yEave: main.wallTop, rp: 0.5, pitchBack: 3.8 / 4.2 });
    }
    // the glasshouse
    const g = X.clipBox(ring, XG, null, ZG, null);
    if (g.length >= 3) {
      const bb = X.bbox(g), x0 = bb.x0 + 0.1, x1 = bb.x1, z0 = bb.z0, z1 = bb.z1, wh = 3.6, rh = 5.6, xm = (x0 + x1) / 2;
      const fw = S('#f2f2ee');
      F.ext(lime, F.rr(x0, x1, z0, z1), 0, 0.8);
      for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]]]) {
        const fr = F.edge(a, b);
        F.fq(GL, fr, 0, fr.L, 0.8, wh, 0.02);
        const n = Math.round(fr.L / 1.2); for (let i = 0; i <= n; i++) { const u = fr.L * i / n; F.fbox(fw, fr, u - 0.04, u + 0.04, 0.8, wh, -0.03, 0.05); }
        F.fbox(fw, fr, 0, fr.L, wh - 0.08, wh, -0.05, 0.05); F.fbox(fw, fr, 0, fr.L, 2.2, 2.26, -0.04, 0.04);
      }
      // ridge runs north-south: two glass slopes and gable triangles
      F.quad(GL, [x0, wh, z1], [x0, wh, z0], [xm, rh, z0], [xm, rh, z1], [-1, 1, 0]);
      F.quad(GL, [x1, wh, z0], [x1, wh, z1], [xm, rh, z1], [xm, rh, z0], [1, 1, 0]);
      F.tri(GL, [x0, wh, z1], [x1, wh, z1], [xm, rh, z1], [0, 0, 1]); F.tri(GL, [x1, wh, z0], [x0, wh, z0], [xm, rh, z0], [0, 0, -1]);
      const nb = Math.round((z1 - z0) / 1.2); for (let i = 0; i <= nb; i++) { const z = z0 + (z1 - z0) * i / nb; F.beam(fw, [x0, wh + 0.03, z], [xm, rh + 0.03, z], 0.06, 0.06); F.beam(fw, [x1, wh + 0.03, z], [xm, rh + 0.03, z], 0.06, 0.06); }
      F.beam(fw, [xm, rh + 0.05, z0], [xm, rh + 0.05, z1], 0.14, 0.1);
    }
    plant(main, 4.5);
  });

  // ================================================================ the restaurant row on Wright Street
  run('w562609202', (f) => {
    const shops = [[-446.3, 'JERUSALEM', S('#3a2a1e'), S('#7a2a22')], [-439.8, 'CRAVINGS', S('#7a1f1f'), S('#1f1f1f')],
      [-433.1, "MAMA'S KITCHEN", S('#24435e'), S('#c9a227')], [-426.9, 'SHI MIAO DAO', S('#2c4a2e'), S('#8a1c1c')]];
    const i = X.block({
      ring: f.outer, H: f.h, gf: 4.6, fh: 3.4, par: 1.2, bay: 3.2, bayFn: (e) => (e.nx > 0.7 ? 6.4 : 3.2), front: [1, 0],
      wall: (e, k, f2) => (f2 === 0 && e.nx > 0.7 ? S('#3a3634') : B('#9b5238')), rev: S('#efe9dc'), D: 0.2, win: { w: 1.3, h: 1.9, sill: 0.8 },
      cell: (e, k, f2) => (e.nx > 0.7 ? 'pair' : f2 === 0 ? 'solid' : 'win'), ground: (e) => (e.nx > 0.7 ? 'retail' : 'units'), sill: S('#e0d8c4'),
      bands: (e, f2, nf) => (f2 === nf - 1 ? S('#e0d8c4') : null), baseP: S('#2b2a29'), copeP: S('#e0d8c4'), roofP: C.membrane, pent: false, rtu: 3,
    });
    for (const [z, name, board, awn] of shops) shopDoor(i, -158.4, z, name, board, awn);
    // a corbelled cornice along the street front
    const e = i.edges.find(q => q.nx > 0.7 && !q.inner);
    if (e) F.fbox(S('#e0d8c4'), e.fr, -0.2, e.L + 0.2, i.wallTop - 0.7, i.wallTop - 0.1, -0.35, 0.02);
  });

  // ---------------------------------------------------------------- output
  const emis = X.finishEmis();
  yield;
  const group = yield* F.finishSteps();
  yield;
  group.name = 'campustown-towers-mid';
  if (emis) group.add(emis);
  return { object: group, update: emis ? () => emis.userData.night() : undefined };
}
