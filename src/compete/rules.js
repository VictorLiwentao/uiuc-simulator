// The Hall Cup and the weekly race boards: the rules the game and the stats server (workers/stats/src/cup.js and
// boards.js import this file) both go by, in one place. Plain data and arithmetic only: no DOM, no imports.
//
// A week runs from Monday 00:00 in Champaign (America/Chicago) to the next Monday 00:00; its id is that Monday's date.
// The sides of the Hall Cup are the colleges and schools of the University of Illinois Urbana-Champaign, by their own
// full names, plus one side for everyone else. Each side is drawn as a coloured disc with a few plain letters: these
// colours and letters are the game's own, not any college's marks.

// id: stored on the server (never change one; add new ones at the end of a group), name: in full, short: where room is
// tight, mono: the letters on the disc, col: the disc's colour
export const SIDES = [
  { id: 'aces', name: 'College of Agricultural, Consumer and Environmental Sciences', short: 'ACES', mono: 'ACES', col: '#7cc35a' },
  { id: 'ahs', name: 'College of Applied Health Sciences', short: 'Applied Health Sciences', mono: 'AHS', col: '#4fd1b0' },
  { id: 'carle', name: 'Carle Illinois College of Medicine', short: 'Carle Illinois Medicine', mono: 'CI', col: '#ef6b6b' },
  { id: 'dgs', name: 'Division of General Studies', short: 'General Studies', mono: 'DGS', col: '#a9b8c9' },
  { id: 'edu', name: 'College of Education', short: 'Education', mono: 'EDU', col: '#f2b347' },
  { id: 'faa', name: 'College of Fine and Applied Arts', short: 'Fine and Applied Arts', mono: 'FAA', col: '#b07cf0' },
  { id: 'gies', name: 'Gies College of Business', short: 'Gies Business', mono: 'GIES', col: '#4f9be8' },
  { id: 'grad', name: 'Graduate College', short: 'Graduate College', mono: 'GRAD', col: '#c79a74' },
  { id: 'eng', name: 'The Grainger College of Engineering', short: 'Grainger Engineering', mono: 'ENG', col: '#ff8b3d' },
  { id: 'ischool', name: 'School of Information Sciences', short: 'Information Sciences', mono: 'iS', col: '#3cc4d8' },
  { id: 'ler', name: 'School of Labor and Employment Relations', short: 'Labor and Employment', mono: 'LER', col: '#d8c84e' },
  { id: 'law', name: 'College of Law', short: 'Law', mono: 'LAW', col: '#8f94f2' },
  { id: 'las', name: 'College of Liberal Arts & Sciences', short: 'Liberal Arts & Sciences', mono: 'LAS', col: '#e86bb8' },
  { id: 'media', name: 'College of Media', short: 'Media', mono: 'MEDIA', col: '#6fb7ff' },
  { id: 'ssw', name: 'School of Social Work', short: 'Social Work', mono: 'SSW', col: '#ff9f86' },
  { id: 'vet', name: 'College of Veterinary Medicine', short: 'Veterinary Medicine', mono: 'VET', col: '#a8d65c' },
  { id: 'guest', name: 'Visitors, Alumni and Friends', short: 'Visitors and Alumni', mono: 'V&A', col: '#e0c27a', guest: true },
];
export const SIDE = Object.fromEntries(SIDES.map(s => [s.id, s]));

export const CUP = {
  dayCap: 25,          // credit hours a day one browser can add to its side (a heavy course load; nobody farms past it)
  maxAdd: 25,          // credit hours one report may carry
  gapMs: 20_000,       // one report per browser every 20 s at most (the game sends one a minute)
  changeDays: 7,       // a side can be changed again 7 days after the last change (the first pick is not a change)
  // Sides are ranked by credit hours per active player (a player who added any this week). A side with only a few
  // players is weighed toward the campus-wide average, as if it had K more players at that average, so one keen player
  // can't carry a side alone while small colleges still compete on equal terms
  K: 3,
  idleDays: 120,       // a browser's record is forgotten after this long without a report (it picks its side again)
  perWindow: 60, windowMs: 10 * 60e3,   // requests per browser in 10 minutes, all Hall Cup requests together
};
export const BOARD = {
  top: 10,             // names shown on a course's board
  last: 3,             // last week's top runs kept (the winner, and the podium)
  maxEntries: 20_000,  // browsers per course a week (past this a run still gets its rank but isn't kept)
};

// the score a side is ranked by: credit hours per active player, weighed toward the average m (see CUP.K)
export const cupScore = (pts, n, m) => (n > 0 ? (pts + CUP.K * m) / (n + CUP.K) : 0);
// standings from the week's totals { side: { pts, n } }: every side, best first (sides nobody played for come last,
// in list order), each { id, pts, n, score, rank }
export function standings(tot) {
  let P = 0, N = 0;
  for (const s of SIDES) { const t = tot && tot[s.id]; if (t && t.n > 0) { P += t.pts; N += t.n; } }
  const m = N ? P / N : 0;
  const rows = SIDES.map((s, i) => { const t = (tot && tot[s.id]) || {}, n = t.n || 0, pts = Math.round((t.pts || 0) * 10) / 10; return { id: s.id, pts, n, score: Math.round(cupScore(pts, n, m) * 100) / 100, i }; });
  rows.sort((a, b) => (b.n > 0) - (a.n > 0) || b.score - a.score || b.pts - a.pts || a.i - b.i);
  let rank = 0, prev = null;
  rows.forEach((r, k) => { if (r.n > 0) { if (!prev || r.score !== prev.score || r.pts !== prev.pts) rank = k + 1; r.rank = rank; prev = r; } else r.rank = 0; delete r.i; });
  return rows;
}

// ------------------------------------------------------------------ weeks, in Champaign
const DAYF = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' });
export const chicagoDay = (ms) => DAYF.format(new Date(ms));
const utcOf = (d) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
const dateOf = (t) => new Date(t).toISOString().slice(0, 10);
export const addDays = (d, n) => dateOf(utcOf(d) + n * 864e5);
// the week a moment falls in: the Monday it started on (Champaign's calendar date)
export function weekOf(ms) { const d = chicagoDay(ms), dow = (new Date(utcOf(d)).getUTCDay() + 6) % 7; return addDays(d, -dow); }
export const prevWeek = (w) => addDays(w, -7);
// midnight at the start of a Champaign date, as a time (CDT is 5 hours behind UTC, CST 6)
export function chicagoMidnight(d) { const t = utcOf(d) + 5 * 3600e3; return chicagoDay(t) === d ? t : t + 3600e3; }
// when the week a moment falls in ends (the next Monday's midnight)
export const weekEnds = (ms) => chicagoMidnight(addDays(weekOf(ms), 7));

// Study hours: what the Hall Cup counts. Everything that earns acorns earns them, again and again (a degree's credit hours,
// src/degree, are for doing something new; the cup is for turning up). This table is what lifetime acorns were worth when
// the cup began, 15 hours a step, so nobody's tally jumps.
const STEPS = [0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400, 6500, 7700, 9000, 10300, 11650, 13000];
export function studyHours(e) { let i = STEPS.length - 1; while (i > 0 && e < STEPS[i]) i--; const a = STEPS[i], b = i + 1 < STEPS.length ? STEPS[i + 1] : a + 1500; return 15 * i + 15 * Math.max(0, e - a) / (b - a); }
