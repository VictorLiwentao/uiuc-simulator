// One way to draw a believable entrance, for every building kit: doorParts() lists the pieces of a doorway in wall space
// and hall-kit.js, facade-kit.js and interiors/hall-doors.js each draw them in their own paints. Whatever the building,
// a player sees a frame, leaves with stiles and rails, a transom light and handles at hand height. Not a landmark
// itself (not in index.js MODULES). tools/doors-check.mjs looks at every entrance and says where one is missing.
//
// o: { w, h: the opening; leaf: height of the leaves (2.2 or what fits; above them a transom light); y0: the floor at the
//      door; wood: true for panelled leaves with a window in the upper half; rail: height of the bottom rail;
//      pull: 'bar' (a long bar), 'none'; flat: a door drawn on the face of a wall, as flat panes with their depths
//      times this (0.4: nothing further out than 5 cm, 5 mm and more between any two) }
// Returns [[role, u0, u1, y0, y1, d0, d1]]: u from the middle of the opening, depth d measured inward from the glass
// (d0 the front, negative = in front of the glass; d0 === d1: a flat pane). Roles: 'glass' (one pane behind it all),
// 'frame' (jambs, head, transom bar, mullions), 'leaf' (stiles, rails, panels) and 'pull' (handles, push plates).
// The pieces of one role never lie in one plane with another's: glass 0, leaf 3 cm, frame 6 cm, handles 9 to 12 cm.
// drawDoor(o, u, dep, put) hands a module's own wall helpers each piece in its wall's coordinates: put(role, u0, u1, y0, y1,
// d0, d1), the opening's middle at u and its glass at depth dep (a flat pane has d0 === d1).
// doorAt(o, { x, z, nx, nz }, put) is for a module without wall helpers: put(role, geometry), standing with its glass at x, z.
import * as THREE from 'three';

const J = 0.07, LEAF = -0.03, FRAME = -0.06;

// Where the wall kits and part files drew a doorway (world x, z, the way it looks, its threshold's height): a building's
// generated door (interiors/home-doors.js) stands at the one drawn on its wall, instead of a second door over it.
const DRAWN = new Map(), CELL = 16, cellOf = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
export function noteDoorway(x, z, nx, nz, y = 0) { const k = cellOf(x, z); let a = DRAWN.get(k); if (!a) DRAWN.set(k, a = []); if (!a.some((s) => Math.hypot(s.x - x, s.z - z) < 0.1)) a.push({ x, z, nx, nz, y }); }
export function doorwayNear(x, z, nx, nz, r) {   // the nearest one that looks the same way, at most r metres (and less than a cell) off
  let best = null, bd = r;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of DRAWN.get(cellOf(x + i * CELL, z + j * CELL)) || []) {
    const d = Math.hypot(s.x - x, s.z - z); if (d < bd && s.nx * nx + s.nz * nz > 0.9 && s.y < 1.8) { bd = d; best = s; }
  }
  return best;
}

// The posts of a porch (their places along the wall), none in the way of someone going in at u: one that would stand within
// 'half' of it steps aside, one right before the door becomes a pair.
export function clearPosts(us, u, half) {
  return us.flatMap((p) => (Math.abs(p - u) >= half ? [p] : Math.abs(p - u) < half * 0.4 ? [u - half, u + half] : [p < u ? u - half : u + half]));
}

export function drawDoor(o, u, dep, put) { for (const [role, u0, u1, y0, y1, d0, d1] of doorParts(o)) put(role, u + u0, u + u1, y0, y1, dep + d0 * (o.flat || 1), dep + (o.flat ? d0 * o.flat : d1)); }
export function doorAt(o, at, put) {
  const ry = Math.atan2(at.nx, at.nz);
  drawDoor(o, 0, 0, (role, u0, u1, y0, y1, d0, d1) => {
    const g = d0 === d1 ? new THREE.PlaneGeometry(u1 - u0, y1 - y0) : new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    put(role, g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2).rotateY(ry).translate(at.x, 0, at.z));
  });
}
export function doorParts(o) {
  const { w, h, y0 = 0, wood = false } = o, out = [], hl = Math.min(o.leaf ?? 2.25, h - J), a = w / 2;
  const put = (role, u0, u1, ya, yb, d0, d1 = d0) => { if (u1 - u0 > 0.004 && yb - ya > 0.004) out.push([role, u0, u1, y0 + ya, y0 + yb, d0, d1]); };
  put('glass', -a, a, 0, h, 0);
  // the frame round the opening, and a bar over the leaves when a light is left above them
  put('frame', -a, -a + J, 0, h, FRAME, 0); put('frame', a - J, a, 0, h, FRAME, 0); put('frame', -a + J, a - J, h - J, h, FRAME, 0);
  const light = h - J - hl > 0.18, top = light ? hl : h - J;
  if (light) put('frame', -a + J, a - J, hl, hl + J, FRAME, 0);
  // the bays: one leaf, a pair, a pair between side lights, or two pairs
  const W = w - 2 * J, bays = [];
  if (W < 1.3) bays.push([-W / 2, W / 2, 1]);
  else if (W < 2.5) bays.push([-W / 2, 0, 1], [0, W / 2, -1]);
  else if (W < 4.6) { const l = Math.min(1.0, W / 3.2); bays.push([-W / 2, -l, 0], [-l, 0, 1], [0, l, -1], [l, W / 2, 0]); }
  else { const l = Math.min(1.0, W / 5); bays.push([-W / 2, -2 * l, 0], [-2 * l, -l, 1], [-l, 0, -1], [0, l, 1], [l, 2 * l, -1], [2 * l, W / 2, 0]); }
  for (let i = 1; i < bays.length; i++) if (!bays[i][2] || !bays[i - 1][2] || (bays.length === 6 && i === 3)) { const u = bays[i][0]; put('frame', u - J / 2, u + J / 2, 0, top, FRAME, 0); if (light) put('frame', u - J / 2, u + J / 2, hl + J, h - J, FRAME, 0); }
  const st = wood ? 0.12 : 0.075, foot = o.rail ?? (wood ? 0.24 : 0.2);
  for (const [b0, b1, hand] of bays) {
    if (!hand) { put('leaf', b0, b1, 0, 0.1, LEAF); continue; }   // a side light: glass on a low sill rail
    const u0 = b0 + 0.008, u1 = b1 - 0.008, m0 = u0 + st, m1 = u1 - st;
    put('leaf', u0, m0, 0.015, top - 0.01, LEAF); put('leaf', m1, u1, 0.015, top - 0.01, LEAF);
    put('leaf', m0, m1, 0.015, foot, LEAF); put('leaf', m0, m1, top - 0.01 - (wood ? 0.14 : 0.09), top - 0.01, LEAF);
    if (wood) { put('leaf', m0, m1, foot, 1.0, LEAF + 0.012); put('leaf', m0, m1, 0.94, 1.08, LEAF); }   // the lower panel and the lock rail
    // the handle on the side the leaf opens from: a pull bar on its two studs, over a plate on a wooden door
    const s = hand > 0 ? u1 - st / 2 : u0 + st / 2, k = 0.014, ya = o.pull === 'bar' ? 0.7 : 0.9, yb = o.pull === 'bar' ? 1.65 : 1.32;
    if (o.pull !== 'none' && !(wood && o.flat)) { put('pull', s - k, s + k, ya, yb, -0.12, -0.092); if (!o.flat) for (const y of [ya + 0.03, yb - 0.06]) put('pull', s - k, s + k, y, y + 0.03, -0.092, LEAF); }
    if (wood) put('pull', s - 0.04, s + 0.04, 0.88, 1.34, o.flat ? -0.08 : LEAF - 0.006);
  }
  return out;
}
