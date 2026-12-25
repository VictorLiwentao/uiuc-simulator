// The rich ground: photographed surfaces, reflections, furnished shops, leaves and wear, on High. ZONES is the only thing
// to widen or add to (every part of it asks here). TOWN is Green Street from Fourth to Wright: shops with rooms behind
// their glass, slim gold street trees, boards and pots. CAMPUS is from there on: the Union, the Main Quad and all that
// stands round it, with its own big trees, its lawns strewn with leaves (block-lawn.js) and the same walls, glass and walks.
// ?block=0 turns it off (for before/after pictures); phones and Low never load any of it.
import { params } from './config.js';
import { initialQuality } from './quality.js';
let q = 'high'; try { q = initialQuality().key; } catch (e) { /* keep high */ }
export const RICH = q === 'high' && params.get('block') !== '0';
export const TOWN = [-492, -352, -109, -286], CAMPUS = [-115, -352, 118, 222];            // x0, z0, x1, z1 (metres; x east, z south); they overlap by the width of their soft edges
export const ZONES = [TOWN, CAMPUS];
const within = (Z, x, z, m) => x > Z[0] - m && x < Z[2] + m && z > Z[1] - m && z < Z[3] + m;
export const inTown = (x, z, m = 0) => RICH && within(TOWN, x, z, m), inCampus = (x, z, m = 0) => RICH && within(CAMPUS, x, z, m);
export const inRich = (x, z, m = 0) => inTown(x, z, m) || inCampus(x, z, m);
// the same in a shader: 1 inside, fading out over the last 3 m; richTown: only the street with the shops
const f1 = (v) => v.toFixed(1), edge = (Z) => `min(min(p.x - ${f1(Z[0])}, ${f1(Z[2])} - p.x), min(p.y - ${f1(Z[1])}, ${f1(Z[3])} - p.y))`;
export const GLSL_RICH = `
float richAt(vec2 p) { return clamp(max(${ZONES.map(edge).join(', ')}) / 3.0, 0.0, 1.0); }
bool richTown(vec2 p) { return ${edge(TOWN)} > 0.0; }`;
// The shop fronts the landmark modules put up inside the zone (their shopfront()), for what hangs on them (block-shops.js):
// fr: the facade plane (fr.P(u, y, depth) -> world), u0..u1 the bay, y0..y1 its glass, dep the glass's depth, door: u of a door.
export const FRONTS = [], LETTERS = [];
// a sign painted on the glass, or hung just in front of it: nothing else goes on that pane
export function noteLetters(fr, u0, u1, y0) { if (RICH && y0 < 2.6) LETTERS.push({ a: fr.P(u0, 0, 0), b: fr.P(u1, 0, 0) }); }
export const lettered = (F, u, hw) => { const p = F.fr.P(u, 0, 0), d = F.fr.d; return LETTERS.some(({ a, b }) => { const o = (q) => (q[0] - p[0]) * d[0] + (q[2] - p[2]) * d[2], f = Math.abs((a[0] - p[0]) * d[2] - (a[2] - p[2]) * d[0]), x = o(a), y = o(b); return f < 0.8 && Math.max(x, y) > -hw && Math.min(x, y) < hw; }); };
// Every shop sign near the street, by its key or its name, and where it hangs: a pane shows the room of the nearest sign on
// its own wall (block-rooms.js).
export const SIGNS = [];
export function noteSign(p, n, key) { if (RICH && inTown(p[0], p[2], 6)) SIGNS.push({ x: p[0], y: p[1], z: p[2], nx: n[0], nz: n[2], key }); }
if (RICH && params.has('debug')) window.__block = { FRONTS, SIGNS };
export function noteFront(fr, u0, u1, y0, y1, dep, o) {
  if (!RICH) return; const p = fr.P((u0 + u1) / 2, 0, 0); if (!inTown(p[0], p[2])) return;
  FRONTS.push({ fr, u0, u1, y0, y1, dep, door: o.door, tr: o.tr ?? 2.7, step: o.step || 2.4 });
}
