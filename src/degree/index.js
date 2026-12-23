// Your degree, live: which classes you have passed (classes.js), the credit hours they add up to, where you stand
// (ladder.js), what to take next, and where that is. Acorns are money; hours come only from classes.
//   game.degree.hours()        credit hours, transfer credit included      .stand() { n, S, next, k, left }
//   game.degree.has(id)        a class is passed                           .game(id) a game: 0 not won, 1 won, 2 with honors
//   game.degree.next()         the adviser's three, [{ c, spot }]          .spot(c)  { x, z, y?, label } or null
//   game.degree.go(c)          take me there                               .other()  "Something else": three different ones
//   game.degree.ui             the slip and the Degree tab (ui.js)       .keep(id) this one on the compass
//   game.degree.check(true)    look at the saves now (it looks by itself about once a second)
// bus 'class' { id, code, name, hours, total } when one is passed. Saved in 'uiuc.degree': { v, got: { id: day }, xfer }.
// A class once passed stays passed, whatever happens to the save it was read from.
import { bus } from '../bus.js';
import { CLASSES, BY, advise, passed, hoursOf } from './classes.js';
import { stand, transfer } from './ladder.js';
import { pieces } from '../planets/world/list.js';
import { shortName } from '../spawns.js';
import { DegreeUI } from './ui.js';

const KEY = 'uiuc.degree';

export class Degree {
  constructor(game) {
    this.g = game; this.t = 0; this.skip = new Set(); this.heard = []; this._next = null; this.nextT = 0;
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* corrupt: worked out again below */ }
    const now = passed(this.x()); this.s = s && s.v === 1 && s.got && typeof s.got === 'object' ? s : null;
    if (!this.s) {   // the first run with classes: what you have already done counts, quietly, and old acorns are transfer credit
      this.s = { v: 1, got: Object.fromEntries(now.map(c => [c.id, ''])), xfer: transfer((game.fun.s.earned || 0), hoursOf(now)) }; this.save();
    }
    if (!(this.s.xfer >= 0)) this.s.xfer = 0;
    this.sum(); this.ui = new DegreeUI(game, this);
    // a class you chose yourself (Show the way) stays on the compass until it is passed
    const T = game.tracker, at = () => { const c = this.mine && !this.has(this.mine) && BY[this.mine], p = c && this.spot(c); return p && { c, spot: p }; };
    if (T) { const d = ['class', () => { const o = at(); return o ? o.spot.label : ''; }, () => { const o = at(); return o && o.spot; }]; d.info = at; T.defs.unshift(d); }
  }
  keep(id) { this.mine = id; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode / full */ } }
  sum() { this.h = this.s.xfer + CLASSES.reduce((a, c) => a + (c.id in this.s.got ? c.hours : 0), 0); }
  // the saves, as the catalogue reads them
  x() {
    const g = this.g, A = g.activities || {}, st = A.state || {}, I = g.interiors, P = g.passport, size = (o) => Object.keys(o || {}).length;
    let doors = 0; try { const H = new Set(P ? P.heroes().map(h => h.id) : []); for (const k of P ? P.doors() : []) if (H.has(k) || k.startsWith('hall:')) doors++; } catch { /* none yet */ }
    return { s: g.fun.s, flag: (k) => (I && I.flags && I.flags[k]) || 0, journal: size(st.done), blocki: g.collect ? g.collect.count() : 0, places: P ? size(P.book.places) : 0, doors, friends: (st.fed || []).length, stash: size(g.fun.s.stash), guide: !!(g.guide && g.guide.s && g.guide.s.st === 'done') };
  }
  hours() { return this.h; }
  stand() { return stand(this.h); }
  has(id) { return id in this.s.got; }
  game(id) { return this.has('g+:' + id) ? 2 : this.has('g:' + id) || (id === 'planet' && this.has('w1:quad')) ? 1 : 0; }
  check(now) {
    if (!now && this.t > 0) return; this.t = 0.8;
    let any = false; const day = () => { try { return this.g.passport.day(); } catch { return ''; } };
    for (const c of passed(this.x())) if (!(c.id in this.s.got)) { this.s.got[c.id] = day(); any = true; this.sum(); this.heard.push(c); this.skip.delete(c.id); bus.emit('class', { id: c.id, code: c.code, name: c.name, hours: c.hours, total: this.h }); }
    if (any) { this.save(); this._next = null; }
  }
  update(dt) { this.t -= dt; this.nextT -= dt; if (this.g.state === 'play') this.check(false); this.ui.update(dt); }

  // ------------------------------------------------------------------ what next, and where
  open(c) {
    const g = this.g; if (c.need && pieces(g.fun.s) < c.need) return false;
    if (c.at && c.at.quest) { const Q = g.fun.quests, d = Q.byId[c.at.quest]; return !!d && !!Q.npcs[d.giver]; }
    if (c.at && c.at.find === 'stash') return !!g.finds;
    return true;
  }
  near(list) { const P = this.g.player.pos; let b = null, bd = 1e9; for (const p of list) { if (!p) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; b = p; } } return b; }
  spot(c) {
    const g = this.g, a = c.at; if (!a) return null;
    try {
      if (a.game) { const G = g.fun.games, e = G.get(a.game), p = e && this.near(G.spots(e).map(p => ({ x: p[0], z: p[1] }))); return p && { x: p.x, z: p.z, label: a.world ? `${c.how}` : c.how, name: e.name }; }
      if (a.quest) { const Q = g.fun.quests, d = Q.byId[a.quest], q = Q.npcs[d.giver]; return { x: q.x, z: q.z, label: `Meet ${q.name} at ${q.def.place}`, name: q.name }; }
      if (a.find === 'stash') { const p = g.finds && g.finds.nearest(); return p && { x: p.x, z: p.z, y: p.y, label: 'Find a squirrel stash' }; }
      if (a.find === 'blocki') { const p = g.collect && g.collect.nearest(); return p && { x: p.x, z: p.z, label: `Find the Block I at ${shortName(p.id)}` }; }
      if (a.find === 'place') { const B = g.passport.book.places, p = this.near(g.hud.places.filter(p => p.rank <= 60 && !B[p.name])); return p && { x: p.x, z: p.z, label: `Discover ${shortName(p.name)}` }; }
      if (a.find === 'door') { const D = g.passport.doors(), I = g.interiors, d = I && this.near(I.doors.filter(d => d.kind === 'hero' && d.door === 0 && !D.has(d.key) && d.key !== 'tunnels')); return d && { x: d.x + (d.nx || 0) * 2, z: d.z + (d.nz || 0) * 2, label: `Go inside ${shortName(d.name)}` }; }
      if (a.find === 'squirrel') { const S = g.activities.squirrels, z = S && S.zones && this.near(S.zones.map(z => ({ x: z.cx, z: z.cz, name: z.name }))); return z && { x: z.x, z: z.z, label: `Make friends with a squirrel at ${shortName(z.name)}` }; }
      if (a.find === 'journal') { const o = g.tracker && this.near(g.tracker.goals(true)); return o && { x: o.x, z: o.z, label: o.label }; }
    } catch (e) { console.warn('degree spot', c.id, e); }
    return null;
  }
  // (kept for a few seconds: the compass asks four times a second)
  next() {
    if (this._next && this.nextT > 0) return this._next; this.nextT = 4;
    const P = this.g.player.pos, S = new Map(), at = (c) => { if (!S.has(c.id)) S.set(c.id, this.spot(c)); return S.get(c.id); };
    const keep = this._ids || [], x = this.x(), far = (c) => { const p = at(c); return p ? Math.hypot(p.x - P.x, p.z - P.z) - (keep.includes(c.id) ? 350 : 0) : null; };   // (what was suggested stays suggested while you walk to it)
    const L = advise(x, { far, open: (c) => this.open(c), skip: this.skip }).map(c => ({ c, spot: at(c) }));
    this._ids = L.map(o => o.c.id); return this._next = L;
  }
  other() { for (const o of this.next()) this.skip.add(o.c.id); this._next = null; this._ids = null; if (this.skip.size > 24) this.skip = new Set([...this.skip].slice(-12)); return this.next(); }
  go(c) {
    const g = this.g; if (typeof c === 'string') c = BY[c]; if (!c) return;
    if (c.at && c.at.game) { g.fun.games.go(c.at.game); return; }
    const p = this.spot(c); if (!p) return; g.hud.menu.close(); g.spawns.travel({ x: p.x, z: p.z + 2.5, yaw: 0, name: p.name || '' });
  }
}
