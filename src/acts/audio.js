// The game's sound engine: starts Web Audio, owns the mixer (src/audio/mixer.js), the recordings (bank.js) and the
// director that plays what is really happening (foley.js), and keeps a small synth: church-bell chimes, crunches,
// chirps, and a stand-in for every recording until it has arrived.
import { Mixer } from '../audio/mixer.js';
import { Bank, Loop } from '../audio/bank.js';
import { BANK } from '../audio/bank-data.js';
import { Foley } from '../audio/foley.js';

export class Audio {
  constructor() {
    this.volume = +(localStorage.getItem('uiuc.vol') ?? 0.7);
    this.ctx = null; this.foley = new Foley(this);
    this.muted = localStorage.getItem('uiuc.mute') === '1';   // Settings > Audio > Sound: Off
    // Phones only let a page start sound inside a tap, and iOS counts the END of a tap (touchend/click), not
    // pointerdown. So every gesture tries until the context is really running (also after the phone suspends or
    // interrupts it when the page goes to the background).
    const unlock = () => this.unlock();
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, unlock, { capture: true, passive: true });
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
      if (this.keepAlive) { if (document.hidden || this.muted) this.keepAlive.pause(); else this.keepAlive.play().catch(() => {}); }
    });
  }
  unlock() {
    if (this.muted) return;
    const c = this.ensure(); if (!c) return;
    if (c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!this.primed || c.state !== 'running') {        // a silent buffer started inside the gesture: the reliable iOS unlock
      this.primed = true;
      const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0);
    }
    // iOS mutes Web Audio with the ringer switch unless the page plays as media. iOS 17+: audioSession (set in
    // ensure). Belt and braces on every iOS version: a silent looping <audio> element, started inside the tap, also
    // switches the page to media playback (audioSession alone did not always take on some phones).
    if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document && !this.keepAlive) {
      const a = this.keepAlive = document.createElement('audio');
      a.src = silentWav(); a.loop = true; a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.preload = 'auto';
    }
    if (this.keepAlive && this.keepAlive.paused && !document.hidden) this.keepAlive.play().catch(() => {});
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this.muted) {   // 'suspended', or Safari's 'interrupted'
      const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); } return this.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = this.muted ? 'ambient' : 'playback'; } catch { /* older iOS */ }
    this.ctx = new AC();
    if (this.muted && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    this.open(this.ctx);
    return this.ctx;
  }
  // the graph on a context (the page's own, or an offline one in tools/sound-check.mjs)
  open(c, bank = {}) {
    this.ctx = c; this.mix = new Mixer(c, this.volume); this.master = this.mix.fx;
    this.bank = new Bank(c, bank);
    // a shared reverb-ish delay for the bells (open campus air)
    this.verb = this.ctx.createConvolver(); this.verb.buffer = this.impulse(2.8); const vg = this.ctx.createGain(); vg.gain.value = 0.35;
    this.verb.connect(vg); vg.connect(this.master);
  }
  // every frame: hear what goes on; the recordings come one pack at a time once the game is being played (on a laptop
  // the orchestra already behind the title, for its theme)
  update(dt, game) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const play = game.state === 'play', W = (game.weather && game.weather.cur) || {}, B = this.bank, title = game.state === 'title' && window.__ready && !B.phone;
    if (play || title) this.ran = (this.ran || 0) + dt;
    const Mu = game.music, score = Mu && !Mu.off && Mu.volume > 0 ? ['orch', 'keys'] : [];   // (no music wanted: not fetched)
    const up = Mu && Mu.world ? ['move', ...score, ...(BANK.worlds ? ['worlds'] : []), ...(Mu.world === 'winter' ? ['wet'] : [])] : null;   // in a big world: its own instruments
    if (!up && B.phone && B.has('worlds') && !Mu.tracks.some((t) => t.world)) B.drop('worlds');
    if (!B.busy && (this.ran > 1.5 || up)) for (const p of up || (play ? ['move', ...score, 'world', ...(W.rain > 0.02 || W.snow > 0.02 || this.foley.wantWet ? ['wet'] : [])] : score)) if (!B.state[p]) { B.want(p); break; }
    this.foley.read(game, dt); this.foley.update(dt);
  }
  // Sound off: the whole audio engine (effects, music, ambience) is suspended, which also saves battery and, on
  // phones, hands the speaker back to other apps. Remembered on this device.
  setMuted(m) {
    this.muted = !!m; localStorage.setItem('uiuc.mute', m ? '1' : '0');
    try { if (navigator.audioSession) navigator.audioSession.type = m ? 'ambient' : 'playback'; } catch { /* older iOS */ }
    if (m) { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); if (this.keepAlive) this.keepAlive.pause(); }
    else this.unlock();                                  // called from a tap, so it may start sound
  }
  setVolume(v) { this.volume = v; localStorage.setItem('uiuc.vol', v); if (this.master) this.master.gain.value = v; }
  impulse(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); }
    return b;
  }
  // A tuned bell: hum, prime, tierce, quint, nominal and upper partials, each with its own decay.
  bell(freq, gain = 0.5, when = 0) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime + when;
    const P = [[0.5, 0.35, 5.5], [1, 0.5, 3.5], [1.2, 0.3, 2.6], [1.5, 0.18, 2.2], [2, 0.45, 2.0], [2.5, 0.12, 1.3], [3.0, 0.1, 1.0], [4.07, 0.06, 0.7]];
    const out = c.createGain(); out.gain.value = gain; out.connect(this.master); out.connect(this.verb);
    for (const [r, a, d] of P) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * r;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
    }
    // strike transient
    const nb = c.createBuffer(1, 2200, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    const ns = c.createBufferSource(); ns.buffer = nb; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = freq * 3; const ng = c.createGain(); ng.gain.value = 0.25;
    ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(t);
  }
  blip(freq = 880, dur = 0.12, type = 'triangle', gain = 0.15) {
    const c = this.ensure(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chirp() { for (let i = 0; i < 3; i++) setTimeout(() => this.blip(2400 + Math.random() * 600, 0.05, 'sine', 0.06), i * 70); }
  crunch() {
    const c = this.ensure(); if (!c) return; const t = c.currentTime;
    const b = c.createBuffer(1, 4000, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.15) * (1 - i / d.length);
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; const g = c.createGain(); g.gain.value = 0.25;
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
  }
  success() { [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => this.blip(f, 0.18, 'sine', 0.08), i * 90)); setTimeout(() => this.bell(1318.5, 0.12), 300); }
  thud() { this.blip(110, 0.25, 'sine', 0.3); }
  // continuous wind noise; set level 0..1
  wind(level) {
    const c = this.ctx; if (!c) return;
    this.foley.gust = level;
    if (this.bank.has('move')) { if (this.windSrc && !this.windOff) { this.windOff = true; this.windG.gain.setTargetAtTime(0, c.currentTime, 0.4); this.windSrc.stop(c.currentTime + 3); } return; }   // (foley.js has the recorded air)
    if (!this.windSrc && level < 0.01 && !this.windBase) return;
    if (!this.windSrc) {
      const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < n; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = last * 6; }
      this.windSrc = c.createBufferSource(); this.windSrc.buffer = b; this.windSrc.loop = true;
      this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 400;
      this.windG = c.createGain(); this.windG.gain.value = 0;
      this.windSrc.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.mix.world); this.windSrc.start();
    }
    level = Math.max(level, this.windBase || 0); // weather sets a floor under the gusts
    this.windG.gain.setTargetAtTime(level * 0.5, c.currentTime, 0.3);
    this.windF.frequency.setTargetAtTime(300 + level * 900, c.currentTime, 0.3);
  }
  // a footstep: a short filtered noise tap shaped by the surface
  step(kind = 'paved', gain = 1) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime;
    if (this.foley.step(kind, gain)) return;
    if (!this.stepBuf) { const n = Math.floor(c.sampleRate * 0.12); this.stepBuf = c.createBuffer(1, n, c.sampleRate); const d = this.stepBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    const S = { grass: [700, 0.9, 0.05, 'lowpass'], paved: [1500, 1.2, 0.07, 'bandpass'], tunnel: [1250, 1.3, 0.075, 'bandpass'], path: [1300, 1.1, 0.07, 'bandpass'], street: [1100, 1.0, 0.06, 'bandpass'], snow: [2600, 0.7, 0.09, 'highpass'], hall: [1400, 1.1, 0.07, 'bandpass'], wood: [800, 1.1, 0.09, 'bandpass'] }[kind] || [1200, 1, 0.06, 'bandpass'];
    const s = c.createBufferSource(); s.buffer = this.stepBuf; s.playbackRate.value = 0.85 + Math.random() * 0.3 * (kind === 'snow' ? 0.5 : 1);
    const f = c.createBiquadFilter(); f.type = S[3]; f.frequency.value = S[0] * (0.9 + Math.random() * 0.2); f.Q.value = S[1];
    const g = c.createGain(); g.gain.value = S[2] * gain * 1.7;
    s.connect(f); f.connect(g); g.connect(this.mix.move); s.start(t);
    if (kind === 'tunnel') for (const [dt, k] of [[0.085, 0.32], [0.2, 0.14]]) {   // concrete underground: the step comes back off the walls
      const s2 = c.createBufferSource(); s2.buffer = this.stepBuf; s2.playbackRate.value = s.playbackRate.value * 0.92;
      const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = f.frequency.value * 0.7; f2.Q.value = 0.9;
      const g2 = c.createGain(); g2.gain.value = S[2] * gain * k * 1.7; s2.connect(f2); f2.connect(g2); g2.connect(this.mix.move); s2.start(t + dt);
    }
    if (kind === 'snow') { const s2 = c.createBufferSource(); s2.buffer = this.stepBuf; s2.playbackRate.value = 0.5; const g2 = c.createGain(); g2.gain.value = 0.07 * gain; s2.connect(g2); g2.connect(this.mix.move); s2.start(t + 0.03); }
  }
  land() { this.foley.touch(); }          // (foley.js plays it, or the move that ended there, or oldLand)
  oldLand() { this.step('paved', 1.6); this.thump(0.12, 0.12); }
  thump(dur = 0.45, gain = 0.35) {         // a low push under a heavy landing
    const c = this.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.mix.move); o.start(t); o.stop(t + dur + 0.02);
  }
  // a soft UI tick for buttons
  tick() { const c = this.ctx; if (!c || c.state !== 'running') return; this.blip(1500, 0.035, 'sine', 0.04); }
  // a bicycle bell: two quick dings, bright inharmonic partials
  bikeBell(gain = 1) {
    const c = this.ensure(); if (!c) return;
    if (this.bank.hit('bell', gain < 0.99 ? this.mix.world : this.mix.move, -21 + 20 * Math.log10(gain), { vary: 0.02 })) return;
    for (const [when, f0] of [[0, 2680], [0.14, 2680]]) {
      const t = c.currentTime + when, out = c.createGain(); out.gain.value = 0.11 * gain; out.connect(this.master);
      for (const [r, a, d] of [[1, 1, 0.9], [1.51, 0.45, 0.6], [2.43, 0.3, 0.4], [0.5, 0.25, 0.7]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * r;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
      }
    }
  }
  // Hoverboard: a smooth electric hum (two detuned oscillators through a lowpass, with a slow shimmer) plus an air
  // rush, both rising with speed. Call every frame while playing; it powers up/down on its own and goes quiet a few
  // tenths of a second after the calls stop (pause, menus). A whoosh plays when boost kicks in.
  hover(on, sp = 0, boost = false, climb = 0) {
    const c = this.ctx; if (!c || (!on && !this.hvOn)) return;
    if (c.state !== 'running') return;
    const t = c.currentTime;
    if (!this.hvG) {
      this.hvG = c.createGain(); this.hvG.gain.value = 0; this.hvG.connect(this.mix.move);
      this.hvF = c.createBiquadFilter(); this.hvF.type = 'lowpass'; this.hvF.frequency.value = 400; this.hvF.Q.value = 2.5; this.hvF.connect(this.hvG);
      this.hvO = [['sawtooth', 1, 0.5], ['triangle', 2.005, 0.6], ['sine', 3.98, 0.18]].map(([type, r, a]) => {
        const o = c.createOscillator(); o.type = type; o.frequency.value = 30 * r; const g = c.createGain(); g.gain.value = a;
        o.connect(g); g.connect(this.hvF); o.start(); return { o, r };
      });
      // shimmer: a slow wobble on the filter
      const lfo = c.createOscillator(); lfo.frequency.value = 5.3; const lg = c.createGain(); lg.gain.value = 60; lfo.connect(lg); lg.connect(this.hvF.frequency); lfo.start();
      const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const ns = c.createBufferSource(); ns.buffer = b; ns.loop = true;
      this.hvNF = c.createBiquadFilter(); this.hvNF.type = 'bandpass'; this.hvNF.frequency.value = 600; this.hvNF.Q.value = 0.7;
      this.hvNG = c.createGain(); this.hvNG.gain.value = 0;
      ns.connect(this.hvNF); this.hvNF.connect(this.hvNG); this.hvNG.connect(this.hvG); ns.start();
    }
    if (on && !this.hvOn) for (const { o, r } of this.hvO) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(22 * r, t); } // power-up sweep
    const f = on ? 48 + sp * 62 + Math.max(-1, Math.min(1, climb / 6)) * 7 : 18;
    for (const { o, r } of this.hvO) o.frequency.setTargetAtTime(f * r, t, on && !this.hvOn ? 0.35 : 0.12);
    this.hvF.frequency.setTargetAtTime(on ? 320 + sp * 1500 : 200, t, 0.15);
    this.hvNF.frequency.setTargetAtTime(500 + sp * 2600, t, 0.2);
    this.hvNG.gain.setTargetAtTime(on ? 0.15 + sp * 1.1 : 0, t, 0.2);
    const g = this.hvG.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(on ? 0.085 + sp * 0.06 : 0, t, on ? 0.12 : 0.3);
    if (on) g.setTargetAtTime(0, t + 0.3, 0.2); // watchdog: fades out unless the next frame refreshes it
    if (on && boost && !this.hvBoost && sp > 0.25) this.whoosh();
    this.hvBoost = on && boost; this.hvOn = on;
  }
  // a rushing whoosh: swept band of noise and a low push
  whoosh() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime;
    if (this.bank.hit('whoosh', this.mix.move, -22, { rate: 0.62 })) { this.thump(0.5, 0.12); return; }
    const n = Math.floor(c.sampleRate * 0.9), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.45); f.frequency.exponentialRampToValueAtTime(900, t + 0.85);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.88);
    s.connect(f); f.connect(g); g.connect(this.mix.move); s.start(t); s.stop(t + 0.9);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.5);
    const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.12, t + 0.05); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(og); og.connect(this.mix.move); o.start(t); o.stop(t + 0.6);
  }
  // continuous rain hiss; set level 0..1
  rain(level) {
    const c = this.ctx; if (!c) return;
    if (this.bank.has('wet')) {   // the recording: outdoors all of it, indoors the low part through the roof
      const L = this.rainL || (this.rainL = new Loop(this.bank, 'rain', this.mix.world)), In = this.foley.S.inside;
      L.set(level > 0.02 && !this.foley.S.under ? -42 + 15 * Math.pow(level, 0.5) - (In ? 5 : 0) : null, 0.9 + 0.12 * level, In ? 900 : 4000 + 9000 * level, 0, 0.8);
      if (this.rainSrc && !this.rainOff) { this.rainOff = true; this.rainG.gain.setTargetAtTime(0, c.currentTime, 0.8); this.rainSrc.stop(c.currentTime + 5); }
      return;
    }
    if (level < 0.01 && !this.rainSrc) return;
    if (!this.rainSrc) {
      const n = c.sampleRate * 3, b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 0.5); }
      this.rainSrc = c.createBufferSource(); this.rainSrc.buffer = b; this.rainSrc.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
      this.rainF = c.createBiquadFilter(); this.rainF.type = 'lowpass'; this.rainF.frequency.value = 5000;
      this.rainG = c.createGain(); this.rainG.gain.value = 0;
      this.rainSrc.connect(hp); hp.connect(this.rainF); this.rainF.connect(this.rainG); this.rainG.connect(this.mix.world); this.rainSrc.start();
    }
    this.rainG.gain.setTargetAtTime(level * 0.22, c.currentTime, 0.8);
    this.rainF.frequency.setTargetAtTime(2500 + level * 4000, c.currentTime, 0.8);
  }
  // a roll of thunder: low filtered noise with a sharp start and a long tail
  thunder(near = 0.5) {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    const dur = 3 + 3 * (1 - near), n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; const u = i / n; d[i] = last * 9 * Math.pow(1 - u, 1.6) * (0.6 + 0.4 * Math.sin(u * 23 + Math.random() * 0.3)); }
    const s = c.createBufferSource(); s.buffer = b;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120 + near * 260;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 + 0.5 * near, t + 0.05 + 0.3 * (1 - near));
    s.connect(f); f.connect(g); g.connect(this.master); g.connect(this.verb); s.start(t);
  }
}

// half a second of silence as a WAV (8 kHz, 8-bit mono), for the iOS keep-alive element
let silentURL = null;
function silentWav() {
  if (silentURL) return silentURL;
  const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), str = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); b.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); str(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return (silentURL = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })));
}
