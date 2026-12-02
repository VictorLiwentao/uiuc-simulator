// Compass and objective tracker: a compass strip at the top of the screen with N/E/S/W, nearby landmarks and the
// current goal from the journal, a line saying what and how far, and a beacon at the goal. T cycles goals.
import { marker } from './acts/features.js';
import { isTouch } from './config.js';

const CSS = `
#compass { position: absolute; left: 50%; top: calc(12px + var(--sat)); transform: translateX(-50%); width: 460px; max-width: 70vw; text-align: center; pointer-events: none; transition: opacity 0.4s; }
#compass canvas { width: 100%; height: 34px; display: block; }
#compass .obj { margin-top: 3px; font-size: 14px; letter-spacing: 0.02em; text-shadow: 0 1px 8px rgba(0,0,0,0.85); color: #f4ead8; }
#compass .obj b { color: #ffb27a; font-weight: 400; }
#compass .obj .k { opacity: 0.55; font-size: 12px; margin-left: 8px; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) { #compass { left: auto; right: calc(10px + var(--sar)); transform: none; width: 52vw; top: calc(44px + var(--sat)); } #compass .obj { font-size: 12px; } }
`;

export class Tracker {
  constructor(game) {
    this.g = game; const A = game.activities;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'compass';
    this.el.innerHTML = `<canvas width="920" height="68"></canvas><div class="obj"></div>`;
    game.hud.root.appendChild(this.el);
    this.cv = this.el.querySelector('canvas'); this.ctx = this.cv.getContext('2d'); this.obj = this.el.querySelector('.obj');
    this.sel = localStorage.getItem('uiuc.track') || null;
    this.beacon = marker(game, 0, 0, '#c9a35c'); this.beacon.visible = false; this.beacon.scale.setScalar(0.8);
    const fx = (id) => A.fixed.find(f => f.id === id);
    const at = (n) => A.placeC(n);
    this.landmarks = game.hud.places.filter(p => p.rank <= 16 && p.name !== 'Main Quad');
    // [id, label, target()]
    this.defs = [
      ['lincoln', "Rub Lincoln's nose", () => fx('lincoln')],
      ['alma', 'Pose with the Alma Mater', () => fx('alma-mater')],
      ['chimes', 'Play the Altgeld chimes', () => fx('altgeld-chimes')],
      ['walk', () => (game.t - A.walk.union < 420 ? 'Walk the Quad: on to Foellinger' : 'Walk the Quad: start at the Illini Union'), () => at(game.t - A.walk.union < 420 ? 'Foellinger Auditorium' : 'Illini Union')],
      ['feed5', () => `Befriend Main Quad squirrels (${(A.state.fed || []).filter(k => k !== 'pinto').length}/5)`, () => at('Main Quad')],
      ['pinto', 'Find Pinto Bean on the Main Quad', () => at('Main Quad')],
      ['quad', 'Hang out on the Main Quad', () => at('Main Quad')],
      ['flame', 'Find the Eternal Flame', () => fx('flame')],
      ['morrow', 'See the Morrow Plots (from the path)', () => at('Morrow Plots')],
      ['passing', () => (A.pp ? 'Get to the South Quad!' : 'Start a passing period on the Engineering Quad'), () => (A.pp ? A.ppEnd : A.ppStart)],
      ['koi', 'Feed the koi at Japan House', () => A.koiC],
      ['blocki', () => `Find a Block I token (${game.collect ? game.collect.count() : 0}/16)`, () => game.collect && game.collect.nearest()],
      ['gameday', () => (A.state.stadium ? 'Visit State Farm Center' : 'Visit Memorial Stadium'), () => at(A.state.stadium ? 'State Farm Center' : 'Memorial Stadium')],
    ];
    this.cur = null; this.t = 0;
  }
  pos(t) { const p = t && t(); if (!p) return null; return Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z }; }
  goals() {
    const A = this.g.activities, P = this.g.player.pos, out = [];
    for (const [id, label, target] of this.defs) {
      if (A.isDone(id)) continue;
      const p = this.pos(target); if (!p) continue;
      out.push({ id, label: typeof label === 'function' ? label() : label, x: p.x, z: p.z, d: Math.hypot(p.x - P.x, p.z - P.z) });
    }
    return out;
  }
  cycle() {
    const gs = this.goals().sort((a, b) => a.d - b.d); if (!gs.length) return;
    const i = gs.findIndex(g => g.id === (this.cur && this.cur.id));
    const next = gs[(i + 1) % gs.length]; this.sel = next.id; localStorage.setItem('uiuc.track', next.id);
    this.g.hud.toast('Next goal', `${next.label} · ${fmt(next.d)}`, 2600);
  }
  update(dt) {
    const g = this.g, show = g.state === 'play';
    this.el.style.opacity = show ? 1 : 0;
    if (!show) { this.beacon.visible = false; return; }
    if (g.input.wasPressed('KeyT')) this.cycle();
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.25;
      const gs = this.goals();
      let c = gs.find(x => x.id === this.sel);
      if (!c) { c = gs.sort((a, b) => a.d - b.d)[0] || null; if (this.cur && c && this.cur.id !== c.id && this.g.activities.isDone(this.cur.id)) this.g.hud.toast('Next goal', `${c.label} · ${fmt(c.d)}`, 3200); }
      this.cur = c;
      this.obj.innerHTML = c ? `<b>◆</b> ${c.label} · ${fmt(c.d)}${isTouch ? '' : '<span class="k">T next</span>'}` : 'Every goal done. Enjoy campus!';
      this.beacon.visible = !!c && c.d > 12;
      if (c) this.beacon.position.set(c.x, 0.05, c.z);
    }
    this.draw();
  }
  draw() {
    const g = this.g, c = this.ctx, W = 920, H = 68, mid = W / 2, span = Math.PI * 0.62; // half field of the strip
    const yaw = g.rig.yaw, P = g.player.pos;
    const X = (heading) => { let r = heading - yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); return Math.abs(r) > span ? null : mid + r / span * mid; };
    c.clearRect(0, 0, W, H);
    const grad = c.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(13,26,48,0)'); grad.addColorStop(0.15, 'rgba(13,26,48,0.42)'); grad.addColorStop(0.85, 'rgba(13,26,48,0.42)'); grad.addColorStop(1, 'rgba(13,26,48,0)');
    c.fillStyle = grad; c.fillRect(0, 8, W, 44);
    // ticks every 15 degrees, letters at the cardinals
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const h = i * Math.PI / 12, x = X(h); if (x === null) continue;
      const fade = 1 - Math.abs(x - mid) / mid;
      if (i % 6 === 0) { c.fillStyle = `rgba(244,234,216,${0.35 + 0.65 * fade})`; c.font = '600 26px Georgia, serif'; c.fillText('NESW'[i / 6], x, 30); }
      else { c.strokeStyle = `rgba(244,234,216,${0.15 + 0.4 * fade})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, i % 3 === 0 ? 20 : 24); c.lineTo(x, i % 3 === 0 ? 40 : 36); c.stroke(); }
    }
    // nearby landmarks
    c.font = 'italic 17px Georgia, serif';
    const near = this.landmarks.map(p => ({ p, d: Math.hypot(p.x - P.x, p.z - P.z) })).filter(o => o.d < 700 && o.d > 30).sort((a, b) => a.d - b.d).slice(0, 4);
    for (const { p } of near) {
      const x = X(Math.atan2(p.x - P.x, -(p.z - P.z))); if (x === null) continue;
      const fade = 1 - Math.abs(x - mid) / mid;
      c.fillStyle = `rgba(201,163,92,${0.4 + 0.6 * fade})`; c.beginPath(); c.arc(x, 46, 4, 0, 6.3); c.fill();
      if (fade > 0.35) { c.fillStyle = `rgba(244,234,216,${fade * 0.8})`; c.fillText(shortLabel(p.name), x, 60); }
    }
    // other players
    if (g.mp) for (const r of g.mp.peers.values()) if (r.obj.visible) { const x = X(Math.atan2(r.pos.x - P.x, -(r.pos.z - P.z))); if (x !== null) { c.fillStyle = '#ffb27a'; c.beginPath(); c.arc(x, 14, 4, 0, 6.3); c.fill(); } }
    // the goal
    if (this.cur) {
      let x = X(Math.atan2(this.cur.x - P.x, -(this.cur.z - P.z)));
      const off = x === null; if (off) { let r = Math.atan2(this.cur.x - P.x, -(this.cur.z - P.z)) - yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); x = r > 0 ? W - 14 : 14; }
      c.save(); c.translate(x, 30); c.rotate(Math.PI / 4); c.fillStyle = '#ff5f05'; c.strokeStyle = '#f4ead8'; c.lineWidth = 2.5;
      c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.restore();
      if (off) { c.fillStyle = '#ff5f05'; c.font = '600 22px Georgia'; c.fillText(x > mid ? '›' : '‹', x + (x > mid ? -22 : 22), 30); }
    }
  }
}
function fmt(d) { return d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 5) * 5 + ' m'; }
function shortLabel(n) { return ({ 'Siebel Center for Computer Science': 'Siebel CS', 'Electrical and Computer Engineering Building': 'ECEB', 'Krannert Center for the Performing Arts': 'Krannert', 'Grainger Engineering Library': 'Grainger', 'Foellinger Auditorium': 'Foellinger', 'University of Illinois Arboretum': 'Arboretum', 'Memorial Stadium': 'Stadium' })[n] || n; }
