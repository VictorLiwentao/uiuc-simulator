// Can a spot be stood on, and got to? The rules behind the stashes, against the dumped campus (or the piece of it round
// each stash that finds-check.mjs keeps): shared by place.mjs, which picks, and tools/finds-check.mjs, which holds it to them.
import { roadAt } from '../../src/surface.js';

export const R = 0.35;                 // the player's half width
export const TAKE = { r: 1.5, up: 2.2, down: 1.2 };   // how near a stash is taken (src/finds/rules.js has the same, the check compares)

// a body standing with its feet at y: clear of every wall?
export function clear(W, x, z, y) {
  if (W.C.resolve(x, z, R, y < 1.4 ? y : y + 0.1)[2] && !low(W, x, z, y)) return false;
  return !W.sky.push(x, z, R, y + 0.25, y + 1.7);
}
// (standing on a low wall: its own sides do not count)
function low(W, x, z, y) { if (y < 0.3) return false; const c = W.C.resolve(x, z, R, y + 0.25); return !c[2]; }
// what is under the feet there: ground, a wall top or a roof
export const under = (W, x, z, y) => Math.max(W.floor(x, z, y, 0.45), W.sky.floor(x, z, y, 0.45)[0]);
// the nearest place to it (within reach of it) where one can stand at about its height
export function stand(W, x, z, y) {
  for (let r = 0; r <= TAKE.r - 0.2; r += 0.25) for (let k = 0, n = r ? 12 : 1; k < n; k++) {
    const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, f = under(W, px, pz, y + 0.3);
    if (f > y + 0.5 || f < y - TAKE.up + 0.4) continue; if (clear(W, px, pz, f)) return [px, pz, f];
  }
  return null;
}
// On foot over the ground from there to open ground `far` metres off: true if there is a way for someone who steps up what is
// knee-high and jumps what a jump reaches (JUMP). A closed courtyard has none: that one needs the suit.
const JUMP = 1.15;
export function walk(W, x, z, y, far = 30, cell = 0.5) {
  const seen = new Map(), key = (i, j) => i * 4096 + j, Q = [[0, 0, y]]; seen.set(key(0, 0), 1); const N = Math.ceil((far + 12) / cell);
  for (let q = 0; q < Q.length && q < 30000; q++) {
    const [i, j, h] = Q[q]; if (Math.hypot(i, j) * cell > far && h < 0.4) return true;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, v = j + b, k = key(u, v); if (Math.abs(u) > N || Math.abs(v) > N || seen.has(k)) continue;
      const px = x + u * cell, pz = z + v * cell, f = W.floor(px, pz, h, JUMP); if (h - f > 6) continue;   // (coming this way someone would have to get up h - f; the way in is checked by coming out)
      if (h - f > JUMP) continue;
      if (W.C.resolve(px, pz, 0.3, f + (f > 0.3 ? 0.25 : 0))[2]) continue; seen.set(k, 1); Q.push([u, v, f]);
    }
  }
  return false;
}
// metres of free sky straight over it (a roof or a deck over the head: less)
export const road = (W, x, z, inset = 0) => { const c = roadAt(W.R, x, z, inset); return c; };
export const TRAFFIC = new Set([0, 1, 2, 5]);   // streets, drives and bike lanes (surface.js's classes)
