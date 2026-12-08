// Krannert Center for the Performing Arts (Max Abramovitz, 1969): the long teak-floored lobby with the Stage 5 bar,
// Intermezzo cafe, the Promenade shop, the ticket office and coat check; the Foellinger Great Hall (raked continental
// seating, butcher-block wood walls, the concert stage); the Colwell Playhouse mid-rehearsal; backstage with the green
// room, props and costumes; and a trap room under the Great Hall stage.
//
// Frame: the interior is placed by door 0, the foot of the grand stair on Goodwin Ave (the plaza above it is a solid
// deck outdoors, so the stair foot is where a walker can reach). The module draws in PLAN coordinates (u, v): u runs
// north along the lobby (+x local), v runs east from the lobby's glass wall, which is ZL metres in from the stair foot
// (so the rooms sit where the real building is on the minimap). A shifted kit adds ZL to every z it is given.
//
// Things to do: play the concert grand (E per note; the house lights rise with the tune; applause at the end), conduct
// the orchestra from the podium (they play while you stand there; E changes the tempo), a follow spot on stage, take a
// bow, fly the backdrops from the pin rail, the trap door (trap room: old trunk, signature wall, lift back up), sit in
// with the lobby trio at Stage 5, order at Intermezzo, the ticket office, coat check, props table, costume rack,
// the green-room fruit tray, an audition in the Colwell Playhouse.
import * as THREE from 'three';
import { mergeGeometries } from './kit.js';

const ZL = 42;                       // lobby glass wall, metres east of the stair foot
export const meta = {
  id: 'krannert-center', name: 'Krannert Center for the Performing Arts', osm: 'w138183445',
  doors: [
    // 0: Goodwin Ave, the grand stair up to the plaza and the lobby doors
    { at: [295.75, -54], n: [-1, 0], pin: true, half: 6.6, label: 'Enter Krannert Center for the Performing Arts', local: [0, ZL + 1.8, 0] },
    // 1: Goodwin Ave, the north stair (Colwell Playhouse and Intermezzo end of the lobby)
    { at: [295.75, -90], n: [-1, 0], pin: true, half: 2.8, label: 'Enter Krannert Center (north stairs, by Intermezzo)', local: [36, ZL + 1.8, 0] },
    // 2: the stage door, up the steps from the east walk
    { at: [453.75, -95], n: [1, 0], pin: true, half: 1.7, label: 'Enter Krannert Center (stage door)', local: [19, ZL + 85.45, Math.PI] },
  ],
};

// ---- a kit that adds (0, dz) to every coordinate it is given (the module draws in plan coordinates)
const XZ = {
  box: [[1, 3], [4, 6]], boxC: [[1, 3]], geo: [[2, 4]], cyl: [[1, 3]], floor: [[1, 2], [3, 4]], ceiling: [[1, 2], [3, 4]],
  wall: [[1, 2], [3, 4]], stairs: [[0, 1], [2, 3]], railing: [[0, 1], [2, 3]],
  light: [[0, 2]], lightPanel: [[0, 2]], pendant: [[0, 2]], text: [[1, 3]], screen: [[1, 3]],
  poster: [[0, 2]], menuBoard: [[0, 2]], spot: [[1, 2]], exit: [[0, 1]], solidBox: [[0, 1], [2, 3]], solidCircle: [[0, 1]],
  npc: [[0, 1]], table: [[0, 1]], roundTable: [[0, 1]], chair: [[0, 1]], stool: [[0, 1]], sofa: [[0, 1]], booth: [[0, 1]],
  counter: [[0, 1]], shelf: [[0, 1]], fridge: [[0, 1]], plant: [[0, 1]], bin: [[0, 1]],
};
const P3 = { quad: [1, 2, 3, 4], tube: [1, 2] };
const RING = { solid: 0, floorZone: 0, ceilZone: 0 };
function shiftKit(k, dz) {
  const wrap = {};
  return new Proxy(k, {
    get(t, key) {
      const f = t[key];
      if (typeof f !== 'function') return f;
      if (wrap[key]) return wrap[key];
      let g;
      if (XZ[key]) g = (...a) => {
        for (const [, j] of XZ[key]) if (typeof a[j] === 'number') a[j] += dz;
        if (key === 'npc' && a[2] && a[2].path) a[2] = { ...a[2], path: a[2].path.map(([x, z]) => [x, z + dz]) };
        return f.apply(t, a);
      };
      else if (P3[key]) g = (...a) => { for (const i of P3[key]) if (a[i]) a[i] = [a[i][0], a[i][1], a[i][2] + dz]; return f.apply(t, a); };
      else if (key in RING) g = (r, ...a) => f.call(t, r.map(([x, z]) => [x, z + dz]), ...a);
      else g = f.bind(t);
      wrap[key] = g;
      return g;
    },
    set(t, key, v) { t[key] = v; return true; },
  });
}

const PI = Math.PI;
const LU0 = -30, LU1 = 46, LV = 20, LH = 4.4;       // lobby: u range, depth, ceiling
const HU0 = 3, HU1 = 35;                             // Great Hall width (u)
// Great Hall: the house is upstairs from the lobby (as in the real building). Stairs climb from the lobby doors to the
// cross aisle (HR); the seats step down to the pit (PY); the stage (SY) has the trap room under it at lobby level.
// (Nothing is below y = 0: the game's camera does not go under the ground plane.)
const HV0 = 20.4, XAV = 28, SLV0 = 31, SLV1 = 54, PITV = 57.5, STV1 = 73.5, BSV1 = 86;   // hall: rear wall, top of the stairs, slope, stage front, stage back, backstage end
const NT = 16, TD = (SLV1 - SLV0) / NT, HR = 4.8, PY = 1.8, SY = 2.9, HC = 16.5, BY = HR + 3.0;   // tiers, cross aisle, pit, stage, ceiling, balcony
const TY = 0;                                        // trap room floor
const CU0 = 46.4, CU1 = 66, CV0 = 2.4, CV1 = 30, CR = 1.6, CPY = 0, CSY = 0.9, CH = 8.6;   // Colwell Playhouse: rear aisle, pit, stage, ceiling
const TEAK = '#c48f5e', MARBLE = '#f0ece4', HWOOD = '#d2a36a', SEAT = '#e0643c', BRONZE = '#3d3028', ORANGE = '#ff5f05', NAVY = '#13294b';

// ---- sound: a few voices on the game's audio engine (silent if sound is off)
function audioOf(game) { const A = (game.acts || game.activities || {}).audio; if (!A || A.muted) return null; const c = A.ensure && A.ensure(); return c && c.state === 'running' && A.master ? A : null; }
function tone(game, midi, dur, o = {}) {
  try {
    const A = audioOf(game); if (!A) return; const c = A.ctx, t = c.currentTime + (o.when || 0), f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain ?? 0.12, t + (o.attack ?? 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (o.lp) { out = c.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = o.lp; g.connect(out); }
    out.connect(A.master); if (A.verb && o.verb !== false) out.connect(A.verb);
    for (const [mult, amp, type] of (o.parts || [[1, 1, 'triangle']])) { const os = c.createOscillator(); os.type = type; os.frequency.value = f * mult; const og = c.createGain(); og.gain.value = amp; os.connect(og); og.connect(g); os.start(t); os.stop(t + dur + 0.05); }
  } catch { /* no sound */ }
}
const PIANO = { parts: [[1, 1, 'triangle'], [2, 0.3, 'sine'], [3, 0.1, 'sine']], gain: 0.2, attack: 0.004 };
const STRINGS = { parts: [[1, 1, 'sawtooth'], [1.006, 0.7, 'sawtooth']], lp: 1900, attack: 0.07 };
function applause(game, secs = 4, gain = 0.3, when = 0) {
  try {
    const A = audioOf(game); if (!A) return; const c = A.ctx, n = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let k = 1; for (let i = 0; i < n; i++) { if (i % 90 === 0) k = 0.35 + Math.random() * 0.65; const env = Math.min(1, i / (0.25 * c.sampleRate)) * Math.pow(1 - i / n, 1.3); d[i] = (Math.random() * 2 - 1) * env * k; }
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.5; const g = c.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(A.master); s.start(c.currentTime + when);
  } catch { /* no sound */ }
}

export function build(ik0, ctx) {
  const ik = shiftKit(ik0, ZL);
  const G = new THREE.Group(); G.position.z = ZL; ik0.root.add(G);          // moving parts, in plan coordinates
  ik0.ambient = { sky: '#fff2df', ground: '#7d6650', k: 0.95, env: 0.4 };
  ik0.keyK = 0.18; ik0.exposure = 1.0;
  const glowC = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  const npc = (x, z, o = {}, anim = null) => { ik.npc(x, z, o); const d = ik0.npcs[ik0.npcs.length - 1]; if (anim) d.anim = anim; return d; };
  // a wall along u at a fixed v / along v at a fixed u; openings [{ c (centre), w, y0, y1, glass }] in absolute coordinates
  const ops = (list, a0, y0) => list.map(p => ({ at: p.c - p.w / 2 - a0, w: p.w, y0: p.y0 ?? y0, y1: p.y1 ?? y0 + 2.7, glass: p.glass }));
  const wallU = (m, v, ua, ub, y0, y1, list = [], o = {}) => ik.wall(m, ua, v, ub, v, y0, y1, { thick: 0.3, ...o, openings: ops(list, ua, y0) });
  const wallV = (m, u, va, vb, y0, y1, list = [], o = {}) => ik.wall(m, u, va, u, vb, y0, y1, { thick: 0.3, ...o, openings: ops(list, va, y0) });
  const flag = (interiors, key) => { if (interiors.flags[key]) return false; interiors.setFlag(key, true); return true; };
  const award = (game, n, why) => { try { game.fun && game.fun.award && game.fun.award(n, why); } catch { /* no points */ } };

  // =================================================================================================== LOBBY
  ik.floor('oak', LU0, -0.3, LU1, LV, 0, { color: TEAK });
  ik.ceiling('ceiling', LU0, 0, LU1, LV, LH, { color: '#e6dfd2' });
  // coffers: a grid of shallow beams with a light in every other square
  for (let u = LU0; u <= LU1 + 0.01; u += 4) ik.box('plaster', u - 0.15, LH - 0.35, 0, u + 0.15, LH, LV, { color: '#d9d1c2', skip: 't' });
  for (let v = 4; v < LV; v += 4) ik.box('plaster', LU0, LH - 0.35, v - 0.15, LU1, LH, v + 0.15, { color: '#d9d1c2', skip: 't' });
  for (let i = 0; i < 19; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 === 0) ik.lightPanel(LU0 + 2 + i * 4, LH - 0.03, 2 + j * 4, 1.5, 1.5, { k: 2.4, color: '#ffe9c8' });
  // the west wall: bronze-framed glass onto the plaza, two pairs of doors
  const DOORS = [0, 36];
  const west = []; for (let i = 0; i < 19; i++) { const c = LU0 + 2 + i * 4; west.push(DOORS.includes(c) ? { c, w: 3.4, y0: 0, y1: 2.7 } : { c, w: 3.6, y0: 0.14, y1: 3.9, glass: 'window' }); }
  wallU('metal', -0.15, LU0 - 0.3, LU1 + 0.3, 0, LH, west, { color: BRONZE, window: 'window' });
  ik.box('metal', LU0, 2.68, -0.2, LU1, 2.76, -0.08, { color: BRONZE });
  // bronze-tinted glass, as on the real building (and so a wall of daylight does not wash the lobby out)
  const TINT = { clear: 0.62, rough: 0.08, color: '#5d4c3c' };
  for (const p of west) if (p.glass) ik.box(TINT, p.c - p.w / 2, p.y0, -0.12, p.c + p.w / 2, p.y1, -0.1, { skip: 'tb' });
  DOORS.forEach((c, di) => {
    ik.quad('window', [c - 2.2, 0, -1.5], [c + 2.2, 0, -1.5], [c + 2.2, 3.0, -1.5], [c - 2.2, 3.0, -1.5]);
    ik.quad({ clear: 0.62, rough: 0.08, color: '#5d4c3c' }, [c - 2.2, 0, -1.46], [c + 2.2, 0, -1.46], [c + 2.2, 3.0, -1.46], [c - 2.2, 3.0, -1.46]);
    ik.box('concrete', c - 2.2, -0.06, -1.5, c + 2.2, 0, -0.3, { color: '#a77e6b' });
    ik.floorZone([[c - 1.7, -1.5], [c + 1.7, -1.5], [c + 1.7, 0], [c - 1.7, 0]], 0);
    ik.solidBox(c - 2.6, -2.6, c + 2.6, -1.3, 0, 3); ik.solidBox(c - 2.7, -1.4, c - 1.72, -0.3, 0, 3); ik.solidBox(c + 1.72, -1.4, c + 2.7, -0.3, 0, 3);
    for (const s of [-1, 1]) { ik.box('glass', c + s * 1.66 - 0.02, 0.03, -1.25, c + s * 1.66 + 0.02, 2.6, -0.32); ik.box('metal', c + s * 0.02 - 0.03, 0, -0.2, c + s * 0.02 + 0.03, 0.01, -0.1, { color: BRONZE }); }
    ik.box('matte', c - 1.5, 0, 0.05, c + 1.5, 0.012, 1.3, { color: '#2c2a28' });
    ik.exit(c, -0.75, { r: 1.5, door: di });
    ik.text('EXIT', c, 3.05, 0.02, { w: 0.6, h: 0.22, bg: '#7a1414', fg: '#ffffff', glow: 1.3, px: 64 });
  });
  // south and north end walls, the east wall (marble) with the doors into the Great Hall
  wallV('marble', LU0 - 0.15, -0.3, LV + 0.3, 0, LH, [], { color: MARBLE });
  wallV('marble', LU1 + 0.1, -0.3, LV + 0.3, 0, LH, [{ c: 4.2, w: 2.2 }], { color: MARBLE, thick: 0.2 });
  const HD = [12, 26];                                 // hall doors, on the aisles
  wallU('marble', LV + 0.1, LU0 - 0.3, LU1 + 0.3, 0, LH, HD.map(c => ({ c, w: 2.6, y1: 2.9 })), { color: MARBLE, thick: 0.2 });
  ik.text('FOELLINGER GREAT HALL', 19, 3.55, LV - 0.02, { w: 9, h: 0.6, ry: PI, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  for (const c of HD) { ik.text('EXIT', c, 3.1, LV + 0.42, { w: 0.6, h: 0.22, bg: '#7a1414', fg: '#fff', glow: 1.2, px: 64 }); for (const s of [-1, 1]) ik.box('wood', c + s * 1.32 - 0.03, 0, LV - 0.9, c + s * 1.32 + 0.03, 2.8, LV - 0.02, { color: '#8a5a34' }); }
  // tonight's bill between the hall doors
  ik.text('', 19, 1.9, LV - 0.02, { w: 3.2, h: 2.2, ry: PI, bg: '#1b1716', px: 256, lines: [''], draw: (g, W, H) => {
    g.fillStyle = '#e8c98a'; g.textAlign = 'center'; g.font = `600 ${H * 0.07}px Georgia, serif`; g.fillText('TONIGHT IN THE GREAT HALL', W / 2, H * 0.12);
    g.fillStyle = '#fff'; g.font = `700 ${H * 0.13}px Georgia, serif`; g.fillText('Prairie Nocturnes', W / 2, H * 0.33);
    g.font = `italic 500 ${H * 0.075}px Georgia, serif`; g.fillText('an evening for orchestra and one brave pianist', W / 2, H * 0.47);
    g.fillStyle = ORANGE; g.fillRect(W * 0.3, H * 0.56, W * 0.4, 4);
    g.fillStyle = '#d9d2c4'; g.font = `500 ${H * 0.065}px Georgia, serif`; g.fillText('Doors open now  ·  Guest conductor: you', W / 2, H * 0.68);
    g.fillText('Please silence your phones. Yes, yours.', W / 2, H * 0.8);
    g.fillStyle = '#8f8676'; g.font = `500 ${H * 0.05}px Georgia, serif`; g.fillText('Krannert Center for the Performing Arts, since 1969', W / 2, H * 0.92);
  } });
  npc(21.4, LV - 1.1, { ry: PI, name: 'Usher', say: ['Welcome to the Great Hall. Any seat you like tonight: it is a rehearsal.', 'The acoustics are the famous part. Clap once from the stage and listen.', 'The piano on stage is tuned and unlocked. I did not tell you that.', 'Abramovitz designed the building; the hall opened in 1969. People still fly in to record here.'] });

  // ---- Stage 5 bar: the long bar, the back bar, stools; and Stage 5 itself, the lobby stage
  ik.counter(17, 5.2, 14, 0, { body: 'wood', bodyColor: '#6f4a2c', top: 'marble', topColor: '#2d2a28', d: 0.75 });
  ik.solidBox(9.8, 6.9, 24.2, 7.75, 0, 2.2);
  ik.box('wood', 10, 0, 7.1, 24, 2.3, 7.7, { color: '#5a3a22' });
  for (let l = 0; l < 3; l++) { const y = 1.05 + l * 0.42; ik.box('wood', 10.2, y - 0.03, 6.85, 23.8, y, 7.1, { color: '#3a2a1c' }); for (let k = 0; k < 54; k++) { const u = 10.4 + k * 0.25 + (l % 2) * 0.1, c = ['#7a4a18', '#2f5d3a', '#c9d6d2', '#3a1c12', '#b5832c', '#8a1f24'][(k * 7 + l * 3) % 6]; ik.cyl('plastic', u, y, 6.97, 0.035, 0.04, 0.2, { color: c, seg: 7 }); ik.cyl('plastic', u, y + 0.2, 6.97, 0.012, 0.03, 0.09, { color: c, seg: 6 }); } }
  ik.box('glow', 10.2, 2.28, 6.9, 23.8, 2.31, 7.08, { color: glowC('#ffcf8a', 2.2) });
  ik.text('STAGE 5 BAR', 17, 1.75, 7.72, { w: 6, h: 0.7, bg: '#5a3a22', fg: '#f1d9a8', px: 96, weight: 600 });
  ik.text('', 17, 1.0, 7.72, { w: 6, h: 0.5, bg: '#5a3a22', fg: '#e9dcc4', px: 64, lines: ['free music in the lobby most Thursdays'], weight: 500 });
  for (let k = 0; k < 9; k++) ik.stool(11 + k * 1.5, 4.3);
  for (let k = 0; k < 5; k++) ik.pendant(11 + k * 3, LH - 0.36, 5.0, { drop: 1.0, shade: '#b0752c', bulb: '#ffcf8a' });
  npc(17, 6.1, { ry: PI, pose: 'serve', name: 'Bartender', say: ['Stage 5 Bar. The lemonade is on the house for anyone who just played the Great Hall piano.', 'Intermission is fifteen minutes. The line is fourteen.', 'The trio takes requests. They only know the one, but they take requests.'] });
  npc(12.5, 4.3, { ry: 0, pose: 'sit', y: 0.27 }); npc(20, 4.3, { ry: 0, pose: 'sit', y: 0.27 });
  // Stage 5: a low platform with a trio
  ik.box('wood', 26.5, 0, 2.2, 31.5, 0.25, 7.2, { color: '#3b2a1d' }); ik.floorZone([[26.5, 2.2], [31.5, 2.2], [31.5, 7.2], [26.5, 7.2]], 0.25);
  ik.text('STAGE 5', 29, 0.125, 7.21, { w: 1.6, h: 0.2, bg: '#3b2a1d', fg: '#f1d9a8', px: 64 });
  { // double bass, a small drum kit
    ik.geo('wood', new THREE.SphereGeometry(0.34, 12, 8), 27.6, 0.25 + 0.55, 3.4, { scale: [1, 1.45, 0.4], color: '#8a4b22' });
    ik.tube('wood', [27.6, 1.2, 3.4], [27.6, 2.05, 3.4], 0.03, 6, { color: '#3a2415' });
    ik.cyl('plastic', 30.3, 0.25, 3.6, 0.3, 0.3, 0.42, { color: '#8a1f24', seg: 16 }); ik.cyl('plastic', 30.3, 0.67, 3.6, 0.31, 0.31, 0.02, { color: '#efe9da', seg: 16 });
    ik.cyl('plastic', 29.75, 0.75, 4.1, 0.17, 0.17, 0.14, { color: '#8a1f24', seg: 14 }); ik.tube('chrome', [29.75, 0.25, 4.1], [29.75, 0.75, 4.1], 0.015);
    ik.cyl('metal', 30.85, 1.15, 4.2, 0.22, 0.22, 0.012, { color: '#c9a548', seg: 16 }); ik.tube('chrome', [30.85, 0.25, 4.2], [30.85, 1.15, 4.2], 0.012);
  }
  npc(27.6, 3.9, { ry: 0.3, y: 0.25, name: 'Bassist', say: ['We are between sets. Which is also a set, if you think about it.', 'Sit in if you like. Count of four. Nobody counts.'] }, 'bass');
  npc(30.3, 3.1, { ry: -0.2, y: 0.25, pose: 'sit' }, 'drum');
  ik.stool(30.3, 3.1, { y: 0.25, h: 0.45 });

  // ---- ticket office (east wall, south of the hall doors)
  ik.counter(-2, 18.3, 7, 0, { body: 'marble', bodyColor: '#e2dccf', top: 'wood', topColor: '#6f4a2c', register: false });
  ik.box('glass', -5.4, 1.1, 18.28, 1.4, 2.3, 18.32);
  for (const u of [-5.5, -2, 1.5]) ik.box('metal', u - 0.03, 1.05, 18.25, u + 0.03, 2.35, 18.35, { color: BRONZE });
  ik.box('metal', -5.5, 2.3, 18.25, 1.5, 2.36, 18.35, { color: BRONZE });
  ik.text('TICKET OFFICE', -2, 3.3, LV - 0.02, { w: 5, h: 0.5, ry: PI, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  npc(-3.6, 19.2, { ry: PI, pose: 'serve', name: 'Ticket Office', say: ['Student tickets are ten dollars. That is less than the parking.', 'Sold out means sold out. Unless you ask nicely at 7:25.', 'Will call is under your name. No, your real name.'] });
  npc(-0.4, 19.2, { ry: PI, pose: 'type' });
  const SHOWS = [['Prairie Nocturnes', 'Great Hall, row J, seat 14. Dead centre: the conductor will see you yawn.'], ['A Midsummer Night\'s Midterm', 'Colwell Playhouse, row C. Close enough to catch the fake snow.'], ['Corn Belt Requiem (with real corn)', 'Great Hall, balcony, row A. Bring binoculars and a snack.'], ['The Marching Illini, Indoors, Somehow', 'Great Hall, row B. Earplugs are complimentary.'], ['Hamlet, but he just goes to office hours', 'Studio Theatre, general admission. It is forty minutes long.']];
  let tix = 0;
  ik.spot('krannert-tickets', -2, 17.3, 'Ask for a ticket', (game, s, I) => {
    const [show, seat] = SHOWS[tix++ % SHOWS.length];
    game.hud.toast('Ticket Office', `One student ticket: "${show}". ${seat}`, 5200);
    if (flag(I, 'krannert-ticket')) award(game, 5, 'First Krannert ticket');
  }, { r: 1.5 });

  // ---- Tryon Festival Theatre doors (dark tonight)
  for (const s of [-1, 1]) ik.box('wood', -18 + s * 0.02, 0, LV - 0.07, -18 + s * 1.3, 2.9, LV - 0.01, { color: '#7a4f2e' });
  for (const s of [-1, 1]) ik.box('metal', -18 + s * 0.2 - 0.03, 0.95, LV - 0.12, -18 + s * 0.2 + 0.03, 1.35, LV - 0.07, { color: '#c9a548' });
  ik.text('TRYON FESTIVAL THEATRE', -18, 3.45, LV - 0.02, { w: 7.5, h: 0.5, ry: PI, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  const PEEK = ['Through the crack: forty stagehands, one enormous swan boat, and a carpenter saying "it fit in the shop".', 'The opera loads in tonight. Someone is tuning a thunder sheet.', 'A soprano is warming up. A window somewhere reconsiders.'];
  let peek = 0;
  ik.spot('krannert-tryon', -18, 18.9, 'Peek into the Tryon Festival Theatre', (game) => game.hud.toast('Tryon Festival Theatre', PEEK[peek++ % PEEK.length], 4600), { r: 1.4 });
  ik.poster(-12.5, 1.9, LV - 0.02, 1.1, 1.6, PI, { title: 'LYRIC THEATRE', sub: 'spring opera', colors: ['#3a1220', '#d9a441', '#f4ead8'] });
  ik.poster(-23.5, 1.9, LV - 0.02, 1.1, 1.6, PI, { title: 'DANCE AT ILLINOIS', sub: 'February Dance', colors: [NAVY, ORANGE, '#f4ead8'] });

  // ---- coat check (south-east corner)
  ik.counter(-27, 16.2, 5.4, 0, { body: 'wood', bodyColor: '#6f4a2c', top: 'marble', register: false });
  ik.tube('steel', [-29.6, 1.75, 19.0], [-24.4, 1.75, 19.0], 0.02);
  for (let k = 0; k < 14; k++) { const u = -29.4 + k * 0.37; ik.box('fabric', u - 0.14, 0.75 + (k % 3) * 0.08, 18.9, u + 0.14, 1.72, 19.1, { color: ['#2b2f36', '#5a4632', '#7a1f2b', '#13294b', '#3d4a3a', '#b9a88a', '#1c1c1f'][k % 7] }); }
  ik.text('COAT CHECK', -27, 3.2, 16.2, { w: 3.2, h: 0.42, ry: PI, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  npc(-27, 17.4, { ry: PI, pose: 'serve', name: 'Coat Check', say: ['In February this rack holds nine hundred identical black parkas. I know every one.', 'Lost a glove? There is a box. The box is forty years deep.'] });
  let coat = false;
  ik.spot('krannert-coat', -27, 15.2, 'Use the coat check', (game) => {
    coat = !coat;
    game.hud.toast('Coat Check', coat ? 'You hand over your coat and get claim ticket No. 217. Do not lose it. Everyone loses it.' : 'No. 217! It is the orange one. It was the only orange one.', 4200);
  }, { r: 1.4 });

  // ---- the Promenade (the gift shop, south-west corner)
  ik.shelf(LU0 + 0.3, 3.4, 3.4, PI / 2, { kind: 'books', frame: '#5a3a22' });
  ik.shelf(LU0 + 0.3, 7.4, 3.4, PI / 2, { kind: 'boxes', frame: '#5a3a22' });
  ik.shelf(-24.5, 1.0, 3.2, 0, { kind: 'clothes', frame: '#5a3a22', h: 1.5 });
  ik.table(-25.5, 5.4, 1.8, 1.0, { topColor: '#7a5232' });
  for (let k = 0; k < 6; k++) ik.boxC('plastic', -26.1 + (k % 3) * 0.6, 0.74, 5.2 + Math.floor(k / 3) * 0.4, 0.22, 0.12 + (k % 2) * 0.1, 0.22, { color: [ORANGE, NAVY, '#f4ead8', '#7a1f2b', '#2f5d3a', '#d9a441'][k] });
  ik.counter(-23.6, 9.6, 2.6, -PI / 2, { body: 'wood', bodyColor: '#6f4a2c', top: 'marble' });
  ik.text('THE PROMENADE', LU0 + 0.02, 3.4, 5.4, { w: 5.5, h: 0.5, ry: PI / 2, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  npc(-24.6, 9.6, { ry: PI / 2, pose: 'serve', name: 'The Promenade', say: ['Scores, scarves, and a mug that says "I paused my practice room for this".', 'The kazoo is our best seller. The School of Music has asked us to stop.', 'Everything here is giftable. Even the metronome, if you dislike the person.'] });

  const hasKazoo = !!(ctx.flags && ctx.flags['krannert-kazoo']);
  ik.spot('krannert-kazoo', -22.4, 9.6, hasKazoo ? 'Toot your kazoo' : 'Buy a kazoo (3 acorns)', (game, s, I) => {
    const toot = () => { const base = 62 + Math.floor(Math.random() * 5); [0, 2, 4, 5, 7, 4, 7].forEach((d, i) => tone(game, base + d, 0.2, { when: i * 0.17, gain: 0.07, verb: false, lp: 2600, parts: [[1, 1, 'sawtooth'], [2, 0.5, 'square']] })); };
    if (!I.flags['krannert-kazoo']) {
      const F = game.fun; if (F && F.s && F.s.pts < 3) { game.hud.toast('The Promenade', 'Three acorns for the kazoo. You are a little short: the squirrels outside can help.', 3600); return; }
      try { if (F && F.s) { F.s.pts -= 3; F.save && F.save(); } } catch { /* no purse */ }
      I.setFlag('krannert-kazoo', true); s.label = 'Toot your kazoo'; toot();
      game.hud.toast('The Promenade', 'One orange kazoo, yours forever. Somewhere upstairs, a violinist flinches.', 4400);
    } else { toot(); game.hud.toast('Kazoo', ['Bzzzt-bzz-bzzzt. Nine feet of Steinway upstairs and you chose this.', 'The clerk claps politely. The clerk is paid to.', 'A passing oboist gives you the nod of a fellow double-reed. You are not a double-reed.'][Math.floor(Math.random() * 3)], 3400); }
  }, { r: 1.3 });

  // ---- lounge seating along the concourse, plants, patrons
  for (const [u, v] of [[-12, 6], [-12, 13.5], [2, 12.5], [5.5, 3.5]]) {
    ik.sofa(u - 1.5, v, 2.4, PI / 2, { mat: 'leather', color: '#3a2a22' }); ik.sofa(u + 1.5, v, 2.4, -PI / 2, { mat: 'leather', color: '#3a2a22' });
    ik.table(u, v, 0.9, 0.9, { h: 0.42, topColor: '#7a5232' });
  }
  for (const [u, v] of [[-20.5, 1.2], [8.2, 1.2], [24.8, 1.2], [33, 1.2], [44.8, 1.2], [-29, 12.5], [7.2, 18.9], [30.8, 18.9]]) ik.plant(u, v, { s: 1.5, pot: '#3d3028' });
  npc(-13.5, 6, { ry: PI / 2, pose: 'sit' }); npc(-10.5, 13.5, { ry: -PI / 2, pose: 'read' }); npc(3.5, 12.5, { ry: -PI / 2, pose: 'sit' });
  npc(-6, 10, { pose: 'walk', path: [[-6, 10], [28, 10.5], [28, 15], [-22, 15], [-22, 10]], speed: 1.15 });
  npc(40, 3, { pose: 'walk', path: [[40, 3], [8, 2.6], [-18, 3], [-18, 9], [8, 9.4], [40, 8]], speed: 1.05 });
  npc(-21, 17.6, { ry: PI * 0.9, name: 'Patron', say: ['I come for the concerts and stay because I cannot find where I parked.', 'The lobby floor is teak. An acre and a half of it, they say. Take your shoes seriously.'] });

  // ---- Intermezzo cafe (north end)
  ik.counter(40, 17.6, 9, 0, { body: 'wood', bodyColor: '#6f4a2c', top: 'marble' });
  ik.box('glass', 36.2, 1.06, 17.35, 39.2, 1.5, 17.9); for (let k = 0; k < 8; k++) ik.cyl('plastic', 36.5 + k * 0.34, 1.07, 17.62, 0.12, 0.12, 0.05 + (k % 3) * 0.04, { color: ['#c98a4b', '#5a3a22', '#e6c98f', '#8a4b2a'][k % 4], seg: 12 });
  ik.boxC('metal', 43.2, 1.06, 17.7, 0.6, 0.5, 0.45, { color: '#b9bcc0' });
  const MENU = [['Curtain Call cookie', 2, 'Warm, the size of a cymbal.'], ['Intermission espresso', 2, 'Fifteen minutes of courage in a paper cup.'], ['Encore brownie', 3, 'You did not need it. That is what makes it an encore.'], ['Tomato basil soup', 3, 'It is always tomato basil. It is always correct.'], ['Standing O-live panini', 4, 'The pun costs nothing. The panini is four acorns.']];
  ik.menuBoard(40, 3.0, LV - 0.02, 6, 1.9, 'INTERMEZZO', MENU.map(m => [m[0], m[1] + ' acorns']), PI);
  npc(40.6, 18.8, { ry: PI, pose: 'serve', name: 'Intermezzo', say: ['Order here. Soup is tomato basil. It has been tomato basil since before you were born.', 'Music majors get the look of sympathy for free.', 'We close when the last encore ends. So, never, on choir nights.'] });
  for (const [u, v, n] of [[33.5, 11.5, 2], [37.5, 13.2, 1], [42, 11.8, 2], [44, 15.2, 0], [34.5, 15.6, 1]]) {
    ik.roundTable(u, v, 0.45, { topColor: '#e9e2d4' });
    ik.chair(u - 0.75, v, PI / 2, { color: '#5a3a22' }); ik.chair(u + 0.75, v, -PI / 2, { color: '#5a3a22' });
    if (n > 0) npc(u - 0.75, v, { ry: PI / 2, pose: n === 2 ? 'read' : 'sit' }); if (n > 1) npc(u + 0.75, v, { ry: -PI / 2, pose: 'sit' });
  }
  let ord = 0; const had = new Set();
  ik.spot('krannert-intermezzo', 40, 16.5, 'Order at Intermezzo', (game, s, I) => {
    const [name, cost, line] = MENU[ord++ % MENU.length], F = game.fun;
    let paid = false; try { if (F && F.s && F.s.pts >= cost) { F.s.pts -= cost; F.save && F.save(); paid = true; } } catch { /* no purse */ }
    had.add(name);
    game.hud.toast('Intermezzo', paid ? `${name} (${cost} acorns). ${line}` : `${name}, on the house: you look like a student. ${line}`, 4600);
    if (had.size === MENU.length && flag(I, 'krannert-cafe')) { game.hud.toast('Intermezzo regular', 'You have now eaten the entire menu. The barista knows your name and your order.', 5200); award(game, 12, 'Intermezzo regular'); }
  }, { r: 1.5 });

  // =================================================================================================== GREAT HALL
  const WOODW = { tex: 'plaster', tile: 1.4, rough: 0.6, ns: 0.15 };      // butcher-block wood: light, low-contrast grain
  // rear wall (wood face toward the hall), side walls, the wall behind the stage, ceiling
  wallU(WOODW, LV + 0.3, HU0 - 0.3, HU1 + 0.3, 0, HC, HD.map(c => ({ c, w: 2.6, y1: 2.9 })), { color: HWOOD, thick: 0.2 });
  wallV(WOODW, HU0 - 0.15, LV + 0.2, STV1 + 0.4, 0, HC, [], { color: HWOOD });
  wallV(WOODW, HU1 + 0.15, LV + 0.2, STV1 + 0.4, 0, HC, [], { color: HWOOD });
  wallU(WOODW, STV1 + 0.2, HU0 - 0.3, HU1 + 0.3, SY, HC, [{ c: 6, w: 2.6 }, { c: 32, w: 2.6 }], { color: '#c4935c', thick: 0.4 });
  ik.ceiling(WOODW, HU0, LV + 0.2, HU1, STV1 + 0.2, HC, { color: '#b98a55' });
  // floors: stairs up from the lobby doors between two platforms, the cross aisle, the terraces down to the pit, the stage
  const CARPET = '#7a2b24';
  for (const [a, b] of [[HU0, 10.7], [13.3, 24.7], [27.3, HU1]]) { ik.floor('carpet', a, HV0, b, XAV, HR, { thick: HR, color: CARPET, ceilBelow: false, skip: 'b' }); ik.solidBox(a, HV0, b, XAV, 0, HR - 0.05); }
  for (const c of HD) {
    ik.floor('oak', c - 1.3, LV, c + 1.3, HV0, 0, { color: TEAK });                       // the threshold through the two walls
    ik.stairs(c - 1.3, HV0, c + 1.3, XAV, 0, HR, '+z', { mat: 'carpet', color: CARPET, railMat: 'metal' });
    for (const s of [-1, 1]) { ik.railing(c + s * 1.3, HV0 + 0.1, c + s * 1.3, XAV, HR, { glass: false, mat: 'metal' }); ik.box(WOODW, c + s * 1.3 - 0.02, 0, HV0, c + s * 1.3 + 0.02, HR, XAV, { color: '#b98a55', skip: 'tb' }); }
  }
  ik.floor('carpet', HU0, XAV, HU1, SLV0, HR, { thick: 0.4, color: CARPET, ceilBelow: false, skip: 'b' });
  const tierY = (k) => PY + (HR - PY) * (k + 1) / NT;                      // k = 0 is the row nearest the stage
  const tierV = (k) => SLV1 - (k + 1) * TD;                                // its back (west) edge
  for (let k = 0; k < NT; k++) ik.floor('carpet', HU0, tierV(k), HU1, tierV(k) + TD, tierY(k), { thick: 0.4, color: CARPET, ceilBelow: false, skip: 'b' });
  ik.floor('carpet', HU0, SLV1, HU1, PITV, PY, { thick: 0.3, color: '#6d2620', ceilBelow: false, skip: 'b' });
  ik.floor('oak', HU0, PITV, HU1, STV1, SY, { thick: 0.4, color: '#d9a56c' });
  ik.box(WOODW, HU0, PY, PITV, HU1, SY - 0.4, PITV + 0.12, { color: '#a87a4a', skip: 'tb' });
  ik.solidBox(4.9, PITV, 33.1, PITV + 0.3, PY - 0.2, SY - 0.05);
  for (const [a, b] of [[HU0 + 0.1, 4.9], [33.1, HU1 - 0.1]]) { ik.stairs(a, PITV - 2.0, b, PITV, PY, SY, '+z', { mat: 'wood', color: '#b98a55', rail: false }); }
  // seats: three blocks, an armrest every seat
  const BLOCKS = [[4.8, 11.2], [12.8, 25.2], [26.8, 33.2]];
  const seatRow = (u0, u1, v, y, color) => {
    ik.box('fabric', u0, y + 0.2, v + 0.08, u1, y + 0.45, v + 0.62, { color, skip: 'b' });
    ik.box('fabric', u0, y + 0.32, v - 0.03, u1, y + 1.0, v + 0.09, { color, skip: 's' });
    ik.box(WOODW, u0, y + 0.3, v - 0.07, u1, y + 1.02, v - 0.03, { color: '#c79a62' });
    const n = Math.round((u1 - u0) / 0.58); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; ik.box('wood', u - 0.03, y, v - 0.05, u + 0.03, y + 0.62, v + 0.6, { color: '#6b4a2f', skip: 'b' }); }
    ik.solidBox(u0, v - 0.1, u1, v + 0.66, y, y + 0.9);
  };
  for (let k = 0; k < NT; k++) for (const [a, b] of BLOCKS) seatRow(a, b, tierV(k) + 0.3, tierY(k), SEAT);
  // wall fins (the hall's wooden ribs), the rear balcony (not open tonight)
  for (let v = XAV + 1; v < PITV; v += 2.4) for (const u of [HU0, HU1]) ik.box(WOODW, u - 0.14, PY, v - 0.12, u + 0.14, HC, v + 0.12, { color: '#b98a55', skip: 'tb' });
  ik.box(WOODW, HU0, BY, HV0, HU1, BY + 0.4, 30.6, { color: '#d9b684' }); ik.ceilZone([[HU0, HV0], [HU1, HV0], [HU1, 30.6], [HU0, 30.6]], BY);
  ik.box(WOODW, HU0, BY + 0.4, 30.3, HU1, BY + 1.25, 30.6, { color: HWOOD });
  for (let r = 0; r < 3; r++) { const y = BY + 0.4 + (2 - r) * 0.45, v = 21 + r * 3.1; ik.box(WOODW, HU0, BY + 0.4, v, HU1, y, v + 3.1, { color: '#a87a4a', skip: 'b' }); ik.box('fabric', HU0 + 1, y + 0.3, v + 0.3, HU1 - 1, y + 1.0, v + 0.5, { color: SEAT }); ik.box('fabric', HU0 + 1, y + 0.2, v + 0.5, HU1 - 1, y + 0.45, v + 1.0, { color: SEAT }); }
  for (let k = 0; k < 6; k++) for (const v of [25, 29.3]) ik.lightPanel(6 + k * 5.2, BY - 0.01, v, 0.6, 0.6, { k: 2.6, color: '#ffd9a0' });
  // the stage: acoustic canopy, work lights
  for (let k = 0; k < 5; k++) ik.box(WOODW, 5.5 + k * 5.6, SY + 8, 59.5, 10.1 + k * 5.6, SY + 8.15, 66.5, { color: HWOOD });
  for (let k = 0; k < 5; k++) for (const v of [61, 65]) ik.lightPanel(7.8 + k * 5.6, SY + 7.99, v, 0.8, 0.8, { k: 5, color: '#fff1d6' });
  // house lights: one mesh whose brightness follows the tune
  const houseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  { const gs = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const g = new THREE.CircleGeometry(0.5, 14); g.rotateX(PI / 2); g.translate(6 + i * 5.2, HC - 0.04, 36 + j * 5.2); gs.push(g); }
    G.add(new THREE.Mesh(mergeGeometries(gs), houseMat)); }

  // ---- the concert grand (stage left front). Keys along v; the pianist faces south, right side to the house
  const PU = 11.5, PV = 59.6, BLACK = { rough: 0.16, metal: 0.1 };
  { const sh = new THREE.Shape(); sh.moveTo(-0.77, 0); sh.lineTo(0.77, 0); sh.lineTo(0.77, 0.95); sh.bezierCurveTo(0.74, 1.6, 0.2, 1.7, 0.12, 2.3); sh.bezierCurveTo(0.08, 2.7, -0.3, 2.78, -0.55, 2.7); sh.lineTo(-0.77, 2.45); sh.closePath();
    ik.geo(BLACK, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }), PU, SY + 0.66, PV, { rx: -PI / 2, ry: PI / 2, color: '#0c0c0e' });
    ik.geo({ rough: 0.4, metal: 0.6 }, new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false, curveSegments: 8 }), PU - 0.06, SY + 0.9, PV, { rx: -PI / 2, ry: PI / 2, scale: [0.9, 1, 0.9], color: '#a88a4a' });   // the plate and strings
    const lid = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }); lid.translate(0.77, 0, 0); lid.rotateY(-0.62); lid.translate(-0.77, 0, 0);
    ik.geo(BLACK, lid, PU, SY + 0.97, PV, { rx: -PI / 2, ry: PI / 2, color: '#0c0c0e' });
    ik.tube('metal', [PU - 0.6, SY + 0.97, PV - 0.6], [PU - 0.75, SY + 1.72, PV - 0.48], 0.012, 6, { color: '#222' });
    for (const [sx, sy] of [[-0.6, 0.25], [0.6, 0.25], [-0.25, 2.35]]) ik.cyl(BLACK, PU - sy, SY, PV - sx, 0.05, 0.035, 0.66, { color: '#0c0c0e', seg: 10 });
    ik.box(BLACK, PU, SY + 0.66, PV - 0.77, PU + 0.26, SY + 0.72, PV + 0.77, { color: '#0c0c0e' });                 // key bed
    ik.box('plastic', PU + 0.02, SY + 0.72, PV - 0.62, PU + 0.22, SY + 0.745, PV + 0.62, { color: '#f4f1e8' });      // white keys
    for (let k = 0; k < 36; k++) { if ([2, 6].includes(k % 7)) continue; const v = PV - 0.6 + (k + 1) * (1.2 / 37); ik.box('plastic', PU + 0.02, SY + 0.745, v - 0.007, PU + 0.14, SY + 0.76, v + 0.007, { color: '#111' }); }
    ik.box(BLACK, PU - 0.02, SY + 0.72, PV - 0.77, PU + 0.02, SY + 1.0, PV + 0.77, { color: '#0c0c0e' });            // fallboard
    ik.box('wood', PU - 0.05, SY + 1.0, PV - 0.3, PU - 0.02, SY + 1.25, PV + 0.3, { color: '#111' });                // music desk
    ik.box('leather', PU + 0.62, SY + 0.44, PV - 0.38, PU + 0.98, SY + 0.5, PV + 0.38, { color: '#17171a' });
    for (const [a, b] of [[0.66, -0.34], [0.94, -0.34], [0.66, 0.34], [0.94, 0.34]]) ik.box(BLACK, PU + a - 0.02, SY, PV + b - 0.02, PU + a + 0.02, SY + 0.44, PV + b + 0.02, { color: '#0c0c0e' });
    ik.solidBox(PU - 2.8, PV - 0.8, PU + 0.26, PV + 0.8, SY, SY + 1.0);
  }

  // ---- the podium and the orchestra
  const POD = [19, 60.2];
  ik.box('wood', POD[0] - 0.6, SY, POD[1] - 0.6, POD[0] + 0.6, SY + 0.18, POD[1] + 0.6, { color: '#5a3a22' }); ik.floorZone([[POD[0] - 0.6, POD[1] - 0.6], [POD[0] + 0.6, POD[1] - 0.6], [POD[0] + 0.6, POD[1] + 0.6], [POD[0] - 0.6, POD[1] + 0.6]], SY + 0.18);
  ik.tube('metal', [POD[0] - 0.55, SY + 0.18, POD[1] - 0.58], [POD[0] - 0.55, SY + 1.1, POD[1] - 0.58], 0.018, 6, { color: '#b08d3c' }); ik.tube('metal', [POD[0] + 0.55, SY + 0.18, POD[1] - 0.58], [POD[0] + 0.55, SY + 1.1, POD[1] - 0.58], 0.018, 6, { color: '#b08d3c' });
  ik.tube('metal', [POD[0] - 0.55, SY + 1.1, POD[1] - 0.58], [POD[0] + 0.55, SY + 1.1, POD[1] - 0.58], 0.018, 6, { color: '#b08d3c' });
  const stand = (x, z, dx, dz) => { ik.tube('metal', [x, SY, z], [x, SY + 1.0, z], 0.012, 5, { color: '#1a1a1c' }); ik.boxC('matte', x, SY + 0.98, z, 0.46, 0.3, 0.02, { ry: Math.atan2(dx, dz), color: '#1a1a1c' }); ik.boxC('plastic', x - dx * 0.014, SY + 1.0, z - dz * 0.014, 0.4, 0.26, 0.004, { ry: Math.atan2(dx, dz), color: '#f3efe4' }); };
  stand(POD[0], POD[1] + 0.95, 0, 1);
  const players = [];
  const seat = (r, a, kind) => {
    const x = POD[0] + r * Math.sin(a), z = POD[1] + r * Math.cos(a), dx = -Math.sin(a), dz = -Math.cos(a), ry = Math.atan2(dx, dz);
    ik.chair(x, z, ry, { y: SY, color: '#1c1c1f' });
    stand(x + dx * 0.85, z + dz * 0.85, dx, dz);
    if (kind === 'violin') { const vx = x + dx * 0.24 + dz * 0.17, vz = z + dz * 0.24 - dx * 0.17; ik.geo('plastic', new THREE.SphereGeometry(0.1, 10, 8), vx, SY + 1.12, vz, { scale: [1.05, 0.3, 1.75], ry: ry + 0.6, color: '#a5562a' }); ik.tube('plastic', [vx, SY + 1.13, vz], [vx + Math.sin(ry + 0.6) * 0.42, SY + 1.16, vz + Math.cos(ry + 0.6) * 0.42], 0.014, 5, { color: '#2a1a10' }); }
    else if (kind === 'cello') { ik.geo('plastic', new THREE.SphereGeometry(0.2, 12, 8), x + dx * 0.36, SY + 0.52, z + dz * 0.36, { scale: [1, 1.7, 0.45], ry, color: '#9a4f26' }); ik.tube('wood', [x + dx * 0.36, SY + 0.8, z + dz * 0.36], [x + dx * 0.2, SY + 1.32, z + dz * 0.2], 0.022, 6, { color: '#2a1a10' }); }
    else { ik.tube('metal', [x + dx * 0.22, SY + 1.1, z + dz * 0.22], [x + dx * 0.72, SY + 1.06, z + dz * 0.72], 0.016, 6, { color: '#d4af37' }); ik.geo('metal', new THREE.ConeGeometry(0.09, 0.16, 12, 1, true), x + dx * 0.76, SY + 1.06, z + dz * 0.76, { rx: PI / 2, ry: ry + PI, color: '#d4af37' }); }
    players.push(npc(x, z, { y: SY, ry, pose: 'sit', seed: players.length * 977 + 31 }, kind));
  };
  for (let i = 0; i < 5; i++) { const a = (-60 + i * 30) * PI / 180; seat(3.4, a, a > 0.1 ? 'violin' : a < -0.1 ? 'cello' : 'violin'); }
  for (let i = 0; i < 7; i++) { const a = (-66 + i * 22) * PI / 180; seat(5.4, a, a > 0.5 ? 'violin' : a < -0.5 ? 'cello' : 'brass'); }
  // timpani at the back
  for (const s of [-1, 1]) { ik.cyl('metal', 19 + s * 0.55, SY + 0.35, 67.4, 0.42, 0.3, 0.5, { color: '#b5652c', seg: 18 }); ik.cyl('plastic', 19 + s * 0.55, SY + 0.85, 67.4, 0.43, 0.43, 0.02, { color: '#efe9da', seg: 18 }); for (let k = 0; k < 3; k++) { const a = k * 2.1; ik.tube('chrome', [19 + s * 0.55 + Math.cos(a) * 0.3, SY, 67.4 + Math.sin(a) * 0.3], [19 + s * 0.55 + Math.cos(a) * 0.3, SY + 0.4, 67.4 + Math.sin(a) * 0.3], 0.012, 5); } }
  players.push(npc(19, 68.15, { y: SY, ry: PI, seed: 4409 }, 'timp'));

  // ---- audience: a few people scattered through the house
  const crowd = [];
  for (const [k, u, s] of [[0, 15.2, 1], [0, 21.6, 2], [1, 8.2, 3], [2, 18.4, 4], [2, 23.0, 5], [3, 29.4, 6], [4, 14.0, 7], [5, 20.2, 8], [7, 9.4, 9], [8, 17.2, 10], [10, 22.4, 11], [12, 30.0, 12]])
    crowd.push(npc(u, tierV(k) + 0.72, { y: tierY(k), ry: 0, pose: 'sit', seed: s * 613 + 7 }, 'crowd'));

  // ---- the backdrops on a batten (flown from the pin rail), the trap, the bow mark
  const drops = [
    (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b1b4a'); gr.addColorStop(0.45, '#c4532d'); gr.addColorStop(0.7, '#f2a23c'); gr.addColorStop(1, '#f6d27a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(W * 0.5, H * 0.72, H * 0.16, 0, PI * 2); g.fill();
      g.fillStyle = '#2a1c14'; g.fillRect(0, H * 0.78, W, H * 0.22); for (let i = 0; i < 60; i++) { const x = (i + 0.5) * W / 60, h = H * (0.08 + ((i * 37) % 11) / 110); g.fillRect(x - 2, H * 0.78 - h, 4, h); g.beginPath(); g.ellipse(x + 5, H * 0.78 - h * 0.6, 7, 2.5, -0.6, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(x - 5, H * 0.78 - h * 0.35, 7, 2.5, 0.6, 0, PI * 2); g.fill(); }
      g.fillRect(W * 0.12, H * 0.6, W * 0.05, H * 0.18); g.beginPath(); g.moveTo(W * 0.11, H * 0.6); g.lineTo(W * 0.145, H * 0.53); g.lineTo(W * 0.18, H * 0.6); g.fill(); g.fillRect(W * 0.19, H * 0.56, W * 0.022, H * 0.22); g.beginPath(); g.arc(W * 0.201, H * 0.56, W * 0.011, PI, 0); g.fill(); },
    (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#050a1e'); gr.addColorStop(1, '#16305c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { const x = (i * 97.3) % W, y = (i * 53.7) % (H * 0.7), r = 0.6 + (i % 5) * 0.3; g.globalAlpha = 0.5 + (i % 4) * 0.15; g.fillRect(x, y, r, r); } g.globalAlpha = 1;
      g.fillStyle = '#f4ecc8'; g.beginPath(); g.arc(W * 0.8, H * 0.22, H * 0.09, 0, PI * 2); g.fill(); g.fillStyle = '#0a1430'; g.beginPath(); g.arc(W * 0.815, H * 0.2, H * 0.08, 0, PI * 2); g.fill();
      g.fillStyle = '#0a0f1e'; let x = 0, i = 0; while (x < W) { const w = 18 + (i * 29) % 34, h = H * (0.12 + ((i * 17) % 13) / 60); g.fillRect(x, H - h, w, h); g.fillStyle = '#f7c948'; for (let a = 0; a < 3; a++) if ((i + a) % 3) g.fillRect(x + 4 + a * 7, H - h + 6 + ((i + a) % 4) * 8, 3, 4); g.fillStyle = '#0a0f1e'; x += w + 3; i++; }
      g.fillRect(W * 0.46, H * 0.5, W * 0.08, H * 0.5); g.beginPath(); g.arc(W * 0.5, H * 0.5, W * 0.045, PI, 0); g.fill(); g.fillRect(W * 0.497, H * 0.34, W * 0.006, H * 0.1); },
  ].map(draw => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; draw(cv.getContext('2d'), 512, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const DROPW = 24, DROPH = 10, DROP_IN = SY + 0.4 + DROPH / 2, DROP_OUT = HC + DROPH / 2 + 0.6;
  const drop = new THREE.Group(); drop.position.set(19, DROP_OUT, STV1 - 0.5); G.add(drop);
  const dropMat = new THREE.MeshBasicMaterial({ map: drops[0], color: new THREE.Color(0.85, 0.85, 0.85) });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(DROPW, DROPH), dropMat); m.rotation.y = PI; drop.add(m);
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, DROPW + 0.6, 8), new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.5, metalness: 0.6 })); bat.rotation.z = PI / 2; bat.position.y = DROPH / 2 + 0.05; drop.add(bat);
    const lg = []; for (let k = 0; k < 5; k++) { const g = new THREE.CylinderGeometry(0.012, 0.012, 16, 4); g.translate(-10 + k * 5, DROPH / 2 + 8, 0); lg.push(g); } drop.add(new THREE.Mesh(mergeGeometries(lg), bat.material)); }
  // the pin rail on the north wall of the stage
  ik.box('wood', HU1 - 0.5, SY + 0.95, 68, HU1 - 0.2, SY + 1.1, 72, { color: '#5a3a22' });
  for (let k = 0; k < 8; k++) { const v = 68.3 + k * 0.5; ik.tube('wood', [HU1 - 0.35, SY + 0.85, v], [HU1 - 0.35, SY + 1.3, v], 0.02, 6, { color: '#c9a36d' }); ik.tube('fabric', [HU1 - 0.3, SY + 1.1, v], [HU1 - 0.22, HC - 0.1, v], 0.012, 5, { color: '#d8cdb4' }); }
  ik.box('metal', HU1 - 0.5, SY, 68, HU1 - 0.42, SY + 0.95, 68.1, { color: '#2a2a2c' }); ik.box('metal', HU1 - 0.5, SY, 71.9, HU1 - 0.42, SY + 0.95, 72, { color: '#2a2a2c' });
  ik.text('', HU1 - 0.02, SY + 2.0, 70, { w: 1.5, h: 0.5, ry: -PI / 2, bg: '#f2e6c8', fg: '#7a1414', px: 96, lines: ['LINESET 7: BACKDROP', 'call "HEADS!" before you haul'], weight: 700 });
  // trap door outline (upstage centre) and the bow mark (a strip of glow tape)
  const TRAP = [19, 70];
  for (const [a, b, c, d] of [[-0.6, -0.6, 0.6, -0.57], [-0.6, 0.57, 0.6, 0.6], [-0.6, -0.6, -0.57, 0.6], [0.57, -0.6, 0.6, 0.6]]) ik.box('matte', TRAP[0] + a, SY, TRAP[1] + b, TRAP[0] + c, SY + 0.004, TRAP[1] + d, { color: '#2a1c12', skip: 'b' });
  ik.box('metal', TRAP[0] - 0.08, SY, TRAP[1] - 0.5, TRAP[0] + 0.08, SY + 0.012, TRAP[1] - 0.44, { color: '#8a7a4a' });
  const BOW = [25.5, 58.4];
  ik.box('glow', BOW[0] - 0.25, SY, BOW[1] - 0.03, BOW[0] + 0.25, SY + 0.004, BOW[1] + 0.03, { color: glowC('#b8ff9a', 1.6), skip: 'b' });
  ik.box('glow', BOW[0] - 0.03, SY, BOW[1] - 0.2, BOW[0] + 0.03, SY + 0.004, BOW[1] + 0.2, { color: glowC('#b8ff9a', 1.6), skip: 'b' });

  // =================================================================================================== BACKSTAGE
  ik.floor('concrete', HU0, STV1, HU1, 80, SY, { thick: 0.2, color: '#4a4640', ceilBelow: false });
  for (const [a, b] of [[HU0, 17.5], [20.5, HU1]]) { ik.floor('concrete', a, 80, b, BSV1, SY, { thick: SY, color: '#4a4640', ceilBelow: false, skip: 'b' }); ik.solidBox(a, 80, b, BSV1, 0, SY - 0.05); }
  ik.ceiling('paint', HU0, STV1 + 0.4, HU1, BSV1, SY + 4.6, { color: '#1c1b1a' });
  wallV('paint', HU0 - 0.15, STV1 + 0.4, BSV1 + 0.3, SY, SY + 4.6, [], { color: '#5c5852' });
  wallV('paint', HU1 + 0.15, STV1 + 0.4, BSV1 + 0.3, SY, SY + 4.6, [], { color: '#5c5852' });
  wallU('paint', BSV1 + 0.15, HU0 - 0.3, HU1 + 0.3, 0, SY + 4.6, [{ c: 19, w: 1.9, y1: 2.4 }], { color: '#5c5852' });
  ik.box('paint', HU0, SY, STV1 + 0.4, HU1, SY + 4.6, STV1 + 0.42, { color: '#5c5852', skip: 'tb' });
  // the stage door: in from the east walk at ground level, up the back stairs to the stage
  ik.stairs(17.5, 80, 20.5, 85, 0, SY, '-z', { mat: 'concrete', color: '#5a564e', railMat: 'metal' });
  ik.floor('concrete', 17.5, 85, 20.5, BSV1, 0, { color: '#5a564e' });
  for (const u of [17.5, 20.5]) ik.railing(u, 80, u, BSV1 - 0.1, SY, { glass: false, mat: 'metal' });
  ik.quad('window', [20.4, 0, BSV1 + 1.3], [17.6, 0, BSV1 + 1.3], [17.6, 2.6, BSV1 + 1.3], [20.4, 2.6, BSV1 + 1.3]);
  ik.box('concrete', 18, -0.06, BSV1, 20, 0, BSV1 + 1.3, { color: '#8d8a84' }); ik.floorZone([[18.05, BSV1], [19.95, BSV1], [19.95, BSV1 + 1.3], [18.05, BSV1 + 1.3]], 0);
  ik.solidBox(17, BSV1 + 1.15, 21, BSV1 + 2.2, 0, 3); ik.solidBox(17.1, BSV1 + 0.3, 18.02, BSV1 + 1.3, 0, 3); ik.solidBox(19.98, BSV1 + 0.3, 20.9, BSV1 + 1.3, 0, 3);
  ik.exit(19, BSV1 + 0.7, { r: 1.3, door: 2, y: 0 });
  ik.text('STAGE DOOR', 19, 2.75, BSV1 - 0.02, { w: 1.6, h: 0.3, ry: PI, bg: '#7a1414', fg: '#fff', glow: 1.2, px: 64 });
  ik.text('', 22.6, SY + 1.7, BSV1 - 0.02, { w: 2.2, h: 1.3, ry: PI, bg: '#e9e2cf', fg: '#222', px: 160, lines: ['CALL BOARD', 'Half hour: 7:00   Places: 7:25', 'Orchestra: black, all of it', 'Whoever has the left timpani mallet:', 'we know. Bring it back.'], weight: 600 });
  for (let k = 0; k < 4; k++) for (const v of [76.2, 82]) ik.lightPanel(7 + k * 8, SY + 4.58, v, 1.2, 0.3, { k: 3.4, color: '#dfe8ff' });
  npc(21.5, 76.0, { y: SY, ry: -PI / 2, name: 'Stage Manager', say: ['Quiet backstage, please. Loud backstage is called "onstage".', 'Mind the trap, upstage centre. It is the square that goes "thunk".', 'Line 7 is the backdrop. Call "heads" before you haul it or I will haul you.', 'If you find the old trunk under the stage, it stays under the stage.'] });
  // props corner
  ik.shelf(HU0 + 0.3, 82.2, 6.4, PI / 2, { kind: 'boxes', y: SY, h: 2.2, frame: '#55504a' });
  ik.table(8.2, 82.2, 1.1, 3.0, { y: SY, h: 0.9, topColor: '#d9d2bf' });
  { const y = SY + 0.9; ik.geo('plastic', new THREE.SphereGeometry(0.11, 10, 8), 8.2, y + 0.11, 81.1, { scale: [1, 1.15, 1.2], color: '#ece6d2' });          // a skull
    ik.cyl('metal', 8.0, y, 81.7, 0.12, 0.12, 0.1, { color: '#d4af37', open: true, seg: 12 }); for (let k = 0; k < 6; k++) ik.geo('metal', new THREE.ConeGeometry(0.03, 0.08, 4), 8.0 + Math.cos(k * 1.05) * 0.12, y + 0.14, 81.7 + Math.sin(k * 1.05) * 0.12, { color: '#d4af37' });
    ik.geo('plastic', new THREE.SphereGeometry(0.09, 8, 6), 8.4, y + 0.07, 82.2, { scale: [1, 0.7, 2.6], color: '#f1c232' }); ik.geo('plastic', new THREE.ConeGeometry(0.03, 0.08, 6), 8.4, y + 0.1, 82.46, { rx: PI / 2, color: '#e06a1c' });   // rubber chicken
    ik.cyl('plastic', 8.1, y, 82.8, 0.2, 0.2, 0.14, { color: '#f4b6c8', seg: 16 }); ik.cyl('plastic', 8.1, y + 0.14, 82.8, 0.12, 0.12, 0.1, { color: '#fff4f6', seg: 14 }); ik.geo('glow', new THREE.SphereGeometry(0.025, 6, 5), 8.1, y + 0.3, 82.8, { color: glowC('#ffb347', 3) });
    ik.box('steel', 8.55, y, 82.9, 8.6, y + 0.03, 83.6, { color: '#c8ccd2' }); ik.box('metal', 8.47, y, 82.86, 8.68, y + 0.04, 82.9, { color: '#d4af37' });      // a sword
    ik.geo('plastic', new THREE.SphereGeometry(0.1, 10, 8), 8.05, y + 0.1, 83.3, { color: '#b3261e' }); }
  ik.text('PROPS', 8.2, SY + 2.6, 82.2, { w: 1.2, h: 0.3, ry: PI / 2, bg: '#f2e6c8', fg: '#7a1414', px: 64 });
  ik.text('', HU0 + 0.02, SY + 2.6, 79.4, { w: 2.4, h: 0.5, ry: PI / 2, bg: '#f2e6c8', fg: '#222', px: 96, lines: ['If it is not your prop,', 'it is not your prop.'], weight: 700 });
  const PROPS = [['Yorick\'s skull', 'Alas. You knew him, briefly, just now.'], ['a crown', 'Heavy lies the head. Also it is cardboard.'], ['the rubber chicken', 'Every theatre has one. Nobody admits who bought it.'], ['a breakaway bottle', 'Sugar glass. You resist tasting it. Mostly.'], ['a birthday cake', 'Foam, glue and one real candle. Do not eat act two.'], ['a rapier', 'Blunted. You still strike a pose. Everyone does.'], ['a single red apple', 'Wax. It has been bitten by eleven different Snow Whites.'], ['a sealed letter', 'It says "ad lib until the phone rings".']];
  const got = new Set();
  ik.spot('krannert-props', 9.4, 82.2, 'Pick up a prop', (game, s, I) => {
    const left = PROPS.filter((p, i) => !got.has(i)), i = left.length ? PROPS.indexOf(left[Math.floor(Math.random() * left.length)]) : Math.floor(Math.random() * PROPS.length);
    got.add(i); game.hud.toast(`Props table (${got.size}/${PROPS.length})`, `You pick up ${PROPS[i][0]}. ${PROPS[i][1]}`, 4400);
    if (got.size === PROPS.length && flag(I, 'krannert-props')) { game.hud.toast('Props master', 'You have handled every prop on the table and put each one back on its tape outline. The stage manager nods. Once.', 5200); award(game, 12, 'Props master'); }
  }, { r: 1.5, y: SY });
  // costume rack
  ik.tube('steel', [13.4, SY, 83.6], [13.4, SY + 1.8, 83.6], 0.02); ik.tube('steel', [16.8, SY, 83.6], [16.8, SY + 1.8, 83.6], 0.02); ik.tube('steel', [13.4, SY + 1.8, 83.6], [16.8, SY + 1.8, 83.6], 0.02);
  const COSC = ['#7a1f2b', '#d4af37', '#2f5d3a', '#f4ead8', '#13294b', '#6a3d8a', '#c4532d', '#1c1c1f', '#3b7dd8', '#e9a7c0', '#8a6a3a'];
  COSC.forEach((c, k) => ik.box('fabric', 13.6 + k * 0.29, SY + 0.45 + (k % 3) * 0.12, 83.45, 13.84 + k * 0.29, SY + 1.76, 83.75, { color: c }));
  ik.solidBox(13.3, 83.3, 16.9, 83.9, SY, SY + 1.8);
  ik.text('WARDROBE', 15.1, SY + 2.15, 83.6, { w: 1.5, h: 0.28, ry: PI, bg: '#f2e6c8', fg: '#7a1414', px: 64 });
  const COST = ['a pirate coat. You are now a 17th-century pirate with a midterm on Thursday.', 'a gold cape. It adds nine pounds and all of the confidence.', 'the back half of a horse. The front half is at lunch.', 'a ball gown with a hoop skirt. You no longer fit through the wing.', 'a penguin tailcoat. The orchestra accepts you as one of its own.', 'a tree. Tree number two, specifically. A proud tradition.'];
  let cos = 0;
  ik.spot('krannert-costume', 15.1, 82.6, 'Try on a costume', (game) => game.hud.toast('Wardrobe', 'You hold up ' + COST[cos++ % COST.length], 4400), { r: 1.4, y: SY });
  // the green room
  const GRN = '#6f8f6a';
  wallU('paint', 78.1, 24.9, HU1, SY, SY + 4.6, [{ c: 27, w: 1.5, y1: SY + 2.3 }], { color: GRN, thick: 0.2 });
  wallV('paint', 25, 78.2, BSV1, SY, SY + 4.6, [], { color: GRN, thick: 0.2 });
  ik.box('carpet', 25.1, SY, 78.2, HU1, SY + 0.012, BSV1, { color: '#5d7a58', skip: 'b' });
  ik.box('paint', HU1 - 0.03, SY, 78.2, HU1, SY + 4.6, BSV1, { color: GRN, skip: 'tb' }); ik.box('paint', 25.1, SY, BSV1 - 0.03, HU1, SY + 4.6, BSV1, { color: GRN, skip: 'tb' });
  ik.text('GREEN ROOM', 27, SY + 2.55, 78.0, { w: 1.6, h: 0.28, ry: PI, bg: '#2f4a2c', fg: '#f1efe9', px: 64 });
  ik.sofa(31, 85.3, 2.6, PI, { y: SY, color: '#46603f' }); ik.sofa(34.3, 82.4, 2.2, -PI / 2, { y: SY, color: '#46603f' });
  ik.table(31, 83.6, 1.2, 0.7, { y: SY, h: 0.42, topColor: '#7a5232' });
  ik.table(27.6, 85.3, 2.2, 0.6, { y: SY, h: 0.8, topColor: '#e9e2d4' });                                  // the make-up table and its mirror
  ik.box('chrome', 26.6, SY + 1.0, BSV1 - 0.06, 28.6, SY + 2.0, BSV1 - 0.04, { color: '#cfe0e6' });
  for (let k = 0; k < 6; k++) { ik.geo('glow', new THREE.SphereGeometry(0.05, 8, 6), 26.6 + k * 0.4, SY + 2.08, BSV1 - 0.08, { color: glowC('#ffe2a8', 4) }); }
  ik.table(33.5, 79.6, 1.6, 0.8, { y: SY, h: 0.8, topColor: '#e9e2d4' });                                  // hospitality: fruit and a kettle
  for (let k = 0; k < 7; k++) ik.geo('plastic', new THREE.SphereGeometry(0.045, 8, 6), 33.2 + (k % 4) * 0.09, SY + 0.85 + Math.floor(k / 4) * 0.06, 79.5 + (k % 3) * 0.07, { color: ['#5a2a6a', '#7a9a3a', '#c7252c', '#e9a13a'][k % 4] });
  ik.cyl('metal', 34.0, SY + 0.8, 79.6, 0.09, 0.1, 0.22, { color: '#b9bcc0', seg: 12 });
  npc(30.2, 81.4, { y: SY, ry: PI * 0.6, name: 'Soloist', say: ['I have played this concerto two hundred times. My hands are still cold.', 'Is the piano on stage free? No? Someone is out there playing Beethoven with one finger.', 'The green room has never been green. Ours is. We are the exception.'] });
  let grapes = 0;
  ik.spot('krannert-fruit', 32.6, 80.5, 'Raid the fruit tray', (game) => { grapes++; if (grapes <= 3) { award(game, 1, 'A green-room grape'); game.hud.toast('Green room', ['One grape. Nobody saw.', 'Two grapes. The soloist saw.', 'Three grapes. You have now eaten more than the soloist has all day.'][grapes - 1], 3600); } else game.hud.toast('Green room', 'Leave some for the soloist.', 2600); }, { r: 1.3, y: SY });
  ik.box('matte', 4, SY, 76.5, 5.6, SY + 1.1, 77.7, { color: '#1c1c1f', collide: true });                     // road cases
  ik.box('matte', 5.8, SY, 76.6, 7.0, SY + 0.7, 77.6, { color: '#26262a', collide: true });
  ik.box('metal', 4, SY + 1.1, 76.5, 5.6, SY + 1.13, 77.7, { color: '#8a8d92' });

  // =================================================================================================== TRAP ROOM
  const TU0 = 14, TU1 = 24, TV0 = 63, TV1 = 73, TC = SY - 0.45;
  ik.floor('concrete', TU0, TV0, TU1, TV1, TY, { color: '#5a564e' });
  ik.ceiling('paint', TU0, TV0, TU1, TV1, TC, { color: '#6a5a48' }); for (let u = TU0 + 1; u < TU1; u += 1.6) ik.box('wood', u - 0.06, TC - 0.18, TV0, u + 0.06, TC, TV1, { color: '#8a6a48', skip: 't' });
  wallU('brick', TV0 - 0.15, TU0 - 0.3, TU1 + 0.3, TY, TC, [], { color: '#6b4a3a' }); wallU('brick', TV1 + 0.15, TU0 - 0.3, TU1 + 0.3, TY, TC, [], { color: '#6b4a3a' });
  wallV('brick', TU0 - 0.15, TV0, TV1, TY, TC, [], { color: '#6b4a3a' }); wallV('brick', TU1 + 0.15, TV0, TV1, TY, TC, [], { color: '#6b4a3a' });
  // the lift under the trap: a platform on a scissor frame
  ik.box('wood', TRAP[0] - 0.6, TY, TRAP[1] - 0.6, TRAP[0] + 0.6, TY + 0.14, TRAP[1] + 0.6, { color: '#7a5a38' }); ik.floorZone([[TRAP[0] - 0.6, TRAP[1] - 0.6], [TRAP[0] + 0.6, TRAP[1] - 0.6], [TRAP[0] + 0.6, TRAP[1] + 0.6], [TRAP[0] - 0.6, TRAP[1] + 0.6]], TY + 0.14);
  for (const s of [-1, 1]) for (const q of [-1, 1]) ik.tube('steel', [TRAP[0] + s * 0.66, TY, TRAP[1] + q * 0.66], [TRAP[0] + s * 0.66, TC, TRAP[1] + q * 0.66], 0.03, 6, { color: '#c9a548' });
  // the ghost light
  ik.cyl('metal', 16.5, TY, 70.5, 0.2, 0.24, 0.04, { color: '#222' }); ik.tube('metal', [16.5, TY, 70.5], [16.5, TY + 1.5, 70.5], 0.02, 6, { color: '#222' });
  ik.geo('glow', new THREE.SphereGeometry(0.09, 10, 8), 16.5, TY + 1.58, 70.5, { color: glowC('#ffe0a0', 6) });
  // the old trunk, a wind machine, a stack of flats, the signature wall
  ik.box('wood', 15, TY, 64.2, 16.3, TY + 0.6, 65.0, { color: '#5a3a22', collide: true }); ik.box('metal', 14.98, TY + 0.42, 64.18, 16.32, TY + 0.47, 65.02, { color: '#b08d3c' }); ik.box('metal', 15.58, TY + 0.25, 65.0, 15.72, TY + 0.42, 65.03, { color: '#b08d3c' });
  ik.cyl('wood', 22, TY + 0.5, 65, 0.45, 0.45, 0.5, { color: '#8a6a3a', rx: PI / 2, seg: 14 }); ik.box('wood', 21.5, TY, 64.7, 22.5, TY + 0.5, 65.3, { color: '#5a3a22', collide: true });
  for (let k = 0; k < 4; k++) ik.box('fabric', 22.9 - k * 0.07, TY, 66.5, 22.95 - k * 0.07, TY + 2.0, 69.5, { color: ['#c9b79a', '#8fa6b8', '#b98a55', '#d9d2bf'][k] });
  ik.text('', 19, TY + 1.25, TV0 + 0.02, { w: 7, h: 2.0, bg: '#6b4a3a', fg: '#f1e8d8', px: 256, lines: [''], draw: (g, W, H) => {
    const names = ['CLASS OF \'69 WAS HERE FIRST', 'tuba section 4ever', 'I-L-L', 'I-N-I', 'break a leg, K.', 'Oklahoma! \'84', 'the second violins know what they did', 'Nutcracker crew \'97: we swept up ALL the snow', 'M + J (Act 2 only)', 'Marching Illini pit, \'08', 'I dropped a mallet through the trap. Sorry.', 'opera chorus 2011', 'whoever reads this: tune', 'stage left best left', 'THE GHOST LIGHT STAYS ON', 'KCPA 50', 'props did nothing wrong'];
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    names.forEach((n, i) => { g.save(); g.translate(W * (0.08 + r() * 0.72), H * (0.1 + (i % 6) * 0.15 + r() * 0.05)); g.rotate((r() - 0.5) * 0.25); g.fillStyle = ['#f1e8d8', '#f7c948', '#bcd4ff', '#ffb9a8', '#d7f2c0'][i % 5]; g.font = `${600} ${H * (0.045 + r() * 0.03)}px "Comic Sans MS", "Marker Felt", "Segoe Print", cursive`; g.textAlign = 'left'; g.fillText(n, 0, 0); g.restore(); });
  } });
  ik.spot('krannert-trunk', 15.65, 65.7, 'Open the old trunk', (game, s, I) => {
    if (flag(I, 'krannert-trunk')) { game.hud.toast('The old trunk', 'Inside: the opening-night programme from April 1969, a moth-eaten conductor\'s tailcoat, and a note: "If found, play something. The hall likes it."', 6500); award(game, 15, 'Under the Great Hall stage'); }
    else game.hud.toast('The old trunk', 'The 1969 programme is still here. You put it back exactly as it was. The stage manager would know.', 4200);
  }, { r: 1.4, y: TY });
  ik.spot('krannert-sign', 19, 64.2, 'Sign the wall', (game, s, I) => {
    if (flag(I, 'krannert-signed')) { game.hud.toast('The signature wall', 'Fifty-odd years of casts and crews have signed these bricks. You add your name, small, next to the tuba section.', 5200); award(game, 5, 'Signed the wall under the stage'); }
    else game.hud.toast('The signature wall', 'Your name is still there. It already looks like it has always been there.', 3600);
  }, { r: 1.5, y: TY });

  // =================================================================================================== COLWELL PLAYHOUSE
  const CW = '#6a6478';
  wallV('plaster', CU0 - 0.1, CV0 - 0.2, CV1 + 0.2, 0, CH, [{ c: 4.2, w: 2.2 }], { color: CW, thick: 0.2 });
  wallV('plaster', CU1 + 0.15, CV0 - 0.2, CV1 + 0.2, 0, CH, [], { color: CW });
  wallU('plaster', CV0 - 0.15, CU0, CU1, 0, CH, [], { color: CW }); wallU('plaster', CV1 + 0.15, CU0, CU1, 0, CH, [], { color: '#15151a' });
  ik.ceiling('paint', CU0, CV0, CU1, CV1, CH, { color: '#2c2a36' });
  ik.text('COLWELL PLAYHOUSE', LU1 - 0.02, 3.4, 4.2, { w: 5, h: 0.5, ry: -PI / 2, bg: '#2b2420', fg: '#e8c98a', px: 96, weight: 600 });
  ik.text('', LU1 - 0.02, 1.6, 7.2, { w: 1.3, h: 1.9, ry: -PI / 2, bg: '#0f1a3a', fg: '#fff', px: 256, lines: [''], draw: (g, W, H) => {
    g.fillStyle = '#f4ecc8'; g.beginPath(); g.arc(W * 0.7, H * 0.2, W * 0.16, 0, PI * 2); g.fill(); g.fillStyle = '#0f1a3a'; g.beginPath(); g.arc(W * 0.76, H * 0.18, W * 0.14, 0, PI * 2); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.085}px Georgia, serif`; g.fillText('A Midsummer', W / 2, H * 0.45); g.fillText('Night\'s Midterm', W / 2, H * 0.55);
    g.fillStyle = ORANGE; g.font = `600 ${H * 0.05}px Georgia, serif`; g.fillText('a comedy in five all-nighters', W / 2, H * 0.67);
    g.fillStyle = '#c9d4f0'; g.font = `500 ${H * 0.045}px Georgia, serif`; g.fillText('Illinois Theatre', W / 2, H * 0.82); g.fillText('Colwell Playhouse', W / 2, H * 0.89);
  } });
  // in from the lobby, up nine steps to the rear aisle; the rows step down to the pit
  ik.floor('oak', LU1, 3.1, CU0, 5.3, 0, { color: TEAK });
  ik.stairs(CU0, CV0, 49.1, 6, 0, CR, '+x', { mat: 'carpet', color: '#3a2a4a', rail: false });
  ik.floor('carpet', 49.1, CV0, CU1, 6, CR, { thick: 0.3, color: '#3a2a4a', ceilBelow: false, skip: 'b' });
  const CNT = 8, CTD = 1.5, cY = (k) => CR * (1 - (k + 1) / CNT), cV = (k) => 6 + k * CTD;       // k = 0 is the top row here
  for (let k = 0; k < CNT; k++) { ik.floor('carpet', CU0, cV(k), CU1, cV(k) + CTD, cY(k), { thick: 0.3, color: '#3a2a4a', ceilBelow: false, skip: 'b' }); seatRow(49, 63, cV(k) + 0.28, cY(k), '#8a4a7a'); }
  ik.floor('carpet', CU0, 18, CU1, 21, CPY, { color: '#33243f' });
  ik.floor('oak', CU0, 21, CU1, CV1, CSY, { thick: 0.9, color: '#3a312b', skip: 'b', ceilBelow: false });
  ik.solidBox(CU0, 21, 54.5, 21.3, CPY - 0.2, CSY - 0.05); ik.solidBox(57.5, 21, CU1, 21.3, CPY - 0.2, CSY - 0.05);
  ik.stairs(54.5, 19.7, 57.5, 21, CPY, CSY, '+z', { mat: 'wood', color: '#3a312b', rail: false });
  // proscenium, the set: a balcony flat, a paper moon, the ghost light
  ik.box('plaster', CU0, CSY, 21, 49, CH, 21.5, { color: '#22222a', collide: [CSY, CH] }); ik.box('plaster', 63, CSY, 21, CU1, CH, 21.5, { color: '#22222a', collide: [CSY, CH] }); ik.box('plaster', 49, CSY + 5.4, 21, 63, CH, 21.5, { color: '#22222a' });
  for (const u of [49.2, 62.8]) ik.box('fabric', u - 0.35, CSY, 21.5, u + 0.35, CSY + 5.4, 21.8, { color: '#6a1a24' });
  ik.box('plaster', 57.5, CSY, 28.2, 62, CSY + 4.2, 28.5, { color: '#c9b79a', collide: [CSY, CSY + 4] }); ik.box('plaster', 58.6, CSY + 2.2, 28.0, 61, CSY + 2.4, 28.2, { color: '#a89878' });
  ik.box('glow', 59.2, CSY + 2.45, 28.18, 60.4, CSY + 3.7, 28.2, { color: glowC('#ffcf8a', 1.5) });
  for (let k = 0; k < 6; k++) ik.tube('wood', [58.7 + k * 0.44, CSY + 2.4, 28.0], [58.7 + k * 0.44, CSY + 3.0, 28.0], 0.02, 5, { color: '#a89878' });
  ik.tube('wood', [58.6, CSY + 3.0, 28.0], [61, CSY + 3.0, 28.0], 0.03, 5, { color: '#a89878' });
  ik.geo('glow', new THREE.SphereGeometry(0.5, 16, 10), 52, CSY + 4.4, 29.2, { color: glowC('#f4ecc8', 1.8), scale: [1, 1, 0.2] });
  ik.cyl('metal', 55, CSY, 26.5, 0.2, 0.24, 0.04, { color: '#222' }); ik.tube('metal', [55, CSY, 26.5], [55, CSY + 1.5, 26.5], 0.02, 6, { color: '#222' }); ik.geo('glow', new THREE.SphereGeometry(0.08, 10, 8), 55, CSY + 1.58, 26.5, { color: glowC('#ffe0a0', 6) });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) ik.lightPanel(49.5 + i * 4.3, CH - 0.02, 5 + j * 5.5, 0.7, 0.7, { k: 3, color: '#ffd9a0' });
  npc(59.8, 26.4, { y: CSY, ry: PI * 1.1, pose: 'read', name: 'Actor', say: ['"But soft! What light through yonder window breaks? It is the library, and it closes at two."', 'Line? ... Line? ... LINE.', 'I am off book. The book is just near me. For comfort.'] }, null);
  npc(57.6, 25.2, { y: CSY, ry: 0.9, pose: 'read' });
  npc(55.6, cV(5) + 0.72, { y: cY(5), ry: 0, pose: 'sit', name: 'Director', say: ['Again, from "library". And this time, mean the library.', 'We open in nine days. That is plenty. That is not plenty.', 'Want to read? Stand centre, face out, and speak to the back row. There is nobody in the back row. Speak to them anyway.'] });
  npc(52.8, cV(6) + 0.72, { y: cY(6), ry: 0, pose: 'type' });
  const LINES = ['"To drop, or not to drop: that is the deadline."', '"Friends, Romans, classmates: lend me your notes."', '"Now is the winter of our disk quota."', '"All the Quad\'s a stage, and all the squirrels merely players."', '"Once more unto the Grainger, dear friends, once more."'];
  const VERDICT = ['The director writes something down. It is a long something.', 'Somebody in the dark says "huh." In theatre, that is a rave.', 'The stage manager hands you a script. You are Tree Number Two. There is no Tree Number One.', 'A pause. Then: "Can you do it again, but taller?"', 'You got the part. It is the understudy to the understudy. You are thrilled.'];
  let aud = 0;
  ik.spot('krannert-audition', 56, 23.4, 'Read for a part', (game, s, I) => {
    const i = aud++ % LINES.length; game.hud.toast('Audition', `You plant your feet and read: ${LINES[i]} ${VERDICT[i]}`, 6000);
    tone(game, 72 + i * 2, 0.5, { gain: 0.05 });
    if (aud === LINES.length && flag(I, 'krannert-audition')) { game.hud.toast('Cast!', 'Five readings. The director relents: you are in the show. Rehearsal is every night until you graduate.', 5600); award(game, 12, 'Cast at the Colwell Playhouse'); }
  }, { r: 1.5, y: CSY });

  // =================================================================================================== LIGHTS
  ik.light(19, SY + 5, 62, { k: 16, dist: 11, color: '#fff3dc' });                 // 0: the follow spot (moved every frame)
  ik.light(19, SY + 7, 63, { k: 80, dist: 30, color: '#ffeccd' });                      // 1: stage wash
  ik.light(8, 3.6, 10, { k: 9, dist: 24, color: '#ffe6c2' });                      // 2: lobby
  ik.light(19, HC - 3.5, 42, { k: 60, dist: 50, color: '#ffd9a8' });                     // 3: house lights (scaled by the tune)
  ik.light(39, 3.4, 14, { k: 8, dist: 16, color: '#ffe0b0' });                     // 4: Intermezzo
  ik.light(56, CSY + 4.6, 24.5, { k: 30, dist: 20, color: '#ffe8c8' });                    // 5: Colwell stage
  ik.light(19, SY + 3.6, 80, { k: 10, dist: 18, color: '#e8eeff' });               // 6: backstage
  ik.light(18, TY + 1.7, 69, { k: 5, dist: 10, color: '#ffd9a0' });                // 7: trap room

  // =================================================================================================== THINGS TO DO
  // moving parts: the follow spot's beam and pool, roses
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d0'), transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beamG = new THREE.ConeGeometry(1, 1, 20, 1, true); beamG.translate(0, -0.5, 0); beamG.rotateX(-PI / 2);        // apex at the origin, opening along +z
  const beam = new THREE.Mesh(beamG, beamMat); beam.position.set(19, BY + 1.6, 30.5); beam.visible = false; beam.renderOrder = 4; G.add(beam);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d0'), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -PI / 2; pool.visible = false; pool.renderOrder = 4; G.add(pool);
  const roseG = new THREE.SphereGeometry(0.055, 8, 6), roseM = new THREE.MeshStandardMaterial({ color: '#c0182c', roughness: 0.6 }), roses = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(roseG, roseM); m.visible = false; G.add(m); roses.push({ m, t: -9, a: [0, 0, 0], b: [0, 0, 0] }); }
  const throwRoses = (tx, tz) => roses.forEach((r, i) => { r.t = -i * 0.18; r.a = [8 + Math.random() * 22, tierY(1) + 1.2, tierV(Math.floor(Math.random() * 3)) + 0.5]; r.b = [tx + (Math.random() - 0.5) * 2.6, SY + 0.07, tz + (Math.random() - 0.5) * 1.6 + 0.4]; });

  const S = { house: 0.25, note: 0, noteT: 99, clap: 0, ovation: 0, bow: 0, cond: false, condT: 0, beat: 0, seq: 0, tempo: 0, bowPh: 0, drop: 0, dropTo: 0, dropN: 0, spotSeen: false, hemi: 0.95, exp: 1, env: 0.4, lift: 0, trio: 0 };
  const TUNE = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60];           // Beethoven's Ode to Joy (1824)
  const BASS = [48, 43, 48, 43];
  ik.spot('krannert-piano', PU + 1.15, PV, 'Play the concert grand', (game, s, I) => {
    const i = S.note; tone(game, TUNE[i] + 12, 1.8, PIANO); if (i % 4 === 0) tone(game, BASS[(i / 4) | 0], 2.2, { ...PIANO, gain: 0.14 });
    S.note++; S.noteT = 0; S.house = Math.min(1, 0.25 + 0.75 * S.note / TUNE.length);
    if (S.note === 1) game.hud.toast('The concert grand', 'Nine feet of piano and 2,000 empty seats. Keep pressing: one note at a time.', 3600);
    else if (S.note === 8) game.hud.toast('The concert grand', 'The house lights are coming up. People are turning round.', 3000);
    if (S.note >= TUNE.length) {
      S.note = 0; S.ovation = 7; S.clap = 7; applause(game, 6.5, 0.34); throwRoses(PU + 1.2, PV - 1.2);
      for (const [m, w] of [[60, 0.5], [64, 0.5], [67, 0.5], [72, 0.5]]) tone(game, m + 12, 2.6, { ...PIANO, when: w, gain: 0.1 });
      if (flag(I, 'krannert-piano')) { game.hud.toast('Standing ovation', 'Ode to Joy, one finger, Foellinger Great Hall. The whole house is on its feet and somebody threw roses.', 6000); award(game, 20, 'Played the Great Hall'); }
      else { game.hud.toast('Encore!', 'They stand again. The usher is crying a little. It is the same fifteen notes.', 4600); award(game, 2, 'Encore'); }
    }
  }, { r: 1.25, y: SY });
  ik.spot('krannert-clap', 15.6, PITV + 0.9, 'Clap once and listen', (game, s, I) => {
    applause(game, 0.09, 0.7); [0.22, 0.42, 0.66, 0.95, 1.3].forEach((w, i) => applause(game, 0.22 + i * 0.08, 0.2 / (i + 1.4), w));
    const first = flag(I, 'krannert-clap');
    game.hud.toast('The famous acoustics', first ? 'One clap, and the hall hands it back as a soft two-second bloom. This is the sound orchestras fly here to record.' : 'Clap. Bloom. Yes: still the best room in Illinois.', 5000);
    if (first) award(game, 5, 'Heard the Great Hall answer');
  }, { r: 1.0, y: SY });
  const TEMPI = [['Andante', 0.6], ['Allegro', 0.4], ['Presto. Good luck, everyone', 0.24]];
  ik.spot('krannert-baton', POD[0], POD[1], 'Tap the baton (change tempo)', (game) => { S.tempo = (S.tempo + 1) % TEMPI.length; game.hud.toast('Conductor', TEMPI[S.tempo][0] + '!', 1800); tone(game, 96, 0.08, { gain: 0.08, verb: false }); tone(game, 96, 0.08, { gain: 0.08, when: 0.14, verb: false }); }, { r: 0.75, y: SY + 0.18 });
  const REVIEWS = ['"A bow of real conviction." The Daily Illini, probably.', 'The applause lasts exactly as long as you hold the bow. You hold the bow.', 'A single rose lands at your feet. Then nine more. Somebody came prepared.', 'You bow to the left. You bow to the right. You bow to the timpanist, who was not ready.'];
  let bows = 0;
  ik.spot('krannert-bow', BOW[0], BOW[1], 'Take a bow', (game, s, I) => {
    S.bow = 2.2; S.clap = Math.max(S.clap, 4.5); applause(game, 4.2, 0.26); throwRoses(BOW[0], BOW[1]);
    if (flag(I, 'krannert-bow')) { game.hud.toast('Take a bow', 'You find the glow-tape mark, face 2,000 seats, and bow. A dozen people clap like two thousand.', 5000); award(game, 10, 'Took a bow in the Great Hall'); }
    else game.hud.toast('Take a bow', REVIEWS[bows++ % REVIEWS.length], 4200);
  }, { r: 1.1, y: SY });
  ik.spot('krannert-rigging', HU1 - 1.3, 70, 'Haul the fly line', (game, s, I) => {
    if (Math.abs(S.drop - S.dropTo) > 0.02) { game.hud.toast('Pin rail', 'Easy. One hand over the other. It is already moving.', 2000); return; }
    if (S.dropTo === 0) { dropMat.map = drops[S.dropN % drops.length]; dropMat.needsUpdate = true; S.dropN++; S.dropTo = 1; game.hud.toast('Pin rail', 'HEADS! The backdrop flies in: ' + (S.dropN % 2 ? 'sunset over the cornfields, with the Morrow Plots safely in the light.' : 'a clear night over campus.'), 4200); }
    else { S.dropTo = 0; game.hud.toast('Pin rail', 'Going out. The backdrop disappears into the grid.', 2600); }
    tone(game, 40, 0.5, { gain: 0.12, parts: [[1, 1, 'sine']] });
    if (flag(I, 'krannert-rigging')) award(game, 8, 'Flew a backdrop');
  }, { r: 1.4, y: SY });
  const moveTo = (game, I, u, v, y) => { const it = I.inside && I.inside.it; if (!it) return; const [wx, wz] = it.T([u, v + ZL]); const P = game.player; P.pos.set(wx, y, wz); P.vy = 0; P.speed = 0; it.coll.cur = y; };
  ik.spot('krannert-trap', TRAP[0], TRAP[1], 'Lift the trap door', (game, s, I) => {
    moveTo(game, I, TRAP[0], TRAP[1] - 1.4, TY); tone(game, 36, 0.7, { gain: 0.2, parts: [[1, 1, 'sine']] });
    if (flag(I, 'krannert-trap')) { game.hud.toast('The trap room', 'The square goes "thunk" and you ride the lift down under the Great Hall stage. A ghost light is burning. Someone has to leave it on.', 6000); award(game, 15, 'Found the trap room'); }
    else game.hud.toast('The trap room', 'Down under the stage again. The ghost light is still on.', 3000);
  }, { r: 0.95, y: SY });
  ik.spot('krannert-lift', TRAP[0], TRAP[1], 'Ride the trap lift up', (game, s, I) => {
    moveTo(game, I, TRAP[0], TRAP[1] + 1.4, SY); S.lift = 1.2; tone(game, 48, 0.5, { gain: 0.16, parts: [[1, 1, 'sine']] }); for (const [m, w] of [[72, 0.25], [76, 0.37], [79, 0.49], [84, 0.61]]) tone(game, m, 0.9, { ...PIANO, when: w, gain: 0.1 });
    game.hud.toast('Ta-da!', 'You rise through the floor upstage centre. The timpanist drops a mallet.', 3600);
  }, { r: 1.0, y: TY + 0.14 });
  ik.spot('krannert-trio', 28.9, 5.6, 'Sit in with the trio', (game, s, I) => {
    const lick = [[60, 0], [63, 0.16], [65, 0.32], [66, 0.48], [67, 0.64], [70, 0.96], [72, 1.12]]; for (const [m, w] of lick) tone(game, m, 0.5, { ...PIANO, when: w, gain: 0.14 });
    for (const w of [0, 0.32, 0.64, 0.96]) tone(game, 36 + (w * 10 | 0) % 7, 0.3, { when: w, gain: 0.14, parts: [[1, 1, 'sine']] });
    S.trio = 2.4;
    game.hud.toast('Stage 5', flag(I, 'krannert-trio') ? 'You sit in for eight bars. The bassist nods the nod. You are, briefly, cool.' : 'Another chorus. The drummer has started calling you "kid".', 3800);
  }, { r: 1.3, y: 0.25 });

  // conductor's waltz: bass, chords, a tune (original)
  const CH3 = [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [59, 62, 67]], [48, [60, 64, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [43, [59, 62, 65]]];
  const MEL = [76, 79, 84, 81, 76, 72, 77, 81, 84, 83, 79, 74, 76, 79, 84, 88, 84, 81, 77, 81, 86, 83, 79, 74];
  const playBeat = (game, b, beat) => {
    const bar = Math.floor(b / 3) % 8, pos = b % 3, [root, tri] = CH3[bar];
    if (pos === 0) tone(game, root, beat * 2.6, { gain: 0.16, parts: [[1, 1, 'triangle'], [2, 0.3, 'sine']] });
    else for (const m of tri) tone(game, m, beat * 0.8, { ...STRINGS, gain: 0.028 });
    tone(game, MEL[b % 24], beat * 1.15, { ...STRINGS, gain: 0.075 });
    if (pos === 0 && bar % 4 === 3) tone(game, 36, 0.5, { gain: 0.2, parts: [[1, 1, 'sine']] });
  };

  const tmpV = new THREE.Vector3();
  ik.onUpdate((dt, t, game, it) => {
    const I = game.interiors, P = game.player, dx = P.pos.x - it.root.position.x, dz = P.pos.z - it.root.position.z, c = Math.cos(it.ry), s = Math.sin(it.ry);
    const u = dx * c - dz * s, v = dx * s + dz * c - ZL, y = P.pos.y;
    const onStage = v > PITV && v < STV1 && u > HU0 && u < HU1 && y > SY - 0.3 && y < SY + 1;
    const inTrap = y < SY - 0.6 && v > TV0 - 0.3 && v < TV1 + 0.3 && u > TU0 - 0.3 && u < TU1 + 0.3;
    // ---- light by zone: bright lobby, a dim house that rises with the tune, work light backstage, a dark trap room
    const zone = inTrap ? [0.55, 1.05, 0.25] : u > LU1 + 0.1 ? [0.95, 1.0, 0.38] : v < LV + 0.2 ? [0.95, 1.0, 0.4] : v > STV1 + 0.2 ? [0.85, 1.0, 0.34] : [0.62 + 0.4 * S.house, 1.0, 0.26 + 0.18 * S.house];
    S.hemi += (zone[0] - S.hemi) * Math.min(1, dt * 3); S.exp += (zone[1] - S.exp) * Math.min(1, dt * 3);
    S.env += (zone[2] - S.env) * Math.min(1, dt * 3); if (I.hemi) I.hemi.intensity = S.hemi; if (I.scene) I.scene.environmentIntensity = S.env; it.ik.exposure = S.exp;
    S.noteT += dt; if (S.noteT > 12 && S.ovation <= 0) { S.house += (0.25 - S.house) * Math.min(1, dt * 0.5); if (S.noteT > 20) S.note = 0; }
    houseMat.color.setScalar(0.25 + 3.2 * S.house);
    const L = I.pool || [];
    if (L[3] && it.ik.lights.length > 3 && L[3].visible) L[3].intensity = 45 + 110 * S.house;
    // ---- the follow spot
    if (onStage) {
      if (!S.spotSeen) { S.spotSeen = true; game.hud.toast('Follow spot', 'A spotlight snaps on and finds you. It will not let go. Walk around: the operator is very good.', 4600); }
      pool.visible = beam.visible = true; pool.position.set(u, y + 0.02, v);
      tmpV.set(u, y + 0.02, v); G.localToWorld(tmpV); beam.lookAt(tmpV);
      const d = Math.hypot(u - beam.position.x, y - beam.position.y, v - beam.position.z); beam.scale.set(1.0, 1.0, d);
      const k = 1 + (S.lift > 0 ? 2 : 0); beamMat.opacity = 0.035 * k; pool.material.opacity = 0.22 * k;
      if (L[0]) { tmpV.set(u, y + 2.6, v - 0.6); G.localToWorld(tmpV); L[0].position.copy(tmpV); L[0].intensity = 16 * k; }
    } else { pool.visible = beam.visible = false; if (L[0]) L[0].intensity = 0.001; }
    if (S.lift > 0) S.lift -= dt;
    // ---- conducting: on the podium the orchestra plays; step off and they stop
    const onPod = onStage && Math.hypot(u - POD[0], v - POD[1]) < 0.75;
    if (onPod && !S.cond) { S.cond = true; S.seq = 0; S.beat = 0; S.condT = 0; game.hud.toast('The podium', 'Nine bows go up. They are waiting for you. (Stay on the podium; E changes the tempo.)', 3800); }
    if (!onPod && S.cond) { S.cond = false; if (S.condT > 2) game.hud.toast('The podium', S.condT > 20 ? 'You step down. The orchestra taps their stands for you: the musicians\' applause.' : 'You step off mid-phrase. The orchestra stops, bows in the air, and stares at you.', 3600); }
    if (S.cond) {
      const beat = TEMPI[S.tempo][1]; S.condT += dt; S.seq += dt;
      while (S.seq >= 0) { playBeat(game, S.beat++, beat); S.seq -= beat; }
      S.bowPh += dt * PI / beat;
      if (S.condT > 14 && flag(I, 'krannert-maestro')) { game.hud.toast('Maestro', 'A full phrase and nobody got lost, including you. The concertmaster gives you the smallest possible nod.', 5200); award(game, 15, 'Conducted the orchestra'); }
    }
    // ---- the backdrop
    if (S.drop !== S.dropTo) { const d = Math.sign(S.dropTo - S.drop) * dt / 3.2; S.drop = Math.abs(S.dropTo - S.drop) <= Math.abs(d) ? S.dropTo : S.drop + d; if (S.drop === S.dropTo && S.dropTo === 1) tone(game, 38, 0.4, { gain: 0.16, parts: [[1, 1, 'sine']] }); }
    { const e = S.drop * S.drop * (3 - 2 * S.drop); drop.position.y = DROP_OUT + (DROP_IN - DROP_OUT) * e + (S.drop > 0 && S.drop < 1 ? Math.sin(t * 5) * 0.03 : 0); }
    // ---- applause, the bow, roses
    if (S.clap > 0) S.clap -= dt; if (S.ovation > 0) S.ovation -= dt; if (S.trio > 0) S.trio -= dt;
    if (S.bow > 0) { S.bow -= dt; const k = Math.sin(Math.min(1, (2.2 - S.bow) / 0.5) * PI / 2) * Math.min(1, S.bow / 0.4); if (P.leanG) P.leanG.rotation.x = 0.85 * k; if (S.bow <= 0 && P.leanG) P.leanG.rotation.x = 0; }
    for (const r of roses) { if (r.t < -5) continue; r.t += dt * 0.9; if (r.t < 0) continue; const k = Math.min(1, r.t); r.m.visible = true; r.m.position.set(r.a[0] + (r.b[0] - r.a[0]) * k, r.a[1] + (r.b[1] - r.a[1]) * k + Math.sin(k * PI) * 3.2, r.a[2] + (r.b[2] - r.a[2]) * k); if (r.t > 14) { r.m.visible = false; r.t = -9; } }
    // ---- people: the orchestra's arms, the audience clapping (and standing for an ovation), the trio
    for (const p of it.npcs) {
      const A = p.def.anim; if (!A) continue; const ch = p.ch; if (!ch || !ch.arms) continue;
      if (A === 'crowd') {
        if (S.ovation > 0) { ch.pose(0, 0, t + p.ph); p.holder.position.y = p.def.y; }
        if (S.clap > 0) for (const a of ch.arms) { a.sh.rotation.x = -1.15; a.sh.rotation.z = a.s * (-0.28 + Math.sin(t * 17 + p.ph) * 0.14); a.el.rotation.x = -1.0; }
      } else if (A === 'bass' || A === 'drum') {
        const on = S.trio > 0; for (const a of ch.arms) { a.sh.rotation.x = -0.8 + (on ? Math.sin(t * 13 + a.s * 1.5 + p.ph) * 0.25 : 0); a.el.rotation.x = -1.0; a.sh.rotation.z = a.s * 0.15; }
      } else if (S.cond) {
        const ph = S.bowPh + p.ph * 0.2;
        if (A === 'violin') ch.arms.forEach((a, i) => { if (i === 0) { a.sh.rotation.x = -1.1; a.sh.rotation.z = a.s * -0.3; a.el.rotation.x = -1.7; } else { a.sh.rotation.x = -1.0 + Math.sin(ph) * 0.22; a.sh.rotation.z = a.s * -0.2; a.el.rotation.x = -1.25 - Math.sin(ph) * 0.4; } });
        else if (A === 'cello') ch.arms.forEach((a, i) => { if (i === 0) { a.sh.rotation.x = -1.3; a.el.rotation.x = -1.9; } else { a.sh.rotation.x = -0.55; a.sh.rotation.z = a.s * (0.35 + Math.sin(ph) * 0.3); a.el.rotation.x = -0.9; } });
        else if (A === 'brass') for (const a of ch.arms) { a.sh.rotation.x = -1.25; a.sh.rotation.z = a.s * -0.25; a.el.rotation.x = -1.5 + Math.sin(ph * 2) * 0.03; }
        else if (A === 'timp') ch.arms.forEach((a, i) => { a.sh.rotation.x = -0.75 + Math.max(0, Math.sin(ph + i * PI)) * 0.5; a.el.rotation.x = -0.9; });
        if (ch.head) ch.head.rotation.x = 0.12 + Math.sin(ph * 0.5) * 0.05;
      } else if (S.clap > 0 && A !== 'timp') for (const a of ch.arms) { a.sh.rotation.x = -0.5; a.el.rotation.x = -1.2 + Math.sin(t * 15 + p.ph) * 0.12; }   // tapping their stands
    }
  });
  void ctx;
}
