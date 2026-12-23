// The ladder: what your credit hours make you. 15 hours a semester, eight semesters to a degree (120), then graduate school
// and campus honors. h: hours where a step starts; unlock: shop items that come with it (never for sale).
// at: where it used to start, in lifetime acorns, when acorns were the credit; only transfer() still reads it.
export const PER = 15;     // credit hours a semester (eight make the 120 of a bachelor's degree)
export const GRAD = 9;     // the step that is graduation
export const LADDER = [
  { h: 0, at: 0, name: 'Freshman Fall', short: 'Fr Fall', title: 'Freshman' },
  { h: 15, at: 200, name: 'Freshman Spring', short: 'Fr Spring', title: 'Freshman', unlock: ['prairie'], line: 'One semester down. Campus is starting to feel like yours.' },
  { h: 30, at: 500, name: 'Sophomore Fall', short: 'So Fall', title: 'Sophomore', unlock: ['leaves'], line: 'Sophomore year. You know every shortcut across the Quad.' },
  { h: 45, at: 900, name: 'Sophomore Spring', short: 'So Spring', title: 'Sophomore', unlock: ['flowers'], line: 'Halfway through year two, and the Quad is in bloom.' },
  { h: 60, at: 1400, name: 'Junior Fall', short: 'Jr Fall', title: 'Junior', unlock: ['lamplight'], line: 'Junior year: upper-level courses and late walks home under the Quad lamps.' },
  { h: 75, at: 2000, name: 'Junior Spring', short: 'Jr Spring', title: 'Junior', unlock: ['crabapple'], line: 'The crabapples are out on the Quad.' },
  { h: 90, at: 2700, name: 'Senior Fall', short: 'Sr Fall', title: 'Senior', unlock: ['homecoming'], line: 'Senior year. Homecoming weekend, and the stands are loud.' },
  { h: 105, at: 3500, name: 'Senior Spring', short: 'Sr Spring', title: 'Senior', unlock: ['brickivy'], line: 'Your last semester of undergrad. Go see the places you haven\'t yet.' },
  { h: 120, at: 4400, name: 'Graduate', short: 'Graduate', title: 'Graduate', unlock: ['laude', 'streamers'] },
  { h: 135, at: 5400, name: 'Grad Student', short: 'Grad Student', title: 'Grad Student', unlock: ['midnightoil'], line: 'Grad school. Your office has no windows and excellent coffee.' },
  { h: 150, at: 6500, name: 'PhD Candidate', short: 'PhD Cand.', title: 'PhD Candidate', unlock: ['chalk'], line: 'You passed your qualifying exams.' },
  { h: 165, at: 7700, name: 'Professor', short: 'Professor', title: 'Professor', unlock: ['tenure'], line: 'You defended your dissertation, and the department hired you on the spot.' },
  { h: 180, at: 9000, name: 'Professor Emeritus', short: 'Emeritus', title: 'Professor Emeritus', unlock: ['ivory'], line: 'Decades of office hours later, campus thanks you.' },
  { h: 192, at: 10300, name: 'Campus Icon', short: 'Icon', title: 'Campus Icon', unlock: ['spotlight'], line: 'Tour guides point you out to the freshmen.' },
  { h: 204, at: 11650, name: 'Living Landmark', short: 'Landmark', title: 'Living Landmark', unlock: ['bronze'], line: 'There is talk of a statue.' },
  { h: 216, at: 13000, name: 'Campus Legend', short: 'Legend', title: 'Campus Legend', unlock: ['legend'], line: 'The squirrels tell stories about you. This is the top of the ladder.' },
];
const L = LADDER.length;
// where h hours put you: { n (1-based), S, next (or null), k (0..1 of the way there), left (hours) }
export function stand(h) { let i = 0; while (i + 1 < L && h >= LADDER[i + 1].h) i++; const S = LADDER[i], N = LADDER[i + 1] || null; return { n: i + 1, S, next: N, k: N ? (h - S.h) / (N.h - S.h) : 1, left: N ? N.h - h : 0 }; }
const an = (w) => (/^[AEIOU]/.test(w) ? 'an' : 'a');
// how the shop says where an item comes from: "in semester 5, Junior Fall", "at graduation", "as a Grad Student"
export function semLabel(n) { const S = LADDER[n - 1]; if (!S) return ''; return n < GRAD ? `in semester ${n}, ${S.name}` : n === GRAD ? 'at graduation' : `as ${an(S.title)} ${S.title}`; }
// Transfer credit: a save from when acorns were the credit keeps the step it had. earned: lifetime acorns then, have: the
// hours its classes already give. Whole hours, once (saved by Degree).
export function transfer(earned, have) { let i = 0; while (i + 1 < L && earned >= LADDER[i + 1].at) i++; const a = LADDER[i], b = LADDER[i + 1]; const h = a.h + (b ? Math.floor((b.h - a.h) * (earned - a.at) / (b.at - a.at)) : 0); return Math.max(0, h - have); }
