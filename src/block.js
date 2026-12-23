// The rich street: photographed surfaces, reflections, furnished shops, leaves and wear, on High. For now one test
// block, Green Street from Fourth to Sixth; RICH_ZONE is the only thing to widen (every part of it asks here).
// ?block=0 turns it off (for before/after pictures); phones and Low never load any of it.
import { params } from './config.js';
import { initialQuality } from './quality.js';
let q = 'high'; try { q = initialQuality().key; } catch (e) { /* keep high */ }
export const RICH = q === 'high' && params.get('block') !== '0';
export const RICH_ZONE = [-492, -352, -226, -286];            // x0, z0, x1, z1 (metres; x east, z south)
export const inRich = (x, z, m = 0) => RICH && x > RICH_ZONE[0] - m && x < RICH_ZONE[2] + m && z > RICH_ZONE[1] - m && z < RICH_ZONE[3] + m;
// the same in a shader: 1 inside, fading out over the last 3 m
export const GLSL_RICH = `
float richAt(vec2 p) { vec2 a = min(p - vec2(${RICH_ZONE[0].toFixed(1)}, ${RICH_ZONE[1].toFixed(1)}), vec2(${RICH_ZONE[2].toFixed(1)}, ${RICH_ZONE[3].toFixed(1)}) - p); return clamp(min(a.x, a.y) / 3.0, 0.0, 1.0); }`;
// The shop fronts the landmark modules put up inside the zone (their shopfront()), for what hangs on them (block-shops.js):
// fr: the facade plane (fr.P(u, y, depth) -> world), u0..u1 the bay, y0..y1 its glass, dep the glass's depth, door: u of a door.
export const FRONTS = [], LETTERS = [];
// a sign painted on the glass, or hung just in front of it: nothing else goes on that pane
export function noteLetters(fr, u0, u1, y0) { if (RICH && y0 < 2.6) LETTERS.push({ a: fr.P(u0, 0, 0), b: fr.P(u1, 0, 0) }); }
export const lettered = (F, u, hw) => { const p = F.fr.P(u, 0, 0), d = F.fr.d; return LETTERS.some(({ a, b }) => { const o = (q) => (q[0] - p[0]) * d[0] + (q[2] - p[2]) * d[2], f = Math.abs((a[0] - p[0]) * d[2] - (a[2] - p[2]) * d[0]), x = o(a), y = o(b); return f < 0.8 && Math.max(x, y) > -hw && Math.min(x, y) < hw; }); };
// Every shop sign near the street, by its key or its name, and where it hangs: a pane shows the room of the nearest sign on
// its own wall (block-rooms.js).
export const SIGNS = [];
export function noteSign(p, n, key) { if (RICH && inRich(p[0], p[2], 6)) SIGNS.push({ x: p[0], y: p[1], z: p[2], nx: n[0], nz: n[2], key }); }
if (RICH && params.has('debug')) window.__block = { FRONTS, SIGNS };
export function noteFront(fr, u0, u1, y0, y1, dep, o) {
  if (!RICH) return; const p = fr.P((u0 + u1) / 2, 0, 0); if (!inRich(p[0], p[2])) return;
  FRONTS.push({ fr, u0, u1, y0, y1, dep, door: o.door, tr: o.tr ?? 2.7, step: o.step || 2.4 });
}
