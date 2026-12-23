// The rules of five of the campus characters' requests (Tilly, Ollie, Bram, the lady by the English Building, Captain Ducky):
// what counts as on the beat, when coffee goes over the rim, which facts are true, what a floating book does and who wins a
// duck race. Numbers and sums only, no three.js and no page, so tools/folk2-check.mjs can play them all in node (npm run folk2).
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- Tilly: the beat
// A march of our own in B flat, for one tuba. n: half steps above her low B flat (null: a breath), at: beats, len: beats.
// The drum is wanted on the first and third beat of every bar: two beats apart, long enough to jump and land in between.
export const BPM = 104, BEAT = 60 / BPM, COUNT_IN = 4, BEATS = 12, NEED = 7;
export const TUNE = [
  [0, 0, 0.9], [1, 7, 0.45], [1.5, 7, 0.45], [2, 4, 0.9], [3, 7, 0.9],
  [4, 9, 0.9], [5, 12, 0.45], [5.5, 9, 0.45], [6, 7, 1.7],
  [8, 5, 0.9], [9, 9, 0.45], [9.5, 9, 0.45], [10, 4, 0.9], [11, 7, 0.9],
  [12, 2, 0.9], [13, 6, 0.45], [13.5, 9, 0.45], [14, 7, 1.7],
  [16, 0, 0.45], [16.5, 4, 0.45], [17, 7, 0.9], [18, 12, 0.9], [19, 16, 0.9],
  [20, 14, 0.45], [20.5, 11, 0.45], [21, 7, 0.9], [22, 12, 0.45], [22.5, 7, 0.45], [23, 12, 1.4],
];
export const SONG = BEATS * 2 + 1.5;                       // beats from the first drum to the end
export const beatAt = (i) => (COUNT_IN + i * 2) * BEAT;    // seconds from the start of the song to drum beat i
// How far off a stomp may be, seconds. Wide: it is a march, not an exam; a finger on glass is heard a little later than a key.
export const WINDOW = 0.3, GREAT = 0.13, TOUCH_LATE = 0.05;
export class Drum {
  constructor(touch = false) { this.late = touch ? TOUCH_LATE : 0; this.reset(); }
  reset() { this.t = 0; this.got = new Array(BEATS).fill(0); this.streak = 0; }   // got: 0 waiting, 1 good, 2 great, -1 missed
  // a jump or a stomp now: 'great', 'good' or null (nothing to hit here: no harm done)
  hit() {
    const t = this.t - this.late, i = Math.round((t / BEAT - COUNT_IN) / 2); if (i < 0 || i >= BEATS || this.got[i] !== 0) return null;
    const off = Math.abs(t - beatAt(i)); if (off > WINDOW) return null;
    this.got[i] = off <= GREAT ? 2 : 1; this.streak++; return this.got[i] === 2 ? 'great' : 'good';
  }
  // time goes by; returns the beats that were missed just now
  step(dt) { this.t += dt; let miss = 0; for (let i = 0; i < BEATS; i++) if (this.got[i] === 0 && this.t - this.late > beatAt(i) + WINDOW) { this.got[i] = -1; this.streak = 0; miss++; } return miss; }
  get hits() { let n = 0; for (const g of this.got) if (g > 0) n++; return n; }
  get next() { for (let i = 0; i < BEATS; i++) if (this.got[i] === 0) return i; return -1; }
  get over() { return this.t >= (COUNT_IN + SONG) * BEAT; }
  get won() { return this.hits >= NEED; }
}

// ---------------------------------------------------------------- Ollie: a very full cup
// The coffee is a pendulum: the cup speeds up, brakes or turns, and the surface swings against it and rings. What stands
// higher than the rim goes over it, so a full cup spills at a look and a half empty one forgives: it can't run dry by walking.
export const SIPS = 12, ENOUGH = 2;
export const CUP = { freq: 9.5, damp: 0.16, tilt: 0.026, brim: 0.055, room: 0.052, pour: 9, run: 0.85, runFrom: 3.6, land: 0.036, landFrom: 4, swayMax: 1.2 };
export class Cup {
  constructor() { this.fill = SIPS; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.t = 0; this.lost = 0; }
  get sips() { return Math.ceil(this.fill - 0.02); }
  get rim() { return CUP.brim + (SIPS - this.fill) * CUP.room; }                 // how far the surface may lean before it spills
  get lean() { return Math.hypot(this.x, this.y); }
  // ax, ay: how the cup is being pushed about [m/s2] (forward, sideways); speed on the ground [m/s] (0 while wheels roll or in the
  // air). Returns the coffee lost this step.
  step(dt, ax, ay, speed = 0) {
    let lost = 0; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, k = CUP;
    for (let i = 0; i < n; i++) {
      this.t += h;
      // (running feet jog the cup, twice a stride)
      const jog = speed > k.runFrom ? k.run * (speed - k.runFrom) : 0, jx = jog * Math.sin(this.t * 17), jy = jog * 0.6 * Math.sin(this.t * 8.5 + 1);
      const w2 = k.freq * k.freq, c = 2 * k.damp * k.freq;
      this.vx += (-w2 * (this.x + (ax + jx) * k.tilt) - c * this.vx) * h; this.vy += (-w2 * (this.y + (ay + jy) * k.tilt) - c * this.vy) * h;
      this.x = clamp(this.x + this.vx * h, -k.swayMax, k.swayMax); this.y = clamp(this.y + this.vy * h, -k.swayMax, k.swayMax);
      const over = this.lean - this.rim; if (over > 0) { const d = Math.min(this.fill, over * k.pour * h); this.fill -= d; lost += d; }
    }
    this.lost += lost; return lost;
  }
  // feet or wheels hitting the ground at v [m/s]: a splash up and a kick
  bump(v) {
    if (v < CUP.landFrom) return 0;
    const d = Math.min(this.fill, (v - CUP.landFrom) * CUP.land * this.fill + 0.12); this.fill -= d; this.lost += d; this.vx += (v - CUP.landFrom) * 0.12; return d;
  }
  empty() { const d = this.fill; this.fill = 0; this.lost += d; return d; }
}
// From where the player was, how the cup is pushed: speed and turn smoothed over ~0.1 s, so a frame that took long is no jolt.
export class Shaker {
  constructor() { this.reset(); }
  reset() { this.vx = this.vz = 0; this.n = 0; this.ax = this.ay = 0; }
  // the way moved this frame (metres), the frame's length and the heading; true: moved too far for legs or wheels (a teleport, a cannon)
  step(dx, dz, dt, facing) {
    if (!(dt > 0)) return false; const l = Math.hypot(dx, dz); if (l > 3 + 45 * dt) { this.reset(); return true; }
    const k = 1 - Math.exp(-dt / 0.09), ox = this.vx, oz = this.vz; this.vx += (dx / dt - ox) * k; this.vz += (dz / dt - oz) * k; this.n++;
    if (this.n < 3) { this.ax = this.ay = 0; return false; }
    const gx = (this.vx - ox) / dt, gz = (this.vz - oz) / dt, s = Math.sin(facing), c = -Math.cos(facing);
    this.ax = clamp(gx * s + gz * c, -30, 30); this.ay = clamp(-gx * c + gz * s, -30, 30); return false;
  }
}

// ---------------------------------------------------------------- Bram: three facts, one of them true at each stop
// True ones checked in December 2026 against:
//   Harker Hall   1896 lightning set the roof on fire, a hip roof replaced it: en.wikipedia.org/wiki/Harker_Hall; the university's own
//                 virtual campus tour (uihistories.library.illinois.edu/virtualtour/maincampus/harkerhall) tells the same fire
//   Illini Union  opened to students 8 February 1941 where University Hall had stood: publish.illinois.edu/illiniunion75,
//                 uihistories.library.illinois.edu/virtualtour/landmarks/union
//   Altgeld Hall  15 bells, dedicated October 1920: las.illinois.edu/giving/altgeldillini/chimes, en.wikipedia.org/wiki/Altgeld_Chimes;
//                 (built 1896 to 1897 as the University Library: en.wikipedia.org/wiki/Altgeld_Hall)
// ok: the true one. say: what Bram answers when you pick it.
export const STOPS = [
  { at: 0, name: 'Harker Hall', ask: 'Harker Hall! One of these is true. I say all three.', facts: [
    { t: 'Lightning set its roof on fire in 1896', ok: true, say: 'Lightning! I have been telling people it was a dragon.' },
    { t: 'It is Dutch for "loud chair"', say: 'It is not Dutch. It is not anything. I made my peace with that sentence years ago.' },
    { t: 'It was built upside down, then flipped', say: 'A gentleman on Tuesday asked me how they flipped it. I said, "Carefully."' } ] },
  { at: 1, name: 'the Illini Union', ask: 'The Illini Union! Pick the fact I should keep.', facts: [
    { t: 'The clock is painted on', say: 'I have told four hundred people that clock is painted. It moved. They saw it move.' },
    { t: 'It opened to students in 1941', ok: true, say: '1941! I say "ancient Rome". It gets a bigger gasp.' },
    { t: 'Its cellar holds the spare Union', say: 'There is no spare Union. If we break this one, that is that.' } ] },
  { at: 2, name: 'Altgeld Hall', ask: 'Altgeld Hall, and its famous tower! Last one. My pride is in your hands.', facts: [
    { t: 'The bells are one very fast man', say: 'One man. Very fast. My grandmother believed it, and she is a judge.' },
    { t: 'The tower grows an inch each spring', say: 'It does not grow. I have measured it since. I had to borrow the ladder.' },
    { t: 'There are fifteen bells in the tower', ok: true, say: 'Fifteen! I have been saying "a bunch". Fifteen is so much more than a bunch.' } ] },
];
// his walk, backwards: along the wide path at the north end of the Quad, from Harker Hall to the corner by Altgeld, and into a lamp
export const WALK = { from: [41, -160.9], stops: [[41, -160.9], [-3, -160.8], [-44, -160.9]], lamp: [-52, -163.5], speed: 2.3 };
export const scoreLine = (n) => (n >= 3 ? 'Three out of three' : n === 2 ? 'Two out of three' : n === 1 ? 'One out of three' : 'None. Magnificent');

// ---------------------------------------------------------------- the book that wants to float off
// While you hold it, it gets lighter and lighter (you with it: long soft jumps) until it slips out of your hands and rises; a landing
// pulls it down again. Loose, it drifts slowly toward the library, never higher than a jump can reach.
export const BOOK = { rise: 7.5, ride: 3.2, settle: 0.62, hardSettle: 1, floatMin: 1.35, floatMax: 2.75, climb: 0.36, drift: 0.55, reach: 1.15, hand: 1.55, up: 0.75, light: 0.52, gap: 0.55 };
export class Book {
  constructor(x, z) { this.x = x; this.z = z; this.y = BOOK.floatMin; this.held = false; this.lift = 0; this.t = 0; this.loose = 0; this.catches = 0; this.slips = 0; }
  get gravity() { return this.held ? 1 - BOOK.light * sm(this.lift) : 1; }             // how much of your own weight is left
  // P: the feet { x, y, z }. riding: wheels or a board (no landings to pull it down: it gets away sooner). Returns 'slip', 'catch' or null.
  step(dt, P, riding, tx, tz) {
    this.t += dt;
    if (this.held) {
      this.x = P.x; this.y = P.y + BOOK.hand; this.z = P.z; this.lift += dt / (riding ? BOOK.ride : BOOK.rise);
      if (this.lift >= 1) { this.held = false; this.lift = 0; this.loose = 0; this.slips++; return 'slip'; }
      return null;
    }
    this.loose += dt;
    this.y += (Math.min(BOOK.floatMax, Math.max(this.y, BOOK.floatMin) + BOOK.climb * dt) - this.y);
    if (this.y > BOOK.floatMax) this.y = Math.max(BOOK.floatMax, this.y - dt * 1.5);   // (it slipped from someone on a roof: it comes down to you)
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d > 4 && this.slips) { this.x += dx / d * BOOK.drift * dt; this.z += dz / d * BOOK.drift * dt; }
    return this.loose > BOOK.gap && this.near(P) ? this.take() : null;
  }
  // within reach of a hand held up
  near(P) { const top = P.y + BOOK.hand + BOOK.up; return Math.hypot(P.x - this.x, P.z - this.z) < BOOK.reach && this.y < top + 0.1 && this.y > P.y - 0.4; }
  take() { this.held = true; this.lift = 0; this.catches++; return 'catch'; }
  // you came down on your feet
  land(stomp) { if (this.held) this.lift = Math.max(0, this.lift - (stomp ? BOOK.hardSettle : BOOK.settle)); }
}
// Two cents a day since a spring day in 1912, as a careful librarian would count it.
export const DUE = [1912, 5, 4], RATE = 2;
export const daysLate = (now) => Math.max(0, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(DUE[0], DUE[1] - 1, DUE[2])) / 864e5));
export const fine = (now) => { const c = daysLate(now) * RATE; return '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0'); };

// ---------------------------------------------------------------- the Boneyard Regatta
// A race in the creek's own measure: s along it (metres from the start line), u across it (-1 the south edge, 1 the north, yours).
// The middle runs fastest, the edges drag, a breeze leans on every duck toward the north bank, and where the creek bends an eddy
// holds whoever drifts into it. A splash from the bank throws a wave away from you: from behind it is a shove along.
export const RACE = { len: 86, v: 1.4, edge: 0.5, breeze: 0.085, eddy: 0.35, eddyDrag: 0.62, splash: 0.75, push: 1.6, side: 1.05, drag: 0.55, reach: 15, pace: [0.93, 0.89, 0.85], start: 4 };
export const EDDIES = [[22, 7, 1], [40, 7, -1], [58, 8, 1], [73, 6, -1]];   // [s, how long, side]
export const RIVALS = ['Gerald', 'Soap', 'Lieutenant Squeak'];
const flow = (s, u) => { let v = RACE.v * (1 - RACE.edge * u * u), pull = 0; for (const [e, r, side] of EDDIES) { const k = 1 - Math.abs(s - e) / r; if (k <= 0) continue; const in1 = clamp(u * side * 1.6 - 0.15, 0, 1); pull += side * RACE.eddy * sm(k) * clamp(u * side + 0.8, 0, 1); v *= 1 - RACE.eddyDrag * sm(k) * in1; } return [v, pull]; };
export class Regatta {
  constructor(seed = Math.random()) {
    this.t = 0; this.cool = 0; this.over = false; this.order = [];
    this.ducks = [0, 1, 2, 3].map(i => ({ i, s: 0, u: [0.35, -0.45, 0, -0.1][i], vs: 0, vu: 0, done: 0, wob: seed * 10 + i * 2.1, pace: i ? RACE.pace[i - 1] : 1 }));
  }
  get mine() { return this.ducks[0]; }
  place(i = 0) { const d = this.ducks[i]; if (d.done) return d.done; let n = 1; for (const o of this.ducks) if (o !== d && (o.done || o.s > d.s)) n++; return n; }
  // a splash by the bank. ds: how far along the creek you stand from your duck (negative: behind it, upstream), far: metres to it, side: your bank
  splash(ds, far, side = 1) {
    if (this.cool > 0 || this.t < RACE.start || far > RACE.reach || this.mine.done) return false;
    const d = this.mine, k = 1 - 0.35 * clamp((far - 8) / (RACE.reach - 8), 0, 1), a = clamp(-ds / 5, -1, 1);
    d.vs += RACE.push * a * k; d.vu -= side * RACE.side * k * (1 - 0.45 * Math.abs(a)); this.cool = RACE.splash; return true;
  }
  step(dt) {
    this.t += dt; this.cool = Math.max(0, this.cool - dt); if (this.t < RACE.start) return;
    const lead = this.mine.s;
    for (const d of this.ducks) {
      const [v, pull] = flow(d.s, d.u); let vs = v, vu = RACE.breeze + pull;
      if (d.i) {   // the others: a steady hand on the bank somewhere, a little slower when far ahead of you and quicker when left behind
        vu = (Math.sin(d.wob + d.s * 0.11) * 0.5 - d.u) * 0.6; vs = RACE.v * d.pace * (1 - 0.16 * d.u * d.u) * (1 + 0.05 * Math.sin(this.t * 0.6 + d.wob)) * (1 + clamp((lead - d.s) * 0.012, -0.1, 0.05));
      }
      const e = Math.exp(-RACE.drag * dt); d.vs *= e; d.vu *= Math.exp(-1.6 * dt);
      d.s += (vs + d.vs) * dt; d.u += (vu + d.vu) * dt;
      if (d.u > 0.92) { d.u = 0.92; d.vu = Math.min(0, d.vu); } if (d.u < -0.92) { d.u = -0.92; d.vu = Math.max(0, d.vu); }
      if (!d.done && d.s >= RACE.len) { this.order.push(d.i); d.done = this.order.length; }
    }
    // rubber meets rubber
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { const A = this.ducks[a], B = this.ducks[b], ds = B.s - A.s, du = (B.u - A.u) * 2.6, l = Math.hypot(ds, du); if (l > 0.01 && l < 0.7) { const f = (0.7 - l) * 0.5; A.s -= ds / l * f; B.s += ds / l * f; A.u -= du / l * f / 2.6; B.u += du / l * f / 2.6; } }
    if (this.mine.done) this.over = true;
  }
  get won() { return this.mine.done === 1; }
}
