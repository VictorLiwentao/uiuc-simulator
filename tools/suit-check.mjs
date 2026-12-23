// npm run suit: the Illini Suit without a browser. Robots fly the real flight code (src/gadgets/air.js) down a street of
// plain blocks with racks, signs and posts in the way, at several frame rates and with several habits (letting go in
// time, just holding the button, tapping it), and nothing may go wrong: no jump in where the body is drawn, never under
// the ground or inside a building, no line through a building, no speed gone from one frame to the next in open air, the
// camera's extra distance and view back to nothing after landing, and everyone gets somewhere. Then the suit's two bodies
// (data/people/suit_*.bin) are read as the game reads them: closed, skinned, small, on the bones they should be.
//   --log: what every run did
import fs from 'node:fs';
let TRACE = false; const noop = () => {}, LOG = process.argv.includes('--log');
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop: noop }), set: (t, k, v) => (t[k] = v, true) });
Object.assign(globalThis, { window: globalThis, localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop, innerWidth: 1280, innerHeight: 720, location: new URL('http://localhost/'), matchMedia: () => ({ matches: false, addEventListener: noop }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx, style: {} }), addEventListener: noop, documentElement: { style: {} }, querySelector: () => null, body: {} };
const THREE = await import('three');
const { Air, COM } = await import('../src/gadgets/air.js');
const { Skyline } = await import('../src/gadgets/skyline.js');
const { Collision } = await import('../src/collision.js');
const { build } = await import('../src/gadgets/suitbody.js');

// ------------------------------------------------------------------------------------------------ a town to fly in
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function town() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, recs = [];
  for (let i = -3; i <= 3; i++) for (let j = -45; j <= 3; j++) {   // streets 20 m wide every 60 m, north-south and across every 4th block
    if (((j % 4) + 4) % 4 === 0) continue;
    const x = i * 60 + 30, z = j * 30, h = 8 + Math.floor(rnd() * 5) * 3.6, w = 17 + rnd() * 3; recs.push({ id: recs.length, outer: box(x - w, z - 13, x + w, z + 13), holes: [], h, mh: 0, name: 'block ' + i + ',' + j });
  }
  const C = new Collision(recs);
  for (const [x, z] of [[-0.9, 80], [0.9, 80], [0, 78.8]]) C.addCircle(x, z, 0.6, 4);   // a pocket between tables and a tree, behind the start
  for (let k = 0; k < 120; k++) { const x = -5 + rnd() * 10, z = -rnd() * 1300; if (k % 3 === 0) C.addBox(x, z, 3.5, 1, 0, 0.9); else if (k % 3 === 1) C.addCircle(x < 0 ? -7 : 7, z, 0.15, 4.5); else C.addBox(x, z, 2.4, 0.3, 0.4, 1.7); }
  return { recs, sky: new Skyline(recs), C };
}
function person() {
  const G = () => new THREE.Group(), root = G(), hips = G(), chest = G(), head = G(); hips.position.y = 0.95; chest.position.y = 0.25; head.position.y = 0.42; root.add(hips); hips.add(chest); chest.add(head);
  const arms = [-1, 1].map(s => { const sh = G(), el = G(); sh.position.set(0.2 * s, 0.3, 0); el.position.y = -0.28; chest.add(sh); sh.add(el); return { sh, el, s, fore: 0.27 }; });
  const legs = [-1, 1].map(s => { const hip = G(), knee = G(), foot = G(); hip.position.x = 0.09 * s; knee.position.y = -0.4; foot.position.y = -0.4; hips.add(hip); hip.add(knee); knee.add(foot); return { hip, knee, foot, s }; });
  return { root, hips, chest, head, arms, legs, pose: noop };
}
function game(boosted) {
  const T = town(), P = { pos: new THREE.Vector3(0, 0, 60), obj: new THREE.Group(), leanG: new THREE.Group(), char: person(), facing: 0, speed: 0, vy: 0, t: 0, onGround: true };
  P.obj.add(P.leanG); P.leanG.add(P.char.root);
  const any = new Proxy({}, { get: () => noop }), H = { g: { player: P, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), collision: T.C, trees: null }, sky: T.sky, suit: { on: true, boosted }, audio: any, ui: any, fx: any, target: null };
  return { ...T, P, H, A: new Air(H) };
}
// ------------------------------------------------------------------------------------------------ robots
const habit = {
  timed: (s, t, A) => A.mode === 'swing' ? !(A.mt > 0.3 && Math.atan2(A.vel.y, Math.hypot(A.vel.x, A.vel.z)) > 0.35) : (s.off = A.mt, A.mt > 0.2 && A.vel.y < 6),
  hold: (s, t) => t > 0.3,
  tap: (s, t) => t % 1.5 < 1,
};
function fly(who, boosted, fps, secs = 30) {
  const { P, A, sky } = game(boosted), dt = 1 / fps, s = {}, bad = {}, at = [], add = (k, t, x) => { bad[k] = (bad[k] || 0) + 1; if (at.length < 12) at.push(`${t.toFixed(2)} ${k} ${x}`); };
  const wish = new THREE.Vector3(0, 0, -1), C = { wish, camFwd: new THREE.Vector3(0, -0.1, -1).normalize(), ax: 0, ay: 1, camYaw: 0, sprint: true, jump: false, jumpHeld: false, swingHeld: false, swingPress: false, launch: false, dive: false };
  let prev = false, swings = 0, stuck = 0, top = 0; A.H.onMove = (k) => { if (k === 'swing') swings++; };
  const p0 = new THREE.Vector3(), v0 = new THREE.Vector3(), z0 = P.pos.z, r = new THREE.Vector3(), cam = { ...A.cam };
  for (let i = 0; i * dt < secs; i++) {
    wish.set(-P.pos.x * 0.04, 0, -1).normalize(); C.camFwd.set(wish.x, -0.1, wish.z).normalize(); C.camYaw = Math.atan2(wish.x, -wish.z);   // (looks down the street, as a person would)
    const t = i * dt; C.swingHeld = habit[who](s, t, A); C.swingPress = C.swingHeld && !prev; prev = C.swingHeld; C.jump = !A.mode && t > 0.05;
    p0.copy(P.pos); v0.copy(A.vel); const m0 = A.mode, sp0 = Math.max(P.speed, A.vel.length()), hs0 = Math.hypot(A.vel.x, A.vel.z);
    A.easeCam(dt);
    if (!A.mode) { P.speed = Math.min(11, P.speed + 16 * dt); P.pos.z -= P.speed * dt; if (C.jump) { A.jump(boosted ? 15 : 10.5); A.update(dt, C); } }
    else A.update(dt, C);
    A.lateUpdate(dt);
    const m = A.mode, sp = Math.max(sp0, A.vel.length(), P.speed), mv = P.pos.distanceTo(p0);
    if (mv > sp * dt * 1.35 + 0.35) add('jump', t, `${mv.toFixed(2)} m at ${sp.toFixed(0)} m/s ${m0}>${m}`);
    if (m && A.com.y < COM - 0.05) add('under the ground', t, `${(A.com.y - COM).toFixed(2)} ${m}`);
    if (m && m !== 'wall' && m !== 'zip') { const b = sky.blockAt(A.com.x, A.com.z, A.com.y - 0.3); if (b) add('in a building', t, `${b.name} ${m}`); }
    if (m === 'swing' && A.lines[0].attached) { r.subVectors(A.anchor, A.com); const L = r.length(); if (L > 3 && sky.ray(A.com, r.divideScalar(L), L - 1.3)) add('line through a building', t, L.toFixed(0) + ' m'); }
    const lost = hs0 - A.vel.length(); if (m === m0 && (m === 'swing' || m === 'air') && lost > 9 + 45 * dt && !sky.push(A.com.x, A.com.z, 0.6, A.com.y - 1, A.com.y + 0.7)) add('speed lost', t, `${sp0.toFixed(0)}>${A.vel.length().toFixed(0)} ${m}`);
    for (const k of ['dist', 'fov', 'pitch']) { if (Math.abs(A.cam[k] - cam[k]) > { dist: 40, fov: 180, pitch: 3 }[k] * dt) add('camera step', t, k); cam[k] = A.cam[k]; }
    if (![A.com.x, A.com.y, A.vel.x, A.vel.y].every(Number.isFinite)) { add('not a number', t, m); break; }
    stuck = m && m !== 'land' && mv < 0.004 ? stuck + dt : 0; if (stuck > 1.2) { add('stuck', t, m); stuck = 0; }
    top = Math.max(top, P.pos.y);
    if (TRACE && i % (+process.argv[6] || 18) === 0) console.log(t.toFixed(2), m, 'y', P.pos.y.toFixed(1), 'z', P.pos.z.toFixed(0), 'v', A.vel.y.toFixed(1), Math.hypot(A.vel.x, A.vel.z).toFixed(1), m === 'swing' ? `L ${A.L.toFixed(1)} d ${A.com.distanceTo(A.anchor).toFixed(1)} up ${(A.anchor.y - A.com.y).toFixed(1)} x ${P.pos.x.toFixed(1)} ahead ${(A.com.z - A.anchor.z).toFixed(1)} side ${(A.anchor.x - A.com.x).toFixed(1)} ${A.anchorKind} ${A.below} ${A.lines[0].attached}` : '');
  }
  const far = z0 - P.pos.z;
  // down, and nothing left over
  C.swingHeld = C.swingPress = C.jump = false; C.ay = 0; wish.set(0, 0, 0);
  for (let i = 0; i < 20 * fps; i++) { wish.set(A.mode === 'roof' ? 1 : 0, 0, 0); C.jump = A.mode === 'wall' && i % fps === 0; A.easeCam(dt); if (A.mode) A.update(dt, C); A.lateUpdate(dt); }   // (on a wall one stays until one lets go)
  if (A.mode) add('never came down', secs + 20, A.mode);
  else if (A.cam.dist || Math.abs(A.cam.fov) > 0.01 || Math.abs(A.cam.pitch) > 1e-3 || A.lines.some(l => l.state === 'on')) add('left over', secs + 20, JSON.stringify(A.cam));
  return { who, boosted, fps, avg: +(far / secs).toFixed(1), swings, top: +top.toFixed(0), bad, at };
}
// ------------------------------------------------------------------------------------------------ the bodies
function body(sex) {
  const f = new URL(`../data/people/suit_${sex}.bin`, import.meta.url), raw = fs.readFileSync(f), names = JSON.parse(fs.readFileSync(new URL('../data/people/people.json', import.meta.url))).bones, out = [];
  const { geo, j } = build(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), names), P = geo.attributes.position, I = geo.index, W = geo.attributes.skinWeight, B = geo.attributes.skinIndex;
  if (raw.length > 100e3) out.push(`${(raw.length / 1e3).toFixed(0)} kB (100 at most)`);
  const edges = new Map(); for (let t = 0; t < I.count; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = I.getX(t + a), v = I.getX(t + b), k = Math.min(u, v) * 65536 + Math.max(u, v); edges.set(k, (edges.get(k) || 0) + (u < v ? 1 : -1) + 100); }
  let open = 0; for (const n of edges.values()) if (n !== 200) open++; if (open) out.push(`${open} edges open or turned over`);
  let sum = 0, side = 0; for (let v = 0; v < P.count; v++) { const a = [0, 1, 2, 3].map(k => W.array[v * 4 + k]); if (a[0] + a[1] + a[2] + a[3] !== 255) sum++; for (let k = 0; k < 4; k++) if (a[k] > 25 && Math.abs(P.getX(v)) > 0.07 && names[B.array[v * 4 + k]].includes(P.getX(v) > 0 ? '_R_' : '_L_')) side++; }
  if (sum) out.push(`${sum} points whose weights do not add up`); if (side > 8) out.push(`${side} points on the other side's bones`);
  if (!(j.sh[0] > 0.1 && j.eye[1] > j.neck[1])) out.push('joints missing');
  return { sex, points: P.count, triangles: I.count / 3, kB: +(raw.length / 1e3).toFixed(0), out };
}

if (process.argv.includes('--trace')) { TRACE = true; fly(process.argv[3] || 'hold', process.argv[4] === 'b', +process.argv[5] || 60, 30); process.exit(0); }
let failed = 0;
{ // wedged in that pocket with the button held: out of it, not stuck there
  const { P, A } = game(false), wish = new THREE.Vector3(0, 0, -1), C = { wish, camFwd: new THREE.Vector3(0, -0.1, -1), ax: 0, ay: 1, camYaw: 0, sprint: true, jump: false, jumpHeld: false, swingHeld: true, swingPress: false, launch: false, dive: false };
  P.pos.set(0, 0, 79.95); A.take(); A.com.set(0, COM + 0.4, 79.95); A.setMode('air'); let t = 0; for (; t < 5 && Math.abs(P.pos.z - 79.95) < 4; t += 1 / 60) { A.update(1 / 60, C); A.lateUpdate(1 / 60); if (!A.mode) { A.take(); A.setMode('air'); } }
  if (t > 2.5) failed++; console.log(`${t > 2.5 ? 'BAD ' : 'ok  '} out of a pocket between obstacles in ${t.toFixed(1)} s`);
}
const LEAST = { timed: [28, 38], hold: [14, 20], tap: [14, 20] };   // m/s down the street, regular and Boosted
for (const boosted of [false, true]) for (const who of ['timed', 'hold', 'tap']) for (const fps of [20, 30, 60, 120]) {
  const r = fly(who, boosted, fps), n = Object.values(r.bad).reduce((a, b) => a + b, 0), slow = r.avg < LEAST[who][+boosted];
  if (n || slow) failed++;
  if (n || slow || LOG) { console.log(`${n || slow ? 'BAD ' : 'ok  '} ${boosted ? 'Boosted' : 'regular'} ${who.padEnd(5)} ${String(fps).padStart(3)} frames/s: ${r.avg} m/s${slow ? ' (too slow)' : ''}, ${r.swings} swings, ${r.top} m high ${n ? JSON.stringify(r.bad) : ''}`); if (n && LOG) console.log('     ' + r.at.join('\n     ')); }
}
for (const sex of ['m', 'f']) { const b = body(sex); if (b.out.length) failed++; console.log(`${b.out.length ? 'BAD ' : 'ok  '} body ${sex}: ${b.points} points, ${b.triangles} triangles, ${b.kB} kB ${b.out.join('; ')}`); }
console.log(failed ? `FAILED (${failed})` : 'suit check: ok'); process.exit(failed ? 1 : 0);
