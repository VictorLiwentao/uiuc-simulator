// The squirrel feeder's tables, its save and the visits while you are away (src/sill.js is the feeder in the world and
// its cards). Nothing here touches the game: the simulation is plain data in, plain data out, so it can be tested and
// so the daily challenge (daily.js) can ask about the feeder before the game has made one.
//
// Visits come from real time and a seeded random generator: visit k of a player always rolls the same numbers, so
// opening the page often changes nothing, and a reload in the middle of a visit sees the same squirrel. Rules:
//   · one visit slot every 45-90 minutes while there is food (the first ever comes within a quarter of an hour);
//   · each visitor eats one portion; the food lasts FOODS[i].visits visits;
//   · at most MAX_WAIT gifts wait for you (then visits pause until you collect), at most DAY_CAP visits a Chicago day;
//   · at night (Chicago, 8 pm to 6 am) only flying squirrels come, and only some nights' slots;
//   · time only runs forward: a clock set back waits until real time catches up (unless it was a week or more out, a broken
//     clock, which starts the schedule again from now). Setting it forward just spends days you would have had anyway.
// Tables are registries: a new food, trinket or night visitor is one more line.

export const KEY = 'uiuc.sill';
export const MAX_WAIT = 6, DAY_CAP = 10;
const MIN = 60e3, HOUR = 3600e3, DAY = 24 * HOUR;
const GAP = [45, 90];          // minutes between visit slots
const FIRST = [8, 15];         // ... and to the first visit after your first feeder goes up
const NIGHT = [20, 6];         // Chicago hours when only flying squirrels come

// ------------------------------------------------------------------ the tables
// Food, sold at the feeder (pecans are free). visits: portions; black / fly / pinto: chances of a new black coat, of a
// flying squirrel in a night slot, of Pinto Bean in a day slot (only if she already trusts you); acorns: a gift's range;
// trinket / special: chances of a trinket or a shop item instead of acorns.
export const FOODS = [
  { id: 'pecan', name: 'Pecans', price: 0, visits: 5, col: '#8a5530', line: 'From your pocket. Everyone likes a pecan.',
    black: 0.05, fly: 0.07, pinto: 0.001, acorns: [6, 14], trinket: 0.12, special: 0.006 },
  { id: 'peanut', name: 'Peanuts in the shell', price: 40, visits: 7, col: '#d9b37c', line: 'The crunch they love. More visitors bring trinkets.',
    black: 0.07, fly: 0.1, pinto: 0.002, acorns: [8, 18], trinket: 0.2, special: 0.012 },
  { id: 'corn', name: 'Dried field corn', price: 80, visits: 9, col: '#f0bf2e', line: 'A cob from a Champaign County farm. Black squirrels can\'t resist it.',
    black: 0.2, fly: 0.08, pinto: 0.002, acorns: [10, 20], trinket: 0.18, special: 0.015 },
  { id: 'walnut', name: 'Walnut and berry mix', price: 150, visits: 10, col: '#6e3c24', line: 'The good stuff: rare visitors and the best gifts.',
    black: 0.12, fly: 0.16, pinto: 0.005, acorns: [12, 26], trinket: 0.3, special: 0.03 },
];
export const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));

// coats of the visitors (colours for the little portraits; the 3D coats live in squirrels.js)
export const COATS = {
  fox: { label: 'fox squirrel', back: '#9a5f36', belly: '#e0954f', tail: '#c97c45' },
  grey: { label: 'eastern gray squirrel', back: '#8a857e', belly: '#ece7dc', tail: '#b9b3a8' },
  black: { label: 'black squirrel', rare: true, back: '#2a2522', belly: '#3a322d', tail: '#5a4636', ink: '#2b2522' },
  flying: { label: 'southern flying squirrel', rare: true, back: '#85776a', belly: '#f2ede3', tail: '#a3937e', ink: '#34427a', night: true },
  pinto: { label: 'Pinto Bean', rare: true, back: '#f1ece2', belly: '#faf7f1', tail: '#e9dfcf', ink: '#9c7410', patch: '#94643a' },   // white, brown patches
};
// Illinois really has southern flying squirrels: small, big-eyed, out only at night
export const FLYERS = ['Velvet', 'Comet', 'Moonbeam', 'Dusk', 'Nightcap'];

// Trinkets: little campus things a squirrel might find. tier 1 common, 2 uncommon, 3 rare, 0 only from Pinto Bean.
// c: the colour of its picture; svg: a 24 x 24 line drawing (stroke currentColor), so it prints like a stamp too.
const T = (id, tier, name, line, c, svg) => ({ id, tier, name, line, c, svg });
export const TRINKETS = [
  T('penny', 1, 'Lucky penny', 'Heads up, and rubbed shiny, like Lincoln\'s nose.', '#c98a4b', '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="5.4" stroke-dasharray="1 1.7"/><path d="M10.6 15v-2.2c-.9-.5-1-2.1.1-2.7 1.2-.6 2.6.2 2.5 1.4l.8 1-.8.2c.1.9-.4 1.6-1.2 1.8"/>'),
  T('chalk', 1, 'Chalk stub', 'Quad chalk, worn down to a nub. Still a little orange.', '#ff9a5c', '<path d="M5.5 15.5l7.5-7.5 3 3-7.5 7.5z"/><path d="M13 8l1.8-1.8 3 3L16 11"/><path d="M5 20.5h.1M8 21h.1M3.5 18h.1"/>'),
  T('pick', 1, 'Guitar pick', 'Dropped by someone busking on the Quad. A little chewed.', '#ff6a12', '<path d="M12 20.5c-3.2-3.2-6.2-7.4-6.2-11C5.8 6.4 8.6 4.6 12 4.6s6.2 1.8 6.2 4.9c0 3.6-3 7.8-6.2 11z"/><path d="M15 7.5l-1.5 2"/>'),
  T('pawn', 1, 'Chess pawn', 'From a game left mid-move outside the Union.', '#e8e1d2', '<circle cx="12" cy="6.8" r="2.6"/><path d="M9.6 10.2h4.8M10.4 10.6 9.6 16h4.8l-.8-5.4M8 16.2h8l1 3.6H7z"/>'),
  T('hairtie', 1, 'Hair tie', 'Everyone on campus has lost at least one.', '#ff7aa8', '<ellipse cx="12" cy="12" rx="7.5" ry="5.6"/><ellipse cx="12" cy="12" rx="4.8" ry="3.2"/>'),
  T('crane', 1, 'Paper crane', 'Folded from a page of somebody\'s syllabus.', '#f4ead8', '<path d="M2.5 13.5l6.5-1 3.2-6.5 1.8 6.6 7.5-3.6-5.2 6.4-2.3 4.1-3-4.4z"/><path d="M12.2 6l.9 7.5"/>'),
  T('cap', 1, 'Acorn cap', 'Blow across it just right and it whistles.', '#b07a45', '<path d="M4.5 13c0-4 3.3-6.6 7.5-6.6s7.5 2.6 7.5 6.6z"/><path d="M12 6.4V4M7.5 10h9M9 13l1-3M12 13v-3M15 13l-1-3"/>'),
  T('cone', 1, 'Tiny pine cone', 'Small enough for a squirrel to carry in one paw.', '#9b6a3e', '<path d="M12 3.5c3.2 2.6 5.2 6.2 5.2 9.8S14.9 20.5 12 20.5s-5.2-3.6-5.2-7.2S8.8 6.1 12 3.5z"/><path d="M8 10.5l4 2 4-2M7.4 14.5l4.6 2.2 4.6-2.2M9.8 7l2.2 1.4L14.2 7"/>'),
  T('feather', 1, 'Blue jay feather', 'The jays and the squirrels argue about acorns all day.', '#4f8fe0', '<path d="M18.5 3.5C10 4.5 5.5 11 5.5 18.5l13-15z"/><path d="M5.5 18.5 4 20.5M8.5 12.5h5.5M7.3 15.5h4.5M10.5 9.3h5"/>'),
  T('pebble', 1, 'Creek pebble', 'Smooth and cool, from the bed of the Boneyard.', '#9fb3c8', '<path d="M4.5 14c0-3.6 3.2-6.2 7.5-6.2 4 0 7.5 2 7.5 5.2s-2.8 5.2-7.5 5.2c-4.2 0-7.5-1.5-7.5-4.2z"/><path d="M8.5 11.5c1.2-1 3-1.4 4.6-1.2"/>'),
  T('button', 1, 'Coat button', 'Navy blue, four holes and one loose thread.', '#5b7fc4', '<circle cx="12" cy="12" r="7.2"/><circle cx="10.3" cy="10.3" r=".9"/><circle cx="13.7" cy="10.3" r=".9"/><circle cx="10.3" cy="13.7" r=".9"/><circle cx="13.7" cy="13.7" r=".9"/><path d="M13.7 13.7l4 5"/>'),
  T('note', 1, 'Sticky note', 'It says: office hours moved to 3.', '#ffd84a', '<path d="M5 5h14v9.5L14.5 19H5z"/><path d="M14.5 19v-4.5H19M8 9h8M8 12h5"/>'),
  T('transfer', 2, 'Bus transfer', 'Crumpled, and still good until 5:40.', '#7dd6ff', '<path d="M3.5 7h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4z"/><path d="M8 10.5h6.5M8 13.5h4"/>'),
  T('earbud', 2, 'Lost earbud', 'Still has a little charge. Whose could it be?', '#f4f4f4', '<circle cx="9.5" cy="9.5" r="4.2"/><path d="M12.2 12.8l4.3 5.8a1.3 1.3 0 0 0 2.1-1.5l-3.8-5.3"/><circle cx="9.5" cy="9.5" r="1.4"/>'),
  T('pumpkin', 2, 'Tiny pumpkin', 'Rolled off a porch step on John Street.', '#ff8a2a', '<path d="M12 8c-4.6 0-7.2 2.6-7.2 5.6S8 19.2 12 19.2s7.2-2.6 7.2-5.6S16.6 8 12 8z"/><path d="M12 8c-1.7 2-1.7 9.2 0 11.2M12 8c1.7 2 1.7 9.2 0 11.2M12 8c0-1.6.6-2.7 2-3.4"/>'),
  T('die', 2, 'Twenty-sided die', 'Rolled a natural 20 on the way down the tree.', '#b45cff', '<path d="M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z"/><path d="M12 3l-3.5 11h7z M8.5 14 4 7.6M15.5 14 20 7.6M8.5 14 12 21l3.5-7"/>'),
  T('valve', 2, 'Bike valve cap', 'From the racks by Grainger. Somebody\'s tire is a little sad.', '#c0c6cc', '<path d="M9 4.5h6v4H9z"/><path d="M8 8.5h8v10a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 18.5z"/><path d="M8 12h8M8 15.5h8"/>'),
  T('marble', 2, 'Cat\'s-eye marble', 'It rolled out of somebody\'s pocket on the Quad.', '#38c6b0', '<circle cx="12" cy="12" r="7.2"/><path d="M12 4.8c-2.6 3-2.6 11.4 0 14.4"/><path d="M9 8.5c.6-.8 1.5-1.3 2.4-1.5"/>'),
  T('eraser', 2, 'Corn cob eraser', 'Pink, rubbery, and very Illinois.', '#ff9ec0', '<path d="M8.2 19.5C6 15.2 8 7 13.2 3.8c2.6 4.2 1.4 11.6-3 15.7z"/><path d="M9.6 9.6l3.4 1.1M9 13l3 1M8.8 16.4l2 .6M7.5 21l2-2.2M14 20.5l-3.5-1.5"/>'),
  T('kernel', 2, 'Blue corn kernel', 'Glossy and dark. Not from the Morrow Plots. Probably.', '#5162c9', '<path d="M7.6 6.2c2.3-1.8 6.5-1.8 8.8 0 1 4.3-1.2 10.6-4.4 12.8-3.2-2.2-5.4-8.5-4.4-12.8z"/><path d="M10 7.5c1.2-.5 2.8-.5 4 0"/>'),
  T('key', 3, 'Tiny brass key', 'It opens something very small. Nobody knows what.', '#e3b14c', '<circle cx="7.5" cy="12" r="3.6"/><path d="M11.1 12H20.5M17.2 12v3M19.8 12v2.2"/><circle cx="7.5" cy="12" r="1.2"/>'),
  T('bell', 3, 'Tiny brass bell', 'Like the Altgeld chimes, only much, much smaller.', '#ffc840', '<path d="M6.8 16c1-1.2 1.5-3 1.5-5.6a3.7 3.7 0 0 1 7.4 0c0 2.6.5 4.4 1.5 5.6z"/><path d="M5.5 16h13M10.8 18.6a1.3 1.3 0 0 0 2.4 0M12 6.7V4.5"/>'),
  T('stub', 3, 'Ticket stub', 'Half a ticket from a game at Memorial Stadium. The good half.', '#ff5f05', '<path d="M3.5 6.5H16l-1.2 1.6 1.2 1.6-1.2 1.6 1.2 1.6-1.2 1.6 1.2 1.6-1.2 1.6H3.5z"/><path d="M7 10h5M7 13h3.5M19 7.5l1.5 9"/>'),
  T('fortune', 3, 'Paper fortune', 'It reads: You will find what you buried.', '#f4ead8', '<path d="M2.5 9h19v6h-19z"/><path d="M5.5 12h10M18 12h.5"/>'),
  T('charm', 3, 'Tassel charm', 'A tiny gold year that slipped off a graduation tassel.', '#ffd27a', '<path d="M12 2.5v5.5"/><circle cx="12" cy="10" r="2"/><path d="M10.6 12 9 20.5h6L13.4 12M10.5 16h3"/>'),
  T('painted', 0, 'Painted pebble', 'White with brown patches. Pinto Bean picked it out just for you.', '#c4925f', '<path d="M4.5 14c0-3.6 3.2-6.2 7.5-6.2 4 0 7.5 2 7.5 5.2s-2.8 5.2-7.5 5.2c-4.2 0-7.5-1.5-7.5-4.2z"/><path d="M8 11c1 .9 2.3.6 2.7-.5M13 14.5c1 1 2.6.9 3.1-.3M12.5 10.2h.1" stroke-width="2.6"/>'),
];
export const TRINKET = Object.fromEntries(TRINKETS.map(t => [t.id, t]));
// rarely, a present from the Shop (ITEMS ids in src/fun/shop.js: granted with shop.unlock; one you already have is
// never rolled). A feeder-only item would need a line in shop.js ITEMS.
export const SPECIALS = [
  { id: 'leaves', name: 'Autumn Leaves', kind: 'trail', line: 'A whole armful of maple leaves, the stuff of squirrel nests. Now they follow you around: a new trail.' },
  { id: 'ears', name: 'Squirrel Ears', kind: 'hat', line: 'A fuzzy pair of ears, so you can blend in with the locals: a new hat.' },
];
export const SPECIAL = Object.fromEntries(SPECIALS.map(s => [s.id, s]));

// ------------------------------------------------------------------ Champaign time (daily.js keeps its own copy: no import cycle)
let FMT = null;
try { FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch { /* no time zones */ }
// { day: 'YYYY-MM-DD', h, m } in Champaign at ms
export function chi(ms) {
  if (FMT) { try { const p = {}; for (const x of FMT.formatToParts(new Date(ms))) p[x.type] = x.value; return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour % 24, m: +p.minute }; } catch { /* below */ } }
  const d = new Date(ms - 6 * HOUR); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes() };
}
export const isNight = (h) => h >= NIGHT[0] || h < NIGHT[1];

// ------------------------------------------------------------------ seeded random numbers (as daily.js)
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, int: (a0, a1) => a0 + Math.floor(f() * (a1 - a0 + 1)) };
}
const gapMs = (R, g = GAP) => (g[0] + R.f() * (g[1] - g[0])) * MIN;

// ------------------------------------------------------------------ the save
// f: the feeder { x, z, yaw, place, zone, at } or null; since: the Chicago day the first one went up; food { id, left };
// next: when the next visit slot is (0: none until you refill or collect); k: slots rolled so far; seed: this player's;
// t: how far the simulation has run; cap { d, n }: visits on that Chicago day; wait: gifts waiting [{ name, coat, t, gift }];
// seen: visitors met { name: { coat, n, d } }; tr: trinkets { id: count }; offers / offerDay: the "hang a feeder" card.
export const blank = () => ({ v: 1, f: null, since: '', food: { id: 'pecan', left: 0 }, next: 0, k: 0, seed: 0, t: 0, cap: { d: '', n: 0 },
  wait: [], seen: {}, tr: {}, offers: 0, offerDay: '', stats: { visits: 0, gifts: 0, acorns: 0 } });
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const str = (v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : '');
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
function gift(g) {
  if (!g || typeof g !== 'object') return null;
  if (g.k === 'a') return { k: 'a', n: num(g.n | 0, 1, 500, 10) };
  if (g.k === 't' && TRINKET[g.id]) return { k: 't', id: g.id };
  if (g.k === 'i' && SPECIAL[g.id]) return { k: 'i', id: g.id };
  return null;
}
// anything missing, broken or out of range falls back to a fresh value (a bad save never stops the game)
export function validate(o) {
  const s = blank();
  if (!o || typeof o !== 'object' || o.v !== 1) return s;
  const f = o.f;
  if (f && Number.isFinite(f.x) && Number.isFinite(f.z) && Math.abs(f.x) < 20000 && Math.abs(f.z) < 20000)
    s.f = { x: f.x, z: f.z, yaw: num(f.yaw, -10, 10, 0), place: str(f.place), zone: str(f.zone), at: num(f.at, 0, 1e15, 0) };
  s.since = isDay(o.since) ? o.since : (s.f ? '2000-01-01' : '');
  const fd = o.food && FOOD[o.food.id] ? o.food.id : 'pecan';
  s.food = { id: fd, left: num(o.food && o.food.left | 0, 0, FOOD[fd].visits, 0) };
  s.next = s.f ? num(o.next, 0, 1e15, 0) : 0;
  s.k = num(o.k | 0, 0, 1e9, 0); s.seed = num(o.seed >>> 0, 0, 4294967295, 0); s.t = num(o.t, 0, 1e15, 0);
  if (s.f && !s.seed) s.seed = hash(`${s.f.x}:${s.f.z}`) || 1;
  if (o.cap && isDay(o.cap.d)) s.cap = { d: o.cap.d, n: num(o.cap.n | 0, 0, 999, 0) };
  if (Array.isArray(o.wait)) for (const w of o.wait.slice(0, MAX_WAIT)) {
    const g = w && gift(w.gift); if (!g || !COATS[w.coat] || !str(w.name, 40)) continue;
    s.wait.push({ name: str(w.name, 40), coat: w.coat, t: num(w.t, 0, 1e15, 0), gift: g });
  }
  if (o.seen && typeof o.seen === 'object') for (const [n, v] of Object.entries(o.seen).slice(0, 400)) {
    if (!n || n.length > 40 || !v || !COATS[v.coat]) continue;
    s.seen[n] = { coat: v.coat, n: num(v.n | 0, 1, 1e6, 1), d: isDay(v.d) ? v.d : '' };
  }
  if (o.tr && typeof o.tr === 'object') for (const [id, n] of Object.entries(o.tr)) if (TRINKET[id]) s.tr[id] = num(n | 0, 1, 1e6, 1);
  s.offers = num(o.offers | 0, 0, 99, 0); s.offerDay = isDay(o.offerDay) ? o.offerDay : '';
  if (o.stats) for (const k of Object.keys(s.stats)) s.stats[k] = num(o.stats[k] | 0, 0, 1e9, 0);
  return s;
}
export function load() { try { return validate(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return blank(); } }
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }

// ------------------------------------------------------------------ actions on the save (the time: see simNow)
// time that never runs backwards: the latest of the clock and how far the simulation has got
export const simNow = (s, now) => Math.max(now, s.t || 0);
export function hang(s, f, now) {
  const first = !s.f;
  if (!s.seed) s.seed = (hash(`${now}:${f.x}:${f.z}`) ^ (Math.random() * 4294967296)) >>> 0 || 1;
  s.f = f;
  if (first) {
    s.since = s.since || chi(now).day;
    s.food = { id: 'pecan', left: FOOD.pecan.visits };   // it comes full of pecans
    s.t = simNow(s, now);
    // the very first visit comes soon, so someone who waits around sees it happen
    s.next = s.t + gapMs(rng(hash(`${s.seed}:first`)), s.stats.visits ? GAP : FIRST);
  }
}
export function refill(s, id, now) {
  const F = FOOD[id]; if (!F) return false;
  s.food = { id, left: F.visits };
  if (!s.next && s.f) { const t = simNow(s, now); s.next = t + gapMs(rng(hash(`${s.seed}:r:${s.k}`))); }
  return true;
}
// a gift taken out of the waiting list; visits paused by a full list start again
export function take(s, i, now) {
  const w = s.wait.splice(i, 1)[0]; if (!w) return null;
  const v = s.seen[w.name], d = chi(w.t || now).day;
  if (v) { v.n++; v.coat = w.coat; } else s.seen[w.name] = { coat: w.coat, n: 1, d };
  if (w.gift.k === 't') s.tr[w.gift.id] = (s.tr[w.gift.id] || 0) + 1;
  s.stats.gifts++; if (w.gift.k === 'a') s.stats.acorns += w.gift.n;
  if (!s.next && s.f && s.food.left > 0 && s.wait.length < MAX_WAIT) { const t = simNow(s, now); s.next = t + gapMs(rng(hash(`${s.seed}:c:${s.k}`))); }
  return w;
}

// ------------------------------------------------------------------ the visits
// ctx: { roster: [{ name, zone, x, z }] (the campus squirrels; x, z: their quad), pinto (she trusts you),
//        owned(id) (a Shop item you already have) }. Returns the visits it added (in order).
export function simulate(s, now, ctx) {
  const out = [];
  if (!s.f || !s.seed) return out;
  if (now < s.t) {
    if (s.t - now < 7 * DAY) return out;   // the clock went back: wait for it to catch up
    s.t = now; if (s.next > now + DAY) s.next = now + gapMs(rng(hash(`${s.seed}:clock:${s.k}`)));   // days out: a broken clock
  }
  s.t = now;
  // nothing scheduled though there is food and room for gifts (an old or damaged save): start again from now
  if (!s.next && s.food.left > 0 && s.wait.length < MAX_WAIT) s.next = now + gapMs(rng(hash(`${s.seed}:resume:${s.k}`)));
  let guard = 0;
  while (s.next && s.next <= now && guard++ < 3000) {
    if (s.food.left <= 0) { s.next = 0; break; }                 // empty: nothing until a refill
    if (s.wait.length >= MAX_WAIT) { s.next = 0; break; }        // full of gifts: nothing until you collect
    const T = s.next, R = rng(hash(`${s.seed}:${s.k++}`)), c = chi(T);
    if (s.cap.d !== c.day) s.cap = { d: c.day, n: 0 };
    if (s.cap.n >= DAY_CAP) { s.next = T + ((24 - c.h) * 60 - c.m) * MIN + gapMs(R); continue; }   // tomorrow
    const food = FOOD[s.food.id], night = isNight(c.h);
    const v = night ? (R.f() < food.fly ? flyer(R, s) : null) : visitor(R, s, food, ctx);
    if (v) {
      v.t = T; v.gift = giftFor(R, v, food, s, ctx);
      s.wait.push(v); s.food.left--; s.cap.n++; s.stats.visits++; out.push(v);
    }
    s.next = T + gapMs(R);
  }
  return out;
}
// the coat a squirrel showed you before (or is showing now, still waiting) stays its coat
function coatOf(s, name) { const v = s.seen[name]; if (v) return v.coat; const w = s.wait.find(x => x.name === name); return w ? w.coat : null; }
function flyer(R, s) {
  let tot = 0; const w = FLYERS.map(n => { const x = s.seen[n] ? 1 : 3; tot += x; return x; });
  let r = R.f() * tot, i = 0; for (; i < w.length - 1; i++) if ((r -= w[i]) <= 0) break;
  return { name: FLYERS[i], coat: 'flying' };
}
function visitor(R, s, food, ctx) {
  if (ctx.pinto && R.f() < food.pinto) return { name: 'Pinto Bean', coat: 'pinto' };
  const L = ctx.roster; if (!L || !L.length) return null;
  // mostly the squirrels of the feeder's own quad; ones you haven't met yet a little more; not the same one twice running
  const f = s.f, last = s.wait.length ? s.wait[s.wait.length - 1].name : '';
  let tot = 0; const w = ctx._w && ctx._w.length === L.length ? ctx._w : (ctx._w = new Float64Array(L.length));
  for (let i = 0; i < L.length; i++) {
    const q = L[i]; let x = q.zone === f.zone ? 6 : 1 / (1 + Math.hypot(q.x - f.x, q.z - f.z) / 250);
    if (!s.seen[q.name]) x *= 2.2;
    if (q.name === last) x *= 0.2;
    w[i] = x; tot += x;
  }
  let r = R.f() * tot, i = 0; for (; i < L.length - 1; i++) if ((r -= w[i]) <= 0) break;
  const name = L[i].name, coat = coatOf(s, name) || (R.f() < food.black ? 'black' : R.f() < 0.5 ? 'fox' : 'grey');
  return { name, coat };
}
function giftFor(R, v, food, s, ctx) {
  const rare = !!COATS[v.coat].rare, pend = (k, id) => s.wait.some(w => w.gift.k === k && w.gift.id === id);
  const special = () => { const c = SPECIALS.filter(x => !(ctx.owned && ctx.owned(x.id)) && !pend('i', x.id)); return c.length ? { k: 'i', id: c[Math.floor(R.f() * c.length)].id } : null; };
  if (v.coat === 'pinto') return (!s.tr.painted && !pend('t', 'painted') && { k: 't', id: 'painted' }) || special() || { k: 't', id: trinket(R, s, 3) };
  if (R.f() < food.special * (rare ? 3 : 1)) { const sp = special(); if (sp) return sp; }
  if (R.f() < food.trinket * (v.coat === 'flying' ? 2 : v.coat === 'black' ? 1.5 : 1)) return { k: 't', id: trinket(R, s, rare ? 2.5 : 1) };
  let n = R.int(food.acorns[0], food.acorns[1]);
  if (v.coat === 'black') n = Math.round(n * 1.5); else if (v.coat === 'flying') n = Math.round(n * 1.25);
  return { k: 'a', n };
}
// common trinkets most often, the rare ones more from rare visitors; one you don't have yet four times as likely
function trinket(R, s, boost) {
  let tot = 0; const w = TRINKETS.map(t => { const x = t.tier === 0 ? 0 : (t.tier === 1 ? 6 : t.tier === 2 ? 3 * Math.min(boost, 1.5) : boost) * (s.tr[t.id] ? 1 : 4); tot += x; return x; });
  let r = R.f() * tot; for (let i = 0; i < w.length; i++) if (w[i] && (r -= w[i]) <= 0) return TRINKETS[i].id;
  return 'penny';
}

// ------------------------------------------------------------------ the daily challenge (one entry in daily.js TEMPLATES)
// Unlike the others it depends on the player: it is only offered to someone whose feeder went up before today (so it
// can't appear, or change, in the middle of a day). Everyone else gets the next template that day. Checking on the
// feeder counts: collecting a gift or topping up the food.
export const FEEDER_DAILY = { id: 'feeder', w: 1, reward: 100, make(R, C) {
  const s = load(), today = (C.g.daily && C.g.daily.today && C.g.daily.today()) || chi(Date.now()).day;
  if (!s.f || !s.since || s.since >= today) return null;
  const at = () => { const sl = C.g.sill, f = (sl && sl.s.f) || s.f; return f; };
  return { key: 'feeder', kick: 'Squirrel feeder', title: 'Check on your feeder', text: 'See who came by: collect their gifts, or top up the food.',
    where: () => { const f = at(); return { x: f.x, z: f.z, label: 'your feeder' }; },
    go: () => (C.g.sill ? C.g.sill.spawn() : null),
    on: { sill: (d) => (d.phase === 'collect' && d.n > 0) || d.phase === 'refill' },
    hint: () => { const sl = C.g.sill; return sl ? sl.dailyHint() : ''; } };
} };
