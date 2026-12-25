// The people who join in: now and then somebody coming your way holds up a hand for a high five; whoever is about cheers a
// good combo. (They are the walkers of acts/walkers.js: a.five is the hand in the air, 0..1, and a.halt has them stand.)
import { Geese } from './geese.js';

const ASK = ['High five!', 'Up top!', 'Hey! High five!', 'Five!', 'Up high!'], YES = ['Nice!', 'Woo!', 'I-L-L!', 'Have a good one!', 'Made my day.', 'Yes!'], CHEER = [['Nice one!', 'Smooth.', 'Did you see that?'], ['Whoa!', 'No way!', 'Do that again!'], ['LEGEND!', 'WHAT?!', 'I-L-L! I-N-I!']], HONK = ['The geese!', 'Oh no, the geese...'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const F = { every: [16, 28], first: 6, see: 17, near: 8, reach: 1.45, last: 11 };   // [s] between two; [m] from how far off a hand goes up, how near you pass

export class People {
  constructor(g, toys) { this.g = g; this.T = toys; this.wait = F.first; this.a = null; this.cheers = []; this.geese = new Geese(g, (f) => this.honk(f)); this.geese.keep = (x, z) => this.busyLawn(x, z); }
  get all() { const t = this.g.activities && this.g.activities.traffic; return t && t.kinds && t.kinds.ped.agents || []; }
  say(a, t) { const c = this.g.chatter; if (c && c.enabled) c.say(a, t, false, true); }
  busyLawn(x, z) { const q = this.g.fun && this.g.fun.quests && this.g.fun.quests.npcs; if (q) for (const n of Object.values(q)) if (Math.hypot(n.x - x, n.z - z) < 12) return true; return false; }
  // ---------------------------------------------------------------- a hand goes up
  look(P) {
    const f = [Math.sin(P.facing), -Math.cos(P.facing)]; let best = null, bd = 99;
    for (const a of this.all) { if (a.mate || a.uo > 0.02 || a.done || a.five || a.halt) continue; const dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz); if (d < F.near || d > F.see) continue; const ahead = (dx * f[0] + dz * f[1]) / d, toward = -(dx * a.fx + dz * a.fz) / d; if (ahead < 0.86 || toward < 0.5) continue; const w = d - ahead * 6; if (w < bd) { bd = w; best = a; } }
    return best;
  }
  end() { const a = this.a; if (!a) return; a.halt = 0; a.up = 0; a.joy = false; this.a = null; this.wait = F.every[0] + Math.random() * (F.every[1] - F.every[0]); }
  update(dt, open) {
    const g = this.g, P = g.player, v = Math.max(0, P.speed), low = P.pos.y < 1.6; const fx = Math.sin(P.facing) * v, fz = -Math.cos(P.facing) * v;
    this.geese.update(dt, P.pos.x, P.pos.z, fx, fz, P.pos.y, open);
    for (const a of this.all) if (a.up !== undefined && (a.up || a.five > 0)) { a.five = Math.max(0, Math.min(1, (a.five || 0) + (a.up ? dt : -dt) * 4.5)); if (a.upT > 0 && (a.upT -= dt) <= 0) { a.up = 0; if (a.joy) a.halt = 0; } if (!a.up && !a.five) a.joy = false; }
    for (let i = this.cheers.length - 1; i >= 0; i--) { const c = this.cheers[i]; if ((c.t -= dt) <= 0) { this.cheers.splice(i, 1); this.say(c.a, c.s); if (c.a.uo > 0.02 || c.a === this.a) continue; c.a.up = 1; c.a.upT = 1.9; c.a.joy = !!c.joy; c.a.halt = c.joy ? 1 : 0; c.a.face = Math.atan2(P.pos.x - c.a.x, P.pos.z - c.a.z); } }
    const a = this.a;
    if (!a) { if (!open || !low || (this.wait -= dt) > 0) return; if (v < 1.5) return; const n = this.look(P); if (!n) { this.wait = 0.4; return; } this.a = n; n.up = 1; n.upT = 0; n.halt = 1; this.t = 0; this.said = false; return; }
    this.t += dt; const dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz); a.face = Math.atan2(-dx, -dz);
    if (!this.said && this.t > 0.25) { this.said = true; this.say(a, pick(ASK)); }
    if (!open || a.done || !this.all.includes(a)) return this.end();
    if (d < F.reach + (P.boarding || P.riding ? 0.5 : 0) && low) {
      const s = this.T.sfx, X = g.fun && g.fun.fx, hx = P.pos.x + dx * 0.5, hz = P.pos.z + dz * 0.5; P.waveT = 0.42; this.T.add('five'); a.upT = 0.35; this.a = null; a.halt = 0; this.wait = F.every[0] + Math.random() * (F.every[1] - F.every[0]); this.n = (this.n || 0) + 1;
      if (s) { s.noise(0, 0.05, 1500, 2600, 0.34, 'bandpass', 0.8); s.noise(0.004, 0.12, 900, 700, 0.12, 'bandpass', 0.9); s.tone(1318, 0.05, 0.16, 'triangle', 0.05); s.tone(1760, 0.11, 0.26, 'triangle', 0.05); }
      if (X) { X.burst('star', hx, 1.75, hz, 7, { speed: 3.4, size: 0.3, life: 0.45 }); X.burst('confetti', hx, 1.75, hz, 12, { speed: 3 }); }
      const y = pick(YES); setTimeout(() => this.say(a, y), 260); return;
    }
    const past = (-dx * a.fx - dz * a.fz) < -0.8 && d > 2.2; if (past || this.t > F.last || d > F.see + 8) { if (d < 7 && past) this.say(a, pick(['Aw. Next time!', 'Left me hanging!', 'Maybe next time.'])); this.end(); }
  }
  honk(f) { const s = this.T.sfx; this.T.add('birds', 'Goose Chase', 90); if (s) for (let i = 0; i < 6; i++) { const t = i * 0.13 + Math.random() * 0.1, b = 380 + Math.random() * 120, l = 0.13 + Math.random() * 0.1; s.tone(b, t, l, 'sawtooth', 0.035, 0.01, null, b * 0.78); s.tone(b * 2.02, t, l * 0.9, 'square', 0.012, 0.01, null, b * 1.6); s.noise(t, 0.3, 500, 900, 0.03, 'bandpass', 0.8); } const near = this.near(f.x, f.z, 20)[0]; if (near && Math.random() < 0.5) this.cheers.push({ a: near, t: 0.7, s: pick(HONK) }); }
  near(x, z, r) { return this.all.filter(a => !a.done && a !== this.a && Math.hypot(a.x - x, a.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); }
  // a combo banked: from x3 on, those nearby have something to say (and their hands up)
  bank({ mult, x, y, z, how }) { if (mult < 3 || y > 12 || how === 'crash') return; const k = mult >= 6 ? 2 : mult >= 4 ? 1 : 0; this.near(x, z, 22).slice(0, k + 1).forEach((a, i) => this.cheers.push({ a, t: 0.25 + i * 0.45, joy: true, s: CHEER[k][(i + Math.floor(x)) % 3 < 0 ? 0 : (i + Math.abs(Math.floor(x))) % 3] })); const s = this.T.sfx; if (k && s && s.crowd && this.near(x, z, 22).length > 2) s.crowd(1.6 + k * 0.6); }
}
