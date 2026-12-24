// The recordings: small packs of real sounds and instrument notes (data/snd, made by tools/pack_sound.py; all CC0, see
// CREDITS.txt there). Nothing is fetched before the game runs; until a pack is here, or if it never comes, everything
// that uses it has its synthesised version. A pack is one mp3 cut into slices after decoding, at a lower sample rate on
// phones; loops get their seam here (a crossfade the codec cannot spoil).
import { BANK } from './bank-data.js';
import { gainFor } from './mixer.js';

const pick = (n) => (Math.random() * n) | 0;
export class Bank {
  constructor(c, opts = {}) {
    this.c = c; this.base = opts.base || (typeof window !== 'undefined' && window.__SND) || './data/snd/';
    this.phone = opts.phone ?? (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
    this.s = {}; this.zones = {}; this.state = {}; this.last = {}; this.live = 0; this.bytes = 0; this.busy = null;
  }
  has(pack) { return this.state[pack] === 'ready'; }
  // one at a time, each tried twice; resolves true when it can be used
  want(pack) {
    if (this.state[pack] || this.busy) return this.busy;
    this.state[pack] = 'loading';
    const go = async () => {
      for (let i = 0; i < 2; i++) try { await this.load(pack); this.state[pack] = 'ready'; return true; } catch (e) { if (i) this.state[pack] = 'failed'; else await new Promise(r => setTimeout(r, 4000)); }
      return false;
    };
    return (this.busy = go().finally(() => { this.busy = null; }));
  }
  async load(pack) {
    const r = await fetch(`${this.base}${pack}.mp3`); if (!r.ok) throw new Error(r.status);
    const b = await this.decode(await r.arrayBuffer(), this.phone ? (pack === 'move' ? 24000 : 22050) : 32000);
    this.cut(pack, b);
  }
  decode(ab, rate) {
    let c = this.c; const OC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
    if (OC) try { c = new OC(1, 1, rate); } catch { c = this.c; }   // (an older Safari: at the speaker's rate)
    return new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
  }
  cut(pack, b) {
    const sr = b.sampleRate, x = b.getChannelData(0), P = BANK[pack];
    let at = 0, m = 0; for (let i = 0; i < 0.24 * sr; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); at = i; }   // the click
    const off = at / sr - P.at; if (m < 0.1 || off < -0.02 || off > 0.12) throw new Error('no marker');
    for (const name in P.s) {
      const [t, len, lufs, xf = 0, ls = 0, like = 0, midi = 0] = P.s[name], a = Math.round((t + off) * sr), n = Math.floor(len * sr);
      const buf = this.c.createBuffer(1, n, sr), d = buf.getChannelData(0); d.set(x.subarray(a, a + n));
      if (xf) {   // the end melts into what comes before the loop's start
        const k = Math.floor(xf * sr), s = Math.round(ls * sr);
        for (let i = 0; i < k; i++) { const u = i / k, w = Math.sqrt((1 - u) * (1 - u) + u * u + 2 * like * u * (1 - u)); d[n - k + i] = (d[n - k + i] * (1 - u) + d[s - k + i] * u) / w; }
      }
      const e = { buf, lufs, ls: xf ? ls : 0, le: len, loop: !!xf, midi }; this.s[name] = e; this.bytes += n * 4;
      if (midi) { const z = name.replace(/\d+$/, ''); (this.zones[z] || (this.zones[z] = [])).push(e); }
      else if (/\d$/.test(name)) { const z = name.replace(/\d$/, ''); this.last[z] = -1; this.zones[z] = (this.zones[z] || []).concat(e); }
    }
  }
  // a pack that is not needed for now gives its memory back (what still sounds plays on)
  drop(pack) {
    if (!this.has(pack)) return; const P = BANK[pack].s; for (const n in P) { const e = this.s[n]; if (!e) continue; this.bytes -= e.buf.length * 4; delete this.s[n]; for (const z in this.zones) if (this.zones[z].includes(e)) { const L = this.zones[z] = this.zones[z].filter((x) => x !== e); if (!L.length) delete this.zones[z]; } }
    delete this.state[pack];
  }
  get(name) { return this.s[name] || null; }
  // one of several takes of the same sound, never the one just heard
  take(name) {
    const Z = this.zones[name]; if (!Z) return this.s[name] || null;
    let i = pick(Z.length); if (i === this.last[name] && Z.length > 1) i = (i + 1 + pick(Z.length - 1)) % Z.length;
    this.last[name] = i; return Z[i];
  }
  // the recorded note nearest to a pitch
  zone(name, midi) { const Z = this.zones[name]; if (!Z) return null; let b = Z[0]; for (const z of Z) if (Math.abs(z.midi - midi) < Math.abs(b.midi - midi)) b = z; return b; }
  // plays a sound once at `lufs`; false when it is not here yet (the caller then has its synthesised one)
  hit(name, dest, lufs, o = {}) {
    const e = this.take(name); if (!e) return false;
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (o.when || 0); let last = g; const nodes = [g];
    s.buffer = e.buf; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - 0.5) * (o.vary ?? 0.08));
    const v = gainFor(lufs + (Math.random() - 0.5) * (o.soft ?? 2), e.lufs) * (o.pan ? 1.414 : 1); g.gain.value = v;
    if (o.att) { g.gain.setValueAtTime(v * 0.12, t); g.gain.linearRampToValueAtTime(v, t + o.att); }   // (its first edge taken off: att seconds)
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; last.connect(f); last = f; nodes.push(f); }
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); last.connect(p); last = p; nodes.push(p); }
    s.connect(g); last.connect(dest); if (o.verb) { const v = c.createGain(); v.gain.value = o.verb[1]; last.connect(v); v.connect(o.verb[0]); nodes.push(v); }
    s.start(t); if (o.dur) { g.gain.setTargetAtTime(0, t + o.dur, o.rel || 0.04); s.stop(t + o.dur + 0.25); }
    this.live++; s.onended = () => { this.live--; s.disconnect(); for (const n of nodes) n.disconnect(); };
    return true;
  }
}

// A sound that goes on: set() says how loud (LUFS, or null for silent), how fast and how bright it should be now; the
// nodes exist only while it is heard.
export class Loop {
  constructor(bank, name, dest, o = {}) { this.b = bank; this.name = name; this.dest = dest; this.o = o; this.on = false; this.g0 = 0; this.r0 = 0; this.f0 = 0; this.p0 = 0; this.quiet = 0; }
  get slice() { return this.o.make ? this.o.make() : this.b.get(this.name); }
  set(lufs, rate = 1, lp = 0, pan = 0, tc = 0.12) {
    const c = this.b.c, t = c.currentTime;
    if (lufs == null || lufs < -62) {
      if (!this.on) return;
      if (this.g0 > 0) { this.g0 = 0; this.g.gain.setTargetAtTime(0, t, tc); this.quiet = t; } else if (t - this.quiet > tc * 6 + 0.3) this.stop();
      return;
    }
    if (!this.on) {
      const e = this.slice; if (!e) return;
      this.e = e; this.s = c.createBufferSource(); this.s.buffer = e.buf; this.s.loop = true; this.s.loopStart = e.ls; this.s.loopEnd = e.le;
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0.4; this.f.frequency.value = this.f0 = lp || 16000;
      this.g = c.createGain(); this.g.gain.value = 0; this.p = c.createStereoPanner(); this.p.pan.value = this.p0 = pan;
      this.s.playbackRate.value = this.r0 = rate; this.s.connect(this.f); this.f.connect(this.g); this.g.connect(this.p); this.p.connect(this.dest);
      this.s.start(t, e.ls + Math.random() * (e.le - e.ls) * 0.9); this.on = true; this.g0 = 0; this.b.live++;
    }
    const g = gainFor(lufs, this.e.lufs) * 1.414, f = lp || 16000;
    if (Math.abs(g - this.g0) > this.g0 * 0.03) this.g.gain.setTargetAtTime(this.g0 = g, t, tc);
    if (Math.abs(rate - this.r0) > 0.006) this.s.playbackRate.setTargetAtTime(this.r0 = rate, t, 0.06);
    if (Math.abs(f - this.f0) > this.f0 * 0.05) this.f.frequency.setTargetAtTime(this.f0 = f, t, 0.1);
    if (Math.abs(pan - this.p0) > 0.03) this.p.pan.setTargetAtTime(this.p0 = pan, t, 0.06);
  }
  stop() { if (!this.on) return; this.on = false; this.b.live--; this.s.stop(); for (const n of [this.s, this.f, this.g, this.p]) n.disconnect(); this.s = null; }
}
