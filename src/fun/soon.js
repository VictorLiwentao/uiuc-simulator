// A full-screen game that has not come yet. The title does not wait for these games' code (stages.js: a part of its own): it is
// fetched as soon as the campus is up, and until then one of these stands in for each. Asked for early, it opens when it is there.
import { importRetry } from '../net.js';

export class Soon {
  constructor(fun, id) { this.fun = fun; this.id = id; this.on = false; }
  get rec() { const s = this.fun.s; return s[this.id] || (s[this.id] = {}); }
  prompt() { return null; } update() {} leave() {}
  enter(...a) {
    const f = this.fun; f.g.hud.toast('One moment', 'The game is on its way.', 2000);
    fetchGames(f).then(() => { const m = f[this.id]; if (m !== this && f.g.state === 'play' && !f.busy()) m.enter(...a); }, () => f.g.hud.toast('Not yet', 'The game did not load. Check your connection and try again.', 3000)); return false;
  }
}
let coming = null;
export const LATER = { tower: 'TowerGame', lane: 'LongLane', tide: 'HighTide', rink: 'BreakTheIce', tag: 'QuadTag' };
// all of them, one a frame; asked again after a failure it tries again
export function fetchGames(fun) {
  return coming || (coming = importRetry(() => import('./stages.js'), import.meta.url).then((M) => new Promise((done) => {
    fun.g.chores.add(function* () { for (const id in LATER) { yield; const was = fun[id], m = fun[id] = new M[LATER[id]](fun), i = fun.stages.indexOf(was); fun.stages[i] = m; } done(); });
  })).catch((e) => { coming = null; throw e; }));
}
