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
