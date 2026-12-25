// Ring races, Mario Kart time-trial style, three ways to run them: the hoverboard (rings threaded round and over the
// landmarks), the Illini Suit (swinging down the Campustown canyons) and the bike (a street circuit through
// Campustown traffic). A start pad with a 3-2-1 countdown (hold boost right at GO for a rocket start), ring-by-ring
// splits against your best, a ghost of your best run, gold / silver / bronze medals, all saved.
// Other players race with you without being online: finished runs go to the stats server (workers/stats/src/ghosts.js,
// only from copies that report, api.js), and a race start fetches the course's shared runs in the background and adds
// one of them as a second, amber ghost with its time on a tag. A friend's challenge link (share.js) sets a time to beat.
// Three computer racers (actors.js) run every race with you, paced to be near your own best. Flying well makes you faster
// (race-rules.js: flow): rings through the middle, slipstreams and near misses fill the bar under the clock, walls empty it.
import * as THREE from 'three';
import { fmtTime, ACORN, medalOf } from './ui.js';
import { isTouch } from '../config.js';
import { buildBike } from '../player.js';
import { bus } from '../bus.js';
import { API, REPORT, READ } from '../api.js';
import { prefetch } from '../gadgets/built.js';
import { say } from '../input.js';
import { GRID } from './start-rules.js';
import { racingLine, clearLine, bendLine, onLine, progress, paces, along, racerClock, newFlow, flowOn, flowHit, flowTick, MIDDLE, GateRun, aside, bends, heat, stars, STARS, ringNormals, missCosts } from './race-rules.js';
import { Hooks } from './swing-rules.js';
import { importRetry } from '../net.js';
import { BikeCourse } from './bike-course.js';
import { BIKE } from '../bike-moves.js';

const COURSE_R = 120;   // landmarks built around each stretch of a course as a race starts (streaming.js ARRIVE_R)

// ---- the course table. Plain data and arithmetic only between "<courses>" and "</courses>": tools/export-courses.mjs
// runs that part on its own to write workers/stats/src/courses.json, which the ghost server checks shared runs against
// (the build fails while that file is out of date).
// <courses>
// how each kind of race looks and starts. R: the default ring radius
export const MODES = {
  board: { name: 'Hoverboard', kick: 'Hoverboard race', col: '#5fe0ff', beam: [0.37, 0.88, 1], R: 5 },
  suit: { name: 'Illini Suit', kick: 'Illini Suit race', col: '#ff8a3d', beam: [1, 0.55, 0.22], R: 7 },
  bike: { name: 'Bike', kick: 'Bike race', col: '#8dff6a', beam: [0.5, 1, 0.38], R: 3.6 },
};
export const modeOf = (c) => c.mode || 'board';

// rings: [x, y, z, radius?]; pad: [x, z]; medals: [gold, silver, bronze] seconds. v: which layout this is, when it is not the first:
// medals won on an older one stay won, but times and shared runs are never compared across layouts (netId). from: where the race
// starts, when that is not on the pad; leap: the speed [forward, up] you leave it with at GO, plain and with a well-timed one;
// hooks: the balloons of a suit race, [x, y, z, length of the line], one over each ring but the last (swing-rules.js)
export const COURSES = [
  { id: 'quad', name: 'Quad Loop', blurb: 'Down the Main Quad, over Foellinger\'s dome, back up the west side and round the Altgeld tower.', diff: 1, pad: [-63, -299.5],
    rings: [[-62, 7, -262], [-60, 9, -198], [-40, 8, -150], [0, 7, -87], [0, 6, -20], [0, 14, 60], [-2, 35, 150, 6], [-62, 29, 85], [-80, 27, 15], [-84, 30, -105], [-70, 30, -238], [-95, 24, -268], [-40, 10, -300, 6]],
    medals: [44, 54, 70] },
  { id: 'cork', name: 'Altgeld Corkscrew', blurb: 'Spiral up round the chime tower, thread the crown ring over its roof, then glide down to the Alma Mater.', diff: 2, pad: [-131, -263],
    rings: null, medals: [28, 35, 45] },
  { id: 'eng', name: 'Engineering Sprint', blurb: 'Grainger, Beckman, the Siebel Center for Computer Science and a low skim down the Boneyard Creek.', diff: 2, pad: [20, -468],
    rings: [[20, 6, -500], [-40, 8, -552], [-5, 20, -606], [-5, 12, -650], [-12, 9, -710], [-8, 20, -800], [-8, 39, -930, 6], [100, 14, -905], [180, 31, -830], [180, 31, -745], [150, 22, -684], [40, 9, -685], [-100, 9, -685], [-150, 9, -682], [-150, 9, -600], [-148, 8, -520], [-120, 6, -432, 4.5], [-50, 5.5, -429, 4.5], [30, 5.5, -449, 4.5], [22, 6, -474, 9]],
    medals: [60, 80, 105] },
  { id: 'stad', name: 'Stadium Run', blurb: 'The long one: over the Main Library, through Memorial Stadium, onto the State Farm Center dome.', diff: 3, pad: [12, 222],
    rings: [[-30, 10, 240], [-142, 36, 287], [-340, 34, 430], [-460, 32, 515], [-600, 16, 600], [-745, 30, 725], [-745, 26, 805], [-745, 9, 880, 6], [-745, 31, 995], [-751, 42, 1100], [-751, 48, 1222, 7]],
    medals: [50, 66, 88] },
  // ---- Illini Suit
  { id: 'greenswing', v: 2, mode: 'suit', name: 'Green Street Swing', blurb: 'Leap off the roof of 309 Green and swing from balloon to balloon, down Green Street and around the Altgeld tower, into the leaves by the Alma Mater.', diff: 2, pad: [-574, -306], from: [-589, 82, -306.5], leap: [[11, 5], [17, 7]],
    hooks: [[-528, 50, -319.5, 43], [-412, 40, -323.5, 33], [-300, 40, -324.7, 33], [-192, 40, -326, 33], [-99.3, 44, -311.7, 37], [-56.6, 47.1, -230.7, 39.7], [-75.7, 37.9, -195.9, 31.5], [-116.2, 42.9, -194.3, 36.2]],
    rings: [[-534.2, 11, -318, 13], [-400, 12.5, -323.5, 13], [-292.5, 11, -325, 13], [-183.8, 11, -325.7, 13], [-78.1, 15, -306.9, 13], [-56.1, 13.7, -214.4, 13], [-77.1, 16.8, -194.2, 13], [-118.8, 12.8, -201.1, 13], [-127, 4, -309, 9]],
    medals: [24, 29, 50] },
  // ---- bike
  // alt: gates of a short cut, which count instead of the ring with their number; planks to hop: x, z, the way you ride, half their
  // width; sign: x, z, the way it faces, which way its arrow points (bike-course.js)
  { id: 'crit', v: 2, mode: 'bike', name: 'Campustown Crit', blurb: 'Eight corners between Green and John. Hold the skid, hop the planks, and take the short cut if you dare.', diff: 1, pad: [-245, -201],
    rings: [[-260, 2.3, -197.5, 4.2], [-271, 2.3, -210, 5], [-271.5, 2.3, -262], [-272.5, 2.3, -321, 5.5], [-340, 2.3, -324.5], [-402, 2.3, -324.5], [-444, 2.3, -319, 5.5], [-448, 2.3, -292], [-452, 2.3, -270, 5], [-481, 2.3, -265, 5], [-484.5, 2.3, -228], [-483, 2.3, -195, 5.5], [-410, 2.3, -190.5], [-320, 2.3, -190.5], [-222, 2.3, -190.5, 4.2]],
    alt: { 6: [-415, 2.3, -308, 4.5], 7: [-418, 2.3, -259, 5], 8: [-436, 2.3, -254], 9: [-465, 2.3, -251, 5], 10: [-469.5, 2.3, -222], 11: [-467, 2.3, -195, 5.5] },
    planks: [[-330, -324.5, -1.571, 2.2], [-376, -324.5, -1.571, 2.2], [-414.5, -286, 3.142, 2.4], [-444, -254, -1.571, 2.2], [-440, -190.5, 1.571, 2.2], [-370, -190.5, 1.571, 2.2], [-285, -190.5, 1.571, 2.2]], sign: [-424, -317.3, 1.571, -1],
    medals: [55, 63, 78] },
];
{ // the corkscrew: eight rings spiralling up round the tower, a crown ring over its roof, a long glide down
  const cx = -90.7, cz = -240.9, R = 24, c = COURSES[1], r = [];
  for (let i = 0; i < 8; i++) { const a = (-60 + i * 60) * Math.PI / 180; r.push([cx + R * Math.sin(a), 5.5 + i * 5.3, cz - R * Math.cos(a)]); }
  r.push([cx, 48, cz, 6], [-60, 38, -300], [-120, 26, -350], [-140, 15, -300], [-104, 8, -298, 6]);
  c.rings = r;
}
// </courses>
// what a course is called on the server and in a shared link, and where its ghost is kept: a new layout is a new name there
export const netId = (c) => (c.v > 1 ? `${c.id}-${c.v}` : c.id);
export const byNet = (id) => COURSES.find(c => netId(c) === id) || COURSES.find(c => c.id === id) || null;   // (an old link still leads to the race, on its new layout)
const KINDS = ['car', 'bus'];
const TELL = { out: 'Let go!', keep: `Keep holding ${say('<kbd>Space</kbd>', '<b>Hop</b>')}`, skid: `Hold ${say('<kbd>Space</kbd>', '<b>Hop</b>')} and turn: skid!`, hop: say('Tap <kbd>Space</kbd> to hop', 'Tap <b>Hop</b> now'),
  ease: say('Ease off: let go of <kbd>Shift</kbd>', 'Ease off: bring the stick in'),
  legs: say('Let go of <kbd>Shift</kbd>: save your legs', 'Bring the stick in: save your legs'), tired: 'Out of breath: pedal easy for a moment',
  go: { suit: say('Hold <kbd>Space</kbd> right on GO!', 'Hold <b>Swing</b> right on GO!'), any: say('Hold <kbd>Shift</kbd> right on GO!', 'Push the stick all the way up on GO!') }, soon: 'Too soon! Let go, then again on GO!' };
const whole = (t) => fmtTime(t).replace(/\.00$/, '');   // (a medal's time is a whole second)
const LOUD = 3.2;   // the ring's note over the race music (npm run sound)
const ORD = ['1st', '2nd', '3rd', '4th'], KICKED = { speed: 0.6, size: 0.22, life: 0.45, colors: ['#9fe8ff', '#ffe2a0'] };
const MEDAL = ['gold', 'silver', 'bronze'];
const MEDAL_PTS = { gold: 350, silver: 200, bronze: 100 };
const MINE = '#7fe6ff', THEIRS = '#ffb85c';   // your own ghost is ice blue; another player's is amber, with a time tag
const TAG_PX = 34;   // the tag's height on screen, in CSS pixels

// ---- other players' runs (workers/stats/src/ghosts.js). One request per course per session, in the background: a race
// never waits for it, and a failure (or nobody's runs yet) only means no second ghost: asked again a minute later.
const NET = new Map();   // course id -> { at, ok, p: Promise<{ best, today, recent } | null> }
function fetchGhosts(id) {
  if (!READ) return Promise.resolve(null);
  const o = NET.get(id);
  if (o && (o.ok !== false || performance.now() - o.at < 60000)) return o.p;
  const e = { at: performance.now(), ok: null };
  e.p = (async () => {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 4000);
    try { const r = await fetch(`${API}/ghost/${id}`, { signal: ac.signal, cache: 'no-store' }); const d = r.ok ? await r.json() : null; e.ok = !!(d && (d.best || (d.recent && d.recent.length))); return d; }
    catch { e.ok = false; return null; } finally { clearTimeout(to); }
  })();
  NET.set(id, e); return e.p;
}
const usable = (x) => x && Number.isFinite(x.t) && Array.isArray(x.rec) && x.rec.length >= 8 && x.rec.length % 4 === 0 && x.rec.every(Number.isFinite);
// Which one other run to race: your friend's (a challenge link with that time), else one a little faster than your best
// (or, before you have one, one between silver and bronze), else today's fastest, else whichever is nearest that pace.
// Never your own run coming back to you (same time as your best).
export function pickGhost(data, c, best, beat) {
  if (!data) return null;
  const runs = [];
  const add = (x, tag) => {
    if (!usable(x)) return;
    const same = runs.find(y => Math.abs(y.t - x.t) < 0.005 && y.rec.length === x.rec.length);
    if (same) same[tag] = true; else runs.push({ t: x.t, rec: x.rec, [tag]: true });
  };
  add(data.today, 'today'); add(data.best, 'ever'); for (const x of data.recent || []) add(x, 'recent');
  const pool = runs.filter(x => !(best && Math.abs(x.t - best) < 0.005));
  if (!pool.length) return null;
  const near = (want, ok) => { let p = null; for (const x of pool) if (ok(x) && (!p || Math.abs(x.t - want) < Math.abs(p.t - want))) p = x; return p; };
  const friend = beat && pool.find(x => Math.abs(x.t - beat) < 0.006);
  if (friend) return { ...friend, friend: true };
  const [, silver, bronze] = c.medals, want = best ? best * 0.96 : (silver + bronze) / 2;
  return (best ? near(want, x => x.t < best && x.t > best * 0.85) : near(want, x => x.t > silver * 0.9 && x.t < bronze * 1.15))
    || pool.find(x => x.today) || near(want, () => true);
}
// whose run it is, for its tag and the finish card
const whose = (o) => o.friend ? 'Your friend' : o.today ? 'Today\'s fastest' : o.ever ? 'Fastest ever' : 'Another player';

const CSS = `
.fun-card .vs.pl { color: #f4ead8; font-size: calc(14px * var(--s)); opacity: .92; }
#fun-race .rk { font-size: 1.45em; }
#fun-race .fl { display: inline-block; width: 150px; height: 7px; margin: 5px 8px 0; border-radius: 9px; background: rgba(12,22,40,.6); border: 1px solid rgba(244,234,216,.28); overflow: hidden; vertical-align: 1px; }
#fun-race .fl i { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, #5fe0ff, #ffd84d); } #fun-race .fl.go i { background: #ffd84d; box-shadow: 0 0 10px #ffd84d; } #fun-race .fl.legs i { background: linear-gradient(90deg, #7be08a, #d4ff7a); } #fun-race .fl.legs.go i { background: #ffd84d; } #fun-race .fl.legs.low i { background: #ff6a4a; }
.fun-card .vs { margin-top: 8px; font-weight: 700; font-size: calc(15px * var(--s)); line-height: 1.35; color: #ffd28a; }
/* (the medal is your time, the place is the race: said apart, so the two never look like one number) */
.fun-card .pc { font-weight: 800; font-size: calc(17px * var(--s)); color: #ffd84d; margin: 2px 0 4px; }
.fun-card .vs.win { color: #7dffa8; }
.fun-card .vs i { font-style: normal; display: inline-block; width: .7em; height: .7em; border-radius: 50%; margin-right: 7px; vertical-align: 0; box-shadow: 0 0 8px currentColor; }
`;

export class Races {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    // rings: one instanced draw call for the active course, plus a soft "portal" in the next ring
    const MAXR = 24;
    this.rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.075, 10, 56), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), MAXR);
    this.rings.count = 0; this.rings.frustumCulled = false; this.rings.name = 'fun-rings'; this.rings.setColorAt(0, new THREE.Color()); this.rings.renderOrder = 3;
    g.scene.add(this.rings);
    this.portal = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb347').multiplyScalar(0.25), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, forceSinglePass: true }));
    this.portal.visible = false; this.portal.renderOrder = 3; g.scene.add(this.portal);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf5a').multiplyScalar(1.6), toneMapped: false, fog: false }));
    this.arrow.visible = false; g.scene.add(this.arrow);
    // the way to go, as a stream of chevrons along the racing line ahead of you
    const ch = new THREE.BufferGeometry(); ch.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.75, 0.85, 0, -0.45, 0.85, 0, -0.05, 0, 0, 0.75, 0.85, 0, -0.05, 0, 0, 1.15, 0, 0, 0.75, -0.85, 0, -0.05, -0.85, 0, -0.45, 0, 0, 0.75, 0, 0, 1.15, -0.85, 0, -0.05], 3)); ch.rotateX(-0.65);   // (nose up: flat ones are a line from where you look)
    // (a speed star: five points, gold)
    { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, R = i % 2 ? 0.62 : 1.45; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * R, Math.cos(a) * R); } s.closePath();
      this.stars = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 }).translate(0, 0, -0.12), new THREE.MeshStandardMaterial({ color: '#ff9d00', emissive: '#c85a00', roughness: 0.5, metalness: 0, envMapIntensity: 0.3, fog: false }), 20); this.stars.count = 0; this.stars.frustumCulled = false; this.stars.name = 'speed-stars'; this.stars.castShadow = true; g.scene.add(this.stars); }
    this.chev = new THREE.InstancedMesh(ch, new THREE.MeshBasicMaterial({ color: new THREE.Color('#c9f4ff'), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }), 14);
    this.chev.setColorAt(0, new THREE.Color()); this.chev.count = 0; this.chev.frustumCulled = false; this.chev.renderOrder = 3; g.scene.add(this.chev);
    this.courses = COURSES; this.rivals = []; this.la = {}; this.finale = null; this.kind_ = {};
    this.ghost = this.buildGhost(MINE); this.ghost.visible = false; g.scene.add(this.ghost);
    // another player's run: amber, with a tag over it (built now, hidden, so its shaders compile with the rest at load)
    this.other = this.buildGhost(THEIRS, true); this.other.visible = false; g.scene.add(this.other);
    this.tagCv = document.createElement('canvas'); this.tagCv.width = 384; this.tagCv.height = 112;
    const tt = new THREE.CanvasTexture(this.tagCv); tt.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, sizeAttenuation: false }));
    this.tag.position.y = 2.05; this.tag.center.set(0.5, 0); this.tag.renderOrder = 7; this.other.add(this.tag);
    // start pads with a cyan beacon and a floating name
    this.pads = COURSES.map(c => this.buildPad(c));
    for (const c of COURSES) { this.orient(c); const S = fun.s.races[c.id]; if (S && c.v > 1 && S.v !== c.v) { delete S.best; delete S.splits; S.v = c.v; try { localStorage.removeItem('uiuc.fun.ghost.' + c.id); } catch { /* none */ } } }   // (a new layout: the medal stays, the time starts again)
    this.streets = {}; bus.on('move', (e) => this.moved(e));   // (what stands on the bike race's streets; how a hop or a skid of yours went)
    this.shows = {};   // (the suit race's own scenery, made the first time you come near: swing-show.js)
    this.run = null; this.o = new THREE.Object3D(); this.col = new THREE.Color(); this.tmp = new THREE.Vector3(); this.tmp2 = new THREE.Vector3();
  }
  rec(id) {
    const c = COURSES.find(c => c.id === id), R = this.fun.s.races[id] || (this.fun.s.races[id] = { v: (c || {}).v });
    // (medal times have become kinder: what your best time is worth today, you have)
    if (c && R.best && R.v === c.v && !this.kind_[id]) { this.kind_[id] = 1; const o = ['gold', 'silver', 'bronze'], i = c.medals.findIndex(m => R.best <= m), h = o.indexOf(R.medal); if (i >= 0 && (h < 0 || i < h)) R.medal = o[i]; }
    return R;
  }
  // which way each ring faces, and what going past it costs
  orient(c) {
    const from = c.from || [c.pad[0], 1, c.pad[1]], pts = [from, ...c.rings];
    c.nn = ringNormals(from, c.rings); c.n = c.nn.map(n => new THREE.Vector3(...n)); c.miss = missCosts(from, c.rings, modeOf(c) === 'bike' ? 13 : 24);   // (tools/export-courses.mjs gives the server the same)
    if (c.alt) { const A = c.rings.map((q, i) => c.alt[i] || q), N = ringNormals(from, A); c.an = {}; c.ann = {}; for (const i in c.alt) { c.ann[i] = N[i]; c.an[i] = new THREE.Vector3(...N[i]); } }   // (the short cut's gates face its own way)
    c.len = 0; for (let i = 1; i < pts.length; i++) c.len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
  }
  buildPad(c) {
    const g = this.g, M = MODES[modeOf(c)], board = modeOf(c) === 'board', grp = new THREE.Group(); grp.position.set(c.pad[0], 0, c.pad[1]); grp.name = 'fun-pad';
    // the hoverboard hovers over a raised pad; on foot or on a bike it's a flat plate you can stand on
    const th = board ? 0.12 : 0.035;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, th, 6), new THREE.MeshStandardMaterial({ color: '#1c2738', roughness: 0.35, metalness: 0.7 }));
    top.position.y = th / 2; top.receiveShadow = true; grp.add(top);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(M.col).multiplyScalar(2), toneMapped: false }));
    ring.position.y = th + 0.02; grp.add(ring); grp.userData.ring = ring;   // 2 cm up: at 5 mm the pad's top showed through it from across the quad
    const beamG = new THREE.CylinderGeometry(0.5, 0.9, 18, 16, 1, true), cols = new Float32Array(beamG.attributes.position.count * 4);
    for (let i = 0; i < beamG.attributes.position.count; i++) { const t = (beamG.attributes.position.getY(i) + 9) / 18; cols.set([...M.beam, 0.42 * (1 - t)], i * 4); }
    beamG.setAttribute('color', new THREE.BufferAttribute(cols, 4));
    const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending, forceSinglePass: true }));   // additive: one draw looks the same
    beam.position.y = 9; grp.add(beam); grp.userData.beam = beam;
    // name label: what kind of race over the course name
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = 'rgba(13,26,48,0.94)'; x.beginPath(); x.roundRect(16, 12, 480, 104, 40); x.fill(); x.strokeStyle = M.col; x.lineWidth = 4; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = M.col; x.font = '800 22px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; x.letterSpacing = '4px'; x.fillText(M.kick.toUpperCase(), 256, 39);
    x.letterSpacing = '0px'; x.fillStyle = '#f4ead8';
    let fs = 40; x.font = `800 ${fs}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
    while (fs > 26 && x.measureText(c.name.toUpperCase()).width > 440) { fs -= 2; x.font = `800 ${fs}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; }
    x.fillText(c.name.toUpperCase(), 256, 80);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    sp.scale.set(3.2, 0.8, 1); sp.position.y = 3.1; sp.renderOrder = 6; grp.add(sp); grp.userData.label = sp;
    grp.visible = false; // until play starts (keeps the title flyover clean)
    g.scene.add(grp);
    return grp;
  }
  // solid: see-through amber rather than glowing (a glow all but vanishes against a sunlit lawn)
  buildGhost(col, solid) {
    const m = solid ? new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const g = new THREE.Group(); g.name = 'fun-ghost';
    const deck = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.1, 4, 10).rotateX(Math.PI / 2), m); deck.scale.y = 0.25; g.add(deck);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 4, 10), m); body.position.y = 0.85; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), m); head.position.y = 1.5; g.add(head);
    g.userData = { m, deck, body, head, bike: null };
    return g;
  }
  // a ghost rides what the race is run on: the board, a see-through bike (made the first time), or nothing (the suit)
  ghostFor(mode, G = this.ghost) {
    const u = G.userData;
    if (mode === 'bike' && !u.bike) {
      u.bike = buildBike({ lite: true }); u.bike.traverse(o => { if (o.isMesh) { o.material = u.m; o.castShadow = o.receiveShadow = false; } });
      G.add(u.bike);
    }
    u.deck.visible = mode === 'board'; if (u.bike) u.bike.visible = mode === 'bike';
    u.body.position.y = mode === 'bike' ? 1.12 : mode === 'suit' ? 0.95 : 0.85; u.head.position.y = u.body.position.y + 0.65;
  }
  // the tag over the other ghost: whose run it is, and its time
  drawTag(kick, time) {
    const x = this.tagCv.getContext('2d'), W = this.tagCv.width, H = this.tagCv.height, F = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(13,26,48,0.86)'; x.beginPath(); x.roundRect(5, 5, W - 10, H - 10, 32); x.fill();
    x.strokeStyle = THEIRS; x.lineWidth = 4; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = THEIRS; x.font = `800 21px ${F}`; x.letterSpacing = '3px'; x.fillText(kick.toUpperCase(), W / 2 + 1.5, 36);
    x.letterSpacing = '0px'; x.fillStyle = '#f4ead8'; x.font = `800 42px ${F}`; x.fillText(time, W / 2, 75);
    this.tag.material.map.needsUpdate = true;
  }
  // a friend's time to beat on this course, from a challenge link (share.js)
  target(c) { const ch = this.g.share && this.g.share.challenge; return ch && ch.id === c.id && ch.beat || null; }
  // the suit race's scenery: asked for near its pad, waited for at its start
  scenery(c) { const S = this.shows, k = c.id; return S[k] || (S[k] = importRetry(() => import('./swing-show.js'), import.meta.url).then(M => { const w = new M.SwingShow(this.fun, c); S[k].w = w; if (this.g.warmCompile) this.g.warmCompile(w.root); return w; }).catch(e => { S[k] = null; throw e; })); }
  goal() {
    const r = this.run; if (!r) return null;
    const ring = r.c.rings[Math.min(r.next, r.c.rings.length - 1)];
    return { label: `${r.c.name}: ${r.mode === 'suit' ? 'gate' : 'ring'} ${Math.min(r.next + 1, r.c.rings.length)} of ${r.c.rings.length}`, x: ring[0], z: ring[2] };
  }
  prompt(P) {
    if (this.run) return null;
    for (const c of COURSES) {
      const d = Math.hypot(P.x - c.pad[0], P.z - c.pad[1]);
      if (d < 2.4) {
        const R = this.rec(c.id);
        return { d: d - 0.4, label: `${MODES[modeOf(c)].kick}: ${c.name}${R.best ? ` · best ${fmtTime(R.best)}${R.medal ? ' ' + R.medal : ''}` : ''}`, onInteract: () => this.start(c) };
      }
    }
    return null;
  }
  // something is still on its way (the balloons, the suit): the race starts when it is there, if you are too
  later(p, c, again, no) { const at = this.g.player.pos.clone(); p.then(() => { if (!this.run && this.g.state === 'play' && !this.g.indoors && this.g.player.pos.distanceTo(at) < 12) this.start(c, again); }, no); }
  start(c, again = false) {
    const fun = this.fun, g = this.g, P = g.player;
    if (g.social && g.social.jobs.game) { g.hud.toast('Busy', 'Finish your current game first.', 2500); return; }
    if (g.activities.pp) { g.hud.toast('Not now', 'Finish your passing period first!', 3000); return; }
    if (fun.golf.round) fun.golf.end(true);
    if (fun.quests.timed()) { g.hud.toast('Busy', 'Finish your timed quest first!', 3000); return; }
    // onto the board, the bike, or into the plain Illini Suit (Boosted would make the medal times meaningless)
    const mode = modeOf(c), G = g.gadgets;
    this.prep = true; setTimeout(() => { this.prep = false; }, 4000); if (G && G.ui && G.ui.cardT > 0) G.ui.cardT = 0.001;   // (the suit's own card of keys would lie over the race)
    if (mode !== 'board' && G && G.air.mode) G.air.toGround();
    if (mode === 'board') P.setBoard(true);
    else if (mode === 'bike') { if (!P.riding && !P.setBike(true)) { g.hud.toast('Not yet', 'Come down to the ground first, then get on the bike.', 2600); return; } }
    else {
      if (!G || G.tf.busy) return;
      if (!G.suit.on && !G.suit.ready(P.char)) { this.later(G.suit.prepare(P.char), c, again); return; }
      if (!G.suit.on) G.setSuit(true);
      if (!G.suit.on) { g.hud.toast('Not yet', 'Come down to the ground first, then suit up.', 2600); return; }
      if (G.suit.boosted) G.setBoosted(false);
    }
    const sc = c.hooks ? this.shows[c.id] : null, show = sc && sc.w; if (c.hooks && !show) { g.hud.toast('One moment', 'Filling the balloons. The race starts by itself.', 3000); this.later(this.scenery(c), c, again, () => g.hud.toast('Not yet', 'The balloons did not load. Check your connection and try again.', 3000)); return; }
    const f = c.rings[0], yaw = Math.atan2(f[0] - c.pad[0], -(f[2] - c.pad[1]));
    P.pos.set(c.pad[0], mode === 'board' ? 0.75 : 0, c.pad[1]); P.facing = yaw; g.rig.yaw = yaw; g.rig.pitch = 0.1; P.speed = 0; P.vy = 0; P.bvel.set(0, 0, 0);
    if (c.from) {   // up on the roof's edge, held there until GO
      const A = G.air, [fx, , fz] = c.from, y = A.floorAt(fx, fz, G.sky.floor(fx, fz, 200, 0.7)[0] + 0.3)[0]; P.pos.set(fx, y, fz); P.facing = Math.atan2(f[0] - fx, -(f[2] - fz)); g.rig.yaw = P.facing; g.rig.pitch = 0.3; A.take(); A.setMode('roof'); A.still = true; G.last.copy(P.pos); show.stand(y);
    }
    if (P._last) P._last.copy(P.pos);
    const R = this.rec(c.id);
    let ghost = null; try { const gd = JSON.parse(localStorage.getItem('uiuc.fun.ghost.' + c.id) || 'null'); if (gd && gd.length) ghost = gd; } catch { /* none */ }
    this.ghostFor(mode);
    const beat = this.target(c);
    this.finale = null; this.lineUp(c, mode, R.best);
    const run = this.run = { c, mode, t: again ? -2.05 : -3.4, flow: newFlow(), S: 0, pen: 0, gates: new GateRun(c.rings, c.nn, MODES[mode].R, mode === 'bike', c.alt, c.ann), at0: new THREE.Vector3(), at1: new THREE.Vector3(), show, street: null, skids: 0, golds: 0, hops: 0, hot: 0, stars: null, starT: null, stars_: 0, medal0: R.medal === 'gold', tired: false, hooks: null, row: 0, rowBest: 0, perfects: 0, tips: 0, rank: 1, draft: 0, calm: 0, next: 0, splits: [], rec: [], pf: P.facing, prev: P.pos.clone(), ghost, best: R.best, bestSplits: R.splits || null, rocket: null, last: null, passT: [], cd: 4, beat, other: null };
    this.rings.count = show ? 0 : c.rings.length; this.after = null; for (const k in this.shows) { const w = this.shows[k] && this.shows[k].w; if (w && w !== show) w.close(); }
    document.body.classList.toggle('swing-race', mode === 'suit'); P.bm.race = mode === 'bike'; P.bm.reset(); const B = mode === 'bike' ? this.streets[c.id] || (this.streets[c.id] = new BikeCourse(g, c)) : null; run.street = B; if (B) B.open();
    if (show) { const E = c.rings[c.rings.length - 1], H = run.hooks = new Hooks(c.hooks, { x: E[0], y: E[1], z: E[2] }); show.open(); H.onCatch = (i) => this.caught(run, i); H.onLet = (i, how) => this.letGo(run, i, how); }
    this.fun.gameHud.open(this, [{ id: 'retry', label: 'Retry', key: 'R', code: 'KeyR', fn: () => this.restart() }, { id: 'quit', label: 'Quit', key: 'Backspace', code: 'Backspace', fn: () => this.quit() }]);
    const small = R.best && R.best > c.medals[0] ? `Best ${fmtTime(R.best)}` : '';   // (the medal to go for is on the line above)
    this.fun.gameHud.set(fmtTime(0), `${c.rings.length} ${mode === 'suit' ? 'gates' : 'rings'}`, small);
    const how = R.best || again ? '' : { board: say('Look to steer · Space climbs · C drops · Shift boosts', 'Drag to steer · Up climbs · Down drops'), bike: say('Hold <kbd>Space</kbd> in a corner to skid, let go to shoot out of it', 'Hold <b>Hop</b> in a corner to skid, let go to shoot out of it'), suit: '' }[mode]; if (how) { this.fun.gameHud.set(null, null, how); run.how = how; }
    if (!again) fun.ui.showSplash(mode === 'board' ? 'Ring race' : MODES[mode].kick, c.name, beat ? `Beat your friend's ${fmtTime(beat)}` : '', '', true);
    this.fun.gameHud.goal(beat ? `Beat ${fmtTime(beat)}` : this.next(c, R));
    fun.track();
    bus.emit('race', { id: c.id, phase: 'start' });
    this.ahead(run);
    // another player's ghost joins when the server answers (the countdown doesn't wait; it can join mid-race)
    fetchGhosts(netId(c)).then((d) => {
      if (this.run !== run) return;
      const o = pickGhost(d, c, R.best, beat); if (!o) return;
      run.other = o; this.ghostFor(mode, this.other); this.drawTag(whose(o), fmtTime(o.t));
    }).catch(() => { /* no ghost */ });
  }
  // the next thing to beat on this course
  next(c, R) { const i = R.best ? c.medals.filter(m => R.best <= m).length : 0; return i < 3 ? `${['Bronze', 'Silver', 'Gold'][i]} ${whole(c.medals[2 - i])}` : `Best ${fmtTime(R.best)}`; }
  // the landmarks along the course, built in the order you'll meet them (the pad first) while the countdown runs and
  // you race, one stretch at a time so a trip somewhere else never waits behind the whole course (streaming.js)
  async ahead(run) {
    const c = run.c; let px = Infinity, pz = Infinity;
    for (const [x, z] of [c.from ? [c.from[0], c.from[2]] : [c.pad[0], c.pad[1]], ...c.rings.map(r => [r[0], r[2]])]) {
      if (this.run !== run) return;   // (quit, or restarted: that run asks again)
      if (Math.hypot(x - px, z - pz) < 70) continue;   // (rings close together: one ask covers them)
      px = x; pz = z;
      await prefetch(this.g, x, z, COURSE_R);
    }
  }
  restart() { const c = this.run && this.run.c; if (!c) return; this.stop(); this.start(c, true); }
  quit() { if (!this.run) return; bus.emit('race', { id: this.run.c.id, phase: 'quit' }); this.stop(); this.g.hud.toast('Race', 'Race abandoned. The pad is always there.', 2600); }
  stop() {
    this.stars.count = 0; if (this.run) { if (this.run.street) this.run.street.close(); this.g.player.bm.race = false; document.body.classList.remove('swing-race'); if (this.g.activities && this.g.activities.traffic) this.g.activities.traffic.race = null; const A = this.g.activities, G = this.g.gadgets; this.g.player.boost = A && A.luck > 0 ? 1.12 : 1; if (G) { G.hooks = null; G.air.still = false; } if (this.run.show) { this.after = { w: this.run.show, t: 0 }; for (const x of this.run.show.riders) x.line.off(); } }
    for (const v of this.rivals) v.a.hide(); this.chev.count = 0;
    this.run = null; this.rings.count = 0; this.portal.visible = false; this.arrow.visible = false; this.ghost.visible = false; this.other.visible = false;
    this.fun.gameHud.close(this);
  }
  // ---- the computer racers: on the grid beside you, then along the racing line, each in their own lane
  lineUp(c, mode, best) {
    const g = this.g, L = c.line = racingLine(c.from ? [c.from[0], c.from[2]] : c.pad, c.rings, mode === 'bike' ? 0 : 1); if (mode === 'bike') L.y.fill(0); if (g.activities && g.activities.traffic) g.activities.traffic.race = mode === 'bike' ? L : null;   // (cars on it pull over: traffic.js)
    const T = paces(c.medals, best), n = g.quality && g.quality.props < 0.6 ? 2 : 3, R = MODES[mode].R, lanes = [-0.34, 0.36, -0.1];
    for (const v of this.rivals) v.a.hide();
    this.rivals = Array.from({ length: n }, (_, i) => ({ a: g.fun.actors.get(i), T: T[i], clock: 0, s: 0, lat: 0, lane: lanes[i] * R, grid: GRID[i], p: {}, done: false, f: null, owe: 0 }));
    const w = c.hooks && this.shows[c.id] && this.shows[c.id].w; if (w) this.rivals.forEach((v, i) => { const r = w.rider(i, v), o = {}; v.lane = [-2.7, 2.9, 5][i]; v.grid = [-2.4, 2.4, 4.7][i]; if (r.line0 !== L) { r.line0 = L; r.S = new Float32Array(r.n); let k = 0, s = 0; for (let j = 0; j < r.n; j++) { w.at(r, j / (r.n - 1), o); while (k < L.at.length - 1) { const q = c.rings[k], n = c.nn[k]; if ((o.x - q[0]) * n[0] + (o.z - q[2]) * n[2] > 0 && Math.hypot(o.x - q[0], o.z - q[2]) < 60) k++; else break; } r.S[j] = s = Math.max(s, progress(L, k, o.x, o.y, o.z)); } } });   // (how far along the course each moment of a flight is)
    for (const v of this.rivals) { v.a.show(mode === 'suit' ? null : mode); v.a.tagFar = 90; v.a.drawTag(); }
  }
  // near a pad the racers get ready, so nothing is built (or compiled) while the countdown runs
  ready(mode) { const k = 'got' + mode; if (this[k]) return; this[k] = true; const g = this.g, n = g.quality && g.quality.props < 0.6 ? 2 : 3; for (let i = 0; i < n; i++) g.fun.actors.get(i).prepare(mode === 'suit' ? null : mode); }
  moveRivals(dt, r) {
    const g = this.g, P = g.player, L = r.c.line, mode = r.mode, racing = r.t > 0;
    for (const v of this.rivals) {
      if (v.done) continue;
      if (racing) { v.clock += racerClock(dt, v.s - r.S, !r.best); if (v.owe > 0) { const o = Math.min(v.owe, dt * 0.45); v.owe -= o; v.clock += o; } v.s = v.r && r.show ? this.sOf(v) : along(L.L, v.T, v.clock); if (v.clock >= v.T) { v.done = true; v.t = r.t; v.a.hide(); continue; } }
      if (r.show) { this.swingRival(dt, r, v, racing); continue; }
      const p = onLine(L, v.s, v.p), rx = -p.dz, rz = p.dx, k = Math.min(1, v.s / 40);
      let want = v.lane;
      if (racing && Math.abs(v.s - r.S) < 4) { const lp = (P.pos.x - p.x) * rx + (P.pos.z - p.z) * rz; if (Math.abs(lp - v.lat) < 1.8 && Math.abs(P.pos.y - p.y) < 2) want = lp + (v.lat >= lp ? 2.2 : -2.2); }   // (they give you room)
      v.lat = racing ? v.lat + (want - v.lat) * Math.min(1, dt * 1.8) : v.grid;
      const lat = v.grid * (1 - k) + v.lat * k, f = Math.atan2(p.dx, -p.dz); let d = v.f == null ? 0 : f - v.f; d = Math.atan2(Math.sin(d), Math.cos(d)); v.f = v.f == null ? f : v.f + d * Math.min(1, dt * 7);
      const sp = racing ? L.L / v.T : 0, y = p.y + (mode === 'suit' ? Math.sin(v.s / 17) * 2.2 : mode === 'bike' ? 0 : Math.sin(g.fun.t * 2 + v.lane) * 0.08 + (v.s < 6 ? -0.3 : 0));
      v.x = p.x + rx * lat; v.z = p.z + rz * lat; v.y = y + (r.street ? r.street.hop(v.x, v.z) : 0); v.a.at(dt, v.x, y, v.z, v.f, sp, dt ? d / Math.max(dt, 0.004) * Math.min(1, dt * 7) : 0, mode === 'suit' && v.s > 3 ? 1 : 0);
    }
  }
  // a racer in the suit: along their own recorded flight, a little to one side of it, and out of your way
  sOf(v) { const S = v.r.S, k = Math.max(0, Math.min(v.r.n - 1.001, v.clock / v.T * (v.r.n - 1))), i = Math.floor(k); return S[i] + (S[i + 1] - S[i]) * (k - i); }
  swingRival(dt, r, v, racing) {
    const w = r.show, u = racing ? v.clock / v.T : 0, a = w.at(v.r, u, this.q0 || (this.q0 = {})), h = a.h, x = a.x, y = a.y, z = a.z, e = 0.5 / v.r.n, b = w.at(v.r, u + e, this.q1 || (this.q1 = {})), k = racing ? v.clock / v.T / Math.max(dt, 0.004) : 0, T = e * v.T, vx = (b.x - x) / T, vy = (b.y - y) / T, vz = (b.z - z) / T, P = this.g.player.pos;
    const hs = Math.hypot(vx, vz) || 1, go = Math.min(1, v.clock / 1.6); let want = v.lane; if (racing) { const q = (P.x - x) * -vz / hs + (P.z - z) * vx / hs; if (Math.hypot(P.x - x, P.y + 1 - y, P.z - z) < 7 && Math.abs(q - v.lat) < 2.2) want = q + (v.lat >= q ? 2.8 : -2.8); } v.lat += (want - v.lat) * Math.min(1, dt * 1.8);
    v.x = x - vz / hs * v.lat * go; v.z = z + vx / hs * v.lat * go + v.grid * (1 - go); v.y = y; w.fly(dt, v, v.x, y, v.z, racing ? vx : 0, racing ? vy : 0, racing ? vz : 0, racing ? h : -1);
  }
  // ---- the suit race's moments: a balloon caught, let go of
  caught(r, i) {
    const fun = this.fun; r.show.caught(i); fun.sfx.boing(i); if (this.g.rig.fovKick !== undefined) this.g.rig.fovKick += 3; r.held = r.t;
  }
  letGo(r, i, how) {
    const fun = this.fun, A = this.g.gadgets.air, p = A.com; r.show.let(i, how > 1); r.row = how > 1 ? r.row + 1 : 0; r.rowBest = Math.max(r.rowBest, r.row);
    if (how < 2) { if (how === 0 && r.perfects < 2) r.late = r.t; return; }
    r.perfects++; fun.sfx.ring(Math.min(12, r.row + 1), LOUD); fun.sfx.pop(); if (A.H.hooks) A.H.hooks.word = r.row > 1 ? `Perfect x${r.row}` : ''; if (r.row % 3 === 0) { fun.sfx.sparkle(); fun.sfx.crowd(1.2); } if (this.g.rig.fovKick !== undefined) this.g.rig.fovKick += 12;
    fun.fx.burst('star', p.x, p.y, p.z, 46, { speed: 12, up: 0, spread: 3, size: 0.4 }); fun.fx.burst('confetti', p.x, p.y, p.z, 26, { speed: 8, up: 0.3, spread: 2 });
  }
  // what to do now, in as few words as there are: until you have let go well twice
  tip(r) {
    const A = this.g.gadgets.air, H = r.hooks, k = say('<kbd>Space</kbd>', 'Swing'); if (r.perfects > 1 && !r.first && !r.lost) return '';
    if (A.hook) { if (A.gold) return 'Let go!'; return A.vel.y > 1 && A.com.y < A.pivot.y ? (r.t - (r.late || -9) < 5 ? 'Let go on the gold arrows' : 'Let go on the gold arrows') : `Keep holding ${k}`; }
    if (r.lost && !r.look) return 'Steer to the arrow';   // (a let go gone wrong: no balloon within reach)
    if (!A.mode || A.mode === 'roof' || A.mode === 'land' || A.mode === 'wall') return `Hold ${k} to get back up`;
    return this.g.gadgets.ctlObj.swingHeld ? '' : `Hold ${k} to catch the balloon`;
  }
  // flow: what you just did well (or the wall you just met), and the speed it is worth this frame
  flows(dt, r) {
    if (r.show) return; const g = this.g, P = g.player, fun = this.fun, f = r.flow, G = g.gadgets, V = r.mode === 'suit' && G ? Math.hypot(G.air.vel.x, G.air.vel.z) : P.speed;
    // a wall: most of your speed gone at once
    if (r.v0 > 12 && V < r.v0 * 0.55 && r.t > 1) { flowHit(f); fun.ui.callout('Ouch!', '#ff9a7a'); fun.sfx.thud(); }
    r.v0 = V; r.calm -= dt; const B = r.mode === 'bike' ? P.bm : null; if (B) this.street(dt, r, B);
    // the slipstream: close behind a racer for a moment, then out it shoots you
    let on = false; for (const v of this.rivals) { if (v.done) continue; const gap = v.s - r.S; if (gap > 2 && gap < 13 && Math.hypot(v.x - P.pos.x, v.z - P.pos.z) < 13 && Math.abs((v.x - P.pos.x) * -v.p.dz + (v.z - P.pos.z) * v.p.dx) < 2.6 && Math.abs(v.y - P.pos.y) < 3) on = true; }
    if (B && !on) on = this.behind(P, r);
    r.draft = on && V > 6 ? r.draft + dt : Math.max(Math.min(0, r.draft + dt), r.draft - dt * 2);   // (after one the next takes a while: on a bike nobody lives in a slipstream)
    if (r.draft > 0.8) { r.draft = B ? -5 : -1.5; flowOn(f, 'slip'); if (B) B.give('slip'); fun.ui.callout('Slipstream!', '#9fe8ff'); fun.sfx.whoosh(); }
    // a near miss: something solid within arm's reach at speed, and it stays a miss
    const quick = r.mode === 'bike' ? 11 : r.mode === 'suit' ? 28 : 19;
    if (r.calm <= 0 && V > quick && (r.beat8 = (r.beat8 || 0) + 1) % 2 === 0) {
      const fx = Math.sin(P.facing), fz = -Math.cos(P.facing), x = P.pos.x, z = P.pos.z, y = P.pos.y + 0.6, reach = 1.5; let hit = g.collision.inside(x - fz * reach, z + fx * reach, y) || g.collision.inside(x + fz * reach, z - fx * reach, y);
      if (!hit && y < 7) g.trees.forEachNear(x, z, 3, (tx, tz, th) => { if (y < th * 0.4 && Math.hypot(tx - x, tz - z) < 1.9) hit = true; });
      if (B && this.car < 2.7) hit = this.car > 1.1;
      if (hit) r.near = 0.22; else if (r.near > 0 && (r.near -= dt * 2) <= 0) { r.calm = 2.5; flowOn(f, 'close'); if (B) B.give('close'); fun.ui.callout('Close call!', '#ffd28a'); fun.sfx.whoosh(); }
    } else if (V < quick * 0.8) r.near = 0;
    const k = flowTick(f, dt), A = g.activities; if (r.mode !== 'suit') P.boost = (A && A.luck > 0 ? 1.12 : 1) * k;
    if (f.kick > 0 && r.mode === 'board') P.speed = Math.min(28 * P.boost, P.speed + 16 * dt);
    if (f.kick > 0) fun.fx.emit('spark', P.pos.x, P.pos.y + 0.2, P.pos.z, KICKED);
  }
  // the bike race's street this frame: planks, and legs that give out
  street(dt, r, B) {
    const fun = this.fun, P = this.g.player, k = r.street && r.street.step(dt, r.at0, P.pos, P.pos.y, P.speed);
    if (k === 'over') { B.give('hop'); flowOn(r.flow, 'close'); r.hops++; fun.ui.callout('Over!', '#9dffb0'); fun.sfx.ring(Math.min(12, 2 + r.hops), LOUD); if (this.g.rig.fovKick !== undefined) this.g.rig.fovKick += 5; }
    else if (k === 'hit') { P.speed *= 0.35; B.legs = Math.max(0, B.legs - BIKE.legs.plank); r.v0 = P.speed; flowHit(r.flow); fun.ui.callout('Hop those!', '#ffb27a'); fun.sfx.clank(); }
    if (B.tired && !r.tired) fun.sfx.fail(); r.tired = B.tired;
  }
  // a hop or a skid just done (bike-show.js says so)
  moved(e) { const r = this.run; if (!r || r.mode !== 'bike' || r.t < 0 || e.k !== 'skid') return; r.skids++; if (e.gold) r.golds++; flowOn(r.flow, e.gold ? 'slip' : 'close'); this.fun.ui.callout(e.gold ? 'Golden skid!' : 'Nice skid!', e.gold ? '#ffd84d' : '#ffb04a'); if (e.gold) this.fun.sfx.sparkle(); }
  // close behind a car or a bus that is going your way? (and this.car: how far to your side the nearest one is)
  behind(P, r) {
    if ((r.look8 = (r.look8 || 0) + 1) % 4) return this.tow; this.tow = false; this.car = 9; const A = this.g.activities, K = A && A.traffic && A.traffic.kinds; if (!K) return false; const fx = Math.sin(P.facing), fz = -Math.cos(P.facing);
    for (const k of KINDS) { const L = K[k] && K[k].agents; if (L) for (const a of L) { if (a.parked || a.x == null) continue; const dx = a.x - P.pos.x, dz = a.z - P.pos.z; if (dx * dx + dz * dz > 196) continue; const u = dx * fx + dz * fz, s = Math.abs(dx * -fz + dz * fx); if (u > 2 && u < 13 && s < 1.7) this.tow = true; if (Math.abs(u) < 2.5) this.car = Math.min(this.car, s); } }
    return this.tow;
  }
  // one line of advice, big, while there is something to learn: the bend you are too fast for
  advice(r) {
    const P = this.g.player, T = TELL; if (r.t < 1) return '';
    if (r.mode === 'bike') { if (r.skids < 2 && (r.hot > 0 || P.bm.side)) return P.bm.side ? (P.bm.level ? T.out : T.keep) : T.skid; if (r.street && r.hops < 1 && r.street.ahead(P.pos, P.facing, 16)) return T.hop;
      const B = P.bm, low = B.tired ? 2 : B.sprinting && B.legs < 0.3 ? 1 : 0; if (low > (r.low || 0) && !r.medal0) r.lowT = 1.9; r.low = B.legs > 0.6 ? 0 : Math.max(low, r.low || 0); return (r.lowT = (r.lowT || 0) - (r.dt || 0)) > 0 ? (r.low > 1 ? T.tired : T.legs) : ''; }
    return r.hot > 0 && P.speed > 20 && !r.medal0 ? T.ease : '';
  }
  // speed stars between rings far apart (race-rules.js)
  starry(dt, r) {
    const L = r.c.line, M = this.stars, o = this.o, P = this.g.player.pos, t = this.fun.t; if (!r.stars) { const C = this.g.collision; r.stars = stars(L, (x, y, z) => { for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (C.inside(x + a, z + b, y - 0.5) || C.inside(x + a, z + b, y + 1)) return false; return true; }).slice(0, M.instanceMatrix.count); r.starT = r.stars.map(() => 0); }
    for (let i = 0; i < r.stars.length; i++) {
      const q = r.stars[i];
      if (!r.starT[i] && Math.hypot(P.x - q[0], P.y - q[1], P.z - q[2]) < STARS.reach) { r.starT[i] = t; r.stars_++; flowOn(r.flow, 'slip'); this.fun.sfx.ring(Math.min(12, 3 + r.stars_), LOUD); this.fun.sfx.whoosh(); this.fun.fx.burst('star', q[0], q[1], q[2], 14, { speed: 6, up: 0, spread: 3, size: 0.3 }); if (this.g.rig.fovKick !== undefined) this.g.rig.fovKick += 8; }
      const a = r.starT[i] ? Math.max(0, 1 - (t - r.starT[i]) * 5) : 1; o.position.set(q[0], q[1] + Math.sin(t * 2.2 + i) * 0.15, q[2]); o.rotation.set(0, t * 2.4 + i, 0); o.scale.setScalar(a); o.updateMatrix(); M.setMatrixAt(i, o.matrix);
    } M.count = r.stars.length; M.instanceMatrix.needsUpdate = true;
  }
  // the chevrons: every 7 m along the line from just ahead of you to a little past the next ring
  guide(r) {
    if (r.show) { this.chev.count = 0; return; }
    const L = r.c.line, C = this.chev, o = this.o, col = this.col; let n = 0; const step = 7, end = Math.min(L.L, r.S + 95), M = r.mode === 'bike' ? 0.6 : -0.7;
    if (!L.k && r.clear) bends(L); const V = r.t > 0 ? this.g.player.speed : 0; let hot = 0;   // (orange where you are too fast for the bend: ease off, or skid)
    for (let s = Math.ceil((r.S + 9) / step) * step + (this.fun.t * 9 % step); s < end && n < 14; s += step) {
      const p = onLine(L, s, this.la), a = Math.min(1, (s - r.S - 8) / 14) * Math.min(1, (r.S + 95 - s) / 45); if (a <= 0) continue;
      o.position.set(p.x, p.y + M, p.z); this.tmp.set(p.x + p.dx, p.y + M + p.dy, p.z + p.dz); o.up.set(0, 1, 0); o.lookAt(this.tmp); o.scale.setScalar((r.mode === 'bike' ? 0.8 : 1) * a); o.updateMatrix(); C.setMatrixAt(n, o.matrix); const h = L.k ? heat(r.mode, V, L.k[p.i]) : 0; if (h > 1 && s - r.S < 14 + V * 1.1) hot = Math.max(hot, h); if (h > 0.85) col.setRGB(1.25, h > 1.1 ? 0.3 : 0.62, 0.06); else col.setRGB(0.55, 0.95, 1.1); C.setColorAt(n++, col);
    }
    r.hot = hot > 1.05 ? 0.7 : Math.max(0, (r.hot || 0) - 0.016);
    C.count = n; C.instanceMatrix.needsUpdate = true; if (C.instanceColor) C.instanceColor.needsUpdate = true;
  }
  update(dt) {
    const g = this.g, fun = this.fun, P = g.player, t = fun.t;
    if (this.finale && g.state === 'play') { this.finale.t -= dt; if (this.finale.t <= 0) { const f = this.finale.fn; this.finale = null; f(); } }
    // pads shimmer; labels only when near
    for (let i = 0; i < this.pads.length; i++) {
      const p = this.pads[i], d = Math.hypot(P.pos.x - p.position.x, P.pos.z - p.position.z);
      p.visible = d < 700 && (!this.run || this.run.c === COURSES[i]); if (d < 45 && !this.run && g.state === 'play') { this.ready(modeOf(COURSES[i])); if (COURSES[i].hooks && !this.shows[COURSES[i].id]) this.scenery(COURSES[i]).catch(() => {}); }
      p.userData.ring.rotation.y = t * 0.6; const L = p.userData.label; L.visible = d < 70 && !this.run;
      // (from further off the sign grows with the distance, so it can be read as soon as it shows)
      if (L.visible) { const k = Math.max(1, Math.min(4, g.camera.position.distanceTo(p.position) / 16)); L.scale.set(3.2 * k, 0.8 * k, 1); L.position.y = 2.7 + 0.4 * k; }
      p.userData.beam.visible = !this.run;   // (standing in it for the countdown, it's a wall of light)
    }
    const r = this.run; if (!r) { const a = this.after; if (a && g.state === 'play') { a.t += dt; a.w.update(dt, null, a.w.c.hooks.length, null); if (a.t > 25 || Math.hypot(P.pos.x - a.w.heap.position.x, P.pos.z - a.w.heap.position.z) > 260) { a.w.close(); this.after = null; } } return; }   // (the leaves and balloons stay a while after the finish)
    if (g.state !== 'play') return;
    const c = r.c, I = g.input, G = g.gadgets;
    // ----- countdown (board held on the pad)
    if (r.t < 0) {
      const before = r.t; r.t += dt;
      if (!c.from) { P.pos.x = c.pad[0]; P.pos.z = c.pad[1]; } if (r.mode === 'board') P.pos.y = Math.min(P.pos.y, 0.9); P.stun = 0.12; P.speed = 0; P.bvel.set(0, 0, 0);
      const n = Math.ceil(-r.t), nb = Math.ceil(-before);
      if (n !== nb && n >= 1 && n <= 3) { fun.ui.countdown(String(n)); fun.sfx.beep(); }
      const early = r.show ? ['Space', 'ShiftLeft', 'ShiftRight'].some(k => I.keys.has(k)) || G.mouse.r || G.mouse.l || G.ui.touch.swing : I.isSprint();   // (up on the roof: what swings, never a thumb that only pushes forward)
      if (!early) r.rocket = null;                                    // not holding boost
      else if (r.t <= -0.5) r.rocket = false;                                 // held too early: no rocket
      else if (r.rocket === null) r.rocket = true;                            // pressed inside the window
      this.fun.gameHud.set(null, null, r.t < 0 ? (r.rocket === false ? TELL.soon : TELL.go[r.mode] || TELL.go.any) : '', r.t < 0);   // (big, at the foot of the picture: the name of the race has no room for it on a small screen)
      if (r.t >= 0) {
        fun.ui.countdown('GO!', true); fun.sfx.beep(true); P.stun = 0;
        if (r.show) {   // off the edge: everybody leaps, a well-timed one goes further
          const A = G.air, [f, up] = c.leap[r.rocket === true ? 1 : 0]; A.still = false; A.facing = P.facing; A.vel.set(Math.sin(P.facing) * f, up, -Math.cos(P.facing) * f); A.setMode('air'); A.missCd = 0.35; G.audio.launch(); G.hooks = r.hooks;
          if (r.rocket === true) { A.startFlip(); fun.ui.callout('Perfect leap!', '#ffd28a'); fun.fx.burst('spark', P.pos.x, P.pos.y, P.pos.z, 30, { speed: 4 }); fun.sfx.whoosh(); }
        } else if (r.rocket === true) {
          const fx = Math.sin(P.facing), fz = -Math.cos(P.facing);
          if (r.mode === 'board') { const v = 36; P.speed = v; P.bvel.set(fx * v, 0, fz * v); }
          else if (r.mode === 'bike') P.speed = 20;
          fun.sfx.whoosh(); fun.ui.callout('Rocket start!', '#ffd28a');
          fun.fx.burst('spark', P.pos.x, P.pos.y, P.pos.z, 30, { speed: 4 });
        }
        r.t = 0; r.prev.copy(P.pos); r.pf = this.pose(); if (r.rocket === true) flowOn(r.flow, 'start');
      }
      if (!r.clear && r.t > -1.4) {   // (before GO, so no frame of the start is a long one)
        r.clear = true; if (r.mode === 'bike') bendLine(c.line, (x, z) => { g.trees.forEachNear(x, z, 1.5, (tx, tz) => { const dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz) || 0.01; if (d < 1.4) { x = tx + dx / d * 1.4; z = tz + dz / d * 1.4; } }); return g.collision.resolve(x, z, 1.1, 0); }); else if (!r.show) clearLine(c.line, (x, z, y) => { const w = g.collision.inside(x, z, y); return w ? w.h || 12 : 0; });   // (not the suit race: it starts inside a building's outline, and its rivals fly recordings measured on the line as it is; over any roof the smooth line would cut)
      }
      this.moveRivals(dt, r); this.guide(r); if (r.mode === 'board' && r.clear) this.starry(dt, r); if (r.show) r.show.update(dt, null, 0, null); else this.drawRings(dt); this.fun.gameHud.set(fmtTime(0));
      return;
    }
    // ----- racing (on what the race is run on, or it's over)
    const ok = r.mode === 'board' ? P.boarding : r.mode === 'bike' ? P.riding : G && G.suit.on && !P.boarding && !P.riding;
    if (!ok) {
      const why = r.mode === 'board' ? 'You stepped off the board.' : r.mode === 'bike' ? 'You got off the bike.' : P.boarding || P.riding ? 'Suit races are run in the suit alone.' : 'You took the Illini Suit off.';
      this.stop(); g.hud.toast('Race over', `${why} Back to the pad to try again.`, 3500); fun.sfx.fail(); return;
    }
    r.t += dt; r.dt = dt;
    // ghost recording (10 Hz) and playback
    // (recorded on exact 0.1 s marks, read between the last frame and this one, so a slow frame can't skew the ghost)
    while (r.rec.length * 0.025 <= r.t) this.sample(r, dt > 0 ? Math.max(0, 1 - (r.t - r.rec.length * 0.025) / dt) : 1);
    r.pf = this.pose();
    if (r.ghost) this.play(this.ghost, r.ghost, r.t);
    if (r.other && this.play(this.other, r.other.rec, r.t)) {
      // its tag: the same size on any screen (a phone held upright sees a taller field of view); it steps back when
      // the ghost is right on top of you, and all but vanishes while it sits behind the race HUD or anything else on
      // the screen (hudlayout.js)
      const cam = g.camera, T = this.tag, h = TAG_PX * 2 * Math.tan(cam.fov * Math.PI / 360) / ((cam.zoom || 1) * innerHeight);
      T.scale.set(h * this.tagCv.width / this.tagCv.height, h, 1);
      let a = Math.max(0.2, Math.min(1, (this.other.position.distanceTo(P.pos) - 2) / 6));
      const v = T.getWorldPosition(this.tmp); if (g.terrain) v.y += g.terrain.warp(v.x, v.z); v.project(cam);
      if (v.z < 1) {
        const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, hw = TAG_PX * 1.75;
        if (!g.hud.layout.free(x - hw, y - TAG_PX, x + hw, y)) a = Math.min(a, 0.12);
      }
      T.material.opacity = a;
    }
    // the rings (race-rules.js GateRun): through one, or past it, which costs a little and the race goes on
    const up = r.mode === 'suit' ? 1 : 0, bike = r.mode === 'bike', G1 = r.gates, H = r.hooks; r.at0.copy(r.prev).y += up; r.at1.copy(P.pos).y += up; r.prev.copy(P.pos);
    r.S = Math.max(r.S, progress(c.line, r.next, P.pos.x, P.pos.y, P.pos.z)); this.flows(dt, r); this.moveRivals(dt, r);
    if (H && H.on > G1.next) for (const e of G1.skipTo(H.on)) this.miss(r, e.i);   // (hanging from a balloon further on)
    for (const e of G1.step(dt, r.at0, r.at1)) { if (e.k === 'miss') this.miss(r, e.i); else this.pass(r, e.i); if (!this.run) return; }
    { const q = c.rings[r.next], R = q[3] || MODES[r.mode].R, d = Math.hypot(P.pos.x - q[0], bike ? 0 : P.pos.y + up - q[1], P.pos.z - q[2]); r.off = Math.min(r.off ?? 99, d / R); }
    if (H) { H.step(dt, r.next); const q = c.rings[r.next]; (H.aim = H.aim || {}).x = q[0]; H.aim.z = q[2]; r.look = G.air.mode === 'air' ? H.look(G.air.com, G.air.vel, G.air.vel.x, G.air.vel.z) : null; r.show.update(dt, G.air, r.next, r.look || (G.air.hook ? null : H.list[r.next] || null)); }
    // HUD: the clock, where you lie, the ring, how you compare with your best; and the flow bar once you are away
    let rank = 1; for (const v of this.rivals) if (v.done || v.s > r.S) rank++; if (rank !== r.rank) { if (rank < r.rank && r.t > 4) { fun.sfx.tick(); if (rank === 1 && r.t > (r.said || 0)) { r.said = r.t + 8; fun.ui.callout('You lead!', '#7dffa8'); } } r.rank = rank; }
    this.fun.gameHud.set(fmtTime(r.t));
    const tell = r.show ? '' : this.advice(r); if (tell) this.fun.gameHud.set(null, null, tell, true);
    else if (r.how && r.t > 1.2 && r.t < 8 && r.next < 2) this.fun.gameHud.set(null, null, r.how, true);   // (a big line at the foot of the picture, once the name of the race has gone)
    else if (r.show) { const t = this.tip(r); this.fun.gameHud.set(null, null, t || (r.row > 1 ? `Perfect release x${r.row}` : ''), !!t); }
    else if (r.t > 1.2 && r.mode === 'bike') { const B = P.bm, w = Math.round(B.legs * 20) * 5; this.fun.gameHud.set(null, null, `Legs<span class="fl legs${B.tired ? ' low' : B.push > 0.5 ? ' go' : ''}"><i style="width:${w}%"></i></span>`); }
    else if (r.t > 1.2) { const w = Math.round(r.flow.v * 20) * 5, ch = r.flow.chain; this.fun.gameHud.set(null, null, `Flow<span class="fl${r.flow.kick > 0 ? ' go' : ''}"><i style="width:${w}%"></i></span>${ch > 1 ? `x${ch}` : ''}`); }
    const last = r.last && r.t - r.last.at < 2.5 ? r.last : null;
    this.fun.gameHud.set(null, `${this.rivals.length ? `<b class="rk" style="color:${r.rank === 1 ? '#7dffa8' : '#ffd28a'}">${ORD[r.rank - 1]}</b> of ${this.rivals.length + 1} · ` : ''}${r.show ? 'Gate' : 'Ring'} ${Math.min(r.next + 1, c.rings.length)} / ${c.rings.length}${last && last.cost ? `<span class="sp" style="color:#ffb27a">+${last.cost.toFixed(1)}</span>` : last && last.delta != null ? `<span class="sp" style="color:${last.delta <= 0 ? '#7dffa8' : '#ff8a7a'}">${last.delta <= 0 ? '−' : '+'}${Math.abs(last.delta).toFixed(2)}</span>` : ''}`);
    // pointer to the next ring
    const nr = c.rings[Math.min(r.next, c.rings.length - 1)];
    if (H) { r.free = G.air.hook || G.air.mode !== 'air' ? 0 : (r.free || 0) + dt; r.lost = r.free > 1.2 && r.next < c.rings.length - 1; }
    const A = this.arrow, far = r.show ? 1.5 : 1, out = r.show ? 0.8 : 2.2; A.visible = !r.show || !!r.lost; A.scale.setScalar(1.25 * far);
    const dir = this.tmp.set(nr[0] - P.pos.x, nr[1] - P.pos.y - 1, nr[2] - P.pos.z).normalize();
    A.position.set(P.pos.x + dir.x * out, P.pos.y + (r.show ? 3 : 1.9) + dir.y * 0.6, P.pos.z + dir.z * out);   // (in the suit over your head: ahead of you it could be right before the camera)
    A.lookAt(A.position.x + dir.x, A.position.y + dir.y, A.position.z + dir.z);
    if (!r.show) this.drawRings(dt); this.guide(r); if (r.mode === 'board') this.starry(dt, r);
    if (r.t > 300) { this.stop(); g.hud.toast('Race over', 'Time ran out. Five minutes is a lot of minutes.', 3500); }
  }
  // one sample of the recording: x, y, z in decimetres and the facing in hundredths of a radian (the format the
  // ghost server checks, workers/stats/src/ghosts.js)
  pose() { const G = this.g.gadgets; return G && G.air.mode ? G.air.facing : this.g.player.facing; }
  // one ghost sample (x, y, z in decimetres, facing in centiradians), u of the way from last frame's pose to this one's
  sample(r, u = 1) {
    const P = this.g.player.pos, A = r.prev, f1 = this.pose(), f0 = r.pf, f = f0 + Math.atan2(Math.sin(f1 - f0), Math.cos(f1 - f0)) * u;
    r.rec.push(Math.round((A.x + (P.x - A.x) * u) * 10), Math.round((A.y + (P.y - A.y) * u) * 10), Math.round((A.z + (P.z - A.z) * u) * 10),
      Math.round(Math.atan2(Math.sin(f), Math.cos(f)) * 100));
  }
  // a recorded run played back at race time t; false once it has finished
  play(G, H, t) {
    const k = t / 0.1, i = Math.floor(k), f = k - i, n = H.length / 4;
    if (i >= n - 1) { G.visible = false; return false; }
    const a = i * 4, b = a + 4;
    G.visible = true;
    G.position.set((H[a] + (H[b] - H[a]) * f) / 10, (H[a + 1] + (H[b + 1] - H[a + 1]) * f) / 10, (H[a + 2] + (H[b + 2] - H[a + 2]) * f) / 10);
    G.rotation.y = Math.PI - H[a + 3] / 100;
    return true;
  }
  // past a ring without going through it: seconds on the clock (c.miss), and on you go. The others are given the same time, a little
  // at a time, so whoever is ahead on the screen is ahead
  miss(r, i) {
    const fun = this.fun, cost = r.c.miss[i]; r.t += cost; r.pen += cost; r.splits[i] = +r.t.toFixed(2); r.passT[i] = -9; r.next = r.gates.next; r.last = { at: r.t, cost }; for (const v of this.rivals) v.owe += cost;
    flowOn(r.flow, 'ring'); fun.ui.callout(`Missed one: +${cost % 1 ? cost.toFixed(1) : cost} s`, '#ffb27a'); fun.sfx.wrong();
  }
  pass(r, i) {
    const fun = this.fun, c = r.c, cut = r.gates.took === i, ring = cut ? c.alt[i] : c.rings[i];
    r.splits[i] = +r.t.toFixed(2); r.passT[i] = fun.t; r.next = r.gates.next;
    const delta = r.bestSplits && r.bestSplits[i] != null ? r.t - r.bestSplits[i] : null;
    r.last = { at: r.t, delta };
    if (r.show) {   // the arch comes loose; from a low one the street cheers
      fun.bump('rings'); fun.sfx.ring(Math.min(12, r.row), LOUD); fun.sfx.whoosh(); fun.sfx.pop(); if (this.g.gadgets.air.com.y < 9) fun.sfx.crowd(1.1);
      if (r.next >= c.rings.length) { this.finish(r); const A = this.g.gadgets.air; A.vel.multiplyScalar(0.1).y = -7; r.show.land(); } else { r.show.pass(i); fun.fx.burst('confetti', ring[0], 13, ring[2], 40, { speed: 11, up: 0.3, spread: 2.4 }); }
      return;
    }
    // through the middle: worth a push (and more flow the more of them in a row)
    const P = this.g.player.pos, R = ring[3] || MODES[r.mode].R, fine = aside(ring, cut ? c.ann[i] : c.nn[i], R, P.x, P.y, P.z, r.mode === 'bike') < MIDDLE;
    flowOn(r.flow, fine ? 'perfect' : 'ring');
    if (fine) { if (i < c.rings.length - 1 && r.mode !== 'suit') fun.ui.callout(r.flow.chain > 1 ? `Perfect x${r.flow.chain}` : 'Perfect!', '#ffd84d'); const V = r.mode === 'suit' && this.g.gadgets && this.g.gadgets.air.vel; if (V) { const k = Math.min(1.08, 53 / Math.max(1, Math.hypot(V.x, V.z))); if (k > 1) { V.x *= k; V.z *= k; } } }
    const rig = this.g.rig; if (rig.fovKick !== undefined) rig.fovKick += fine ? 10 : 5;   // (it throws you forward)
    fun.sfx.ring(fine ? Math.min(12, r.flow.chain + 1) : 0, LOUD); fun.sfx.whoosh(); if (fine && r.flow.chain % 5 === 0) fun.sfx.sparkle();
    fun.fx.burst(fine ? 'star' : 'spark', ring[0], ring[1], ring[2], fine ? 60 : 30, { speed: fine ? 13 : 8, up: 0, spread: 3, size: fine ? 0.36 : 0.24 });
    fun.bump('rings');
    if (r.next >= c.rings.length) this.finish(r);
  }
  finish(r) {
    this.sample(r);   // the finish frame itself, so a recording ends at the last ring
    const fun = this.fun, g = this.g, c = r.c, R = this.rec(c.id), t = +r.t.toFixed(2);
    const medal = t <= c.medals[0] ? 'gold' : t <= c.medals[1] ? 'silver' : t <= c.medals[2] ? 'bronze' : null;
    const isBest = !R.best || t < R.best, firstFinish = !R.runs;
    const oldMedal = R.medal || null;
    R.runs = (R.runs || 0) + 1;
    if (isBest) {
      R.best = t; R.splits = r.splits.slice(); if (c.v) R.v = c.v;
      try { localStorage.setItem('uiuc.fun.ghost.' + c.id, JSON.stringify(r.rec)); } catch { /* full */ }
    }
    const rankOf = (m) => m ? MEDAL.length - MEDAL.indexOf(m) : 0;
    let pts = firstFinish ? 50 : 10;
    if (rankOf(medal) > rankOf(oldMedal)) { pts += MEDAL_PTS[medal] - (oldMedal ? MEDAL_PTS[oldMedal] : 0); R.medal = medal; }
    // where you came, and who was where (the ones still out there: the time they are on their way to)
    const field = this.rivals.map(v => ({ n: v.a.name, col: v.a.col, t: v.done ? v.t : r.t + Math.max(0.05, v.T - v.clock - v.owe) })), place = 1 + field.filter(v => v.t < t).length;
    if (field.length && place === 1) { if (!R.wins) pts += 50; R.wins = (R.wins || 0) + 1; fun.bump('raceWins'); }
    fun.save();
    this.stop();
    const week = this.send(c, r, t);   // (a promise of where it placed this week, or null)
    const P = g.player.pos;
    if (field.length) fun.ui.countdown(place === 1 ? '1st!' : ORD[place - 1], place === 1); fun.sfx.crowd && fun.sfx.crowd(place === 1 ? 2.6 : 1.4);
    if (r.show) { /* (it has the leaves) */ } else if (medal === 'gold') fun.fx.confetti(P.x, P.y + 2, P.z, 160); else if (medal) fun.fx.burst('confetti', P.x, P.y + 2, P.z, 60, { speed: 5, up: 1 });
    fun.sfx.fanfare(medal || 'none');
    fun.emit('race-finish', { id: c.id, t, medal });
    bus.emit('race', { id: c.id, phase: 'finish', t, medal, best: isBest });
    // gold on every race of a kind: the Aurora deck (hoverboard), Crit Champion paint (bike), Flight Goggles (suit)
    const allGold = (m) => COURSES.filter(x => modeOf(x) === m).every(x => (fun.s.races[x.id] || {}).medal === 'gold');
    if (medal === 'gold' && allGold(r.mode)) fun.shop.unlock({ board: 'aurora', bike: 'bcrit', suit: 'goggles' }[r.mode]);
    // how you did against your friend's time and the other player's ghost
    const vs = [], by = (d) => `${Math.abs(d).toFixed(2)} s`;
    const versus = (label, at, dot) => { const d = t - at; vs.push(`<div class="vs${d <= 0 ? ' win' : ''}">${dot ? `<i style="background:${THEIRS};color:${THEIRS}"></i>` : ''}${d <= 0 ? `You beat ${label} by ${by(d)}!` : `${by(d)} behind ${label}`}</div>`); };
    if (r.beat) versus(`your friend's ${fmtTime(r.beat)}`, r.beat, r.other && r.other.friend);
    const o = r.other;
    if (o && !(o.friend && r.beat)) versus(o.friend ? `your friend's ${fmtTime(o.t)}` : o.today ? `today's fastest (${fmtTime(o.t)})` : o.ever ? `the fastest ever (${fmtTime(o.t)})` : `another player's ${fmtTime(o.t)}`, o.t, true);
    if (field.length) { const all = [...field, { n: 'You', t, me: true }].sort((a, b) => a.t - b.t); vs.unshift(`<div class="vs pl">${all.map((v, i) => `<span style="white-space:nowrap;margin:0 7px${v.me ? ';color:#ffd84d' : ''}">${i + 1} ${v.n} ${v.me ? '' : (v.t >= t ? '+' : '−') + Math.abs(v.t - t).toFixed(1)}</span>`).join(' ')}</div>`); }
    // you cross the line, coast for a moment, and then the results card (the world pauses behind it)
    this.finale = { t: 1.15, fn: () => {
    const prev = g.state; g.state = 'paused';
    const html = `<div class="k">${c.name}</div><h2>${medal ? medal[0].toUpperCase() + medal.slice(1) + ' medal' : 'Finished'}</h2>${field.length ? `<div class="pc">You came ${ORD[place - 1]} of ${field.length + 1}</div>` : ''}
      ${medalOf(medal)}
      <div class="big">${fmtTime(t)}</div>${isBest && !firstFinish ? '<div class="nb">New record</div>' : ''}${vs.join('')}
      <div class="rows">${r.gates.missed.length ? `<div><span>Missed ${r.gates.missed.length === 1 ? 'one' : r.gates.missed.length} on the way</span><b>+${r.pen.toFixed(1)} s</b></div>` : ''}${r.mode === 'bike' && r.skids ? `<div><span>Skids${r.golds ? ` · golden` : ''}</span><b>${r.skids}${r.golds ? ` · ${r.golds}` : ''}</b></div>` : ''}${r.show && r.rowBest > 1 ? `<div><span>Perfect releases in a row</span><b>${r.rowBest}</b></div>` : ''}<div><span>Best</span><b>${fmtTime(R.best)}</b></div><div><span>Gold · Silver · Bronze</span><b>${c.medals.map(whole).join(' · ')}</b></div></div>
      <div class="rew">${ACORN}+${pts}</div>`;
    // "Challenge a friend" shares a link with this time to beat (share.js); the card stays up
    const S = g.share, share = S && S.race ? (b) => S.race(c, t, b) : null;
    const card = fun.ui.card(html, [{ label: 'Race again', key: 'R', code: 'KeyR', gold: true, fn: () => this.start(c, true) }, ...fun.games.onward(modeOf(c)), { label: 'Done', key: 'Esc', code: 'Escape' }], () => { if (g.state === 'paused') g.state = prev === 'paused' ? 'play' : prev; });
    if (share) fun.ui.dare(card, share);   // on its own row under Race again / Done
    if (g.compete) g.compete.finishCard(card, c, week);   // this week's board (src/compete): where the run placed
    setTimeout(() => fun.award(pts, medal ? medal[0].toUpperCase() + medal.slice(1) + ' medal' : 'Race finished'), 600);
    } };
  }
  // the finished run goes to the ghost server for other players to race, and onto this week's board (only from copies
  // that report: api.js). src/compete sends it with the player's name for the board and returns where it placed
  send(c, r, t) {
    if (!REPORT) return null;
    try { if (this.g.compete) return this.g.compete.postRun(c, r, t); } catch { /* the plain post below */ }
    try {
      const S = this.g.stats, id = (S && S.id) || localStorage.getItem('uiuc.sid');
      if (id) fetch(`${API}/ghost/${netId(c)}`, { method: 'POST', body: JSON.stringify({ id, mode: r.mode, t, rec: r.rec }) }).catch(() => {});
    } catch { /* never in the way of a race */ }
    return null;
  }
  drawRings(dt) {
    const r = this.run, c = r.c, o = this.o, col = this.col, t = this.fun.t, R1 = MODES[r.mode].R;
    for (let i = 0; i < c.rings.length; i++) {
      const [x, y, z, R0] = c.rings[i], R = R0 || R1;
      o.position.set(x, y, z); o.quaternion.setFromUnitVectors(Z, c.n[i]);
      let s = R, k;
      if (i < r.next) { const a = t - (r.passT[i] || 0); k = Math.max(0, 1 - a * 1.9); s = k > 0 ? R * (1 + a * 3.2) : 0; col.setRGB(1, 0.85, 0.4).multiplyScalar(k * k * 3); }
      else if (i === r.next) { s = R * (1 + Math.sin(t * 6) * 0.04); col.setRGB(1, 0.62, 0.15).multiplyScalar(2.2); }
      else if (i === r.next + 1) col.setRGB(0.35, 0.85, 1).multiplyScalar(0.9);
      else col.setRGB(0.3, 0.75, 1).multiplyScalar(0.35);
      o.scale.setScalar(s); o.updateMatrix();
      this.rings.setMatrixAt(i, o.matrix); this.rings.setColorAt(i, col);
    }
    // (the short cut's gates, amber, until you are past where it joins again)
    let n = c.rings.length; if (c.alt) { for (const i in c.alt) { if (+i < r.next && r.gates.took !== +i) continue; const q = c.alt[i], a = +i < r.next ? t - (r.passT[i] || 0) : 0, k = Math.max(0, 1 - a * 1.9); if (!k) continue; o.position.set(q[0], q[1], q[2]); o.quaternion.setFromUnitVectors(Z, c.an[i]); o.scale.setScalar((q[3] || R1) * (1 + a * 3)); o.updateMatrix(); this.rings.setMatrixAt(n, o.matrix); this.rings.setColorAt(n++, col.setRGB(1, 0.62, 0.1).multiplyScalar((+i === r.next ? 2 : 0.7) * k)); } } this.rings.count = n;
    this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor.needsUpdate = true;
    const nr = c.rings[r.next];
    if (nr) { this.portal.visible = true; this.portal.position.set(nr[0], nr[1], nr[2]); this.portal.quaternion.setFromUnitVectors(Z, c.n[r.next]); this.portal.scale.setScalar((nr[3] || R1) * 0.97); this.portal.material.opacity = 0.2 + 0.08 * Math.sin(t * 5); }
    else this.portal.visible = false;
  }
}
const Z = new THREE.Vector3(0, 0, 1);
