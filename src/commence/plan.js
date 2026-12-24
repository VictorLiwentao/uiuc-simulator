// Commencement, the rules: where everything stands on the Main Quad, how long each part lasts, and what is said, chosen from
// your own record. No three.js, no DOM (tools/commence-check.mjs runs this in node); index.js plays it.
//
// Facing Foellinger Auditorium is +z, so "ahead" is +z and your right hand is -x. Metres, on the flat map (terrain lifts it).

export const AX = -0.5;                                     // the aisle's middle line (Foellinger's own)
export const STAGE = { x0: AX - 7, x1: AX + 7, z0: 109.2, z1: 114.8, h: 0.96, half: 1.7,
  steps: [[108.2, 108.7, 0.32], [108.7, 109.2, 0.64]] };    // [from z, to z, height]; one can climb 0.35 at a time (onfoot.js)
export const MARK = { x: AX, z: 111.5 };                    // where the diploma is handed over
export const DEAN = { lectern: { x: AX + 3, z: 111.3, yaw: Math.PI }, hand: { x: AX + 0.95, z: 111.75, yaw: -Math.PI / 2 - 0.25 } };
export const ROWS = { z0: 82, n: 17, pitch: 1.38, col0: 3.05, cols: { high: 8, low: 6 }, seat: 0.66 };
export const LANE = { half: 1.3, z0: 80.5, z1: 108.2 };     // the part of the aisle that is yours; friends stand just outside it
export const FRIEND_X = 2.0;
export const SEAT = { x: AX - ROWS.col0, z: ROWS.z0, row: 17, n: 1 };   // yours: the very last row, on the aisle
export const PLAQUE = { x: AX, z: 79.0, w: 0.78, d: 0.46 }; // the stone with your year, where the Quad's two long walks cross (it stays)
export const VISIT = 150, GONE = 190;                       // metres: it is put up when you come this near, and taken down past this
export const START = { x: AX, z: 77.5, r: 7 };              // where "Take your seat" is offered

// What already stands there: [x, z, radius]. Lamps, benches, bins, the tee's post, the cannon, the elms (tools/commence-check.mjs
// keeps every chair and every person clear of them).
export const OBSTACLES = [[-3.2, 87.8, 0.45], [-10.2, 67.8, 0.45], [13, 67.4, 0.45], [-19.3, 108.2, 0.45], [28.6, 85.8, 0.45], [-31.5, 90.3, 0.45], [10, 104, 1.8], [11, 90, 0.8], [6, 96, 0],
  [-15, 112.8, 1.2], [14.5, 112.8, 1.2], [20, 109.9, 1.2], [-18.4, 113, 0.8], [18.6, 113, 0.8], [-10, 117.4, 0.6], [4.5, 115.7, 1.3], [-21.6, 104.6, 1.4], [-23.2, 62.7, 1.4], [24.1, 63.3, 1.4]];
export const clear = (x, z, r = 0.35) => OBSTACLES.every(([a, b, q]) => !q || Math.hypot(a - x, b - z) > q + r);

const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // the same Quad every time

// the chairs: { x, z, row (0 the last), col, side, who } (who: false for the few nobody came to, and yours)
export function seats(low = false) {
  const out = [], cols = low ? ROWS.cols.low : ROWS.cols.high;
  for (let r = 0; r < ROWS.n; r++) for (const side of [-1, 1]) for (let c = 0; c < cols; c++) {
    const x = AX + side * (ROWS.col0 + c * ROWS.seat), z = ROWS.z0 + r * ROWS.pitch; if (!clear(x, z, 0.3)) continue;
    const mine = r === 0 && side < 0 && c === 0;
    out.push({ x, z, row: r, col: c, side, mine, who: !mine && rnd(r * 31 + c * 7 + side) > 0.04 });
  }
  return out;
}
// the families, standing in loose groups down both sides and behind the last row: { x, z, yaw }
export function families(low = false) {
  const out = [], edge = AX + ROWS.col0 + (low ? ROWS.cols.low : ROWS.cols.high) * ROWS.seat, n = low ? 34 : 64;
  const put = (x, z, yaw) => { if (clear(x, z, 0.4) && out.every(o => Math.hypot(o.x - x, o.z - z) > 0.62)) out.push({ x, z, yaw }); };
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const side = i & 1 ? 1 : -1, g = Math.floor(rnd(i * 3.1) * 8), a = rnd(i * 5.7 + 1), b = rnd(i * 9.3 + 2);
    if (i % 5 === 4) put(AX + side * (3.4 + a * 7), 78.9 + b * 1.1, side * -0.12);
    else put(AX + side * (edge - AX + 0.9 + a * 1.9), 83.4 + g * 2.9 + b * 1.5, side * -(0.55 + a * 0.35));
  }
  return out;
}
// The people you helped, down the aisle, left and right by turns so that nobody talks over anybody: spot i of n. With few
// friends there are still places set for more; squirrels take those (friends: how many came).
export const SPOTS = 10, MOST = 23;   // (the twelve students, the ten characters, and June)
export function aisle(friends) {
  const n = Math.max(SPOTS, Math.min(MOST, friends)), z0 = 84.6, z1 = 106.4, out = [];
  for (let i = 0; i < n; i++) { const side = i & 1 ? 1 : -1; let z = z0 + (z1 - z0) * i / (n - 1); if (!clear(AX + side * FRIEND_X, z, 0.3)) z += 0.9; out.push({ x: AX + side * FRIEND_X, z, side, yaw: side > 0 ? -Math.PI / 2 - 0.5 : Math.PI / 2 + 0.5 }); }
  return out;
}
// which of the spots the friends take (spread out over the walk), the rest are the squirrels'
export function placeFriends(k) {
  const S = aisle(k), n = S.length, take = new Set(), m = Math.min(k, n); for (let i = 0; i < m; i++) take.add(m === n ? i : Math.round((i + 0.5) * n / m - 0.5));
  for (let i = 0; take.size < m; i++) take.add(i);
  return { friends: S.filter((_, i) => take.has(i)), empty: S.filter((_, i) => !take.has(i)) };
}
// the teachers on the stage, seated behind the lectern
export const faculty = () => [-5.9, -4.9, -3.9, 4.7, 5.7].map(dx => ({ x: AX + dx, z: 113.6, yaw: Math.PI }));

// ------------------------------------------------------------------------------------------------ the time of day
// The clock is the game's own (env.js: the end of September, sunset at 18:50): the last gold light for the speech, the sun
// going while you walk, dusk for the caps and the fireworks.
export const HOUR = { visit: 17.92, speech: 18.0, walk: 18.42, stage: 18.62, throw: 18.98, end: 19.3 };

// ------------------------------------------------------------------------------------------------ the running order
export const SPEECH_CPS = 20, SPEECH_MIN = 3.2, SPEECH_PAD = 1.4;   // a line of the speech stays as long as it takes to read
export const beat = (s) => Math.max(SPEECH_MIN, SPEECH_PAD + s.length / SPEECH_CPS);
export const LEN = { sit: 6.2, call: 4.6, hand: 4.2, turn: 3.4, hold: 5, sky: 17.5, photo: 4 };   // seconds
export const WALK_SPEED = 1.75, SKIP_AFTER = 2;                 // metres a second down the aisle at most; when Skip shows
export function total(speech) {   // seconds from sitting down to the picture, for someone who walks without stopping and throws after a while
  const walk = (MARK.z - SEAT.z) / WALK_SPEED + 3; return LEN.sit + speech.reduce((a, s) => a + beat(s), 0) + LEN.call + walk + LEN.hand + LEN.turn + LEN.hold + LEN.sky + LEN.photo;
}

// ------------------------------------------------------------------------------------------------ what is said
export const DEAN_NAME = 'Dean Odessa Finch', DEAN_ROLE = 'Dean of Loose Ends';
const s = (n) => (n === 1 ? '' : 's');
export const num = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n);

// The silliest class you passed: the first of these you have, with what the Dean makes of it.
export const SILLY = [
  ['g+:tag', 'We asked for a copy of the final paper. They ran.'],
  ['g:golf', 'I asked what they learned. They said, "Mostly the first part."'],
  ['g:tag', 'The final exam is still running. Somebody please catch it.'],
  ['blocki16', 'It has one letter. They got it every time.'],
  ['door3', 'They pushed. It was a pull. They passed anyway.'],
  ['g+:slap', 'So does the Dean\'s office.'],
  ['stash7', 'That one is about the squirrels. I did not approve it. They did.'],
  ['f:statue', 'He is here tonight. We think. He may just be standing there.'],
  ['f:duck', 'The professor is a duck. The professor is tenured.'],
  ['f:kernel', 'The corn has a lawyer now. I would like to stop talking.'],
  ['friend5', 'Relations with the squirrels have never been better. They want a parking lot.'],
  ['secret8', 'I am told all of it was true. I am not told what.'],
  ['place10', 'The answer was Illinois. It was Illinois every time.'],
  ['g+:climb', 'The class is about letting go of things slowly. This was not that.'],
  ['g:tower', 'The building is fine. The building is fine. Please stop calling.'],
  ['g:bowl', 'It meets once a week and nobody has ever smiled in it.'],
  ['g:wall', 'It is about running along a wall. We have asked them to use the hallway.'],
  ['g:board', 'Nobody told them it had to be on the ground.'],
  ['orient', 'It is about finding the front door. They found it. We were so proud.'],
];
export function silliest(got, BY) { for (const [id, line] of SILLY) if (got.has(id) && BY[id]) return { id, line, code: BY[id].code, name: BY[id].name }; return null; }

// r: { hours, games, worlds, people: [names], finds, places, days (since the first one, or null), silly }
export function speech(r) {
  const out = ['Good evening, graduates, families and squirrels. The squirrels asked me to keep it short, and there are more of them than of me.'];
  const did = []; if (r.games > 1) did.push(`won ${num(r.games)} games`); if (r.worlds) did.push(`visited ${r.worlds === 1 ? 'another planet' : num(r.worlds) + ' other planets'}`); if (!did.length && r.places > 5) did.push(`found ${r.places} places`);
  const when = r.days == null ? '' : r.days <= 0 ? ' Their first day was today. We have questions.' : r.days === 1 ? ' Their first day was yesterday. We have questions.' : r.days < 1000 ? ` It took ${num(r.days)} days. The usual is four years.` : ` It took ${r.days} days. Nobody is counting.`;
  out.push(`One of you earned ${Math.floor(r.hours)} credit hours${did.length ? `, ${did.join(' and ')},` : ''} and never once sat down in a lecture.${when}`);
  if (r.silly) out.push(`They passed ${r.silly.code}, "${r.silly.name}". ${r.silly.line}`);
  const p = r.people.length;
  out.push(p >= 3 ? `But nobody comes out tonight for a transcript. Look down that aisle. ${cap(num(p))} people came because once, when they needed somebody, you stopped.`
    : p ? `But nobody comes out tonight for a transcript. Look down that aisle. ${r.people.join(' and ')} came, because once, when they needed somebody, you stopped.`
      : 'Most people cross this lawn to get to the other side. You kept stopping to look at things. Please, whatever they tell you out there, keep stopping.');
  return out;
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);
export const called = (name) => ({ line: 'And now, from the very last row...', name: name || 'You', sub: name ? 'Bachelor of Campus Exploration' : 'Yes, you' });

// What each of them calls out as you walk by: about the thing you did together. (A new character says something of its own with
// `cheer` in its request, src/folk; without one, a line from the list below with the request's name in it.)
export const CHEERS = {
  june: 'I TRAINED them! That is MY freshman! I am not crying, it is coffee!',
  wren: 'I still have my i-card! I check every nine minutes!', theo: 'You counted to four in time. I was moved. I was visibly moved.', marty: 'FORE! Sorry. Habit. I meant BRAVO!',
  zip: 'Easy on the corners! No rocket start! Okay, a SMALL rocket start!', juniper: 'The squirrels voted. You are officially trusted!', margo: 'Now THAT is an entrance! Shoulders back! Find your light!',
  oona: 'Hold still. No, keep walking. Oh, that light. That LIGHT.', devika: 'I worked out the odds of this! On MY calculator!', felix: 'My drone says hi! It is on a very short leash!',
  sal: 'You delivered! Get it? You DELIVERED!', bea: 'Elbows in! Head up! LOOK at you!', hana: 'No hurry. It is a good path. Enjoy it.',
  statue: '(He raises one eyebrow. For him, that is a standing ovation.)', gus: 'I raked this whole aisle for you! Go on, walk on it!', quill: 'Hold on to that hat! I speak from experience!', tilly: 'OOM-PAH! That is my whole speech! OOM-PAH!',
  ollie: 'I am awake! I am awake for this!', bram: 'And on your left, a true fact: YOU GRADUATED!', ghost: 'Boooo! No, wait. Wrong word. BRAVO!', kernel: 'The corn is very proud. I am its lawyer, I would know.',
  duck: 'Captain on deck! Everybody quack!', mayor: 'My whole cabinet is here for you! It is mostly nuts!',
};
export const CHEER_ANY = [(t) => `"${t}"! I tell everybody about that!`, (t) => `That's the one who did "${t}"! I KNOW them!`, () => 'I came early to get this spot! Worth it!', (t) => `I would not be here without you! Ask me about "${t}"!`];
export const cheer = (id, title, own, i = 0) => own || CHEERS[id] || CHEER_ANY[(i + id.length) % CHEER_ANY.length](title || 'that thing');
export const SQUEAKS = ['Squeak!', '(This one saved you a seat, then sat in it.)', 'Squeak squeak!', '(A very small, very formal bow.)', '(It is wearing the hat. It will not discuss the hat.)', '(Applause, but tiny.)'];

export const GRAD_NOTE = 'They say there is such a thing as graduate school. No hurry. Campus is still here, and now you know everybody.';
