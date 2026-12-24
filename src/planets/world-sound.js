// What you hear in the big worlds (their music: src/audio/worlds.js). One short method for each thing that happens, to be
// called when it happens; wind, rail, gear, snowRoll, ice and sled go on: call them every frame while they last, and
// they fade out by themselves 0.2 s after the last call.
//
// Notes are taken from the key the music is in (note), on the recorded instruments when they are here, so a chain of
// leaves or a row of plates always fits. Everything goes through the game's mixer (its volume, its limiter, Sound off),
// and what matters most (a piece of glass, the king down, a new world) asks the music to step back (Music.stinger).
// Levels were set by measuring: npm run sound.
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), rnd = Math.random, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const PENTA = [0, 2, 4, 7, 9], step = (i) => PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
const HOLD = 0.2;   // seconds a sound that goes on lasts after the last call

// how much louder (dB) each one is than it was first made, so that it is heard over the music as it should be: WANT in
// tools/sound-check.mjs says how loud that is, and `node tools/sound-check.mjs --level` works these out
export const LEVEL = { leaf: 6.9, checkpoint: 3.4, buy: 6.1, denied: 12, trailStart: 3.9, trailNote: 5.9, trailTick: 9.7, trailWin: 3.7, trailLose: 2.3, plate: 3.5, launch: -1.1, whoosh: 2.8, bounce: 7.4, vine: -3, pop: -1, gooseHonk: 0.2, gooseHit: -4.3, crumble: 0.9, splash: -3.6, bell: 9.9, tick: 6.9, kingLaugh: 10.5, kingHit: 1.9, kingDown: 0.6, snowBreak: -0.5, wind: 3.2, rail: 5.1, gear: 2.5, snowRoll: 2.3, ice: 0.5, sled: -2.5, burst: 6.5, flap: -0.7, ivy: 12.4, change: 9, swim: 0.4 };

export class WorldSound {
  constructor(sfx) {
    this.s = sfx; this.on = {}; this.outs = {}; this.railed = false; this.now = ''; this.k = 1;
    for (const n of Object.getOwnPropertyNames(WorldSound.prototype)) if (n in LEVEL) { const f = this[n], k = Math.pow(10, LEVEL[n] / 20); this[n] = (...a) => { const o = [this.now, this.k]; this.now = n; this.k = k; try { f.apply(this, a); } finally { [this.now, this.k] = o; } }; }
  }
  get c() { return this.s.ctx; }                           // null while there is no sound: every method is then silent
  get music() { return this.s.fun && this.s.fun.g.music; }
  get key() { const t = this.music && this.music.track; return 60 + (((t ? t.key : 62) % 12) + 12) % 12; }   // the key note of the music, 60..71
  // a note of the orchestra, at once or `when` seconds from now
  note(i, m, v = 0.8, dur = 0.5, when = 0) {
    const c = this.c, M = this.music; if (!c) return; if (!M || !M.ready) { this.tone(hz(m || 60), when, Math.max(0.12, dur), 'triangle', 0.07 * v, 0.003); return; }
    let o = this.outs[this.now]; if (!o || o.context !== c) { o = this.outs[this.now] = c.createGain(); o.gain.value = 4 * this.k; o.connect(this.s.a.mix.ui); }
    M.play(i, o, c.currentTime + 0.004 + when, m, v, dur, M.real());
  }
  hit(name, lufs, o) { return !!this.c && this.s.a.bank.hit(name, this.s.a.mix[(o && o.bus) || 'move'], lufs + 20 * Math.log10(this.k), o); }
  tone(f, when, dur, type, gain, ...more) { this.s.tone(f, when, dur, type, gain * this.k, ...more); }
  noise(when, dur, a, b, gain, ...more) { this.s.noise(when, dur, a, b, gain * this.k, ...more); }

  // ------------------------------------------------------------------ things to find
  leaf(n = 0) { const m = this.key + 12 + step(Math.min(11, n)); this.note('vibe', m, 0.75, 0.35); this.note('glock', m + 12, 0.5, 0.3, 0.02); }
  piece() { this.sting('piece'); }
  checkpoint() { const k = this.key; this.note('vibe', k + 7, 0.8, 0.4); this.note('vibe', k + 12, 0.9, 0.8, 0.12); this.note('glock', k + 24, 0.45, 0.8, 0.12); this.hit('flap', -30, { when: 0.02 }); }
  buy() { const k = this.key; for (let i = 0; i < 5; i++) this.note('glock', k + 24 + step(4 - i), 0.5, 0.2, i * 0.045); this.note('vibe', k + 12, 0.8, 0.8, 0.27); this.note('vibe', k + 19, 0.8, 0.8, 0.27); this.note('glock', k + 31, 0.7, 0.9, 0.3); }
  denied() { const k = this.key; this.tone(hz(k - 12), 0, 0.14, 'triangle', 0.16, 0.003, null, hz(k - 13)); this.tone(hz(k - 15), 0.13, 0.24, 'triangle', 0.16, 0.003, null, hz(k - 17)); this.noise(0, 0.05, 700, 300, 0.1, 'lowpass'); }
  open() { this.sting('world'); }

  // ------------------------------------------------------------------ leaf trails against the clock, plates
  trailStart() { const k = this.key; [0, 1, 2, 4].forEach((i, j) => this.note('harp', k + 7 + step(i), 0.8, 0.3, j * 0.06)); this.note('glock', k + 24, 0.6, 0.8, 0.26); this.noise(0, 0.4, 900, 3600, 0.05, 'bandpass', 0.8); }
  // the i-th (from 0) of n: the row climbs and its last leaf is always the key note
  trailNote(i, n) { const m = this.key + 24 + step(Math.max(-9, i - (n - 1)) + (n > 6 ? 0 : 0)); this.note('harp', m - 12, 0.7, 0.4); this.note('glock', m, 0.6, 0.35); if (i >= n - 1) this.note('glock', m + 7, 0.5, 0.8, 0.05); }
  trailTick(left = 9) { const hot = left <= 3; this.wood(hot); if (hot) this.tone(hz(this.key + 24), 0, 0.07, 'square', 0.02, 0.002); }
  trailWin() { const k = this.key; [0, 4, 7, 12].forEach((x, i) => { this.note('harp', k + x, 0.8, 0.5, i * 0.06); this.note('tpt', k + x, 0.5, i > 2 ? 0.7 : 0.08, i * 0.07); }); this.note('horn', k + 4 - 12, 0.6, 0.7, 0.2); this.note('glock', k + 24, 0.7, 1, 0.24); this.note('glock', k + 28, 0.6, 1, 0.3); }
  trailLose() { const k = this.key; this.note('pizz', k + 7, 0.9, 0.25); this.note('pizz', k + 3, 0.9, 0.25, 0.15); this.note('pizz', k, 1, 0.5, 0.34); this.tone(hz(k), 0.34, 0.4, 'triangle', 0.05, 0.004, null, hz(k - 2)); }
  plate(i = 0, n = 4) { const k = this.key, C = [0, 4, 7, 12, 16, 19, 24, 28]; this.tone(95, 0, 0.26, 'sine', 0.26, 0.002, null, 48); this.hit('hall', -26, { rate: 0.7 }); this.note('vibe', k + C[i % 8], 0.9, 0.8, 0.03); if (i >= n - 1) [4, 7, 12, 16].forEach((x, j) => this.note('glock', k + 12 + x, 0.6, 1, 0.12 + j * 0.05)); }

  // ------------------------------------------------------------------ being thrown, blown and swung
  launch(power = 1) {
    const p = clamp(power, 0, 1); this.tone(140 + 40 * p, 0, 0.35 + 0.25 * p, 'triangle', 0.16, 0.003, null, 420 + 500 * p); this.tone(80, 0, 0.3, 'sine', 0.25 + 0.1 * p, 0.002, null, 40);
    if (!this.hit('whoosh', -25 + 4 * p, { rate: 1.0 - 0.3 * p })) this.noise(0, 0.6, 500, 2600, 0.14, 'bandpass', 1); this.hit('flap', -28 + 2 * p, { when: 0.05 });
  }
  whoosh(on = true) { if (!this.hit('whoosh', -26, { rate: on ? 0.85 : 0.6 })) this.noise(0, 0.5, on ? 500 : 1800, on ? 2200 : 400, 0.12, 'bandpass', 0.9); if (on) this.noise(0.05, 0.9, 500, 1700, 0.05, 'bandpass', 0.7); }
  bounce(k = 0.5) { const m = this.key + step(Math.round(clamp(k, 0, 1) * 5)); this.tone(hz(m - 12), 0, 0.22, 'triangle', 0.17, 0.002, null, hz(m + 3)); this.tone(hz(m), 0.03, 0.2, 'sine', 0.1, 0.004, null, hz(m + 7)); this.noise(0, 0.06, 900, 400, 0.12, 'lowpass'); this.hit('land', -31, { rate: 1.3 }); }
  // wood and rope under load, once at each end of a swing: 0 a small one, 1 a long groan
  vine(creak = 0.5) {
    const k = clamp(creak, 0, 1); if (this.hit('creak', -26 + 7 * k, { rate: 0.95 - 0.3 * k })) { this.hit('cloth', -33 + 5 * k, { dur: 0.35 }); return; }
    const n = 7 + Math.round(12 * k); let t = 0;
    for (let i = 0; i < n; i++) { const u = i / n, f = (520 + 420 * Math.sin(u * 3)) * (1.1 - 0.35 * k); this.noise(t, 0.035, f, f * 0.8, 0.16 + 0.14 * k * Math.sin(u * Math.PI), 'bandpass', 9); this.tone(f * 0.5, t, 0.03, 'triangle', 0.03 + 0.02 * k, 0.002); t += 0.018 + 0.03 * (1 - Math.sin(u * Math.PI)) + rnd() * 0.006; }
    this.hit('cloth', -34 + 5 * k, { dur: 0.3 });
  }

  // ------------------------------------------------------------------ the corn
  // a cork out of its bottle, small and quick, and the soft puff of what it turned into
  // through a heap of dry leaves
  heap() { this.noise(0, 0.2, 5200, 2100, 0.2, 'bandpass', 0.6); this.noise(0.05, 0.34, 3400, 1200, 0.13, 'bandpass', 0.5); this.noise(0.16, 0.3, 6200, 3000, 0.05, 'highpass', 0.5); }
  // out of the leaves: a rush upwards, and a note that is higher each time in a row
  burst(n = 0) { const m = this.key + step([0, 2, 4, 7][n] || 0); this.noise(0, 0.22, 900, 5200, 0.26, 'bandpass', 0.7); this.noise(0.06, 0.5, 5200, 2300, 0.13 + 0.03 * n, 'bandpass', 0.5); this.tone(hz(m - 12), 0, 0.2, 'triangle', 0.13, 0.002, null, hz(m)); this.note('harp', m + 12, 0.8, 0.4, 0.02); this.note('glock', m + 24, 0.45, 0.4, 0.05); if (n > 1) { this.note('harp', m + 16, 0.7, 0.4, 0.07); this.note('harp', m + 19, 0.7, 0.5, 0.12); this.noise(0.02, 0.7, 600, 2600, 0.12, 'bandpass', 0.8); } }
  flap() { if (!this.hit('flap', -24, { rate: 1.1, vary: 0.1 })) this.noise(0, 0.12, 700, 2400, 0.2, 'bandpass', 0.9); this.noise(0.03, 0.22, 1200, 3200, 0.07, 'bandpass', 0.7); }
  ivy() { for (let i = 0; i < 3; i++) this.noise(i * 0.045, 0.09, 3800 - i * 500, 1700, 0.17 - 0.03 * i, 'bandpass', 0.8); this.tone(210, 0, 0.08, 'triangle', 0.1, 0.002, null, 120); }
  // a student goes in, a squirrel comes out
  change() { const k = this.key; [0, 4, 7, 11, 14, 19].forEach((x, i) => this.note('glock', k + 12 + x, 0.55, 0.35, i * 0.045)); this.note('vibe', k + 24, 0.8, 0.9, 0.28); this.honk(0.3, 880, 0.08, 0.35); this.honk(0.42, 1050, 0.1, 0.35); }
  pop() { const f = 520 + rnd() * 260; if (!this.hit('cork', -21, { rate: 1.9, vary: 0.35 })) this.tone(f, 0, 0.09, 'sine', 0.24, 0.001, null, f * 2.4); this.noise(0, 0.03, 3200, 1500, 0.3, 'bandpass', 0.7); this.tone(f, 0.01, 0.07, 'sine', 0.1, 0.002, null, f * 2.2); this.noise(0.02, 0.16, 2400, 700, 0.1, 'bandpass', 0.6); }
  gooseHonk() { if (this.hit('goose', -20, { bus: 'world', vary: 0.12 })) { this.hit('goose', -23, { bus: 'world', rate: 1.08, vary: 0.08, when: 0.42 }); return; } this.honk(0, 330, 0.2, 1); this.honk(0.24, 300, 0.26, 0.85); }
  gooseHit() {
    if (this.hit('goose', -18, { bus: 'world', rate: 1.45, dur: 0.16 })) this.hit('goose', -20, { bus: 'world', rate: 1.7, dur: 0.14, when: 0.19 }); else { this.honk(0, 520, 0.16, 1, 760); this.honk(0.15, 610, 0.1, 0.7, 480); }
    for (let i = 0; i < 4; i++) this.hit('flap', -25 - i * 1.5, { rate: 1.3 + 0.1 * i, when: 0.05 + i * 0.075 });
  }
  // one nasal note: a reed with two throats
  honk(when, f, dur, k = 1, to = f * 0.86) {
    const c = this.c; if (!c) return; k *= this.k; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(), N = [g]; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + dur * 0.25); o.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * k, t + 0.018); g.gain.setValueAtTime(0.45 * k, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04); g.connect(this.s.a.mix.world);
    for (const [ff, q, a] of [[950, 5, 1], [1900, 7, 0.6], [2900, 6, 0.25]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; h.gain.value = a; o.connect(b); b.connect(h); h.connect(g); N.push(b, h); }
    o.start(t); o.stop(t + dur + 0.06); o.onended = () => { o.disconnect(); for (const n of N) n.disconnect(); };
  }

  // ------------------------------------------------------------------ stone, water
  crumble() { for (let i = 0; i < 9; i++) { const t = i * 0.055 + rnd() * 0.05, f = 260 + rnd() * 700; this.noise(t, 0.07 + rnd() * 0.08, f, f * 0.5, 0.26 * (1 - i * 0.07), 'bandpass', 1.2); if (i % 2 === 0) this.hit('street', -27 - i * 0.6, { rate: 0.55 + rnd() * 0.25, when: t }); } this.tone(70, 0, 0.5, 'sine', 0.16, 0.01, null, 38); }
  splash() { if (this.hit('splash', -19, { bus: 'world', rate: 0.85 })) this.hit('splash', -25, { bus: 'world', rate: 1.2, when: 0.13 }); else this.noise(0, 0.5, 2600, 500, 0.3, 'bandpass', 0.6); this.noise(0.03, 0.8, 5200, 1800, 0.1, 'bandpass', 0.6); this.tone(130, 0, 0.16, 'sine', 0.18, 0.003, null, 60); for (let i = 0; i < 6; i++) { const f = 500 + rnd() * 900; this.tone(f, 0.12 + i * 0.06 + rnd() * 0.04, 0.07, 'sine', 0.05, 0.004, null, f * 1.7); } }

  // ------------------------------------------------------------------ the clockwork
  bell(midi = 72) { if (!this.c) return; if (this.s.a.bank.has('worlds')) this.note('tub', midi, 1, 2.2); else this.s.a.bell(hz(midi), 0.28 * this.k); }
  tick(strong) { this.wood(strong); }
  wood(strong) { if (this.c && this.s.a.bank.has('worlds')) this.note(strong ? 'blockA' : 'blockB', 0, strong ? 1.1 : 0.8, 0.1); else { this.tone(strong ? 1250 : 940, 0, 0.05, 'sine', strong ? 0.16 : 0.1, 0.001, null, strong ? 900 : 700); this.noise(0, 0.02, 2600, 2000, strong ? 0.12 : 0.07); } }

  // ------------------------------------------------------------------ the king
  // a squirrel's chatter that turns into a laugh: kuk-kuk-kuk, up and down again
  kingLaugh() {
    let t = 0; const L = [0, 2, 4, 5, 4, 5, 7, 5, 3, 1, -1, -3];
    L.forEach((x, i) => { const f = 620 * Math.pow(2, x / 12) * (1 + (rnd() - 0.5) * 0.04), d = 0.055 + (i > 7 ? 0.02 * (i - 7) : 0); this.honk(t, f, d, 0.5, f * 0.72); this.noise(t, 0.022, 3400, 2300, 0.13, 'bandpass', 1.6); this.tone(f * 2, t, d, 'triangle', 0.05, 0.003, null, f * 1.3); t += d + 0.035 + (i === 3 || i === 7 ? 0.05 : 0); });
  }
  kingHit(n = 1) { const m = this.key + 12 + 3 * Math.min(4, n - 1); this.tone(190, 0, 0.18, 'triangle', 0.3, 0.002, null, 70); this.hit('land', -20, { rate: 0.8 }); this.tone(hz(m + 12), 0.05, 0.3, 'triangle', 0.13, 0.004, null, hz(m + 24)); this.honk(0.06, 700, 0.14, 0.45, 1050); for (const x of [0, 7, 12]) this.note('horn', m - 24 + x, 0.9, 0.22); this.note('timp', 42 + (this.key + 6) % 12, 1, 0.5); }
  kingDown() { for (let i = 0; i < 3; i++) this.honk(i * 0.11, 760 - i * 130, 0.1, 0.45); this.tone(1500, 0.3, 0.75, 'triangle', 0.09, 0.01, null, 190); this.tone(95, 1.05, 0.5, 'sine', 0.4, 0.002, null, 36); this.hit('land', -17, { rate: 0.55, when: 1.05 }); this.hit('bump', -22, { rate: 0.6, when: 1.07 }); this.sting('king'); }

  // ------------------------------------------------------------------ snow
  snowBreak() { this.noise(0, 0.28, 1500, 350, 0.4, 'lowpass'); this.noise(0.02, 0.4, 5200, 2400, 0.12, 'highpass'); this.tone(120, 0, 0.18, 'sine', 0.24, 0.002, null, 50); for (let i = 0; i < 4; i++) this.hit('snow', -24 - i * 2, { rate: 0.7 + rnd() * 0.4, when: i * 0.06 }); }

  // ------------------------------------------------------------------ what goes on
  // k 0 a breeze, 1 a column of wind that lifts you
  wind(k = 0) { this.go('wind', 'world', 0.08 + 0.105 * clamp(k, 0, 1), (c, h) => { h.f = this.band(c, h, 'noise', 'bandpass', 0.7); h.w = this.band(c, h, 'noise', 'bandpass', 14, 0.35); }, (t, h) => { this.to(h.f.frequency, 260 + 700 * k, t); this.to(h.w.frequency, 520 + 620 * k + 60 * Math.sin(t * 1.7), t); }, k > 0.01); }
  // a rail under your feet, faster and higher with speed (m/s); rail(false) lets go
  rail(on, speed = 0) {
    if (on && !this.railed) { this.tone(1900, 0, 0.12, 'triangle', 0.09, 0.001, null, 1500); this.noise(0, 0.06, 4200, 3000, 0.16); } else if (!on && this.railed) this.whoosh(true); this.railed = !!on; const v = clamp(speed / 22, 0, 1);
    this.go('rail', 'move', 0.07 + 0.14 * v, (c, h) => { h.a = this.band(c, h, 'noise', 'bandpass', 9, 1.6); h.b = this.band(c, h, 'noise', 'bandpass', 11, 1.1); h.r = this.band(c, h, 'crunch', 'bandpass', 1.2, 0.8); }, (t, h) => { this.to(h.a.frequency, 900 + 900 * v, t); this.to(h.b.frequency, 2350 + 2200 * v, t); this.to(h.r.frequency, 1500 + 1500 * v, t); this.to(h.src[2].playbackRate, 0.8 + 1.6 * v, t); }, on);
  }
  // cog wheels turning, 0 slow and heavy, 1 fast
  gear(k = 0.5) { const v = clamp(k, 0, 1); this.go('gear', 'world', 0.16 + 0.14 * v, (c, h) => { h.a = this.band(c, h, 'cog', 'lowpass', 0.6, 1); }, (t, h) => { this.to(h.src[0].playbackRate, 0.5 + 1.1 * v, t); this.to(h.a.frequency, 1500 + 2600 * v, t); }, k > 0); }
  // a snowball: size 0..1 (deeper), speed m/s
  snowRoll(size = 0.3, speed = 3) { const v = clamp(speed / 9, 0, 1), z = clamp(size, 0, 1); this.go('roll', 'move', (0.3 + 0.35 * z) * Math.sqrt(v), (c, h) => { h.a = this.band(c, h, 'crunch', 'lowpass', 0.5, 1); h.b = this.band(c, h, 'noise', 'lowpass', 0.6, 0.35); }, (t, h) => { this.to(h.src[0].playbackRate, (0.6 + 1.1 * v) * (1.2 - 0.6 * z), t); this.to(h.a.frequency, 3800 - 2500 * z, t); this.to(h.b.frequency, 420 - 260 * z, t); }, speed > 0.2); }
  // under the leaves: they rustle all round you, quicker and brighter the quicker you are
  swim(speed = 8) { const v = clamp(speed / 11.5, 0, 1); this.go('swim', 'move', 0.05 + 0.17 * v, (c, h) => { h.a = this.band(c, h, 'crunch', 'bandpass', 0.5, 1); h.b = this.band(c, h, 'noise', 'bandpass', 0.8, 0.5); }, (t, h) => { this.to(h.src[0].playbackRate, 0.9 + 0.7 * v, t); this.to(h.a.frequency, 2600 + 1700 * v, t); this.to(h.b.frequency, 3400 + 1500 * v + 700 * Math.sin(t * 9), t); }, speed > 0.8); }
  ice(speed = 5) { const v = clamp(speed / 16, 0, 1); this.go('ice', 'move', 0.05 + 0.15 * v, (c, h) => { h.a = this.band(c, h, 'noise', 'bandpass', 2.2, 1); h.b = this.band(c, h, 'crunch', 'highpass', 0.7, 0.35); }, (t, h) => { this.to(h.a.frequency, 2300 + 2300 * v + 300 * Math.sin(t * 5.1), t); this.to(h.b.frequency, 3500, t); this.to(h.src[1].playbackRate, 1 + v, t); }, speed > 0.5); }
  sled(speed = 8) { const v = clamp(speed / 24, 0, 1); this.go('sled', 'move', 0.1 + 0.25 * v, (c, h) => { h.a = this.band(c, h, 'noise', 'bandpass', 0.7, 1); h.b = this.band(c, h, 'crunch', 'lowpass', 0.6, 0.9); }, (t, h) => { this.to(h.a.frequency, 600 + 1500 * v, t); this.to(h.b.frequency, 500 + 900 * v, t); this.to(h.src[1].playbackRate, 0.4 + 0.9 * v, t); }, speed > 0.5); }

  // ------------------------------------------------------------------ how it is done
  sting(kind) { const M = this.music; if (this.c && M) M.stinger(kind); }
  to(p, v, t) { p.setTargetAtTime(v, t, 0.06); }
  // one layer of a sound that goes on: a looped texture through a filter
  band(c, h, tex, type, q, gain = 1) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.tex(c, tex); s.loop = true; f.type = type; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(h.g); s.start(c.currentTime, rnd() * s.buffer.duration * 0.9); h.src.push(s); h.n.push(s, f, g); return f; }
  // Keeps a sound going at `gain` for HOLD seconds more. Its end is always already written into the audio clock (it fades,
  // then its sources stop), and every call moves that end on: nothing has to be told to stop, not even when the game freezes.
  go(name, bus, gain, make, set, on = true) {
    const c = this.c; let h = this.on[name]; if (!c) return; const t = c.currentTime; if (h && (h.dead || h.c !== c || t > h.end - 0.05)) h = null; if (!on) return;
    if (!h) { h = this.on[name] = { c, src: [], n: [], g: c.createGain(), dead: false, at: -1, end: 0 }; h.g.gain.value = 0; h.g.connect(this.s.a.mix[bus]); h.n.push(h.g); make(c, h); h.src[0].onended = () => { h.dead = true; for (const n of h.n) n.disconnect(); }; }
    if (t - h.at < 0.03) return; h.at = t; h.end = t + HOLD + 0.6; const G = h.g.gain; G.cancelScheduledValues(t); G.setTargetAtTime(gain * this.k, t, 0.05); G.setTargetAtTime(0, t + HOLD, 0.07); set(t, h); for (const s of h.src) s.stop(h.end);
  }
  // textures, made the first time: plain noise; crunch (grains, for snow and grit); cog (a wheel's teeth, no two quite alike)
  tex(c, name) {
    const B = this.bufs || (this.bufs = {}); if (B[name]) return B[name]; const sr = 24000, sec = name === 'cog' ? 2 : 2.4, n = sr * sec, b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    if (name === 'noise') for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    else if (name === 'crunch') for (let g = 0; g < 300; g++) { const at = (rnd() * n) | 0, len = 60 + ((rnd() * 500) | 0), a = 0.2 + 0.8 * rnd() ** 2; let y = 0; for (let i = 0; i < len; i++) { y += 0.5 * (rnd() * 2 - 1 - y); d[(at + i) % n] += a * y * Math.exp(-4 * i / len) * 1.6; } }
    else for (let k = 0; k < 16; k++) { const at = Math.floor((k + (rnd() - 0.5) * 0.06 + 1) * n / 16), a = k % 4 ? 0.55 + 0.2 * rnd() : 1, f = k % 2 ? 610 : 480; for (let i = 0; i < 2600; i++) { const u = i / sr; d[(at + i) % n] += a * (Math.sin(6.283 * f * u) * Math.exp(-u * 70) * 0.7 + (rnd() * 2 - 1) * Math.exp(-u * 260) * 0.7 + Math.sin(6.283 * 118 * u) * Math.exp(-u * 32) * 0.6); } }
    return (B[name] = b);
  }
}
