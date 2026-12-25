// The course catalogue: everything on campus that counts toward your degree, as one flat list. A class is something you
// DID (won a game, helped a person, finished a world, found things), never something you ground out: acorns are money,
// credit hours are progress. Take them in any order; about half of the catalogue graduates you.
//
// A new game, person, world or kind of find joins the degree with one entry here (and nothing else):
//   { id, code, name, hours, kind, how, done(x), prog(x)?, at }
//   code   what the transcript prints: 'WALL 101'          how   what to do, one short line, as an instruction
//   kind   start | game | master | world | folk | find | explore   (KINDS: the catalogue's chapters, in order)
//   done   true once it is passed, prog [n, of] on the way there; both read x, the saves as plain data (see Degree.x):
//          { s: fun.s, flag(k), journal: Set, blocki, places, doors, friends, guide, stash: a count }
//   at     where it is, by name, for the compass and the signs: { game: id } (fun.games), { quest: id },
//          { find: 'stash' | 'blocki' | 'place' | 'door' | 'squirrel' } (the nearest one not found yet), or null
//   after  id of a class that comes first (it is not suggested before that one is passed)
//   ease   0 (a minute) to 3 (practice): what the adviser suggests first
// Rules only: no three.js, no DOM (tools/degree-check.mjs runs this in node).
import { WORLDS } from '../planets/world/list.js';

export const KINDS = [
  { id: 'start', name: 'Orientation', line: 'Everyone\'s first class.' },
  { id: 'game', name: 'Games', line: 'Play one and win it.' },
  { id: 'world', name: 'Study abroad', line: 'Four worlds through the telescope.' },
  { id: 'folk', name: 'People', line: 'Somebody on campus needs you.' },
  { id: 'find', name: 'Field work', line: 'Things hidden all over campus.' },
  { id: 'explore', name: 'Campus life', line: 'Go places. Do the traditions.' },
  { id: 'master', name: 'Honors', line: 'The same games, played beautifully.' },
];

const C = (code, name, hours, how, done, o = {}) => ({ code, name, hours, how, done, ease: 1, ...o });
const medal = (x, ids, want) => ids.filter(i => { const m = (x.s.races[i] || {}).medal; return want ? m === want : !!m; }).length;
const BOARD = ['quad', 'cork', 'eng', 'stad'];
const n = (o) => Object.keys(o || {}).length;
const best = (x, g) => (x.s[g] || {}).best || 0;
const songs = (x, f) => Object.values(x.s.songs || {}).filter(r => r && f(r)).length;
const steps = (get, list) => (x) => { const v = get(x), of = list; return [Math.min(v, of), of]; };

const GAMES = {
  // the first one is meant to be won on a first visit; the second asks for practice
  suit: [C('SWNG 101', 'Green Street, From Above', 3, 'Finish a suit race with a medal', (x) => medal(x, ['greenswing']) > 0, { ease: 1 }),
    C('SWNG 401', 'Advanced Swinging', 3, 'Win gold in a suit race', (x) => medal(x, ['greenswing'], 'gold') > 0)],
  wall: [C('WALL 101', 'Four Score and Seven', 3, 'Run the wall at Lincoln Hall to the end', (x) => Object.values(x.s.walls || {}).some(w => w && w.done), { ease: 0 }),
    C('WALL 402', 'Rhetoric at Full Speed', 3, 'Win gold on the Lincoln Hall wall', (x) => Object.values(x.s.walls || {}).some(w => w && w.medal === 'gold'))],
  board: [C('AERO 110', 'Rings and Things', 3, 'Win a medal in a hoverboard race', (x) => medal(x, BOARD) > 0, { ease: 1 }),
    C('AERO 410', 'Flight, With Honors', 4, 'Win gold in three hoverboard races', (x) => medal(x, BOARD, 'gold') >= 3, { prog: steps((x) => medal(x, BOARD, 'gold'), 3) })],
  bike: [C('BIKE 120', 'Urban Cycling', 3, 'Win a medal in the bike race', (x) => medal(x, ['crit']) > 0, { ease: 1 }),
    C('BIKE 420', 'Drafting Theory', 3, 'Win gold in the bike race', (x) => medal(x, ['crit'], 'gold') > 0)],
  golf: [C('DISC 130', 'Trees and How to Miss Them', 3, 'Play a round of Quad disc golf', (x) => (x.s.golf || {}).rounds > 0, { ease: 2, prog: (x) => [Math.min(9, n((x.s.golf || {}).holes)), 9] }),
    C('DISC 430', 'The Elm Always Wins', 3, 'Finish nine holes at par 27 or better', (x) => { const b = (x.s.golf || {}).best; return b != null && b <= 27; })],
  tag: [C('TAG 105', 'Introduction to Running After People', 3, 'Earn silver in Quad Tag', (x) => (x.s.tag || {}).wins > 0, { ease: 1 }),
    C('TAG 405', 'You Are It: A Seminar', 3, 'Earn silver in Quad Tag five times', (x) => (x.s.tag || {}).wins >= 5, { prog: steps((x) => (x.s.tag || {}).wins || 0, 5) })],
  bell: [C('MUS 140', 'Bells for Beginners', 3, 'Pass a song on the Altgeld chimes', (x) => songs(x, r => r.pass) > 0, { ease: 1 }),
    C('MUS 440', 'Songbook Recital', 4, 'Get an A or better on five songs', (x) => songs(x, r => r.grade === 'A' || r.grade === 'S') >= 5, { prog: steps((x) => songs(x, r => r.grade === 'A' || r.grade === 'S'), 5) })],
  tower: [C('ARCH 150', 'Falling Bricks', 3, 'Fill ten rows in the bell tower', (x) => (x.s.tower || {}).rows >= 10, { ease: 1, prog: steps((x) => (x.s.tower || {}).rows || 0, 10) }),
    C('ARCH 450', 'Structural Euphoria', 3, 'Win gold in The Full Peal', (x) => (x.s.tower || {}).medal === 'gold')],
  // (what was won at the quiet versions of these three, on the Rec Room lanes, against the goalie and on the ARC's indoor wall, still counts)
  bowl: [C('KIN 160', 'Bowling, Seriously', 3, 'Score 75 on The Long Lane over the Quad', (x) => best(x, 'lane') >= 75 || x.flag('union:bowl3') >= 30 || x.flag('union:bowl10') >= 90, { ease: 0, prog: (x) => [Math.min(75, best(x, 'lane')), 75] }),
    C('KIN 460', 'Applied Pins', 3, 'Score 220 on The Long Lane', (x) => best(x, 'lane') >= 220 || x.flag('union:bowl3') >= 60 || x.flag('union:bowl10') >= 150)],
  slap: [C('KIN 170', 'Structural Ice', 3, 'Win a medal in Break the Ice at the Ice Arena', (x) => ['bronze', 'silver', 'gold'].includes((x.s.rink || {}).medal) || x.flag('ice.best') >= 3, { ease: 1, prog: (x) => [Math.min(4000, best(x, 'rink')), 4000] }),
    C('KIN 470', 'Structural Ice, Removed', 3, 'Win gold in Break the Ice', (x) => (x.s.rink || {}).medal === 'gold' || x.flag('ice.points') >= 11)],
  climb: [C('KIN 180', 'Holding On', 3, 'Climb 38 meters in High Tide at the ARC pool', (x) => best(x, 'tide') >= 38 || x.flag('arc.wall.best') > 0, { ease: 1, prog: (x) => [Math.min(38, Math.floor(best(x, 'tide'))), 38] }),
    C('KIN 480', 'Holding On, Quickly', 3, 'Ring the bell at the top of High Tide', (x) => best(x, 'tide') >= 100 || (x.flag('arc.wall.best') > 0 && x.flag('arc.wall.best') < 20))],
};
const got = (x, w) => n(((x.s.worlds || {})[w] || {}).got);
const ABROAD = { quad: ['ABRD 201', 'ABRD 202', 'ABRD 203'], corn: ['ABRD 211', 'ABRD 212', 'ABRD 213'], bell: ['ABRD 221', 'ABRD 222', 'ABRD 223'], winter: ['ABRD 231', 'ABRD 232', 'ABRD 233'] };

// the people: the students (fun/quests.js) and the campus characters (src/folk), by the id of what they ask
const QUEST = [['icard', 'HELP 101', 'The Lost i-card', 0], ['chimes', 'HELP 102', 'Ring It Out', 1], ['golf1', 'HELP 103', 'Fore! Quad Edition', 1], ['race1', 'HELP 104', 'Ring Rookie', 1], ['census', 'HELP 105', 'Squirrel Census', 0], ['flyers', 'HELP 106', 'Flyers in the Wind', 1],
  ['photos', 'HELP 201', 'Golden Hour Portfolio', 0], ['calc', 'HELP 202', 'Calculator Crisis', 0], ['drone', 'HELP 203', 'Drone on the Roof', 1], ['pizza', 'HELP 204', 'Hot Slice Express', 1], ['bike', 'HELP 205', 'Wheels of Fire', 2], ['leaves', 'HELP 206', 'Golden Ginkgo', 1]];
export const FOLK = [
  ['statue', 'FOLK 301', 'The Man Who Won\'t Move', 'Help the living statue by the Alma Mater'],
  ['gus', 'FOLK 302', 'Leaf Management', 'Help Gus the groundskeeper with his leaves'],
  ['quill', 'FOLK 303', 'A Hat in the Wind', 'Catch Professor Quill\'s runaway hat'],
  ['tilly', 'FOLK 304', 'One-Person Marching Band', 'Be Tilly the tuba player\'s drum'],
  ['ollie', 'FOLK 305', 'Coffee, Urgently', 'Wake Ollie with a full cup of coffee'],
  ['bram', 'FOLK 306', 'Facts, Mostly', 'Fix the facts on Bram\'s campus tour'],
  ['ghost', 'FOLK 307', 'Slightly Overdue', 'Return a very late library book for a ghost'],
  ['kernel', 'FOLK 308', 'Counsel for the Corn', 'Clear the shade off the Morrow Plots for their lawyer'],
  ['duck', 'FOLK 309', 'The Boneyard Regatta', 'Win Captain Ducky\'s race down Boneyard Creek'],
  ['mayor', 'FOLK 310', 'Vote Squirrel', 'Get the squirrel mayor re-elected'],
];

export const STASHES = 120;   // squirrels' stashes on roofs and in corners (src/finds)
const FINDS = [];
for (let i = 1; i <= 8; i++) FINDS.push({ id: 'stash' + i, ...C(`NUTS ${100 + i * 15 - 15}`, ['First Stash', 'A Nose for Nuts', 'Rooftop Forager', 'Squirrel Logic', 'Private Collector', 'Hoarder', 'They Know Your Name', 'Every Last Nut'][i - 1], i < 3 ? 2 : 3,
  `Find ${i * STASHES / 8} squirrel stashes`, (x) => x.stash >= i * STASHES / 8, { kind: 'find', ease: i < 3 ? 0 : 2, after: i > 1 ? 'stash' + (i - 1) : null, at: { find: 'stash' }, prog: steps((x) => x.stash, i * STASHES / 8) }) });

export const CLASSES = [
  { id: 'orient', ...C('UIUC 100', 'Orientation', 15, 'Finish Orientation with June', (x) => !!x.guide, { kind: 'start', ease: 0, at: null }) },
  ...Object.entries(GAMES).flatMap(([g, [a, b]]) => [{ ...a, id: 'g:' + g, kind: 'game', at: { game: g } }, { ...b, id: 'g+:' + g, kind: 'master', ease: 3, after: 'g:' + g, at: { game: g } }]),
  ...WORLDS.flatMap((w) => { const half = Math.ceil(w.total / 2), K = ABROAD[w.id], at = { game: 'planet', world: w.id };
    return [{ id: 'w1:' + w.id, ...C(K[0], w.name, 3, `Find five pieces of glass in ${w.name}`, (x) => got(x, w.id) >= 5, { kind: 'world', ease: w.id === 'quad' ? 0 : 1, at, world: w.id, need: w.need, prog: steps((x) => got(x, w.id), 5) }) },
      { id: 'w2:' + w.id, ...C(K[1], `${w.name}: Fluency`, 3, `Find ${half} pieces of glass in ${w.name}`, (x) => got(x, w.id) >= half, { kind: 'world', ease: 2, at, world: w.id, need: w.need, after: 'w1:' + w.id, prog: steps((x) => got(x, w.id), half) }) },
      { id: 'w3:' + w.id, ...C(K[2], `${w.name}: Royal Audience`, 4, `Beat the Squirrel King in ${w.name}`, (x) => !!(((x.s.worlds || {})[w.id] || {}).got || {}).king, { kind: 'world', ease: 2, at, world: w.id, need: w.need, after: 'w1:' + w.id }) }]; }),
  ...QUEST.map(([id, code, name, ease]) => ({ id: 'q:' + id, ...C(code, name, 2, '', (x) => (x.s.quests || {})[id] === 'done', { kind: 'folk', ease, at: { quest: id } }) })),
  ...FOLK.map(([id, code, name, how]) => ({ id: 'f:' + id, ...C(code, name, 3, how, (x) => (x.s.quests || {})[id] === 'done', { kind: 'folk', ease: 1, at: { quest: id } }) })),
  ...FINDS,
  ...[4, 8, 16].map((k, i) => ({ id: 'blocki' + k, ...C(`ORNG ${100 * (i + 1)}`, ['Seeing Orange', 'Block Party', 'The Whole Alphabet of One Letter'][i], [1, 2, 3][i], `Find ${k} Block I tokens`, (x) => x.blocki >= k, { kind: 'find', ease: i ? 2 : 1, after: i ? 'blocki' + [4, 8][i - 1] : null, at: { find: 'blocki' }, prog: steps((x) => x.blocki, k) }) })),
  ...[3, 8].map((k, i) => ({ id: 'secret' + k, ...C(`MYST ${200 + i * 200}`, ['Rumors', 'It Was All True'][i], [2, 4][i], `Uncover ${k} campus secrets`, (x) => n(x.s.secrets) >= k, { kind: 'find', ease: 3, after: i ? 'secret3' : null, at: null, prog: steps((x) => n(x.s.secrets), k) }) })),
  ...[10, 30, 60].map((k, i) => ({ id: 'place' + k, ...C(`GEOG ${100 * (i + 1)}`, ['Where Am I', 'Shortcuts', 'Human Map'][i], [1, 2, 3][i], `Discover ${k} places on campus`, (x) => x.places >= k, { kind: 'explore', ease: i, after: i ? 'place' + [10, 30][i - 1] : null, at: { find: 'place' }, prog: steps((x) => x.places, k) }) })),
  ...[3, 10].map((k, i) => ({ id: 'door' + k, ...C(`ARCH ${100 + i * 100}`, ['Doors: Pull or Push', 'Interiors'][i], [1, 2][i], `Walk into ${k} campus buildings`, (x) => x.doors >= k, { kind: 'explore', ease: i, after: i ? 'door3' : null, at: { find: 'door' }, prog: steps((x) => x.doors, k) }) })),
  ...[5, 20].map((k, i) => ({ id: 'friend' + k, ...C(`ANSC ${110 + i * 200}`, ['Pecan Diplomacy', 'One of Them Now'][i], [1, 2][i], `Befriend ${k} squirrels`, (x) => x.friends >= k, { kind: 'explore', ease: i, after: i ? 'friend5' : null, at: { find: 'squirrel' }, prog: steps((x) => x.friends, k) }) })),
  ...[4, 10].map((k, i) => ({ id: 'trad' + k, ...C(`HIST ${120 + i * 200}`, ['Campus Traditions', 'Keeper of Traditions'][i], [2, 3][i], `Check off ${k} journal goals`, (x) => x.journal >= k, { kind: 'explore', ease: 1 + i, after: i ? 'trad4' : null, at: { find: 'journal' }, prog: steps((x) => x.journal, k) }) })),
];
export const BY = Object.fromEntries(CLASSES.map(c => [c.id, c]));
export const TOTAL = CLASSES.reduce((a, c) => a + c.hours, 0);

// hours earned from the saves (x), before any transfer credit
export const passed = (x) => CLASSES.filter(c => { try { return !!c.done(x); } catch { return false; } });
export const hoursOf = (list) => list.reduce((a, c) => a + c.hours, 0);

// The adviser: three classes worth taking next. One of each flavour (a game or a world, a person, something to find or
// see), easy ones first, near ones before far ones, never one whose turn hasn't come. `far(c)` gives metres (or null when it
// has no place), `open(c)` whether it can be started now; `skip` a Set of ids put aside with "Something else".
const FLAVOUR = { game: 0, world: 0, master: 0, folk: 1, find: 2, explore: 2, start: 0 };
export function advise(x, { far = () => null, open = () => true, skip = new Set(), k = 3 } = {}) {
  const have = new Set(passed(x).map(c => c.id)), cost = (c) => { const d = far(c); return c.ease * 420 + Math.min(1500, d == null ? 700 : d) + (c.kind === 'master' ? 1200 : 0) + (skip.has(c.id) ? 1e5 : 0) - (c.prog ? 500 * frac(c, x) : 0); };
  const L = CLASSES.filter(c => c.kind !== 'start' && !have.has(c.id) && (!c.after || have.has(c.after)) && open(c)).map(c => ({ c, v: cost(c) })).sort((a, b) => a.v - b.v).map(o => o.c);
  const out = []; for (const f of [0, 1, 2]) { const c = L.find(c => FLAVOUR[c.kind] === f); if (c) out.push(c); }
  for (const c of L) { if (out.length >= k) break; if (!out.includes(c)) out.push(c); }
  return out.slice(0, k);
}
export const frac = (c, x) => { if (!c.prog) return 0; try { const [a, b] = c.prog(x); return b ? Math.min(1, a / b) : 0; } catch { return 0; } };
