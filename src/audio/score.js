// The score, as notes: harmony, the main theme, and how each mood is put together. Nothing here makes a sound: a Piece
// writes one bar at a time as events (instrument, time, pitch, how hard, how long), which src/music.js plays on the
// recorded orchestra and tools/sound-check.mjs reads to see that every note fits its harmony.
//
// One melody runs through everything (THEME.A and THEME.B; written for this game). The title states it, exploring hums
// it on a flute, a harp or a piano, the bike gives it a beat, swinging and flying let it soar on strings and brass, a
// race turns it to the minor, night plays it at half speed on a piano. Between statements there are rests, long ones
// when you only walk about: the campus itself is heard then.
import { WORLD_THEME, WORLD_SEC, WORLD_BEAT, WORLD_OST, WORLD_MOODS, WORLD_SPAN, NEAR, nearKind } from './worlds.js';

const rnd = Math.random;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const pc = (m) => ((m % 12) + 12) % 12;
const pick = (a) => a[(rnd() * a.length) | 0];
const range = (a, b) => a + rnd() * (b - a);

// chords relative to the key: r root above the tonic; ct chord tones, ex colour, sc the scale a melody may use
// (semitones above the chord's root)
const C = (r, ct, ex, sc) => ({ r, ct, ex, sc });
export const CH = {
  I: C(0, [0, 4, 7], [14, 9, 11], [0, 2, 4, 5, 7, 9, 11]), iii: C(4, [0, 3, 7], [10], [0, 1, 3, 5, 7, 8, 10]),
  ii: C(2, [0, 3, 7], [10, 14], [0, 2, 3, 5, 7, 9, 10]), IV: C(5, [0, 4, 7], [14, 9, 11], [0, 2, 4, 6, 7, 9, 11]),
  V: C(7, [0, 4, 7], [10, 14], [0, 2, 4, 5, 7, 9, 10]), Vs: C(7, [0, 5, 7], [14, 10], [0, 2, 5, 7, 9, 10]), vi: C(9, [0, 3, 7], [10, 14], [0, 2, 3, 5, 7, 8, 10]),
  iv: C(5, [0, 3, 7], [9], [0, 2, 3, 7, 9]), II: C(2, [0, 4, 7], [14], [0, 2, 4, 5, 7, 9]), bVII: C(10, [0, 4, 7], [14], [0, 2, 4, 6, 7, 9]), bVI: C(8, [0, 4, 7], [14, 11], [0, 2, 4, 6, 7, 11]),
  III: C(4, [0, 4, 7], [10], [0, 1, 4, 5, 7, 8, 10]),   // (the way back into the minor)
};
// melodies: [bar, 16th, length in 16ths, semitones above the tonic], with their chords ('ii|V': half a bar each)
export const THEME = {
  A: { ch: ['I', 'IV', 'vi', 'Vs|V', 'I', 'IV', 'ii|V', 'I'], n: [[0, 0, 4, 4], [0, 4, 4, 7], [0, 8, 8, 14], [1, 0, 6, 12], [1, 6, 2, 11], [1, 8, 8, 9], [2, 0, 4, 7], [2, 4, 4, 9], [2, 8, 4, 12], [2, 12, 4, 16], [3, 0, 14, 14],
    [4, 0, 4, 4], [4, 4, 4, 7], [4, 8, 6, 14], [4, 14, 2, 16], [5, 0, 8, 17], [5, 8, 4, 16], [5, 12, 4, 12], [6, 0, 6, 14], [6, 6, 2, 12], [6, 8, 4, 14], [6, 12, 4, 11], [7, 0, 14, 12]] },
  // the part that soars
  B: { ch: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'ii|Vs', 'V'], n: [[0, 0, 6, 16], [0, 6, 2, 14], [0, 8, 4, 12], [0, 12, 4, 16], [1, 0, 12, 21], [1, 12, 4, 19], [2, 0, 6, 19], [2, 6, 2, 16], [2, 8, 4, 14], [2, 12, 4, 12], [3, 0, 14, 14],
    [4, 0, 6, 16], [4, 6, 2, 14], [4, 8, 4, 12], [4, 12, 4, 16], [5, 0, 8, 21], [5, 8, 8, 24], [6, 0, 8, 21], [6, 8, 4, 19], [6, 12, 4, 17], [7, 0, 8, 14], [7, 8, 8, 19]] },
  // the same rise in the minor, for a race
  R: { ch: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'ii|V', 'V'], n: [[0, 0, 3, 9], [0, 3, 3, 12], [0, 6, 10, 16], [1, 0, 4, 17], [1, 4, 4, 16], [1, 8, 8, 12], [2, 0, 3, 12], [2, 3, 3, 16], [2, 6, 10, 19], [3, 0, 4, 17], [3, 4, 10, 14],
    [4, 0, 3, 9], [4, 3, 3, 12], [4, 6, 6, 16], [4, 12, 4, 21], [5, 0, 8, 24], [5, 8, 8, 21], [6, 0, 4, 17], [6, 4, 4, 21], [6, 8, 4, 19], [6, 12, 4, 17], [7, 0, 8, 19], [7, 8, 6, 23]] },
  // an answer in short phrases, for the quiet moods
  D: { ch: ['IV', 'I', 'ii', 'vi', 'IV', 'I', 'ii|Vs', 'I'], n: [[0, 0, 6, 9], [0, 6, 2, 12], [0, 8, 8, 16], [1, 0, 12, 14], [2, 0, 6, 9], [2, 6, 2, 12], [2, 8, 8, 14], [3, 0, 12, 12], [4, 0, 6, 9], [4, 6, 2, 12], [4, 8, 4, 16], [4, 12, 4, 19], [5, 0, 12, 16], [6, 0, 6, 14], [6, 6, 2, 12], [6, 8, 8, 14], [7, 0, 14, 12]] },
  // the stadium's march, in B flat
  M: { ch: ['I', 'IV', 'I', 'V', 'I', 'ii', 'V', 'I'], n: [[0, 0, 3, -5], [0, 3, 1, 0], [0, 4, 4, 4], [0, 8, 6, 7], [1, 0, 4, 9], [1, 4, 2, 7], [1, 6, 2, 5], [1, 8, 4, 4], [1, 12, 4, 0], [2, 0, 3, 4], [2, 3, 1, 4], [2, 4, 4, 7], [2, 8, 4, 0], [2, 12, 4, 4], [3, 0, 12, 2],
    [4, 0, 3, -5], [4, 3, 1, 0], [4, 4, 4, 4], [4, 8, 6, 7], [5, 0, 4, 9], [5, 4, 4, 14], [5, 8, 2, 12], [5, 10, 2, 9], [5, 12, 4, 7], [6, 0, 4, 5], [6, 4, 4, 2], [6, 8, 4, 2], [6, 12, 4, -1], [7, 0, 8, 0]] },
};
// the big worlds' notes come from worlds.js; a name may be used once only
const add = (to, more) => { for (const k in more) { if (k in to) throw new Error(`score: ${k} is there twice`); to[k] = more[k]; } };
add(THEME, WORLD_THEME);
const LEAD = 1.5;   // the tune over everything else
const LOOSE = [['I', 'IV', 'vi', 'Vs|V'], ['IV', 'I', 'ii', 'vi'], ['I', 'iii', 'IV', 'Vs'], ['vi', 'IV', 'I', 'Vs|V'], ['I', 'bVII', 'IV', 'I'], ['IV', 'iv', 'I', 'I']];
const LYD = ['I', 'II', 'I', 'II', 'IV', 'I', 'bVI', 'bVII'];

// Patterns over the notes of the chord, low to high (null: a rest). ost: sixteenths or eighths for short strings.
const OST = { eights: [0, 2, 1, 2, 3, 2, 1, 2], gallop: [0, null, 0, 2, 1, null, 2, 1, 3, null, 2, 1, 2, null, 1, 2], run: [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 2, 3, 2], drive: [0, 0, 2, 0, 0, 3, 0, 2, 0, 0, 2, 0, 3, 2, 1, 2] };
add(OST, WORLD_OST);
// the bass: [sixteenth, 0 root / 3 third / 5 fifth / 8 octave, how hard, length]
const BASS = { bounce: [[0, 0, 1, 3], [6, 5, 0.7, 3], [8, 0, 0.9, 3], [14, 8, 0.7, 3]], two: [[0, 0, 1, 3], [8, 5, 0.85, 3]], walk: [[0, 0, 1, 3.6], [4, 3, 0.8, 3.6], [8, 5, 0.9, 3.6], [12, 8, 0.8, 3.6]], roll: [[0, 0, 1, 3], [3, 0, 0.7, 2], [6, 8, 0.85, 2], [8, 5, 0.9, 3], [11, 5, 0.7, 2], [14, 8, 0.8, 2]],
  waltz: [[0, 0, 1, 7]], glide: [[0, 0, 1, 5], [8, 5, 0.7, 4]] };
const ARP = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 2], [0, 1, 2, 4, 3, 2, 3, 1]];
const X = (s) => [...s].map((c) => ({ X: 1, x: 0.7, o: 0.45 }[c] || 0));
const BEAT = {
  ride: { shakeA: X('x.o.x.o.x.o.x.o.'), shakeB: X('..o...o...o...oo'), tamb: X('....o.......o...') },
  ride2: { shakeA: X('x.o.x.o.x.o.x.o.'), shakeB: X('..o...o...o...oo'), tamb: X('....x.......x..o'), rim: X('......o...o.....'), bigdrum: X('x.........o.....') },
  soar: { timp: X('X.........x.....'), bigdrum: X('X...............'), snrC: X('..o...oo..o...oo') },
  big: { timp: X('X.....x.X...x.xx'), bigdrum: X('X.......x.......'), snrA: X('....x.......x.oo'), tamb: X('..o...o...o...o.') },
  race: { timp: X('X..x..x.X..x..xx'), bigdrum: X('X.......X.......'), snrC: X('o.xoo.xoo.xoo.xx'), shakeA: X('x.x.x.x.x.x.x.x.') },
  race2: { timp: X('X..x..x.X..x..xx'), bigdrum: X('X.......X.....x.'), snrA: X('....X..o....X.ox'), snrC: X('o.o.o.o.o.o.o.o.') },
  brk: { timp: X('X.......x.......'), shakeA: X('o.o.o.o.o.o.o.o.') },
};
add(BEAT, Object.fromEntries(Object.entries(WORLD_BEAT).map(([k, B]) => [k, Object.fromEntries(Object.entries(B).map(([i, p]) => [i, X(p)]))])));
// the marching line: A accent, x tap, g ghost, f flam, d double, r roll (held through '-')
const LINE = { cad: ['A.g.x.gxA.g.x.gg', 'f.gxg.x.f.gxA.x.', 'A.dgA.dgr---A...', 'x.xgA.gxx.xgA.r-', 'AgxgAgxgx.d.A...', 'f..f..f.d.d.A.A.'], end: ['A.A.AAA.A...A...', 'r-------A...A.A.', 'f.f.f.f.A.d.A...'], march: ['x.g.A.g.x.g.A.gg', 'x.gxA.g.x.gxA.r-', 'g.g.A.ggg.g.A.d.', 'x.g.A.g.d.g.A.g.'] };

// Sections. n bars; th the melody (its chords come with it), mel who plays it: [instrument, octave, how loud]; pad, bass,
// ost, arp, cnt (a slow line against the melody), beat; v from ... to: how loud it starts and ends (a build);
// hit: a cymbal on the first beat; swell: a cymbal rising into the next section; rest: seconds of silence.
const S = {
  harpIn: { n: 4, ch: ['I', 'IV', 'I', 'Vs|V'], arp: ['harp', 0.8], pad: ['str', 0.5], glk: 0.5, v: [0.6, 0.8], swell: 0.5 },
  hornA: { n: 8, th: 'A', mel: [['horn', -1, 1]], arp: ['harp', 0.6], pad: ['str', 0.6], bass: ['pizz', 'half', 0.8], v: [0.75, 0.9], swell: 0.6 },
  strA: { n: 8, th: 'A', mel: [['str', 0, 1], ['flute', 1, 0.5]], cnt: ['horn', 0.6], ost: ['spic', 'eights', 0.5], bass: ['str', 'whole', 0.8], arp: ['harp', 0.4], v: [0.85, 1], swell: 0.8 },
  fullB: { n: 8, th: 'B', mel: [['str', 0, 1], ['horn', -1, 0.8], ['tpt', 0, 0.35]], pad: ['str', 0.6], bass: ['low', 'half', 0.8], bass2: ['str', 'whole', 0.8], ost: ['spic', 'eights', 0.55], beat: 'soar', hit: 0.8, v: [0.9, 1.1], swell: 1 },
  fullA: { n: 8, th: 'A', mel: [['str', 0, 1], ['str', 1, 0.5], ['tpt', 0, 0.55], ['horn', -1, 0.7]], pad: ['horn', 0.45], bass: ['low', 'half', 0.9], bass2: ['str', 'whole', 0.8], ost: ['spic', 'gallop', 0.55], glk: 0.6, beat: 'big', hit: 1, v: [1.1, 1.05] },
  harpOut: { n: 4, ch: ['IV', 'iv', 'I', 'I'], arp: ['harp', 0.8], pad: ['str', 0.7], glk: 0.6, v: [0.8, 0.4] },
  // walking about
  dHarp: { n: 8, loose: 1, arp: ['harp', 0.9], pad: ['str', 0.45], bass: ['pizz', 'half', 0.6], glk: 0.4, v: [0.6, 0.8] },
  dFlute: { n: 8, th: 'A', mel: [['flute', 0, 0.9]], pizz: ['pizz', 0.6], bass: ['pizz', 'half', 0.8], arp: ['harp', 0.35], pad: ['str', 0.35], v: [0.75, 0.85] },
  dPiano: { n: 8, th: 'D', mel: [['piano', 0, 1]], comp: ['piano', 0.6], pad: ['str', 0.5], glk: 0.25, v: [0.75, 0.85] },
  dHorn: { n: 8, th: 'D', mel: [['horn', -1, 0.9]], arp: ['harp', 0.6], pad: ['str', 0.6], bass: ['str', 'whole', 0.6], v: [0.75, 0.9] },
  dStr: { n: 8, th: 'B', mel: [['str', 0, 0.85], ['flute', 0, 0.4]], comp: ['piano', 0.45], cnt: ['horn', 0.45], arp: ['harp', 0.5], bass: ['pizz', 'half', 0.8], v: [0.8, 0.95], swell: 0.4 },
  dClose: { n: 4, ch: ['IV', 'iv', 'I', 'I'], comp: ['piano', 0.7], pad: ['str', 0.5], v: [0.7, 0.4] },
  // the bike
  rGo: { n: 4, ch: ['I', 'I', 'IV', 'Vs|V'], ost: ['spic', 'gallop', 0.7], bass: ['pizz', 'bounce', 0.8], beat: 'ride', v: [0.6, 0.85], swell: 0.5 },
  rA: { n: 8, th: 'A', mel: [['flute', 0, 0.95], ['glock', 1, 0.35]], ost: ['spic', 'gallop', 0.6], bass: ['pizz', 'bounce', 0.9], beat: 'ride', v: [0.8, 0.9] },
  rB: { n: 8, th: 'B', mel: [['str', 0, 0.95], ['horn', -1, 0.5]], ost: ['spic', 'gallop', 0.55], pad: ['str', 0.35], bass: ['pizz', 'bounce', 0.9], beat: 'ride2', v: [0.85, 1], swell: 0.6 },
  rA2: { n: 8, th: 'A', mel: [['tpt', 0, 0.6], ['str', 0, 0.7]], cnt: ['horn', 0.55], ost: ['spic', 'gallop', 0.6], bass: ['low', 'half', 0.6], bass2: ['pizz', 'bounce', 0.9], glk: 0.3, beat: 'ride2', hit: 0.4, v: [0.95, 1] },
  rBrk: { n: 8, loose: 1, pizz: ['pizz', 0.8], arp: ['harp', 0.6], bass: ['pizz', 'bounce', 0.8], beat: 'ride', v: [0.6, 0.85], swell: 0.5 },
  // swinging and flying
  sUp: { n: 4, ch: ['vi', 'IV', 'I', 'V'], ost: ['spic', 'run', 0.75], pad: ['horn', 0.7], bass: ['str', 'pulse', 0.8], beat: 'brk', v: [0.7, 1], swell: 1 },
  sGlide: { n: 8, ch: LYD, ost: ['spic', 'run', 0.5], pad: ['str', 0.95], cnt: ['horn', 0.8], arp: ['harp', 0.7], glk: 0.5, bass: ['str', 'whole', 0.8], v: [0.75, 1.05], swell: 1 },
  // against the clock
  cGo: { n: 4, ch: ['vi', 'vi', 'IV', 'V'], ost: ['spic', 'drive', 0.9], bass: ['str', 'pulse', 0.8], beat: 'brk', v: [0.75, 1], swell: 0.7 },
  cA: { n: 8, th: 'R', mel: [['horn', -1, 1], ['str', 0, 0.6]], ost: ['spic', 'drive', 0.75], bass: ['str', 'pulse', 0.8], beat: 'race', v: [0.9, 1], swell: 0.6 },
  cB: { n: 8, th: 'R', mel: [['tpt', 0, 0.75], ['horn', -1, 0.8], ['str', 0, 0.8]], ost: ['spic', 'drive', 0.7], pad: ['horn', 0.4], bass: ['low', 'pulse', 0.7], bass2: ['str', 'pulse', 0.6], beat: 'race2', hit: 0.8, v: [1, 1.1] },
  cBrk: { n: 4, ch: ['vi', 'IV', 'ii', 'V'], ost: ['spic', 'gallop', 0.8], pizz: ['pizz', 0.8], beat: 'brk', v: [0.75, 1], swell: 0.9 },
  // night, rain
  nA: { n: 16, th: 'A', slow: 2, mel: [['piano', 0, 1]], comp: ['piano', 0.5], pad: ['str', 0.5], glk: 0.5, v: [0.7, 0.75] },
  nB: { n: 8, ch: ['IV', 'I', 'IV', 'I', 'bVI', 'bVII', 'I', 'I'], arp: ['harp', 0.7], pad: ['str', 0.75], glk: 0.7, v: [0.55, 0.65] },
  nD: { n: 8, th: 'D', mel: [['horn', -1, 0.75]], pad: ['str', 0.7], comp: ['piano', 0.4], v: [0.65, 0.65] },
  hA: { n: 8, th: 'D', mel: [['str', -1, 0.9]], comp: ['piano', 0.7], pad: ['str', 0.4], v: [0.7, 0.75] },
  hB: { n: 8, th: 'B', mel: [['piano', 0, 0.9]], arp: ['harp', 0.55], pad: ['str', 0.6], v: [0.65, 0.75] },
  hC: { n: 8, ch: ['vi', 'iii', 'IV', 'I', 'ii', 'vi', 'IV', 'Vs|V'], arp: ['harp', 0.8], pad: ['str', 0.6], glk: 0.3, v: [0.6, 0.6] },
  // on the little planets (src/planets): a music box among the stars, then more players for every piece of glass
  pBox: { n: 4, ch: LYD, arp: ['harp', 0.85], pad: ['str', 0.55], glk: 0.9, v: [0.65, 0.75] },
  pTune: { n: 8, th: 'A', mel: [['glock', 1, 0.7], ['harp', 0, 0.5]], arp: ['harp', 0.5], pizz: ['pizz', 0.45], bass: ['pizz', 'half', 0.8], pad: ['str', 0.45], v: [0.75, 0.85] },
  pFlute: { n: 8, th: 'A', mel: [['flute', 0, 0.95], ['glock', 1, 0.4]], pizz: ['pizz', 0.7], arp: ['harp', 0.6], bass: ['pizz', 'bounce', 0.8], pad: ['str', 0.35], v: [0.8, 0.9] },
  pStr: { n: 8, th: 'B', mel: [['str', 0, 0.9], ['flute', 0, 0.6]], cnt: ['horn', 0.5], ost: ['spic', 'eights', 0.55], arp: ['harp', 0.5], bass: ['pizz', 'bounce', 0.9], beat: 'ride', v: [0.85, 1], swell: 0.5 },
  pAll: { n: 8, th: 'A', mel: [['str', 0, 1], ['tpt', 0, 0.55], ['horn', -1, 0.7], ['glock', 1, 0.4]], ost: ['spic', 'gallop', 0.55], bass: ['low', 'half', 0.7], bass2: ['pizz', 'bounce', 0.8], beat: 'ride2', hit: 0.7, v: [0.95, 1.05], swell: 0.6 },
  // the band by the stadium
  bCad: { n: 4, line: 'cad', v: [0.9, 1] },
  bM: { n: 8, th: 'M', line: 'march', mel: [['tpt', 0, 1], ['horn', -1, 0.7], ['glock', 1, 0.3]], oom: 1, hit: 0.7, v: [0.95, 1] },
  bT: { n: 8, th: 'D', line: 'march', up: 5, mel: [['horn', 0, 1], ['flute', 1, 0.5]], oom: 0.8, v: [0.75, 0.9] },
};
add(S, WORLD_SEC);
const R = (a, b) => ({ rest: [a, b] });
// bpm, keys (tonics near middle C), and the order of the sections; the list goes round, in another key each time
export const MOODS = {
  title: { bpm: 84, keys: [62], list: ['harpIn', 'hornA', 'strA', 'fullB', 'fullA', 'harpOut', R(5, 7)] },
  day: { bpm: 90, keys: [62, 67, 65, 60], list: ['dHarp', 'dFlute', 'dClose', R(22, 38), 'dPiano', 'dStr', 'dClose', R(22, 38), 'dHorn', 'dHarp', 'dClose', R(25, 40)] },
  ride: { bpm: 112, keys: [62, 65, 60], list: ['rGo', 'rA', 'rB', 'rBrk', 'rA2', 'rB', 'rGo', R(9, 14)] },
  soar: { bpm: 104, keys: [62, 64, 60], list: ['sUp', 'fullB', 'fullA', 'sGlide', 'fullB', 'sGlide', R(3, 5)] },
  race: { bpm: 138, keys: [60, 62, 65], list: ['cGo', 'cA', 'cB', 'cBrk', 'cA', 'cB'] },
  night: { bpm: 63, keys: [65, 60, 62], list: ['nB', 'nA', R(20, 36), 'nD', 'nB', R(24, 40)] },
  hush: { bpm: 66, keys: [67, 64, 62], list: ['hC', 'hA', R(16, 28), 'hB', 'hC', R(18, 30)] },
  space: { bpm: 100, keys: [62, 64, 60], levels: [['pBox', 'pTune'], ['pFlute', 'pBox', 'pTune'], ['pStr', 'pFlute'], ['pAll', 'pStr']] },   // (levels: a list for each, moved on from at the next half section: Piece.level)
  ...WORLD_MOODS,
  band: { bpm: 112, keys: [58], list: ['bCad', 'bM', 'bCad', 'bM', 'bT', R(5, 8)] },
};
// who may play how low and high (the recorded range, a little stretched)
export const SPAN = { str: [34, 90], horn: [41, 74], tpt: [55, 84], low: [29, 50], flute: [67, 93], spic: [38, 82], pizz: [36, 81], harp: [33, 86], glock: [76, 100], piano: [38, 90], timp: [40, 55] };
const WSPAN = { ...SPAN, ...WORLD_SPAN };
// beats a minute of a mood, or of its hard version
export const pace = (M, boss) => (boss && M.boss ? M.boss.bpm : M.bpm);
// a section with more players: tunes and drums are added, everything else takes the place of what was there
const join = (o, x) => { for (const k in x) o[k] = (k === 'mel' || k === 'beat') && o[k] ? [...o[k], ...x[k]] : x[k]; return o; };

export class Piece {
  constructor(mood) { this.mood = mood; this.M = MOODS[mood]; this.i = 0; this.b = 0; this.round = 0; this.key = pick(this.M.keys); this.bpm = this.M.bpm; this.sec = null; this.urgency = 0; this.level = 0; this.boss = false; this.place = null; this.bs = false; this.W = this.M.w || 16; this.pv = null; this.cv = null; this.begin(); }
  get beats() { return this.W / 4; }
  get bpmNow() { return this.bpm * (this.mood === 'race' ? 1 + 0.03 * this.urgency : 1); }
  begin() {
    if (this.M.levels && this.lv !== this.level) { this.lv = this.level; this.i = 0; }
    if (this.M.boss && this.bs !== this.boss) { this.bs = this.boss; this.i = 0; this.bpm = pace(this.M, this.boss); }
    const L = this.M.levels ? this.M.levels[Math.min(this.level, this.M.levels.length - 1)] : this.bs ? this.M.boss.list : this.M.list; if (this.i >= L.length) { this.i = 0; this.round++; const K = this.M.keys; if (K.length > 1) { const k = this.key; while (this.key === k) this.key = pick(K); } }
    this.other = this.round > 0 && !!this.M.world && rnd() < 0.5; const x = L[this.i++], s = typeof x === 'string' ? S[x] : x; this.b = 0; this.name = typeof x === 'string' ? x : 'rest'; this.sec = s; this.restS = s.rest ? range(...s.rest) : 0;
    if (s.rest) { this.n = 1; return; }
    this.n = s.n; const T = s.th && THEME[s.th], k = s.slow || 1; let ch = s.ch || (T ? T.ch : null);
    if (!ch) { const a = pick(LOOSE), b = pick(LOOSE.filter((q) => q !== a)); ch = [...a, ...b]; }
    this.ch = ch; this.k = k; this.tk = this.key + (s.up || 0); this.arp = pick(ARP); this.pv = null; this.cv = null; this.cnt = null;
  }
  get barDur() { return this.sec.rest ? this.restS : this.W * 15 / this.bpmNow; }
  // who plays now, in the big worlds: the section, more players for every level (all of them in a fight), and the colour of the place
  players() {
    const s = this.sec, k = `${this.bs ? 3 : this.level} ${this.place} ${this.other}`; if (this.ps === s && this.pk === k) return this.pl;
    this.ps = s; this.pk = k; const o = { ...s }; if (this.other && s.swap) o.mel = s.swap; for (const x of (s.more || []).slice(0, this.bs ? 3 : this.level)) join(o, x); const c = NEAR[nearKind(this.place)]; if (c) join(o, c[this.W] || c); return (this.pl = o);
  }
  // the chords of bar b: [{ ch, name, a, z }] in sixteenths
  bar(b) {
    const W = this.W; if (this.k > 1) { const half = b % this.k, name = this.ch[(b / this.k) | 0].split('|'), n = name.length > 1 ? name[half] : name[0]; return [{ name: n, ch: CH[n], a: 0, z: W }]; }
    const p = this.ch[b].split('|'); return p.map((n, i) => ({ name: n, ch: CH[n], a: i * W / p.length, z: (i + 1) * W / p.length }));
  }
  // the melody's notes in bar b: [sixteenth, length, midi]
  tune(b) {
    const s = this.sec; if (!s.th) return []; const o = [], k = this.k, W = this.W;
    for (const [bar, at, len, x] of THEME[s.th].n) { const t = (bar * W + at) * k; if (t >= b * W && t < (b + 1) * W) o.push([t - b * W, len * k, this.tk + x]); }
    return o;
  }
  // writes the next bar from time t: emit(instrument, time, midi, loudness 0..1.2, seconds); returns the bar's length
  next(t, emit) {
    if (this.b >= this.n || (this.M.levels && this.lv !== this.level && this.b % 4 === 0) || (this.M.boss && this.bs !== this.boss)) this.begin();
    const s = this.M.world ? this.players() : this.sec, dur = this.barDur, b = this.b++, W = this.W, st = dur / W, loose = this.M.tight ? 0.3 : 1, swing = this.M.swing || 0; this.cur = null;
    if (s.rest) return dur;
    const V = (s.v[0] + (s.v[1] - s.v[0]) * (b / Math.max(1, this.n - 1))) * [1, 0.97, 1.03, 0.96][b & 3], seg = this.bar(b), tune = this.tune(b), last = b === this.n - 1;
    this.seg = seg; this.t0 = t; this.st = st;
    const E = (i, k, m, v, len, h = 0.006) => { const [lo, hi] = (this.M.world ? WSPAN : SPAN)[i] || [0, 127]; while (m && m < lo) m += 12; while (m > hi) m -= 12; emit(i, Math.max(0, t + (k & 1 ? k + swing : k) * st + (rnd() - 0.5) * h * loose), m, v * V * range(0.94, 1.04), len * st); };
    for (const [i, oct, v] of s.mel || []) for (const [k, len, m] of tune) E(i, k, m + 12 * oct, LEAD * v * (k % 8 ? 0.92 : 1), len * (i === 'str' || i === 'horn' ? 1.02 : 0.96), 0.01);
    // the tune again a third to a sixth lower, on notes of the chord
    if (s.harm) for (const [k, len, m] of tune) { const g = seg.find((q) => k < q.z) || seg[0], F = g.ch.ct.map((x) => pc(this.tk + g.ch.r + x)); let p = m - 3; while (!F.includes(pc(p))) p--; E(s.harm[0], k, p + 12 * s.harm[1], s.harm[2], len * 0.96, 0.012); }
    // notes of the melody that are held: colours a semitone away are left out of the chord
    const held = (a, z) => tune.filter(([k, len]) => len >= 4 && k < z && k + len > a).map(([, , m]) => pc(m)), okay = (p, H) => !H.some((h) => { const d = pc(p - h); return d === 1 || d === 11; });
    for (const g of seg) {
      const root = this.tk + g.ch.r, H = held(g.a, g.z), len = g.z - g.a, T = g.ch.ct.map((x) => pc(root + x)).filter((p) => okay(p, H) || g.ch.ct.indexOf(0) < 0), full = g.ch.ct.map((x) => pc(root + x)), col = g.ch.ex.map((x) => pc(root + x)).filter((p) => okay(p, H) && okay(p, full));
      const low = (lo) => lo + pc(root - lo), B = [s.bass, s.bass2];
      for (const q of B) {
        if (!q) continue; const [i, how, v] = q, r = low(i === 'pizz' ? 38 : i === 'low' ? 31 : 36), five = r + 7;
        if (how === 'whole') E(i, g.a, r, v, len * 1.02);
        else if (how === 'half') { E(i, g.a, r, v, Math.min(8, len) * 0.95); if (len > 8) E(i, g.a + 8, g.ch.ct[2] === 7 ? five : r, v * 0.8, 7.6); }
        else if (how === 'pulse') for (let k = g.a; k < g.z; k += 2) E(i, k, r, v * (k % 8 ? 0.75 : 1), 1.8);
        else for (const [k, d, w, l] of BASS[how]) if (k >= g.a && k < g.z) E(i, k, how === 'waltz' && b & 1 ? five - (five > (i === 'low' ? 43 : 48) ? 12 : 0) : d === 5 ? five : d === 8 ? r + 12 : d === 3 ? r + g.ch.ct[1] : r, v * w, l);
      }
      if (s.pad) { const [i, v] = s.pad, P = this.voices(T.length > 2 || !col.length ? T : [...T, col[0]], i === 'horn' ? 50 : 55, i === 'horn' ? 69 : 74, 'pv'); for (const m of P) E(i, g.a, m, v * 0.62, len * 1.06, 0.02); if (col.length && i === 'str' && len > 8) E(i, g.a + 4, this.near(P[P.length - 1] + 2, [col[0]]), v * 0.45, len - 3, 0.02); }
      if (s.comp) { const [i, v] = s.comp, P = this.voices(T, 52, 66, 'cv'); E(i, g.a, low(40), v * 0.8, len); P.forEach((m, k) => E(i, g.a + (len > 8 ? 4 : 2) + k * 0.12, m, v * 0.6, len - 4)); if (len > 8) E(i, g.a + 10, P[P.length - 1], v * 0.45, 5); }
      const ladder = (lo) => { const o = []; for (let m = lo; o.length < 6; m++) if (full.includes(pc(m)) && okay(m, H)) o.push(m); return o; };
      for (const q of [s.ost, s.ost2]) { if (!q) continue; const [i, name, v, ring = 0.9, lo = 55] = q, p = OST[name], L = ladder(lo), w = W / p.length; for (let k = g.a; k < g.z; k += w) { const x = p[(k / w) % p.length]; if (x != null) E(i, k, L[x], v * (k % 4 ? 0.72 : 1), w * ring, 0.003); } }
      if (s.pizz) { const [i, v] = s.pizz, L = ladder(59); for (const k of W === 12 ? [4, 8] : [2, 6, 10, 14]) if (k >= g.a && k < g.z) { E(i, k, L[k % 8 === 2 ? 1 : 2], v * 0.7, 2); E(i, k, L[3], v * 0.55, 2); } }
      if (s.arp) { const [i, v] = s.arp, L = ladder(50); L.push(...ladder(L[4] + 1)); for (let k = g.a; k < g.z; k += 2) E(i, k, L[this.arp[(k / 2) % 8]], v * (k % 8 ? 0.7 : 0.95), Math.min(6, g.z - k), 0.012); }
      if (s.chop) { const [i, at, v, len2 = 1.5, lo = 57] = s.chop; for (const m of this.voices(T, lo, lo + 17, 'hv')) for (const k of at) if (k >= g.a && k < g.z) E(i, k, m, v, len2, 0.008); }   // short chords, off the beat
      if (s.toll) { const [i, at, v, lo = 60] = s.toll; for (const [j, k] of at.entries()) if (k >= g.a && k < g.z) E(i, k, j & 1 ? low(lo) + 7 : low(lo), v, 8, 0.002); }          // a big bell on the notes of the bass
      if (s.oom) { const r = low(31); if (!g.a) { E('low', 0, r, 0.9 * s.oom, 3); E('low', 8, r + (r + 7 > 46 ? -5 : 7), 0.8 * s.oom, 3); } for (const m of this.voices(T, 53, 67, 'pv')) for (const k of [4, 12]) if (k >= g.a && k < g.z) E('horn', k, m, 0.45 * s.oom, 2.2); }
      // a slow line under the melody: chord notes, moving little, never a semitone from it
      if (s.cnt) { const [i, v] = s.cnt, set = full.filter((p) => okay(p, H)), m = this.near(this.cnt == null ? 57 : this.cnt + pick([-2, 2, 3]), set.length ? set : full); this.cnt = clamp(m, 50, 67) === m ? m : this.near(58, set.length ? set : full); E(i, g.a, this.cnt, v, len * 1.02, 0.02); }
      if (s.glk && !g.a && rnd() < s.glk) { const m = this.near(80 + ((rnd() * 10) | 0), full.filter((p) => okay(p, H))); E('glock', pick([0, 4, 8, 12].filter((k) => k < g.z)), m, 0.45, 8); }
    }
    if (s.hit && b === 0) emit('crash', t, 0, 0.7 * s.hit, 2);
    if (s.swell && last) emit('swell', t + Math.max(0, dur - 1.45), 0, 0.6 * s.swell, 2);
    if (this.M.world) for (const name of [...(s.beat || []), ...(last && s.fill ? [s.fill] : [])]) { const B = BEAT[name]; for (const i in B) B[i].forEach((v, k) => { if (v) E(i, k, i === 'timp' ? 42 + pc(this.tk + (seg.find((q) => k < q.z) || seg[0]).ch.r - 42) : 0, v, 1, 0.004); }); }
    const beat = !this.M.world && s.beat && BEAT[s.beat], drum = (k) => { const g = seg.find((q) => k < q.z) || seg[0]; return 42 + pc(this.tk + g.ch.r - 42); };
    if (beat) for (const i in beat) beat[i].forEach((v, k) => { if (v) E(i, k, i === 'timp' ? drum(k) : 0, v * (s.beat === 'brk' ? 0.8 : 1), 1, 0.004); });
    if (beat && last && s.beat !== 'ride' && s.beat !== 'brk') [10, 12, 13, 14, 15].forEach((k, j) => E(this.mood === 'ride' ? 'tamb' : 'snrA', k, 0, 0.4 + j * 0.12, 1, 0.003));
    if (s.line) this.line(b, last, E);
    return dur;
  }
  line(b, last, E) {
    const p = pick(this.sec.line === 'cad' ? (last ? LINE.end : LINE.cad) : LINE.march), v = this.sec.line === 'cad' ? 1 : 0.7;
    for (let k = 0; k < 16; k++) {
      const c = p[k], h = (at, w) => E(w > 0.55 ? (k & 1 ? 'snrB' : 'snrA') : 'snrC', at, 0, w * v, 1, 0.003);
      if (c === 'A') h(k, 1); else if (c === 'x') h(k, 0.7); else if (c === 'g') h(k, 0.35);
      else if (c === 'f') { h(k ? k - 0.2 : 0, 0.35); h(k, 0.95); } else if (c === 'd') { h(k, 0.7); h(k + 0.5, 0.6); }
      else if (c === 'r') { let n = 1; while (p[k + n] === '-') n++; for (let i = 0; i < n * 4; i++) h(k + i / 4, 0.25 + 0.4 * i / (n * 4)); }
    }
    for (const k of this.sec.line === 'cad' ? pick([[0, 4, 8, 10], [0, 6, 8], [0, 3, 6, 8, 12]]) : [0, 8]) E('bigdrum', k, 0, k ? 0.7 : 0.9, 1, 0.003);
  }
  // the pitch nearest to m whose class is in set
  near(m, set) { for (let d = 0; d < 12; d++) { if (set.includes(pc(m + d))) return m + d; if (set.includes(pc(m - d))) return m - d; } return m; }
  // a close chord that moves as little as it can from the last one
  voices(set, lo, hi, slot) {
    set = [...new Set(set)].sort((a, b) => a - b); const prev = this[slot]; let best = null, bs = 1e9;
    for (let r = 0; r < set.length; r++) for (let b0 = lo + pc(set[r] - lo); b0 <= hi; b0 += 12) {
      const v = [b0]; for (let k = 1; k < set.length; k++) { const a = v[k - 1]; v.push(a + 1 + pc(set[(r + k) % set.length] - a - 1)); }
      if (v[v.length - 1] > hi) break; let s = 0;
      if (prev && prev.length === v.length) for (let k = 0; k < v.length; k++) s += Math.abs(v[k] - prev[k]); else s = Math.abs(v[0] + v[v.length - 1] - lo - hi);
      if (s < bs) { bs = s; best = v; }
    }
    return (this[slot] = best || set.map((p) => lo + pc(p - lo)));
  }
}
