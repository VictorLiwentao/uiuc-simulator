// Where to start (and fast travel): the curated places players start from, grouped the way students think of campus
// (Main Quad, Engineering, Libraries, Dorms, Sports & Rec, South & Arts, Town), an automatic search for a clear spot on a
// path just outside each place facing it, and the saved "continue where you left off" position (with when, and the
// building you were inside, so Continue can walk you back in). The picker UI itself lives in title.js.
// Descriptions are plain facts a student would recognise (building use and street, from the university's own building
// pages and OpenStreetMap); `inside` names the hero interior (src/interiors/<id>.js) a place can start inside.
import { SPAWN } from './config.js';
import { bus } from './bus.js';
import { onLandmarks, settled } from './lmwatch.js';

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
  ['Krannert Center for the Performing Arts', 'Concerts and theater on Goodwin', 'south', { s: 'Krannert Center', inside: 'krannert-center', k: 'music theater' }],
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

// Hand-placed arrivals where the search cannot know the place: [x, z, yaw, search radius for a free spot nearby]
const SPOTS = {
  'Main Quad': [-4, 112, 0, 3],                                    // the round walk below Foellinger's terrace, looking up the lawn
  'Illini Union': [16.9, -162, 0],                                 // the Quad walk below the south terrace, facing the portico
  'Morrow Plots': [91, 343.5, 0],                                  // the Gregory Drive walk south of the plots, facing them
  'Hallene Gateway': [637.7, -154.8, -2.35],                       // on the walk, facing the gateway arch
  'Krannert Center for the Performing Arts': [294.4, -54, 1.571],  // the Goodwin Avenue side, facing the building
  'Plant Sciences Laboratory': [397.8, 499.5, 3.142, 2],          // on the lawn in front, off the service drive
  'Boneyard Creek': [12, -437, 0.45, 2],                            // the lawn on the Engineering Hall bank, looking over the terraces
  'Loomis Laboratory': [328, -362, Math.PI, 2],                     // the Green Street walk, facing the glass front entrance (not the west annex)
  'Art and Design Building': [-412, 633, 0, 2],                     // the Peabody Drive walk up to its own entrance (its record also holds the Art Museum's door)
  'Round Barns': [240, 1492, 1.9, 2],                               // the farm lane, facing the big barn (its record holds a shop's door)
  'Virginia Theatre': [-1562, -1108, Math.PI, 1.5],                  // the walk across Park Avenue, the whole marquee in view
  'Green Street': [-400, -314.5, -Math.PI / 2, 1.5],                // the south walk east of Sixth, looking along the shops
  'Downtown Champaign': [-1382.2, -1102, -0.08, 1.5],               // the east walk of Neil Street, looking north along the shops
  'Downtown Urbana': [1621, -572.8, -1.55, 1.5],                    // the north walk of Main Street, looking west
  'Crystal Lake Park': [1253, -1386, 0.65, 2],                      // the west shore, the island and the lake in view
  'University of Illinois Arboretum': [880, 1248, Math.PI, 2],     // on the garden walks, looking south over the beds (the middle of the lawn is under trees)
};
const PLACE_BY_NAME = new Map(PLACES.map(p => [p.n, p]));

export class Spawns {
  constructor(game) {
    this.g = game; this.cache = new Map(); this.pre = new Map(); this.saveT = 0;
    // Answers worked out while landmarks around the place were still to be built (streaming.js) are provisional: kept
    // apart (prov) and worked out again as those landmarks are built, until they are what a full build gives (then they
    // go into cache / pre like any other). handed: provisional spots someone was put at (lmwatch.js).
    this.prov = new Map(); this.handed = new Map(); this.areas = new Map(); this.gen = 0;
    onLandmarks(game, (b, ch) => this.caughtUp(ch), 2);
  }
  place(name) { return this.g.hud.places.find(p => p.name === name); }
  // Where a place's visitors arrive (map travel, the Places menu, quests, jobs, Block I tokens, picker previews), facing
  // it: the main entrance of a hero building or a campus hall when the doors are known (those answers are kept), a
  // hand-placed spot for a few places, otherwise the best scored clear spot on a walk 12-35 m out from the building on
  // its street side (or, for lawns and parks, on a path near the middle). Scored answers given before the doors exist
  // (at load) are reused until then. opt.doors === false: the answer before any door is known (the Block I tokens,
  // placed at load).
  find(name, opt) {
    const plain = !!(opt && opt.doors === false);
    if (!plain) { const c = this.cache.get(name); if (c) return c; }
    const g = this.g, P = this.place(name);
    if (!P || name === 'Alma Mater') { const s = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, name: 'Alma Mater' }; this.cache.set(name, s); return s; }
    const firm = this.firm(name), pk = (plain ? '~' : '') + name;
    if (!firm) { const v = this.prov.get(pk); if (v) return this.hand(pk, v, () => this.find(name, opt)); }
    const keep = (s) => {
      if (firm) { this.cache.set(name, s); return s; }
      s.prov = true; this.prov.set(pk, s); return this.hand(pk, s, () => this.find(name, opt));
    };
    const sp = SPOTS[name];
    if (sp) { const q = this.settle(sp[0], sp[1], sp[3] || 4, plain ? null : sp[2]); return keep({ x: q[0], z: q[1], yaw: sp[2], name, how: 'spot' }); }
    const I = g.interiors, doors = !plain && I && I.doors && I.doors.length ? I.doors : null;
    if (doors) {
      const PL = PLACE_BY_NAME.get(name);
      const hd = PL && PL.inside && doors.find(d => d.kind === 'hero' && d.key === PL.inside && d.door === 0);
      if (hd) return keep({ ...this.atDoor(hd, name), how: 'hero' });
      const d = this.hallDoor(P, doors), s = d && this.doorSpot(d, name);
      if (s) return keep(s);
    }
    if (!firm) return keep(this.scored(P, name, plain));
    let s = this.pre.get(pk);
    if (!s) { s = this.scored(P, name, plain); this.pre.set(pk, s); }
    if (doors) this.cache.set(name, s);
    return s;
  }
  // ---------------------------------------------------------------- landmarks built after the start
  // where the search for a place looks: [x, z, r] (a building's walls out to 48 m and the 6 m beyond; a lawn's rings out
  // to 110 m; a hand-placed spot's settling radius), for lmwatch.settled
  area(name) {
    let a = this.areas.get(name); if (a) return a;
    const sp = SPOTS[name], P = this.place(name);
    if (sp) a = [sp[0], sp[1], (sp[3] || 4) + 8];
    else if (!P) a = [SPAWN.x, SPAWN.z, 0];
    else {
      const R = this.footprints(P); let r = 0;
      if (R) for (const ring of R) for (const p of ring) r = Math.max(r, Math.hypot(p[0] - P.x, p[1] - P.z));
      a = [P.x, P.z, R ? r + 60 : 125];
    }
    this.areas.set(name, a); return a;
  }
  // is every landmark around the place built (so its answer is the one a full build gives)?
  firm(name) { const a = this.area(name); return settled(this.g, a[0], a[1], a[2]); }
  // has a batch changed anything where the place's search looks (or finished the landmarks around it)?
  touched(name, ch) { const a = this.area(name); return ch.drawsNear(a[0], a[1], a[2]) && (ch.near(a[0], a[1], a[2]) || settled(this.g, a[0], a[1], a[2])); }
  // a provisional spot handed out: if someone is put there, they are moved to the settled one once it is known
  hand(key, s, redo) {
    if (this.handed.size > 64) this.handed.clear();
    this.handed.set(key, { s, redo });
    return s;
  }
  caughtUp(ch) {
    let n = 0;
    for (const k of [...this.prov.keys()]) if (this.touched(k.replace(/^~/, ''), ch)) { this.prov.delete(k); n++; }
    if (n) this.gen++;
    // Someone put at a provisional spot (a trip, a start: sim.tp holds them behind "Getting ready…" while the landmarks
    // there are built) and still standing on it goes to the spot worked out now, before the cover lifts.
    const g = this.g, P = g.player && g.player.pos;
    for (const [k, h] of [...this.handed]) {
      if (!P || Math.hypot(P.x - h.s.x, P.z - h.s.z) > 0.4) { this.handed.delete(k); continue; }
      if (!g.arriving || !ch.near(h.s.x, h.s.z, 80)) continue;
      if (g.interiors && (g.interiors.inside || g.interiors.busy)) continue;
      this.handed.delete(k);
      const s = h.redo();
      if (s && Math.hypot(s.x - h.s.x, s.z - h.s.z) > 0.3 && g.sim) g.sim.tp(s.x, s.z, s.yaw);
    }
  }
  // the campus hall door of a place's building (by name, else the door of the building the place stands in, else one that
  // opens out of the place's outline; a town building's door by its name alone)
  hallDoor(P, doors) {
    const recs = this.g.buildings && this.g.buildings.records;
    let best = null, out = null, town = null, like = null, own = null, dorm = null, dd = 1e9;
    const words = P.name.toLowerCase().match(/[a-z]{5,}/g) || [];
    for (const d of doors) {
      if (d.kind === 'shop' && d.name === P.name) town = town || d;
      if (d.kind === 'home' && Math.abs(d.x - P.x) < 150 && Math.abs(d.z - P.z) < 150) {   // (residence halls: the door with the hall's name, else the nearest one of the group)
        if (d.name === P.name || String(d.name).startsWith(P.name + ' (')) own = own || d;
        else if (P.poly && /Residence Halls|\bHall$/.test(P.name)) { const q = Math.hypot(d.x - P.x, d.z - P.z); if (q < dd && this.pip(d.x - d.nx * 1.5, d.z - d.nz * 1.5, P.poly)) { dd = q; dorm = d; } }
      }
      if (d.kind !== 'hall') continue;
      if (d.name === P.name || (d.hall && d.hall.name === P.name)) return d;
      if (best || !recs || !d.hall || Math.abs(d.x - P.x) > 150 || Math.abs(d.z - P.z) > 150) continue;
      if (!like && words.length > 1 && words.every((w) => String(d.name).toLowerCase().includes(w))) like = d;   // (the same building under its longer name)
      const r = recs[d.hall.bi]; if (r && this.pip(P.x, P.z, r.outer)) best = d;
      else if (!out && P.poly && P.area < 40000 && this.pip(d.x - d.nx * 1.5, d.z - d.nz * 1.5, P.poly)) out = d;
    }
    return town || own || best || out || like || dorm;
  }
  // What the camera sees of someone put here: it stands 4.6 m behind their right shoulder (camera.js). A cost on top of
  // the spot's own: nothing may stand between the two (a post, a rail, a parapet, a wall), and the camera should not
  // stand in a street or a parking place, where the next car fills the view.
  behind(x, z, yaw) {
    const col = this.g.collision, s = Math.sin(yaw), c = Math.cos(yaw); let f = 0;
    for (let t = 0.6; t < 5.3 && !f; t += 0.22) for (const k of [-0.28, 0, 0.28]) { const r = 0.1 * t + k; if (col.inside(x - s * t + c * r, z + c * t + s * r, 0.7)) { f = 12; break; } }
    for (const t of [2.4, 3.6, 4.8]) if (this.under(x - s * t, z + c * t) > 6) f += 3;
    // (a post close before the lens, anywhere across a phone's wide picture)
    const X = x - s * 4.5 + c * 0.45, Z = z + c * 4.5 + s * 0.45; let post = 0;
    for (let q = 0.7; q < 4.4; q += 0.2) for (let l = -1.2 * q; l <= 1.2 * q; l += 0.2) if (col.inside(X + s * q + c * l, Z - c * q + s * l, 1.5)) post = Math.max(post, 9 - 5 * Math.abs(l) / q);   // (the nearer the middle, the worse)
    return f + post;
  }
  // is a street in the way between here and there? (across the street is not at the building, and traffic hides it)
  across(x, z, fx, fz) {
    const l = Math.hypot(fx - x, fz - z), n = Math.ceil(l / 2);
    for (let i = 1; i < n; i++) if (this.under(x + (fx - x) * i / n, z + (fz - z) * i / n) >= 99) return 10;
    return 0;
  }
  // inside a start ring (a race's pad, the frat-to-lab dash's marker): the ring and its beam fill the view
  pad(x, z) {
    const g = this.g, R = g.fun && g.fun.races, A = g.activities, near = (m) => m && Math.hypot(m.position.x - x, m.position.z - z) < 7;
    return (R && R.pads && R.pads.some(near)) || (A && near(A.ppMarker)) ? 9 : 0;
  }
  // a trunk or a post between here and there: it fills the middle of the view the nearer it stands
  post(x, z, fx, fz) {
    const col = this.g.collision, l = Math.hypot(fx - x, fz - z) || 1, ux = (fx - x) / l, uz = (fz - z) / l;
    for (let t = 0.7; t < l - 2; t += 0.3) for (const k of [-0.45, 0, 0.45]) if (col.inside(x + ux * t - uz * k, z + uz * t + ux * k, 1.8)) return t < 6 ? 9 : 4;
    return 0;
  }
  // out along the walk in front of a door, 8-21 m from it, facing the door (nearer or further aside where a drive runs up to it)
  doorSpot(d, name) {
    let best = null, bs = 1e9;
    for (const t of [8, 10, 12, 14, 16, 18, 21, 6.5, 5]) for (const u of [0, -3, 3, -5.5, 5.5]) {
      const x = d.x + d.nx * t - d.nz * u, z = d.z + d.nz * t + d.nx * u;
      const s0 = Math.abs(t - 13) * 0.35 + Math.abs(u) * 0.5 + this.under(x, z); if (s0 >= bs) continue;
      if (!this.ok(x, z) || this.boxed(x, z) >= 3 || !this.clearLine(x, z, d.x + d.nx * 1.6, d.z + d.nz * 1.6, 99)) continue;
      const low = this.clearLine(x, z, d.x + d.nx * 1.6, d.z + d.nz * 1.6, 5) ? 0 : 6;   // (a bench or a hedge on the way: rather not, but still the door)
      const yaw = Math.atan2(d.x - x, -(d.z - z)), s1 = s0 + low + this.post(x, z, d.x, d.z) + this.pad(x, z) + this.across(x, z, d.x, d.z) + this.behind(x, z, yaw); if (s1 >= bs) continue;
      bs = s1; best = { x, z, yaw, name, how: 'door' };
    }
    return best;
  }
  // ---------------------------------------------------------------- the scored search
  // (plain: by the ground alone, whatever the camera would see: the Block I tokens, which nobody arrives at)
  scored(P, name, plain) {
    const g = this.g, cx = P.x, cz = P.z;
    const R = this.footprints(P);
    if (R) {   // a building: a ring of candidates 12-35 m out from its walls, best ground and street side first
      let ax = 0, az = 0, nA = 0; for (const r of R) for (const p of r) { ax += p[0]; az += p[1]; nA++; } ax /= nA; az /= nA;
      const st = this.streetDir(ax, az), cand = [];
      for (const [lo, hi, step] of [[12, 35, 3], [7, 48, 2]]) {
        cand.length = 0;
        for (const r of R) {
          let A = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; }
          const sg = A > 0 ? -1 : 1;   // outward normal side (z south, x east)
          for (let i = 0; i < r.length; i++) {
            const p = r[i], q = r[(i + 1) % r.length], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez); if (L < 0.5) continue;
            const nx = -ez / L * sg, nz = ex / L * sg;
            for (let a = step / 2; a < L; a += step) for (const o of [lo, lo + 3, lo + 6, lo + 10, lo + 15, hi]) {
              if (o > hi) continue;
              const x = p[0] + ex / L * a + nx * o, z = p[1] + ez / L * a + nz * o;
              let dm = 1e9, fx = 0, fz = 0;
              for (const rr of R) { const f = this.ringNear(x, z, rr); if (f[2] < dm) { dm = f[2]; fx = f[0]; fz = f[1]; } }
              if (dm < lo - 0.5 || dm > hi + 0.5) continue;
              const ux = x - ax, uz = z - az, ul = Math.hypot(ux, uz) || 1;
              const side = st ? 4 * (1 - (ux * st[0] + uz * st[1]) / ul) : 0;
              cand.push({ x, z, fx, fz, s: this.under(x, z) + Math.abs(dm - 16) * 0.22 + side });
            }
          }
        }
        cand.sort((a, b) => a.s - b.s);
        let tries = 0, best = null, bs = 1e9, first = null;
        for (const c of cand) {
          if (c.s > 90 || c.s >= bs || ++tries > 400) break;
          if (!this.ok(c.x, c.z) || (P.poly && this.pip(c.x, c.z, P.poly)) || this.boxed(c.x, c.z) >= 3) continue;
          const l = Math.hypot(c.fx - c.x, c.fz - c.z) || 1;
          if (!this.clearLine(c.x, c.z, c.fx - (c.fx - c.x) / l * 1.2, c.fz - (c.fz - c.z) / l * 1.2)) continue;
          const yaw = Math.atan2(c.fx - c.x, -(c.fz - c.z)), a = plain ? 0 : this.across(c.x, c.z, c.fx, c.fz) * 0.3; if (!first) first = c;
          // (near the spot that is best by the ground: a clear view behind is worth a few steps aside, not the back of the building)
          const s = c.s + a + (plain ? 0 : this.behind(c.x, c.z, yaw) + (first ? 0.25 * Math.hypot(c.x - first.x, c.z - first.z) : 0)); if (s >= bs) continue;
          bs = s; best = { x: c.x, z: c.z, yaw, name, how: 'bldg' };
        }
        if (best) return best;
      }
    }
    // a lawn, park or street (or a building with no clear spot): rings out from the middle, on a path if there is one
    const facing = (x, z) => {
      if (Math.hypot(cx - x, cz - z) > 3) return Math.atan2(cx - x, -(cz - z));
      const f = this.nearestWall(x, z, 120, 15); return f ? Math.atan2(f[0] - x, -(f[1] - z)) : 0;   // a building at least 15 m off, so it fills the view
    };
    let best = null, bestS = 1e9;
    for (let r = 0; r <= 110 && !(best && r * 0.35 > bestS + 2); r += 1.5) {
      const n = Math.max(8, Math.round(r * 0.9));
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + r * 0.37, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        const s0 = r * 0.35 + this.under(x, z) + (plain ? 0 : this.pad(x, z)); if (s0 >= bestS || s0 > 90) continue;
        if (!this.ok(x, z) || this.boxed(x, z) >= 3) continue;
        // facing the middle, or a little beside it if that keeps the way to the camera clear
        const yaw = facing(x, z);
        for (const d of plain ? [0] : [0, 0.3, -0.3, 0.6, -0.6]) { const s = s0 + Math.abs(d) * 4 + (plain ? 0 : this.behind(x, z, yaw + d)); if (s < bestS) { bestS = s; best = { x, z, yaw: yaw + d, name, how: 'area' }; } }
      }
    }
    return best || this.legacy(P, name);
  }
  // the outer rings of a place's building(s): records with its name nearby, else the record its outline sits on
  footprints(P) {
    const recs = this.g.buildings && this.g.buildings.records; if (!recs) return null;
    const own = [];
    this.recsNear(P.x, P.z, 220, (r) => { if (r.name === P.name) own.push(r.outer); });
    if (own.length) return own;
    if (!P.poly || P.area > 40000) return null;
    let hit = null; this.recsNear(P.x, P.z, 10, (r) => { if (!hit && this.pip(P.x, P.z, r.outer)) hit = r; });
    if (hit) return [hit.outer];
    // a group of buildings drawn as one outline (residence halls round a court): the outline, if buildings fill it
    let inA = 0; this.recsNear(P.x, P.z, 200, (r) => { if (this.pip(r.cx, r.cz, P.poly)) { let A = 0; const o = r.outer; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; A += p[0] * q[1] - q[0] * p[1]; } inA += Math.abs(A) / 2; } });
    return inA > P.area * 0.25 ? [P.poly] : null;
  }
  // building records by a 50 m grid (built once)
  recsNear(x, z, rad, fn) {
    if (!this.rgrid) {
      const G = this.rgrid = new Map(), C = 50;
      (this.g.buildings.records || []).forEach((r) => {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of r.outer) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
        r._bb = [x0, z0, x1, z1];
        for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const k = i * 100003 + j; let a = G.get(k); if (!a) G.set(k, a = []); a.push(r); }
      });
    }
    const C = 50, q = this._rq = (this._rq || 0) + 1;
    for (let i = Math.floor((x - rad) / C); i <= Math.floor((x + rad) / C); i++) for (let j = Math.floor((z - rad) / C); j <= Math.floor((z + rad) / C); j++) {
      const a = this.rgrid.get(i * 100003 + j); if (!a) continue;
      for (const r of a) { if (r._rq === q) continue; r._rq = q; const b = r._bb; if (b[0] > x + rad || b[2] < x - rad || b[1] > z + rad || b[3] < z - rad) continue; fn(r); }
    }
  }
  pip(x, z, ring) {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
    return c;
  }
  ringNear(x, z, ring) {
    let bd = 1e9, bx = 0, bz = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; bx = px; bz = pz; }
    }
    return [bx, bz, bd];
  }
  ringDist(x, z, ring) { return this.ringNear(x, z, ring)[2]; }
  nearestWall(x, z, rad, minD = 0) {
    let best = null, bd = 1e9;
    this.recsNear(x, z, rad, (r) => { const f = this.ringNear(x, z, r.outer); if (f[2] < bd && f[2] >= minD && this.clearLine(x, z, f[0] + (x - f[0]) * 2 / f[2], f[1] + (z - f[1]) * 2 / f[2])) { bd = f[2]; best = f; } });
    return best;
  }
  // unit direction from (x, z) to the nearest named street within 150 m (the side a building's entrance usually faces)
  streetDir(x, z) {
    const W = this.g.world; let bd = 150, best = null;
    for (const r of W.roads) {
      if (r[0] > 1 || !(r[3] >= 0)) continue;
      const f = r[2];
      for (let i = 2; i < f.length; i += 2) {
        const ax = f[i - 2] / 10, az = f[i - 1] / 10, bx = f[i] / 10, bz = f[i + 1] / 10;
        if (Math.min(ax, bx) > x + bd || Math.max(ax, bx) < x - bd || Math.min(az, bz) > z + bd || Math.max(az, bz) < z - bd) continue;
        const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
        if (d < bd && d > 1) { bd = d; best = [(px - x) / d, (pz - z) / d]; }
      }
    }
    return best;
  }
  // what is underfoot, as a cost: walks best, then plazas, cycle paths, lawn, parking; streets and crossings never
  under(x, z) {
    const S = this.g.surface; if (!S) return 3;
    const r = S.road(x, z);
    if (r === 3 || r === 4) return 0;
    if (r === 6) return 1.5;
    if (r === 5) return 2.5;
    if (r === 7) return 4;
    if (r >= 0) return 99;
    if (S.lawn(x, z)) return 5;
    // paved: a light plaza, or dark asphalt (a parking lot)
    const u = (x - S.b[0]) / S.b[2], v = (z - S.b[1]) / S.b[3];
    if (u >= 0 && u < 1 && v >= 0 && v < 1) { const i = (Math.floor(v * S.N) * S.N + Math.floor(u * S.N)) * 4, L = S.land; if (L[i] + L[i + 1] + L[i + 2] < 300) return 7; }
    return 1;
  }
  // free to stand: clear of every blocker by 0.9 m, off the carriageway (with a margin), not inside any building outline
  ok(x, z) {
    const col = this.g.collision;
    if (col.inside(x, z, 0.1)) return false;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (col.inside(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9, 0.1)) return false; }
    if (this.inStreet(x, z, 1.6)) return false;
    const st = this.g.street; if (st && st.parkLane && st.parkLane(x, z)) return false;   // (a parked car's place)
    let inB = false; if (this.g.buildings) this.recsNear(x, z, 0, (r) => { if (!inB && this.pip(x, z, r.outer)) inB = true; });
    return !inB;
  }
  // how many of 8 directions hit a blocker within 6 m (3 or more: a corner, a court or a walled pocket)
  boxed(x, z) {
    const col = this.g.collision; let n = 0;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); for (let t = 1; t <= 6; t++) if (col.inside(x + c * t, z + s * t, 0.1)) { n++; break; } }
    return n;
  }
  // (steps: over the last so many metres only what stands higher than a door's own steps is in the way)
  clearLine(x0, z0, x1, z1, steps = 0) {
    const col = this.g.collision, L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L);
    for (let i = 1; i < n; i++) { const t = i / n; if (col.inside(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, L * (1 - t) < steps ? 1.8 : 0.6)) return false; }
    return true;
  }
  // a hand-placed spot settled onto the nearest free walk within rad (or the nearest free point; or as given), clear
  // behind for someone facing yaw
  settle(x, z, rad, yaw = null) {
    let best = null, bs = 1e9;
    for (let r = 0; r <= rad; r += 0.75) {
      const n = r ? Math.max(8, Math.round(r * 5)) : 1;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = r * 0.6 + Math.min(this.under(px, pz), 6);
        if (s >= bs || !this.ok(px, pz)) continue;
        const t = s + (yaw === null ? 0 : this.behind(px, pz, yaw)); if (t < bs) { bs = t; best = [px, pz]; }
      }
      if (best && r * 0.6 >= bs) break;
    }
    return best || [x, z];
  }
  // the old search, kept as the last resort
  legacy(P, name) {
    const g = this.g, col = g.collision, cx = P.x, cz = P.z;
    const free = (x, z) => { if (col.inside(x, z, 0.1)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (col.inside(x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9, 0.1)) return false; } return true; };
    let best = null;
    for (let r = 0; r <= 110 && !best; r += 1.5) {
      const n = Math.max(8, Math.round(r * 0.9));
      for (let k = 0; k < n && !best; k++) { const a = k / n * Math.PI * 2 + r * 0.37, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (free(x, z) && !this.inStreet(x, z)) best = [x, z]; }
    }
    if (!best) best = [cx, cz + 6];
    const dx = cx - best[0], dz = cz - best[1];
    return { x: best[0], z: best[1], yaw: Math.hypot(dx, dz) > 1 ? Math.atan2(dx, -dz) : 0, name, how: 'legacy' };
  }
  // just outside a door, facing it (hero buildings start at their main entrance); clear of walls and off the road
  // (with landmarks still to be built near the door: provisional, see hand)
  atDoor(d, name) {
    const col = this.g.collision, yaw = Math.atan2(-d.nx, d.nz);
    const free = (x, z) => { if (col.inside(x, z, 0.1)) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (col.inside(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 0.1)) return false; } return true; };
    let s = null, bs = 1e9;
    [7, 5.5, 8.5, 4.5, 10, 3.2].forEach((t, i) => {   // (best first; a step to the side where a post or a rail stands behind)
      for (const u of [0, 1.3, -1.3]) {
        const x = d.x + d.nx * t - d.nz * u, z = d.z + d.nz * t + d.nx * u, S = this.g.surface, s0 = i + Math.abs(u) + (S && (S.steps(x, z) || S.steps(x + d.nx * 1.2, z + d.nz * 1.2) || S.steps(x + d.nx * 2.4, z + d.nz * 2.4)) ? 9 : 0);   // (nor on its steps, or at their top with their rail behind you)
        if (s0 >= bs || !free(x, z) || this.inStreet(x, z)) continue;
        const c = s0 + this.behind(x, z, yaw); if (c < bs) { bs = c; s = { x, z, yaw, name }; }
      }
    });
    if (!s) s = { x: d.x + d.nx * 2.2, z: d.z + d.nz * 2.2, yaw, name };
    if (!settled(this.g, d.x, d.z, 16)) {
      const I = this.g.interiors;
      this.hand('door:' + d.key + ':' + (d.door || 0), s, () => this.atDoor((I && d.key && I.doorOf(d.key, d.door || 0)) || d, name));
    }
    return s;
  }
  inStreet(x, z, pad = 0.8) {
    for (const L of this.g.activities.traffic.lines) {
      if (L.cls > 2) continue;
      if (!L.bb) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } L.bb = [x0, z0, x1, z1]; }
      const m = L.w * 0.5 + pad; if (x < L.bb[0] - m || x > L.bb[2] + m || z < L.bb[1] - m || z > L.bb[3] + m) continue;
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
    f.style.opacity = 1; this.going = true;   // (nothing to press E at any more: a race started now would be taken away with you)
    setTimeout(() => {
      this.going = false; if (g.fun && g.fun.races.run) g.fun.races.quit();
      g.sim.tp(s.x, s.z, s.yaw); g.player.setBike(false); g.player.speed = 0;
      g.hud.curPlace = null; g.hud.placeTimer = 0;
      bus.emit('travel', { name: s.name || '', x: s.x, z: s.z, via: 'fade' });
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
