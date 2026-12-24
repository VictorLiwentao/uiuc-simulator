// Compass and objective tracker: a compass strip at the top of the screen with N/E/S/W, nearby landmarks and the
// current goal from the journal, a line saying what and how far, and a beacon at the goal. T cycles goals.
import { marker } from './acts/features.js';
import { isTouch } from './config.js';

const CSS = `
#compass { position: absolute; left: 50%; top: calc(12px + var(--sat)); transform: translateX(-50%); width: clamp(min(300px, 70vw), 100vw - 840px, 460px); text-align: center; pointer-events: none; transition: opacity 0.4s; }
#compass canvas { width: 100%; height: 40px; display: block; }
#compass .obj { margin-top: 4px; font-family: var(--ui); font-weight: 500; font-size: calc(16px * var(--s)); letter-spacing: 0.01em; text-shadow: 0 1px 8px rgba(0,0,0,0.85); color: #f4ead8; }
#compass .obj b { color: #ffb27a; font-weight: 400; }
#compass .obj .k { opacity: 0.7; font-size: calc(12.5px * var(--s)); margin-left: 8px; font-weight: 600; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) { #compass { left: auto; right: calc(10px + var(--sar)); transform: none; width: 52vw; max-width: none; } #compass .obj { font-size: calc(13px * var(--s)); } }   /* (how far down: hudlayout.js) */
`;

export class Tracker {
  constructor(game) {
    this.g = game; const A = game.activities;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'compass';
    this.el.innerHTML = `<canvas width="920" height="80"></canvas>`;
    game.hud.root.appendChild(this.el);
    this.cv = this.el.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.W = 920; this.sized = false; addEventListener('resize', () => { this.sized = false; });
    this.goalEl = game.hud.$('#goal');
    // first completion of a journal goal shows the big "Goal complete" splash instead of a corner toast
    const done = A.done.bind(A);
    A.done = (id, title, text) => { if (!A.isDone(id)) game.hud._celebrate = true; done(id, title, text); game.hud._celebrate = false; };
    this.sel = localStorage.getItem('uiuc.track') || null;
    this.beacon = marker(game, 0, 0, '#c9a35c'); this.beacon.visible = false; this.beacon.scale.setScalar(0.8);
    const fx = (id) => A.fixed.find(f => f.id === id);
    const at = (n) => A.placeC(n);
    // compass landmarks: big, well-known places spread over the whole campus (most wanted first); the strip shows the
    // best few in view (see draw)
    const byName = new Map(game.hud.places.map(p => [p.name, p]));
    this.landmarks = COMPASS.map((n, i) => byName.get(n) && { ...byName.get(n), pri: i }).filter(Boolean);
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
    for (const d of this.defs) d.journal = true;
    // what the adviser suggests (src/degree) comes before the journal's own goals: the first of them is on the compass until
    // you pick another (T), and T goes through those three before the rest
    this.defs.unshift(...[0, 1, 2].map(i => { const at = () => { const D = game.degree, o = D && D.next()[i]; return o && o.spot ? o : null; }; const d = ['next' + i, () => { const o = at(); return o ? o.spot.label : ''; }, () => { const o = at(); return o && o.spot; }]; d.next = i; d.info = at; return d; }));
    this.cur = null; this.t = 0;
  }
  pos(t) { const p = t && t(); if (!p) return null; return Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z }; }
  goals(journal) {   // (journal: only its own goals, for the adviser)
    const A = this.g.activities, P = this.g.player.pos, out = [];
    for (const def of this.defs) {
      const [id, label, target] = def; if (A.isDone(id) || (journal && !def.journal)) continue;
      const p = this.pos(target); if (!p) continue;
      out.push({ id, label: typeof label === 'function' ? label() : label, x: p.x, z: p.z, d: Math.hypot(p.x - P.x, p.z - P.z), journal: !!def.journal, next: def.next, info: def.info && def.info() });
    }
    return out;
  }
  cycle() {
    const gs = this.goals().sort(order); if (!gs.length) return;
    const i = gs.findIndex(g => g.id === (this.cur && this.cur.id));
    const next = gs[(i + 1) % gs.length]; this.sel = next.id; localStorage.setItem('uiuc.track', next.id);
    this.g.hud.toast('Next goal', `${next.label} · ${fmt(next.d)}`, 2600);
  }
  update(dt) {
    const g = this.g, show = g.state === 'play';
    if (this._show !== show) { this._show = show; this.el.style.opacity = show ? 1 : 0; this.goalEl.style.opacity = show ? 1 : 0; }
    if (!show) { this.beacon.visible = false; return; }
    if (g.input.wasPressed('KeyT')) this.cycle();
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.25;
      const gs = this.goals();
      let c = gs.find(x => x.id === this.sel);
      if (!c) { c = gs.sort(order)[0] || null; if (this.cur && c && this.cur.id !== c.id && this.g.activities.isDone(this.cur.id)) this.g.hud.toast('Next goal', `${c.label} · ${fmt(c.d)}`, 3200); }
      this.cur = c;
      const gt = c ? c.label : 'Every goal done. Enjoy campus!', gd = c ? `${fmt(c.d)} away${c.info ? ` · ${c.info.c.hours} h credit` : ''}${isTouch ? '' : ' · <kbd>T</kbd> next'}` : '';
      if (gt !== this._gt) { this._gt = gt; this.goalEl.querySelector('.gt').textContent = gt; }   // (DOM writes only on change)
      if (gd !== this._gd) { this._gd = gd; this.goalEl.querySelector('.gd').innerHTML = gd; }
      this.beacon.visible = !!c && c.d > 12;
      if (c) this.beacon.position.set(c.x, 0.05, c.z);
    }
    this.draw();
  }
  // two canvas pixels to one on screen, whatever the strip's width (a phone's is less than half a laptop's: drawn at one
  // size and squeezed, its names couldn't be read)
  fit() {
    const w = this.cv.clientWidth * 2; if (!w) return;
    this.sized = true; if (w === this.W) return;
    this.W = this.cv.width = w; this._grad = null; this._dy = undefined;
  }
  draw() {
    if (!this.sized) this.fit();
    const g = this.g, c = this.ctx, W = this.W, H = 80, mid = W / 2, span = Math.PI * 0.62, phone = W < 820; // span: half field of the strip
    const yaw = g.rig.yaw, P = g.player.pos;
    // redraw only when something on the strip can have moved (a turn of 0.0015 rad is a third of a pixel; other players always redraw)
    const cur = this.cur, peers = g.mp && g.mp.peers.size;
    if (!peers && this._dy !== undefined && Math.abs(yaw - this._dy) < 0.0015 && Math.abs(P.x - this._dx) < 0.4 && Math.abs(P.z - this._dz) < 0.4
      && (cur ? cur.id : null) === this._did && (!cur || (cur.x === this._dgx && cur.z === this._dgz))) return;
    this._dy = yaw; this._dx = P.x; this._dz = P.z; this._did = cur ? cur.id : null; this._dgx = cur && cur.x; this._dgz = cur && cur.z;
    const X = (heading) => { let r = heading - yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); return Math.abs(r) > span ? null : mid + r / span * mid; };
    c.clearRect(0, 0, W, H);
    let grad = this._grad;
    if (!grad) { grad = this._grad = c.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, 'rgba(13,26,48,0)'); grad.addColorStop(0.15, 'rgba(13,26,48,0.42)'); grad.addColorStop(0.85, 'rgba(13,26,48,0.42)'); grad.addColorStop(1, 'rgba(13,26,48,0)'); }
    c.fillStyle = grad; c.fillRect(0, 8, W, 44);
    // ticks every 15 degrees, letters at the cardinals
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const h = i * Math.PI / 12, x = X(h); if (x === null) continue;
      const fade = 1 - Math.abs(x - mid) / mid;
      if (i % 6 === 0) { c.fillStyle = CREAM[Math.round((0.35 + 0.65 * fade) * 100)]; c.font = '700 30px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; c.fillText('NESW'[i / 6], x, 30); }
      else { c.strokeStyle = CREAM[Math.round((0.15 + 0.4 * fade) * 100)]; c.lineWidth = 2; c.beginPath(); c.moveTo(x, i % 3 === 0 ? 20 : 24); c.lineTo(x, i % 3 === 0 ? 40 : 36); c.stroke(); }
    }
    // nearby landmarks
    // in view, near first (better-known places count as a little nearer); skip one within 170 m of a place already
    // picked or lined up almost behind it, so the strip names places in different directions
    const cand = [];
    for (const p of this.landmarks) {
      const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 35 || d > 1600) continue;
      const h = Math.atan2(p.x - P.x, -(p.z - P.z)), x = X(h); if (x === null) continue;
      cand.push({ p, d, h, x, e: d * (1 + p.pri * 0.035) });
    }
    cand.sort((a, b) => a.e - b.e);
    const near = [];
    for (const o of cand) {
      if (near.length >= 5) break;
      if (near.some(q => Math.hypot(q.p.x - o.p.x, q.p.z - o.p.z) < 170 || Math.abs(Math.atan2(Math.sin(q.h - o.h), Math.cos(q.h - o.h))) < 0.17)) continue;
      near.push(o);
    }
    this.shown = near.map(o => o.p.name);   // (for tests)
    const taken = []; // label extents already drawn (best first), so labels never overlap
    for (const { p, x } of near) {
      const fade = 1 - Math.abs(x - mid) / mid;
      c.fillStyle = GOLD[Math.round((0.4 + 0.6 * fade) * 100)]; c.beginPath(); c.arc(x, 48, 4.5, 0, 6.3); c.fill();
      if (fade > 0.35) {
        const t = shortLabel(p.name);
        c.font = `600 ${t.length > 24 ? phone ? 20 : 18 : phone ? 23 : 22}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
        const hw = c.measureText(t).width / 2 + 10, lx = Math.min(W - hw + 8, Math.max(hw - 8, x));   // (whole: near an end of the strip it leans in)
        if (Math.abs(lx - x) > hw - 14 || taken.some(([a, b]) => lx + hw > a && lx - hw < b)) continue;
        taken.push([lx - hw, lx + hw]);
        c.fillStyle = CREAM[Math.round((phone ? 0.35 + 0.6 * fade : fade * 0.85) * 100)]; c.fillText(t, lx, 66);
      }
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
// compass landmarks, most wanted first
const COMPASS = ['Illini Union', 'Main Library', 'Foellinger Auditorium', 'Activities and Recreation Center', 'Memorial Stadium', 'State Farm Center',
  'Campus Recreation Center East', 'Grainger Engineering Library', 'Siebel Center for Computer Science', 'Krannert Center for the Performing Arts',
  'Green Street', 'Ikenberry Commons', 'Electrical and Computer Engineering Building', 'Alma Mater', 'Altgeld Hall', 'Beckman Institute',
  'Business Instructional Facility', 'Siebel Center for Design', 'Krannert Art Museum', 'Morrow Plots', 'Spurlock Museum', 'Armory', 'South Quad',
  'Lincoln Avenue Residence Halls', 'Pennsylvania Avenue Residence Halls', 'Florida Avenue Residence Halls', 'Illinois Street Residence Halls',
  'Campus Instructional Facility', 'Ice Arena', 'Japan House', 'University of Illinois Arboretum', 'Research Park', 'Orchard Downs',
  'Downtown Champaign', 'Downtown Urbana', 'Illinois Terminal', 'Carle Foundation Hospital', 'Crystal Lake Park'];
// the strip's fading colours, in 1% alpha steps (built once, not a new string per tick per frame)
const ramp = (rgb) => Array.from({ length: 101 }, (_, q) => `rgba(${rgb},${q / 100})`), CREAM = ramp('244,234,216'), GOLD = ramp('201,163,92');
const order = (a, b) => (a.next ?? 9) - (b.next ?? 9) || a.d - b.d;
function fmt(d) { return d > 950 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 5) * 5 + ' m'; }
function shortLabel(n) { return ({ 'Electrical and Computer Engineering Building': 'ECEB', 'Krannert Center for the Performing Arts': 'Krannert Center', 'Activities and Recreation Center': 'ARC', 'Campus Recreation Center East': 'CRCE', 'Business Instructional Facility': 'BIF', 'Campus Instructional Facility': 'CIF', 'Lincoln Avenue Residence Halls': 'Lincoln Ave Halls', 'Pennsylvania Avenue Residence Halls': 'PAR', 'Florida Avenue Residence Halls': 'FAR', 'Illinois Street Residence Halls': 'ISR', 'Grainger Engineering Library': 'Grainger', 'Foellinger Auditorium': 'Foellinger', 'University of Illinois Arboretum': 'Arboretum', 'Memorial Stadium': 'Stadium' })[n] || n; }
