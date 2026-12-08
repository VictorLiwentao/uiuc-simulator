// Business Instructional Facility (Gies College of Business; Pelli Clarke Pelli, 2008), Sixth Street at Gregory Drive.
//
// Local frame: door 0 is the Gregory Drive (north) entrance, so +z runs south into the building and +x is east.
// The building is a U of three four-storey bars round a garden court: the Commons (a four-storey glass atrium) sits
// between the west and east bars and looks south over the court; the oval Deloitte Auditorium is at the south-west.
//
//   ground: north concourse, the Commons (cascading grand stair, cafe, the bar-chart sculpture), Business Career
//           Services with interview rooms (west), a tiered case classroom and the Market Information Lab (east), the
//           Sixth Street hall with a small career fair, the auditorium foyer and the Deloitte Auditorium
//   2 - 3:  galleries round the atrium, two bridges across it, study rooms behind glass
//   4:      the clerestory lounge under the big north eave, and (hidden) the Dean's suite
//
// Things to do: a ticker of made-up campus stocks that react to what you do, paper trading, the opening bell, a mock
// interview (a confidence meter), a pitch in the auditorium (pace your slides), a 45-second case competition, the
// business-casual mirror and dispenser, the cafe, the lift, and the Dean's List card (do three business things).
import * as THREE from 'three';
import { U } from '../env.js';

export const meta = {
  id: 'bif', name: 'Business Instructional Facility', osm: 'w1112153050',
  doors: [
    { at: [-319, 371.9], n: [0, -1], half: 1.7 },                                                          // Gregory Drive (main)
    { at: [-279.8, 416], n: [1, 0], half: 1.6, label: 'Enter the Business Instructional Facility (Sixth Street)', local: [37.3, 44.0, -Math.PI / 2] },
    { at: [-318.7, 406.5], n: [0, 1], half: 1.7, label: 'Enter the Business Instructional Facility (Courtyard)', local: [0.3, 32.9, Math.PI] },
  ],
};

const H = 4.3, LV = [0, 4.3, 8.6, 12.9], RY = 17.2, CH = H - 0.37;
const XW = -38.4, XE = 39.0, AX0 = -18, AX1 = 18.6, AZ0 = 11, AZ1 = 34.6, GW = -22, GE = 22.6, GN = 7;
const NAVY = '#13294b', ORANGE = '#ff5f05', WOODC = '#b98a5e', WALLC = '#ece6da', DARK = '#2b2d30';
const AUD = [[-36, 52], [-35.8, 57.9], [-38.7, 61.9], [-41.2, 69.7], [-41, 78.7], [-39.2, 82.7], [-34.2, 85.7], [-29.7, 86.1], [-27.4, 85.4], [-22.8, 81.1], [-20, 76], [-17.8, 66.7], [-18, 62.7], [-20, 60.9], [-20.2, 52]];
const DEEDS = ['bif.bell', 'bif.trade', 'bif.interview', 'bif.pitch', 'bif.case', 'bif.coffee', 'bif.mirror'];
const pip = (x, z, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, az] = R[i], [bx, bz] = R[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };

export function build(ik, ctx) {
  ik.ambient = { sky: '#fff8ee', ground: '#807362', k: 0.86, env: 0.34 };
  ik.keyK = 0.3;
  const F = ctx.flags || {}, TZ = { preset: 'terrazzo', rough: 1 };
  let skyMat = null, skyLid = null, clock = 0; const skySide = [];
  for (let i = 0; i < 4; i++) F['spot:bif-sheet' + i] = false;

  // ------------------------------------------------------------------------------------------ small helpers
  const toast = (g, a, b, ms = 4200) => g.hud.toast(a, b, ms);
  const sfx = (g, fn) => { try { const a = g.acts && g.acts.audio; if (a) fn(a); } catch { /* silent */ } };
  const once = (g, I, flag, n, why) => { if (I.flags[flag]) return false; I.setFlag(flag, true); try { g.fun.award(n, why); } catch { /* no points */ } deedCheck(g, I); return true; };
  const deeds = (I) => DEEDS.filter(k => I.flags[k]).length;
  const deedCheck = (g, I) => { if (deeds(I) >= 3 && !I.flags['bif.card']) { I.setFlag('bif.card', true); setTimeout(() => toast(g, "Dean's List card", "Three business things done. A gold card slides out of your pocket: it opens a door on the fourth floor.", 6000), 2600); sfx(g, a => a.success()); } };
  const sign = (s, x, y, z, ry, w = 1.7, h = 0.3, o = {}) => ik.text(s, x, y, z, { w, h, ry, bg: o.bg || NAVY, fg: o.fg || '#ffffff', px: 128, ...o });
  const dyn = (x, y, z, w, h, ry, cw = 512, ch = 288, k = 1.25) => {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k) }));
    me.position.set(x, y, z); me.rotation.y = ry; me.name = 'screen:dyn'; ik.root.add(me); ik.textMeshes.push(me);
    return { g, tex, W: cw, H: ch, me };
  };
  const wrap = (g, s, x, y, maxW, lh) => { let line = ''; for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) g.fillText(line, x, y); return y + lh; };
  const npc = (x, z, o, tag) => { ik.npc(x, z, o); const d = ik.npcs[ik.npcs.length - 1]; if (tag) d.tag = tag; return d; };
  const panels = (x0, z0, x1, z1, y, sx = 4, sz = 4) => { for (let x = x0 + sx / 2; x < x1; x += sx) for (let z = z0 + sz / 2; z < z1; z += sz) ik.lightPanel(x, y - 0.01, z, 1.2, 0.6); };
  // an outer wall with the building's regular punched windows, one band per storey
  const ROWS = [[1.0, 3.5], [1.0, 3.6], [1.0, 3.6], [1.2, 3.5]];
  const outer = (x0, z0, x1, z1, o = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0), bay = 3.35, n = Math.max(1, Math.floor((L - 1.2) / bay)), m = (L - n * bay) / 2;
    for (let k = o.k0 ?? 0; k <= (o.k1 ?? 3); k++) {
      const drs = (k === 0 && o.doors) || [], ops = [];
      for (let i = 0; i < n && !(o.plain && o.plain(k)); i++) { const a = m + bay * (i + 0.5) - 0.75; if (drs.some(d => a < d.at + d.w + 0.4 && a + 1.5 > d.at - 0.4)) continue; ops.push({ at: a, w: 1.5, y0: LV[k] + ROWS[k][0], y1: LV[k] + ROWS[k][1] }); }
      for (const d of drs) ops.push({ at: d.at, w: d.w, y0: 0, y1: d.h || 2.7 });
      ik.wall('plaster', x0, z0, x1, z1, LV[k], k === 3 ? RY : LV[k + 1], { thick: 0.3, openings: ops, color: WALLC, window: 'window' });
    }
  };
  // a way out through an opening already left in a wall at (x, z); (nx, nz) points outside
  const sideExit = (x, z, nx, nz, w, h, door, sky = true) => {
    const tx = -nz, tz = nx, P = (a, o, y) => [x + tx * a + nx * o, y, z + tz * a + nz * o];
    const B = (m, a0, a1, o0, o1, y0, y1, c) => { const p = P(a0, o0, y0), q = P(a1, o1, y1); ik.box(m, p[0], p[1], p[2], q[0], q[1], q[2], { color: c }); };
    if (sky) ik.quad('window', P(-w / 2 - 0.2, 0.8, 0), P(w / 2 + 0.2, 0.8, 0), P(w / 2 + 0.2, 0.8, h + 0.2), P(-w / 2 - 0.2, 0.8, h + 0.2));
    B('metal', -w / 2 - 0.08, -w / 2, -0.18, 0.2, 0, h + 0.1, DARK); B('metal', w / 2, w / 2 + 0.08, -0.18, 0.2, 0, h + 0.1, DARK); B('metal', -w / 2 - 0.08, w / 2 + 0.08, -0.18, 0.2, h, h + 0.12, DARK);
    B('concrete', -w / 2 - 0.2, w / 2 + 0.2, -0.15, 0.8, -0.05, 0, '#8d8a84'); B('matte', -w / 2 + 0.1, w / 2 - 0.1, -1.3, -0.2, 0, 0.012, '#2a2b2e');
    ik.floorZone([P(-w / 2, -0.3, 0), P(w / 2, -0.3, 0), P(w / 2, 0.85, 0), P(-w / 2, 0.85, 0)].map(p => [p[0], p[2]]), 0);
    const s0 = P(-w / 2 - 0.5, 0.7, 0), s1 = P(w / 2 + 0.5, 1.4, 0);
    ik.solidBox(Math.min(s0[0], s1[0]), Math.min(s0[2], s1[2]), Math.max(s0[0], s1[0]), Math.max(s0[2], s1[2]), 0, 3);
    ik.exit(x + nx * 0.2, z + nz * 0.2, { r: Math.max(0.9, w * 0.5), door });
  };

  // ============================================================================================ SHELL
  // ---- ground floors
  ik.floor(TZ, GW, 0, GE, AZ1, 0, { color: '#dcd5c8' });                                             // concourse, the Commons, the side aisles
  ik.floor('carpet', XW, 11.4, GW, 40, 0, { color: '#6d7f95' });                       // Business Career Services
  ik.floor(TZ, GW, AZ1, AX0, 40, 0, { color: '#dcd5c8' }); ik.floor({ preset: 'terrazzo2', rough: 1 }, XW, 40, AX0, 52, 0, { color: '#d8d2c6' }); // west corridor, auditorium foyer
  ik.floor('carpet', GE, 26.8, XE, 40.8, 0, { color: '#3d4a5e' });                     // Market Information Lab
  ik.floor('oak', GE, 11.4, XE, 17.2, 0);                                              // case classroom, front
  ik.floor(TZ, AX1, AZ1, GE, 41, 0, { color: '#dcd5c8' }); ik.floor(TZ, AX1, 40.8, XE, 48, 0, { color: '#dcd5c8' }); // east corridor, Sixth Street hall
  ik.ceiling('ceiling', XW, AZ1 + 0.3, AX0, 52, H - 0.35); ik.ceiling('ceiling', AX1, AZ1 + 0.3, XE, 48.2, H - 0.35);
  panels(GW, 0.5, GE, AZ0, CH, 6, 3.5); panels(GW, AZ0, AX0, 40, CH, 4, 6); panels(AX1, AZ0, GE, 41, CH, 4, 6);
  // ---- outer walls
  outer(XW, -0.15, XE, -0.15, { doors: [{ at: -1.5 - XW, w: 3, h: 2.7 }], plain: (k) => k === 3 });
  outer(XW, 52, XW, -0.3);
  outer(XE, -0.3, XE, 48.2, { doors: [{ at: 44.0 - 1.4 + 0.3, w: 2.8, h: 2.7 }] });
  ik.entrance({ w: 3, h: 2.7, thick: 0.3 });
  sideExit(XE, 44.0, 1, 0, 2.8, 2.7, 1);
  ik.ceiling('ceiling', XW, 0, XE, 35.2, RY, { color: '#f4efe6' });
  // ---- upper floor slabs (each is also the ceiling below), room walls and balustrades
  const ROOMS = [['2001  Classroom', '2007  Classroom', '2041  Classroom', '2043  Team Room'], ['3009  Faculty Offices', '3015  Seminar Room', '3041  Faculty Offices', '3030  Illinois MakerLab'], ['4001  Doctoral Offices', '4009  Seminar Room', '4041  Conference Room', '4043  Faculty Lounge']];
  const gaps = { n: [null, [-6, -3.5], [5.5, 8], [17, AX1]], side: [null, [27, 29.4], [20, 22.4], null] };
  const railRun = (x0, z0, x1, z1, y, gap) => {       // a balustrade along x or z with one gap (in the running coordinate)
    const alongX = Math.abs(z1 - z0) < 1e-6, a = alongX ? x0 : z0, b = alongX ? x1 : z1;
    const run = (p, q) => { if (q - p < 0.2) return; if (alongX) ik.railing(p, z0, q, z0, y); else ik.railing(x0, p, x0, q, y); };
    if (!gap) run(a, b); else { run(a, gap[0]); run(gap[1], b); }
  };
  for (let k = 1; k <= 3; k++) {
    const y = LV[k], S = { thick: 0.35, under: 'ceiling' };
    ik.floor('carpet', XW, 0, XE, GN, y, { ...S, color: '#8a8f99' });
    ik.floor('oak', GW, GN, GE, AZ0, y, S);
    ik.floor('oak', GW, AZ0, AX0, AZ1 + 0.3, y, S); ik.floor('oak', AX1, AZ0, GE, AZ1 + 0.3, y, S);
    ik.floor('carpet', XW, GN, GW, 35.2, y, { ...S, color: '#8a8f99' }); ik.floor('carpet', GE, GN, XE, 35.2, y, { ...S, color: '#8a8f99' });
    // wood fascia on the slab edges facing the atrium
    ik.box('wood', AX0, y - 0.6, AZ0 - 0.06, AX1, y + 0.02, AZ0 + 0.06, { color: WOODC });
    ik.box('wood', AX0 - 0.06, y - 0.6, AZ0, AX0 + 0.06, y + 0.02, AZ1, { color: WOODC }); ik.box('wood', AX1 - 0.06, y - 0.6, AZ0, AX1 + 0.06, y + 0.02, AZ1, { color: WOODC });
    const top = k === 3 ? RY : LV[k + 1];
    // bar walls behind the side galleries: doors that are shut, with room numbers
    for (const [gx, sd] of [[GW, 1], [GE, -1]]) {
      ik.wall('plaster', gx, 0, gx, 35.2, y, top, { thick: 0.24, color: WALLC });
      for (const z of [15, 24, 31]) {
        ik.box('wood', gx + sd * 0.12, y, z - 0.5, gx + sd * 0.17, y + 2.2, z + 0.5, { color: '#7a5233' });
        ik.box('metal', gx + sd * 0.17, y + 1.0, z + 0.32, gx + sd * 0.2, y + 1.08, z + 0.42, { color: '#c9b37a' });
      }
      [15, 24].forEach((z, j) => sign(ROOMS[k - 1][(sd > 0 ? 0 : 2) + j], gx + sd * 0.14, y + 2.5, z, sd * Math.PI / 2, 2.0, 0.24));
      ik.wall('plaster', gx, AZ1 + 0.15, gx + sd * 4.1, AZ1 + 0.15, y, top, { thick: 0.3, color: WALLC, openings: [{ at: 1.2, w: 1.7, y0: y + 0.9, y1: y + 3.3 }], window: 'window' });
    }
    if (k < 3) ik.wall('wood', GW, GN, GE, GN, y, top, { thick: 0.24, color: WOODC, openings: k === 1 ? [
      { at: 1.0, w: 1.3, y0: y, y1: y + 2.3 }, { at: 3.2, w: 9.5, y0: y + 0.5, y1: y + 2.9, glass: 'glass' },
      { at: 15.2, w: 1.3, y0: y, y1: y + 2.3 }, { at: 17.4, w: 9.5, y0: y + 0.5, y1: y + 2.9, glass: 'glass' },
      { at: 29.4, w: 1.3, y0: y, y1: y + 2.3 }, { at: 31.6, w: 9.5, y0: y + 0.5, y1: y + 2.9, glass: 'glass' }] : [] });
    railRun(AX0, AZ0, AX1, AZ0, y, gaps.n[k]);
    railRun(AX0, AZ0, AX0, AZ1 - 0.2, y, gaps.side[k]);
    if (k === 3) { ik.railing(AX1, 14, AX1, AZ1 - 0.2, y); } else railRun(AX1, AZ0, AX1, AZ1 - 0.2, y, gaps.side[k]);
    { const py = k === 3 ? RY - 0.02 : top - 0.37; panels(GW, k === 3 ? 0.5 : GN, GE, AZ0, py, 6, k === 3 ? 3.5 : 4); panels(GW, AZ0, AX0, AZ1, py, 4, 6); panels(AX1, AZ0, GE, AZ1, py, 4, 6); }
    // the lift doors on every level
    ik.box('steel', GE - 0.2, y, 8.1, GE - 0.13, y + 2.3, 9.9, { color: '#aeb4ba' }); ik.box('metal', GE - 0.21, y, 8.97, GE - 0.12, y + 2.3, 9.03, { color: '#555' });
    ik.box('glow', GE - 0.16, y + 1.15, 10.15, GE - 0.13, y + 1.3, 10.25, { color: new THREE.Color(ORANGE).multiplyScalar(2) });
    ik.spot('bif-lift' + k, 21.4, 9, k === 3 ? 'Ride the lift down to the Commons' : `Ride the lift up to level ${k + 2}`, (g, s, I) => rideLift(g, I), { r: 1.5, y });
  }
  // ground: lift doors, and the walls of the two corner cores
  ik.box('steel', GE - 0.2, 0, 8.1, GE - 0.13, 2.3, 9.9, { color: '#aeb4ba' }); ik.box('metal', GE - 0.21, 0, 8.97, GE - 0.12, 2.3, 9.03, { color: '#555' });
  ik.spot('bif-lift0', 21.4, 9, 'Ride the lift up to level 2', (g, s, I) => rideLift(g, I), { r: 1.5 });
  sign('LIFT', GE - 0.14, 2.6, 9, -Math.PI / 2, 0.9, 0.26);
  const rideLift = (g, I) => {
    const it = I.inside.it, P = g.player, k = LV.reduce((b, v, i) => Math.abs(v - P.pos.y) < Math.abs(LV[b] - P.pos.y) ? i : b, 0), nk = (k + 1) % 4;
    const [wx, wz] = it.T([21.2, 9]); P.pos.set(wx, LV[nk], wz); P.vy = 0; it.coll.cur = LV[nk];
    sfx(g, a => a.blip(nk ? 660 + nk * 110 : 440, 0.25, 'sine', 0.12)); bump('LIFT', 0.04);
    toast(g, 'Lift', ['Ground: the Commons, cafe, Market Information Lab, Career Services, Deloitte Auditorium.', 'Level 2: study rooms and the low bridge.', 'Level 3: faculty offices, the high bridge and the Business Casual Dispenser.', 'Level 4: the clerestory lounge. Nothing else up here. Certainly no secret office.'][nk], 3600);
  };
  ik.wall('plaster', GW, 0, GW, 11.3, 0, H, { thick: 0.24, color: WALLC }); ik.wall('plaster', XW, 11.3, GW, 11.3, 0, H, { thick: 0.24, color: WALLC });
  ik.wall('plaster', GE, 0, GE, 11.3, 0, H, { thick: 0.24, color: WALLC }); ik.wall('plaster', GE, 11.3, XE, 11.3, 0, H, { thick: 0.24, color: WALLC });
  ik.box('wood', GW + 0.12, 0, 4.4, GW + 0.17, 2.2, 5.6, { color: '#7a5233' }); sign('Stairs  ·  Restrooms', GW + 0.14, 2.5, 5, Math.PI / 2, 1.9, 0.28);
  // columns along the atrium's edges
  for (const x of [AX0, AX1]) for (const z of [11, 17, 23.6, 30.4, 34.2]) ik.cyl('concrete', x, 0, z, 0.28, 0.28, RY, { color: '#e2dccf', collide: [0, RY], seg: 14 });

  // ============================================================================================ THE COMMONS (atrium)
  // the south glass wall onto the court, four storeys of it
  {
    const z = AZ1, dx0 = -1.2, dx1 = 1.8;
    ik.quad({ preset: 'glass', clear: 0.14 }, [AX0, 0, z], [dx0, 0, z], [dx0, RY, z], [AX0, RY, z]); ik.quad({ preset: 'glass', clear: 0.14 }, [dx1, 0, z], [AX1, 0, z], [AX1, RY, z], [dx1, RY, z]);
    ik.quad({ preset: 'glass', clear: 0.14 }, [dx0, 2.8, z], [dx1, 2.8, z], [dx1, RY, z], [dx0, RY, z]);
    const n = 19; for (let i = 0; i <= n; i++) { const x = AX0 + (AX1 - AX0) * i / n; if (x > dx0 + 0.1 && x < dx1 - 0.1) { ik.box('steel', x - 0.05, 2.8, z - 0.1, x + 0.05, RY, z + 0.1, { color: '#8f979c' }); continue; } ik.box('steel', x - 0.05, 0, z - 0.1, x + 0.05, RY, z + 0.1, { color: '#8f979c' }); }
    for (const y of [4.4, 8.7, 13.0, RY - 0.25]) ik.box('steel', AX0, y, z - 0.08, AX1, y + 0.12, z + 0.08, { color: '#8f979c' });
    ik.box('steel', AX0, 0, z - 0.08, dx0, 0.12, z + 0.08, { color: '#8f979c' }); ik.box('steel', dx1, 0, z - 0.08, AX1, 0.12, z + 0.08, { color: '#8f979c' });
    ik.solidBox(AX0, z - 0.15, dx0, z + 0.15, 0, RY); ik.solidBox(dx1, z - 0.15, AX1, z + 0.15, 0, RY); ik.solid([[dx0, z - 0.15], [dx1, z - 0.15], [dx1, z + 0.15], [dx0, z + 0.15]], 2.8, RY, true);
    sideExit(0.3, z, 0, 1, 3, 2.8, 2, false);
    // the court beyond: lawn, the long fountain, trees, the wings' brick, sky
    ik.quad('matte', [AX0, -0.02, z + 0.9], [AX0, -0.02, 62], [AX1, -0.02, 62], [AX1, -0.02, z + 0.9], '#5f7f45');
    ik.box('concrete', -4.5, -0.03, z + 0.9, 5.1, 0.01, 62, { color: '#bdb6aa' });
    ik.box('concrete', -1.1, 0, 38, 1.7, 0.45, 62, { color: '#d8ccb0' }); ik.box({ preset: 'glass', clear: 0.5 }, -0.8, 0.44, 38.3, 1.4, 0.47, 62, { color: '#7fb6c9' });
    for (const [x, zz] of [[-10, 44], [11, 47], [-12, 56], [12, 58]]) { ik.cyl('matte', x, 0, zz, 0.12, 0.16, 3.2, { color: '#4a3a2c', seg: 7 }); ik.geo('matte', new THREE.SphereGeometry(2.3, 9, 7), x, 4.6, zz, { color: '#3d7d3a', scale: [1, 0.85, 1] }); }
    for (let i = 0; i < 12; i++) { const x = i % 2 ? -7 - (i % 3) * 3 : 7 + (i % 3) * 3, zz = 39 + i * 1.9; ik.geo('matte', new THREE.SphereGeometry(0.7, 7, 5), x, 0.4, zz, { color: i % 3 ? '#4f8a3f' : '#7d9a45', scale: [1.3, 0.8, 1] }); }
    ik.box('brick', AX0 + 0.16, 0, z + 0.4, AX0 + 0.5, RY, 52, { color: '#6e3528' }); ik.box('concrete', AX0 - 0.3, 0, 52, AX0 + 0.9, 12.4, 62, { color: '#d8ccb0' });
    ik.box('brick', AX1 - 0.5, 0, z + 0.4, AX1 - 0.16, RY, 62, { color: '#6e3528' });
    for (const sx of [AX0 + 0.51, AX1 - 0.51]) for (let zz = z + 3; zz < (sx < 0 ? 51 : 61); zz += 3.35) for (const [ya, yb] of [[1.1, 3.6], [5.3, 8.1], [9.6, 12.2], [14.1, 16.5]]) ik.box('glow', Math.min(sx, sx + (sx < 0 ? 0.02 : -0.02)), ya, zz - 0.7, Math.max(sx, sx + (sx < 0 ? 0.02 : -0.02)), yb, zz + 0.7, { color: new THREE.Color('#9fb3c4').multiplyScalar(0.7) });
    { const sc = document.createElement('canvas'); sc.width = 4; sc.height = 128; const sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#5f97d4'); gr.addColorStop(0.55, '#a9cbea'); gr.addColorStop(1, '#e3edf4'); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 128);
      const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; skyMat = new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(AX1 - AX0 + 0.8, 34), skyMat); back.position.set(0.3, 14, 62.5); back.rotation.y = Math.PI; back.name = 'sky';
      for (const sx of [AX0 - 0.1, AX1 + 0.1]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(28.4, 14), new THREE.MeshBasicMaterial({ color: '#6fa2d8', side: THREE.DoubleSide })); sd.position.set(sx, 24, 48.4); sd.rotation.y = Math.PI / 2; sd.name = 'sky'; skySide.push(sd.material); ik.root.add(sd); }
      const lid = new THREE.Mesh(new THREE.PlaneGeometry(AX1 - AX0 + 0.8, 28.4), new THREE.MeshBasicMaterial({ color: '#5f97d4', side: THREE.DoubleSide })); lid.position.set(0.3, 31, 48.4); lid.rotation.x = Math.PI / 2; lid.name = 'sky'; skyLid = lid.material;
      { const sd = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 5.2), skySide[0]); sd.position.set(AX0 - 0.1, 14.8, 57.3); sd.rotation.y = Math.PI / 2; sd.name = 'sky'; ik.root.add(sd); }
      ik.root.add(back, lid); }
  }
  // skylight over the middle of the atrium
  for (let x = -9; x <= 9; x += 3.6) for (let z = 16; z <= 30; z += 3.5) ik.box('glow', x - 1.5, RY - 0.06, z - 1.4, x + 1.5, RY - 0.03, z + 1.4, { color: new THREE.Color('#eaf3ff').multiplyScalar(1.5), skip: 't' });
  ik.light(0, 9.5, 22, { k: 6, dist: 34, color: '#fff3e0' });
  ik.light(0, 3.4, 5, { k: 3, dist: 16 });
  // ---- the cascading grand stair along the north side of the atrium
  ik.stairs(-15, 11.15, -6, 14, 0, LV[1], '+x', { mat: 'wood', color: WOODC });
  ik.solidBox(-15, 10.95, -6, 11.2, 0, 5.3); ik.solidBox(-15, 13.9, -6, 14.15, 0, 5.3); ik.solidBox(-6.15, 11.2, -5.9, 13.9, 0, 3.7);
  const flight = (x0, x1, y0, y1) => {                // an open flight climbing toward +x between z 11.15 and 14
    const z0 = 11.15, z1 = 14, n = Math.round((y1 - y0) / 0.17);
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, top = y0 + (y1 - y0) * (i + 1) / n; ik.box('wood', a, top - 0.06, z0, b + 0.03, top, z1, { color: WOODC }); }
    for (const z of [z0, z1]) {
      ik.quad({ rough: 0.6, side: 'double' }, [x0, y0 - 0.32, z], [x1, y1 - 0.32, z], [x1, y1 + 0.05, z], [x0, y0 + 0.05, z], '#e6e0d4');
      ik.quad({ preset: 'glass', clear: 0.18 }, [x0, y0 + 0.1, z], [x1, y1 + 0.1, z], [x1, y1 + 1.0, z], [x0, y0 + 1.0, z]);
      ik.tube('steel', [x0, y0 + 1.0, z], [x1, y1 + 1.0, z], 0.03);
      ik.solidBox(x0, z - 0.12, x1, z + 0.12, y0 - 0.3, y1 + 1.1);
    }
    ik.quad({ rough: 0.6, side: 'double' }, [x0, y0 - 0.32, z0], [x0, y0 - 0.32, z1], [x1, y1 - 0.32, z1], [x1, y1 - 0.32, z0], '#e6e0d4');
    ik.ramps.push({ x0, z0, x1, z1, axis: 'x', neg: false, y0, y1 });
  };
  flight(-3.5, 5.5, LV[1], LV[2]); flight(8, 17, LV[2], LV[3]);
  for (const [x0, x1, k] of [[-6, -3.5, 1], [5.5, 8, 2], [17, AX1, 3]]) { ik.floor('oak', x0, AZ0, x1, 14, LV[k], { thick: 0.3 }); ik.railing(x0, 14, x1, 14, LV[k]); }
  // ---- two bridges across the atrium
  for (const [k, z0, z1] of [[1, 27, 29.4], [2, 20, 22.4]]) {
    ik.floor('oak', AX0, z0, AX1, z1, LV[k], { thick: 0.4, under: 'wood', underColor: WOODC });
    ik.railing(AX0, z0, AX1, z0, LV[k]); ik.railing(AX0, z1, AX1, z1, LV[k]);
  }
  // ---- concourse: information desk, donor wall, seats
  ik.counter(9.5, 5.2, 3.6, Math.PI / 2, { body: 'wood', bodyColor: WOODC, register: false });
  npc(10.6, 5.2, { ry: -Math.PI / 2, pose: 'serve', name: 'Front desk', say: ['Welcome to BIF. The Commons is straight ahead, the Market Information Lab is down the east side, Career Services down the west.', 'The auditorium is past the west corridor. There is a pitch night on: the podium is open.', 'The lift is behind me. It goes to four. Officially there is nothing interesting on four.', 'Yes, the building is LEED Platinum. Yes, we mention it to everyone.'] });
  ik.box('wood', -5.2, 3.28, 10.94, 5.2, 3.72, 11.06, { color: WOODC });
  ik.text('', 0, 3.5, 10.92, { w: 9, h: 0.36, ry: Math.PI, bg: null, lines: [''], px: 128, draw: (g, W, Hh) => { g.fillStyle = '#fff8ea'; g.font = `800 ${Hh * 0.62}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('BUSINESS INSTRUCTIONAL FACILITY', W / 2, Hh * 0.5); } });
  ik.text('', -12, 2.1, 0.02, { w: 6, h: 2.2, bg: '#f3ede0', lines: [''], px: 256, draw: (g, W, Hh) => {
    g.fillStyle = NAVY; g.font = `800 ${Hh * 0.11}px Georgia, serif`; g.textAlign = 'center'; g.fillText('WALL OF GENEROUS ALUMNI', W / 2, Hh * 0.12);
    g.font = `500 ${Hh * 0.055}px Georgia, serif`; const N = ['The Class of 2008', 'Friends of the Quad', 'A. Corn & Family', 'The Late Homework Fund', 'Squirrel Capital Partners', 'An Anonymous Bus Driver', 'The 11:59 pm Society', 'Prairie & Kernel LLP', 'Everyone Who Paid a Library Fine', 'The Green Street Trust', 'Two Guys From CS 225', 'Your Name Here ($)'];
    N.forEach((s, i) => { g.fillStyle = i === 11 ? ORANGE : '#3b3f46'; g.fillText(s, W * (0.27 + (i % 2) * 0.46), Hh * (0.26 + Math.floor(i / 2) * 0.115)); }); } });
  ik.text('', 6.3, 1.9, 0.02, { w: 2.4, h: 1.9, bg: NAVY, lines: [''], px: 256, draw: (g, W, Hh) => {
    g.fillStyle = ORANGE; g.font = `800 ${Hh * 0.1}px system-ui`; g.textAlign = 'left'; g.fillText('DIRECTORY', W * 0.07, Hh * 0.1);
    g.fillStyle = '#fff'; g.font = `500 ${Hh * 0.058}px system-ui`;
    ['4   Clerestory Lounge', '3   Faculty offices · High bridge', '2   Study rooms · Low bridge', '1   The Commons · Cafe', '1   Market Information Lab  (east)', '1   Case classroom  (east)', '1   Business Career Services  (west)', '1   Deloitte Auditorium  (south-west)'].forEach((s, i) => g.fillText(s, W * 0.07, Hh * (0.24 + i * 0.095))); } });
  for (const x of [-15, -11]) ik.sofa(x, 2.2, 2.2, 0, { color: '#3c4f6b' }); ik.table(-13, 4.2, 1.2, 0.6, { h: 0.42 }); ik.plant(-17.5, 1.2, { s: 1.4 }); ik.plant(17.5, 1.2, { s: 1.4 });
  npc(-15, 2.35, { pose: 'read', ry: 0 }); npc(-10.6, 2.35, { pose: 'sit', ry: 0, name: 'Accountancy senior', say: ['Busy season starts in January. I am resting now, on purpose, in advance.', 'Debits on the left, credits on the right, snacks in the middle.'] });
  // ---- the cafe island, tables, people
  ik.counter(-11, 30.2, 6.4, 0, { body: 'wood', bodyColor: '#6b4a32', top: 'marble' });
  ik.box('wood', -14.6, 0, 32.5, -7.4, 3.2, 32.8, { color: '#5a3f2b', collide: true });
  ik.menuBoard(-11, 2.25, 32.48, 6.4, 1.6, 'THE COMMONS CAFE', [['Synergy Latte', '4.25'], ['Leveraged Buy-Oat Milk', '0.75'], ['Net Present Vanilla', '4.50'], ['Quarter-Zip Cold Brew', '4.00'], ['Bull Market Mocha', '4.75'], ['Bear Claw (it is down 12%)', '3.25'], ['Elevator Pitch Espresso', '2.50'], ['Circle-Back Chai', '4.25']], Math.PI);
  ik.boxC('steel', -12.6, 1.05, 30.4, 0.5, 0.45, 0.4, { color: '#b8bcc2' }); ik.boxC('glass', -9.4, 1.05, 30.2, 1.2, 0.4, 0.5);
  npc(-11, 31.3, { ry: Math.PI, pose: 'serve', name: 'Barista', say: ['Recruiters are picking up the tab today. Order whatever you like.', 'The Synergy Latte is two drinks that work better together. Allegedly.', 'A finance major asked me for the yield on a muffin. It is one muffin.'] });
  const COFFEE = ['Synergy Latte', 'Net Present Vanilla', 'Quarter-Zip Cold Brew', 'Bull Market Mocha', 'Elevator Pitch Espresso', 'Circle-Back Chai', 'Bear Claw'];
  let cups = 0;
  ik.spot('bif-cafe', -11, 28.9, 'Order at the Commons Cafe', (g, s, I) => {
    const c = COFFEE[cups++ % COFFEE.length]; bump('BEAN', 0.06); sfx(g, a => a.blip(1200, 0.08, 'sine', 0.08));
    toast(g, 'The Commons Cafe', `One ${c}, on a recruiter's tab. ${['You feel 12% more employable.', 'Your handshake gets firmer.', 'You could circle back on anything right now.', 'BEAN ticks up on the news.', 'You say "per my last email" out loud, to no one.'][cups % 5]}`);
    once(g, I, 'bif.coffee', 5, 'Networking coffee');
  }, { r: 1.7 });
  const TBL = [[-14, 18.5], [-9, 22], [-14.5, 24.5], [-4.5, 18], [-4, 25]];
  TBL.forEach(([x, z], i) => { ik.roundTable(x, z, 0.5); ik.chair(x - 0.85, z, Math.PI / 2); ik.chair(x + 0.85, z, -Math.PI / 2); if (i % 2 === 0) npc(x - 0.85, z, { ry: Math.PI / 2, pose: i ? 'type' : 'read' }); });
  npc(-8.15, 22, { ry: -Math.PI / 2, pose: 'sit', name: 'Finance junior', say: ['SQRL is up again. I do not know what Squirrel Capital does and at this point I am afraid to ask.', 'Ring the bell in the market lab and everything goes green for a bit. That is called "technical analysis".', 'ACRN tracks how many acorns you are carrying. You are, literally, the market.'] });
  npc(-3.65, 18, { ry: -Math.PI / 2, pose: 'sit', name: 'Marketing sophomore', say: ['Our group project has five people and one Google Doc cursor moving.', 'I rebranded my roommate. He is now "Tyler, but premium".'] });
  // east half: lounge seats, planters and the bar-chart sculpture hanging in the void
  for (const [x, z, ry] of [[8, 18.5, 0], [8, 22.5, Math.PI], [13.5, 20.5, -Math.PI / 2]]) ik.sofa(x, z, 2.4, ry, { color: '#a8552d', mat: 'leather' });
  ik.table(8, 20.5, 1.4, 0.8, { h: 0.42 }); ik.plant(15.5, 16.5, { s: 1.8 }); ik.plant(4, 31.5, { s: 1.8 }); ik.plant(15.5, 31.8, { s: 1.8 });
  npc(8, 18.65, { pose: 'read', ry: 0 }); npc(8.6, 22.35, { pose: 'sit', ry: Math.PI, name: 'MBA student', say: ['I have a meeting about a meeting. The agenda is: schedule the next meeting.', 'Before the MBA I said "use". Now I say "leverage". It cost a lot to learn that.'] });
  { const hs = [1.2, 1.9, 1.5, 2.6, 3.4, 3.0, 4.6, 6.2];
    hs.forEach((h, i) => { const x = 3 + i * 1.5, top = 13.2; ik.box('plastic', x - 0.45, top - h, 25.2, x + 0.45, top, 26.1, { color: i % 2 ? ORANGE : NAVY }); ik.tube('steel', [x, top, 25.65], [x, RY, 25.65], 0.012, 4); });
    ik.boxC('concrete', 9.5, 0, 27.4, 0.5, 1.0, 0.3, { color: '#d8d2c6', collide: true });
    ik.spot('bif-art', 9.5, 26.4, 'Read the plaque', (g) => toast(g, '"Growth" (2008), painted steel', 'Eight bars hang over the Commons. They only go up. A footnote, in very small letters: "past performance is not indicative of future results."'), { r: 1.5 }); }
  for (const [p, sp] of [[[[-16, 15.6], [11, 15.6], [11, 24.5], [16.5, 24.5], [16.5, 33], [2, 33], [2, 16.5]], 1.2], [[[20.6, 13], [20.6, 39], [20.6, 13]], 1.3], [[[-20, 38], [-20, 13], [-20, 38]], 1.25], [[[-5, 9.4], [14, 9.4], [14, 8], [-5, 8]], 1.1]]) npc(p[0][0], p[0][1], { pose: 'walk', path: p, speed: sp });

  // ============================================================================================ UPPER LEVELS
  // level 2: three study rooms behind glass on the north side
  { const y = LV[1];
    for (const [x0, x1] of [[GW, -8], [-8, 7], [7, GE]]) {
      const cx = (x0 + x1) / 2; if (x1 < GE) ik.wall('plaster', x1, 0.1, x1, GN, y, LV[2], { thick: 0.16, color: WALLC });
      ik.table(cx + 1, 3.4, 3.2, 1.2, { y }); for (const dx of [-0.9, 0, 0.9]) { ik.chair(cx + 1 + dx, 2.5, 0, { y }); ik.chair(cx + 1 + dx, 4.3, Math.PI, { y }); }
      ik.whiteboard(x1 - 0.12 - (x1 < GE ? 0 : 0.05), y + 1.6, 3.5, 3, 1.3, -Math.PI / 2, { lines: [['SWOT:', 'S: we have snacks', 'W: no slides yet', 'O: extension?', 'T: 11:59 pm'], ['Assets = Liabilities + Equity', 'coffee = asset', 'sleep = liability?', 'DCF due FRIDAY'], ['4 Ps:', 'Product, Price,', 'Place, Promotion,', '(5th P: Panic)']][Math.round((cx + 22) / 15) % 3] });
    }
    npc(-14 - 0.9, 2.5, { y, pose: 'type', ry: 0 }); npc(-14 + 0.9, 4.3, { y, pose: 'sit', ry: Math.PI, name: 'Study group', say: ['We booked this room for two hours. We have been choosing a slide template for ninety minutes.', 'The whiteboard says SWOT. Our strength is snacks.'] }); npc(0.5, 4.3, { y, pose: 'read', ry: Math.PI }); npc(15.8, 2.5, { y, pose: 'type', ry: 0 });
    sign('Study Rooms 2040 · 2050 · 2060', -15, y + 3.2, GN + 0.14, 0, 4.2, 0.3);
    ik.sofa(0, 9.3, 2.2, Math.PI, { y, color: '#3c4f6b' }); }
  // level 3: offices behind wood, the Business Casual Dispenser
  { const y = LV[2];
    [['Department of Finance', -13], ['Department of Accountancy', 0], ['Department of Business Administration', 13]].forEach(([s, x]) => { ik.box('wood', x - 0.5, y, GN + 0.12, x + 0.5, y + 2.2, GN + 0.17, { color: '#7a5233' }); sign(s, x, y + 2.55, GN + 0.14, 0, 3.4, 0.28); });
    ik.boxC('metal', -7, y, GN + 0.6, 1.1, 2.0, 0.8, { color: NAVY, collide: [y, y + 2] }); ik.boxC('glow', -7.1, y + 0.9, GN + 1.01, 0.6, 0.9, 0.02, { color: new THREE.Color('#bfe0ff').multiplyScalar(1.3) });
    ik.text('BUSINESS CASUAL', -7, y + 1.85, GN + 1.02, { w: 1.0, h: 0.18, bg: ORANGE, px: 64 });
    const BC = ['a quarter-zip in "networking navy"', 'khakis, pre-wrinkled for authenticity', 'a lanyard. Just a lanyard. You feel hired', 'a fleece vest with a logo for a firm that does not exist yet', 'loafers, no socks. Bold', 'a tie, already loosened to "after the info session"', 'a blazer over a hoodie: the founder special', 'a name tag that says HELLO my name is SYNERGY'];
    let bc = 0;
    ik.spot('bif-casual', -7, GN + 2.0, 'Use the Business Casual Dispenser', (g) => { sfx(g, a => a.thud()); bump('SUIT', 0.05); toast(g, 'Business Casual Dispenser', `Clunk. It dispenses ${BC[bc++ % BC.length]}. Nobody can define business casual, but the machine is sure.`); }, { r: 1.6, y });
    let mk = 0; ik.spot('bif-maker', GE - 1.1, 24, 'Peek into the MakerLab', (g) => toast(g, 'Illinois MakerLab', ['A row of 3D printers hums behind the door. One is printing a tiny Alma Mater. Time remaining: six hours.', 'Someone is printing a phone stand shaped like a corn cob. It is the fourth one today.', 'A printer finishes. The print is a small orange block I. Everyone in the room nods.'][mk++ % 3]), { r: 1.4, y });
    for (const x of [6, 10]) ik.sofa(x, 9.2, 2, Math.PI, { y, color: '#5b6470' }); ik.plant(16.5, 8, { y, s: 1.2 });
    npc(0, 21.2, { y, pose: 'stand', ry: Math.PI / 2, name: 'Professor on the bridge', say: ['From up here you can see the whole Commons. I call it a top-down analysis.', 'Office hours are now. They are always now. Nobody comes until the night before the exam.'] }); }
  // level 4: the clerestory lounge under the north eave, and the Dean's door
  { const y = LV[3];
    ik.box('window', GW + 0.4, y + 1.1, 0.01, GE - 0.4, y + 3.7, 0.03, { skip: 's' }); for (let x = GW + 0.4; x <= GE - 0.3; x += 2.6) ik.box('steel', x - 0.04, y + 1.1, 0.02, x + 0.04, y + 3.7, 0.1, { color: '#8f979c' }); ik.box('steel', GW + 0.4, y + 2.6, 0.02, GE - 0.4, y + 2.68, 0.09, { color: '#8f979c' });
    ik.box('window', XE - 0.2, y + 1.1, 0.5, XE - 0.17, y + 3.7, 10.5, { skip: 'w' });
    for (const x of [-16, -8, 0, 8]) { ik.sofa(x, 1.4, 2.6, 0, { y, color: x % 16 ? '#a8552d' : '#3c4f6b', mat: 'leather' }); ik.table(x, 3.0, 1.2, 0.6, { y, h: 0.42 }); }
    for (const x of [-12, 4, 16]) { ik.roundTable(x, 5.2, 0.55, { y }); ik.chair(x - 0.9, 5.2, Math.PI / 2, { y }); ik.chair(x + 0.9, 5.2, -Math.PI / 2, { y }); }
    ik.plant(-20.5, 1.2, { y, s: 1.5 }); ik.plant(20.8, 1.2, { y, s: 1.5 });
    npc(-16, 1.55, { y, pose: 'read', ry: 0 }); npc(-12.9, 5.2, { y, pose: 'type', ry: Math.PI / 2 }); npc(8, 1.55, { y, pose: 'sit', ry: 0, name: 'Doctoral student', say: ['It is quiet up here. People forget there is a fourth floor.', 'The door at the east end has a card reader and no room number. I have never seen it open. I have seen light under it.', "They say the Dean's List card finds you after you do three business things downstairs."] });
    sign('Clerestory Lounge', 0, y + 3.3, GN + 3.9, Math.PI, 3, 0.3);
    // the Dean's door (east wall of the lounge) and the suite behind it
    ik.box('wood', GE - 0.2, y, 3.3, GE - 0.13, y + 2.3, 4.7, { color: '#4a2f1d' }); ik.box('glow', GE - 0.22, y + 1.1, 4.9, GE - 0.14, y + 1.25, 5.0, { color: new THREE.Color('#ff3b30').multiplyScalar(2) });
    ik.spot('bif-dean-in', GE - 0.9, 4, 'Swipe at the unmarked door', (g, s, I) => {
      if (!I.flags['bif.card']) { sfx(g, a => a.blip(220, 0.2, 'square', 0.06)); toast(g, 'Card reader', `It blinks red. A small label: "Dean's List only". Business things done in this building: ${deeds(I)} of 3 (try the bell, a trade, the interview, a pitch, the case, a coffee, the mirror).`, 5600); return; }
      const it = I.inside.it, [wx, wz] = it.T([GE + 1.4, 4]); g.player.pos.set(wx, y, wz); g.player.vy = 0; it.coll.cur = y; sfx(g, a => a.success());
      if (!I.flags['bif.deanIn']) { I.setFlag('bif.deanIn', true); try { g.fun.award(20, "Found the Dean's suite"); } catch { /* */ } }
      toast(g, "The Dean's suite", 'Green light. The door opens without a sound: walnut, a putting strip, and a desk the size of a small market.', 5200);
    }, { r: 1.5, y });
    const x0 = GE + 0.15, x1 = XE - 0.2, z0 = 0.1, z1 = 10.8;
    ik.wall('wood', GE, 11, XE, 11, y, RY, { thick: 0.24, color: '#6b4a32' });
    ik.box('carpet', x0, y, z0, x1, y + 0.02, z1, { color: '#7a1f2b', skip: 'b' });
    ik.box('wood', x0, y, z0, x0 + 0.04, RY - 0.1, z1, { color: '#6b4a32' });
    ik.box('wood', x0 + 0.04, y, 3.3, x0 + 0.1, y + 2.3, 4.7, { color: '#4a2f1d' });
    ik.spot('bif-dean-out', GE + 1.2, 4, "Leave the Dean's suite", (g, s, I) => { const it = I.inside.it, [wx, wz] = it.T([GE - 1.4, 4]); g.player.pos.set(wx, y, wz); g.player.vy = 0; it.coll.cur = y; }, { r: 1.3, y });
    ik.table(33, 5.5, 1.3, 2.8, { y, topColor: '#5a3a24' }); ik.officeChair(34.4, 5.5, -Math.PI / 2, { y, color: '#3a1d14' });
    ik.boxC('metal', 32.5, y + 0.74, 5.5, 0.03, 0.12, 0.5, { color: '#c9a94a' }); ik.text('THE DEAN', 32.48, y + 0.8, 5.5, { w: 0.44, h: 0.09, ry: -Math.PI / 2, bg: '#c9a94a', fg: '#2a1c0a', px: 64 });
    for (const z of [-3.2, 1.3]) ik.shelf(x1 - 0.3, z + 6.2, 2.2, -Math.PI / 2, { y, kind: 'books', frame: '#5a3a24', h: 2.4 });
    ik.box('matte', 25, y + 0.02, 8.2, 31, y + 0.035, 9.4, { color: '#3f8a45' }); ik.cyl('matte', 30.5, y + 0.03, 8.8, 0.06, 0.06, 0.01, { color: '#111' }); ik.tube('steel', [30.5, y, 8.8], [30.5, y + 0.6, 8.8], 0.008, 4); ik.boxC('plastic', 30.62, y + 0.45, 8.8, 0.22, 0.14, 0.01, { color: ORANGE });
    ik.sofa(26, 1.5, 2.6, 0, { y, mat: 'leather', color: '#3a1d14' }); ik.plant(x0 + 0.8, 9.8, { y, s: 1.4 });
    ik.text('', 29.5, y + 2.2, z1 - 0.14, { w: 2.6, h: 1.6, ry: Math.PI, bg: '#f6f1e4', lines: [''], px: 256, draw: (g, W, Hh) => {
      g.strokeStyle = '#c9a94a'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, Hh - 16); g.fillStyle = NAVY; g.textAlign = 'center';
      g.font = `800 ${Hh * 0.13}px Georgia, serif`; g.fillText("THE DEAN'S LIST", W / 2, Hh * 0.2);
      g.font = `500 ${Hh * 0.075}px Georgia, serif`; ['is awarded to the bearer, who rang a bell,', 'kept a straight face in an interview,', 'and found a door with no number on it.'].forEach((s, i) => g.fillText(s, W / 2, Hh * (0.42 + i * 0.12)));
      g.fillStyle = ORANGE; g.font = `italic 700 ${Hh * 0.07}px Georgia, serif`; g.fillText('Honorary. Non-transferable. Framed.', W / 2, Hh * 0.86); } });
    npc(34.5, 5.5, { y, pose: 'sit', ry: -Math.PI / 2, name: 'The Dean', say: ['Ah. You found the door. Most people stop at three floors: the fourth separates the curious from the merely enrolled.', 'My advice? Buy low, sell high, and never present more than seven slides.', 'The putting strip is for strategic thinking. I think very strategically, around two in the afternoon.', 'Take a seat in the big chair if you like. Mind the budget: it is on the desk somewhere.'] });
    let sat = 0;
    ik.spot('bif-dean-chair', 31.6, 5.5, "Try the Dean's guest chair", (g, s, I) => { toast(g, "The Dean's desk", ['You approve three budgets and one parking permit. Power turns out to be mostly signatures.', 'You find the top-secret drawer: orange ties, and one emergency quarter-zip.', 'You lean back. The chair leans back further than expected. You regain your dignity quickly.', 'You sign "Synergy approved" on a sticky note and leave it for the faculty.'][sat++ % 4]); if (!I.flags['bif.deanSeat']) { I.setFlag('bif.deanSeat', true); try { g.fun.award(10, 'Acting Dean (two minutes)'); } catch { /* */ } } }, { r: 1.3, y });
    let putt = 0;
    ik.spot('bif-putt', 25.6, 8.8, 'Putt on the strategy strip', (g) => { const ok = (putt++ * 7 + Math.floor(performance.now() / 700)) % 3 !== 0; sfx(g, a => ok ? a.blip(1500, 0.06, 'sine', 0.1) : a.thud()); bump('QUAD', ok ? 0.03 : -0.02); toast(g, 'Strategy strip', ok ? 'Plink. In the cup. "That," says the Dean, "is called execution."' : 'It lips out. "A learning opportunity," says the Dean, kindly.', 3200); }, { r: 1.3, y });
  }

  // ============================================================================================ THE MARKET (state shared by the ticker, the lab and everything that moves a price)
  const MK = { t: 0, rally: 0, hist: [], pos: null, st: [
    { s: 'ACRN', p: 20, o: 20, b: 0 }, { s: 'SQRL', p: 42.1, o: 42.1, b: 0 }, { s: 'BEAN', p: 12.5, o: 12.5, b: 0 }, { s: 'SUIT', p: 88, o: 88, b: 0 },
    { s: 'CORN', p: 4.62, o: 4.62, b: 0 }, { s: 'QUAD', p: 150.3, o: 150.3, b: 0 }, { s: 'PTCH', p: 30, o: 30, b: 0 }, { s: 'LIFT', p: 9.9, o: 9.9, b: 0 }] };
  function bump(sym, k) { const s = MK.st.find(q => q.s === sym); if (s) s.b += k; }
  const tick = { cv: document.createElement('canvas') }; tick.cv.width = 2048; tick.cv.height = 64; tick.g = tick.cv.getContext('2d');
  tick.tex = new THREE.CanvasTexture(tick.cv); tick.tex.colorSpace = THREE.SRGBColorSpace; tick.tex.wrapS = THREE.RepeatWrapping; tick.tex.anisotropy = 4;
  tick.mat = new THREE.MeshBasicMaterial({ map: tick.tex, color: new THREE.Color(1.5, 1.5, 1.5) });
  const drawTicker = () => { const g = tick.g; g.fillStyle = '#05080c'; g.fillRect(0, 0, 2048, 64); g.textBaseline = 'middle'; g.font = '700 30px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'left';
    MK.st.forEach((s, i) => { const d = (s.p / s.o - 1) * 100, up = d >= 0; g.fillStyle = '#f2f2f2'; g.fillText(s.s, i * 256 + 10, 34); g.fillStyle = up ? '#39e06b' : '#ff4d4d'; g.fillText(`${s.p.toFixed(s.p < 100 ? 2 : 1)} ${up ? '▲' : '▼'}${Math.abs(d).toFixed(1)}`, i * 256 + 86, 34); }); tick.tex.needsUpdate = true; };
  const tickerStrip = (x0, z0, x1, z1, y, ry) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, 0.36); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 11.5); const me = new THREE.Mesh(g, tick.mat); me.position.set((x0 + x1) / 2 + Math.sin(ry) * 0.04, y, (z0 + z1) / 2 + Math.cos(ry) * 0.04); me.rotation.y = ry; me.name = 'ticker'; ik.root.add(me); ik.textMeshes.push(me); ik.boxC('matte', (x0 + x1) / 2, y - 0.22, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.06, 0.44, Math.abs(z1 - z0) + 0.06, { color: '#111315' }); };
  drawTicker();
  tickerStrip(-9, 26.9, 9, 26.9, LV[1] - 0.25, Math.PI);
  ik.box('wood', -14.6, 3.2, 29.4, -7.4, 3.34, 32.8, { color: '#5a3f2b' }); for (const x of [-13.4, -11.8, -10.2, -8.6]) ik.pendant(x, 3.2, 30.2, { drop: 0.6, shade: ORANGE }); for (const z of [4.2, 5.2, 6.2]) ik.pendant(9.5, CH, z, { drop: 1.0, shade: NAVY });

  // ============================================================================================ EAST BAR, GROUND
  // corridor wall of the bar: the case classroom's door, then the lab's glass front
  ik.wall('plaster', GE, 11.3, GE, 26.75, 0, H, { thick: 0.24, color: WALLC, openings: [{ at: 0.9, w: 1.5, y0: 0, y1: 2.4 }] });
  ik.wall('metal', GE, 26.75, GE, 40.8, 0, H, { thick: 0.16, color: DARK, openings: [{ at: 1.0, w: 1.8, y0: 0, y1: 2.5 }, { at: 3.4, w: 10, y0: 0.35, y1: 2.9, glass: 'glass' }] });
  ik.wall('plaster', GE, 26.75, XE, 26.75, 0, H, { thick: 0.24, color: WALLC }); ik.wall('plaster', GE, 40.8, XE, 40.8, 0, H, { thick: 0.24, color: WALLC });
  ik.wall('plaster', AX1, AZ1 - 0.1, AX1, 48.2, 0, H, { thick: 0.3, color: WALLC, openings: [{ at: 2, w: 2.2, y0: 0.9, y1: 3.3 }, { at: 8, w: 2.2, y0: 0.9, y1: 3.3 }], window: 'window' });
  ik.wall('plaster', AX1, 48.2, XE, 48.2, 0, H, { thick: 0.3, color: WALLC });
  sign('1040  Case Classroom', GE - 0.14, 2.7, 13, -Math.PI / 2, 2.2, 0.28); sign('Margolis Market Information Lab', GE - 0.1, 3.75, 33.5, -Math.PI / 2, 5.4, 0.36, { bg: DARK });
  tickerStrip(GE - 0.12, 30.2, GE - 0.12, 40.2, 3.25, -Math.PI / 2);
  // ---- case classroom (tiered)
  { const x0 = GE + 0.12, x1 = XE - 0.15;
    for (let i = 0; i < 4; i++) ik.floor('carpet', x0, 17.2 + i * 2.35, x1, i === 3 ? 26.63 : 17.2 + (i + 1) * 2.35, 0.3 * (i + 1), { thick: 0.3 * (i + 1), color: '#4b5d78', ceilBelow: false });
    for (let i = 0; i < 4; i++) { const z = 17.2 + i * 2.35, y = 0.3 * (i + 1);
      ik.box('wood', 24.6, y + 0.7, z + 0.35, 37.2, y + 0.74, z + 0.85, { color: '#c9a56f' }); ik.box('wood', 24.6, y, z + 0.33, 37.2, y + 0.7, z + 0.37, { color: '#a8834f' }); ik.solidBox(24.6, z + 0.3, 37.2, z + 0.9, y, y + 0.9);
      for (let x = 25.4; x < 37; x += 1.45) ik.officeChair(x, z + 1.35, Math.PI, { y, color: i % 2 ? '#1f2d44' : '#2a2a2c' });
      for (let x = 25.4; x < 37; x += 2.9) ik.boxC('plastic', x, y + 0.74, z + 0.5, 0.3, 0.09, 0.02, { color: '#f4f1ea' }); }
    ik.boxC('wood', 30.8, 0, 14.6, 0.9, 1.1, 0.6, { color: '#6b4a32', collide: true });
    ik.whiteboard(25.6, 1.8, 11.45, 3.4, 1.4, 0, { lines: ['CASE: Should the Union', 'sell acorns by subscription?', '1. Size the market', '2. Unit economics', '3. Do NOT say "synergy"'] });
    ik.whiteboard(36.2, 1.8, 11.45, 3.0, 1.4, 0, { lines: ['Cold call list:', 'row 3, hoodie', 'row 1, loud typer', 'YOU (yes, you)'] });
    panels(x0, 11.5, x1, 26.6, CH, 5.4, 5);
    ik.light(30.8, 3.6, 18, { k: 4, dist: 16 });
    npc(27.6, 14.2, { ry: 0, pose: 'stand', name: 'Professor of Strategy', say: ['Today is a live case. Forty-five seconds, four exhibits, one recommendation. Start at the lectern.', 'A good answer has a number in it. A great answer has a number and the word "because".', 'I cold-call the back row. They sit there thinking it is far away. It is not far away.'] });
    for (const [x, i] of [[26.85, 0], [32.65, 0], [29.75, 1], [35.55, 2], [28.3, 3]]) npc(x, 17.2 + i * 2.35 + 1.35, { y: 0.3 * (i + 1), pose: i % 2 ? 'type' : 'sit', ry: Math.PI });
  }
  // ---- Market Information Lab
  { const x0 = GE + 0.1, x1 = XE - 0.15, z0 = 26.9, z1 = 40.66;
    tickerStrip(x0, z0 + 0.06, x1, z0 + 0.06, 3.3, 0); tickerStrip(x1 - 0.06, z0, x1 - 0.06, z1, 3.3, -Math.PI / 2); tickerStrip(x0 + 0.08, 30.4, x0 + 0.08, z1, 3.3, Math.PI / 2);
    const mon = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 25.6 + c * 2.5, z = 30.4 + r * 2.5; ik.desk(x, z, 0, { monitors: 2, screen: false, topColor: '#2b2f36', w: 1.6 }); mon.push([x, z]);
      for (const off of [-0.29, 0.29]) ik.box('glow', x + off - 0.26, 0.92, z + 0.145, x + off + 0.26, 1.22, z + 0.15, { color: new THREE.Color(['#0d3b24', '#0c2a4a', '#3a2a08', '#0d3b24'][(r + c + (off > 0 ? 1 : 0)) % 4]).multiplyScalar(2.2), skip: 'n' }); }
    for (const [x, z] of [mon[0], mon[3], mon[6], mon[9], mon[13]]) npc(x, z - 0.25, { pose: 'type', ry: 0 }, 'trader');
    panels(x0, z0, x1, z1, CH, 5.4, 4.5);
    ik.light(30.8, 3.5, 34, { k: 4, dist: 15, color: '#e8f1ff' });
    npc(24.4, 38.4, { ry: Math.PI / 2, pose: 'stand', name: 'Lab manager', say: ['Everything on the tape is a campus stock. None of it is real, which makes it the safest market in Illinois.', 'ACRN follows the acorns in your pocket. BEAN moves when you buy coffee. SUIT moves on interviews. PTCH loves a good pitch.', 'Use the terminal by the big board: one press buys a share of SQRL on paper, the next press sells. Buy low. That is the whole course.', 'Ring the bell. Go on. Everyone wants to.'] });
    // the big board (SQRL chart + your paper position) and the terminal
    const board = dyn(30.2, 2.15, z1 - 0.13, 6.2, 2.6, Math.PI, 640, 268, 1.3); MK.board = board;
    ik.box('matte', 27, 0.75, z1 - 0.12, 33.4, 3.55, z1 - 0.02, { color: '#111315' });
    ik.boxC('metal', 30.2, 0, 38.9, 0.7, 1.05, 0.45, { color: '#22262c', collide: true }); ik.boxC('glow', 30.2, 1.05, 38.9, 0.6, 0.02, 0.36, { color: new THREE.Color('#2fd17a').multiplyScalar(1.6) });
    ik.spot('bif-trade', 30.2, 38.1, 'Paper-trade SQRL at the terminal', (g, s, I) => {
      const q = MK.st[1];
      if (!MK.pos) { MK.pos = { p: q.p }; sfx(g, a => a.blip(880, 0.07, 'square', 0.06)); toast(g, 'Terminal', `Bought 1 SQRL at ${q.p.toFixed(2)} (on paper). Watch the board, then press E again to sell.`, 3600); s.label = 'Sell your SQRL share'; return; }
      const pl = q.p - MK.pos.p; MK.pos = null; s.label = 'Paper-trade SQRL at the terminal';
      if (pl > 0) { const n = Math.max(1, Math.min(5, Math.round(pl * 3))); sfx(g, a => a.success()); if (!once(g, I, 'bif.trade', 10, 'First winning trade')) { try { g.fun.award(n, 'Paper profit', { quiet: true }); } catch { /* */ } } toast(g, 'Terminal', `Sold at ${q.p.toFixed(2)}: up ${pl.toFixed(2)} a share. You are now giving a TED talk in your head.`, 4200); }
      else { sfx(g, a => a.thud()); toast(g, 'Terminal', `Sold at ${q.p.toFixed(2)}: down ${Math.abs(pl).toFixed(2)}. "It was a long-term hold," you explain, eleven seconds later.`, 4200); }
    }, { r: 1.5 });
    // the opening bell
    const bell = new THREE.Group(); bell.position.set(36.2, 2.75, z1 - 0.45);
    const brass = new THREE.MeshStandardMaterial({ color: '#d9a93a', metalness: 0.9, roughness: 0.25 });
    const body = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0], [0.1, -0.02], [0.16, -0.12], [0.2, -0.3], [0.27, -0.42], [0.3, -0.46]].map(p => new THREE.Vector2(p[0], p[1])), 20), brass); brass.side = THREE.DoubleSide;
    const clap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brass); clap.position.y = -0.44; bell.add(body, clap); ik.root.add(bell); MK.bell = bell; MK.bellA = 0;
    ik.box('metal', 36.1, 2.75, z1 - 0.5, 36.3, 2.82, z1 - 0.1, { color: '#333' }); ik.tube('steel', [36.2, 2.3, z1 - 0.45], [36.2, 1.3, z1 - 0.45], 0.012, 5); ik.geo('wood', new THREE.SphereGeometry(0.05, 8, 6), 36.2, 1.27, z1 - 0.45, { color: '#7a1f2b' });
    sign('OPENING BELL', 36.2, 3.0, z1 - 0.13, Math.PI, 1.3, 0.22, { bg: '#7a1f2b' });
    ik.spot('bif-bell', 36.2, 39.4, 'Ring the opening bell', (g, s, I) => {
      MK.bellA = 1; MK.rally = 14; MK.cheer = 3.2; for (const q of MK.st) q.b += 0.03 + Math.random() * 0.05;
      sfx(g, a => { a.bell(880, 0.5); a.bell(880, 0.45, 0.35); a.bell(880, 0.4, 0.7); });
      toast(g, 'Opening bell', ['CLANG CLANG CLANG. The campus market is open and everything is green. The traders cheer; one of them was asleep.', 'CLANG. A rally. Somewhere a finance major whispers "I called it."', 'CLANG. BEAN, CORN and SQRL all jump. Economists will study this for minutes.'][(MK.rings = (MK.rings || 0) + 1) % 3]);
      once(g, I, 'bif.bell', 10, 'Rang the opening bell');
    }, { r: 1.5 });
  }
  // ---- Sixth Street hall: a small career fair
  { const FIRMS = [['SQUIRREL CAPITAL PARTNERS', 25, '#1f4d3a', ['We are a long-only acorn fund. Our strategy is: bury it and remember where.', 'The dress code is business casual. No, I cannot define it either.', 'Leave a resume. One page. If it is two pages, the second page is for us to doodle on.']],
      ['PRAIRIE & KERNEL CONSULTING', 30, '#7a1f2b', ['We charge by the slide. Our record is a 214-slide deck that said "it depends".', 'Can you make a two-by-two matrix? Then you can make partner.', 'Tell me about a time you showed leadership. A group project counts. Barely.']],
      ['FOURTH & GREEN ACCOUNTING', 35, NAVY, ['We count things. Then we count them again. The second time is called an audit.', 'Busy season is January to April. And May. And some of June.', 'Free pen? It is the best perk in the industry and we both know it.']]];
    for (const [nm, x, c, say] of FIRMS) { ik.table(x, 46.6, 2.2, 0.8, { topColor: c }); ik.box('fabric', x - 1.1, 0.1, 46.19, x + 1.1, 0.72, 46.21, { color: c }); sign(nm, x, 2.5, 48.02, Math.PI, 3.6, 0.5, { bg: c }); npc(x, 47.4, { ry: Math.PI, pose: 'stand', name: nm.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' '), say }); ik.boxC('plastic', x + 0.6, 0.74, 46.6, 0.3, 0.12, 0.2, { color: '#f4f1ea' }); }
    npc(27.4, 45.2, { ry: 0.5, pose: 'stand', name: 'Student in a full suit', say: ['It said business casual. I panicked. This is my cousin\'s wedding suit.', 'I have shaken eleven hands today. I am told that is networking.'] });
    for (const z of [42.2]) { ik.sofa(27, z, 2.2, 0, { color: '#3c4f6b' }); ik.sofa(33, z, 2.2, 0, { color: '#3c4f6b' }); }
    sign('Sixth Street Entrance  ·  Career Fair Today', 30, 3.4, 40.95, 0, 6, 0.4, { bg: ORANGE });
    panels(AX1, 41, XE, 48, CH, 5, 3.5); ik.light(30, 3.5, 44.5, { k: 3, dist: 15 }); ik.plant(37.6, 41.8, { s: 1.3 }); ik.plant(19.6, 47.2, { s: 1.3 }); }

  // ============================================================================================ WEST BAR, GROUND
  ik.wall('plaster', GW, 11.3, GW, 40, 0, H, { thick: 0.24, color: WALLC, openings: [{ at: 0.9, w: 1.6, y0: 0, y1: 2.4 }, { at: 3.3, w: 5.2, y0: 0.4, y1: 2.9, glass: 'glass' }] });
  ik.wall('plaster', XW, 40, GW, 40, 0, H, { thick: 0.24, color: WALLC }); ik.wall('plaster', XW, 30.15, GW, 30.15, 0, H, { thick: 0.24, color: WALLC });
  ik.wall('plaster', AX0, AZ1 - 0.1, AX0, 52, 0, H, { thick: 0.3, color: WALLC, openings: [{ at: 2, w: 2.2, y0: 0.9, y1: 3.3 }, { at: 8, w: 2.2, y0: 0.9, y1: 3.3 }, { at: 13, w: 2.2, y0: 0.9, y1: 3.3 }], window: 'window' });
  sign('Business Career Services', GW + 0.14, 2.7, 13, Math.PI / 2, 3, 0.3); ik.box('wood', GW + 0.12, 0, 34.4, GW + 0.17, 2.2, 35.6, { color: '#7a5233' }); sign('1005  Class in session', GW + 0.14, 2.5, 35, Math.PI / 2, 2.1, 0.26);
  { // ---- Business Career Services: reception, the mirror, two interview rooms
    const x0 = XW + 0.15, x1 = GW - 0.12;
    panels(x0, 11.5, x1, 30, CH, 5.4, 4.6); ik.light(-30, 3.5, 20, { k: 3.5, dist: 16 });
    ik.counter(-31.5, 15, 3, -Math.PI / 2, { body: 'wood', bodyColor: WOODC, register: false });
    npc(-32.6, 15, { ry: Math.PI / 2, pose: 'serve', name: 'Career coach', say: ['Mock interviews are in Room A. Speak when the confidence meter is high. That is also good advice in general.', 'Your resume should fit on one page. Yes, even yours.', 'Check the mirror before you go in. It is brutally honest about lanyards.'] });
    for (const z of [17.6]) ik.sofa(-24.5, z, 2.4, -Math.PI / 2, { color: '#3c4f6b' });
    ik.plant(-23, 19.3); ik.poster(-29, 2.0, 11.46, 1.0, 1.4, 0, { title: 'DRESS FOR', sub: 'the job you want', colors: [NAVY, ORANGE, '#f4ead8'] });
    // the mirror
    ik.box('wood', -26.9, 0.3, 11.44, -25.1, 2.3, 11.5, { color: '#5a3f2b' }); ik.box('glow', -26.8, 0.4, 11.5, -25.2, 2.2, 11.52, { color: new THREE.Color('#b9cbd6').multiplyScalar(0.8) }); ik.quad({ preset: 'glass', clear: 0.3 }, [-26.8, 0.4, 11.53], [-26.8, 2.2, 11.53], [-25.2, 2.2, 11.53], [-25.2, 0.4, 11.53]);
    const MIR = ['Verdict: business casual. The backpack says "student", the walk says "summer analyst".', 'Verdict: business... festive? The mirror suggests one fewer accessory.', 'Verdict: startup founder. Dangerous. Do not pitch the mirror.', 'Verdict: "smart casual", which is business casual that went to a liberal arts college.', 'Verdict: you look hireable. The mirror would know: it has seen eleven thousand quarter-zips.', 'Verdict: tuck status unclear. The mirror abstains.'];
    let mi = 0;
    ik.spot('bif-mirror', -26, 12.7, 'Check your outfit in the mirror', (g, s, I) => { toast(g, 'The honest mirror', MIR[mi++ % MIR.length]); bump('SUIT', 0.02); once(g, I, 'bif.mirror', 5, 'Dress check'); }, { r: 1.4 });
    // a rail of loaner blazers
    ik.tube('steel', [-37.6, 1.6, 12.4], [-34.4, 1.6, 12.4], 0.02); for (const x of [-37.6, -34.4]) ik.tube('steel', [x, 0, 12.4], [x, 1.6, 12.4], 0.02);
    for (let i = 0; i < 8; i++) ik.boxC('fabric', -37.3 + i * 0.38, 0.75, 12.4, 0.07, 0.8, 0.46, { color: ['#1c1c1f', NAVY, '#3a3f47', '#5b6470', '#1c1c1f', '#7a1f2b', NAVY, '#c9b79a'][i] });
    sign('Loaner blazers: return by Friday', -36, 2.0, 11.46, 0, 2.6, 0.24);
    // interview rooms
    ik.wall('plaster', XW, 20.15, GW, 20.15, 0, H, { thick: 0.2, color: WALLC, openings: [{ at: 3.0, w: 1.3, y0: 0, y1: 2.3 }, { at: 5.0, w: 2.2, y0: 0.9, y1: 2.5, glass: 'glass' }, { at: 11.0, w: 1.3, y0: 0, y1: 2.3 }, { at: 13.0, w: 2.2, y0: 0.9, y1: 2.5, glass: 'glass' }] });
    ik.wall('plaster', -30.15, 20.15, -30.15, 30.15, 0, H, { thick: 0.2, color: WALLC });
    sign('Interview Room A', -34.75, 2.6, 20.02, Math.PI, 1.6, 0.24); sign('Interview Room B', -26.75, 2.6, 20.02, Math.PI, 1.6, 0.24);
    ik.table(-34.3, 25.6, 1.8, 0.9); ik.officeChair(-34.3, 26.6, Math.PI); ik.chair(-34.3, 24.6, 0);
    npc(-34.3, 26.6, { ry: Math.PI, pose: 'sit', name: 'Recruiter' });
    ik.table(-26, 25.6, 1.8, 0.9); ik.officeChair(-26, 26.6, Math.PI); ik.chair(-26, 24.6, 0);
    npc(-26, 26.6, { ry: Math.PI, pose: 'type' }); npc(-26, 24.6, { ry: 0, pose: 'sit', name: 'Nervous candidate', say: ['I said my greatest weakness is chocolate. I think that went well? It did not go well.', 'They asked where I see myself in five years. I said "Tuesday". I do not know why.'] });
    // the mock interview: the screen behind the recruiter shows the question and a confidence meter
    const scr = dyn(-34.3, 2.2, 30.0, 3.4, 1.7, Math.PI, 640, 320);
    const QS = [['Tell me about yourself.', 'A crisp thirty seconds with a beginning, a middle and an internship. The recruiter nods.', 'You recite your resume, including the font. Acceptable.', 'You begin at birth. By minute four you have reached kindergarten.'],
      ['What is your greatest weakness?', 'You name a real one and how you are fixing it. Rare. The recruiter writes "!".', '"I work too hard." The recruiter has heard it forty times today.', '"Group projects. Also deadlines. Also mornings." Honest, at least.'],
      ['Why this firm?', 'You cite their work instead of their free snacks. Textbook.', '"Your values align with my values." Which values? Nobody asks.', 'You confidently name the firm across the street.'],
      ['How many squirrels live on the Main Quad?', 'Trees, times squirrels per tree, checked against the acorn supply. A beautiful estimate.', '"Twelve." Wrong, but you commit, and commitment counts.', '"All of them." The recruiter puts the pen down.'],
      ['Do you have any questions for me?', 'You ask about mentorship and the first ninety days. They beam.', '"What is the dress code?" "Business casual." "What does that mean?" Nobody knows.', '"Nope." The silence lasts one fiscal quarter.']];
    const IV = { on: false, q: 0, score: 0, ph: 0, v: 0, msg: 'Sit down across from the recruiter and press E to begin.', scr };
    const drawIV = () => { const g = scr.g, W = scr.W, Hh = scr.H; g.fillStyle = NAVY; g.fillRect(0, 0, W, Hh); g.fillStyle = ORANGE; g.fillRect(0, 0, W, 46); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 26px system-ui, sans-serif'; g.fillText(IV.on ? `MOCK INTERVIEW  ·  question ${IV.q + 1} of ${QS.length}` : 'MOCK INTERVIEW  ·  Room A', 18, 24);
      g.font = '700 30px system-ui, sans-serif'; g.fillStyle = '#fff'; const yy = wrap(g, IV.on ? QS[IV.q][0] : IV.msg, 24, 92, W - 48, 36);
      if (IV.on) { g.font = '500 20px system-ui, sans-serif'; g.fillStyle = '#c9d6ea'; g.fillText('Answer (E) when your confidence is high', 24, Math.max(yy + 14, 190)); g.fillStyle = '#0a1830'; g.fillRect(24, 232, W - 48, 44); g.fillStyle = 'rgba(57,224,107,0.35)'; g.fillRect(24 + (W - 48) * 0.78, 232, (W - 48) * 0.22, 44);
        g.fillStyle = IV.v > 0.78 ? '#39e06b' : IV.v > 0.45 ? '#ffd24a' : '#ff6b5e'; g.fillRect(24, 236, (W - 48) * IV.v, 36); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(24, 232, W - 48, 44); }
      scr.tex.needsUpdate = true; };
    MK.IV = IV; MK.drawIV = drawIV; drawIV();
    ik.spot('bif-interview', -34.3, 24.3, 'Mock interview: start / answer', (g, s, I) => {
      if (!IV.on) { IV.on = true; IV.q = 0; IV.score = 0; IV.ph = 0; sfx(g, a => a.blip(700, 0.1, 'sine', 0.08)); toast(g, 'Recruiter', '"Thanks for coming in. Five questions. Answer when you feel confident: I can tell." Watch the meter on the screen.', 4600); return; }
      const v = IV.v, tier = v > 0.78 ? 1 : v > 0.45 ? 2 : 3; IV.score += 3 - tier;
      sfx(g, a => tier === 1 ? a.blip(1320, 0.12, 'sine', 0.1) : tier === 2 ? a.blip(880, 0.1, 'triangle', 0.08) : a.thud());
      toast(g, ['', 'Strong answer', 'Fine answer', 'Oh no'][tier], QS[IV.q][tier], 4400);
      IV.q++; IV.ph = Math.random() * 3;
      if (IV.q >= QS.length) { IV.on = false; const sc = IV.score, top = sc >= 8, mid = sc >= 5;
        IV.msg = top ? `Offer extended (${sc}/10): Summer Analyst, Squirrel Capital Partners. Press E to interview again.` : mid ? `Second round (${sc}/10). Bring a different tie. Press E to try again.` : `"We will keep your resume on file." (${sc}/10) Press E to try again.`;
        bump('SUIT', top ? 0.1 : mid ? 0.03 : -0.06);
        setTimeout(() => { toast(g, 'Verdict', top ? `${sc} out of 10. "When can you start?" Offer extended: Summer Analyst at Squirrel Capital Partners. The signing bonus is paid in acorns.` : mid ? `${sc} out of 10. "We would like to see you for a second round." That is a yes with extra steps.` : `${sc} out of 10. "We will keep your resume on file." The file is warm and friendly, and you can try again right now.`, 6000); if (top) sfx(g, a => a.success()); }, 2800);
        if (mid) { if (!once(g, I, 'bif.interview', top ? 15 : 8, top ? 'Offer extended' : 'Second round')) { try { g.fun.award(top ? 3 : 1, 'Interview practice', { quiet: true }); } catch { /* */ } } }
      }
      drawIV();
    }, { r: 1.3 });
  }
  { // ---- auditorium foyer
    panels(XW, 40.2, AX0, 52, CH, 5, 4); ik.light(-28, 3.5, 46, { k: 3, dist: 15 });
    ik.wall('wood', XW, 52, AX0, 52, 0, 8.5, { thick: 0.3, color: WOODC, openings: [{ at: 4.6, w: 2.2, y0: 0, y1: 2.5 }, { at: 12.6, w: 2.2, y0: 0, y1: 2.5 }] });
    ik.text('DELOITTE AUDITORIUM', -28.7, 3.2, 51.82, { w: 7.5, h: 0.55, ry: Math.PI, bg: null, fg: '#f3e6c8', px: 128 });
    ik.text('', -28.7, 1.6, 51.83, { w: 2.6, h: 1.7, ry: Math.PI, bg: ORANGE, lines: [''], px: 256, draw: (g, W, Hh) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${Hh * 0.2}px system-ui`; g.fillText('PITCH NIGHT', W / 2, Hh * 0.22); g.fillStyle = NAVY; g.font = `700 ${Hh * 0.1}px system-ui`; g.fillText('Open podium. Seven slides.', W / 2, Hh * 0.46); g.fillText('The audience is honest.', W / 2, Hh * 0.6); g.font = `500 ${Hh * 0.075}px system-ui`; g.fillText('Walk down to the stage and press E', W / 2, Hh * 0.82); } });
    for (const x of [-36.5, -31]) ik.sofa(x, 41.2, 2.4, 0, { color: '#3c4f6b' }); ik.plant(-37.4, 50.8, { s: 1.4 }); ik.plant(-19, 41, { s: 1.4 });
    npc(-24, 44.5, { ry: -1.2, pose: 'stand', name: 'Usher', say: ['Doors are open. Seating is general, judgment is free.', 'Tip: do not rush your slides and do not make them wait. The room likes a slide every three to seven seconds.'] });
    npc(-33, 46, { pose: 'walk', path: [[-33, 46], [-21, 46], [-20, 37], [-21, 46]], speed: 1.1 });
  }

  // ============================================================================================ DELOITTE AUDITORIUM
  const PT = { on: false, i: 0, good: 0, last: 0, ov: 0, scr: null };
  {
    for (let i = 0; i < AUD.length - 1; i++) ik.wall('plaster', AUD[i][0], AUD[i][1], AUD[i + 1][0], AUD[i + 1][1], -3, 8.5, { thick: 0.3, color: i % 2 ? '#d9c9a8' : '#cfbf9d' });
    ik.ceiling('ceiling', -41.6, 52, -17.4, 86.5, 8.5, { color: '#3a3f47' });
    ik.floor('carpet', -37.5, 52.15, -19.8, 55.5, 0, { color: '#27324a' });
    const rowY = (i) => -0.3 * (i + 1), rowZ = (i) => 55.5 + 1.6 * i;
    const seats = [];
    for (let i = 0; i < 9; i++) { const z = rowZ(i), y = rowY(i);
      ik.floor('carpet', -41.4, z, -17.6, z + 1.6, y, { thick: 0.3, color: '#27324a' });
      for (const [a, b] of [[-40.6, -30.9], [-28.1, -18.4]]) { let lo = null, hi = null;
        for (let x = a + 0.35; x < b; x += 0.72) { if (!pip(x, z + 0.3, AUD) || !pip(x + (x < -29.5 ? -1.3 : 1.3), z + 0.6, AUD)) continue; lo = lo ?? x; hi = x; seats.push([x, z + 0.55, y]);
          ik.boxC('fabric', x, y + 0.36, z + 0.55, 0.56, 0.1, 0.5, { color: (i + Math.round(x)) % 5 ? '#27508f' : ORANGE }); ik.boxC('fabric', x, y + 0.4, z + 0.27, 0.56, 0.58, 0.09, { color: '#1f4179' }); ik.boxC('matte', x, y, z + 0.5, 0.08, 0.36, 0.3, { color: '#222' }); }
        if (lo !== null) ik.solidBox(lo - 0.3, z + 0.2, hi + 0.3, z + 0.85, y, y + 0.9); } }
    ik.floor('carpet', -41.4, rowZ(9), -17.6, 74, -2.7, { thick: 0.3, color: '#27324a' });
    ik.floor('oak', -41.4, 74, -17.6, 86.4, -2.3, { thick: 0.4 });
    for (const x of [-30.3, -28.7]) for (let i = 0; i < 9; i++) ik.box('glow', x - 0.03, rowY(i) + 0.005, rowZ(i) + 0.02, x + 0.03, rowY(i) + 0.012, rowZ(i) + 0.3, { color: new THREE.Color('#ffb060').multiplyScalar(1.5), skip: 'b' });
    // stage: podium, screen, wood back wall
    ik.box('wood', -36.8, -2.3, 83.0, -25.0, 6.2, 83.2, { color: '#7a5233' });
    ik.boxC('wood', -25.6, -2.3, 77.2, 0.8, 1.15, 0.6, { color: '#5a3a24', collide: [-2.3, -1.1] }); ik.boxC('glow', -25.6, -1.14, 77.2, 0.5, 0.02, 0.3, { color: new THREE.Color('#fff2cc').multiplyScalar(1.4) });
    PT.scr = dyn(-30.9, 1.3, 82.96, 9.2, 5.175, Math.PI, 768, 432, 0.92);
    for (let x = -37; x <= -22; x += 5) for (let z = 58; z <= 82; z += 6) ik.lightPanel(x, 8.48, z, 0.5, 0.5, { k: 2.2, color: '#ffe2b8' });
    ik.light(-29.5, 4.5, 66, { k: 14, dist: 30, color: '#ffe9cc' });
    // audience
    const pick = [3, 9, 17, 26, 31, 40, 57, 71, 83, 104];
    pick.forEach((k, j) => { const s = seats[(k * 3) % seats.length]; if (!s) return; npc(s[0], s[1] - 0.02, { y: s[2], ry: 0, pose: j % 4 === 1 ? 'type' : 'sit' }, 'aud'); });
    npc(-33.5, 76.5, { y: -2.3, ry: Math.PI + 0.5, pose: 'stand', name: 'Pitch night host', say: ['Podium is yours. Seven slides. Give each one three to seven seconds: faster and they cannot read it, slower and the phones come out.', 'Last week someone pitched "the Quad, but as a subscription". They got a standing ovation and a cease and desist.', 'If the whole room stands up, you are funded. If one person stands up, they are leaving.'] });
    const SL = [['SQUIRRL', 'Acorn logistics for the modern Quad', 'Seed round  ·  Pitch Night'],
      ['THE PROBLEM', 'A campus squirrel buries 10,000 acorns a year', 'and forgets where it put 74% of them.'],
      ['THE SOLUTION', 'An app.', '(It is always an app.)'],
      ['THE MARKET', 'TAM: every squirrel in Champaign-Urbana', 'SAM: the Quad.   SOM: that one by the Union.'],
      ['TRACTION', 'CHART', 'Users: 3 today, 3,000,000 by spring (projected)'],
      ['THE TEAM', 'One CS major, one finance major,', 'and a squirrel in an advisory role.'],
      ['THE ASK', '400 acorns for 10%', 'Use of funds: acorns.']];
    const drawPT = (title, a, b, foot) => { const g = PT.scr.g, W = PT.scr.W, Hh = PT.scr.H; g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, Hh); g.fillStyle = NAVY; g.fillRect(0, 0, W, 86); g.fillStyle = ORANGE; g.fillRect(0, 86, W, 8);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 52px system-ui, sans-serif'; g.fillText(title, 32, 46);
      g.fillStyle = '#1b2230'; g.textAlign = 'center';
      if (a === 'CHART') { g.strokeStyle = '#9aa0a6'; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 120); g.lineTo(120, 330); g.lineTo(660, 330); g.stroke(); g.strokeStyle = ORANGE; g.lineWidth = 8; g.beginPath(); g.moveTo(120, 322); g.lineTo(330, 316); g.lineTo(480, 300); g.quadraticCurveTo(600, 280, 650, 118); g.stroke(); g.fillStyle = NAVY; g.font = '700 24px system-ui'; g.fillText('you are here', 250, 296); g.fillText('hockey stick', 560, 150); }
      else { g.font = '700 44px system-ui, sans-serif'; g.fillText(a, W / 2, 200); }
      g.font = '500 32px system-ui, sans-serif'; g.fillStyle = '#3b4252'; g.fillText(b, W / 2, a === 'CHART' ? 372 : 276);
      if (foot) { g.fillStyle = '#7a8291'; g.font = '500 22px system-ui, sans-serif'; g.fillText(foot, W / 2, 408); }
      PT.scr.tex.needsUpdate = true; };
    drawPT('PITCH NIGHT', 'Open podium', 'Step up to the podium and press E', 'Tonight: you');
    const REACT = ['Someone in row three writes "app" and underlines it twice.', 'A professor nods slowly. In this building that is a standing ovation.', 'Gasps at the hockey stick. One person is overcome by the growth rate.', 'A hand goes up. It is a stretch, not a question. You carry on.', 'A recruiter in the back whispers "synergy" to nobody.', 'Row five is doing the maths on a napkin. The napkin agrees with you.', 'The squirrel advisor gets a warm laugh. It always does.'];
    ik.spot('bif-pitch', -25.6, 76.3, 'Pitch at the podium: start / next slide', (g, s, I) => {
      const now = clock;
      if (!PT.on) { PT.on = true; PT.i = 0; PT.good = 0; PT.last = now; drawPT(...SL[0], 'slide 1 of 7'); sfx(g, a => a.blip(660, 0.1, 'sine', 0.08)); toast(g, 'Pitch night', 'The lights dim. Seven slides. Give each one three to seven seconds, then press E for the next.', 4200); return; }
      const dt = now - PT.last; PT.last = now; const ok = dt >= 2.5 && dt <= 8; if (ok) PT.good++;
      PT.i++;
      if (PT.i < SL.length) { drawPT(...SL[PT.i], `slide ${PT.i + 1} of 7`); sfx(g, a => a.tick()); toast(g, ok ? 'The room is with you' : dt < 2.5 ? 'Too fast' : 'Too slow', ok ? REACT[(PT.i + PT.good) % REACT.length] : dt < 2.5 ? 'Nobody finished reading that slide. A man in row two is still on the title.' : 'A phone lights up in row four. Then another. Keep it moving.', 3200); return; }
      PT.on = false; const sc = PT.good, win = sc >= 6; bump('PTCH', win ? 0.15 : sc >= 4 ? 0.04 : -0.08); if (win) { PT.ov = 6; bump('SQRL', 0.08); sfx(g, a => a.success()); }
      drawPT(win ? 'FUNDED' : sc >= 4 ? 'INTERESTING' : 'THANK YOU', win ? 'Term sheet: 400 acorns for 10%' : sc >= 4 ? '"Send us the deck."' : '"We will circle back."', win ? 'The whole room is on its feet.' : 'Press E at the podium to pitch again', `pacing: ${sc} of 7 slides landed`);
      toast(g, 'Pitch night', win ? `${sc} of 7 slides landed. The room stands up. A term sheet appears, signed in what might be peanut butter. PTCH and SQRL jump on the tape.` : sc >= 4 ? `${sc} of 7 slides landed. Polite applause and three business cards. "Send us the deck" is the most hopeful sentence in venture capital.` : `${sc} of 7 slides landed. "We will circle back." They will not circle back. The podium is still open, though.`, 6200);
      if (sc >= 4) { if (!once(g, I, 'bif.pitch', win ? 15 : 8, win ? 'Funded at pitch night' : 'Pitched at pitch night')) { try { g.fun.award(win ? 3 : 1, 'Pitch practice', { quiet: true }); } catch { /* */ } } }
    }, { r: 1.4, y: -2.3 });
  }

  // ============================================================================================ CASE COMPETITION (in the case classroom)
  const CS = { on: false, t: 0, got: 0, scr: null, sheets: [] };
  {
    CS.scr = dyn(30.8, 2.35, 11.47, 4.6, 2.3, 0, 512, 256);
    const SH = [[23.6, 18.4, 0.3], [38.0, 20.8, 0.6], [23.7, 25.4, 1.2], [38.0, 25.5, 1.2]], NM = ['Exhibit A: the market', 'Exhibit B: the costs', 'Exhibit C: the competition', 'Exhibit D: the appendix nobody reads'];
    const paper = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.1), side: THREE.DoubleSide });
    const drawCS = (a, b) => { const g = CS.scr.g, W = CS.scr.W, Hh = CS.scr.H; g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, W, Hh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ORANGE; g.font = '800 30px system-ui'; g.fillText('CASE COMPETITION', W / 2, 36); g.fillStyle = '#fff'; g.font = '800 96px ui-monospace, Menlo, monospace'; g.fillText(a, W / 2, 128); g.font = '500 24px system-ui'; g.fillStyle = '#c9d6ea'; g.fillText(b, W / 2, 216); CS.scr.tex.needsUpdate = true; };
    CS.draw = drawCS; drawCS('0:45', 'Start at the lectern');
    SH.forEach(([x, z, y], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), paper); m.position.set(x, y + 1.25, z); m.visible = false; ik.root.add(m); CS.sheets.push(m);
      ik.spot('bif-sheet' + i, x, z, `Grab ${NM[i]}`, (g, s, I) => { if (!CS.on || !m.visible) return; m.visible = false; I.flags['spot:bif-sheet' + i] = false; CS.got++; sfx(g, a => a.blip(900 + CS.got * 140, 0.08, 'sine', 0.1)); toast(g, NM[i], CS.got >= 4 ? 'That is all four. Back to the lectern and present!' : `${CS.got} of 4. Keep moving.`, 1800); }, { r: 1.5, y, hidden: true }); });
    const stop = (I) => { CS.on = false; CS.sheets.forEach((m, i) => { m.visible = false; I.flags['spot:bif-sheet' + i] = false; }); };
    CS.stop = stop;
    ik.spot('bif-case', 30.8, 15.5, 'Case competition: start / present', (g, s, I) => {
      if (!CS.on) { CS.on = true; CS.t = 45; CS.got = 0; CS.warn = false; CS.sheets.forEach((m, i) => { m.visible = true; I.flags['spot:bif-sheet' + i] = true; }); sfx(g, a => a.blip(520, 0.2, 'square', 0.07)); toast(g, 'Case competition', 'Forty-five seconds. Four exhibits are glowing around the tiers: grab them all, then come back here and present.', 4200); return; }
      if (CS.got < 4) { toast(g, 'Professor of Strategy', `"You have ${CS.got} of 4 exhibits. I will wait. The clock will not."`, 2400); return; }
      const left = CS.t; stop(I); const best = Math.max(I.flags['bif.caseBest'] || 0, Math.round(left * 10) / 10); I.setFlag('bif.caseBest', best);
      drawCS('WON', `${left.toFixed(1)} s to spare  ·  best ${best.toFixed(1)} s`); sfx(g, a => a.success()); bump('QUAD', 0.05);
      toast(g, 'Case competition', `You present with ${left.toFixed(1)} seconds to spare. Recommendation: "sell the acorns, keep the subscription." The professor says "because?" and you have a number ready.`, 5600);
      if (!once(g, I, 'bif.case', 15, 'Won the case competition')) { try { g.fun.award(left > 15 ? 4 : 2, 'Case practice', { quiet: true }); } catch { /* */ } }
    }, { r: 1.5 });
  }

  // ============================================================================================ per-frame: the market, the meters, the clocks, the crowd
  ctx.interiors && ctx.interiors.on && ctx.interiors.on('exit', ({ id }) => { if (id !== 'bif') return; if (CS.on) CS.stop(ctx.interiors); PT.on = false; MK.IV.on = false; MK.pos = null; });
  let lastY = 0;
  ik.onUpdate((dt, t, game, it) => {
    // ---- stocks: a random walk plus whatever you just did
    clock += dt; if (skyMat) { const d = 0.07 + 0.9 * (1 - U.uNight.value); skyMat.color.setScalar(d); skyLid.color.set('#5f97d4').multiplyScalar(d); for (const m of skySide) m.color.set('#6fa2d8').multiplyScalar(d); }
    MK.t -= dt; tick.tex.offset.x = (tick.tex.offset.x + dt * 0.035) % 1; MK.rally = Math.max(0, MK.rally - dt);
    const P = game.player;
    if (P.speed > 4) bump('LIFT', dt * 0.004);
    if (MK.t <= 0) { MK.t = 1.1;
      for (const s of MK.st) { const k = (Math.random() - 0.5) * 0.024 + (MK.rally > 0 ? 0.006 : 0) + s.b * 0.5; s.b *= 0.5; s.p = Math.max(0.5, s.p * (1 + k)); if (Math.random() < 0.04) s.p += (s.o - s.p) * 0.2; }
      let pts = 0; try { pts = game.fun.s.pts || 0; } catch { /* */ } MK.st[0].p = Math.max(1, 5 + pts / 10); if (!MK.acrn0) { MK.acrn0 = true; MK.st[0].o = MK.st[0].p; }
      MK.hist.push(MK.st[1].p); if (MK.hist.length > 70) MK.hist.shift();
      drawTicker();
      const b = MK.board; if (b) { const g = b.g, W = b.W, Hh = b.H, hh = MK.hist, lo = Math.min(...hh, MK.pos ? MK.pos.p : 1e9) * 0.995, hi = Math.max(...hh, MK.pos ? MK.pos.p : 0) * 1.005;
        g.fillStyle = '#060a0f'; g.fillRect(0, 0, W, Hh); g.strokeStyle = '#16212e'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, Hh * i / 6); g.lineTo(W, Hh * i / 6); g.stroke(); }
        const X = (i) => 20 + (W - 150) * i / 69, Y = (p) => Hh - 24 - (Hh - 80) * (p - lo) / Math.max(0.01, hi - lo);
        const up = hh[hh.length - 1] >= hh[0]; g.strokeStyle = up ? '#39e06b' : '#ff4d4d'; g.lineWidth = 3; g.beginPath(); hh.forEach((p, i) => i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p))); g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 30px ui-monospace, Menlo, monospace'; g.fillText('SQRL  Squirrel Capital', 20, 26); g.textAlign = 'right'; g.fillStyle = up ? '#39e06b' : '#ff4d4d'; g.fillText(MK.st[1].p.toFixed(2), W - 16, 26);
        if (MK.pos) { g.strokeStyle = '#ffd24a'; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(0, Y(MK.pos.p)); g.lineTo(W - 130, Y(MK.pos.p)); g.stroke(); g.setLineDash([]); const pl = MK.st[1].p - MK.pos.p; g.fillStyle = '#ffd24a'; g.font = '700 20px ui-monospace, Menlo, monospace'; g.fillText(`YOU ${MK.pos.p.toFixed(2)}`, W - 12, 70); g.fillStyle = pl >= 0 ? '#39e06b' : '#ff4d4d'; g.fillText(`P/L ${pl >= 0 ? '+' : ''}${pl.toFixed(2)}`, W - 12, 98); }
        else { g.fillStyle = '#8fa3bd'; g.font = '600 18px system-ui'; g.fillText(MK.rally > 0 ? 'RALLY' : 'paper trading', W - 12, 70); }
        b.tex.needsUpdate = true; }
    }
    // ---- the bell swings, the traders cheer
    if (MK.bellA > 0.01) { MK.bellA *= Math.exp(-dt * 1.3); MK.bell.rotation.z = Math.sin(t * 13) * 0.5 * MK.bellA; } else if (MK.bell) MK.bell.rotation.z = 0;
    if (MK.cheer > 0) { MK.cheer -= dt; for (const n of it.npcs) if (n.def.tag === 'trader') { n.holder.position.y = Math.abs(Math.sin(t * 9 + n.ph)) * 0.12; for (const a of n.ch.arms || []) { a.sh.rotation.x = -2.7; a.sh.rotation.z = a.s * (0.3 + 0.2 * Math.sin(t * 12 + n.ph)); a.el.rotation.x = -0.3; } if (MK.cheer <= 0) n.holder.position.y = 0; } }
    // ---- interview meter
    const IV = MK.IV; if (IV.on) { IV.ph += dt * (2.2 + IV.q * 0.45); IV.v = 0.5 + 0.5 * Math.sin(IV.ph); IV.acc = (IV.acc || 0) + dt; if (IV.acc > 0.05) { IV.acc = 0; MK.drawIV(); } }
    // ---- case clock and floating exhibits
    if (CS.on) { CS.t -= dt; CS.acc = (CS.acc || 0) + dt; CS.sheets.forEach((m, i) => { m.rotation.y = t * 2 + i; m.position.y += Math.sin(t * 3 + i) * 0.002; });
      if (CS.acc > 0.1) { CS.acc = 0; CS.draw(`0:${String(Math.max(0, Math.ceil(CS.t))).padStart(2, '0')}`, `${CS.got} of 4 exhibits`); }
      if (CS.t < 10 && !CS.warn) { CS.warn = true; toast(game, 'Ten seconds', 'The professor taps a watch that is not there.', 1800); }
      if (CS.t <= 0) { CS.stop(game.interiors); CS.draw('0:00', 'Time. Press E at the lectern to retry'); sfx(game, a => a.thud()); toast(game, 'Time!', '"Pencils down." You were holding ' + CS.got + ' of 4 exhibits and a strong opinion. Try again at the lectern.', 4200); } }
    // ---- standing ovation
    if (PT.ov > 0) { PT.ov -= dt; for (const n of it.npcs) if (n.def.tag === 'aud') { if (PT.ov > 0) { n.def.pose0 = n.def.pose0 || n.def.pose; n.def.pose = 'stand'; n.holder.position.y = n.def.y + Math.abs(Math.sin(t * 8 + n.ph)) * 0.14; for (const a of n.ch.arms || []) { a.sh.rotation.x = -2.5; a.sh.rotation.z = a.s * (0.2 + 0.25 * Math.sin(t * 15 + n.ph)); a.el.rotation.x = -0.5; } } else { n.def.pose = n.def.pose0 || 'sit'; n.holder.position.y = n.def.y; } } }
    // ---- a hint the first time you reach the top floor
    if (P.pos.y > 12 && lastY <= 12 && !game.interiors.flags['bif.card'] && !MK.hint4) { MK.hint4 = true; toast(game, 'Level 4', 'The clerestory lounge. Quiet. At the east end there is a door with a card reader and no room number.', 4200); }
    lastY = P.pos.y;
  });
}
