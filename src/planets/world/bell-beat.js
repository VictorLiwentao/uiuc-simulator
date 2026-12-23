// The beat as places and times. b: the running count of beats (land.T.beat; a bar has 4, bar lines are at multiples of 4).
// Everything here depends on b alone, so whatever moves with it can never drift from the music.
const PI = Math.PI;
export const mod = (x, m) => ((x % m) + m) % m;
export const E = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// goes one on at every beat, in the first f of it; just before, it pulls back a little (you see it coming)
export const tick = (b, f = 0.42, back = 0.05) => { const i = Math.floor(b), u = b - i, k = E(u / f); return i - 1 + k - back * (1 - k) - (u > 0.55 ? back * Math.sin((u - 0.55) / 0.45 * PI / 2) : 0) + (u > 0.55 ? 0 : 0); };
// 0..1: out from beat `at` for `len` beats in every `per`, moving for f beats at each end
export const gate = (b, per, at, len, f = 0.4) => { const x = mod(b - at, per); return x < f ? E(x / f) : x < len ? 1 : x < len + f ? 1 - E((x - len) / f) : 0; };
// 0..1 in the half beat before `at`
export const warn = (b, per, at, lead = 0.5) => { const x = mod(at - b, per); return x < lead ? 1 - x / lead : 0; };
// how far from the nearest beat, -0.5..0.5 (0.1: 50 ms too late)
export const off = (b) => b - Math.round(b);
export const WINDOW = 0.23;   // (landing or jumping within this much of a beat: in time)
