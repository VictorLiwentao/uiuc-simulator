// What place.mjs and tools/play-check.mjs both hold the toys to.
import { doorsNear } from './near.mjs';
// the walked part of campus: Engineering Quad to the South Quad, Fourth to Goodwin
export const core = (x, z) => x > -330 && x < 330 && z > -640 && z < 640;
// far enough from doors, people with a part to play, games and tokens
export const clearOf = (W, x, z, d) => { const N = W._near || (W._near = doorsNear(W)); return N.doors(x, z) > Math.min(d, 4) && N.folk(x, z) > d; };
