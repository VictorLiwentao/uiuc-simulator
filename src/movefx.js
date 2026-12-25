// What the moves on foot leave behind: dust off the shoes, a ring under a stomp, a ribbon of air on the big ones; the
// phone's button for them; and the page of moves in the passport, filled the first time each one is done.
import { bus } from './bus.js';
import { byHand } from './input.js';

// id, name, how (keys, by hand)
export const MOVES = [
  ['jump2', 'Double jump', ['Run, jump, and jump again just as you land', 'Run, tap Jump, and tap it again just as you land']],   // words-check: say
  ['jump3', 'Triple jump', ['Three jumps in a row at a run, each as you land', 'Three jumps in a row at a run, each as you land']],
  ['leap', 'Long leap', ['Press C at a run', 'Tap Leap at a run']],   // words-check: say
  ['dive', 'Dive', ['Press C in the air while you steer', 'Tap Dive in the air while you steer']],   // words-check: say
  ['roll', 'Roll out', ['Dive, then press Space as you slide', 'Dive, then tap Jump as you slide']],   // words-check: say
  ['stomp', 'Stomp', ['Press C in the air without steering', 'Tap Stomp in the air without steering']],   // words-check: say
  ['stompjump', 'Stomp jump', ['Jump right after a stomp lands', 'Jump right after a stomp lands']],
  ['flip', 'Backflip', ['Stand still, hold C, then press Space', 'Stand still, hold Crouch, then tap Jump']],   // words-check: say
  ['wall', 'Wall jump', ['Jump at a wall, then jump again off it', 'Jump at a wall, then jump again off it']],
  ['ledge', 'Ledge climb', ['Jump at a low roof or wall: your hands find the edge', 'Jump at a low roof or wall: your hands find the edge']],
];
const KEY = 'uiuc.moves', DUST = { grass: '#a9b38a', brick: '#c9a58c', paved: '#cfc8ba' };

export class MoveFx {
  constructor(game) {
    this.g = game; try { this.done = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { this.done = {}; }
    bus.on('move', (e) => { if (!e.planet) this.fx(e); this.learn(e.k); }); this.t = 0; this.word = '';
  }
  learn(k) {
    const m = MOVES.find(m => m[0] === k); if (!m || this.done[k]) return;
    this.done[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(this.done)); } catch { /* private mode */ }
    const n = MOVES.filter(m => this.done[m[0]]).length, fun = this.g.fun;
    this.g.hud.toast(m[1], n === MOVES.length ? 'That is every move there is.' : `${n} of ${MOVES.length} moves`, 2600, { ambient: true });
    if (fun) { fun.award(n === MOVES.length ? 100 : 10, m[1]); }
  }
  fx({ k, hard, x, y, z }) {
    const F = this.g.gadgets && this.g.gadgets.fx, P = this.g.player; if (!F) return; const c = y > 0.3 ? '#bfb8ad' : DUST[this.g.surface.kind(x, z)] || DUST.paved, f = P.facing, bx = -Math.sin(f), bz = Math.cos(f);
    const kick = (n, sp, size) => { for (let i = 0; i < n; i++) F.puff('dust', x + (Math.random() - 0.5) * 0.3, y + 0.08, z + (Math.random() - 0.5) * 0.3, { vx: bx * sp * (0.4 + Math.random()), vy: 0.3 + Math.random() * 0.7, vz: bz * sp * (0.4 + Math.random()), speed: 0.7, size, life: 0.45, alpha: 0.38, color: c }); };
    if (k === 'land') { if (hard > 7) F.dust(x, y, z, Math.min(1, (hard - 7) / 22) * 0.8, c); } else if (k === 'stompland') { F.dust(x, y, z, 0.7, c); this.shake = 0.18; } else if (k === 'slide') kick(8, -1.5, 0.6);
    else if (k === 'leap') kick(9, 2.6, 0.6); else if (k === 'wall') { for (let i = 0; i < 6; i++) F.puff('dust', x - Math.sin(f) * 0.35, y + 0.4 + Math.random() * 0.5, z + Math.cos(f) * 0.35, { speed: 1.2, size: 0.4, life: 0.35, alpha: 0.4, color: '#e6e0d4' }); }
    else if (/^jump[23]|flip|stompjump/.test(k)) kick(6, 0.6, 0.55); if (/jump3|leap|flip|dive|stompjump|^stomp$/.test(k)) this.streak = 0.55;
  }
  update(dt) {
    const P = this.g.player, m = P.foot.m, F = this.g.gadgets && this.g.gadgets.fx, on = this.g.state === 'play' && !this.g.indoors && !P.riding && !P.boarding && !P.foot.away;
    if (on && F && P.char) {   // (thin lines of air off the hands while a big one lasts)
      if ((this.streak = Math.max(0, (this.streak || 0) - dt)) > 0 && m.airborne && (this.t += dt) > 0.016) { this.t = 0; const v = this._v || (this._v = P.pos.clone()); for (const a of P.char.arms) { a.el.updateWorldMatrix(true, false); v.set(0, -0.25, 0).applyMatrix4(a.el.matrixWorld); F.puff('flash', v.x, v.y, v.z, { life: 0.26, size: 0.13, grow: -0.9, alpha: 0.55, color: '#ffd9b0' }); } }
      if ((m.mode === 'slide' && P.speed > 2) || m.sliding) { this.dt = (this.dt || 0) - dt; if (this.dt <= 0) { this.dt = 0.05; F.puff('dust', P.pos.x, P.pos.y + (m.sliding ? 0.9 : 0.1), P.pos.z, { speed: 0.6, size: 0.5, life: 0.5, alpha: 0.35, color: m.sliding ? '#e6e0d4' : DUST[this.g.surface.kind(P.pos.x, P.pos.z)] || DUST.paved }); } }
      if (this.shake > 0) { this.shake -= dt; const c = this.g.camera, k = this.shake * 0.35; c.position.y += (Math.random() - 0.5) * k; }
    }
    // the phone's Wave button is the move you could do right now while you run or are in the air
    const suit = this.g.gadgets && this.g.gadgets.suit.on, mag = P.foot.input.mag, w = !on || suit ? '' : m.airborne ? (m.mode === 'dive' || m.mode === 'stomp' ? 'Dive' : mag > 0.25 ? 'Dive' : 'Stomp') : m.mode === 'crouch' ? 'Crouch' : P.speed > m.k.leapMin ? 'Leap' : '';
    if (this.g.input.setMove) this.g.input.setMove(w); if (this.g.input.setBike) this.g.input.setBike(!!P.riding);
  }
  section() {
    const self = this; return { id: 'moves', title: 'Moves', short: 'Moves', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19c3-9 6-9 8 0 2-13 7-15 10-13"/><path d="M17.5 3.5 21 6l-2.6 3.4"/></svg>', ink: '#c1440e',
      view: () => ({ layout: 'notes', items: MOVES.map(m => ({ done: !!self.done[m[0]], label: m[1], sub: m[2][byHand() ? 1 : 0] })) }), done: () => MOVES.filter(m => self.done[m[0]]).length, total: () => MOVES.length };
  }
}
