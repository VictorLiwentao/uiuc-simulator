// The Quad planet: the first of the worlds behind the Observatory's telescope. The lens has come apart and the squirrels
// have run off with the glass: one piece on the lawn, one on the brick walk, one up on the dome. The band's
// big drum throws you from the walk to the dome, and a frisbee goes to the last little hill, where the ring waits for its glass. Data and what things do; draw.js has how they look.
import * as THREE from 'three';
const v = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
// a direction by latitude and longitude (90: the top)
export const dir = (lat, lon) => v(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D));
const Y = 400;   // (high over the campus, so nothing down there minds)

export function quadPlanet() {
  const A = { id: 'lawn', name: 'The Lawn', c: v(0, Y, 0), R: 11, kind: 'grass' }, toB = dir(8, 128), B = { id: 'walk', name: 'The Walk', R: 6, kind: 'brick' }; B.c = A.c.clone().addScaledVector(toB, A.R + B.R + 4.4);
  const toC = v(0.45, 0.78, -0.42).normalize(), C = { id: 'dome', name: 'The Dome', R: 8, kind: 'stone' }; C.c = B.c.clone().addScaledVector(toC, B.R + C.R + 13.2);
  const E = { id: 'hill', name: 'The Hilltop', R: 4.6, kind: 'grass' }; E.c = C.c.clone().add(v(-34, 17, 22));
  const elms = [[52, 35, 1], [48, 160, 0.9], [38, 262, 1.05], [-12, 318, 0.95], [-18, 62, 1], [-40, 190, 1.05], [-62, 300, 0.9]];
  A.solids = [
    ...elms.map(([a, o, s]) => ({ k: 'cyl', d: dir(a, o), r: 0.36 * s, h: 5, thin: true, look: 'elm', s })),
    ...[[70, 100, 40], [66, 280, -30], [8, 20, 90], [4, 235, 0], [-30, 120, 60], [-70, 90, 10]].map(([a, o, t]) => ({ k: 'box', d: dir(a, o), t: dir(a + 25, o + t), w: 0.32, l: 0.95, h: 0.47, look: 'bench' })),
    ...[[20, 88, 0], [20, 170, 0], [-52, 20, 40], [28, 330, 20]].map(([a, o, t]) => ({ k: 'box', d: dir(a, o), t: dir(a + 25, o + t), w: 0.5, l: 1.7, h: 0.95, look: 'hedge' })),
    { k: 'box', d: toB, t: v(0, 1, 0), w: 1.25, l: 1.25, h: 1.25, look: 'plinth' }, { k: 'box', d: dir(-7, 119), t: dir(40, 119), w: 0.9, l: 0.9, h: 0.62, look: 'plinth' },
  ];
  const lampDirs = [toC.clone().applyAxisAngle(v(1, 0, 0), 62 * D), toC.clone().applyAxisAngle(v(0, 0, 1), 78 * D), toC.clone().applyAxisAngle(v(0.7, 0, 0.7), -84 * D), toC.clone().applyAxisAngle(v(1, 0, -0.4).normalize(), -128 * D)];
  B.plates = lampDirs.map((d, i) => ({ i, d: d.normalize(), r: 0.95, lit: 0 }));
  B.solids = [
    ...B.plates.map((p) => { const t = v(0.3, 1, 0.2).cross(p.d).normalize(); return { k: 'cyl', d: p.d.clone().addScaledVector(t, 1.75 / B.R).normalize(), r: 0.13, h: 3, thin: true, look: 'lamp', plate: p.i }; }),
    { k: 'cyl', d: toC.clone(), r: 1.35, h: 0.55, look: 'drum', drum: 17.2, needs: 'lamps' }, { k: 'box', d: toB.clone().negate(), t: v(0, 1, 0), w: 1.1, l: 1.1, h: 1.25, look: 'plinth' },
  ];
  const nC = v(-0.72, 0.62, 0.3).normalize();   // (the dome's top leans towards the hilltop)
  C.top = nC;
  C.solids = [{ k: 'cap', d: nC, r: 11.6, h: 1.5, look: 'terrace' }, { k: 'cap', d: nC, r: 8.1, h: 3.2, look: 'terrace' }, { k: 'cap', d: nC, r: 4.9, h: 5.0, look: 'terrace' }, { k: 'cyl', d: nC, r: 1.5, h: 7.3, look: 'dome', thin: true },
    { k: 'cyl', d: toC.clone().negate().applyAxisAngle(toC.clone().negate().cross(nC).normalize(), -0.4), r: 1.35, h: 0.55, look: 'drum', drum: 17.2 }];   // (the way back down)
  const t0 = v(0, 1, 0).cross(nC).normalize(), t1 = nC.clone().cross(t0).normalize(); C.rolls = [20, 95, 165, 240, 310].map((a, i) => ({ dir: t0.clone().multiplyScalar(Math.cos(a * D)).addScaledVector(t1, Math.sin(a * D)), phase: i * 0.83, T: 5.2 }));
  // the frisbee: from beside the dome's top to the hilltop and back
  const side = E.c.clone().sub(C.c); side.addScaledVector(nC, -side.dot(nC)).normalize(); const dock = C.c.clone().addScaledVector(nC.clone().multiplyScalar(Math.cos(0.5)).addScaledVector(side, Math.sin(0.5)).normalize(), C.R + 5.25);
  const eUp = v(0.35, 0.86, -0.36).normalize(), land = E.c.clone().addScaledVector(eUp, E.R + 1.5).addScaledVector(v(1, 0, -0.6).normalize(), 1.4);
  const path = new THREE.CatmullRomCurve3([dock, dock.clone().addScaledVector(side, 7).addScaledVector(nC, 2.5), C.c.clone().lerp(E.c, 0.55).add(v(6, 13, 8)), E.c.clone().add(v(12, 11, -2)), land], false, 'centripetal');
  const disc = { id: 'frisbee', slab: true, c: dock.clone(), up: nC.clone(), r: 1.9, look: 'frisbee', path, u: 0, T: 9.5, home: dock.clone(), upA: nC.clone(), upB: v(0.45, 0.88, -0.1).normalize() };
  E.solids = [{ k: 'cyl', d: v(-0.2, 0.92, 0.32).normalize(), r: 1.35, h: 0.55, look: 'drum', drum: 13.5 }]; E.ring = E.solids[0].d.clone().normalize(); E.ringH = 4.2;
  // golden elm leaves
  const leaves = [], on = (b, d, h = 0.9) => leaves.push(b.c.clone().addScaledVector(d.clone().normalize(), b.R + h)), arc = (b, a, c, n, h, hop = 0) => { const q = new THREE.Quaternion().setFromUnitVectors(a, c), i0 = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; on(b, a.clone().applyQuaternion(i0.clone().slerp(q, u)), h + hop * Math.sin(u * Math.PI)); } };
  arc(A, dir(74, 0), dir(28, 0), 5, 0.9); arc(A, dir(-10, 0), dir(-55, 350), 5, 0.9, 1.4); arc(A, dir(-75, 200), dir(-30, 225), 4, 0.9); arc(A, dir(10, 200), dir(20, 150), 5, 0.9, 1.6); on(A, toB, 2.4); on(A, toB, 3.5);
  for (const p of B.plates) on(B, p.d, 1.6); arc(B, toC.clone().applyAxisAngle(v(1, 0, 0), 25 * D), toC.clone().applyAxisAngle(v(0, 0, 1), 40 * D), 4, 0.9, 0.8);
  for (let i = 0; i < 4; i++) on(B, toC, 2.6 + i * 1.7);
  for (const q of C.rolls.slice(0, 5)) { const at = (a) => nC.clone().multiplyScalar(Math.cos(a)).addScaledVector(q.dir.clone().applyAxisAngle(nC, 0.6), Math.sin(a)); on(C, at(1.22), 2.5); on(C, at(0.8), 4.2); }
  for (let i = 1; i <= 9; i++) { const u = i / 10, c = path.getPointAt(u), tn = path.getTangentAt(u), up = disc.upA.clone().lerp(disc.upB, u).normalize(), sd = tn.clone().cross(up).normalize(); leaves.push(c.addScaledVector(up, i % 3 === 0 ? 2.5 : 1).addScaledVector(sd, i % 3 === 0 ? 0 : i % 3 === 1 ? 1.2 : -1.2)); }
  arc(E, dir(40, 90), dir(40, 250), 5, 0.9);
  const thieves = [{ ball: A, d: dir(-8, 100), fast: 6.35, slips: 1 }, { ball: B, d: lampDirs[2].clone(), fast: 6.2, slips: 1 }, { ball: C, d: nC.clone().applyAxisAngle(t0, 0.33), fast: 5.3, slips: 1, cap: C.solids[2], keep: [1.95, 4.45] }];
  return { id: 'quad', name: 'The Quad planet', balls: [A, B, C, E, disc], A, B, C, E, disc, leaves, thieves, start: { ball: A, dir: dir(88, 0), fwd: v(0, 0, 1), h: 13 }, medals: [90, 135, 210], sun: v(0.4, 0.75, 0.5).normalize(),
    say: {   // [with keys, by hand] (words-check: say)
      start: ['The telescope\'s lens is in three pieces, and the squirrels have them', 'The telescope\'s lens is in three pieces, and the squirrels have them'],
      chase: ['It always runs away from you, and this world is round. <kbd>C</kbd> at a run is a long leap', 'It always runs away from you, and this world is round. <b>Leap</b> at a run goes further'],
      up: ['From the brick block you can jump up to the next world', 'From the brick block you can jump up to the next world'],
      plates: ['Stomp the four loose stones: jump, then <kbd>C</kbd> without steering', 'Stomp the four loose stones: jump, let go of the stick, tap <b>Stomp</b>'],
      drum: ['The big drum is ready: jump on it', 'The big drum is ready: jump on it'],
      dome: ['Climb: jump at a step and your hands find its edge. Mind the acorns', 'Climb: jump at a step and your hands find its edge. Mind the acorns'],
      fly: ['The frisbee goes to the hilltop. Hop on', 'The frisbee goes to the hilltop. Hop on'],
      ring: ['One more drum: up through the ring', 'One more drum: up through the ring'], need: ['The ring still wants its glass: catch the squirrels first', 'The ring still wants its glass: catch the squirrels first'],
    } };
}
