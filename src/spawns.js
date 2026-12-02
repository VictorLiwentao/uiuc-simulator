// Where to start (and fast travel): a curated list of start points, an automatic search for a clear spot on a path
// just outside each place facing it, the saved "continue where you left off" position, and the picker UI.
import { SPAWN } from './config.js';

export const STARTS = [
  ['Alma Mater', 'By the Illini Union, where every visit starts', 'default'],
  ['Illini Union', 'North end of the Quad, on Green Street'],
  ['Main Quad', 'The middle of the Quad, by Foellinger'],
  ['Altgeld Hall', 'The chime tower and the math library'],
  ['Siebel Center for Computer Science', 'Computer science, on the Engineering Quad'],
  ['Grainger Engineering Library', 'The engineers\' all-nighter library'],
  ['Electrical and Computer Engineering Building', 'Electrical engineering, built for net-zero energy'],
  ['Bardeen Quadrangle', 'The Engineering Quad lawn'],
  ['Lincoln Hall', 'Rub Lincoln\'s nose for luck'],
  ['Main Library', 'Facing the Morrow Plots'],
  ['Morrow Plots', 'The oldest experimental field in the US'],
  ['Krannert Center for the Performing Arts', 'Concerts and theatre on Goodwin'],
  ['Japan House', 'Tea, gardens and the koi pond'],
  ['Memorial Stadium', 'Home of Illini football'],
  ['State Farm Center', 'The big dome for basketball'],
  ['Beckman Institute', 'Research on the north campus'],
  ['Activities and Recreation Center', 'The ARC, gyms and pools'],
  ['Ikenberry Commons', 'First-year dorms and dining'],
  ['Green Street', 'Campustown food and buses'],
  ['Downtown Champaign', 'Restaurants and the train station'],
];
const SHORT = { 'Siebel Center for Computer Science': 'Siebel CS', 'Electrical and Computer Engineering Building': 'ECEB', 'Krannert Center for the Performing Arts': 'Krannert Center',
  'Grainger Engineering Library': 'Grainger Library', 'Activities and Recreation Center': 'The ARC', 'Bardeen Quadrangle': 'Engineering Quad' };
export const shortName = (n) => SHORT[n] || n;

export class Spawns {
  constructor(game) {
    this.g = game; this.cache = new Map(); this.saveT = 0;
  }
  place(name) { return this.g.hud.places.find(p => p.name === name); }
  // A clear spot outside the place, preferably on a footpath, close to it; facing it.
  find(name) {
    if (this.cache.has(name)) return this.cache.get(name);
    const g = this.g, P = this.place(name);
    if (!P || name === 'Alma Mater') { const s = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, name: 'Alma Mater' }; this.cache.set(name, s); return s; }
    if (name === 'Main Quad') { const s = { x: -4, z: 120, yaw: 0, name: 'Main Quad' }; this.cache.set(name, s); return s; }
    const col = g.collision, cx = P.x, cz = P.z;
    const free = (x, z) => { if (col.inside(x, z, 0.1)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (col.inside(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9, 0.1)) return false; } return true; };
    // nearby road/path segments (bounding-box prefilter)
    const lines = g.activities.traffic.lines, near = [];
    for (const L of lines) {
      if (!L.bb) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } L.bb = [x0, z0, x1, z1]; }
      if (L.bb[0] < cx + 140 && L.bb[2] > cx - 140 && L.bb[1] < cz + 140 && L.bb[3] > cz - 140) near.push(L);
    }
    const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const pathInfo = (x, z) => { let foot = 1e9, street = 1e9, sw = 0; for (const L of near) for (let i = 1; i < L.p.length; i++) { const d = segDist(x, z, L.p[i - 1], L.p[i]); if (L.cls <= 2) { if (d < street) { street = d; sw = L.w; } } else if (L.cls !== 7 && d < foot) foot = d; } return { foot, inStreet: street < sw * 0.5 + 0.8 }; };
    let best = null, bestS = 1e9;
    for (let r = 0; r <= 110 && !(best && r > bestS + 4); r += 1.5) {
      const n = Math.max(8, Math.round(r * 0.9));
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + r * 0.37, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (!free(x, z)) continue;
        const pi = pathInfo(x, z); if (pi.inStreet) continue;
        const s = r + (pi.foot < 1.2 ? 0 : pi.foot < 4 ? 3 : 10 + pi.foot * 0.5);
        if (s < bestS) { bestS = s; best = [x, z]; }
      }
    }
    if (!best) best = [cx, cz + 6];
    // step back from the facade so the building is in view
    { const ox = best[0] - cx, oz = best[1] - cz, ol = Math.hypot(ox, oz);
      if (ol > 1) for (const t of [8, 6, 4]) { const x = best[0] + ox / ol * t, z = best[1] + oz / ol * t; if (free(x, z) && !pathInfo(x, z).inStreet) { best = [x, z]; break; } } }
    const dx = cx - best[0], dz = cz - best[1];
    const yaw = Math.hypot(dx, dz) > 1 ? Math.atan2(dx, -dz) : 0;
    const s = { x: best[0], z: best[1], yaw, name };
    this.cache.set(name, s); return s;
  }
  random() {
    const all = this.g.hud.places.filter(p => p.rank <= 110);
    return this.find(all[Math.floor(Math.random() * all.length)].name);
  }
  // fade out, move, fade in
  travel(s, then) {
    const g = this.g; let f = document.getElementById('fade');
    if (!f) { f = document.createElement('div'); f.id = 'fade'; f.style.cssText = 'position:fixed;inset:0;background:#0d1a30;opacity:0;pointer-events:none;transition:opacity 0.35s;z-index:40'; document.body.appendChild(f); }
    f.style.opacity = 1;
    setTimeout(() => {
      g.sim.tp(s.x, s.z, s.yaw); g.player.setBike(false); g.player.speed = 0;
      g.hud.curPlace = null; g.hud.placeTimer = 0;
      then && then();
      setTimeout(() => { f.style.opacity = 0; }, 120);
    }, 360);
  }
  // remember where you are, every few seconds of play
  update(dt) {
    const g = this.g; if (g.state !== 'play') return;
    this.saveT -= dt; if (this.saveT > 0) return; this.saveT = 4;
    const p = g.player.pos, loc = g.hud.curPlace ? g.hud.curPlace.name : (g.hud.$('#mini .loc').textContent || '').replace(/^Near /, '');
    localStorage.setItem('uiuc.lastpos', JSON.stringify({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), yaw: +g.player.facing.toFixed(2), name: loc }));
  }
  last() {
    try { const l = JSON.parse(localStorage.getItem('uiuc.lastpos') || 'null'); if (l && Number.isFinite(l.x) && Number.isFinite(l.z) && Math.hypot(l.x - SPAWN.x, l.z - SPAWN.z) > 25) return l; } catch {}
    return null;
  }
  // the picker: a grid of places; calls onPick(spawn)
  openPicker(title, onPick) {
    const g = this.g, hud = g.hud, last = this.last();
    const prev = g.state; if (prev === 'play') g.state = 'paused';
    const cards = STARTS.map(([n, d]) => `<button class="spot" data-n="${n}"><b>${shortName(n)}</b><span>${d}</span></button>`).join('');
    const m = hud.modal(`<h2>${title}</h2><div class="rule"></div>
      <div class="spots">${last ? `<button class="spot hi" data-last="1"><b>Where you left off</b><span>${last.name ? 'Near ' + last.name.replace(/[<>&]/g, '') : 'Your last spot'}</span></button>` : ''}${cards}
      <button class="spot" data-rand="1"><b>Surprise me</b><span>Somewhere on campus</span></button></div>`,
      () => { if (prev === 'play' && g.state === 'paused') g.state = 'play'; });
    m.querySelector('.panel').classList.add('wide');
    m.querySelectorAll('.spot').forEach(b => b.onclick = () => {
      const s = b.dataset.last ? { x: last.x, z: last.z, yaw: last.yaw, name: last.name } : b.dataset.rand ? this.random() : this.find(b.dataset.n);
      m.querySelector('.close').click(); onPick(s);
    });
    return m;
  }
}
