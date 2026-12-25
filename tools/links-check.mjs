// A friend's link (src/share.js): what it opens, what it leaves out, and that a game sent and opened is the same game.
//   npm run links
import './finds/dom.mjs';
if (!document.head) document.head = { appendChild() {} };
let bad = 0, n = 0; const ok = (what, v, more = '') => { n++; if (!v) { bad++; console.log('FAILED', what, more); } };
globalThis.history = { state: null, replaceState(a, b, u) { this.url = u; } };
const at = (s) => { globalThis.location = { search: s, hostname: 'localhost', origin: 'http://localhost', pathname: '/', hash: '' }; }; at('');
const { Share, DARES } = await import('../src/share.js');
const open = (s) => { at(s); const S = new Share({ fun: { games: { get: (id) => ({ name: id, place: '' }) } } }); S.send = (kind, url) => { S.sent = url; }; return S; };
for (const id in DARES) {
  const D = DARES[id], a = open(''); a.dayOf(id, '2026-12-24'); a.game(id, 90); const q = a.sent.split('?')[1], b = open('?' + q);
  ok(`${id}: the score arrives`, b.challenge && b.challenge.id === id && b.challenge.beat === 90, a.sent);
  ok(`${id}: the address is clean afterwards`, history.url === '/', history.url);
  ok(`${id}: ${D.daily ? 'the same day' : 'no day'}`, b.dayOf(id, '2027-01-03') === (D.daily ? '2026-12-24' : '2027-01-03'));
  ok(`${id}: a day is for its own game only`, Object.keys(DARES).filter(o => o !== id).every(o => b.dayOf(o, 'x') === 'x'));
  if (D.daily) { b.dayOf(id, '2027-01-03'); b.game(id, 95); ok(`${id}: sent on, still the same day`, /on=2026-12-24/.test(b.sent), b.sent); }
  if (D.v) { const o = open(`?game=${id}&beat=90`); ok(`${id}: a score from the old rules is left out, the game still opens`, o.challenge.id === id && o.challenge.beat === null && o.pending.kind === 'game'); }
  for (const x of ['-5', 'abc', '1e99', '', String(D.max + 1)]) ok(`${id}: beat=${x} is left out`, open(`?game=${id}&beat=${x}${D.v ? '&v=' + D.v : ''}`).challenge.beat === null);
}
for (const d of ['2026-13-45', '../x', '<b>', '20261224', '']) ok(`on=${d} is left out`, open(`?game=climb&beat=50&on=${encodeURIComponent(d)}`).challenge.on === null);
ok('an unknown game opens nothing', open('?game=constructor&beat=5').challenge === null && open('?game=nope').pending === null);
ok('v and on alone open nothing', open('?v=2&on=2026-12-24').pending === null);
console.log(bad ? `links check: ${bad} of ${n} FAILED` : `links check: all ${n} pass`); process.exit(bad ? 1 : 0);
