// The music of the four big worlds (src/planets), as notes for src/audio/score.js: tunes, patterns, sections, moods.
// All of it was written for this game.
//
//   w-quad    the game's own main theme gone travelling: the same notes in a skipping rhythm, over plucked strings
//   w-corn    a barn dance: fiddle and strumstick, boots on boards, hands
//   w-bell    clockwork: tubular bells, wood blocks that tick, exactly 120 beats a minute, always, in a fight too
//   w-winter  a skating waltz: three beats a bar
//
// A section says who plays when you just look about; more: [who comes in at level 1, at 2, at 3] (join in score.js: tunes and
// drums are added, anything else takes the place of what was there). The boss list is the hard version, for a fight:
// everybody plays. swap: who may have the tune instead, when the round comes again. near: a place may lend the music its colour (NEAR), chosen by a word in its name.

// '4/3 7/3 -/2 | ...': semitones above the key's note / sixteenths, a dash rests, | is the next bar
const T = (s) => s.split('|').flatMap((bar, b) => { let at = 0; const o = []; for (const w of bar.trim().split(/\s+/)) { const [n, l] = w.split('/'); if (n !== '-') o.push([b, at, +l, +n]); at += +l; } return o; });
const C = (s) => s.split(' ').map((x) => x.replace('/', '|'));   // chords, one a bar; ii/V: half a bar each

export const WORLD_THEME = {
  // ---- the Quad: the main theme, dancing (3 + 3 + 2 instead of 4 + 4)
  Q1: { ch: C('I IV vi Vs/V I IV ii/V I'), n: T('4/3 7/3 14/10 | 12/3 11/3 9/6 -/2 9/2 | 7/3 9/3 12/4 14/2 16/4 | 14/12 -/4 | 4/3 7/3 14/4 16/6 | 17/3 16/3 12/6 9/2 12/2 | 14/3 12/3 14/2 11/6 -/2 | 12/12 -/4') },
  // over the hills: an answer that keeps climbing
  Q2: { ch: C('IV V iii vi ii V I Vs/V'), n: T('9/3 12/3 17/6 16/2 14/2 | 14/3 11/3 14/6 -/2 12/2 | 11/3 7/3 11/4 14/2 16/4 | 16/3 12/3 9/8 -/2 | 5/3 9/3 14/6 12/2 14/2 | 11/3 14/3 19/8 -/2 | 19/3 16/3 14/2 12/4 7/4 | 14/8 11/6 -/2') },
  // the king of the squirrels
  QX: { ch: C('vi vi ii ii IV IV III III'), n: T('9/3 9/3 12/2 16/4 14/4 | 12/3 14/3 9/10 | 14/3 14/3 17/2 21/4 19/4 | 17/3 16/3 14/10 | 17/3 17/3 21/2 24/4 21/4 | 19/3 17/3 12/10 | 16/3 20/3 23/6 20/4 | 23/8 16/6 -/2') },
  // ---- the corn: a reel in two halves, a lonesome one for the evening, a call for the hands to answer
  C1: { ch: C('I I IV I I vi IV/V I'), n: T('0/2 2/1 4/1 7/2 4/2 9/2 7/2 4/4 | 7/2 9/1 7/1 4/2 2/2 0/2 -3/2 -5/4 | 0/2 5/1 5/1 9/2 5/2 12/2 9/2 5/4 | 7/1 9/1 7/1 4/1 2/2 4/2 0/4 -/2 2/2 | 4/2 7/1 7/1 12/2 7/2 14/2 12/2 7/4 | 9/2 12/1 9/1 7/2 4/2 2/2 4/2 9/4 | 5/2 9/2 12/2 9/2 11/2 7/2 2/2 -1/2 | 0/2 4/1 2/1 0/2 -5/2 0/6 -/2') },
  C2: { ch: C('I bVII IV I I bVII IV/V I'), n: T('12/3 14/1 16/4 14/2 12/2 7/4 | 10/3 12/1 14/4 12/2 10/2 5/4 | 9/3 12/1 17/4 16/2 12/2 9/4 | 7/2 9/2 12/2 14/2 16/6 -/2 | 19/3 16/1 12/4 14/2 16/2 12/4 | 17/3 14/1 10/4 12/2 14/2 10/4 | 9/1 12/1 9/1 7/1 5/2 9/2 7/1 11/1 14/1 11/1 7/2 2/2 | 12/2 7/2 4/2 2/2 0/6 -/2') },
  C3: { ch: C('vi IV I V vi IV ii/V I'), n: T('4/6 9/2 12/8 | 14/4 12/4 9/8 | 7/6 4/2 2/4 4/4 | 2/14 -/2 | 4/6 9/2 12/6 14/2 | 17/6 14/2 12/8 | 14/4 9/4 11/4 14/4 | 12/14 -/2') },
  C4: { ch: C('I I IV I I I V I'), n: T('0/2 4/1 7/1 9/2 7/2 -/8 | 7/2 4/1 2/1 0/2 -5/2 -/8 | 5/2 9/1 12/1 14/2 12/2 -/8 | 7/2 4/1 2/1 4/4 -/8 | 0/2 4/1 7/1 9/2 7/2 -/8 | 12/2 9/1 7/1 4/2 2/2 -/8 | 2/2 7/1 11/1 14/2 11/2 -/8 | 12/2 7/1 4/1 0/4 -/8') },
  CX: { ch: C('vi vi IV V vi vi IV/V vi'), n: T('9/2 12/1 14/1 16/2 14/2 12/2 9/2 7/2 9/2 | 16/2 14/1 12/1 14/2 12/2 9/4 -/4 | 17/2 16/1 14/1 12/2 9/2 5/2 9/2 12/4 | 14/2 11/1 14/1 19/4 17/2 14/2 11/4 | 9/2 12/1 14/1 16/2 14/2 12/2 9/2 7/2 9/2 | 21/3 19/1 16/4 14/2 12/2 9/4 | 17/2 12/2 9/2 12/2 19/2 14/2 11/2 14/2 | 9/2 12/1 14/1 9/2 4/2 9/6 -/2') },
  CY: { ch: C('vi III vi ii vi IV III vi'), n: T('21/3 21/1 16/2 12/2 21/2 19/2 16/4 | 20/3 20/1 16/2 11/2 20/2 23/2 20/4 | 21/3 21/1 16/2 12/2 14/2 16/2 9/4 | 17/3 14/1 9/2 14/2 21/2 17/2 14/4 | 21/3 21/1 16/2 12/2 21/2 19/2 16/4 | 17/2 16/1 17/1 21/4 17/2 12/2 9/4 | 16/1 17/1 16/1 14/1 11/2 8/2 11/2 14/2 16/4 | 9/2 16/2 12/2 16/2 9/6 -/2') },
  // ---- the clockwork: everything lands on the beat
  E1: { ch: C('vi vi IV V vi iii IV V'), n: T('9/4 16/4 12/2 14/2 16/4 | 21/4 16/4 14/2 12/2 9/4 | 17/4 12/4 14/2 16/2 17/4 | 19/4 14/4 11/2 12/2 14/4 | 9/4 16/4 12/2 14/2 16/4 | 19/4 16/4 14/2 11/2 7/4 | 12/2 9/2 5/4 14/2 12/2 9/4 | 11/4 14/4 19/8') },
  E2: { ch: C('IV V vi vi ii iii IV V'), n: T('12/8 9/8 | 14/8 11/8 | 16/12 14/4 | 12/8 9/8 | 17/8 14/8 | 19/8 16/8 | 21/12 19/4 | 19/8 14/8') },
  E3: { ch: C('I bVII IV I vi ii Vs/V I'), n: T('12/2 7/2 4/2 7/2 12/2 14/2 16/4 | 14/2 10/2 5/2 10/2 14/2 16/2 17/4 | 12/2 9/2 5/2 9/2 17/2 16/2 14/4 | 16/2 12/2 7/2 12/2 16/4 -/4 | 21/2 16/2 12/2 16/2 21/2 19/2 16/4 | 17/2 14/2 9/2 14/2 17/2 16/2 14/4 | 12/2 14/2 19/2 14/2 17/2 14/2 11/2 14/2 | 12/4 7/4 12/6 -/2') },
  EX: { ch: C('vi IV vi V vi IV ii/III vi'), n: T('9/2 9/2 16/4 14/2 12/2 14/4 | 12/2 12/2 17/4 16/2 14/2 12/4 | 9/2 9/2 16/4 19/2 16/2 21/4 | 19/4 14/4 17/2 14/2 11/4 | 21/4 16/4 12/2 14/2 16/4 | 21/4 17/4 12/2 14/2 17/4 | 17/2 14/2 9/2 14/2 16/2 11/2 8/2 11/2 | 9/4 16/4 9/6 -/2') },
  EY: { ch: C('ii ii vi vi IV IV III III'), n: T('14/4 14/2 17/2 21/4 17/4 | 19/2 17/2 14/2 17/2 14/8 | 16/4 16/2 21/2 24/4 21/4 | 19/2 16/2 12/2 16/2 9/8 | 17/4 17/2 21/2 24/4 21/4 | 19/2 17/2 12/2 17/2 12/8 | 16/4 20/4 23/4 20/4 | 23/2 20/2 16/2 20/2 23/4 -/4') },
  // ---- the winter: three beats, twelve sixteenths
  W1: { ch: C('I iii IV I vi ii Vs V I iii IV iv I vi ii/V I'), n: T('4/4 11/8 | 14/4 11/4 7/4 | 9/4 16/8 | 19/4 16/4 12/4 | 14/2 16/2 12/4 9/4 | 17/8 14/4 | 12/4 14/8 | 11/10 -/2 | 4/4 11/8 | 14/2 16/2 14/4 11/4 | 9/4 16/8 | 20/8 17/4 | 19/4 16/4 12/4 | 21/8 16/4 | 14/6 11/6 | 12/10 -/2') },
  W2: { ch: C('IV IV iii vi ii V I I IV iv iii vi II ii Vs V'), n: T('12/2 14/2 16/2 17/2 16/2 12/2 | 21/8 19/4 | 11/2 12/2 14/2 16/2 14/2 11/2 | 19/4 16/8 | 9/2 11/2 12/2 14/2 12/2 9/2 | 17/4 14/8 | 16/2 14/2 12/2 11/2 12/2 14/2 | 16/10 -/2 | 12/2 14/2 16/2 17/2 16/2 12/2 | 20/8 17/4 | 19/2 16/2 14/2 11/2 14/2 16/2 | 21/8 19/4 | 18/4 14/4 9/4 | 17/8 14/4 | 12/4 14/4 19/4 | 17/6 14/6') },
  W3: { ch: C('I II IV I bVI bVII Vs V'), n: T('16/12 | 18/8 14/4 | 21/8 16/4 | 11/8 7/4 | 12/8 15/4 | 17/8 14/4 | 14/8 12/4 | 11/8 7/4') },
  WX: { ch: C('vi vi IV IV ii ii III III vi vi IV ii vi III vi vi'), n: T('9/4 12/4 16/4 | 21/6 19/2 16/4 | 17/4 16/2 14/2 12/4 | 9/8 12/4 | 14/4 17/4 21/4 | 19/2 17/2 14/4 17/4 | 16/4 20/4 23/4 | 23/8 20/4 | 21/4 16/4 12/4 | 14/2 12/2 9/4 12/4 | 17/4 12/4 9/4 | 14/6 12/2 9/4 | 12/4 16/4 21/4 | 20/8 16/4 | 21/4 16/2 12/2 9/4 | 9/8 -/4') },
  WY: { ch: C('ii vi ii vi IV vi III III ii vi IV I ii III vi vi'), n: T('14/2 17/2 21/4 17/4 | 16/2 12/2 9/8 | 14/2 17/2 21/4 23/4 | 24/8 21/4 | 17/2 21/2 24/4 21/4 | 16/2 21/2 24/4 21/4 | 23/4 20/4 16/4 | 20/8 23/4 | 21/4 17/4 14/4 | 16/4 12/4 9/4 | 12/4 17/4 21/4 | 19/8 16/4 | 17/4 14/4 9/4 | 8/4 11/4 16/4 | 9/4 12/4 16/4 | 21/8 -/4') },
};

// patterns over the notes of the chord, low to high (as OST in score.js; as long as a bar, or half as many eighths)
export const WORLD_OST = {
  roll: [0, 2, 3, 1, 2, 3, 0, 2, 1, 2, 3, 1, 2, 3, 2, 1], pick: [0, null, 2, 3, null, 2, 1, null, 0, null, 2, 3, null, 2, 3, null], skip: [0, null, null, 2, null, null, 3, null, 1, null, null, 2, null, null, 3, 2],
  saw: [0, 0, 1, 2, 0, 0, 1, 2, 0, 0, 1, 2, 3, 2, 1, 2], clock: [0, 2, 1, 2, 0, 3, 1, 2], gears: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 1], tock: [0, null, 2, null, 1, null, 2, null],
  swirl: [0, 1, 2, 3, 4, 3], snow: [4, null, 2, 3, null, 1, 3, null, 2, 4, null, 3], skate: [0, null, 1, 2, null, 1, 2, null, 3, 2, null, 1], chase: [0, 0, 2, 0, 0, 3, 0, 0, 2, 3, 2, 1],
};

// drums, a letter a sixteenth: X hard, x, o soft
export const WORLD_BEAT = {
  qSoft: { shakeA: 'x...o...x...o...', shakeB: '..o..o....o..o..' },
  qWalk: { shakeA: 'x.o.x.o.x.o.x.o.', shakeB: '..o...o...o...oo', tamb: '....x.......x...', stomp: 'x.....o.x.......' },
  qRun: { stomp: 'X.....x.X..x....', snrC: '..o.x.oo..o.x.oo', cow: '..........o.....' },
  qBig: { timp: 'X.....x.X.....xx', bigdrum: 'X.......x.......', tamb: '..o.o.o...o.o.oo' },
  qFill: { snrA: '........o.x.xxXX', timp: '............x.X.' },
  qBoss: { timp: 'X..x..x.X..x..xx', bigdrum: 'X.......X.......', snrA: '....X.......X..o', snrC: 'o.oo..oo.oo.o.oo', stomp: 'X..x..X...x.x...' },
  cFoot: { stomp: 'x.......x.......', blockA: '....o.......o...' },
  cBoots: { stomp: 'X.....x.X...x...', clap: '....x.......x...' },
  cHands: { clap: '....X..o....X.o.', tamb: '..o...o...o...o.', shakeA: 'o.o.o.o.o.o.o.o.' },
  cTrain: { snrC: 'x.xox.oox.xox.oo', snrB: '....x.......x...', cow: 'x.......x.....o.' },
  cCall: { clap: '........x.x.X...', stomp: 'x.......X...x...', blockA: '..........o..o..' },
  cFill: { snrB: '........x.oox.xx', clap: '............X.X.' },
  cBoss: { timp: 'X..x..X.X..x..X.', stomp: 'X.x.X.x.X.x.X.xx', clap: '....X.......X...', snrC: 'xooxooxoxooxooxo', bigdrum: 'X.......X.......' },
  // the clock: tick on the beat, tock between, every bar the same
  tick: { blockA: 'X.......X.......', blockB: '....X.......X...' },
  tick2: { blockA: '..o...o...o...o.', shakeB: 'o.o.o.o.o.o.o.o.' },
  bPulse: { stomp: 'X...x...X...x...', tamb: '..o...o...o...o.' },
  bWork: { bigdrum: 'X.......X.......', anvil: '....x.......x...', ratchet: '..............x.', snrC: '..o...oo..o...oo' },
  bDrive: { timp: 'X...x...X...x.x.', snrA: '....x.......x...', shakeA: 'x.x.x.x.x.x.x.x.' },
  bFill: { timp: '........x.x.X.X.', ratchet: 'x...............' },
  bBoss: { bigdrum: 'X...X...X...X...', timp: 'X..xX..xX..xX.xx', snrA: '....X.......X...', snrC: 'o.oo..oo.ooo.ooo', anvil: 'x.......x.......' },
  wBell: { sleigh: 'x...o...o...' },
  wBells: { sleigh: 'x.o.x.o.x.o.', shakeB: '....o...o...' },
  wSkate: { sleigh: 'X.o.x.o.x.oo', bigdrum: 'x...........', snrC: '....o...o...', blockB: '......o...o.' },
  wBig: { timp: 'X.......x...', tamb: '....x...x...', snrC: '....o.o.o.oo' },
  wTree: { tree: 'x...........' }, qTree: { tree: 'x...............' },
  wFill: { timp: 'X...x.x.X.X.', snrC: 'o.o.o.x.x.xx' },
  wBoss: { timp: 'X.x.X.x.X.x.', bigdrum: 'X.....X.....', snrA: '......X.....', snrC: 'o.oo.oo.oo.o', sleigh: 'X.x.x.X.x.x.' },
  heart: { bigdrum: 'x..x............' }, heartW: { bigdrum: 'x..x........' },
};

export const WORLD_SEC = {
  // ---------------------------------------------------------------- the Quad
  qIn: { n: 4, ch: C('I IV vi Vs/V'), ost: ['banjo', 'pick', 0.8, 4, 50], pad: ['str', 0.5], bass: ['pizz', 'half', 0.8], glk: 0.4, beat: ['qSoft'], v: [0.7, 0.85], more: [{ beat: ['qWalk'] }, { ost2: ['spic', 'skip', 0.5] }, { swell: 0.7 }] },
  qA: { n: 8, th: 'Q1', swap: [['vibe', 0, 0.9], ['fiddle', 0, 0.35]], mel: [['flute', 0, 0.9]], ost: ['banjo', 'pick', 0.62, 4, 50], bass: ['pizz', 'bounce', 0.85], pad: ['str', 0.42], beat: ['qSoft'], v: [0.8, 0.9], fill: null,
    more: [{ mel: [['harp', 0, 0.45]], beat: ['qWalk'], cnt: ['horn', 0.5] }, { mel: [['horn', -1, 0.8]], ost2: ['spic', 'skip', 0.6], beat: ['qRun'], bass: ['pizz', 'roll', 0.9] }, { mel: [['tpt', 0, 0.55]], beat: ['qBig'], bass2: ['low', 'half', 0.6], fill: 'qFill', swell: 0.4 }] },
  qStr: { n: 8, th: 'Q1', mel: [['str', 0, 0.95], ['flute', 0, 0.35]], ost: ['banjo', 'pick', 0.55, 4, 50], arp: ['harp', 0.35], bass: ['pizz', 'bounce', 0.85], cnt: ['horn', 0.45], beat: ['qSoft'], v: [0.85, 0.95],
    more: [{ beat: ['qWalk'], glk: 0.3 }, { harm: ['str', 0, 0.5], ost2: ['spic', 'skip', 0.55], beat: ['qRun'], bass: ['pizz', 'roll', 0.9] }, { mel: [['tpt', 0, 0.5], ['horn', -1, 0.6]], beat: ['qBig'], bass2: ['low', 'half', 0.7], hit: 0.6, fill: 'qFill', swell: 0.6 }] },
  qB: { n: 8, th: 'Q2', swap: [['fiddle', 0, 0.8]], mel: [['horn', -1, 1]], ost: ['banjo', 'pick', 0.6, 4, 50], pad: ['str', 0.5], bass: ['pizz', 'bounce', 0.8], beat: ['qSoft'], v: [0.8, 0.95],
    more: [{ mel: [['flute', 0, 0.5]], beat: ['qWalk'] }, { mel: [['str', 0, 0.75]], ost2: ['spic', 'gallop', 0.5], beat: ['qRun'], bass: ['pizz', 'roll', 0.9] }, { mel: [['tpt', 0, 0.5]], beat: ['qBig'], bass2: ['low', 'half', 0.7], fill: 'qFill', hit: 0.5, swell: 0.8 }] },
  qSoar: { n: 8, th: 'B', mel: [['str', 0, 0.95]], arp: ['harp', 0.55], pad: ['str', 0.4], bass: ['pizz', 'half', 0.8], beat: ['qSoft'], v: [0.85, 1],
    more: [{ cnt: ['horn', 0.55], beat: ['qWalk'] }, { mel: [['horn', -1, 0.6]], ost: ['banjo', 'roll', 0.5, 3, 50], ost2: ['spic', 'eights', 0.5], beat: ['qRun'], bass: ['pizz', 'roll', 0.9] }, { mel: [['tpt', 0, 0.45]], beat: ['qBig'], bass2: ['low', 'half', 0.8], hit: 0.8, fill: 'qFill' }] },
  qCalm: { n: 8, th: 'D', swap: [['harm', 0, 0.85]], mel: [['flute', 0, 0.85]], arp: ['harp', 0.65], pad: ['str', 0.5], bass: ['pizz', 'half', 0.7], glk: 0.4, beat: [], fill: 'qTree', v: [0.75, 0.85],
    more: [{ beat: ['qSoft'], cnt: ['horn', 0.4] }, { ost: ['banjo', 'pick', 0.55, 4, 50], beat: ['qWalk'], bass: ['pizz', 'bounce', 0.85] }, { mel: [['str', 0, 0.6]], ost2: ['spic', 'skip', 0.5], beat: ['qRun'], fill: 'qFill', swell: 0.6 }] },
  qxGo: { n: 4, ch: C('vi vi ii III'), ost: ['spic', 'drive', 0.9], bass: ['str', 'pulse', 0.8], bass2: ['low', 'half', 0.7], beat: ['qBoss'], fill: 'qFill', v: [0.8, 1], swell: 0.8 },
  qxA: { n: 8, th: 'QX', mel: [['horn', -1, 1], ['str', 0, 0.75]], ost: ['spic', 'drive', 0.7], ost2: ['banjo', 'roll', 0.4, 2, 50], bass: ['low', 'pulse', 0.65], bass2: ['str', 'pulse', 0.6], beat: ['qBoss'], fill: 'qFill', hit: 0.7, v: [0.95, 1.05] },
  qxB: { n: 8, th: 'R', mel: [['tpt', 0, 0.75], ['horn', -1, 0.8], ['str', 0, 0.8]], harm: ['str', 0, 0.45], ost: ['spic', 'drive', 0.7], pad: ['horn', 0.35], bass: ['low', 'pulse', 0.7], bass2: ['str', 'pulse', 0.6], beat: ['qBoss'], fill: 'qFill', hit: 0.8, v: [1, 1.08] },
  // ---------------------------------------------------------------- the corn
  kIn: { n: 4, ch: C('I I IV/V I'), ost: ['banjo', 'roll', 0.95, 3, 50], bass: ['pizz', 'two', 0.9], beat: ['cFoot'], v: [0.75, 0.85], more: [{ beat: ['cBoots'] }, { chop: ['spic', [2, 6, 10, 14], 0.45, 1] }, { beat: ['cHands'], fill: 'cFill' }] },
  kA: { n: 8, th: 'C1', swap: [['banjo', 0, 1.1], ['flute', 0, 0.6]], mel: [['fiddle', 0, 0.95]], ost: ['banjo', 'pick', 0.7, 3, 50], bass: ['pizz', 'two', 0.95], beat: ['cFoot'], v: [0.85, 0.92],
    more: [{ ost: ['banjo', 'roll', 0.68, 3, 50], beat: ['cBoots'] }, { harm: ['fiddle', 0, 0.5], chop: ['spic', [2, 6, 10, 14], 0.45, 1], beat: ['cHands'], bass: ['pizz', 'walk', 0.95] }, { mel: [['tpt', 0, 0.4]], bass2: ['low', 'two', 0.6], beat: ['cTrain'], fill: 'cFill' }] },
  kB: { n: 8, th: 'C2', swap: [['harm', 0, 1]], mel: [['fiddle', 0, 0.95]], ost: ['banjo', 'pick', 0.7, 3, 50], bass: ['pizz', 'two', 0.95], pad: ['harm', 0.3], beat: ['cFoot'], v: [0.88, 0.96],
    more: [{ ost: ['banjo', 'roll', 0.68, 3, 50], beat: ['cBoots'] }, { harm: ['fiddle', 0, 0.55], chop: ['spic', [2, 6, 10, 14], 0.45, 1], beat: ['cHands'], bass: ['pizz', 'walk', 0.95] }, { mel: [['flute', 0, 0.35], ['tpt', 0, 0.4]], bass2: ['low', 'two', 0.6], beat: ['cTrain'], fill: 'cFill', hit: 0.4 }] },
  kHarp: { n: 8, th: 'C1', mel: [['harm', 0, 0.9]], ost: ['banjo', 'pick', 0.75, 3, 50], bass: ['pizz', 'two', 0.95], beat: ['cFoot'], v: [0.85, 0.92],
    more: [{ ost: ['banjo', 'roll', 0.65, 3, 50], beat: ['cBoots'] }, { mel: [['fiddle', 0, 0.55]], chop: ['spic', [2, 6, 10, 14], 0.45, 1], beat: ['cHands'], bass: ['pizz', 'walk', 0.95] }, { harm: ['fiddle', 1, 0.4], bass2: ['low', 'two', 0.6], beat: ['cTrain'], fill: 'cFill' }] },
  kEve: { n: 8, th: 'C3', mel: [['harm', 0, 0.95]], ost: ['banjo', 'pick', 0.8, 5, 50], bass: ['pizz', 'half', 0.85], pad: ['str', 0.4], beat: [], v: [0.8, 0.9],
    more: [{ beat: ['cFoot'] }, { mel: [['fiddle', 0, 0.6]], beat: ['cBoots'], cnt: ['horn', 0.4] }, { ost: ['banjo', 'roll', 0.7, 3, 50], harm: ['fiddle', 0, 0.5], beat: ['cHands'], fill: 'cFill' }] },
  kCall: { n: 8, th: 'C4', mel: [['banjo', 0, 1], ['fiddle', 0, 0.45]], bass: ['pizz', 'two', 1], beat: ['cCall'], v: [0.85, 0.95],
    more: [{ chop: ['harm', [8, 11], 0.4, 2] }, { chop: ['fiddle', [8, 11, 14], 0.45, 1.4], beat: ['cHands'] }, { ost: ['banjo', 'saw', 0.5, 2, 50], bass2: ['low', 'two', 0.6], beat: ['cTrain'], fill: 'cFill' }] },
  kxGo: { n: 4, ch: C('vi vi IV III'), ost: ['spic', 'saw', 0.9], ost2: ['banjo', 'roll', 0.7, 2, 50], bass: ['pizz', 'roll', 0.9], bass2: ['low', 'two', 0.7], beat: ['cBoss'], fill: 'cFill', v: [0.8, 1], swell: 0.6 },
  kxA: { n: 8, th: 'CX', mel: [['fiddle', 0, 1], ['str', 0, 0.45]], harm: ['fiddle', 0, 0.5], ost: ['banjo', 'roll', 0.65, 2, 50], ost2: ['spic', 'saw', 0.5], bass: ['low', 'pulse', 0.65], bass2: ['pizz', 'roll', 0.9], beat: ['cBoss'], fill: 'cFill', hit: 0.6, v: [0.95, 1.02] },
  kxB: { n: 8, th: 'CY', mel: [['fiddle', 0, 1], ['tpt', -1, 0.5], ['horn', -1, 0.6]], ost: ['banjo', 'roll', 0.65, 2, 50], ost2: ['spic', 'saw', 0.55], bass: ['low', 'pulse', 0.7], bass2: ['pizz', 'roll', 0.9], beat: ['cBoss'], fill: 'cFill', hit: 0.7, v: [0.98, 1.05] },
  // ---------------------------------------------------------------- the clockwork
  bIn: { n: 4, ch: C('vi IV vi V'), ost: ['pizz', 'clock', 0.75], arp: ['harp', 0.4], pad: ['str', 0.45], toll: ['tub', [0], 0.8], beat: ['tick', 'tick2'], v: [0.75, 0.85], more: [{ beat: ['bPulse'] }, { ost2: ['spic', 'gears', 0.45] }, { beat: ['bDrive'], fill: 'bFill', swell: 0.6 }] },
  bA: { n: 8, th: 'E1', swap: [['harp', 0, 1], ['flute', 0, 0.6]], mel: [['glock', 1, 0.8], ['vibe', 0, 0.8]], ost: ['pizz', 'clock', 0.6], bass: ['pizz', 'two', 0.8], pad: ['str', 0.42], toll: ['tub', [0], 0.6], beat: ['tick', 'tick2'], v: [0.82, 0.9],
    more: [{ beat: ['bPulse'], mel: [['harp', 0, 0.5]] }, { mel: [['str', 0, 0.75]], ost2: ['spic', 'gears', 0.42], beat: ['bWork'], bass: ['pizz', 'walk', 0.85] }, { mel: [['horn', -1, 0.75], ['tpt', 0, 0.35]], bass2: ['low', 'half', 0.7], beat: ['bDrive'], fill: 'bFill', hit: 0.4 }] },
  bToll: { n: 8, th: 'E2', mel: [['tub', -1, 0.95]], ost: ['vibe', 'clock', 0.6, 3, 57], bass: ['pizz', 'half', 0.8], pad: ['str', 0.55], beat: ['tick', 'tick2'], v: [0.82, 0.92],
    more: [{ mel: [['horn', -1, 0.6]], beat: ['bPulse'] }, { ost2: ['spic', 'gears', 0.5], beat: ['bWork'], cnt: ['str', 0.5] }, { mel: [['str', 0, 0.7], ['tpt', 0, 0.35]], bass2: ['low', 'half', 0.7], beat: ['bDrive'], fill: 'bFill', swell: 0.6 }] },
  bBox: { n: 8, th: 'E3', swap: [['glock', 1, 0.7], ['harp', 0, 0.9]], mel: [['vibe', 0, 0.9], ['glock', 1, 0.5]], ost: ['pizz', 'tock', 0.7], bass: ['pizz', 'two', 0.85], pad: ['str', 0.4], beat: ['tick', 'tick2'], v: [0.82, 0.92],
    more: [{ mel: [['flute', 0, 0.55]], beat: ['bPulse'] }, { ost2: ['spic', 'eights', 0.5], cnt: ['horn', 0.5], beat: ['bWork'], bass: ['pizz', 'walk', 0.85] }, { mel: [['str', 0, 0.8]], bass2: ['low', 'half', 0.7], toll: ['tub', [0, 8], 0.6], beat: ['bDrive'], fill: 'bFill', hit: 0.5 }] },
  bxGo: { n: 4, ch: C('vi vi ii III'), ost: ['spic', 'drive', 0.9], toll: ['tub', [0, 8], 1], bass: ['str', 'pulse', 0.8], bass2: ['low', 'half', 0.7], beat: ['tick', 'bBoss'], fill: 'bFill', v: [0.85, 1], swell: 0.6 },
  bxA: { n: 8, th: 'EX', mel: [['horn', -1, 0.95], ['str', 0, 0.8], ['glock', 1, 0.4]], ost: ['spic', 'drive', 0.7], ost2: ['pizz', 'gears', 0.5], toll: ['tub', [0], 0.8], bass: ['low', 'pulse', 0.65], bass2: ['str', 'pulse', 0.6], beat: ['tick', 'bBoss'], fill: 'bFill', hit: 0.6, v: [0.95, 1.03] },
  bxB: { n: 8, th: 'EY', mel: [['tpt', 0, 0.7], ['horn', -1, 0.8], ['str', 0, 0.75]], harm: ['str', 0, 0.4], ost: ['spic', 'drive', 0.7], ost2: ['vibe', 'gears', 0.4, 2, 57], toll: ['tub', [0, 8], 0.8], bass: ['low', 'pulse', 0.7], bass2: ['str', 'pulse', 0.6], beat: ['tick', 'bBoss'], fill: 'bFill', hit: 0.7, v: [0.98, 1.05] },
  // ---------------------------------------------------------------- the winter
  wIn: { n: 8, th: 'W3', mel: [['vibe', 0, 0.95], ['glock', 1, 0.35]], ost: ['harp', 'snow', 0.6, 4, 57], pad: ['str', 0.55], beat: [], fill: 'wTree', v: [0.7, 0.85], more: [{ bass: ['pizz', 'waltz', 0.8], beat: ['wBell'] }, { cnt: ['horn', 0.5], beat: ['wBells'] }, { beat: ['wSkate'], fill: 'wFill', swell: 0.6 }] },
  wA: { n: 16, th: 'W1', swap: [['vibe', 0, 1], ['glock', 1, 0.4]], mel: [['flute', 0, 0.9], ['glock', 1, 0.3]], arp: ['harp', 0.55], pad: ['str', 0.42], bass: ['pizz', 'waltz', 0.9], beat: ['wBell'], fill: 'wTree', v: [0.8, 0.92],
    more: [{ mel: [['vibe', 0, 0.45]], chop: ['pizz', [4, 8], 0.55, 2], beat: ['wBells'] }, { mel: [['str', 0, 0.8]], cnt: ['horn', 0.5], beat: ['wSkate'] }, { mel: [['tpt', 0, 0.4]], harm: ['str', 0, 0.45], bass2: ['low', 'waltz', 0.8], beat: ['wBig'], fill: 'wFill', hit: 0.5, swell: 0.6 }] },
  wB: { n: 16, th: 'W2', swap: [['flute', 0, 0.9], ['fiddle', 0, 0.4]], mel: [['str', 0, 0.9]], ost: ['harp', 'swirl', 0.6, 2.5, 55], pad: ['str', 0.35], bass: ['pizz', 'waltz', 0.9], glk: 0.4, beat: ['wBell'], v: [0.82, 0.95],
    more: [{ mel: [['flute', 0, 0.35]], chop: ['pizz', [4, 8], 0.5, 2], beat: ['wBells'] }, { cnt: ['horn', 0.55], ost2: ['spic', 'skate', 0.45], beat: ['wSkate'] }, { mel: [['horn', -1, 0.6], ['tpt', 0, 0.35]], bass2: ['low', 'waltz', 0.8], beat: ['wBig'], fill: 'wFill', hit: 0.5, swell: 0.6 }] },
  wHorn: { n: 16, th: 'W1', mel: [['horn', -1, 0.95]], ost: ['vibe', 'snow', 0.5, 4, 57], pad: ['str', 0.5], bass: ['pizz', 'waltz', 0.85], glk: 0.5, beat: ['wBell'], fill: 'wTree', v: [0.78, 0.9],
    more: [{ chop: ['harp', [4, 8], 0.5, 3], beat: ['wBells'] }, { mel: [['str', 0, 0.75]], ost2: ['spic', 'skate', 0.42], beat: ['wSkate'] }, { mel: [['tpt', 0, 0.45]], bass2: ['low', 'waltz', 0.8], beat: ['wBig'], fill: 'wFill', swell: 0.5 }] },
  wxGo: { n: 8, ch: C('vi vi IV IV ii ii III III'), ost: ['spic', 'chase', 0.9], bass: ['str', 'pulse', 0.75], bass2: ['low', 'waltz', 0.8], beat: ['wBoss'], fill: 'wFill', v: [0.8, 1], swell: 0.8 },
  wxA: { n: 16, th: 'WX', mel: [['str', 0, 0.9], ['horn', -1, 0.85]], ost: ['spic', 'chase', 0.7], arp: ['harp', 0.4], bass: ['low', 'pulse', 0.6], bass2: ['str', 'pulse', 0.6], glk: 0.4, beat: ['wBoss'], fill: 'wFill', hit: 0.6, v: [0.95, 1.03] },
  wxB: { n: 16, th: 'WY', mel: [['tpt', 0, 0.7], ['str', 0, 0.85], ['flute', 0, 0.35]], harm: ['horn', -1, 0.6], ost: ['spic', 'chase', 0.7], bass: ['low', 'pulse', 0.65], bass2: ['str', 'pulse', 0.6], beat: ['wBoss'], fill: 'wFill', hit: 0.7, v: [0.98, 1.05] },
};

// w: sixteenths a bar (12: a waltz); tight: hardly any looseness in the playing; swing: how late the notes between are, in sixteenths; boss: the hard version
export const WORLD_MOODS = {
  'w-quad': { world: 1, bpm: 112, swing: 0.07, keys: [62, 65, 60], list: ['qIn', 'qA', 'qB', 'qStr', 'qCalm', 'qSoar', 'qA'], boss: { bpm: 142, list: ['qxGo', 'qxA', 'qxB', 'qxGo', 'qxB', 'qxA'] } },
  'w-corn': { world: 1, bpm: 114, swing: 0.18, keys: [62, 67, 64], list: ['kIn', 'kA', 'kB', 'kHarp', 'kEve', 'kCall', 'kA', 'kB'], boss: { bpm: 138, list: ['kxGo', 'kxA', 'kxB', 'kxGo', 'kxB', 'kxA'] } },
  'w-bell': { world: 1, tight: 1, bpm: 120, keys: [62, 60, 64], list: ['bIn', 'bA', 'bBox', 'bToll', 'bA', 'bBox', 'bToll'], boss: { bpm: 120, list: ['bxGo', 'bxA', 'bxB', 'bxGo', 'bxB', 'bxA'] } },
  'w-winter': { world: 1, w: 12, beats: 3, bpm: 138, keys: [62, 60, 65], list: ['wIn', 'wA', 'wB', 'wIn', 'wHorn', 'wB'], boss: { bpm: 176, list: ['wxGo', 'wxA', 'wxB', 'wxGo', 'wxB', 'wxA'] } },
};

// how low and high they may play here (a little further than in SPAN, so that no tune has to jump an octave in the middle)
export const WORLD_SPAN = { flute: [63, 95], tpt: [55, 88], horn: [41, 78], harm: [57, 84], tub: [55, 80], fiddle: [54, 90], banjo: [48, 84], vibe: [52, 88] };

// the colour a place lends, by a word in its name: water a harp, heights a horn far off, the king's own places a heartbeat;
// under a roof the whole music sounds as through a wall (src/music.js)
const KIND = [['inside', /dome|cave|hollow|silo|inside|barn|under|tunnel|warm/i], ['water', /creek|water|spring|pond|boneyard|ice|lake/i], ['king', /king|squirrel|boss/i], ['high', /tower|sky|wind|mill|lift|high|roof|top/i]];
export const nearKind = (name) => { if (name) for (const [k, re] of KIND) if (re.test(name)) return k; return null; };
export const NEAR = { water: { arp: ['harp', 0.75], glk: 0.6 }, high: { cnt: ['horn', 0.6], pad: ['str', 0.65] }, king: { bass2: ['low', 'whole', 0.7], 16: { beat: ['heart'], bass2: ['low', 'whole', 0.7] }, 12: { beat: ['heartW'], bass2: ['low', 'whole', 0.7] } } };
