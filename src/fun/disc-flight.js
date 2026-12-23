// How a golf disc flies, on its own: no drawing, no sounds, no imports, so the aim line, the throw and the checks in
// node (tools/games-check.mjs) all run exactly the same flight. Fixed steps: the same throw always ends in the same place.
//   env = { trees: [[x, z, height], ...], wall(x, z, y) -> the height of what stands there (0: nothing), basket(t) -> [x, y, z] at
//           t seconds into the flight (y: how far its foot is off the ground), hoop: [x, y, z, r, yaw] or null }
export const DT = 1 / 120, HAND = 1.2;                    // s a step; m, the height it leaves the hand
export const BASKET = { r: 0.5, tray: 0.5, low: 0.82, top: 1.45, fast: 25 };   // where the chains catch, over its foot
export const LOFT = 0.15;                                 // the angle of a flat throw
export const speedOf = (p) => 4 + 33 * p;                 // m/s for a power 0..1

export function air(s, dt, curve) {
  const sp = Math.hypot(s.vx, s.vz) || 1e-3;
  const lift = Math.min(8.8, 0.32 * sp + 0.0065 * sp * sp);
  s.vy += (-9.8 + lift) * dt; s.vy *= 1 - 0.3 * dt;
  const k = 0.13 + 0.0075 * sp; s.vx *= 1 - k * dt; s.vz *= 1 - k * dt;
  // it bends the way you asked while it is fast, and fades left as it slows
  const rx = -s.vz / sp, rz = s.vx / sp, a = curve * 3.4 * Math.min(1, sp / 14) - 7 * Math.max(0, 1 - sp / 19);
  s.vx += rx * a * dt; s.vz += rz * a * dt;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
}

// how far a flat throw goes: until it drops through chain height, and until it lands
const TABLE = (() => {
  const out = [];
  for (let i = 0; i <= 200; i++) {
    const s = launch(0, 0, 0, i / 200, 0); let chain = null, t = 0; s.z += 0.5;
    while (s.y > 0.03 && t < 15) { const py = s.y; air(s, 1 / 60, 0); t += 1 / 60; if (chain === null && py >= 1.0 && s.y < 1.0 && s.vy < 0) chain = -s.z; }
    out.push({ p: i / 200, land: -s.z, chain: chain ?? -s.z * 0.9 });
  }
  return out;
})();
export const FAR = TABLE[200].chain;
export function powerFor(d, key = 'chain') { for (let i = 1; i < TABLE.length; i++) if (TABLE[i][key] >= d) { const a = TABLE[i - 1], b = TABLE[i]; return Math.max(0, a.p + (b.p - a.p) * (d - a[key]) / (b[key] - a[key] || 1)); } return 1; }

// a disc leaving the hand; loft: how much higher than a flat throw (radians)
export function launch(x, z, yaw, p, curve, loft = 0, out = {}) {
  const v = speedOf(p), a = LOFT + loft, s = Math.sin(yaw), c = -Math.cos(yaw);
  return Object.assign(out, { state: 'fly', x: x + s * 0.5, y: HAND, z: z + c * 0.5, vx: s * v * Math.cos(a), vy: v * Math.sin(a), vz: c * v * Math.cos(a), curve, t: 0, leaf: 0, near: 99, hoop: false });
}

// one step. Says what happened: 'chains' (it's in), 'spit', 'pole', 'wall', 'roof', 'trunk', 'leaves', 'skip', 'land',
// 'hoop', 'stop', or null
export function step(d, env) {
  d.t += DT;
  const b = env.basket(d.t), bx = b[0], by = b[1], bz = b[2];
  if (d.state === 'roll') {
    const hs = Math.hypot(d.vx, d.vz), dec = 6 * DT;
    if (hs <= dec) { d.vx = d.vz = 0; d.state = 'rest'; return 'stop'; }
    d.vx -= d.vx / hs * dec; d.vz -= d.vz / hs * dec;
    const nx = d.x + d.vx * DT, nz = d.z + d.vz * DT;
    if (env.wall(nx, nz, 0.05)) { d.vx *= -0.3; d.vz *= -0.3; } else { d.x = nx; d.z = nz; }
    return null;
  }
  const px = d.x, py = d.y, pz = d.z;
  air(d, DT, d.curve);
  let ev = null;
  const bd = Math.hypot(d.x - bx, d.z - bz), h = d.y - by;
  if (bd < 6) d.near = Math.min(d.near, Math.hypot(bd, Math.max(0, h - 1.4, 0.7 - h)));   // (how near the chains it came)
  if (bd < BASKET.r && h > BASKET.tray && h < BASKET.top) {
    if ((h > BASKET.low && Math.hypot(d.vx, d.vy, d.vz) < BASKET.fast) || (h <= BASKET.low && d.vy < 0)) { d.state = 'in'; return 'chains'; }
    d.vx *= -0.25; d.vz *= -0.25; d.vy = Math.min(d.vy, 0); ev = 'spit';
  } else if (bd < 0.1 && h < BASKET.tray) { d.vx *= -0.3; d.vz *= -0.3; ev = 'pole'; }
  const H = env.hoop;
  if (H && !d.hoop) {   // through the gold hoop: its plane crossed inside the ring
    const nx = Math.sin(H[4]), nz = -Math.cos(H[4]), a = (px - H[0]) * nx + (pz - H[2]) * nz, c = (d.x - H[0]) * nx + (d.z - H[2]) * nz;
    if (a * c <= 0 && a !== c && Math.hypot((d.x - H[0]) * -nz + (d.z - H[2]) * nx, d.y - H[1]) < H[3]) { d.hoop = true; ev = 'hoop'; }
  }
  const wall = env.wall(d.x, d.z, d.y);
  if (wall) {
    if (py > wall - 0.3 && d.vy < 0) { d.state = 'roof'; return 'roof'; }
    d.x = px; d.z = pz; d.vx *= -0.3; d.vz *= -0.3; d.vy = Math.min(d.vy, 0) - 1; ev = 'wall';
  }
  d.leaf -= DT;
  const T = env.trees;
  for (let i = 0; i < T.length; i++) {
    const t = T[i], dx = d.x - t[0], dz = d.z - t[1]; if (dx > 6 || dx < -6 || dz > 6 || dz < -6) continue;
    const r = Math.hypot(dx, dz), th = t[2];
    if (d.y < th * 0.4) { if (r < 0.45) { d.x = px; d.z = pz; d.vx *= -0.35; d.vz *= -0.35; ev = 'trunk'; } }
    else if (d.y < th * 1.02 && r < Math.max(1.6, th * 0.26) && d.leaf <= 0) { d.leaf = 0.5; d.vx *= 0.35; d.vz *= 0.35; d.vy = Math.min(d.vy, -0.5); ev = 'leaves'; }
  }
  if (d.y <= 0.04) {
    d.y = 0.04;
    if (Math.hypot(d.vx, d.vz) > 6 && d.vy < -0.5) { d.vy = -d.vy * 0.22; d.vx *= 0.55; d.vz *= 0.55; ev = 'skip'; }
    else { d.state = 'roll'; d.vx *= 0.5; d.vz *= 0.5; ev = 'land'; }
  }
  return ev;
}
// the whole flight at once: how it ends. each(d, event) is called every step
export function fly(d, env, each) {
  let ev = null;
  for (let i = 0; i < 20 / DT && (d.state === 'fly' || d.state === 'roll'); i++) { ev = step(d, env); if (each && each(d, ev) === false) break; }
  return d;
}

// ------------------------------------------------------------------ the course
// tee [x, z]; bk: basket [x, z]; y: it stands on a tall pole; move: [dx, dz, seconds] it rolls there and back; hoop: thread
// it for a bonus [x, y, z, r, yaw]; tip: what this hole is about. Every hole asks for something new.
export const HOLES = [
  { tee: [0, -152], bk: [-14, -100], par: 3, name: 'Union Steps', tip: 'A straight one to warm up' },
  { tee: [-8, -92], bk: [31, -52], par: 3, name: 'The Crossing', tip: 'An elm is in the way: bend it round' },
  { tee: [8, -30], bk: [-4, 20], par: 3, name: 'Middle Lawn', move: [8, 0, 10], tip: 'The basket is rolling: lead it' },
  { tee: [-8, 30], bk: [11, 90], par: 3, name: 'Foellinger Approach', y: 1.9, tip: 'A tall basket: throw high' },
  { tee: [6, 90], bk: [-32, 112], par: 3, name: 'Elm Pocket', tip: 'It hides behind the elm' },
  { tee: [-34, 100], bk: [-36, 20], par: 3, name: 'West Walk', tip: 'Long and narrow: full power' },
  { tee: [-36, 8], bk: [-10, -62], par: 3, name: 'English Corridor', hoop: [-25.2, 2.4, -17.5, 1.7, 0.95], tip: 'Through the gold hoop for a bonus' },
  { tee: [-30, -72], bk: [36, -100], par: 3, name: 'Noyes Diagonal', move: [0, -10, 12], tip: 'Across the Quad to a basket on the move' },
  { tee: [30, -112], bk: [4, -162], par: 3, name: 'Homeward', y: 1.2, tip: 'Past the elms and home' },
];
export const PAR = HOLES.reduce((a, h) => a + h.par, 0);
for (const h of HOLES) { h.yaw = Math.atan2(h.bk[0] - h.tee[0], -(h.bk[1] - h.tee[1])); h.len = Math.hypot(h.bk[0] - h.tee[0], h.bk[1] - h.tee[1]); }
// where a hole's basket is at t seconds on the course clock
export function basketAt(h, t, out = []) {
  const k = h.move ? 0.5 - 0.5 * Math.cos(t / h.move[2] * Math.PI * 2) : 0;
  out[0] = h.bk[0] + (k ? h.move[0] * k : 0); out[1] = h.y || 0; out[2] = h.bk[1] + (k ? h.move[1] * k : 0); return out;
}
