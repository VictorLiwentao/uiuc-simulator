// Tiny WebAudio synth: church-bell chimes, crunches, chirps, wind. No audio files.
export class Audio {
  constructor() {
    this.volume = +(localStorage.getItem('uiuc.vol') ?? 0.7);
    this.ctx = null;
    const unlock = () => { this.ensure(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
    // a shared reverb-ish delay for the bells (open campus air)
    this.verb = this.ctx.createConvolver(); this.verb.buffer = this.impulse(2.8); const vg = this.ctx.createGain(); vg.gain.value = 0.35;
    this.verb.connect(vg); vg.connect(this.master);
    return this.ctx;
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
  success() { [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => this.blip(f, 0.18, 'sine', 0.1), i * 90)); }
  thud() { this.blip(110, 0.25, 'sine', 0.3); }
  // continuous wind noise; set level 0..1
  wind(level) {
    const c = this.ctx; if (!c) return;
    if (!this.windSrc) {
      const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < n; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = last * 6; }
      this.windSrc = c.createBufferSource(); this.windSrc.buffer = b; this.windSrc.loop = true;
      this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 400;
      this.windG = c.createGain(); this.windG.gain.value = 0;
      this.windSrc.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.master); this.windSrc.start();
    }
    level = Math.max(level, this.windBase || 0); // weather sets a floor under the gusts
    this.windG.gain.setTargetAtTime(level * 0.5, c.currentTime, 0.3);
    this.windF.frequency.setTargetAtTime(300 + level * 900, c.currentTime, 0.3);
  }
  // continuous rain hiss; set level 0..1
  rain(level) {
    const c = this.ctx; if (!c) return;
    if (!this.rainSrc) {
      const n = c.sampleRate * 3, b = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 0.5); }
      this.rainSrc = c.createBufferSource(); this.rainSrc.buffer = b; this.rainSrc.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
      this.rainF = c.createBiquadFilter(); this.rainF.type = 'lowpass'; this.rainF.frequency.value = 5000;
      this.rainG = c.createGain(); this.rainG.gain.value = 0;
      this.rainSrc.connect(hp); hp.connect(this.rainF); this.rainF.connect(this.rainG); this.rainG.connect(this.master); this.rainSrc.start();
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
