// Florida Avenue Residence Halls (Oglesby and Trelease towers, 1966-67, and their shared dining building) and the
// Pennsylvania Avenue Residence Halls (Babcock, Blaisdell, Carr and Saunders, 1962, round a central dining hall),
// modelled from Commons photos of Oglesby, Trelease and Babcock and the satellite view:
//  - the towers: twelve-bay long fronts of dark grey-green enamel spandrel panels under bands of white-framed windows,
//    split by slim white aluminium fins that run from the ground to the roof; a blank green crown band with two narrow
//    vertical slots per bay; the narrow ends are plain red-brick slabs standing a little proud; glass doors at the
//    foot of the long fronts.
//  - the PAR halls: the same system four storeys high over a red-brick base course, white fins and coping, window air
//    conditioners in many windows, red-brick end walls.
//  - the dining buildings: low red-brick blocks with big windows; FAR's under grey hipped roofs with hipped corner
//    pavilions, PAR's flat-roofed with a central skylight monitor (inferred from the satellite view).
export const meta = { name: 'Florida Avenue and Pennsylvania Avenue Residence Halls', osm: ['w207368328', 'w207368329', 'w227830853', 'w151319700', 'w151319697', 'w151319706', 'w151319705', 'w151319707'] };
import { makeHall } from './hall-kit.js';

export function* build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const C = { green: '#55665e', greenD: '#46554e', fin: '#e4e6e3', frame: '#eef0ee', brick: '#7c3c2d', brickP: '#7a4030', cope: '#d9dbd8', glass: '#1d262b', conc: '#c3bdb2', ac: '#dcdcd6', slate: '#62676a', white: '#efeee9' };
  const rnd = H.mkRnd(29);
  yield;

  // the fin curtain wall on face F between u0 and u1: rows of [sill, head] window bands over green spandrels from y0 to
  // the top of the last row, then a green crown up to yt (with slots if 'slots'); fins every bay
  function finWall(F, u0, u1, y0, rows, yt, bays, o = {}) {
    const bw = (u1 - u0) / bays, P = -0.02;
    // spandrel field (one plane), with the window bands cut through it
    const holes = [];
    for (let b = 0; b < bays; b++) for (const [s, h] of rows) holes.push({ u0: u0 + b * bw + 0.09, u1: u0 + (b + 1) * bw - 0.09, y0: s, y1: h, D: 0.12, rc: C.frame, rM: MT, g: C.glass });
    H.wall(TR, C.green, F, u0, u1, y0, yt, P, holes);
    // panel joints
    for (const [s] of rows) H.fq(TR, C.greenD, F, u0, u1, s - 0.08, s - 0.04, P - 0.004);
    for (const h of holes) {
      const n = Math.max(2, Math.round((h.u1 - h.u0) / (o.pane || 0.95))), w = h.u1 - h.u0, ms = [];
      for (let k = 1; k < n; k++) ms.push(h.u0 + w * k / n);
      H.sash(MT, C.frame, F, h, P + 0.1, 0.06, ms, o.transom ? [h.y0 + (h.y1 - h.y0) * 0.35] : [], 0.05);
      if (o.ac && rnd() < o.ac) { const k = Math.floor(rnd() * (n - 0.01)), ua = h.u0 + w * (k + 0.5) / n; H.fbx(MT, C.ac, F, ua - 0.3, ua + 0.3, h.y0 + 0.02, h.y0 + 0.42, -0.3, P + 0.1); H.fbx(MT, '#9fa09b', F, ua - 0.26, ua + 0.26, h.y0 + 0.07, h.y0 + 0.38, -0.31, -0.3); }
    }
    // crown slots
    if (o.slots) for (let b = 0; b < bays; b++) for (const t of [0.4, 0.62]) {
      const u = u0 + (b + t) * bw, sy = yt - (yt - rows[rows.length - 1][1]) * 0.75;
      H.wall(TR, C.green, F, u - 0.08, u + 0.08, sy, sy + 1.6, P - 0.002, []);
      H.fq(GL, '#cfd3d2', F, u - 0.07, u + 0.07, sy + 0.05, sy + 1.55, P - 0.003);
    }
    // fins
    for (let b = 0; b <= bays; b++) { const u = u0 + b * bw; H.fbx(MT, C.fin, F, u - 0.09, u + 0.09, y0, yt + 0.05, P - 0.32, P + 0.02); }
    H.slab(MT, C.cope, F, u0 - 0.1, u1 + 0.1, yt, yt + 0.22, P - 0.36, 0.3);
  }

  // ================================================================ FAR towers
  function tower(o) {
    const { x0, x1, z0, z1, ex0, ex1 } = o;
    const R = H.rectFrames(x0, x1, z0, z1), YT = 39.2;
    const rows = []; for (let i = 0; i < 12; i++) { const s = 1.0 + i * 2.9; rows.push([s + 1.75, s + 2.75]); }
    rows[0] = [1.0, 2.75];
    for (const k of ['N', 'S']) {
      const [F, L] = R[k];
      finWall(F, 0, L, 0, rows, YT, 12, { slots: true, pane: 1.0 });
      // glass doors in the middle bay, a concrete landing
      const dU = L / 2 + L / 24;
      H.fbx(MT, '#2f3336', F, dU - 1.25, dU + 1.25, 0, 2.6, -0.05, 0.12); H.fq(GL, C.glass, F, dU - 1.12, dU - 0.05, 0.05, 2.45, -0.06); H.fq(GL, C.glass, F, dU + 0.05, dU + 1.12, 0.05, 2.45, -0.06);
      H.slab(TR, C.conc, F, dU - 2.5, dU + 2.5, 0, 0.12, -2.5, 0);
    }
    // the narrow ends: the curtain wall returns at each side, the brick slab stands proud between
    for (const k of ['E', 'W']) {
      const [F, L] = R[k], a = k === 'E' ? [z1 - o.ez1E, z1 - o.ez0E] : [o.ez0W - z0, o.ez1W - z0];
      finWall(F, 0, a[0], 0, rows, YT, 1, { pane: 1.0 }); finWall(F, a[1], L, 0, rows, YT, 1, { pane: 1.0 });
      const d = k === 'E' ? ex1 - x1 : x0 - ex0;
      H.slab(BR, C.brick, F, a[0], a[1], 0, YT - 0.4, -d, 0.5);
      H.slab(MT, C.cope, F, a[0] - 0.05, a[1] + 0.05, YT - 0.4, YT - 0.25, -d - 0.05, 0.55);
      H.fbx(MT, '#2f3336', F, (a[0] + a[1]) / 2 - 0.55, (a[0] + a[1]) / 2 + 0.55, 0, 2.2, -d - 0.03, -d + 0.02);
    }
    H.ext(RF, '#7d7f80', H.rr(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), YT - 0.4, YT + 0.1);
    H.bx(MT, '#a3a7a8', (x0 + x1) / 2 - 6, (x0 + x1) / 2 + 6, YT + 0.1, YT + 3.0, z0 + 6, z1 - 6);   // mechanical penthouse
    H.bx(MT, '#8a8e8f', (x0 + x1) / 2 - 6.2, (x0 + x1) / 2 + 6.2, YT + 3.0, YT + 3.15, z0 + 5.8, z1 - 5.8);
    for (const s of [-1, 1]) H.cyl(MT, '#2c2e30', 0.06, 0.06, 4, (x0 + x1) / 2 + s * 14, YT + 0.1, (z0 + z1) / 2, 6);
  }
  tower({ x0: 464.3, x1: 502.8, z0: 920.0, z1: 940.7, ex0: 461.5, ex1: 506.0, ez0E: 923.0, ez1E: 936.9, ez0W: 923.7, ez1W: 938.3 });   // Oglesby
  yield;
  tower({ x0: 563.6, x1: 601.8, z0: 918.2, z1: 938.2, ex0: 560.9, ex1: 605.4, ez0E: 921.3, ez1E: 935.0, ez0W: 921.9, ez1W: 935.6 });   // Trelease
  yield;

  // ================================================================ FAR dining building (2 storeys, hipped roofs)
  {
    const ring = [[560.9, 931.7], [555.7, 931.8], [555.9, 960.8], [559.5, 960.8], [559.5, 953.2], [577.4, 953.1], [577.4, 970.8], [559.6, 970.9], [559.5, 964.5], [555.8, 964.5], [555.9, 986.4], [511.6, 986.6], [511.5, 965.5], [508.4, 965.5], [508.4, 972.3], [490.1, 972.4], [490, 954.1], [508.3, 954], [508.3, 960.4], [511.6, 960.4], [511.5, 936.9], [506.1, 936.9], [506, 923], [511.4, 923], [511.4, 913.4], [529.8, 913.3], [529.7, 907.9], [525.6, 907.9], [525.6, 897.6], [541.8, 897.6], [541.8, 907.8], [538.3, 907.8], [538.3, 913.3], [555.7, 913.2], [555.7, 921.9], [560.9, 921.9]];
    H.hall(ring, { floors: [0, 4.4], top: 8.4, base: 0.6, gSill: 0.6, brick: C.brickP, ww: 2.2, bay: 3.6, head: 0.4, noRoof: true, noCope: true, C: { stone: '#cfc8bb', frame: C.white },
      doors: [[533.7, 897.6], [533.7, 986.5]], seed: 31 });
    const hipR = (x0, x1, z0, z1, p) => H.hip(RF, C.slate, x0, x1, z0, z1, 8.4, p * (Math.min(x1 - x0, z1 - z0) / 2 + 0.6), 0.6, C.white, '#dcdad3');
    hipR(511.5, 555.8, 913.3, 986.5, 0.42); hipR(490.1, 508.4, 954.1, 972.3, 0.6); hipR(559.5, 577.4, 953.1, 970.8, 0.6); hipR(525.6, 541.8, 897.6, 913.3, 0.42);
    H.bx(RF, C.slate, 506, 512, 8.0, 8.5, 922.9, 937); H.bx(RF, C.slate, 555.6, 561, 8.0, 8.5, 921.8, 931.8); H.bx(RF, C.slate, 508.3, 512, 8.0, 8.5, 960.3, 965.6); H.bx(RF, C.slate, 555.7, 559.6, 8.0, 8.5, 960.7, 964.6);
    // a rooftop cupola vent on the ridge
    H.bx(MT, '#9ea2a3', 531.5, 536, 8.4 + 9.2, 8.4 + 10.6, 945, 955); H.hip(RF, C.slate, 531.5, 536, 945, 955, 8.4 + 10.6, 1.0, 0.2, C.white, '#dcdad3');
  }

  // ================================================================ PAR halls (4 storeys) and dining
  function parHall(x0, x1, z0, z1, name) {
    const R = H.rectFrames(x0, x1, z0, z1), YT = 13.3;
    const rows = []; for (let i = 0; i < 4; i++) { const s = 1.25 + i * 3.0; rows.push([s + 1.15, s + 2.75]); }
    for (const k of ['N', 'S']) {
      const [F, L] = R[k], bays = Math.round((L - 2) / 3.7);
      H.wall(BR, C.brick, F, 0, L, 0, 1.25, 0, []);
      H.slab(TR, C.conc, F, 0, L, 1.18, 1.3, -0.04, 0);
      finWall(F, 0, L, 1.3, rows, YT, bays, { ac: 0.5, transom: true, pane: 1.15 });
      if (name && k === 'S') H.letters(MT, '#2a2c2e', F, name, L / 2, 0.45, 0.32, -0.02, 0.03);
    }
    for (const k of ['E', 'W']) {
      const [F, L] = R[k];
      H.wall(BR, C.brick, F, 0, L, 0, YT, 0, [{ u0: L / 2 - 0.9, u1: L / 2 + 0.9, y0: 0, y1: 2.4, D: 0.3, g: null }]);
      H.fq(GL, C.glass, F, L / 2 - 0.9, L / 2 + 0.9, 0, 2.4, 0.3); H.sash(MT, '#2f3336', F, { u0: L / 2 - 0.9, u1: L / 2 + 0.9, y0: 0, y1: 2.4 }, 0.28, 0.07, [L / 2], [2.0]);
      H.slab(MT, C.cope, F, -0.05, L + 0.05, YT, YT + 0.22, -0.06, 0.3);
      H.slab(MT, C.white, F, L / 2 - 1.6, L / 2 + 1.6, 2.6, 2.8, -1.8, 0);
      // stair windows: a slot over the door
      for (let i = 1; i < 4; i++) { const y = 1.25 + i * 3.0 + 0.6; H.fq(GL, C.glass, F, L / 2 - 0.45, L / 2 + 0.45, y, y + 1.6, -0.01); H.sash(MT, C.frame, F, { u0: L / 2 - 0.45, u1: L / 2 + 0.45, y0: y, y1: y + 1.6 }, -0.02, 0.05, [], [y + 0.8], 0.04); }
    }
    H.ext(RF, '#5f6264', H.rr(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), YT - 0.4, YT + 0.1);
    H.rtu((x0 + x1) / 2 - 8, (z0 + z1) / 2, 2.5, 2, YT + 0.1, 1.1); H.rtu((x0 + x1) / 2 + 9, (z0 + z1) / 2, 2.5, 2, YT + 0.1, 1.1);
  }
  parHall(503.6, 557.7, 772.0, 790.4, 'Carr Hall');
  yield;
  parHall(603.3, 657.2, 771.4, 789.5, 'Blaisdell Hall');
  parHall(504.4, 558.4, 835.1, 852.9, 'Babcock Hall');
  yield;
  parHall(603.2, 657.5, 833.9, 852.1, 'Saunders Hall');
  {
    const ring = [[554.6, 831.9], [554, 793.3], [606.6, 792.5], [607.2, 831.2], [592.4, 831.4], [592.5, 841.9], [585.7, 842], [585.6, 837.7], [568.9, 838], [568.8, 831.7]];
    H.hall(ring, { floors: [0, 4.4], top: 8.6, base: 0.6, gSill: 0.6, brick: C.brick, ww: 2.0, bay: 3.6, head: 0.4, C: { stone: '#cfc8bb', frame: C.white }, cope: '#d9dbd8', roofCol: '#5f6264',
      doors: [[578, 838], [580.3, 792.9]], rtus: [[562, 800, 3, 2.5], [600, 825, 3, 2.5]], seed: 37 });
    H.bx(GL, '#2a3a44', 572, 588, 8.7, 10.6, 800, 815); for (let x = 572; x <= 588; x += 1.6) H.bx(MT, C.fin, x - 0.06, x + 0.06, 8.7, 10.6, 799.9, 815.1);
    H.bx(MT, C.cope, 571.7, 588.3, 10.6, 10.85, 799.7, 815.3);
  }

  return { object: yield* H.finishSteps({ roofKind: 6 }) };
}
