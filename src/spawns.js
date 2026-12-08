// Where to start (and fast travel): the curated places players start from, grouped the way students think of campus
// (Main Quad, Engineering, Libraries, Dorms, Sports & Rec, South & Arts, Town), an automatic search for a clear spot on a
// path just outside each place facing it, and the saved "continue where you left off" position (with when, and the
// building you were inside, so Continue can walk you back in). The picker UI itself lives in title.js.
// Descriptions are plain facts a student would recognise (building use and street, from the university's own building
// pages and OpenStreetMap); `inside` names the hero interior (src/interiors/<id>.js) a place can start inside.
import { SPAWN } from './config.js';

export const GROUPS = [
  ['quad', 'Main Quad'], ['eng', 'Engineering'], ['lib', 'Libraries'], ['dorm', 'Dorms'], ['sport', 'Sports & Rec'],
  ['south', 'South & Arts'], ['town', 'Town'],
];
// [OSM place name, one line, groups, { s: short name, inside: hero interior id, k: extra search words }]
export const PLACES = [
  ['Alma Mater', 'By the Illini Union, where every visit starts', 'quad', { k: 'statue default' }],
  ['Illini Union', 'North end of the Quad, on Green Street', 'quad', { inside: 'illini-union', k: 'union food' }],
  ['Main Quad', 'The middle of the Quad, by Foellinger', 'quad', { k: 'lawn' }],
  ['Foellinger Auditorium', 'The domed auditorium at the south end of the Quad', 'quad', { s: 'Foellinger', inside: 'foellinger', k: 'lecture' }],
  ['Altgeld Hall', 'The chime tower and the math library', 'quad lib', { inside: 'altgeld', k: 'math' }],
  ['Lincoln Hall', 'Rub Lincoln\'s nose for luck', 'quad', { inside: 'lincoln-hall' }],
  ['English Building', 'The English department, on the west side of the Quad', 'quad', { inside: 'english' }],
  ['Gregory Hall', 'Lecture halls on the west side of the Quad', 'quad'],
  ['Noyes Laboratory', 'Chemistry, on the east side of the Quad', 'quad', { s: 'Noyes Lab', k: 'chem' }],
  ['Smith Memorial Hall', 'Music recitals on the east side of the Quad', 'quad', { s: 'Smith Hall' }],
  ['Siebel Center for Computer Science', 'Computer science, between Goodwin and Mathews', 'eng', { inside: 'siebel-cs', k: 'siebel cs computer science' }],
  ['Grainger Engineering Library', 'The engineers\' all-nighter library', 'eng lib', { s: 'Grainger Library', inside: 'grainger', k: 'study' }],
  ['Electrical and Computer Engineering Building', 'Electrical engineering, built for net-zero energy', 'eng', { s: 'ECEB', inside: 'eceb', k: 'ece electrical' }],
  ['Campus Instructional Facility', 'Classrooms and study spaces at Wright and Springfield', 'eng lib', { s: 'CIF', inside: 'cif', k: 'classes study' }],
  ['Bardeen Quadrangle', 'The Engineering Quad lawn', 'eng', { s: 'Engineering Quad', k: 'bardeen' }],
  ['Engineering Hall', 'Engineering student services, on Green Street', 'eng'],
  ['Digital Computer Laboratory', 'CS classrooms and labs on Springfield Avenue', 'eng', { s: 'DCL', k: 'cs' }],
  ['Talbot Laboratory', 'Aerospace engineering, on Wright Street', 'eng', { s: 'Talbot Lab', k: 'aero' }],
  ['Loomis Laboratory', 'Physics, on Green Street', 'eng', { s: 'Loomis Lab', k: 'physics' }],
  ['Sidney Lu Mechanical Engineering Building', 'Mechanical engineering, on Green Street', 'eng', { s: 'Sidney Lu MEB', k: 'mechse' }],
  ['NCSA', 'The supercomputing center, next to the Siebel Center for Computer Science', 'eng', { k: 'supercomputing' }],
  ['Beckman Institute', 'Research on the north campus', 'eng'],
  ['Main Library', 'Facing the Morrow Plots', 'lib south', { inside: 'main-library', k: 'books study' }],
  ['Funk ACES Library', 'The agriculture library, south of the Quad', 'lib south', { s: 'Funk ACES Library' }],
  ['Urbana Free Library', 'Urbana\'s public library, downtown', 'lib town'],
  ['Champaign Public Library', 'Champaign\'s public library', 'lib town'],
  ['Ikenberry Commons', 'First-year dorms and dining', 'dorm', { k: 'dining hall' }],
  ['Illinois Street Residence Halls', 'Dorms and dining on Illinois Street', 'dorm', { s: 'ISR', k: 'dining' }],
  ['Pennsylvania Avenue Residence Halls', 'Dorms and dining on Pennsylvania Avenue', 'dorm', { s: 'PAR', k: 'dining' }],
  ['Florida Avenue Residence Halls', 'Dorms on Florida Avenue', 'dorm', { s: 'FAR' }],
  ['Lincoln Avenue Residence Halls', 'Dorms on Lincoln Avenue', 'dorm', { s: 'LAR' }],
  ['Busey-Evans Residence Halls', 'Halls on Nevada Street, east of the Quad', 'dorm', { s: 'Busey-Evans' }],
  ['Allen Hall', 'A living-learning hall on Gregory Drive', 'dorm'],
  ['Sherman Hall', 'Upper-class and graduate hall on Fifth Street', 'dorm'],
  ['Daniels Hall', 'Graduate hall on Green Street', 'dorm'],
  ['Orchard Downs', 'Family and graduate apartments', 'dorm'],
  ['Memorial Stadium', 'Home of Illini football', 'sport', { inside: 'memorial-stadium', k: 'football' }],
  ['State Farm Center', 'The big dome for basketball', 'sport', { inside: 'state-farm-center', k: 'basketball' }],
  ['Activities and Recreation Center', 'The ARC, gyms and pools', 'sport', { s: 'The ARC', inside: 'arc', k: 'arc gym pool' }],
  ['Campus Recreation Center East', 'The gym and pool on the east side', 'sport', { s: 'CRCE', inside: 'crce', k: 'gym pool' }],
  ['Huff Hall', 'Volleyball and wrestling', 'sport'],
  ['Armory', 'Indoor track under a huge arched roof', 'sport', { inside: 'armory', k: 'track' }],
  ['Ice Arena', 'Skating on Armory Avenue', 'sport', { inside: 'ice-arena', k: 'skate hockey' }],
  ['Illinois Field', 'Illini baseball', 'sport', { k: 'baseball' }],
  ['Morrow Plots', 'The oldest experimental field in the US', 'south'],
  ['Krannert Center for the Performing Arts', 'Concerts and theatre on Goodwin', 'south', { s: 'Krannert Center', inside: 'krannert-center', k: 'music theater' }],
  ['Krannert Art Museum', 'A free art museum on Peabody Drive', 'south', { s: 'Art Museum', k: 'kam' }],
  ['Japan House', 'Tea, gardens and the koi pond', 'south'],
  ['University of Illinois Arboretum', 'Gardens and trails on the south campus', 'south', { s: 'Arboretum' }],
  ['South Quad', 'The lawn on the south campus', 'south'],
  ['Business Instructional Facility', 'Business classes around a glass atrium', 'south', { s: 'BIF', inside: 'bif', k: 'gies business' }],
  ['Siebel Center for Design', 'Design studios on Fourth Street', 'south', { s: 'Siebel Design' }],
  ['Spurlock Museum', 'World cultures, on Gregory Street', 'south'],
  ['Observatory', 'The 1896 astronomy observatory', 'south', { k: 'astronomy' }],
  ['Round Barns', 'Historic dairy barns on the South Farms', 'south'],
  ['Green Street', 'Campustown food and buses', 'town', { k: 'campustown' }],
  ['Illini Union Bookstore', 'Textbooks and Illini gear', 'town', { s: 'Union Bookstore', inside: 'union-bookstore', k: 'books gear' }],
  ['Downtown Champaign', 'Restaurants and the train station', 'town'],
  ['Illinois Terminal', 'Amtrak trains and MTD buses', 'town', { k: 'train bus amtrak' }],
  ['Virginia Theatre', 'A 1921 movie palace downtown', 'town'],
  ['Downtown Urbana', 'Urbana\'s downtown', 'town'],
  ['Canopy Club', 'Live music in Urbana', 'town'],
  ['Crystal Lake Park', 'A lake and park in Urbana', 'town'],
  ['McKinley Health Center', 'Student health care', 'town'],
].map(([n, d, g, o = {}]) => ({ n, d, g: g.split(' '), s: o.s || n, inside: o.inside || null, k: o.k || '' }));
// older shape, [name, line], for anything that still lists them
export const STARTS = PLACES.map(p => [p.n, p.d]);
const SHORT = Object.fromEntries(PLACES.filter(p => p.s !== p.n).map(p => [p.n, p.s]));
export const shortName = (n) => SHORT[n] || n;
// "5 min ago", "2 hours ago", "yesterday"
export function ago(t) {
  if (!t) return '';
  const m = (Date.now() - t) / 60000;
  if (m < 1.5) return 'just now'; if (m < 60) return `${Math.round(m)} min ago`;
  const h = m / 60; if (h < 22) return `${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'} ago`;
  const d = h / 24; return d < 1.8 ? 'yesterday' : `${Math.round(d)} days ago`;
}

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
  // just outside a door, facing it (hero buildings start at their main entrance); clear of walls and off the road
  atDoor(d, name) {
    const col = this.g.collision, yaw = Math.atan2(-d.nx, d.nz);
    const free = (x, z) => { if (col.inside(x, z, 0.1)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (col.inside(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 0.1)) return false; } return true; };
    for (const t of [7, 5.5, 8.5, 4.5, 10, 3.2]) { const x = d.x + d.nx * t, z = d.z + d.nz * t; if (free(x, z) && !this.inStreet(x, z)) return { x, z, yaw, name }; }
    return { x: d.x + d.nx * 2.2, z: d.z + d.nz * 2.2, yaw, name };
  }
  inStreet(x, z) {
    for (const L of this.g.activities.traffic.lines) {
      if (L.cls > 2) continue;
      if (!L.bb) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } L.bb = [x0, z0, x1, z1]; }
      const m = L.w * 0.5 + 0.8; if (x < L.bb[0] - m || x > L.bb[2] + m || z < L.bb[1] - m || z > L.bb[3] + m) continue;
      for (let i = 1; i < L.p.length; i++) { const a = L.p[i - 1], b = L.p[i], dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < m) return true; }
    }
    return false;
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
    const IN = g.interiors && g.interiors.inside, t = Date.now();
    let rec;
    if (IN) {   // inside a building: remember its door (outside, facing in) so Continue can walk you back in
      const d = IN.door.kind === 'hero' ? (g.interiors.doorOf(IN.door.key, 0) || IN.door) : IN.door;
      rec = { x: +(d.x + d.nx * 1.6).toFixed(1), z: +(d.z + d.nz * 1.6).toFixed(1), yaw: +Math.atan2(-d.nx, d.nz).toFixed(2), name: IN.it.name, inside: d.key, door: d.door ?? 0, t };
    } else {
      const p = g.player.pos, loc = g.hud.curPlace ? g.hud.curPlace.name : (g.hud.$('#mini .loc').textContent || '').replace(/^Near /, '');
      rec = { x: +p.x.toFixed(1), z: +p.z.toFixed(1), yaw: +g.player.facing.toFixed(2), name: loc, t };
    }
    localStorage.setItem('uiuc.lastpos', JSON.stringify(rec));
    try { sessionStorage.setItem('uiuc.live', JSON.stringify({ t })); } catch (e) { /* private mode */ }   // crash recovery (main.js)
  }
  last() {
    try { const l = JSON.parse(localStorage.getItem('uiuc.lastpos') || 'null'); if (l && Number.isFinite(l.x) && Number.isFinite(l.z) && Math.hypot(l.x - SPAWN.x, l.z - SPAWN.z) > 25) return l; } catch {}
    return null;
  }
  // the picker (title.js): calls onPick(spawn); the old grid below is only a fallback
  openPicker(title, onPick) {
    if (this.g.title) return this.g.title.openPicker({ onPick });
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
