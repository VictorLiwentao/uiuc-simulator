// The west edge of Campustown (round 11): the three big student apartment blocks between Second and Third Streets, the
// Greek houses and walk-ups down Third to Gregory, and the small shop buildings left over on Green and Sixth. Every
// building stands on its own OSM outline and was matched to Street View or the owner's photos (scratchpad
// r11/gs/refs/NOTES.md):
//  - The Rive Champaign (212 E Green, 2016): a tall charcoal brick shop base with black storefronts (Naya, Shiquan
//    Wonton) and the lobby under a black name fascia; five floors of white lap siding with projecting bays of pixel
//    green panels (mint, sage, leaf) framed in white, dark slots between; a courtyard behind; planters on Green.
//  - The Suites at Third (707 S Third, Niles Bolton): a red brick podium with storefront glass and a raised concrete
//    terrace on Third, a slim white canopy band, five floors of grey fibre-cement panels with charcoal strips over it
//    as a north spine and three fingers round two podium courtyards open to John Street (turf, planters, loungers,
//    glass rails), a white-framed glass bay up the Third Street face and a glass corner tower under a flat white lid.
//  - Legacy202 (202 E Daniel): buff cast-stone shop and lobby floor, five floors of red-brown brick with projecting
//    piers, a light panel east face over the garage drive, LEGACY202 stacked up a corner pier, a glass-railed roof deck.
//  - Kappa Sigma: dark red brick with an open loggia of three round arches to Third, diamond brickwork, low hipped
//    roofs on wide white eaves and a lower north wing. Sigma Alpha Epsilon: three and a half storeys of brick behind a
//    balustraded terrace. Alpha Sigma Phi: brick under a grey hip, a rock-faced stone chimney, keystoned lintels.
//    Sigma Phi Delta: Tudor brick with steep gables, a half-timbered front gable and a stone garden wall.
//    Stratford House: brick below cream siding, a white columned porch with a railed balcony; Sutton House: brick with
//    a white gabled porch. Chabad Center: brick blocks, roof terrace rail, a hipped wing and a named entrance.
//  - Arbor Apartments: six matching three-storey orange brick blocks under brown hips, each with its stair-hall entry
//    and name plaque; the north ones face the lot, the south row faces Gregory.
//  - Walk-ups: the twin brick blocks on John with stacked balconies, 202 E John (tan panels, brick ends), 907 Third
//    (brick with black steel balconies), 909 and 913 Third (cream siding, grey roofs), the Healey pair (tan brick hip;
//    brick with stacked loggias), the University Group twins on Stoughton (brick and siding gables) and the AEPi senior
//    apartments (three floors over a carport, brick piers, siding, white balconies).
//  - Shops: the Ron's Campus Locksmith / G&R / Rkooa strip, NYC Halal Bros with its pole sign, Red Hair's cream front
//    with an oriel, Hunny's Smoke Shop, and the two-storey building between Walgreens and Sakayana. A storefront and a
//    door at every shop door the game has.
//  - Cars in the surface lots that belong to these buildings, shrubs along their fronts.
//  - Scott Park across Sixth Street (round 16; see scottPark below).
// Draw calls: brick, stone/panel, glass, roof, signs (lit at night), parked cars (two bodies), Scott Park's court: 8.
import { RICH } from '../block.js';
import { makeFacadeKit } from './facade-kit.js';
import { makeBlocks } from './green-street-edge-parts.js';
import { parkedCars } from './car-kit.js';
import { playYard } from './play-yard.js';
import { makeDecals } from './ground-decal.js';
import { ring as decodeRing } from '../data.js';

const BIG = ['r14778858', 'w520407402', 'r20677226'];
const GREEN = ['w1548937038', 'w304023320', 'w304025086', 'w207763145', 'w229944486', 'w851396902'];
const GREEK = ['w275264650', 'w562895637', 'w562404768', 'w562404766', 'r8125052', 'w513645888', 'r8161920', 'w513154491'];
const ARBOR = ['w245487807', 'w245487802', 'w245487803', 'w245487805', 'w245487806', 'w245487804'];
const OTHER = ['r12324536', 'r12324535', 'w899342497', 'w562895639', 'w899342496', 'r8043762', 'w908093500', 'w245487820', 'w524534591', 'w524534592'];
const IDS = [...BIG, ...GREEN, ...GREEK, ...ARBOR, ...OTHER];

export const meta = { name: 'West Campustown edge: The Rive, The Suites at Third, Legacy202 and houses', osm: IDS };

export function* build(kit) {
  const F = makeFacadeKit(kit); F.site(0, 0, 0);
  const X = makeBlocks(kit, F);
  const { S, R, E } = X.paints;
  // Brick reads brighter in game than in the photos: every red-dominant brick paint is taken deeper and browner
  // (less saturated, darker); stone, tan and charcoal paints pass through. B0 skips the toning.
  const B0 = X.paints.B;
  const deepen = (c) => {
    const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    if (r < g * 1.22 || r < 0.25) return c;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0; if (d > 0) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    const s0 = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const L2 = l * 0.84, S2 = s0 * 0.66, H2 = Math.min(h + 3, 22);
    const C2 = (1 - Math.abs(2 * L2 - 1)) * S2, X2 = C2 * (1 - Math.abs((H2 / 60) % 2 - 1)), m = L2 - C2 / 2;
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return '#' + to(C2) + to(X2) + to(0);
  };
  const B = (c) => B0(deepen(c));
  const GL = F.GL;
  const fp = (id) => { try { return kit.footprint(id); } catch (err) { return null; } };
  const run = (id, fn) => { const f = fp(id); if (!f || !f.outer || f.outer.length < 3) return null; try { return fn(f); } catch (err) { console.warn('green-street-edge', id, err); F.site(0, 0, 0); return null; } };

  // ---------------------------------------------------------------- roads near the area (planting and lot clearance)
  const roads = [];
  yield;
  for (const rd of kit.world.roads || []) {
    const [cls, wdm, flat] = rd;
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 10, flat[i + 1] / 10]);
    if (!pts.some(([x, z]) => x > -900 && x < -200 && z > -800 && z < 420)) continue;
    roads.push({ cls, pts, hw: wdm / 20 });
    yield;
  }
  const roadClear = (x, z, m, maxCls = 9) => {
    for (const r of roads) {
      if (r.cls > maxCls) continue;
      for (let i = 0; i + 1 < r.pts.length; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.hw + m) return false;
      }
    }
    return true;
  };
  let shrubs = 0;
  const plant = (info, every = 5.5, tint = null, skip = null) => {
    if (!info) return;
    for (const e of info.edges) {
      if (e.inner || e.L < 6 || e.gmode === 'retail' || shrubs > 300) continue;
      const n = Math.floor(e.L / every);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * e.L / n;
        if (e.isFront && e.lob0 >= 0 && u > e.lob0 * e.bw - 1.5 && u < (e.lob1 + 1) * e.bw + 1.5) continue;
        const p = e.fr.P(u, 0, -0.9);
        if (skip && skip(p[0], p[2], e)) continue;
        if (!roadClear(p[0], p[2], 2.6)) continue;
        kit.shrub(p[0], 0, p[2], 0.75 + X.h(i, Math.floor(u * 10), 3) * 0.5, 1.2, tint); shrubs++;
      }
    }
  };

  // palette
  const C = {
    white: S('#eceeed'), wht: S('#f4f4f1'), trim: S('#f2efe8'), conc: S('#c9c4b8'), concDk: S('#a19d94'), blk: S('#232427'),
    char: S('#45484c'), membrane: S('#a7a6a1'), tpo: S('#d0d0cb'), cast: S('#d8cbb0'), cream: S('#e6dec8'), creamS: S('#e2d9c4'),
    shingBr: R('#5d4637'), shingGr: R('#6e7175'), shingDk: R('#4c4845'), slateGr: R('#7b8085'),
  };

  // ================================================================ The Rive Champaign
  run('r14778858', (f) => {
    const xW = X.bbox(f.outer).x0;
    const isWest = (e) => !e.inner && e.nx < -0.7 && Math.abs(e.mx - xW) < 1.5;   // party wall against Park Place Tower
    const cyc = (e, k) => (e.n >= 5 ? k % 5 : 2);                                    // 0, 1 green bay; 2, 3 white siding; 4 dark slot
    const grn = [S('#9fd8bf'), S('#b9d7a8'), S('#6fb27f'), S('#57a274'), S('#cde7d4'), S('#86c79c'), S('#a6d4a0')];
    const info = X.block({
      ring: f.outer, holes: f.holes, H: 20.4, gf: 5.0, fh: 3.0, par: 0.8, bay: 3.25, front: [0, 1], tol: 0.3,
      wall: (e, k, f2) => {
        if (f2 === 0) return B('#3d3c3f');
        if (isWest(e)) return S('#d6d8d7');
        if (e.inner) return S('#e7e9e8');
        const c = cyc(e, k);
        if (c <= 1) return grn[Math.floor(X.h(k + 31, f2 * 7 + 3, Math.round(e.mx * 3 + e.mz)) * grn.length)];
        if (c === 4) return S('#47494d');
        return C.white;
      },
      rev: S('#2a2c2f'), D: 0.18, win: { w: 1.35, h: 1.65, sill: 0.8 },
      cell: (e, k, f2) => {
        if (isWest(e)) return 'solid';
        if (f2 === 0) return e.inner ? 'win' : (e.nz < -0.7 ? (k % 6 === 2 ? 'door' : 'win') : 'win');
        if (e.inner) return 'win';
        const c = cyc(e, k); return c <= 1 ? 'pair' : c === 4 ? 'slot' : 'win';
      },
      ground: (e) => (!e.inner && (e.nz > 0.7 || e.nx > 0.7) ? 'retail' : 'units'),
      fins: (e, k) => (!e.inner && e.n >= 5 && !isWest(e) && (k % 5 === 0 || k % 5 === 2) ? S('#f7f8f7') : null), finY0: 5.0,
      lobby: { bays: 2, at: 0.72 }, baseP: S('#2b2b2d'), copeP: S('#f2f3f2'), shopFrame: S('#1c1d1f'),
      roofP: S('#bdbdb8'), rtu: 6, pent: { w: 7, d: 5, h: 3.4, p: S('#d9dbda') }, coreP: S('#9a9c9c'),
    });
    // white frames round the green bays (sill and head bars; the fins are the jambs) and a sign band over the base
    for (const e of info.edges) {
      if (e.inner || isWest(e) || e.n < 5) continue;
      for (let k = 0; k + 1 < e.n; k += 5) {
        const u0 = k * e.bw, u1 = (k + 2) * e.bw;
        F.fbox(S('#f7f8f7'), e.fr, u0 - 0.18, u1 + 0.18, info.gf - 0.05, info.gf + 0.32, -0.32, 0.02);
        F.fbox(S('#f7f8f7'), e.fr, u0 - 0.18, u1 + 0.18, info.wallTop - 0.45, info.wallTop + 0.12, -0.32, 0.02);
      }
      if (e.gmode === 'retail') F.fbox(S('#2e2d30'), e.fr, -0.05, e.L + 0.05, 4.35, 4.95, -0.12, 0.02);
      // the north (alley) side: a garage door into the parking under the courtyard
      if (e.nz < -0.7 && e.L > 30) {
        const u = e.L * 0.62;
        F.fq(S('#5c5e61'), e.fr, u - 3.1, u + 3.1, 0.02, 3.3, -0.04);
        for (let y = 0.45; y < 3.3; y += 0.55) F.fq(S('#4a4c4f'), e.fr, u - 3.1, u + 3.1, y, y + 0.05, -0.05);
        F.fq(S('#2e2d30'), e.fr, u - 3.3, u + 3.3, 3.3, 3.55, -0.06);
      }
    }
    X.lobbyFront(info, 'THE RIVE CHAMPAIGN', { p: S('#1b1c1e'), out: 1.4, y: 3.9 });
    X.shopDoor(info, -712.6, -329.8, 'NAYA INDIAN CUISINE', S('#1e1f21'), null);
    X.shopDoor(info, -763.7, -329.3, 'SHIQUAN WONTON', S('#5a1d1a'), S('#7d2a22'));
    // raised steel-fenced planters along the Green Street curb, each with a young tree
    for (const x of [-742, -771, -786]) {
      const z = -326.4, w = 3.2, d = 1.3;
      F.box(S('#8f8b84'), x - w / 2, x + w / 2, 0, 0.32, z - d / 2, z + d / 2);
      F.flatPoly(S('#5b4a3a'), F.rr(x - w / 2 + 0.1, x + w / 2 - 0.1, z - d / 2 + 0.1, z + d / 2 - 0.1), 0.33);
      for (const [a, b] of [[[x - w / 2, z - d / 2], [x + w / 2, z - d / 2]], [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2]], [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2]], [[x + w / 2, z - d / 2], [x + w / 2, z + d / 2]]]) {
        F.beam(C.blk, [a[0], 0.78, a[1]], [b[0], 0.78, b[1]], 0.04, 0.04);
        const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
        for (let i = 0; i <= n; i++) { const t = i / n; F.box(C.blk, a[0] + (b[0] - a[0]) * t - 0.02, a[0] + (b[0] - a[0]) * t + 0.02, 0.32, 0.8, a[1] + (b[1] - a[1]) * t - 0.02, a[1] + (b[1] - a[1]) * t + 0.02); }
      }
      kit.collideBox(x, z, w, d, 0, 0.8);
      kit.tree(x, 0.33, z, 5.5, 'orn');
      kit.shrub(x - 1.0, 0.33, z, 0.5, 0.8); kit.shrub(x + 1.0, 0.33, z, 0.5, 0.8); shrubs += 2;
    }
  });
  yield;

  // ================================================================ The Suites at Third
  run('w520407402', (f) => {
    const q = X.frameOf(f.outer), b = q.bb;
    const x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1;      // local: x east-ish, z south-ish
    const zN = z0 + 25.9, xA = x1 - 20.7, zs = z0 + 14.2, cw = 9.2, fw = (xA - x0 - 2 * cw) / 3;
    const f1b = x0 + fw, f2a = f1b + cw, f2b = f2a + fw, f3a = f2b + cw;
    const combL = [[x0, z0], [x1, z0], [x1, zN], [xA, zN], [xA, z1], [f3a, z1], [f3a, zs], [f2b, zs], [f2b, z1], [f2a, z1], [f2a, zs], [f1b, zs], [f1b, z1], [x0, z1]];
    const comb = combL.map(([x, z]) => q.W(x, z));
    const xEw = Math.max(...f.outer.map(p => p[0]));
    const brick = B0('#7a3a2d');
    // the podium: brick, storefronts on Third, unit doors (the ground-level porches) on John
    const pod = X.block({
      ring: f.outer, H: 4.9, gf: 4.6, fh: 4.6, par: 0.3, bay: 3.6, front: [1, 0],
      wall: () => brick, rev: S('#2a2c2f'), D: 0.2, win: { w: 2.2, h: 2.75, sill: 0.45 },
      cell: (e, k) => (e.nz > 0.7 ? (k % 2 ? 'door' : 'wide') : e.nz < -0.7 ? (k % 4 === 1 ? 'door' : 'wide') : 'wide'), shopGlass: S('#7d8a91'),
      ground: (e) => (e.nx > 0.7 && e.mx > xEw - 2 ? 'retail' : 'units'), lobby: { bays: 2, at: 0.5 },
      baseP: S('#8e8a84'), copeP: S('#f1f1ef'), roofP: S('#6b6e70'), pent: false, rtu: 0, shopFrame: S('#2b2d30'),
    });
    // the white canopy band at the podium top on Third and John
    for (const e of pod.edges) if (!e.inner && (e.nx > 0.7 || e.nz > 0.7) && e.L > 5) F.fbox(C.wht, e.fr, -0.3, e.L + 0.3, 4.45, 4.8, -1.3, 0.02);
    X.lobbyFront(pod, '', { p: C.wht, out: 1.3, y: 3.6 });
    // the five panel floors over it
    const panel = S('#8b9095'), panelLt = S('#c3c6c8'), charc = S('#3f4347');
    const glassCorner = (e, k) => (e.nx > 0.7 && e.mx > xEw - 2 && k === 0) || (e.nz > 0.7 && e.L < 25 && e.L > 15 && k === e.n - 1);
    const bayStack = (e, k) => e.nx > 0.7 && e.mx > xEw - 2 && e.n >= 6 && (k === Math.floor(e.n / 2) || k === Math.floor(e.n / 2) - 1);
    const up = X.block({
      ring: comb, H: 20.2, gf: 4.6, fh: 3.05, par: 0.8, bay: 3.1, front: [1, 0], edgeY0: () => 4.6, tol: 0.2,
      wall: (e, k, f2, nf) => {
        if (glassCorner(e, k) || bayStack(e, k)) return C.wht;
        if (e.nz > 0.7 && e.L < 14) return (k === Math.floor(e.n / 2) ? charc : S('#a3a7ab'));
        if (e.n >= 4 && k % 4 === 3) return charc;
        return panel;
      },
      rev: S('#f2f2f0'), D: 0.16, win: { w: 1.25, h: 1.55, sill: 0.85 },
      cell: (e, k) => (glassCorner(e, k) || bayStack(e, k) ? 'solid' : (e.n >= 4 && k % 4 === 3) ? 'slot' : (e.nz > 0.7 && e.L < 14 && k === Math.floor(e.n / 2)) ? 'slot' : 'win'),
      copeP: S('#e9eaea'), roofP: C.tpo, pent: false, rtu: 5, coreY0: 4.6,
    });
    // small wall lights between the windows (the photos show a grid of them)
    // the white-framed glass bay up the Third Street face
    for (const e of up.edges) {
      if (!(e.nx > 0.7 && e.mx > xEw - 2 && e.n >= 6)) continue;
      const u0 = (Math.floor(e.n / 2) - 1) * e.bw + 0.25, u1 = (Math.floor(e.n / 2) + 1) * e.bw - 0.25, y0 = 4.85, y1 = up.wallTop - 0.3, pr = 0.6;
      F.fbox(C.wht, e.fr, u0 - 0.2, u1 + 0.2, y0 - 0.2, y0, -pr - 0.1, 0.02);
      F.fbox(C.wht, e.fr, u0 - 0.2, u1 + 0.2, y1, y1 + 0.35, -pr - 0.1, 0.02);
      F.fq(GL, e.fr, u0, u1, y0, y1, -pr);
      F.sq(GL, e.fr, u0, y0, y1, -pr, 0, -1); F.sq(GL, e.fr, u1, y0, y1, -pr, 0, 1);
      for (const u of [u0, (u0 + u1) / 2 - 0.9, (u0 + u1) / 2 + 0.9, u1]) F.fbox(C.wht, e.fr, u - 0.09, u + 0.09, y0, y1, -pr - 0.04, 0.0);
      for (let y = y0 + 3.05; y < y1 - 0.5; y += 3.05) F.fbox(C.wht, e.fr, u0, u1, y - 0.22, y + 0.12, -pr - 0.04, 0.0);
      for (let y = y0 + 1.0; y < y1; y += 3.05) F.fq(C.wht, e.fr, u0, u1, y - 0.03, y + 0.03, -pr - 0.03);
    }
    // the glass corner tower at Third and the courtyard end, with its flat white lid
    q.use();
    {
      const cx0 = x1 - 5.4, cx1 = x1 + 0.35, cz0 = zN - 5.2, cz1 = zN + 0.35, y0 = 4.85, y1 = 22.0;
      const fr1 = F.frame(cx1, cz1, 1, 0), fr2 = F.frame(cx0, cz1, 0, 1);
      // east face (normal +x), from z = cz1 (left seen from outside) to cz0
      const eF = F.edge([cx1, cz1], [cx1, cz0]), sF = F.edge([cx0, cz1], [cx1, cz1]);
      for (const fr of [eF, sF]) {
        F.fq(GL, fr, 0, fr.L, y0, y1 - 1.0, 0);
        for (let i = 0; i <= 3; i++) { const u = fr.L * i / 3; F.fbox(C.wht, fr, u - 0.1, u + 0.1, y0, y1 - 1.0, -0.06, 0.08); }
        for (let y = y0 + 3.05; y < y1 - 1.0; y += 3.05) F.fbox(C.wht, fr, 0, fr.L, y - 0.18, y + 0.1, -0.06, 0.08);
      }
      F.box(C.wht, cx0, cx1, y1 - 1.0, y1 - 0.85, cz0, cz1);
      F.box(S('#dfe0df'), cx0 - 0.1, cx1 - 0.1, y1 - 0.85, y1 - 0.5, cz0 + 0.1, cz1 - 0.1);
      // the lid: a thin white slab on two slim posts, overhanging the corner
      F.box(C.wht, cx0 - 1.2, cx1 + 1.6, y1 + 1.6, y1 + 2.0, cz0 - 1.2, cz1 + 1.6);
      for (const [px, pz] of [[cx1 + 1.2, cz1 + 1.2], [cx0 - 0.8, cz1 + 1.2], [cx1 + 1.2, cz0 - 0.8]]) F.box(C.wht, px - 0.08, px + 0.08, y1 - 0.85, y1 + 1.6, pz - 0.08, pz + 0.08);
      void fr1; void fr2;
    }
    // podium courtyards: pavers, a turf strip, planter boxes down both sides, loungers, glass rails at the John end
    const yC = 4.62;
    for (const [ca, cb] of [[f1b, f2a], [f2b, f3a]]) {
      F.hpave(S('#77797b'), ca, cb, zs, z1 - 0.1, yC);
      F.hpave(S('#5f8f45'), ca + 2.4, cb - 2.4, zs + 6, z1 - 5, yC + 0.01);
      for (const [pa, pb] of [[ca, ca + 1.1], [cb - 1.1, cb]]) {
        F.box(S('#5a5c5e'), pa, pb, yC, yC + 0.6, zs + 0.5, z1 - 1.0);
        F.hpave(S('#4b3b2c'), pa + 0.08, pb - 0.08, zs + 0.6, z1 - 1.1, yC + 0.61);
      }
      const loungeP = [S('#3aa0c9'), S('#2fb5c7'), S('#ef8a24'), S('#2b6fd1')];
      for (let i = 0; i < 4; i++) {
        const z = zs + 8 + i * 3.0, side = [ca + 3.3, cb - 3.3];
        for (const [j, x] of side.entries()) { F.box(loungeP[(i + j) % 2], x - 0.35, x + 0.35, yC, yC + 0.42, z - 1.0, z + 1.0); F.box(loungeP[(i + j) % 2], x - 0.35, x + 0.35, yC + 0.42, yC + 0.9, z - 1.0 + (j ? 1.6 : 0), z - 0.6 + (j ? 1.6 : 0)); }
      }
      for (let i = 0; i < 3; i++) { const x = ca + (cb - ca) * (i + 1) / 4; F.box(loungeP[2 + (i % 2)], x - 0.3, x + 0.3, yC, yC + 0.45, zs + 3.0, zs + 3.6); }
      // string lights: a few emissive dots on a sagging line across the court
      for (let i = 0; i < 4; i++) { const z = zs + 6 + i * 6.5; for (let j = 1; j < 8; j++) { const x = ca + (cb - ca) * j / 8, y = 9.6 - Math.sin(j / 8 * Math.PI) * 0.8; F.box(E('#fff1c8'), x - 0.06, x + 0.06, y - 0.06, y + 0.06, z - 0.06, z + 0.06); } F.beam(C.blk, [ca, 9.6, z], [cb, 9.6, z], 0.015, 0.015); }
      F.hpave(GL, ca, cb, z1 - 0.06, z1 - 0.05, yC);
      F.quad(GL, [ca, yC, z1 - 0.05], [cb, yC, z1 - 0.05], [cb, yC + 1.05, z1 - 0.05], [ca, yC + 1.05, z1 - 0.05], [0, 0, 1]);
      F.box(C.wht, ca, cb, yC + 1.02, yC + 1.1, z1 - 0.12, z1);
      for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { const x = j ? cb - 0.55 : ca + 0.55, z = zs + 2 + k * 5; F.shrub(x, yC + 0.6, z, 0.7, 0.9); shrubs++; }
    }
    // the concrete terrace wall on Third with planters, a gap at the lobby, and the monument sign on John
    {
      const xt = x1 + 3.0, za = z0 + 2.0, zb = zN - 1.0, gm = (za + zb) / 2;
      for (const [a, c] of [[za, gm - 1.6], [gm + 1.6, zb]]) {
        F.box(S('#d3d0c8'), xt - 0.18, xt + 0.18, 0, 0.9, a, c); F.box(S('#e2dfd8'), xt - 0.24, xt + 0.24, 0.9, 1.0, a, c);
        F.colBox(xt - 0.2, xt + 0.2, a, c, 1.0);
      }
      F.box(S('#d3d0c8'), x1 + 0.02, xt + 0.18, 0, 0.9, za - 0.18, za + 0.18); F.colBox(x1, xt + 0.2, za - 0.2, za + 0.2, 1.0);
      F.box(S('#d3d0c8'), x1 + 0.02, xt + 0.18, 0, 0.9, zb - 0.18, zb + 0.18); F.colBox(x1, xt + 0.2, zb - 0.2, zb + 0.2, 1.0);
      F.hpave(S('#d4d2cc'), x1 + 0.02, xt - 0.2, za, zb, 0.04);
      for (const z of [za + 2.5, gm - 4.0, gm + 4.0, zb - 2.5]) { F.cyl(S('#4d5156'), 0.42, 0.3, 0.8, x1 + 1.6, 0.04, z, 10); F.shrub(x1 + 1.6, 0.8, z, 0.55, 0.8, [1.0, 0.85, 0.85]); shrubs++; kit.collideCircle(...q.W(x1 + 1.6, z), 0.45, 0.9); }
      for (const z of [gm - 2.6, gm + 2.6]) { F.box(S('#8a8d90'), x1 + 0.8, x1 + 1.3, 0.04, 0.5, z - 0.25, z + 0.25); }
      const sx = x1 + 2.2, sz = zN + 1.6;
      F.box(S('#1f2f55'), sx - 0.15, sx + 0.15, 0, 2.0, sz - 0.65, sz + 0.65);
      F.colBox(sx - 0.2, sx + 0.2, sz - 0.7, sz + 0.7, 2.0);
      const sf = F.frame(sx + 0.16, sz + 0.65, 1, 0);
      X.text(E('#ffffff'), sf, 'THE', 0.65, 1.45, 0.18, 0.17, -0.01); X.text(E('#ffffff'), sf, 'SUITES', 0.65, 1.15, 0.2, 0.19, -0.01); X.text(E('#ffffff'), sf, 'AT THIRD', 0.65, 0.88, 0.14, 0.13, -0.01);
      F.box(S('#e4782b'), sx + 0.15, sx + 0.17, 1.65, 1.95, sz - 0.25, sz + 0.25);
    }
    q.done();
    plant(pod, 6, null, (x, z) => x > xEw - 1);
  });
  yield;

  // ================================================================ Legacy202
  run('r20677226', (f) => {
    const bbW = X.bbox(f.outer);
    const isEast = (e) => !e.inner && e.nx > 0.7 && e.mx > bbW.x1 - 2;
    const cornerGlass = (e, k) => !e.inner && ((e.nz > 0.7 && k === 0) || (e.nx < -0.7 && k === e.n - 1));
    const brick = B0('#6b4d3f'), brickDk = B0('#5c4134'), panel = S('#cfd0cf'), bayP = S('#b9bbb8');
    const lightBay = (e, k) => !e.inner && !isEast(e) && e.n >= 6 && k % 5 === 3;
    const info = X.block({
      ring: f.outer, holes: f.holes, H: 20.8, gf: 4.6, fh: 3.1, par: 1.0, bay: 3.4, front: [0, 1], tol: 0.3,
      wall: (e, k, f2) => {
        if (f2 === 0) return C.cast;
        if (e.inner) return S('#d9d6cf');
        if (isEast(e)) return k % 3 === 1 ? brick : panel;
        if (cornerGlass(e, k)) return S('#5f6467');
        if (lightBay(e, k)) return bayP;
        return brick;
      },
      rev: S('#2f3133'), D: 0.2, win: { w: 1.5, h: 1.75, sill: 0.75 }, sill: S('#d8cbb0'),
      cell: (e, k, f2) => {
        if (f2 === 0) return isEast(e) ? 'solid' : e.inner ? 'win' : 'wide';
        if (cornerGlass(e, k)) return 'tall';
        if (isEast(e)) return k % 3 === 1 ? 'win' : 'wide';
        if (lightBay(e, k)) return 'tall';
        return e.inner ? 'win' : 'pair';
      },
      ground: (e) => (!e.inner && (e.nz > 0.7 || e.nx < -0.7) ? 'retail' : 'units'),
      fins: (e, k) => (!e.inner && !isEast(e) && e.n >= 4 && k % 2 === 0 && k > 0 && k < e.n ? brickDk : null), finY0: 4.6, lit: 0.12,
      bands: (e, f2) => (f2 === 1 ? C.cast : null),
      lobby: { bays: 2, at: 0.35 }, baseP: S('#bfb294'), copeP: S('#ecebe6'), roofP: C.tpo, shopFrame: S('#2a2c2e'), rtu: 4, pent: { w: 6, d: 5, h: 3.2, p: panel },
    });
    X.lobbyFront(info, '', { p: S('#3a3c3f'), out: 1.6, y: 3.7 });
    const front = info.front;
    if (front) {
      // LEGACY202 stacked up a projecting corner pier
      const fr = front.fr, u = front.L * 0.64;
      F.fbox(brickDk, fr, u - 0.75, u + 0.75, 4.6, info.wallTop + 0.6, -0.55, 0.02);
      X.vtext(E('#ffffff'), fr, 'LEGACY202', u, info.wallTop - 0.6, 0.85, 1.12, -0.58);
      // a glass-railed roof deck with a pergola behind the front parapet
      const yR = info.roofY, u0 = front.L * 0.3, u1 = front.L * 0.62, d0 = 1.5, d1 = 11;
      F.quad(S('#9a8e7a'), fr.P(u0, yR + 0.05, d0), fr.P(u1, yR + 0.05, d0), fr.P(u1, yR + 0.05, d1), fr.P(u0, yR + 0.05, d1), [0, 1, 0]);
      F.fq(GL, fr, u0, u1, yR + 1.0, yR + 2.1, d1); F.fbox(C.blk, fr, u0, u1, yR + 2.05, yR + 2.12, d1 - 0.05, d1 + 0.05);
      for (const uu of [u0, u1]) F.quad(GL, fr.P(uu, yR + 1.0, d0), fr.P(uu, yR + 1.0, d1), fr.P(uu, yR + 2.1, d1), fr.P(uu, yR + 2.1, d0), fr.d);
      F.fq(GL, fr, u0, u1, info.wallTop, info.wallTop + 1.1, 0.4);
      for (let i = 0; i <= 6; i++) { const uu = u0 + 1 + (u1 - u0 - 2) * i / 6; F.fbox(S('#2d2e30'), fr, uu - 0.07, uu + 0.07, yR, yR + 3.0, 6.0, 6.14); F.fbox(S('#2d2e30'), fr, uu - 0.07, uu + 0.07, yR, yR + 3.0, 9.6, 9.74); }
      for (let i = 0; i < 9; i++) { const dd = 5.8 + i * 0.5; F.fbox(S('#3a3b3d'), fr, u0 + 0.8, u1 - 0.8, yR + 3.0, yR + 3.12, dd, dd + 0.08); }
    }
    // the garage drive along the east side: concrete apron and dark openings into the covered parking
    for (const e of info.edges) {
      if (!isEast(e)) continue;
      for (let k = 0; k < e.n; k++) {
        const u0 = k * e.bw, u1 = (k + 1) * e.bw;
        if (k % 3 === 1) { X.opening(e.fr, u0, u1, 0, 4.6, u0 + 0.35, u1 - 0.35, 0.02, 3.2, C.cast, S('#3a3b3c'), 0.6, { noGlass: true, noSill: true, mull: 0 }); F.fq(S('#1e1f21'), e.fr, u0 + 0.35, u1 - 0.35, 0.02, 3.2, 3.5); }
        else { F.fq(C.cast, e.fr, u0, u1, 0, 4.6, -0.005); F.fq(S('#26282a'), e.fr, u0 + 0.6, u1 - 0.6, 2.4, 3.7, -0.01); for (let i = 1; i < 4; i++) F.fq(S('#5f6366'), e.fr, u0 + 0.6, u1 - 0.6, 2.4 + i * 0.32, 2.43 + i * 0.32, -0.02); }
      }
      F.quad(S('#c6c3bb'), e.fr.P(0, 0.035, 0), e.fr.P(e.L, 0.035, 0), e.fr.P(e.L, 0.035, -6.0), e.fr.P(0, 0.035, -6.0), [0, 1, 0]);
    }
    plant(info, 6.5);
  });

  // ================================================================ house helpers
  const house = (ring, s) => X.block(Object.assign({ par: 0, pent: false, rtu: 0, D: 0.16, tol: 0.25, coreP: S('#6e6560') }, s, { ring }));
  const entryCanopy = (fr, u, y, p, name, nameP) => {
    F.fbox(p, fr, u - 1.4, u + 1.4, y, y + 0.22, -1.3, 0.02);
    for (const s of [-1, 1]) { const c = fr.P(u + s * 1.25, 0, -1.15); F.cyl(p, 0.05, 0.05, y, c[0], 0, c[2], 6); kit.collideCircle(c[0], c[2], 0.12, y); }
    if (name) { const hg = Math.min(0.24, 2.4 / name.length / 0.95); X.text(nameP || S('#2b2b2b'), fr, name, u, y + 0.3, hg, hg * 0.95, -0.03); }
  };
  yield;

  // ================================================================ Kappa Sigma (Third Street, north of Daniel)
  run('w275264650', (f) => {
    const q = X.frameOf(f.outer), b = q.bb;
    const brick = B('#7a3428'), trim = S('#f1eee6');
    const southZ = b.z1 - 12.0;              // local z of the line between the south block and the north wing
    const info = house(f.outer, {
      H: 8.2, gf: 3.6, fh: 4.0, bay: 3.6, bayFn: (e) => (e.nx > 0.7 && e.mz > q.W(0, southZ)[1] ? 4.0 : 3.6),
      wall: () => brick, rev: trim, D: 0.18, win: { w: 1.25, h: 1.7, sill: 0.85 }, sill: S('#d9cfbd'),
      cell: (e, k, f2) => (f2 === 0 && e.nx > 0.7 && e.mz > q.W(0, southZ)[1] ? 'loggia' : 'win'),
      logRev: B('#5e271e'), rail: brick, copeP: trim, roofP: C.membrane,
    });
    // the arcade: three round arches over the loggia on the Third Street front, diamond brickwork above
    for (const e of info.edges) {
      if (!(e.nx > 0.7 && e.mz > q.W(0, southZ)[1] && e.n >= 3)) continue;
      const holes = []; for (let k = 0; k < e.n; k++) holes.push({ u: (k + 0.5) * e.bw, w: e.bw - 0.9, y0: 0.0, y1: 2.0, arch: true });
      F.wall(brick, e.fr, 0, e.L, 0, 3.6, holes, 0.5, -0.04);
      for (const h of holes) F.archBand(S('#d8cbb3'), e.fr, h.u, h.y1, h.w / 2, h.w / 2 + 0.2, 0.06);
      for (let k = 0; k < e.n; k++) for (const du of [-1.2, 1.2]) {
        const u = (k + 0.5) * e.bw + du, y = 5.2;
        F.fpoly(B('#a5533d'), e.fr, [[u, y - 0.32], [u + 0.32, y], [u, y + 0.32], [u - 0.32, y]], -0.03);
      }
      F.fbox(trim, e.fr, -0.1, e.L + 0.1, 3.6, 3.8, -0.1, 0.02);
      X.collideWall(e.fr, 0, 0.45, -0.1, 0.4, 3);
    }
    // low hipped roofs on wide white eaves: the taller south block and the lower north wing
    X.roofFit(C.slateGr, f.outer, 8.2, { pitch: 0.46, ov: 1.0, fascia: trim, soffit: trim }, q, { x0: b.x0, x1: b.x1, z0: southZ, z1: b.z1 });
    X.roofFit(C.slateGr, f.outer, 8.2, { pitch: 0.36, ov: 1.0, fascia: trim, soffit: trim }, q, { x0: b.x0 + 6.6, x1: b.x0 + 18.0, z0: b.z0, z1: southZ + 0.5 });
    q.use(); F.chimney(brick, S('#cfc8b8'), b.x0 + 9.5, southZ + 6, 1.1, 0.9, 8.0, 11.8); q.done();
    plant(info, 5);
  });

  // ================================================================ Sigma Alpha Epsilon (904 S Third)
  run('w562895637', (f) => {
    const q = X.frameOf(f.outer), b = q.bb, brick = B('#8a4331'), trim = S('#f3f1ea');
    const info = house(f.outer, {
      H: 12.8, gf: 3.6, fh: 3.0, par: 0.8, bay: 3.0, wall: () => brick, rev: trim, D: 0.16, win: { w: 1.45, h: 1.55, sill: 0.85 }, sill: S('#e6e1d6'),
      cell: (e, k, f2) => (e.L < 4 ? 'solid' : 'pair'), bands: (e, f2, nf) => (f2 === nf - 1 ? trim : null), copeP: trim, roofP: C.membrane,
    });
    // the one-storey front terrace on Third with a white balustrade
    q.use();
    const tx0 = b.x1 - 0.2, tx1 = b.x1 + 3.4, tz0 = b.z1 - 12.5, tz1 = b.z1 - 0.6;
    F.box(brick, tx0, tx1, 0, 3.0, tz0, tz1); F.box(trim, tx0 - 0.05, tx1 + 0.1, 3.0, 3.18, tz0 - 0.1, tz1 + 0.1);
    for (const [a, c, dir] of [[[tx1, tz0], [tx1, tz1], 'z'], [[tx0, tz0], [tx1, tz0], 'x'], [[tx0, tz1], [tx1, tz1], 'x']]) {
      F.beam(trim, [a[0], 4.05, a[1]], [c[0], 4.05, c[1]], 0.16, 0.12);
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(L / 0.3);
      for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; F.cyl(trim, 0.05, 0.07, 0.8, x, 3.18, z, 6); }
      for (const p of [a, c]) F.box(trim, p[0] - 0.14, p[0] + 0.14, 3.18, 4.15, p[1] - 0.14, p[1] + 0.14);
      void dir;
    }
    F.steps(C.conc, F.edge([tx1, tz1 - 3], [tx1, tz1 - 6]), 0, 3, 0.9, 5, 0.3, 0);
    F.colBox(tx0, tx1, tz0, tz1, 3.2);
    q.done();
    plant(info, 5);
  });
  yield;

  // ================================================================ 907 Third ("First Column"): brick, black steel balconies
  run('w562895639', (f) => {
    const info = house(f.outer, {
      H: 14.2, gf: 2.9, fh: 2.85, par: 0.7, bay: 3.2, wall: () => B('#8b4632'), rev: S('#e9e4d8'), D: 0.16, win: { w: 1.5, h: 1.45, sill: 0.9 }, sill: S('#d8d2c4'),
      cell: (e, k, f2) => (f2 > 0 && e.nz < -0.7 && e.n >= 3 && k % 2 === 1 ? 'door' : 'win'), rail: S('#1d1e20'), picket: true, balcD: 1.4, slab: S('#2c2d2f'),
      bands: (e, f2) => (f2 === 1 ? S('#cfc7b5') : null), copeP: S('#d8d2c4'), roofP: C.membrane, lobby: { bays: 1, at: 0.3 }, front: [1, 0],
    });
    const lf = X.lobbyFront(info, '', { p: S('#2c2d2f'), out: 1.2, y: 2.6 });
    if (lf) { const fr = lf.e.fr, u = lf.u1 + 1.6; F.fbox(S('#3a2d22'), fr, u - 0.8, u + 0.8, 1.2, 1.8, -0.06, 0); X.text(E('#f0d9a8'), fr, '907 THIRD', u, 1.38, 0.17, 0.17, -0.07); }
    plant(info, 5);
  });

  // ================================================================ 909 and 913 Third: cream siding, grey roofs
  run('w899342497', (f) => {
    const info = house(f.outer, {
      H: 9.4, gf: 3.1, fh: 3.0, bay: 3.0, wall: () => S('#e2dac6'), rev: S('#fbfaf6'), D: 0.12, win: { w: 1.25, h: 1.45, sill: 0.9 },
      cell: () => 'win', copeP: S('#f4f2ec'), mansard: { h: 2.1, inset: 1.7, p: R('#8a8d90') }, roofP: R('#8a8d90'), coreP: S('#cfc8b6'), lobby: { bays: 1, at: 0.5 }, front: [1, 0], baseP: S('#9d978b'),
    });
    const lf = X.lobbyFront(info, '', { p: S('#f4f2ec'), out: 1.1, y: 2.6 });
    if (lf) entryCanopy(lf.e.fr, (lf.u0 + lf.u1) / 2, 2.6, S('#f4f2ec'), '909', S('#3d3a35'));
    plant(info, 5);
  });
  yield;
  run('w899342496', (f) => {
    const info = house(f.outer, {
      H: 9.3, gf: 3.1, fh: 3.0, bay: 3.2, wall: () => S('#e6dfcc'), rev: S('#fbfaf6'), D: 0.12, win: { w: 1.25, h: 1.45, sill: 0.9 },
      cell: (e, k) => (e.nx > 0.7 && e.n >= 3 && k === Math.floor(e.n / 2) ? 'slot' : 'win'), copeP: S('#f4f2ec'), roofP: C.membrane, coreP: S('#cfc8b6'), baseP: S('#9d978b'), front: [1, 0], lobby: { bays: 1 },
    });
    X.roofFit(C.shingGr, f.outer, 9.3, { type: 'gable', pitch: 0.45, ov: 0.4, gableP: S('#e6dfcc'), fascia: S('#f4f2ec') });
    const lf = X.lobbyFront(info, '', { p: S('#f4f2ec'), out: 1.0, y: 2.6 });
    if (lf) { const fr = lf.e.fr, u = lf.u1 + 1.6; F.fbox(S('#35553a'), fr, u - 0.9, u + 0.9, 1.4, 2.0, -0.06, 0); X.text(E('#f6f2e4'), fr, '913', u, 1.55, 0.26, 0.26, -0.07); }
    plant(info, 5);
  });

  // ================================================================ Stratford House and Sutton House (Daniel Street)
  run('w562404768', (f) => {
    const q = X.frameOf(f.outer), b = q.bb, brick = B('#8a4634'), side = S('#e7dfc9'), trim = S('#fbfaf5');
    const info = house(f.outer, {
      H: 9.6, gf: 3.3, fh: 3.1, bay: 3.0, wall: (e, k, f2) => (f2 === 0 ? brick : side), rev: trim, D: 0.12, win: { w: 1.3, h: 1.5, sill: 0.85 }, sill: trim,
      cell: (e) => (e.L < 3.5 ? 'solid' : 'win'), bands: (e, f2) => (f2 === 1 ? trim : null), copeP: trim, roofP: C.membrane, coreP: S('#bdb4a0'),
    });
    const zMain = b.z1 - 2.6;
    X.roofFit(C.shingDk, f.outer, 9.6, { type: 'gable', pitch: 0.55, ov: 0.45, gableP: side, fascia: trim, axis: 'x' }, q, { x0: b.x0, x1: b.x1, z0: b.z0, z1: zMain });
    X.roofFit(C.shingDk, f.outer, 9.6, { type: 'gable', pitch: 0.55, ov: 0.45, gableP: side, fascia: trim, axis: 'z' }, q, { x0: (b.x0 + b.x1) / 2 - 3.0, x1: (b.x0 + b.x1) / 2 + 3.0, z0: (b.z0 + zMain) / 2, z1: b.z1 });
    const { e, u } = X.edgeAt(info, ...q.W((b.x0 + b.x1) / 2, b.z1 + 1));
    if (e) F.flushDoor(e.fr, u, 0.45, 1.8, 2.35, { frame: trim, leaf: S('#3b2a20'), wood: true }); if (e) X.porch(e.fr, u, 4.6, 2.3, 3.2, { sign: 'STRATFORD HOUSE', signP: S('#2f2a24'), colP: trim, deckP: S('#bfb9ab') });
    plant(info, 4.5);
  });
  run('w562404766', (f) => {
    const q = X.frameOf(f.outer), b = q.bb, brick = B('#7f3d2d'), trim = S('#f6f4ee');
    const info = house(f.outer, {
      H: 9.2, gf: 3.2, fh: 3.0, bay: 3.0, wall: () => brick, rev: trim, D: 0.14, win: { w: 1.25, h: 1.55, sill: 0.85 }, sill: S('#e4ddcf'),
      cell: (e) => (e.L < 3.5 ? 'solid' : 'win'), copeP: trim, roofP: C.membrane,
    });
    X.roofFit(C.shingDk, f.outer, 9.2, { pitch: 0.45, ov: 0.5, fascia: trim }, q, { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 - 3.0 });
    const { e, u } = X.edgeAt(info, ...q.W((b.x0 + b.x1) / 2, b.z1 + 1));
    if (e) F.flushDoor(e.fr, u, 0.45, 1.8, 2.35, { frame: trim, leaf: S('#3b2a20'), wood: true }); if (e) X.porch(e.fr, u, 3.4, 1.9, 2.9, { gable: true, colP: trim, roofP: C.shingDk, deckP: S('#bfb9ab'), cols: 2 });
    plant(info, 4.5);
  });
  yield;

  // ================================================================ Alpha Sigma Phi (Third and Armory)
  run('w513645888', (f) => {
    const brick = B('#84402e'), stone = B('#b9ae98'), trim = S('#efede6');
    const info = house(f.outer, {
      H: 10.2, gf: 3.4, fh: 3.3, bay: 3.3, wall: () => brick, rev: trim, D: 0.16, win: { w: 1.35, h: 1.6, sill: 0.9 }, sill: S('#d8cfbd'),
      cell: (e, k, f2) => (e.nz < -0.7 && e.n >= 6 && k === 2 ? 'solid' : 'win'), copeP: trim, roofP: C.membrane,
    });
    for (const e of info.edges) {
      if (e.inner) continue;
      // segmental stone lintels with keystones over the ground-floor windows
      for (let k = 0; k < e.n; k++) {
        if (e.nz < -0.7 && e.n >= 6 && k === 2) continue;
        const u = (k + 0.5) * e.bw, yt = 0.9 + 1.6 + 0.25;
        F.fbox(S('#d9d0be'), e.fr, u - 0.9, u + 0.9, yt, yt + 0.3, -0.06, 0.02);
        F.fbox(S('#d9d0be'), e.fr, u - 0.16, u + 0.16, yt - 0.08, yt + 0.42, -0.1, 0.02);
      }
      // the rock-faced stone chimney stack on the Armory front
      if (e.nz < -0.7 && e.n >= 6) {
        const u = 2.5 * e.bw;
        F.fbox(stone, e.fr, u - 1.25, u + 1.25, 0, 13.4, -0.55, 0.02);
        F.fbox(stone, e.fr, u - 1.4, u + 1.4, 0, 0.9, -0.7, 0.02);
        F.fbox(S('#d9d0be'), e.fr, u - 1.35, u + 1.35, 13.4, 13.6, -0.65, 0.12);
        for (const du of [-0.5, 0.5]) { const p = e.fr.P(u + du, 0, -0.2); F.cyl(B('#9a5038'), 0.2, 0.2, 0.6, p[0], 13.6, p[2], 8); }
        for (const y of [2.0, 5.3, 8.6]) { F.fq(GL, e.fr, u - 0.3, u + 0.3, y, y + 1.2, -0.56); F.fbox(S('#d9d0be'), e.fr, u - 0.42, u + 0.42, y - 0.1, y, -0.62, -0.5); }
        X.collideWall(e.fr, u - 1.4, u + 1.4, -0.7, 0, 3);
      }
    }
    X.roofFit(C.slateGr, f.outer, 10.2, { pitch: 0.58, ov: 0.6, fascia: trim, soffit: trim });
    plant(info, 5);
  });
  yield;

  // ================================================================ Chabad Center for Jewish Life and Living
  run('r8125052', (f) => {
    const parts = (f.parts && f.parts.length ? f.parts : [f]).map(p => ({ ...p, bb: X.bbox(p.outer), A: Math.abs(F.area(p.outer)) }));
    const brick = B('#8d4430'), trim = S('#ece8de');
    parts.sort((a, b) => b.A - a.A);
    parts.forEach((p, i) => {
      const small = p.A < 100, hipped = !small && i === 1;
      const info = house(p.outer, {
        H: small ? 7.0 : hipped ? 9.4 : 10.0, gf: 3.4, fh: 3.1, par: hipped ? 0 : 0.8, bay: 3.2, wall: () => brick, rev: trim, D: 0.16,
        win: { w: 1.4, h: 1.6, sill: 0.9 }, sill: S('#d9d1c0'), cell: (e, k, f2) => (small && e.nz < -0.7 && f2 === 0 ? 'wide' : 'win'),
        bands: (e, f2) => (f2 === 1 ? S('#c9bfa9') : null), copeP: trim, roofP: S('#e6e6e2'), lobby: small ? { bays: 1 } : undefined, front: small ? [0, -1] : undefined,
      });
      if (hipped) X.roofFit(C.slateGr, p.outer, 9.4, { pitch: 0.4, ov: 0.5, fascia: trim });
      else if (!small) {
        // roof terrace rail on the big block
        const r = kit.offset(F.wind(p.outer), -0.6);
        for (let j = 0; j < r.length; j++) { const a = r[j], c = r[(j + 1) % r.length]; F.beam(S('#2d2e30'), [a[0], 11.9, a[1]], [c[0], 11.9, c[1]], 0.05, 0.05); }
        for (const a of r) F.cyl(S('#2d2e30'), 0.03, 0.03, 1.1, a[0], 10.8, a[1], 6);
      }
      if (small) {
        const lf = X.lobbyFront(info, '', { p: S('#2b2c2e'), out: 1.6, y: 3.0 });
        if (lf) { const fr = lf.e.fr, u = (lf.u0 + lf.u1) / 2; F.fbox(S('#1f3550'), fr, u - 2.6, u + 2.6, 3.7, 4.6, -0.12, 0); X.text(E('#f6efd8'), fr, 'CHABAD CENTER', u, 4.25, 0.26, 0.27, -0.14); X.text(E('#f6efd8'), fr, 'FOR JEWISH LIFE', u, 3.85, 0.22, 0.23, -0.14); }
      }
      plant(info, 5);
    });
  });

  // ================================================================ Sigma Phi Delta (Third and Gregory): Tudor
  run('r8161920', (f) => {
    const q = X.frameOf(f.outer), b = q.bb, brick = B('#6c3227'), stucco = S('#efe9da'), timber = S('#3b2a20');
    const info = house(f.outer, {
      H: 6.6, gf: 3.3, fh: 3.3, bay: 3.0, wall: () => brick, rev: S('#efe9da'), D: 0.14, win: { w: 1.4, h: 1.5, sill: 0.85 }, sill: S('#cfc5b0'),
      cell: () => 'pair', copeP: B('#5e2b21'), roofP: C.membrane,
    });
    X.roofFit(C.shingDk, f.outer, 6.6, { type: 'gable', pitch: 1.0, ov: 0.35, gableP: brick, axis: 'x', fascia: timber });
    // the half-timbered front gable on Gregory and a brick cross gable on Third
    const xg0 = b.x1 - 8.2, xg1 = b.x1 - 1.6, zc = (b.z0 + b.z1) / 2;
    const rg = X.roofFit(C.shingDk, f.outer, 6.6, { type: 'gable', pitch: 1.0, ov: 0.35, gableP: stucco, axis: 'z', fascia: timber }, q, { x0: xg0, x1: xg1, z0: zc, z1: b.z1 + 0.4 });
    q.use();
    {
      const zf = b.z1 + 0.42, xm = (xg0 + xg1) / 2, ytop = rg.yR - 0.25;
      for (const x of [xg0 + 0.4, xm - 1.1, xm, xm + 1.1, xg1 - 0.4]) { const yt = 6.6 + (xg1 - xg0) / 2 - Math.abs(x - xm) - 0.2; F.box(timber, x - 0.09, x + 0.09, 6.6, Math.min(ytop, yt), zf - 0.04, zf + 0.04); }
      F.box(timber, xg0 + 0.2, xg1 - 0.2, 6.6, 6.78, zf - 0.04, zf + 0.06);
      F.box(timber, xg0 + 1.0, xg1 - 1.0, 8.0, 8.14, zf - 0.04, zf + 0.06);
      F.beam(timber, [xg0 + 0.6, 6.8, zf + 0.03], [xm - 0.15, 8.0, zf + 0.03], 0.12, 0.08); F.beam(timber, [xg1 - 0.6, 6.8, zf + 0.03], [xm + 0.15, 8.0, zf + 0.03], 0.12, 0.08);
      F.box(GL, xm - 0.7, xm + 0.7, 7.0, 7.8, zf, zf + 0.05);
    }
    q.done();
    X.roofFit(C.shingDk, f.outer, 6.6, { type: 'gable', pitch: 1.0, ov: 0.35, gableP: brick, axis: 'x', fascia: timber }, q, { x0: b.x0 - 0.4, x1: b.x0 + 4.0, z0: b.z0 + 2.5, z1: b.z1 - 2.5 });
    q.use();
    F.chimney(brick, S('#b7ab95'), b.x0 + 7.5, (b.z0 + b.z1) / 2, 1.0, 1.6, 6.0, 13.2);
    F.chimney(brick, S('#b7ab95'), b.x1 - 0.6, b.z0 + 3.0, 1.4, 0.9, 0, 12.4);
    // the rock-faced stone garden wall round the corner lawn
    const sw = B('#a99a80'), gx = b.x0 - 4.5, gz = b.z1 + 5.0;
    F.box(sw, gx - 0.25, b.x1 - 2, 0, 0.6, gz - 0.25, gz + 0.25); F.colBox(gx - 0.25, b.x1 - 2, gz - 0.25, gz + 0.25, 0.6);
    F.box(sw, gx - 0.25, gx + 0.25, 0, 0.6, b.z0 + 1, gz + 0.25); F.colBox(gx - 0.25, gx + 0.25, b.z0 + 1, gz + 0.25, 0.6);
    F.box(S('#c4b79f'), gx - 0.3, b.x1 - 2, 0.6, 0.68, gz - 0.3, gz + 0.3); F.box(S('#c4b79f'), gx - 0.3, gx + 0.3, 0.6, 0.68, b.z0 + 1, gz + 0.3);
    q.done();
    plant(info, 4.5);
  });

  // ================================================================ AEPi senior apartments: three floors over a carport
  const carSpots = [];
  yield;
  run('w513154491', (f) => {
    const q = X.frameOf(f.outer), b = q.bb, brick = B('#8e4632'), side = S('#cdc0a3'), cast = S('#d9cfba');
    const ends = (e, k) => e.n >= 3 && (k === 0 || k === e.n - 1);
    const info = X.block({
      ring: f.outer, H: 12.4, gf: 2.8, fh: 3.0, par: 0.7, bay: 3.2, edgeY0: () => 2.8, coreY0: 2.8, D: 0.14, tol: 0.25,
      wall: (e, k) => (ends(e, k) ? brick : side), rev: S('#f4f2ec'), win: { w: 1.3, h: 1.45, sill: 0.9 },
      cell: (e, k) => (e.nz > 0.7 && !ends(e, k) ? 'door' : 'win'), rail: S('#f4f2ec'), picket: true, balcD: 1.5, slab: S('#e7e3da'),
      bands: (e) => cast, copeP: cast, roofP: C.membrane, pent: false, rtu: 2, coreP: S('#a89c84'),
    });
    // the carport below: brick piers, a ceiling, a closed lobby and storage block at the back
    q.use();
    const piers = [];
    for (const x of [b.x0 + 0.3, (b.x0 + b.x1) / 2, b.x1 - 0.3]) for (const z of [b.z0 + 0.3, (b.z0 + b.z1) / 2, b.z1 - 0.3]) piers.push([x, z]);
    try { kit.uncollideFootprint('w513154491'); } catch (err) { /* keep the footprint collision */ }
    for (const [x, z] of piers) { F.box(brick, x - 0.32, x + 0.32, 0, 2.8, z - 0.32, z + 0.32); F.box(cast, x - 0.38, x + 0.38, 2.55, 2.8, z - 0.38, z + 0.38); F.colBox(x - 0.34, x + 0.34, z - 0.34, z + 0.34, 3); }
    F.flatPoly(S('#bdb8ad'), F.rr(b.x0, b.x1, b.z0, b.z1), 2.79, -1);
    F.box(brick, b.x0 + 0.2, b.x1 - 0.2, 0, 2.8, b.z0 + 0.2, b.z0 + 4.2);
    F.colBox(b.x0 + 0.2, b.x1 - 0.2, b.z0 + 0.2, b.z0 + 4.2, 3);
    for (const z of [b.z0 + 4.25]) { F.box(S('#4a3b30'), (b.x0 + b.x1) / 2 - 0.5, (b.x0 + b.x1) / 2 + 0.5, 0, 2.2, z, z + 0.05); F.box(E('#fff1c8'), b.x0 + 2, b.x0 + 2.6, 2.6, 2.7, z, z + 0.08); F.box(E('#fff1c8'), b.x1 - 2.6, b.x1 - 2, 2.6, 2.7, z, z + 0.08); }
    F.hpave(S('#5b5c5f'), b.x0, b.x1, (b.z0 + b.z1) / 2 - 1, b.z1, 0.03);
    for (const x of [b.x0 + 3.5, b.x1 - 3.5]) { const [wx, wz] = q.W(x, b.z1 - 3.4); carSpots.push({ x: wx, y: 0, z: wz, ang: Math.PI / 2 - q.phi }); }
    q.done();
    plant(info, 5, null, (x, z, e) => e.nz > 0.7);
  });

  // ================================================================ Arbor Apartments: six matching blocks
  const arbor = (id, name, faceN) => run(id, (f) => {
    const brick = B('#a4573c'), trim = S('#f2efe8');
    const isEntry = (e) => !e.inner && (faceN ? e.nz < -0.7 : e.nz > 0.7);
    const info = house(f.outer, {
      H: 9.4, gf: 3.1, fh: 3.0, bay: 2.9, wall: () => brick, rev: trim, D: 0.14, win: { w: 1.45, h: 1.4, sill: 0.95 }, sill: S('#e4dccb'),
      cell: (e, k, f2) => (isEntry(e) && k === Math.floor(e.n / 2) ? (f2 === 0 ? 'door' : 'slot') : 'win'), copeP: S('#5a3e2e'), roofP: C.membrane,
    });
    X.roofFit(C.shingBr, f.outer, 9.4, { pitch: 0.34, ov: 0.65, fascia: S('#5a3e2e'), soffit: S('#e9e3d6') });
    for (const e of info.edges) if (isEntry(e) && e.n >= 3) entryCanopy(e.fr, (Math.floor(e.n / 2) + 0.5) * e.bw, 2.75, trim, name.toUpperCase(), S('#6a4a22'));
    plant(info, 4.2);
  });
  arbor('w245487807', 'Walnut', true); arbor('w245487805', 'Pine', true); arbor('w245487806', 'Sycamore', true);
  yield;
  arbor('w245487802', 'Cedar', false); arbor('w245487803', 'Linden', false); arbor('w245487804', 'Maple', false);
  yield;

  // ================================================================ the twin brick walk-ups on John (stacked balconies)
  for (const id of ['r12324535', 'r12324536']) run(id, (f) => {
    const brick = B(id === 'r12324535' ? '#7d4230' : '#834633'), cream = S('#e1d6bd');
    const info = house(f.outer, {
      H: 9.6, gf: 3.2, fh: 3.1, bay: 3.2, minBay: 1.5, wall: (e) => (e.L < 4 ? cream : brick), rev: S('#efebe2'), D: 0.16, win: { w: 1.45, h: 1.5, sill: 0.9 }, sill: S('#d8d0bd'),
      cell: (e, k, f2) => (e.L < 4 ? 'solid' : e.nz < -0.7 && e.L > 8 && f2 > 0 && k % 2 === 1 ? 'door' : 'win'),
      rail: S('#f0efea'), picket: true, balcD: 1.3, slab: S('#cfcac0'), copeP: S('#e9e4d8'), roofP: C.membrane, front: [0, -1], lobby: { bays: 1, at: 0.5 },
    });
    X.roofFit(C.shingBr, f.outer, 9.6, { pitch: 0.42, ov: 0.6, fascia: S('#e9e4d8') });
    X.lobbyFront(info, '', { p: S('#e9e4d8'), out: 1.0, y: 2.6 });
    plant(info, 5);
  });
  yield;

  // ================================================================ 202 E John: tan panels and brick ends, V plan
  run('r8043762', (f) => {
    const parts = (f.parts && f.parts.length ? f.parts : [f]);
    parts.forEach((p) => {
      const info = house(p.outer, {
        H: 12.8, gf: 3.2, fh: 3.0, par: 0.6, bay: 3.0, wall: (e, k) => (e.n >= 4 && (k === 0 || k === e.n - 1) ? B('#94503a') : S('#d6c7a4')),
        rev: S('#5b5853'), D: 0.14, win: { w: 1.2, h: 1.3, sill: 1.0 }, cell: (e, k) => (e.n >= 4 && (k === 0 || k === e.n - 1) ? 'slot' : 'win'),
        bands: (e, f2) => (f2 === 1 ? S('#bdae8d') : null), copeP: S('#5c5a57'), roofP: S('#5d5f61'), rtu: 2, coreP: S('#b3a688'),
      });
      plant(info, 5.5);
    });
  });

  // ================================================================ the Healey pair north of The Rive
  run('w245487820', (f) => {
    const info = house(f.outer, {
      H: 9.4, gf: 3.0, fh: 3.1, bay: 3.1, wall: () => B('#b99a70'), rev: S('#efebe2'), D: 0.14, win: { w: 1.6, h: 1.3, sill: 0.95 },
      cell: (e) => (e.L < 3 ? 'solid' : 'win'), copeP: S('#d9d2c2'), mansard: { h: 1.6, inset: 1.3, p: R('#6f6863') }, roofP: R('#6f6863'), coreP: S('#9c8463'), front: [0, -1], lobby: { bays: 1 },
    });
    const lf = X.lobbyFront(info, '', { p: S('#d9d2c2'), out: 1.0, y: 2.5 });
    plant(info, 4.5);
    void lf;
  });
  yield;
  run('w908093500', (f) => {
    const brick = B('#8f4a35');
    const info = house(f.outer, {
      H: 9.6, gf: 3.1, fh: 3.1, par: 0.5, bay: 3.0, wall: () => brick, rev: S('#e6e1d5'), D: 0.14, win: { w: 1.4, h: 1.4, sill: 0.9 },
      cell: (e, k, f2) => (f2 > 0 && Math.abs(e.nz) > 0.7 && e.n >= 3 && k >= 1 && k < e.n - 1 ? 'loggia' : 'win'), logRev: S('#cdb994'), rail: S('#cdb994'),
      copeP: S('#d9d2c2'), roofP: C.membrane, front: [0, -1], lobby: { bays: 1, at: 0 },
    });
    plant(info, 4.5);
  });

  // ================================================================ University Group twins on Stoughton
  for (const [id, sideC] of [['w524534591', '#e2d9c4'], ['w524534592', '#ddd8ca']]) run(id, (f) => {
    const brick = B('#8c4532'), side = S(sideC);
    const info = house(f.outer, {
      H: 9.4, gf: 3.1, fh: 3.0, bay: 3.1, wall: (e, k, f2) => (f2 <= 1 ? brick : side), rev: S('#f6f4ee'), D: 0.12, win: { w: 1.35, h: 1.45, sill: 0.9 },
      cell: () => 'win', bands: (e, f2) => (f2 === 2 ? S('#d4cbb6') : null), copeP: S('#f2f0ea'), roofP: C.membrane, coreP: S('#7d5246'), front: [0, -1], lobby: { bays: 1 },
    });
    X.roofFit(C.shingDk, f.outer, 9.4, { type: 'gable', pitch: 0.5, ov: 0.4, gableP: side, fascia: S('#f2f0ea') });
    const lf = X.lobbyFront(info, '', { p: S('#f2f0ea'), out: 1.0, y: 2.6 });
    void lf;
    plant(info, 5);
  });

  // ================================================================ shops on Green Street and Sixth Street
  // Ron's Campus Locksmith, G&R and Rkooa Hair Design: one red-brown brick strip
  for (const [id, H] of [['w304023320', 5.2], ['w304025086', 5.0]]) run(id, (f) => {
    const info = X.block({
      ring: f.outer, H, gf: H, fh: H, par: 0.7, bay: 3.4, wall: () => B('#8f5640'), rev: S('#2f2f30'), D: 0.2, win: { w: 1.4, h: 1.6 },
      cell: () => 'solid', ground: (e) => (e.nz > 0.7 ? 'retail' : 'units'), baseP: B('#6b3d2c'), copeP: S('#cfc3a9'), roofP: C.membrane, pent: false, rtu: 1, shopFrame: S('#2c2a28'), shopGlass: RICH ? null : E('#66747b'), shopGlow: E('#f0dcb4'),
    });
    for (const e of info.edges) if (e.nz > 0.7) F.fbox(B('#74432f'), e.fr, -0.02, e.L + 0.02, 3.55, 3.7, -0.05, 0.02);
    if (id === 'w304023320') {
      X.shopDoor(info, -396.2, -334.3, "RON'S CAMPUS LOCKSMITH", S('#f4f2ec'), null, { textP: S('#a01e1e'), half: 2.6, glassP: RICH ? null : E('#6f7d83'), recess: true });
      X.shopDoor(info, -390.8, -334.3, 'G&R', S('#e7c642'), null, { textP: S('#7a1d16'), half: 1.4, glassP: RICH ? null : E('#6f7d83'), recess: true });
    } else X.shopDoor(info, -385.5, -334.4, 'RKOOA HAIR DESIGN', S('#f4f2ec'), null, { textP: S('#3a3a3c'), half: 2.4, glassP: RICH ? null : E('#6f7d83'), recess: true });
  });
  // the two-storey building between Walgreens and Sakayana
  run('w1548937038', (f) => {
    const xs = f.outer.map(p => p[0]), xa = Math.min(...xs), xb = Math.max(...xs);
    const party = (e) => !e.inner && Math.abs(e.nx) > 0.7;   // Walgreens to the east, its neighbour to the west
    const info = X.block({
      ring: f.outer, H: 7.4, gf: 3.9, fh: 3.1, par: 0.6, bay: 3.4, wall: (e, k, f2) => (f2 === 0 && e.nz < -0.7 ? S('#2f3134') : S('#cfcfca')),
      rev: S('#2a2b2d'), D: 0.18, win: { w: 1.4, h: 1.6 }, cell: (e) => (party(e) ? 'solid' : 'win'),
      ground: (e) => (e.nz < -0.7 ? 'retail' : 'units'), baseP: S('#2a2b2d'), copeP: S('#e3e3df'), roofP: C.membrane, pent: false, rtu: 1, shopFrame: S('#1d1e20'),
    });
    for (const e of info.edges) if (e.nz < -0.7) { F.fbox(S('#26272a'), e.fr, -0.02, e.L + 0.02, 3.3, 3.9, -0.12, 0.02); F.fbox(S('#e3e3df'), e.fr, -0.05, e.L + 0.05, 3.9, 4.05, -0.1, 0.02); }
    void xa; void xb;
  });
  // NYC Halal Bros: a one-storey corner restaurant with a red fascia and its pole sign
  run('w207763145', (f) => {
    const info = X.block({
      ring: f.outer, H: 5.0, gf: 5.0, fh: 5.0, par: 0.6, bay: 3.3, wall: () => B('#c09a6b'), rev: S('#2a2b2d'), D: 0.2, win: { w: 1.6, h: 1.8, sill: 0.8 },
      cell: () => 'win', ground: (e) => (e.nz < -0.7 || e.nx < -0.7 ? 'retail' : 'units'), baseP: B('#8e6c4a'), copeP: S('#b3261e'), roofP: C.membrane, pent: false, rtu: 1,
    });
    for (const e of info.edges) if (e.nz < -0.7 || e.nx < -0.7) F.fbox(S('#b3261e'), e.fr, -0.05, e.L + 0.05, 3.75, 4.5, -0.14, 0.02);
    X.shopDoor(info, -677.4, -293.9, 'NYC HALAL BROS', S('#b3261e'), null, { yb: 3.8, half: 3.0 });
    const bb = X.bbox(f.outer), px = bb.x0 - 1.4, pz = bb.z0 - 1.6;
    F.cyl(S('#3b3c3e'), 0.12, 0.12, 5.2, px, 0, pz, 8); kit.collideCircle(px, pz, 0.2, 5);
    F.box(S('#b3261e'), px - 0.9, px + 0.9, 5.0, 6.8, pz - 0.18, pz + 0.18);
    for (const s of [-1, 1]) X.text(E('#ffffff'), F.frame(px, pz + 0.19 * s, 0, s), 'NYC', 0, 5.65, 0.5, 0.5, -0.01);
  });
  // Red Hair: a cream stone-faced front with an oriel over the shop, brick sides
  run('w229944486', (f) => {
    const info = X.block({
      ring: f.outer, H: 8.6, gf: 4.0, fh: 3.6, par: 0.8, bay: 3.0, minBay: 1.5,
      wall: (e) => (e.nx > 0.7 ? S('#dcd2bd') : B('#8a5a40')), rev: S('#efe9dc'), D: 0.2, win: { w: 1.5, h: 1.8, sill: 0.8 },
      cell: (e, k, f2) => (e.nx > 0.7 ? (f2 > 0 ? 'oriel' : 'win') : Math.abs(e.nz) > 0.7 ? 'solid' : 'win'), oriel: S('#efe9dc'),
      ground: (e) => (e.nx > 0.7 ? 'retail' : 'units'), baseP: S('#b9ad94'), copeP: S('#efe9dc'), roofP: C.membrane, pent: false, rtu: 1, bayFn: (e) => (e.nx > 0.7 ? 6.2 : 3.0),
    });
    for (const e of info.edges) if (e.nx > 0.7) { F.fbox(S('#efe9dc'), e.fr, -0.2, e.L + 0.2, info.wallTop - 0.55, info.wallTop - 0.1, -0.35, 0.02); F.fbox(S('#cfc4ab'), e.fr, -0.1, e.L + 0.1, 3.9, 4.1, -0.12, 0.02); }
    X.shopDoor(info, -281.4, -225.1, 'RED HAIR', S('#7a1f2a'), null, { half: 2.4, yb: 3.2 });
  });
  // Hunny's Smoke Shop & More (no photo of the building): a small brick shop facing Sixth
  run('w851396902', (f) => {
    const info = X.block({
      ring: f.outer, H: 4.0, gf: 4.0, fh: 4.0, par: 0.5, bay: 3.0, wall: () => B('#7d5a44'), rev: S('#d9d1c0'), D: 0.2, win: { w: 1.3, h: 1.1, sill: 1.7 },
      cell: (e) => (e.nx > 0.7 ? 'win' : 'solid'), ground: (e) => (e.nx < -0.7 ? 'retail' : 'units'), baseP: B('#5e4333'), copeP: S('#c9c0ae'), roofP: C.membrane, pent: false, rtu: 1,
    });
    X.shopDoor(info, -261.0, -231.8, "HUNNY'S SMOKE SHOP", S('#2a2a2c'), null, { half: 3.6, yb: 2.9, textP: E('#ffc861') });
  });
  yield;

  // ---------------------------------------------------------------- cars in the surface lots that serve these buildings
  try {
    const mine = [];
    for (const id of [...BIG, ...GREEK, ...ARBOR, ...OTHER]) { const f = fp(id); if (f && f.cx < -700) mine.push(X.bbox(f.outer)); }
    const near = (x, z, m) => mine.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
    const blds = [];
    for (const bd of kit.world.b || []) { const o = bd[0]; if (o && o.length >= 2) { const x = o[0] / 10, z = o[1] / 10; if (x > -900 && x < -640 && z > -720 && z < 400) blds.push(decodeRing(o)); } }
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const inRing = (r, x, z) => X.inside(r, x, z);
    const edgeDist = (r, x, z) => { let d = 1e9; for (let i = 0; i < r.length; i++) d = Math.min(d, segD(x, z, r[i], r[(i + 1) % r.length])); return d; };
    let n = 0;
    for (const [cls, oFlat, holes] of kit.world.areas || []) {
      if (cls !== 'parking' || n > 70) continue;
      const r = decodeRing(oFlat), bb = X.bbox(r), cx = (bb.x0 + bb.x1) / 2, cz = (bb.z0 + bb.z1) / 2, A = Math.abs(F.area(r));
      if (cx > -700 || A > 4000 || A < 60 || !near(cx, cz, 14)) continue;
      const hs = (holes || []).map(decodeRing);
      const phi = X.phiRing(r), c = Math.cos(phi), s = Math.sin(phi);
      const W = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, z] of r) { const dx = x - cx, dz = z - cz, u = dx * c - dz * s, v = dx * s + dz * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      // stall rows: one along each long side, double rows in between, 6.5 m aisles
      const rows = []; for (let v = v0 + 2.7; v < v1 - 2.0; ) { rows.push([v, 1]); const v2 = v + 5.4 + 6.5; if (v2 < v1 - 2.0) { rows.push([v2, -1]); } v = v2 + 5.4; }
      let ri = 0;
      for (const [v, dir] of rows) {
        ri++;
        for (let u = u0 + 1.6; u < u1 - 1.4; u += 2.7) {
          const [x, z] = W(u, v);
          if (X.h(Math.round(x * 3), Math.round(z * 3), 77) > 0.62) continue;
          if (!inRing(r, x, z) || hs.some(h => inRing(h, x, z)) || edgeDist(r, x, z) < 1.3) continue;
          const corners = [W(u - 1.0, v - 2.3), W(u + 1.0, v - 2.3), W(u + 1.0, v + 2.3), W(u - 1.0, v + 2.3)];
          if (corners.some(([px, pz]) => !inRing(r, px, pz))) continue;
          if (blds.some(b2 => inRing(b2, x, z) || edgeDist(b2, x, z) < 1.2)) continue;
          if (!roadClear(x, z, 1.3, 2)) continue;
          carSpots.push({ x, y: 0, z, ang: Math.atan2(-c * 0 + (dir > 0 ? 1 : -1) * c, (dir > 0 ? 1 : -1) * s) }); n++;
          if (n > 70) break;
        }
      }
      void ri;
    }
  } catch (err) { console.warn('green-street-edge lots', err); }
  yield;

  // ---------------------------------------------------------------- Scott Park
  let park = null;
  try { F.site(0, 0, 0); park = yield* scottPark(F, kit, roadClear); } catch (err) { console.warn('green-street-edge scott park', err); }
  yield;

  // ---------------------------------------------------------------- output
  const emis = X.finishEmis();
  F.site(0, 0, 0);
  yield;
  const group = yield* F.finishSteps();
  yield;
  group.name = 'green-street-edge';
  if (emis) group.add(emis);
  if (park) group.add(park);
  const cars = carSpots.length ? parkedCars(kit, carSpots, { seed: 211 }) : null;
  if (cars) group.add(cars.mesh);
  return { object: group, update: emis ? () => emis.userData.night() : undefined };
}

// ================================================================================== Scott Park
// Champaign Park District's park between Springfield Avenue, Sixth, Healey (Daniel) and Fifth, rebuilt with the Boneyard
// Creek project around 2010 (Daily Illini 2009, chambanamoms 2010: playground, walking paths, basketball, a shelter, the
// creek's planted banks). The map gives the lawn, the creek, the concrete paths, the play area and the court; the
// rest is from the Esri satellite view (leaf-off): shade trees along the Sixth Street side and over the lawns, bare
// trees and prairie down the creek's planted corridor, a footbridge where the path crosses the creek (OSM bridge
// 908093509), a full basketball court in pale concrete with its lines, a small brown-roofed shelter at the end of the
// spur north of the play area, and play structures on the mulch. Benches along the paths are inferred (none mapped).
// Court surface and lines are a ground decal (one draw call); everything else shares the facade kit's buckets and
// the tree instancing.
// (a generator, like the build: it pauses between its parts)
function* scottPark(F, kit, roadClear) {
  const { P } = F;
  const W = kit.world;
  const inPoly = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const ringOf = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const water = [], play = [];
  for (const a of W.areas || []) {
    const r = ringOf(a[1]); if (!r.some(([x, z]) => x > -835 && x < -704 && z > -582 && z < -458)) continue;
    if (a[0] === 'water') water.push(r); else if (a[0] === 'playground') play.push(r);
  }
  yield;
  const wet = (x, z, m = 0) => water.some(r => inPoly(x, z, r) || (m > 0 && [[m, 0], [-m, 0], [0, m], [0, -m]].some(([dx, dz]) => inPoly(x + dx, z + dz, r))));
  const free = (x, z, m) => roadClear(x, z, m) && !wet(x, z, 1.0) && !play.some(r => inPoly(x, z, r)) && !(x > -784 && x < -760 && z > -562.5 && z < -549.5);
  // ---- trees: shade trees on the Sixth Street side and the lawns, bare ones down the creek corridor (satellite,
  //      2 m west of the imagery's offset)
  const TREES = [
    [-745.0, -574.7, 9, 'conifer'], [-735.4, -574.7, 6, 'orn'], [-776.8, -575.3, 9, 'maple'], [-786.4, -568.0, 8, 'orn'], [-820.0, -574.0, 8, 'locust'],
    [-804.6, -563.4, 7, 'orn'], [-725.2, -578.0, 15, 'oak'], [-719.6, -568.5, 14, 'maple'], [-709.8, -556.0, 13, 'elm'], [-716.0, -538.8, 14, 'oak'],
    [-727.5, -537.8, 12, 'maple'], [-739.5, -535.5, 8, 'conifer'], [-719.6, -526.5, 15, 'oak'], [-726.4, -521.0, 13, 'maple'], [-711.6, -517.4, 14, 'elm'],
    [-726.4, -499.3, 16, 'oak'], [-736.6, -495.9, 15, 'elm'], [-717.3, -490.2, 14, 'maple'], [-716.2, -477.8, 13, 'locust'], [-745.6, -508.4, 14, 'oak'],
    [-746.8, -524.2, 13, 'locust'], [-769.4, -533.3, 11, 'maple'], [-765.0, -512.0, 10, 'locust'], [-777.4, -502.7, 9, 'orn'],
    [-825.0, -526.5, 12, 'locust'], [-813.7, -531.0, 11, 'elm'], [-808.0, -508.4, 12, 'locust'], [-812.5, -493.6, 13, 'elm'], [-825.0, -490.2, 12, 'maple'],
    [-798.9, -482.3, 11, 'locust'], [-788.7, -477.8, 12, 'elm'], [-760.4, -475.0, 11, 'locust'],
  ];
  let nT = 0;
  for (const [x, z, h, k] of TREES) if (free(x, z, 1.4)) { kit.tree(x, 0, z, h, k); nT++; }
  yield;
  // ---- prairie down both banks of the creek: tall grasses and forbs in straw, olive and rust, clumped
  const tints = [[1.25, 1.1, 0.62], [1.05, 1.0, 0.6], [0.95, 1.05, 0.7], [1.3, 0.92, 0.6], [1.15, 1.12, 0.75]];
  let nS = 0, k = 0;
  for (const r of water) {
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let s = 0.8; s < L; s += 3.2) {
        for (const off of [1.8, 4.2]) {
          k++;
          const j = ((k * 2654435761) >>> 0) / 4294967296, x0 = ax + (bx - ax) * s / L, z0 = az + (bz - az) * s / L;
          for (const sg of [1, -1]) {
            const x = x0 + nx * off * sg + (j - 0.5) * 1.2, z = z0 + nz * off * sg + (((k * 40503) % 97) / 97 - 0.5) * 1.2;
            if (wet(x, z, 0.6) || !roadClear(x, z, 1.0)) continue;
            kit.shrub(x, 0, z, 0.8 + j * 0.7, 1.3, tints[(k + (sg > 0 ? 0 : 2)) % tints.length]); nS++;
          }
        }
      }
      yield;
    }
  }
  // ---- the footbridge over the creek: a concrete deck on two abutments with steel rails
  {
    const a = [-803.9, -516.4], b = [-787.0, -519.9], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const ang = Math.atan2(uz, ux), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    const deck = P('stone', '#b7b2a8'), rail = P('stone', '#3a3f44'), abut = P('stone', '#a29d93');
    F.boxr(deck, cx, cz, L - 1.0, 3.0, 0.12, 0.34, -ang);
    for (const t of [-L / 2 + 0.9, L / 2 - 0.9]) F.boxr(abut, cx + ux * t, cz + uz * t, 1.6, 3.4, -0.3, 0.36, -ang);
    for (const sd of [-1.45, 1.45]) {
      const ox = -uz * sd, oz = ux * sd, p0 = [a[0] + ux * 0.8 + ox, a[1] + uz * 0.8 + oz], p1 = [b[0] - ux * 0.8 + ox, b[1] - uz * 0.8 + oz];
      F.beam(rail, [p0[0], 1.36, p0[1]], [p1[0], 1.36, p1[1]], 0.06, 0.06);
      F.beam(rail, [p0[0], 0.8, p0[1]], [p1[0], 0.8, p1[1]], 0.04, 0.04);
      for (let t = 0; t <= 1.0001; t += 1 / 6) { const x = p0[0] + (p1[0] - p0[0]) * t, z = p0[1] + (p1[1] - p0[1]) * t; F.cyl(rail, 0.04, 0.04, 1.06, x, 0.32, z, 6); }
      kit.collideBox((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, L - 1.6, 0.12, ang, 1.4);
    }
  }
  // ---- the shelter: four posts, a brown hipped roof, a picnic table under it (end of the spur north of the play area)
  {
    const cx = -733.4, cz = -530.6, hx = 2.75, hz = 2.4, post = P('stone', '#5a4636'), roofP = P('roof', '#6b4a35'), wood = P('stone', '#8a6a4c');
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { F.box(post, cx + sx * (hx - 0.3) - 0.1, cx + sx * (hx - 0.3) + 0.1, 0, 2.6, cz + sz * (hz - 0.3) - 0.1, cz + sz * (hz - 0.3) + 0.1); kit.collideCircle(cx + sx * (hx - 0.3), cz + sz * (hz - 0.3), 0.15, 2.6); }
    F.box(P('stone', '#4b3a2c'), cx - hx + 0.2, cx + hx - 0.2, 2.5, 2.7, cz - hz + 0.2, cz + hz - 0.2);
    const y0 = 2.7, y1 = 3.9, rx = hx + 0.3, rz = hz + 0.3, r = 0.9;
    F.quad(roofP, [cx - rx, y0, cz - rz], [cx + rx, y0, cz - rz], [cx + r, y1, cz], [cx - r, y1, cz], [0, 1, -1]);
    F.quad(roofP, [cx + rx, y0, cz + rz], [cx - rx, y0, cz + rz], [cx - r, y1, cz], [cx + r, y1, cz], [0, 1, 1]);
    F.tri(roofP, [cx - rx, y0, cz + rz], [cx - rx, y0, cz - rz], [cx - r, y1, cz], [-1, 1, 0]);
    F.tri(roofP, [cx + rx, y0, cz - rz], [cx + rx, y0, cz + rz], [cx + r, y1, cz], [1, 1, 0]);
    F.hpave(P('stone', '#b9b4aa'), cx - hx, cx + hx, cz - hz, cz + hz, 0.06);
    F.box(wood, cx - 1.0, cx + 1.0, 0.72, 0.78, cz - 0.4, cz + 0.4);
    for (const sz of [-0.75, 0.75]) F.box(wood, cx - 1.0, cx + 1.0, 0.42, 0.47, cz + sz - 0.14, cz + sz + 0.14);
    for (const sx of [-0.8, 0.8]) F.box(wood, cx + sx - 0.05, cx + sx + 0.05, 0, 0.72, cz - 0.08, cz + 0.08);
    kit.collideBox(cx, cz, 2.0, 1.8, 0, 0.8);
  }
  // ---- play structures and benches (play-yard kit; the play area's mulch is the map's own)
  const D = makeDecals(kit);
  playYard(F, kit, D, {
    items: [
      { k: 'tower', x: -741.6, z: -548.6, r: 0.1 }, { k: 'tower', x: -730.8, z: -551.6, r: 0.15 }, { k: 'swing', x: -724.5, z: -544.2, r: 0 },
      { k: 'swing', x: -723.9, z: -554.8, r: 0 }, { k: 'spring', x: -740.0, z: -544.0, r: 0.4, c: 'red' }, { k: 'spring', x: -721.9, z: -551.2, r: 1.0, c: 'yel' },
      // benches by the play area, the court and along the paths, facing the path
      // (nothing east of x -720: that is a landmark cell edge, and a piece across it would be one more draw call)
      { k: 'bench', x: -746.0, z: -539.5, r: 0.35 }, { k: 'bench', x: -721.6, z: -540.4, r: 0 }, { k: 'bench', x: -772.0, z: -548.6, r: 0 },
      { k: 'bench', x: -762.0, z: -523.6, r: 0.2 }, { k: 'bench', x: -750.0, z: -489.2, r: 0.1 }, { k: 'bench', x: -805.6, z: -514.0, r: -0.2 },
      { k: 'bench', x: -812.0, z: -562.6, r: 0.6 }, { k: 'bench', x: -776.8, z: -532.0, r: 1.2 },
    ],
  });
  yield;
  F.site(0, 0, 0);
  // ---- the court: pale concrete with white lines, a hoop at each end
  {
    const x0 = -782.9, x1 = -761.8, z0 = -561.2, z1 = -550.7, cz = (z0 + z1) / 2, cx = (x0 + x1) / 2, y = 0.05, lw = 0.08, LC = '#ecece6';
    D.poly('#b4b0a6', [[x0 - 0.6, z0 - 0.6], [x1 + 0.6, z0 - 0.6], [x1 + 0.6, z1 + 0.6], [x0 - 0.6, z1 + 0.6]], y - 0.004, [], 3);
    const box = (ax, az, bx, bz) => { D.line(LC, [ax, az], [bx, az], lw, y); D.line(LC, [bx, az], [bx, bz], lw, y); D.line(LC, [bx, bz], [ax, bz], lw, y); D.line(LC, [ax, bz], [ax, az], lw, y); };
    box(x0, z0, x1, z1);
    D.line(LC, [cx, z0], [cx, z1], lw, y);
    const arc = (ox, oz, r, a0, a1, n = 20) => { for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; D.line(LC, [ox + Math.cos(t0) * r, oz + Math.sin(t0) * r], [ox + Math.cos(t1) * r, oz + Math.sin(t1) * r], lw, y); } };
    arc(cx, cz, 1.8, 0, Math.PI * 2, 28);
    for (const [ex, dir] of [[x0, 1], [x1, -1]]) {
      const ft = ex + dir * 5.8;
      box(Math.min(ex, ft), cz - 2.45, Math.max(ex, ft), cz + 2.45);
      arc(ft, cz, 1.8, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5, 14);
      // the hoop: a steel post outside the end line, an arm, a white backboard and an orange rim
      const pole = P('stone', '#3b4046'), bb = P('stone', '#f2f2ee'), rim = P('stone', '#d0602a'), px = ex - dir * 0.9;
      F.cyl(pole, 0.07, 0.08, 3.3, px, 0, cz, 8);
      F.beam(pole, [px, 3.1, cz], [ex + dir * 0.35, 3.1, cz], 0.08, 0.08);
      F.box(bb, ex + dir * 0.35 - 0.02, ex + dir * 0.35 + 0.02, 2.75, 3.8, cz - 0.9, cz + 0.9);
      const hx = ex + dir * 0.6;
      for (let i = 0; i < 10; i++) { const t0 = i / 10 * Math.PI * 2, t1 = (i + 1) / 10 * Math.PI * 2; F.beam(rim, [hx + Math.cos(t0) * 0.23, 3.05, cz + Math.sin(t0) * 0.23], [hx + Math.cos(t1) * 0.23, 3.05, cz + Math.sin(t1) * 0.23], 0.025, 0.025); }
      kit.collideCircle(px, cz, 0.12, 3.3);
    }
  }
  const mesh = D.mesh('scott-park-court');
  if (typeof window !== 'undefined' && /[?&]debug/.test(window.location.search)) window.__scott = { trees: nT, prairie: nS, decalTris: D.tris };
  return mesh;
}
