// Which room stands behind which window: every shop front in the rich zone gets the room of its own trade, as wide as the
// front, read off the sign on its wall (block.js SIGNS, FRONTS). A new street needs only its signs' keys in TRADE.
// ROOMS is the order of tools/pack_block.py's; face: where along the panorama (0..1) one looks in from the street.
import { FRONTS, SIGNS, RICH } from './block.js';
export const ROOMS = [['cafe', 0.27], ['pool', 0.6], ['lounge', 0.42], ['bar', 0.68], ['store', 0.76], ['food', 0.86], ['diner', 0.72], ['salon', 0.17], ['workshop', 0.3],
  ['hall', 0.6], ['lobby', 0.17], ['bedroom', 0.25], ['flat', 0.25]];
export const ANY_SHOP = 7;            // a front with no sign takes one of the first seven
export const MAX_SHOPS = 64;
const TRADE = {
  cafe: 'jj caffebene mogetee dunkin yummy yourprice yogi subway spoon cafeblue potbelly teamoji cocomero illcafe atomic',
  food: 'ebisu bangkok forage noodles royalbbq thai redscript sushi zhang',
  diner: 'culala canes mcd nwin kkitchen cracked sushiramen qdoba dimsum',
  bar: 'murphys shamrock joes', pool: 'legends',
  store: 'gameday target walgreens underground tshirts G&R att pantry',
  salon: 'tophair hair RKOOA RED',
  workshop: "RON'S",
  lobby: 'skyline bankier leasing hereleasing live skylight summit dean towne here g309 smile',
};
const roomOf = {}; for (const t in TRADE) for (const k of TRADE[t].split(' ')) roomOf[k] = ROOMS.findIndex(r => r[0] === t);
export const roomFor = (key) => roomOf[key] ?? roomOf[String(key).split(' ')[0]];

// -> [from, to, plane, room + 16 (an east or west front: from..to run along z) + 32 (seen mirrored)]
export function shopTable() {
  const out = []; if (!RICH) return out;
  const walls = [];
  const wall = (nx, nz, x, z) => { const ax = Math.abs(nx) > Math.abs(nz) ? 1 : 0, s = Math.sign(ax ? nx : nz), at = ax ? x : z; let w = walls.find(w => w.ax === ax && w.s === s && Math.abs(w.at - at) < 1.6); if (!w) walls.push(w = { ax, s, at, signs: [], fronts: [] }); return w; };
  for (const f of FRONTS) { const a = f.fr.P(f.u0, 0, f.dep), b = f.fr.P(f.u1, 0, f.dep), w = wall(f.fr.n[0], f.fr.n[2], (a[0] + b[0]) / 2, (a[2] + b[2]) / 2), i = w.ax ? 2 : 0; const lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]); w.fronts.push({ lo, hi, at: w.ax ? (a[0] + b[0]) / 2 : (a[2] + b[2]) / 2 }) }
  for (const s of SIGNS) { const room = roomFor(s.key); if (room == null || s.y > 9) continue; const w = wall(s.nx, s.nz, s.x, s.z), t = w.ax ? s.z : s.x; w.signs.push({ t, y: s.y, room, key: s.key, at: w.ax ? s.x : s.z }) }
  const put = (lo, hi, w, at, room, mir) => { if (out.length < MAX_SHOPS && hi - lo > 0.8) out.push([lo - 0.15, hi + 0.15, at, room + 16 * w.ax + 32 * mir]); };
  for (const w of walls) {
    w.fronts.sort((a, b) => a.lo - b.lo); w.signs.sort((a, b) => a.t - b.t); const runs = [];
    for (const f of w.fronts) {
      let own = null, bd = 9; for (const s of w.signs) { const d = Math.max(f.lo - s.t, s.t - f.hi, 0) + 0.12 * Math.abs(s.t - (f.lo + f.hi) / 2) + 0.25 * s.y; if (d < bd) { bd = d; own = s; } }
      const last = runs[runs.length - 1];
      if (last && last.own && own && last.own.key === own.key && f.lo - last.hi < 2.5 && f.hi - last.lo < 20 && Math.abs(last.at - f.at) < 0.8) last.hi = f.hi; else runs.push({ lo: f.lo, hi: f.hi, at: f.at, own });
    }
    for (const r of runs) { const h = Math.abs(Math.round((r.lo + w.at) * 7)); put(r.lo, r.hi, w, r.at, r.own ? r.own.room : h % ANY_SHOP, h & 1); }
    // a sign over plain windows, no front of its own: halfway to its neighbours
    w.signs.forEach((s, i) => {
      if (runs.some(r => r.own === s || (s.t > r.lo && s.t < r.hi)) || w.signs.some(o => o.y < s.y && Math.abs(o.t - s.t) < 1.5)) return;
      let lo = s.t - 3.6, hi = s.t + 3.6; for (const o of w.signs) if (o !== s && Math.abs(o.t - s.t) > 0.5) { if (o.t < s.t) lo = Math.max(lo, (o.t + s.t) / 2); else hi = Math.min(hi, (o.t + s.t) / 2); }
      for (const r of runs) { if (r.hi < s.t) lo = Math.max(lo, r.hi + 0.3); if (r.lo > s.t) hi = Math.min(hi, r.lo - 0.3); }
      put(lo, hi, w, s.at, s.room, i & 1);
    });
  }
  return out;
}
