// The campus map as the built game carries it: data/pack's own, with what would otherwise be worked out from it on every
// visit (src/groundlay.js prepareGround: walks added, kerbs, parking, trees and pavements put right; ~3 s of a slow phone's
// start) already done, by the same code, and written in fewer bytes (src/mapcode.js). Used by tools/build.mjs; a dev copy, which
// reads data/pack itself, works it out as it goes.
//   node tools/lay.mjs          says how long it takes and what it adds
import fs from 'node:fs';
import zlib from 'node:zlib';
import { tidy } from '../src/tidy.js';
import { prepareGround } from '../src/groundlay.js';
import { courtGroups } from '../src/courtplan.js';
import { planNet } from '../src/acts/network.js';
import { shut, open } from '../src/mapcode.js';

export function layMap(json) {
  const world = JSON.parse(json); tidy(world); prepareGround(world);
  for (const k of ['_streets', '_walks', '_kerbRuns', '_joins']) delete world[k];   // (only what is small stays)
  world._courts = courtGroups(world); world._net = planNet(world);
  // (a Map, a Set or a typed array would come out of the file as something else)
  const whole = JSON.stringify(world, (k, v) => { if (v && typeof v === 'object' && v.constructor !== Object && !Array.isArray(v)) throw new Error(`the map cannot carry ${k}: it is a ${v.constructor.name}`); return v; }), out = JSON.stringify(shut(world));
  if (JSON.stringify(open(JSON.parse(out))) !== whole) throw new Error('src/mapcode.js does not give the map back as it was');
  return out;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const raw = zlib.gunzipSync(fs.readFileSync('data/pack/world.json.gz')).toString(), t = Date.now(), out = layMap(raw), w = JSON.parse(out);
  const gz = (s) => zlib.gzipSync(s, { level: 9 }).length;
  console.log(`${Date.now() - t} ms; ${raw.length} -> ${out.length} characters, ${gz(raw)} -> ${gz(out)} bytes`);
  for (const k of Object.keys(w)) if (k[0] === '_') console.log(' ', k, gz(JSON.stringify(w[k])));
}
