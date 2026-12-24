// node tools/clip/takes.mjs <url> <folder> <width> <height> <take,take...>: films takes of the running game (film.mjs), played by the robots of
// the game's own checks (actors.js). Each is longer than what the clip needs: clip.mjs cuts them.
import { open, film } from './film.mjs';
import { build } from 'esbuild'; import path from 'node:path'; import fs from 'node:fs';
const [url, out, W, H, which] = process.argv.slice(2), here = import.meta.dirname, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', ...a);
// name: [what to set up, seconds that pass before the camera runs, seconds on film]
export const TAKES = {
  flockQuad: ['suit("foellinger", 9)', 0.6, 13], flockUnion: ['suit("union", 9)', 0.6, 16], flockAltgeld: ['suit("altgeld", 9)', 0.6, 13],
  heaps: ['world("loose")', 0.3, 9], vines: ['world("vines")', 2, 10], tower: ['tower()', 45, 9], lane: ['lane()', 3, 10], tide: ['tide()', 3, 8],
};
if (which) {
  fs.mkdirSync(out, { recursive: true }); const code = (await build({ entryPoints: [path.join(here, 'actors.js')], bundle: true, write: false, format: 'iife', platform: 'browser', external: ['node:*'], define: { 'import.meta.url': '"file:"', 'import.meta.dirname': '""' }, logLevel: 'silent' })).outputFiles[0].text;
  const S = await open(url, +W, +H), p = S.p; log('ready'); await p.evaluate('window.process = { argv: [], env: {}, exit() {} };' + code);
  for (const name of which.split(',')) { try {
    const [what, pre, sec] = TAKES[name]; await p.evaluate(async (what) => { window.__roll = await new Function('A', 'return A.' + what)(window.__act); }, what); log(name, 'set'); 
    await p.evaluate(async (pre) => { window.__hold(true); window.__roll(); for (let i = 0; i < pre * 60; i++) { window.__tick(1000 / 60); if (i % 30 === 0) await new Promise(r => setTimeout(r)); } }, pre);
    const n = await film(p, path.join(out, name + '.mp4'), sec); log(name, n, 'pictures');
    await p.evaluate(async () => { for (const s of game.fun.stages) if (s.on) s.leave(); await new Promise(r => setTimeout(r, 1800)); });
  } catch (e) { log(name, 'FAILED', e.message.slice(0, 300)); } }
  log('errors', S.errors.length, S.errors.slice(0, 3)); await S.close(); process.exit(0);
}
