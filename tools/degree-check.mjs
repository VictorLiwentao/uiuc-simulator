// npm run degree: the course catalogue adds up. In node, no browser: about half of it graduates you, whatever half you like;
// every class can be passed, says what to do, and is suggested at the right time; an old save never loses a semester.
import { CLASSES, KINDS, TOTAL, advise, passed, hoursOf, STASHES } from '../src/degree/classes.js';
import { LADDER, GRAD, PER, stand, transfer } from '../src/degree/ladder.js';
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('  FAILED:', what); } };
const empty = () => ({ s: { races: {}, songs: {}, golf: { holes: {} }, quests: {}, secrets: {}, worlds: {}, walls: {} }, flag: () => 0, journal: 0, blocki: 0, places: 0, doors: 0, friends: 0, stash: 0, guide: false });
const full = () => { const got = Object.fromEntries(Array.from({ length: 21 }, (_, i) => ['p' + i, 1])); got.king = 1; const world = { got };
  return { s: { races: Object.fromEntries(['quad', 'cork', 'eng', 'stad', 'greenswing', 'crit'].map(k => [k, { medal: 'gold' }])), songs: Object.fromEntries('abcdefghi'.split('').map(k => [k, { pass: true, grade: 'S' }])), golf: { rounds: 3, best: 24, holes: {} }, tag: { wins: 9 }, tower: { rows: 40, medal: 'gold' },
    quests: Object.fromEntries(CLASSES.filter(c => c.at && c.at.quest).map(c => [c.at.quest, 'done'])), folk: Object.fromEntries(CLASSES.filter(c => c.at && c.at.folk).map(c => [c.at.folk, 'done'])), secrets: Object.fromEntries('abcdefgh'.split('').map(k => [k, 1])), worlds: { quad: world, corn: world, bell: world, winter: world }, walls: { a: { done: true, medal: 'gold' } } },
    flag: (k) => (k === 'arc.wall.best' ? 15 : 300), journal: 13, blocki: 16, places: 122, doors: 30, friends: 40, stash: STASHES, guide: true }; };
const ids = new Set(CLASSES.map(c => c.id)), codes = new Set(CLASSES.map(c => c.code));
ok(ids.size === CLASSES.length, 'every id once'); ok(codes.size === CLASSES.length, `every code once (${CLASSES.length - codes.size} twice)`);
for (const c of CLASSES) { ok(KINDS.some(k => k.id === c.kind), `${c.id}: a chapter of its own`); ok(c.hours > 0 && Number.isInteger(c.hours), `${c.id}: whole hours`); ok(!c.after || ids.has(c.after), `${c.id}: comes after something that exists`); ok(c.how || (c.at && c.at.quest), `${c.id}: says what to do`); ok(c.name.length <= 36, `${c.id}: the name fits a card`); }
ok(passed(empty()).length === 0, 'a new player has passed nothing'); { const p = new Set(passed(full()).map(c => c.id)), m = CLASSES.filter(c => !p.has(c.id)); ok(!m.length, `everything can be passed (${m.map(c => c.id)})`); }
const need = PER * (GRAD - 1), part = need / TOTAL; ok(part > 0.4 && part < 0.6, `about half of the catalogue graduates you (${need} of ${TOTAL})`);
ok(LADDER[LADDER.length - 1].h <= TOTAL * 0.96, `the top can be reached without every last thing (${LADDER[LADDER.length - 1].h} of ${TOTAL})`);
for (let i = 1; i < LADDER.length; i++) ok(LADDER[i].h > LADDER[i - 1].h, `step ${i + 1} is above the one before`);
for (const k of KINDS) ok(TOTAL - hoursOf(CLASSES.filter(c => c.kind === k.id)) >= need, `you can graduate without ${k.name}`);
ok(hoursOf(CLASSES.filter(c => c.kind !== 'master')) >= need * 1.25, 'and without any Honors class');
// play it through by the adviser's word: always three different things to do, and the easy ones first
{ const x = empty(), F = full(), have = new Set(['orient']); let h = 15, turns = 0; const first = []; const sim = () => ({ ...x });
  ok(advise(empty()).length === 3, 'three suggestions at the start');
  const fake = { ...empty() }; const orig = CLASSES.map(c => c.done); CLASSES.forEach(c => { c.done = () => have.has(c.id); });
  while (h < need && turns < 200) { const a = advise(fake); ok(a.length === 3, `three suggestions at ${h} hours`); ok(new Set(a.map(c => c.kind === 'folk' ? 1 : ['find', 'explore'].includes(c.kind) ? 2 : 0)).size >= 2, `not three of a kind at ${h} hours`); const c = a[turns % 3]; ok(!have.has(c.id), 'nothing twice'); have.add(c.id); if (first.length < 8) first.push(c); h += c.hours; turns++; }
  CLASSES.forEach((c, i) => { c.done = orig[i]; }); ok(turns >= 35 && turns <= 60, `a degree is ${turns} classes after orientation`); ok(first.every(c => c.ease <= 1), `the first eight are easy (${first.map(c => c.id)})`); void sim; void F; }
// an old save: the hours its acorns stood for are kept as transfer credit
for (const e of [0, 150, 200, 1399, 4400, 9000, 20000]) { const t = transfer(e, 0); ok(stand(t).n >= stand(0).n && t >= 0, `${e} acorns`); }
ok(transfer(4400, 0) >= need, 'a graduate stays a graduate'); ok(transfer(13000, 0) >= LADDER[LADDER.length - 1].h, 'a legend stays a legend'); ok(transfer(4400, 200) === 0, 'no double credit'); ok(transfer(0, 0) === 0, 'nothing from nothing');
console.log(bad ? `degree check: ${bad} of ${n} FAILED` : `degree check passed (${n}): ${CLASSES.length} classes, ${TOTAL} hours, ${need} to graduate`); process.exit(bad ? 1 : 0);
