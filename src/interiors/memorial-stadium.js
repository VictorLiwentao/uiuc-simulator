// Memorial Stadium (opened November 3, 1923; dedicated October 18, 1924 as a memorial to the Illinois students and
// alumni who died in the First World War, whose names are on its columns). What is inside the west stands: the Great West Hall behind the centre
// gate, a Hall of Fame (Red Grange 77, Dick Butkus 50), a Marching Illini band room, and the team side: a corridor
// to the home locker room, the equipment room and the press lift, then the players' tunnel, which runs straight
// east under the lower bowl and comes out on the real field (door 1). The press box and broadcast booth sit on a
// press level over the tunnel and look out on a model of the bowl.
//
// The floor plan is invented (no public plans were used): believable rooms in the right places, built for things
// to do. Local frame: door 0 (centre gate of the west colonnade) at the origin, +z east toward the field, +x north.
//
// Things to do: run out of the tunnel (smoke, chase lights, a roar, timed), slap the good-luck sign, draw up plays
// on the whiteboard, give the pre-game speech (the team jumps), call touchdowns on the announcer's mic (the crowd
// and the scoreboard react), a drum-line rhythm game on the snare, honk the sousaphones, find the Golden Acorn.
import * as THREE from 'three';
import { mergeGeometries } from './kit.js';

const GATE = 13.2;                        // local x of the side gates (the gates are 13.2 m apart along the facade)
export const meta = {
  id: 'memorial-stadium', name: 'Memorial Stadium', osm: 'r1952939',
  doors: [
    { at: [-843.5, 881.2], half: 1.7, label: 'Enter Memorial Stadium (Great West Hall)' },
    // the tunnel mouth in the west field wall: leaving by the tunnel puts you on the turf
    { at: [-783.2, 879.6], n: [1, 0], pin: true, half: 2.8, label: "Go into the players' tunnel", local: [0, 56.2, Math.PI] },
    // the next gate of the colonnade either side of the centre one: both open into the Great West Hall
    { at: [-843.9, 868.0], half: 1.7, label: 'Enter Memorial Stadium (north gate)', local: [GATE, 1.2, 0] },
    { at: [-843.3, 894.4], half: 1.7, label: 'Enter Memorial Stadium (south gate)', local: [-GATE, 1.2, 0] },
  ],
};

const NAVY = '#13294b', ORANGE = '#ff5f05', CREAM = '#f4ead8', STONE = '#d8d0bd', BRICK = '#8a4a36';
const PY = 10.6;                          // press level
const TZ0 = 30, TZ1 = 60.2;               // the tunnel: portal to mouth
const FLD = { cx: -10.9, cz: 98.2, hl: 54.86, hw: 24.38, ez: 45.72, z0: 60.2, z1: 136.2, xs: -74, xn: 58.5 };
const SERIF = 'Georgia, "Times New Roman", serif', MARKER = '"Marker Felt", "Comic Sans MS", "Segoe Print", cursive';

// ------------------------------------------------------------------------------------------------ sound (tiny synths)
const audioOf = (g) => (g.activities && g.activities.audio) || (g.acts && g.acts.audio) || null;
function actx(g) { try { const A = audioOf(g); if (!A || !A.ensure) return null; const c = A.ensure(); if (!c || c.state !== 'running' || !A.master) return null; return { A, c }; } catch { return null; } }
function drumHit(g, kind = 'snare', gain = 0.32) {
  const a = actx(g); if (!a) return; const { A, c } = a, t = c.currentTime;
  const dur = kind === 'snare' ? 0.17 : 0.045, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = kind === 'snare' ? 1300 : 4200;
  const gn = c.createGain(); gn.gain.value = gain; s.connect(f); f.connect(gn); gn.connect(A.master); s.start(t);
  if (kind === 'snare') {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.09);
    const og = c.createGain(); og.gain.setValueAtTime(gain * 0.6, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(og); og.connect(A.master); o.start(t); o.stop(t + 0.14);
  }
}
function tone(g, freq, dur = 0.6, gain = 0.2, type = 'sawtooth', lp = 480) {
  const a = actx(g); if (!a) return; const { A, c } = a, t = c.currentTime;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq * 0.97, t); o.frequency.linearRampToValueAtTime(freq, t + 0.05);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
  const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(gain, t + 0.03); gn.gain.setValueAtTime(gain, t + dur * 0.6); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(gn); gn.connect(A.master); o.start(t); o.stop(t + dur + 0.05);
}
function roar(g, sec = 4, gain = 0.3) {
  const a = actx(g); if (!a) return null; const { A, c } = a, t = c.currentTime;
  const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { last = last * 0.72 + (Math.random() * 2 - 1) * 0.28; d[i] = last * (0.8 + 0.2 * Math.sin(i * 0.0009)); }
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 0.45;
  const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(gain, t + Math.min(1.4, sec * 0.3)); gn.gain.setValueAtTime(gain, t + sec * 0.6); gn.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  s.connect(f); f.connect(gn); gn.connect(A.master); s.start(t); s.stop(t + sec + 0.05);
  return { stop() { try { gn.gain.cancelScheduledValues(c.currentTime); gn.gain.setTargetAtTime(0.0001, c.currentTime, 0.2); s.stop(c.currentTime + 0.8); } catch { /* already over */ } } };
}

// ------------------------------------------------------------------------------------------------ drawing
// a sign whose canvas can be redrawn later: me.redraw(fn)
function dyn(ik, x, y, z, o, draw) {
  const me = ik.text('', x, y, z, { ...o, lines: [''], draw });
  me.redraw = (fn) => { const cv = me.material.map.image; (fn || draw)(cv.getContext('2d'), cv.width, cv.height); me.material.map.needsUpdate = true; };
  return me;
}
function blockI(g, cx, cy, s, fill, edge) {
  g.beginPath();
  const P = [[-0.5, -0.7], [0.5, -0.7], [0.5, -0.36], [0.2, -0.36], [0.2, 0.36], [0.5, 0.36], [0.5, 0.7], [-0.5, 0.7], [-0.5, 0.36], [-0.2, 0.36], [-0.2, -0.36], [-0.5, -0.36]];
  P.forEach(([x, y], i) => i ? g.lineTo(cx + x * s, cy + y * s) : g.moveTo(cx + x * s, cy + y * s)); g.closePath();
  g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = s * 0.07; g.stroke(); }
}
function drawJersey(g, W, H, o) {
  g.fillStyle = o.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = o.accent; g.lineWidth = H * 0.012; g.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06);
  const cx = W * 0.2, cy = H * 0.5, s = H * 0.3;
  g.beginPath();
  g.moveTo(cx - s * 0.55, cy - s); g.lineTo(cx - s * 0.2, cy - s * 1.08); g.quadraticCurveTo(cx, cy - s * 0.82, cx + s * 0.2, cy - s * 1.08); g.lineTo(cx + s * 0.55, cy - s);
  g.lineTo(cx + s * 1.05, cy - s * 0.55); g.lineTo(cx + s * 0.82, cy - s * 0.18); g.lineTo(cx + s * 0.58, cy - s * 0.38); g.lineTo(cx + s * 0.58, cy + s * 1.1);
  g.lineTo(cx - s * 0.58, cy + s * 1.1); g.lineTo(cx - s * 0.58, cy - s * 0.38); g.lineTo(cx - s * 0.82, cy - s * 0.18); g.lineTo(cx - s * 1.05, cy - s * 0.55); g.closePath();
  g.fillStyle = o.body; g.fill(); g.strokeStyle = o.trim; g.lineWidth = H * 0.018; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = o.trim; g.font = `900 ${s * 0.95}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.num, cx, cy + s * 0.28);
  const tx = W * 0.4, mw = W * 0.56;
  g.textAlign = 'left'; g.fillStyle = o.fg; g.font = `800 ${H * 0.13}px ${SERIF}`; g.fillText(o.title, tx, H * 0.2, mw);
  g.fillStyle = o.accent; g.font = `700 ${H * 0.058}px system-ui, sans-serif`; g.fillText(o.sub, tx, H * 0.34, mw);
  g.fillStyle = o.fg; g.font = `500 ${H * 0.056}px system-ui, sans-serif`; o.lines.forEach((l, i) => g.fillText(l, tx, H * (0.5 + i * 0.095), mw));
}
const OFF = [[.40, .62], [.45, .62], [.5, .62], [.55, .62], [.6, .62], [.66, .62], [.1, .62], [.9, .62], [.24, .66], [.5, .72], [.5, .86]];
const DEF = [[.42, .54], [.48, .54], [.54, .54], [.6, .54], [.36, .44], [.5, .43], [.64, .44], [.1, .5], [.9, .5], [.33, .25], [.67, .25]];
const PLAYS = [
  { name: 'Quad Squirrel Sweep', note: 'Everybody left. Follow the acorn.', say: 'Coach: "Pull the guard, seal the edge, and run like a squirrel that just heard a bike bell."',
    r: [[[.5, .86], [.32, .83], [.12, .68], [.07, .3]], [[.45, .62], [.36, .72], [.17, .6]], [[.24, .66], [.2, .5]], [[.1, .62], [.14, .5]]] },
  { name: 'Green Street Go', note: 'Four verticals. Nobody stops for bubble tea.', say: 'Coach: "Outside receivers, straight down Green Street. If you smell fries you have gone too far."',
    r: [[[.1, .62], [.1, .14]], [[.9, .62], [.9, .14]], [[.24, .66], [.26, .42], [.44, .16]], [[.66, .62], [.7, .4], [.58, .2]], [[.5, .72], [.5, .8]]] },
  { name: 'Alma Mater Counter', note: 'Arms wide open, then go the other way.', say: 'Coach: "Sell it right, come back left. She welcomes everybody. We are sending them the wrong way first."',
    r: [[[.5, .86], [.6, .8], [.46, .7], [.4, .3]], [[.66, .62], [.5, .68], [.36, .56]], [[.55, .62], [.44, .7], [.34, .6]], [[.9, .62], [.8, .4]]] },
  { name: 'Morrow Plots Draw', note: 'Fake the pass. Do NOT shade the corn.', say: 'Coach: "Show pass, wait for it, then straight up the middle. It is the oldest trick on the oldest field."',
    r: [[[.5, .72], [.5, .8]], [[.5, .86], [.5, .76], [.53, .28]], [[.1, .62], [.1, .3]], [[.9, .62], [.9, .3]], [[.24, .66], [.18, .4]]] },
  { name: 'Double Nobel Flea Flicker', note: 'So good it wins twice.', say: 'Coach: "Hand it off, toss it back, throw it deep. Bardeen won two. We only need the one."',
    r: [[[.5, .86], [.5, .7], [.5, .8]], [[.9, .62], [.82, .36], [.62, .12]], [[.1, .62], [.2, .3]], [[.66, .62], [.72, .46]]] },
  { name: 'The 22 Illini', note: 'Nothing for ten minutes, then all at once.', say: 'Coach: "Everybody runs the same loop. The defence waits. And waits. Then three of you show up together."',
    r: [[[.1, .62], [.1, .34], [.5, .26], [.86, .34]], [[.24, .66], [.22, .4], [.5, .32], [.8, .4]], [[.66, .62], [.68, .46], [.5, .38], [.3, .46]], [[.5, .86], [.7, .8], [.84, .56]]] },
];
function drawPlay(g, W, H, i) {
  const p = PLAYS[i];
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#9aa0a6'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
  g.textBaseline = 'middle';
  g.fillStyle = '#c62828'; g.font = `700 ${H * 0.1}px ${MARKER}`; g.textAlign = 'left'; g.fillText(p.name, W * 0.04, H * 0.1);
  g.fillStyle = '#555'; g.font = `600 ${H * 0.055}px ${MARKER}`; g.textAlign = 'right'; g.fillText(`play ${i + 1} of ${PLAYS.length}`, W * 0.96, H * 0.1);
  const X = (u) => W * (0.06 + u * 0.88), Y = (v) => H * (0.14 + v * 0.78);
  g.strokeStyle = '#b9c0c8'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(X(0), Y(.58)); g.lineTo(X(1), Y(.58)); g.stroke(); g.setLineDash([]);
  g.lineWidth = 4; g.strokeStyle = '#1f4fbf';
  for (const [x, y] of OFF) { g.beginPath(); g.arc(X(x), Y(y), H * 0.026, 0, 7); g.stroke(); }
  g.strokeStyle = '#222';
  for (const [x, y] of DEF) { const r = H * 0.022; g.beginPath(); g.moveTo(X(x) - r, Y(y) - r); g.lineTo(X(x) + r, Y(y) + r); g.moveTo(X(x) + r, Y(y) - r); g.lineTo(X(x) - r, Y(y) + r); g.stroke(); }
  g.strokeStyle = '#c62828'; g.fillStyle = '#c62828'; g.lineWidth = 4; g.lineJoin = 'round';
  for (const r of p.r) {
    g.beginPath(); r.forEach(([x, y], k) => k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke();
    const [ax, ay] = r[r.length - 2], [bx, by] = r[r.length - 1], a = Math.atan2(Y(by) - Y(ay), X(bx) - X(ax)), s = H * 0.05;
    g.beginPath(); g.moveTo(X(bx), Y(by)); g.lineTo(X(bx) - s * Math.cos(a - 0.45), Y(by) - s * Math.sin(a - 0.45)); g.lineTo(X(bx) - s * Math.cos(a + 0.45), Y(by) - s * Math.sin(a + 0.45)); g.closePath(); g.fill();
  }
  g.fillStyle = '#1b5e20'; g.font = `600 ${H * 0.06}px ${MARKER}`; g.textAlign = 'left'; g.fillText(p.note, W * 0.04, H * 0.955);
}
function crowdTexture() {
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#5d6168'; g.fillRect(0, 0, W, H);
  let s = 4242; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const SH = ['#ff5f05', '#ff5f05', '#ff5f05', '#f37021', '#13294b', '#f4f1ea', '#f4f1ea', '#e8792b', '#2a3f6a', '#ffffff'], SK = ['#e7b990', '#c98f62', '#8a5a3c', '#f1cfae', '#5d3b26'];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) {
    const x = i * 16 + 8 + (j % 2) * 4 - 2, y = H - (j * 16 + 3);
    if (r() < 0.07) continue;                                  // an empty seat
    g.fillStyle = SH[Math.floor(r() * SH.length)]; g.fillRect(x - 6, y - 9, 12, 9);
    g.fillStyle = SK[Math.floor(r() * SK.length)]; g.beginPath(); g.arc(x, y - 11.5, 3.6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------------------------------------ small props
const GOLD = { preset: 'metal', color: '#d6a531', rough: 0.28 };
function cup(ik, x, y, z, s = 1) {
  ik.boxC('wood', x, y, z, 0.2 * s, 0.07 * s, 0.2 * s, { color: '#3a2a1c' });
  ik.cyl(GOLD, x, y + 0.07 * s, z, 0.025 * s, 0.06 * s, 0.14 * s, { seg: 10 });
  ik.cyl(GOLD, x, y + 0.21 * s, z, 0.11 * s, 0.04 * s, 0.2 * s, { seg: 14 });
}
function football(ik, x, y, z, ry = 0, s = 1) {
  const g = new THREE.SphereGeometry(0.085 * s, 10, 8); g.scale(1.65, 1, 1);
  ik.geo('leather', g, x, y + 0.085 * s, z, { ry, color: '#7a4526' });
}
function vitrine(ik, x, z, w = 1.6, d = 0.6) {
  ik.boxC('wood', x, 0, z, w, 0.9, d, { color: '#2c2118', collide: [0, 2.0] });
  ik.boxC('glass', x, 0.9, z, w - 0.04, 1.0, d - 0.04, {});
  ik.boxC('steel', x, 1.9, z, w, 0.04, d, { color: '#2b2d30' });
  ik.boxC('glow', x, 1.88, z, w - 0.3, 0.015, 0.06, { color: new THREE.Color('#fff1d6').multiplyScalar(2.6) });
}
function helmet(ik, x, y, z, color, ry = 0) {
  ik.geo('plastic', new THREE.SphereGeometry(0.135, 10, 8), x, y + 0.13, z, { color });
  ik.boxC('plastic', x, y + 0.13, z, 0.03, 0.14, 0.275, { ry, color: color === NAVY ? ORANGE : NAVY });
}
function stall(ik, x, z, ry, i, side = true) {
  const C = Math.cos(ry), S = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * S, z - lx * S + lz * C];
  const bx = (m, lx, y, lz, w, h, d, color) => { const [px, pz] = L(lx, lz); ik.boxC(m, px, y, pz, w, h, d, { ry, color }); };
  bx('wood', 0, 0, 0.02, 1.04, 2.3, 0.04, '#b78a57');
  bx('wood', -0.52, 0, 0.3, 0.04, 2.3, 0.6, '#a67a49'); if (side) bx('wood', 0.52, 0, 0.3, 0.04, 2.3, 0.6, '#a67a49');
  bx('wood', 0, 0, 0.3, 1.0, 0.42, 0.6, '#b78a57');
  bx('fabric', 0, 0.42, 0.32, 0.94, 0.035, 0.52, NAVY);
  bx('wood', 0, 1.8, 0.3, 1.0, 0.04, 0.6, '#b78a57');
  bx('matte', 0, 2.18, 0.56, 1.0, 0.12, 0.03, i % 2 ? NAVY : ORANGE);
  const [hx, hz] = L(-0.22, 0.3); helmet(ik, hx, 1.84, hz, i % 5 === 3 ? '#f4f1ea' : ORANGE, ry + Math.PI / 2);
  const jc = i % 3 === 1 ? NAVY : i % 3 === 2 ? '#f4f1ea' : ORANGE;
  bx('matte', 0.14, 0.92, 0.1, 0.5, 0.6, 0.04, jc); bx('matte', 0.14, 1.36, 0.1, 0.8, 0.17, 0.04, jc);
  bx('matte', 0.14, 1.46, 0.122, 0.5, 0.035, 0.005, jc === '#f4f1ea' ? NAVY : '#f4f1ea'); bx('matte', 0.14, 0.95, 0.122, 0.5, 0.035, 0.005, jc === NAVY ? ORANGE : NAVY);
  bx('plastic', -0.3, 0.46, 0.34, 0.12, 0.09, 0.28, '#f0f0f0'); bx('plastic', -0.16, 0.46, 0.34, 0.12, 0.09, 0.28, '#f0f0f0');   // cleats
}
function sousaphone(ik, x, z, ry) {
  const m = { preset: 'metal', color: '#efe9d8', rough: 0.3, side: 'double' };
  ik.geo(m, new THREE.TorusGeometry(0.4, 0.055, 8, 22), x, 1.15, z, { ry });
  ik.geo(m, new THREE.TorusGeometry(0.26, 0.04, 8, 18), x, 1.1, z, { ry });
  ik.geo(m, new THREE.CylinderGeometry(0.36, 0.07, 0.55, 18, 1, true), x + 0.2 * Math.sin(ry), 1.82, z + 0.2 * Math.cos(ry), { rx: 1.1, ry });
  ik.tube('steel', [x, 0, z], [x, 0.75, z], 0.02); ik.cyl('steel', x, 0, z, 0.2, 0.22, 0.02, { color: '#444' });
}
function snare(ik, x, z, y = 0.78) {
  ik.cyl('plastic', x, y, z, 0.18, 0.18, 0.15, { color: '#f4f1ea', seg: 18 });
  ik.cyl('chrome', x, y + 0.15, z, 0.19, 0.19, 0.015, { seg: 18 }); ik.cyl('chrome', x, y - 0.012, z, 0.19, 0.19, 0.015, { seg: 18 });
  ik.cyl('matte', x, y + 0.165, z, 0.175, 0.175, 0.004, { color: '#f7f4ea', seg: 18 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; ik.tube('chrome', [x, y, z], [x + Math.cos(a) * 0.32, 0, z + Math.sin(a) * 0.32], 0.012, 5); }
}

// ------------------------------------------------------------------------------------------------ the building
export function build(ik, ctx) {
  const game = ctx.game, I = ctx.interiors, F = ctx.flags || {};
  ik.ambient = { sky: '#fff3e2', ground: '#6b5d4c', k: 0.64, env: 0.55 };
  const S = { t: 0, run: null, speech: null, drum: null, score: [0, 0], crowd: 0, smoke: 0, smokeOn: false, swing: 0, swingV: 0, riding: false, roar: null, tdN: 0, honk: 0, play: -1, seen: new Set(), cookie: false };
  const team = [];                       // indices of the players in the locker room (they cheer)
  let tdRibbon = null, recSign = null, board = null, acornIn = null, acornOut = null, signPivot = null, smokeG = null, scoreSign = null, onAir = null;
  const arches = [], puffs = [];
  const toast = (a, b, ms) => game.hud && game.hud.toast(a, b, ms || 4200);
  const award = (n, why) => { try { game.fun && game.fun.award && game.fun.award(n, why); } catch { /* no points system */ } };
  const once = (key, n, why) => { if (I && !I.flags[key]) { I.setFlag(key, true); award(n, why); return true; } return false; };
  const localOf = (it) => { const P = game.player.pos, dx = P.x - it.root.position.x, dz = P.z - it.root.position.z, c = Math.cos(it.ry), s = Math.sin(it.ry); return [dx * c - dz * s, dx * s + dz * c]; };
  const moveTo = (x, y, z, yaw) => {
    const it = I.inside && I.inside.it; if (!it) return;
    const [wx, wz] = it.T([x, z]), P = game.player;
    P.pos.set(wx, y, wz); P.vy = 0; P.speed = 0; it.coll.cur = y;
    const a = it.ry + yaw, f = Math.atan2(Math.sin(a), -Math.cos(a)); P.facing = f; game.rig.yaw = f; game.rig.hasHead = false;
  };

  // lights, most important first (High uses 8, Low 3)
  ik.light(0, 4.8, 5, { k: 4.5, dist: 28 });
  ik.light(11, 3.2, 20, { k: 5, dist: 20 });
  ik.light(0, 2.7, 46, { k: 6, dist: 24, color: '#ffb070' });
  ik.light(-23, 3.5, 6, { k: 4, dist: 18, color: '#ffe2b8' });
  ik.light(23, 3.5, 6, { k: 4.5, dist: 18 });
  ik.light(0, PY + 2.7, 34.6, { k: 4.5, dist: 24 });
  ik.light(-8, 2.9, 16, { k: 3.5, dist: 13 });
  ik.light(0, 3.2, 20, { k: 3.5, dist: 15 });

  hall(); fame(); band(); corridor(); locker(); equipment(); liftLobby(); tunnel(); press();
  const keep = ik.bounds.clone(); const crowdMat = bowl(); ik.bounds.copy(keep);   // (the bowl is scenery: keep the key light on the rooms)

  // ============================================================================================ Great West Hall
  function hall() {
    const H = 5.4;
    ik.room(-16, 0, 16, 10, { floor: { preset: 'terrazzo', rough: 1, color: '#cfcbc2' }, ceil: 'ceiling', walls: 'plaster', wallColor: '#e6dfcf', h: H,
      doors: { s: [{ at: 16.1 - GATE - 1.5, w: 3.0, h: 3.0 }, { at: 14.6, w: 3.0, h: 3.0 }, { at: 16.1 + GATE - 1.5, w: 3.0, h: 3.0 }], n: [{ w: 4.6, h: 3.3 }], w: [{ w: 2.4, h: 2.7 }], e: [{ w: 2.4, h: 2.7 }] } });
    ik.entrance({ w: 3.0, h: 3.0, frameColor: '#3a2a20' });
    for (const [x, di] of [[GATE, 2], [-GATE, 3]]) { ik.entrance({ x, w: 3.0, h: 3.0, frameColor: '#3a2a20' }); ik.exits[ik.exits.length - 1].door = di; }
    // brick wainscot with a limestone cap
    const wains = (x0, z0, x1, z1) => { ik.box('brick', x0, 0, z0, x1, 1.15, z1, { color: BRICK }); ik.box('plaster', x0 - 0.01, 1.15, z0 - 0.01, x1 + 0.01, 1.24, z1 + 0.01, { color: STONE }); };
    wains(-16, 0, -GATE - 1.62, 0.05); wains(-GATE + 1.62, 0, -1.62, 0.05); wains(1.62, 0, GATE - 1.62, 0.05); wains(GATE + 1.62, 0, 16, 0.05); wains(-16, 9.95, -2.4, 10); wains(2.4, 9.95, 16, 10);
    wains(-16, 0, -15.95, 3.7); wains(-16, 6.3, -15.95, 10); wains(15.95, 0, 16, 3.7); wains(15.95, 6.3, 16, 10);
    // limestone columns, like the colonnade overhead
    for (const x of [-11, -5.5, 5.5, 11]) {
      ik.boxC('plaster', x, 0, 5, 1.1, 0.3, 1.1, { color: STONE });
      ik.cyl('plaster', x, 0.3, 5, 0.38, 0.44, H - 0.75, { color: STONE, seg: 18, collide: [0, H] });
      ik.cyl('plaster', x, H - 0.45, 5, 0.52, 0.4, 0.2, { color: STONE, seg: 18 }); ik.boxC('plaster', x, H - 0.25, 5, 1.1, 0.25, 1.1, { color: STONE });
    }
    for (const x of [-8.25, 0, 8.25]) for (const z of [2.6, 7.4]) ik.pendant(x, H, z, { drop: 1.1, r: 0.34, shade: '#3a2a20', k: 5 });
    // banners between the columns
    [-8.25, -2.75, 2.75, 8.25].forEach((x, i) => {
      const c = i % 2 ? NAVY : ORANGE;
      ik.box('fabric', x - 0.55, 2.75, 4.98, x + 0.55, 5.1, 5.02, { color: c }); ik.tube('steel', [x - 0.65, 5.12, 5], [x + 0.65, 5.12, 5], 0.02);
      for (const [zz, ry] of [[4.97, Math.PI], [5.03, 0]]) ik.text('', x, 3.95, zz, { w: 1.06, h: 2.3, px: 320, ry, bg: c, lines: [''], draw: (g, W, HH) => { blockI(g, W / 2, HH * 0.42, W * 0.62, i % 2 ? ORANGE : '#ffffff', i % 2 ? '#ffffff' : NAVY); g.fillStyle = '#fff'; g.font = `800 ${W * 0.15}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(['ILLINI', 'EST. 1923', 'ILLINOIS', 'I-L-L'][i], W / 2, HH * 0.86); } });
    });
    // the dedication, in stone
    ik.text('', 9.2, 3.0, 9.94, { w: 9.6, h: 3.0, px: 256, ry: Math.PI, bg: '#d6cdb8', lines: [''], draw: (g, W, HH) => {
      g.strokeStyle = '#a89c80'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, HH - 20); g.fillStyle = '#4a4032'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${HH * 0.17}px ${SERIF}`; g.fillText('MEMORIAL STADIUM', W / 2, HH * 0.2);
      g.font = `600 ${HH * 0.08}px ${SERIF}`; g.fillText('DEDICATED OCTOBER 18, 1924', W / 2, HH * 0.38);
      g.font = `500 ${HH * 0.085}px ${SERIF}`;
      ['In memory of the Illinois students and alumni', 'who gave their lives in the First World War.', 'Their names are carved on the columns above you.'].forEach((l, i) => g.fillText(l, W / 2, HH * (0.56 + i * 0.125)));
    } });
    ik.spot('ms-plaque', 9.2, 8.6, 'Read the dedication', () => toast('Memorial Stadium', 'Opened in November 1923 and dedicated on October 18, 1924, the stadium is a memorial to the Illinois students and alumni who died in the First World War. Each name is carved on one of the columns upstairs. Take a moment before you run anywhere.', 7000), { r: 2.2 });
    // what's on today (also the list of things to do)
    ik.menuBoard(-9.2, 3.0, 9.94, 9.0, 3.0, 'TODAY AT THE STADIUM', [['Run out of the tunnel', 'straight ahead'], ['Pre-game speech', 'locker room'], ['Draw up a play', 'locker room'], ['Drum line auditions', 'band room, left'], ['Guest announcer', 'press lift'], ['Hall of Fame', 'on your right']], Math.PI, { accent: '#ff8a3c', bg: '#0f2040' });
    for (const [str, x, z, ry, w] of [["PLAYERS' TUNNEL  ·  LOCKER ROOM  ·  PRESS LIFT", 0, 9.93, Math.PI, 4.6], ['MARCHING ILLINI BAND ROOM', 15.93, 5, -Math.PI / 2, 3.2], ['HALL OF FAME', -15.93, 5, Math.PI / 2, 2.4]])
      ik.text(str, x, x === 0 ? 3.62 : 3.02, z, { w, h: 0.42, px: 96, ry, bg: NAVY, fg: '#ffffff', glow: 1.15 });
    // benches, stanchions, people
    ik.sofa(-6.5, 0.75, 2.6, 0, { mat: 'leather', color: '#6b3a22' });
    ik.plant(-14.9, 8.9, { s: 1.3 }); ik.plant(14.9, 8.9, { s: 1.3 });
    for (const x of [-2.6, 2.6]) for (const z of [7.2, 8.8]) { ik.cyl('chrome', x, 0, z, 0.03, 0.03, 0.95, {}); ik.cyl('chrome', x, 0, z, 0.16, 0.18, 0.03, {}); }
    for (const x of [-2.6, 2.6]) ik.tube({ preset: 'fabric', color: '#b3261e' }, [x, 0.9, 7.2], [x, 0.9, 8.8], 0.025);
    ik.counter(7.2, 1.9, 4.2, Math.PI, { bodyColor: NAVY, topColor: '#e9e4d8' });
    ik.menuBoard(7.2, 3.0, 0.07, 4.2, 1.5, 'GAMEDAY GRILL', [['Stadium hot dog', '2'], ['Popcorn, orange + blue salt', '2'], ['Nachos, extra everything', '2'], ['Lemon shake-up', '2']], 0, { accent: '#ff8a3c' });
    ik.box('metal', 5.5, 1.05, 1.7, 6.1, 1.2, 2.2, { color: '#b3261e' }); ik.box('glass', 5.52, 1.2, 1.72, 6.08, 1.75, 2.18, {}); ik.box('glow', 5.6, 1.2, 1.8, 6.0, 1.42, 2.1, { color: new THREE.Color('#ffd76a').multiplyScalar(1.5) }); ik.box('metal', 5.5, 1.75, 1.7, 6.1, 1.82, 2.2, { color: '#b3261e' });
    for (let k = 0; k < 4; k++) ik.cyl('plastic', 8.1 + k * 0.22, 1.05, 1.85, 0.05, 0.04, 0.13, { color: k % 2 ? ORANGE : '#f4f1ea', seg: 10 });
    ik.npc(7.2, 0.9, { pose: 'serve', ry: 0, seed: 4141 });
    const FOOD = [['Stadium hot dog', 'Mustard, relish, and a bun that has seen things. It is perfect.'], ['Popcorn', 'Orange salt on one side, blue on the other. You shake the bag. It is now a regrettable brown and still delicious.'], ['Nachos', 'Extra everything. The tray bends. You are going to need both hands and a plan.'], ['Lemon shake-up', 'Half a lemon, a shocking amount of sugar, and ice. It tastes like the county fair came to the game.']];
    ik.spot('ms-grill', 7.2, 3.0, 'Order at the Gameday Grill (2 acorns)', (g) => {
      const f = FOOD[(S.food = ((S.food ?? -1) + 1)) % FOOD.length], F2 = g.fun;
      let paid = false; try { if (F2 && F2.s && F2.s.pts >= 2) { F2.s.pts -= 2; F2.save && F2.save(); paid = true; } } catch { /* no wallet */ }
      toast(f[0], f[1] + (paid ? '' : ' (You are short on acorns, so this one is on the house. Do not tell the usher.)'), 5000);
      if (S.food === FOOD.length - 1) once('ms.grill', 8, 'Ate the whole Gameday Grill menu');
    }, { r: 1.5 });
    ik.npc(2.6, 5.4, { ry: Math.PI + 0.5, name: 'Usher', say: ['Welcome to Memorial Stadium. Hall of Fame on your right, band room on your left, and if anybody asks, you are with the team.', 'Straight ahead is the tunnel. Press E at the start line and run. Do not stop to wave. Okay, wave a little.', 'The lift to the press box is down the team corridor, second door on the right. Cookies are for media. You look like media.'] });
    ik.npc(-12.5, 6.8, { pose: 'walk', path: [[-12.5, 7.2], [-3.5, 3.0], [3.5, 4.2], [9.5, 4.0], [13.6, 4.6], [13, 7.4], [6, 6.6], [-6, 6.6]], speed: 1.0 });
    ik.npc(-7.2, 1.0, { pose: 'sit', ry: 0, name: 'Alum', say: ['Class of a long time ago. I come and sit here on quiet days. The hall sounds different when the stands are empty.', 'My grandfather showed me his cousin\'s name on a column once. I still look up every time I walk in.'] });
  }

  // ============================================================================================ Hall of Fame
  function fame() {
    const x0 = -30, x1 = -16.2, z1 = 12, H = 4;
    ik.room(x0, 0, x1, z1, { floor: 'oak', ceil: 'ceiling', ceilColor: '#3a3d44', walls: 'plaster', wallColor: '#1b2f55', h: H, noWalls: 'w' });
    ik.wall('plaster', -16.1, 10.1, -16.1, z1 + 0.1, 0, H, { color: '#1b2f55' });
    for (const [za, zb, ya] of [[0, 3.8, 0], [6.2, 10.1, 0], [3.8, 6.2, 2.7]]) ik.box('plaster', -16.225, ya, za, -16.2, H, zb, { color: '#1b2f55', skip: 'tb' });
    for (const x of [-27, -23, -19]) for (const z of [3, 9]) ik.lightPanel(x, H - 0.01, z, 0.5, 0.5, { k: 2.6, color: '#ffe9c8' });
    ik.text('HALL OF FAME', -16.24, 3.2, 8.2, { w: 3.0, h: 0.5, px: 96, ry: -Math.PI / 2, bg: null, fg: '#ff8a3c', glow: 1.4 });
    // Red Grange, on the far wall
    ik.text('', x0 + 0.02, 2.15, 6, { w: 5.4, h: 2.9, px: 320, ry: Math.PI / 2, lines: [''], draw: (g, W, HH) => drawJersey(g, W, HH, { bg: '#0d1b33', body: ORANGE, trim: '#ffffff', num: '77', fg: '#f4ead8', accent: '#ff8a3c', title: 'RED GRANGE', sub: 'THE GALLOPING GHOST  ·  HALFBACK 1923-25', lines: ['On October 18, 1924, the day this stadium', 'was dedicated, he ran for four touchdowns', 'against Michigan in the first twelve minutes.', 'His 77 is retired.'] }) });
    vitrine(ik, x0 + 0.75, 10.2, 0.7, 1.8);
    { const g = new THREE.SphereGeometry(0.13, 12, 8); g.scale(1, 0.85, 1.1); ik.geo('leather', g, x0 + 0.75, 1.03, 9.8, { color: '#8a5a38' }); ik.boxC('leather', x0 + 0.75, 0.93, 9.8, 0.2, 0.1, 0.05, { color: '#6a4028' }); football(ik, x0 + 0.75, 0.92, 10.65, 1.2); }
    ik.text('LEATHER HELMET, 1920s', x0 + 1.115, 0.6, 10.2, { w: 1.2, h: 0.16, px: 48, ry: Math.PI / 2, bg: '#1d1f21', fg: '#d6a531' });
    ik.spot('ms-grange', x0 + 2.6, 6, 'Read about Red Grange', () => { toast('Red Grange, No. 77', 'The Galloping Ghost. In the dedication game against Michigan on October 18, 1924, he scored four touchdowns in the first twelve minutes, on this field. The leather helmet in the case would not pass a modern equipment check.', 7000); once('ms.grange', 5, 'Hall of Fame: Red Grange'); }, { r: 2.0 });
    // Dick Butkus, on the back wall
    ik.text('', -23.2, 2.15, z1 - 0.02, { w: 5.4, h: 2.9, px: 320, ry: Math.PI, lines: [''], draw: (g, W, HH) => drawJersey(g, W, HH, { bg: '#f1e9d8', body: NAVY, trim: ORANGE, num: '50', fg: '#13294b', accent: '#c2410c', title: 'DICK BUTKUS', sub: 'CENTER AND LINEBACKER  ·  1962-64', lines: ['He played both ways here and helped', 'take Illinois to the 1964 Rose Bowl.', 'The award for the best linebacker in', 'college football carries his name.', 'His 50 is retired.'] }) });
    ik.spot('ms-butkus', -23.2, z1 - 1.6, 'Read about Dick Butkus', () => { toast('Dick Butkus, No. 50', 'Center on offence, linebacker on defence, from 1962 to 1964, and a Rose Bowl winner with Illinois. Numbers 50 and 77 are retired. Nobody here asks to wear them.', 6500); once('ms.butkus', 5, 'Hall of Fame: Dick Butkus'); }, { r: 2.0 });
    // trophy cases along the front wall
    [-19.4, -23.0, -26.6].forEach((x, k) => {
      vitrine(ik, x, 0.5, 2.4, 0.6);
      for (let j = 0; j < 4; j++) { const px = x - 0.85 + j * 0.56; if ((j + k) % 3 === 0) { football(ik, px, 0.92, 0.5, 0.4 + j); ik.boxC('wood', px, 0.9, 0.5, 0.2, 0.02, 0.12, { color: '#3a2a1c' }); } else cup(ik, px, 0.9, 0.5, 1.2 + ((j * 7 + k * 3) % 4) * 0.25); }
    });
    ik.text('BIG TEN CHAMPIONS  ·  ROSE BOWL  ·  ORANGE AND BLUE', -23, 2.55, 0.02, { w: 9.6, h: 0.4, px: 64, bg: null, fg: '#f4ead8' });
    // a column from the colonnade
    ik.boxC('plaster', -18.2, 0, 10.4, 0.9, 0.25, 0.9, { color: STONE }); ik.cyl('plaster', -18.2, 0.25, 10.4, 0.3, 0.34, 3.2, { color: STONE, seg: 16, collide: true }); ik.boxC('plaster', -18.2, 3.45, 10.4, 0.9, 0.2, 0.9, { color: STONE });
    ik.text('', -19.6, 1.5, z1 - 0.02, { w: 1.9, h: 1.2, px: 192, ry: Math.PI, bg: '#d6cdb8', lines: [''], draw: (g, W, HH) => { g.fillStyle = '#4a4032'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${HH * 0.13}px ${SERIF}`; g.fillText('THE COLUMNS', W / 2, HH * 0.18); g.font = `500 ${HH * 0.085}px ${SERIF}`; ['The columns of the east', 'and west colonnades carry', 'the names of Illinois', 'students and alumni lost', 'in the First World War.'].forEach((l, i) => g.fillText(l, W / 2, HH * (0.38 + i * 0.12))); } });
    // the empty plinth in the middle (the Golden Acorn turns up here once you find it)
    ik.cyl('marble', -23, 0, 6, 0.42, 0.48, 1.0, { seg: 20, collide: true });
    ik.text('', -23, 0.62, 5.5, { w: 0.6, h: 0.3, px: 96, ry: Math.PI, bg: '#1d1f21', lines: [''], draw: (g, W, HH) => { g.fillStyle = '#d6a531'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${HH * 0.24}px ${SERIF}`; g.fillText('THE GOLDEN ACORN', W / 2, HH * 0.32); g.fillStyle = '#ddd'; g.font = `500 ${HH * 0.17}px system-ui`; g.fillText('missing since nobody knows when', W / 2, HH * 0.7); } });
    ik.spot('ms-plinth', -23, 5.0, 'Look at the plinth', () => toast('The Golden Acorn', I.flags['ms.acorn'] ? 'Back where it belongs, slightly dusty and very smug. The squirrels have sent a card.' : 'An empty plinth with a ring of dust the size of an acorn. The label says it went missing "from the equipment room, probably". Somebody should look behind the helmets.', 5600), { r: 1.6 });
    ik.npc(-20.6, 8.2, { ry: 2.6, name: 'Docent', say: ['Grange wore 77, Butkus wore 50. Those are the two you will not see on the field any more.', 'People walk in for the trophies and stay for the columns. Go and read the stone in the Great West Hall.', 'That plinth? The Golden Acorn. Went missing years ago. I blame the equipment room. Everything ends up in the equipment room.'] });
    ik.npc(-27.2, 8.4, { ry: -1.9, pose: 'stand' });
  }

  // ============================================================================================ Marching Illini band room
  function band() {
    const x0 = 16.2, x1 = 30, z1 = 11.4, H = 4;
    ik.room(x0, 0, x1, z1, { floor: 'oak', ceil: 'ceiling', walls: 'plaster', wallColor: '#ece6d6', h: H, noWalls: 'e' });
    ik.wall('plaster', 16.1, 10.1, 16.1, z1 + 0.1, 0, H, { color: '#ece6d6' });
    for (const x of [19.5, 23, 26.5]) for (const z of [3, 8.4]) ik.lightPanel(x, H - 0.01, z, 1.2, 0.6, { k: 2.8 });
    // acoustic panels
    for (let k = 0; k < 6; k++) ik.box('fabric', 17.4 + k * 2.1, 2.3, z1 - 0.06, 19.0 + k * 2.1, 3.5, z1, { color: k % 2 ? NAVY : ORANGE });
    ik.text('MARCHING ILLINI', 23.1, 3.55, 0.02, { w: 6.4, h: 0.6, px: 96, bg: null, fg: NAVY });
    // drill chart
    ik.text('', 20.2, 1.75, 0.02, { w: 3.2, h: 1.7, px: 256, bg: '#f7f7f4', lines: [''], draw: (g, W, HH) => {
      g.strokeStyle = '#9aa0a6'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, HH - 6);
      g.fillStyle = '#c62828'; g.font = `700 ${HH * 0.09}px ${MARKER}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('HALFTIME  ·  DRILL CHART 7: the Block I', W * 0.04, HH * 0.09);
      g.strokeStyle = '#c9d2dc'; g.lineWidth = 1; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(W * (0.06 + i * 0.088), HH * 0.18); g.lineTo(W * (0.06 + i * 0.088), HH * 0.9); g.stroke(); }
      g.fillStyle = '#1f4fbf';
      const dot = (u, v) => { g.beginPath(); g.arc(W * u, HH * v, HH * 0.012, 0, 7); g.fill(); };
      for (let i = 0; i < 9; i++) { dot(0.36 + i * 0.035, 0.26); dot(0.36 + i * 0.035, 0.32); dot(0.36 + i * 0.035, 0.76); dot(0.36 + i * 0.035, 0.82); }
      for (let j = 0; j < 7; j++) for (let i = 3; i < 6; i++) dot(0.36 + i * 0.035, 0.38 + j * 0.055);
      g.fillStyle = '#1b5e20'; g.font = `600 ${HH * 0.065}px ${MARKER}`; g.fillText('sousaphones dot the I. no pressure.', W * 0.04, HH * 0.955);
    } });
    // the battery along the back wall: bass drums, tenors, cymbals
    for (let k = 0; k < 4; k++) {
      const x = 17.6 + k * 1.25, r = 0.34 + k * 0.045;
      ik.geo('plastic', new THREE.CylinderGeometry(r, r, 0.4, 22), x, r + 0.06, z1 - 0.9, { rx: Math.PI / 2, color: '#f4f1ea' });
      for (const dz of [-0.2, 0.2]) ik.geo('plastic', new THREE.TorusGeometry(r, 0.022, 6, 22), x, r + 0.06, z1 - 0.9 + dz, { color: ORANGE });
      ik.boxC('steel', x, 0, z1 - 0.9, 0.5, 0.06, 0.5, { color: '#333' });
    }
    ik.text('', 17.6, 0.4, z1 - 1.105, { w: 0.5, h: 0.5, px: 128, ry: Math.PI, bg: null, lines: [''], draw: (g, W, HH) => blockI(g, W / 2, HH / 2, W * 0.5, ORANGE, NAVY) });
    for (let k = 0; k < 2; k++) { const x = 23.4 + k * 1.7; for (const [dx, r] of [[-0.42, 0.13], [-0.14, 0.15], [0.16, 0.17], [0.48, 0.19]]) { ik.cyl('plastic', x + dx, 0.82, z1 - 0.8, r, r * 0.92, 0.26, { color: '#f4f1ea', seg: 14 }); ik.cyl('chrome', x + dx, 1.08, z1 - 0.8, r + 0.008, r + 0.008, 0.012, { seg: 14 }); } ik.tube('steel', [x, 0, z1 - 0.8], [x, 0.82, z1 - 0.8], 0.02); ik.cyl('steel', x, 0, z1 - 0.8, 0.25, 0.27, 0.02, {}); }
    for (const x of [27.4, 28.3]) { ik.tube('chrome', [x, 0, z1 - 0.7], [x, 1.25, z1 - 0.7], 0.014); ik.cyl(GOLD, x, 1.25, z1 - 0.7, 0.02, 0.24, 0.03, { seg: 18 }); ik.cyl('chrome', x, 0, z1 - 0.7, 0.18, 0.2, 0.02, {}); }
    ik.solidBox(16.9, z1 - 1.35, 28.8, z1, 0, 1.4);
    // the snare line, and the practice snare with its beat lights
    for (let k = 0; k < 3; k++) snare(ik, 18.2 + k * 1.1, 7.6);
    ik.solidBox(17.8, 7.3, 20.8, 7.9, 0, 1.0);
    snare(ik, 23.6, 6.0, 0.8); ik.solidCircle(23.6, 6.0, 0.25, 0, 1.0);
    ik.box('matte', 22.7, 1.55, 7.52, 24.5, 2.5, 7.6, { color: '#16181c' }); ik.tube('steel', [22.9, 0, 7.56], [22.9, 1.55, 7.56], 0.025); ik.tube('steel', [24.3, 0, 7.56], [24.3, 1.55, 7.56], 0.025);
    ik.solidBox(22.7, 7.4, 24.5, 7.7, 0, 2.5);
    // sousaphones on the far wall, shakos on a shelf
    for (let k = 0; k < 4; k++) sousaphone(ik, x1 - 0.8, 1.6 + k * 1.5, -Math.PI / 2);
    ik.solidBox(x1 - 1.3, 0.9, x1, 6.9, 0, 2.2);
    ik.box('wood', 25.2, 1.5, 0, 29.6, 1.54, 0.34, { color: '#b78a57' });
    for (let k = 0; k < 7; k++) { const x = 25.6 + k * 0.6; ik.cyl('matte', x, 1.54, 0.17, 0.085, 0.1, 0.2, { color: NAVY, seg: 12 }); ik.cyl('matte', x, 1.54, 0.17, 0.12, 0.12, 0.012, { color: '#111', seg: 12 }); ik.cyl('fabric', x, 1.74, 0.17, 0.045, 0.025, 0.24, { color: k % 2 ? '#ffffff' : ORANGE, seg: 8 }); }
    // chairs and stands for the winds, a podium
    for (let k = 0; k < 5; k++) { const a = -0.7 + k * 0.35, x = 21.6 + Math.sin(a) * 3.4, z = 0.6 + Math.cos(a) * 3.2; ik.chair(x, z, a + Math.PI, { color: '#2a2d33' }); ik.tube('steel', [x - Math.sin(a) * 0.7, 0, z - Math.cos(a) * 0.7], [x - Math.sin(a) * 0.7, 1.05, z - Math.cos(a) * 0.7], 0.012); ik.boxC('matte', x - Math.sin(a) * 0.7, 1.02, z - Math.cos(a) * 0.7, 0.46, 0.3, 0.02, { ry: a, color: '#1b1c1f' }); }
    ik.boxC('wood', 21.6, 0, 1.3, 1.1, 0.22, 1.1, { color: '#8a623a', collide: [0, 0.22] });
    ik.npc(25.4, 4.6, { ry: -2.2, name: 'Drum Major', say: ['Snare auditions are open. Stand at the practice drum, press E to start, then E on every beat. Watch the lights and the ring.', 'Sixteen beats. Hit twelve and you march on Saturday. Hit sixteen and I will learn your name.', 'The sousaphones are not toys. They are, however, extremely fun. I did not say that.'] });
    for (const [a, seed] of [[-0.35, 311], [0.7, 977]]) ik.npc(21.6 + Math.sin(a) * 3.4, 0.6 + Math.cos(a) * 3.2, { pose: 'sit', ry: a + Math.PI, seed });
  }

  // ============================================================================================ team corridor
  function corridor() {
    const H = 3.6;
    ik.room(-2.5, 10.2, 2.5, TZ0, { floor: { preset: 'concrete', color: '#747982' }, ceil: 'ceiling', walls: 'plaster', wallColor: '#eef0f2', h: H, noWalls: 'sn',
      doors: { w: [{ at: 9.1, w: 2.0 }], e: [{ at: 4.5, w: 1.8 }, { at: 13.8, w: 1.8 }] } });
    for (let z = 12; z < 30; z += 4) ik.lightPanel(0, H - 0.01, z, 1.2, 0.3, { k: 3 });
    ik.box('matte', -0.12, 0, 10.2, 0.12, 0.006, TZ0, { color: ORANGE });
    for (const [z0, z1] of [[10.2, 19], [21, 29.8]]) ik.box('matte', 2.48, 1.0, z0, 2.5, 1.14, z1, { color: ORANGE });
    for (const [z0, z1] of [[10.2, 14.6], [16.4, 23.9], [25.7, 29.8]]) ik.box('matte', -2.5, 1.0, z0, -2.48, 1.14, z1, { color: ORANGE });
    for (const [str, x, z, ry, w] of [['LOCKER ROOM', 2.47, 20, -Math.PI / 2, 1.9], ['EQUIPMENT', -2.47, 15.5, Math.PI / 2, 1.6], ['PRESS BOX LIFT', -2.47, 24.8, Math.PI / 2, 1.7]])
      ik.text(str, x, 2.6, z, { w, h: 0.3, px: 64, ry, bg: NAVY, glow: 1.1 });
    ik.text('I-L-L', 2.47, 2.05, 14.6, { w: 4.2, h: 1.2, px: 128, ry: -Math.PI / 2, bg: null, fg: NAVY, weight: 900 });
    ik.text('I-N-I', -2.47, 2.05, 20.2, { w: 4.2, h: 1.2, px: 128, ry: Math.PI / 2, bg: null, fg: ORANGE, weight: 900 });
    ik.poster(2.47, 1.75, 17.9, 0.75, 1.05, -Math.PI / 2, { title: 'SATURDAY', sub: 'is for the tunnel', colors: [NAVY, ORANGE, CREAM] });
    ik.poster(2.47, 1.75, 22.6, 0.75, 1.05, -Math.PI / 2, { title: 'HYDRATE', sub: 'then dominate', colors: [ORANGE, NAVY, '#ffffff'] });
    ik.poster(-2.47, 1.75, 12.3, 0.75, 1.05, Math.PI / 2, { title: 'ROSE BOWL', sub: 'champions 1964', colors: ['#7a1f2b', '#e7c873', CREAM] });
    ik.text('PLAYERS AND GUESTS OF THE SQUIRRELS ONLY', 2.47, 2.05, 26, { w: 4.6, h: 0.34, px: 64, ry: -Math.PI / 2, bg: null, fg: '#5a6270' });
    ik.npc(1.5, 27.2, { ry: 2.9, name: 'Tunnel Captain', say: ['Start line is just through the portal. Press E there and the smoke comes on. Then you run until you see turf.', 'Slap the sign on the way out. Everybody slaps the sign. Even the kicker, and the kicker has to jump.', 'Best time today is whatever you make it. I have seen linemen do it in nine seconds and a tuba do it in twelve.'] });
  }

  // ============================================================================================ home locker room
  function locker() {
    const x0 = 2.7, x1 = 20, z0 = 12, z1 = 28, H = 3.6;
    ik.room(x0, z0, x1, z1, { floor: { preset: 'carpet', color: '#22386a' }, ceil: 'ceiling', walls: 'plaster', wallColor: '#e9e4d8', h: H, noWalls: 'e' });
    for (const x of [6.5, 11.5, 16.5]) for (const z of [15.5, 20, 24.5]) ik.lightPanel(x, H - 0.01, z, 1.2, 0.6, { k: 3 });
    // stalls on three walls
    let n = 0;
    for (let x = 4.4; x <= 18.4; x += 1.08) stall(ik, x, z1 - 0.02, Math.PI, n++);
    for (let z = 13.5; z <= 26.2; z += 1.08) stall(ik, x1 - 0.02, z, -Math.PI / 2, n++);
    for (let x = 7.6; x <= 18.4; x += 1.08) stall(ik, x, z0 + 0.02, 0, n++);
    ik.solidBox(3.8, z1 - 0.66, 19.0, z1, 0, 2.3); ik.solidBox(x1 - 0.66, 12.9, x1, 26.8, 0, 2.3); ik.solidBox(7.0, z0, 19.0, z0 + 0.66, 0, 2.3);
    ik.text('ILLINOIS', 11.4, 2.95, z1 - 0.02, { w: 7.0, h: 0.56, px: 96, ry: Math.PI, bg: NAVY, fg: '#ff7a2a', weight: 900 });
    ik.text('FIGHTING ILLINI', x1 - 0.02, 2.95, 19.9, { w: 7.0, h: 0.56, px: 96, ry: -Math.PI / 2, bg: NAVY, fg: '#ff7a2a', weight: 900 });
    // the Block I woven into the carpet
    ik.box('matte', 9.9, 0, 19.4, 13.1, 0.006, 20.6, { color: ORANGE }); ik.box('matte', 9.0, 0, 18.5, 9.9, 0.006, 21.5, { color: ORANGE }); ik.box('matte', 13.1, 0, 18.5, 14.0, 0.006, 21.5, { color: ORANGE });
    for (const z of [15.3, 24.7]) { ik.box('wood', 9.6, 0, z - 0.25, 13.4, 0.42, z + 0.25, { color: '#b78a57', collide: [0, 0.5] }); ik.box('leather', 9.64, 0.42, z - 0.23, 13.36, 0.47, z + 0.23, { color: '#1c3260' }); }
    for (const [x, z] of [[10.4, 15.3], [12.6, 24.7]]) helmet(ik, x, 0.47, z, ORANGE, 0.4);
    // the whiteboard on the corridor wall, and the coach
    ik.box('steel', x0, 0.74, 22.6, x0 + 0.03, 2.66, 26.4, { color: '#8a9098' });
    board = dyn(ik, x0 + 0.04, 1.7, 24.5, { w: 3.6, h: 1.8, px: 256, ry: Math.PI / 2, bg: '#f7f7f4' }, (g, W, HH) => {
      g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, W, HH); g.strokeStyle = '#9aa0a6'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, HH - 6);
      g.fillStyle = '#c62828'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${HH * 0.13}px ${MARKER}`; g.fillText('TODAY: BEAT EVERYBODY', W / 2, HH * 0.3);
      g.fillStyle = '#1f4fbf'; g.font = `600 ${HH * 0.08}px ${MARKER}`; g.fillText('press E to draw up a play', W / 2, HH * 0.55); g.fillStyle = '#1b5e20'; g.fillText('X = them    O = us    arrows = hope', W / 2, HH * 0.75);
    });
    ik.spot('ms-play', x0 + 1.5, 24.5, 'Draw up a play', (g) => {
      S.play = (S.play + 1) % PLAYS.length; const p = PLAYS[S.play];
      board.redraw((c, W, HH) => drawPlay(c, W, HH, S.play)); drumHit(g, 'tick', 0.12);
      S.seen.add(S.play); toast(p.name, p.say, 5200);
      if (!once('ms.play', 5, 'Drew up a play') && S.seen.size === PLAYS.length && once('ms.playbook', 10, 'Offensive coordinator: the whole playbook')) toast('The whole playbook', 'Six plays, none of them legal in at least one conference. Coach nods slowly. "You are hired. Unpaid."', 5200);
    }, { r: 1.7 });
    ik.npc(x0 + 1.3, 22.4, { ry: 0.5, name: 'Coach', say: ['Draw something up on the board. I have six plays and I am proud of all of them.', 'When you are ready, stand on the I and say a few words to the team. They respond well to volume.', 'Tunnel is out the door and turn right. Don\'t you walk it. Nobody walks it.'] });
    // hydration table
    ik.table(4.6, 14.2, 1.6, 0.7, { topColor: '#d9d9d9' }); ik.cyl('plastic', 4.2, 0.74, 14.2, 0.2, 0.2, 0.42, { color: ORANGE, seg: 14 }); ik.cyl('plastic', 4.2, 1.16, 14.2, 0.21, 0.21, 0.04, { color: '#f4f1ea', seg: 14 });
    for (let k = 0; k < 6; k++) ik.cyl('plastic', 4.75 + (k % 3) * 0.14, 0.74, 14.05 + Math.floor(k / 3) * 0.16, 0.04, 0.03, 0.1, { color: '#3aa25a', seg: 8 });
    // the team: seated at their stalls
    const seat = (x, z, ry, seed) => { team.push(ik.npcs.length); ik.npc(x, z, { pose: 'sit', ry, seed }); };
    seat(6.56, z1 - 0.44, Math.PI, 101); seat(9.8, z1 - 0.44, Math.PI, 2203); seat(13.04, z1 - 0.44, Math.PI, 3307); seat(16.28, z1 - 0.44, Math.PI, 4409);
    seat(x1 - 0.44, 15.66, -Math.PI / 2, 5501); seat(x1 - 0.44, 19.98, -Math.PI / 2, 6607); seat(x1 - 0.44, 24.3, -Math.PI / 2, 7703);
    seat(9.76, z0 + 0.44, 0, 8807); seat(14.08, z0 + 0.44, 0, 9901);
    ik.spot('ms-speech', 11.5, 20, 'Give the pre-game speech', () => {
      if (S.speech) return;
      const pool = ['"Today we play for every name on those columns. Remember where you are standing."', '"Somebody scheduled an 8 a.m. final for you this week. Take it out on the other team."', '"Sixty minutes. That is one lecture and a bit. You have all survived longer in Foellinger."', '"The Alma Mater has her arms wide open out there. Do NOT make her put them down."', '"Grange scored four on this field in twelve minutes. Nobody is asking for four. Three is fine."', '"Leave it all out there. Then Green Street. In that order."', '"I do not need perfect. I need loud, fast and together. Perfect can come at halftime."'];
      const pick = []; while (pick.length < 3) { const l = pool[Math.floor(Math.random() * pool.length)]; if (!pick.includes(l)) pick.push(l); }
      S.speech = { t0: S.t, lines: pick, said: 0, cheer: false };
      toast('You clear your throat', 'The room goes quiet. Twenty helmets turn your way.', 2600);
    }, { r: 1.9 });
  }

  // ============================================================================================ equipment room
  function goldenAcorn() {
    const g = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: '#e0a92e', metalness: 0.95, roughness: 0.22, emissive: '#3a2400' });
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12).scale(1, 1.25, 1), gm); nut.position.y = 0.13;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5a1e', metalness: 0.9, roughness: 0.4 })); cap.position.y = 0.17;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 6), gm); stem.position.y = 0.31;
    g.add(nut, cap, stem); return g;
  }
  function equipment() {
    const x0 = -14, x1 = -2.7, z0 = 11, z1 = 20.5, H = 3.2;
    ik.room(x0, z0, x1, z1, { floor: { preset: 'concrete', color: '#797c80' }, ceil: 'ceiling', walls: 'plaster', wallColor: '#e3e1da', h: H, noWalls: 'w' });
    for (const x of [-11, -6]) for (const z of [13.5, 18]) ik.lightPanel(x, H - 0.01, z, 1.2, 0.3, { k: 3 });
    const rack = (xa, xb, z, levels = [0.45, 0.95, 1.45]) => {
      for (const x of [xa, xb]) for (const dz of [-0.24, 0.24]) ik.boxC('steel', x, 0, z + dz, 0.04, 2.0, 0.04, { color: '#70767e' });
      for (const y of [...levels, 1.95]) ik.box('steel', xa, y - 0.03, z - 0.26, xb, y, z + 0.26, { color: '#8a9098' });
      let k = 0;
      for (const y of levels) for (let x = xa + 0.25; x < xb - 0.15; x += 0.36) { k++; if (k % 11 === 0) continue; helmet(ik, x, y, z, k % 7 === 0 ? '#f4f1ea' : k % 9 === 0 ? NAVY : ORANGE, Math.PI / 2); }
      for (let x = xa + 0.4; x < xb - 0.3; x += 0.8) ik.boxC('plastic', x, 1.95, z, 0.6, 0.2, 0.42, { color: k++ % 2 ? '#e8e8e8' : '#2a3f6a' });   // shoulder pads
      ik.solidBox(xa, z - 0.28, xb, z + 0.28, 0, 2.1);
    };
    rack(-13.6, -5.2, z0 + 0.32); rack(-13.9, -7.2, 17.3);
    ik.text('HELMETS: ONE EACH. YES, EVEN YOU, KICKERS.', -9.4, 2.55, z0 + 0.02, { w: 5.2, h: 0.36, px: 64, bg: '#f2c230', fg: '#1b1b1b' });
    // ball bin, laundry cart, jersey rail
    ik.box('steel', -4.9, 0, 11.4, -3.3, 0.8, 12.5, { color: '#5e646c', skip: 't', collide: [0, 0.9] });
    for (let k = 0; k < 9; k++) football(ik, -4.6 + (k % 3) * 0.5, 0.52 + Math.floor(k / 3) * 0.12, 11.7 + ((k * 5) % 3) * 0.25, k * 1.3, 1.5);
    ik.box('fabric', -5.0, 0.15, 18.2, -3.6, 0.95, 19.4, { color: '#e9e4d8', skip: 't', collide: [0, 1.0] }); ik.box('fabric', -4.9, 0.6, 18.3, -3.7, 0.9, 19.3, { color: ORANGE });
    ik.tube('steel', [-6.6, 1.7, 19.9], [-3.2, 1.7, 19.9], 0.02); for (let k = 0; k < 9; k++) ik.box('fabric', -6.4 + k * 0.36, 0.95, 19.72, -6.12 + k * 0.36, 1.66, 20.08, { color: [ORANGE, NAVY, '#f4f1ea'][k % 3] });
    ik.solidBox(-6.7, 19.6, -3.1, 20.5, 0, 1.8);
    ik.spot('ms-helmet', -9.4, 12.5, 'Try on a helmet', () => { const L = ['It fits. It smells like victory and a little like 2019. You cannot hear anything, which explains a lot about linemen.', 'Too small. You are wearing a kicker\'s helmet. The kicker is fine with it. The kicker is always fine.', 'This one has a sticker inside: "If found, return to the 50". You put it back, facing the right way.']; toast('Equipment room', L[(S.helm = ((S.helm ?? -1) + 1)) % L.length], 4800); }, { r: 1.6 });
    ik.npc(-7.6, 14.6, { ry: 1.2, name: 'Equipment Manager', say: ['Two hundred helmets, and I can tell you who dented each one.', 'If you are looking for something that went missing, it is behind the back rack. Everything is behind the back rack.', 'Laundry goes in the cart. Not near the cart. In it.'] });
    // behind the back rack: a dusty crate, and in it...
    ik.box('wood', -13.7, 0, 18.7, -12.7, 0.5, 19.9, { color: '#e2c79c', skip: 't', collide: [0, 0.55] });
    ik.box('fabric', -13.66, 0.36, 18.74, -12.74, 0.43, 19.86, { color: '#f1efe9' }); ik.boxC('fabric', -13.35, 0.43, 19.55, 0.5, 0.05, 0.36, { ry: 0.5, color: ORANGE }); ik.cyl('chrome', -12.98, 0.43, 19.0, 0.035, 0.035, 0.03, { seg: 8 });
    ik.box('wood', -13.2, 0, 18.3, -12.4, 0.36, 18.68, { color: '#d2b68a' });
    ik.text('LOST + FOUND 1924 - ?', -12.69, 0.27, 19.3, { w: 1.0, h: 0.22, px: 48, ry: Math.PI / 2, bg: '#c9ab7c', fg: '#2a1c10' });
    acornIn = goldenAcorn(); acornIn.position.set(-13.2, 0.42, 19.2); acornIn.scale.setScalar(1.3); ik.root.add(acornIn);
    acornOut = goldenAcorn(); acornOut.position.set(-23, 1.0, 6); acornOut.scale.setScalar(1.8); ik.root.add(acornOut);
    acornIn.visible = !F['ms.acorn']; acornOut.visible = !!F['ms.acorn'];
    ik.spot('ms-acorn', -12.6, 19.2, 'Look in the dusty crate', () => {
      if (I.flags['ms.acorn']) { toast('The dusty crate', 'A whistle, one left cleat, and a 1987 parking pass. The good stuff is in the Hall of Fame now.', 4200); return; }
      I.setFlag('ms.acorn', true); acornIn.visible = false; acornOut.visible = true; award(20, 'Found the Golden Acorn');
      try { const A = audioOf(game); A && A.success && A.success(); } catch { /* silent */ }
      toast('THE GOLDEN ACORN', 'Under a towel and a whistle: a solid gold acorn, engraved "Awarded by the squirrels, for bravery near a vending machine". You carry it to the empty plinth in the Hall of Fame.', 7500);
    }, { r: 1.5 });
  }

  // ============================================================================================ the lift
  function ride(up) {
    if (S.riding) return; S.riding = true;
    const go = () => { if (up) moveTo(-11.8, PY, 32.6, 0); else moveTo(-7.3, 0, 24.8, Math.PI / 2); toast(up ? 'Press level' : 'Field level', up ? 'Ding. Press box to your left, broadcast booth at the far end. No cheering in the press box (the booth does not count).' : 'Ding. Team corridor ahead. The tunnel is to your right.', 4200); try { const A = audioOf(game); A && A.bell && A.bell(1175, 0.12); } catch { /* silent */ } };
    if (I && I.fadeTo) I.fadeTo(1).then(() => { go(); return I.fadeTo(0); }).then(() => { S.riding = false; }, () => { S.riding = false; });
    else { go(); S.riding = false; }
  }
  function liftDoors(x, y, z, ry) {
    const C = Math.cos(ry), Sn = Math.sin(ry), L = (lx, lz) => [x + lx * C + lz * Sn, z - lx * Sn + lz * C];
    for (const sd of [-1, 1]) { const [px, pz] = L(sd * 0.46, 0.03); ik.boxC('steel', px, y, pz, 0.9, 2.1, 0.04, { ry, color: '#aeb4bb' }); }
    const [fx, fz] = L(0, 0.02); ik.boxC('steel', fx, y + 2.1, fz, 2.0, 0.12, 0.06, { ry, color: '#5e646c' });
    const [bx, bz] = L(1.25, 0.03); ik.boxC('glow', bx, y + 1.1, bz, 0.08, 0.14, 0.02, { ry, color: new THREE.Color('#ff9a4a').multiplyScalar(2.4) });
  }
  function liftLobby() {
    const x0 = -9, x1 = -2.7, z0 = 21.5, z1 = 28, H = 3.2;
    ik.room(x0, z0, x1, z1, { floor: { preset: 'tile', color: '#8b9198' }, ceil: 'ceiling', walls: 'plaster', wallColor: '#e9e9ec', h: H, noWalls: 'w' });
    ik.lightPanel(-6, H - 0.01, 24.8, 0.6, 0.6, { k: 3 });
    liftDoors(x0, 0, 24.8, Math.PI / 2);
    ik.text('PRESS BOX  ·  BROADCAST BOOTH', x0 + 0.02, 2.5, 24.8, { w: 2.6, h: 0.3, px: 64, ry: Math.PI / 2, bg: NAVY, glow: 1.1 });
    ik.text('', -5.8, 1.7, z1 - 0.02, { w: 1.5, h: 1.9, px: 256, ry: Math.PI, bg: '#f4ead8', lines: [''], draw: (g, W, HH) => { g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${HH * 0.1}px system-ui`; g.fillText('MEDIA DAY', W / 2, HH * 0.12); g.fillStyle = ORANGE; g.fillRect(W * 0.1, HH * 0.2, W * 0.8, HH * 0.42); g.fillStyle = '#fff'; g.font = `900 ${HH * 0.2}px system-ui`; g.fillText('MIC', W / 2, HH * 0.34); g.fillText('IS HOT', W / 2, HH * 0.52); g.fillStyle = NAVY; g.font = `600 ${HH * 0.055}px system-ui`; ['Guest announcers wanted.', 'Requirements: lungs.', 'Take the lift.'].forEach((l, i) => g.fillText(l, W / 2, HH * (0.72 + i * 0.08))); } });
    ik.plant(-3.4, 27.3); ik.sofa(-5.8, 22.0, 2.0, 0, { color: '#42506a' });
    ik.spot('ms-lift-up', -7.9, 24.8, 'Ride the lift up to the press box', () => ride(true), { r: 1.6 });
  }

  // ============================================================================================ the players' tunnel
  function drawRec(g, W, HH) {
    const b = I && I.flags['ms.runBest'];
    g.fillStyle = '#080b10'; g.fillRect(0, 0, W, HH); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ff8a3c'; g.font = `800 ${HH * 0.22}px system-ui, sans-serif`; g.fillText('TUNNEL RUN  ·  YOUR BEST', W / 2, HH * 0.26, W * 0.92);
    g.fillStyle = '#7dff9a'; g.font = `900 ${HH * 0.46}px system-ui, sans-serif`; g.fillText(b ? `${(+b).toFixed(2)} s` : '--.-- s', W / 2, HH * 0.68);
  }
  function tunnel() {
    const H = 3.2;
    ik.room(-2.5, TZ0, 2.5, TZ1, { floor: { preset: 'concrete', color: '#63676d' }, ceil: 'paint', ceilColor: '#22252b', walls: 'plaster', wallColor: '#1a2c4e', h: H, noWalls: 'sn' });
    // the portal from the corridor
    for (const sd of [-1, 1]) ik.box('paint', sd * 2.05, 0, TZ0 - 0.25, sd * 2.5, 3.6, TZ0 + 0.25, { color: NAVY, collide: true });
    ik.box('paint', -2.5, 2.7, TZ0 - 0.25, 2.5, 3.6, TZ0 + 0.25, { color: NAVY });
    ik.text('THE TUNNEL', 0, 3.04, TZ0 - 0.27, { w: 3.4, h: 0.5, px: 96, ry: Math.PI, bg: NAVY, fg: '#ff7a2a', weight: 900, glow: 1.3 });
    ik.text('LOCKER ROOM  ·  HALL', 0, 2.95, TZ0 + 0.27, { w: 3.0, h: 0.32, px: 64, bg: NAVY, glow: 1.0 });
    // start line, orange lane, LED strips
    ik.box('matte', -2.5, 0, 31.9, 2.5, 0.006, 32.2, { color: '#ffffff' });
    for (let z = 33.5; z < 59; z += 2.4) { ik.box('matte', -0.55, 0, z, -0.05, 0.006, z + 1.1, { color: ORANGE }); ik.box('matte', 0.05, 0, z + 0.3, 0.55, 0.006, z + 1.4, { color: ORANGE }); }
    const led = new THREE.Color(ORANGE).multiplyScalar(2.2);
    for (const sd of [-1, 1]) { ik.box('glow', sd * 2.44, 2.86, 30.6, sd * 2.5, 2.92, 59.9, { color: led }); ik.box('glow', sd * 2.44, 0.06, 30.6, sd * 2.5, 0.1, 59.9, { color: new THREE.Color('#9fc4ff').multiplyScalar(1.3) }); ik.box('paint', sd * 2.46, 0.9, 30.4, sd * 2.5, 1.5, 59.9, { color: ORANGE }); }
    ik.text('FIGHTING ILLINI', 2.455, 2.1, 38.5, { w: 7.6, h: 1.0, px: 96, ry: -Math.PI / 2, bg: null, fg: '#f4ead8', weight: 900 });
    ik.text('SINCE 1923', -2.455, 2.1, 38.5, { w: 5.2, h: 1.0, px: 96, ry: Math.PI / 2, bg: null, fg: '#f4ead8', weight: 900 });
    ik.text('LOUDER', 2.455, 2.1, 53, { w: 4.4, h: 1.0, px: 96, ry: -Math.PI / 2, bg: null, fg: '#ff7a2a', weight: 900 });
    ik.text('FASTER', -2.455, 2.1, 53, { w: 4.4, h: 1.0, px: 96, ry: Math.PI / 2, bg: null, fg: '#ff7a2a', weight: 900 });
    // chase lights: arches that run toward the field
    const ag = mergeGeometries([new THREE.BoxGeometry(0.07, 3.0, 0.12).translate(2.4, 1.5, 0), new THREE.BoxGeometry(0.07, 3.0, 0.12).translate(-2.4, 1.5, 0), new THREE.BoxGeometry(4.87, 0.07, 0.12).translate(0, 3.1, 0)]);
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: ORANGE })); m.position.set(0, 0, 34 + k * 4); ik.root.add(m); arches.push(m); }
    // the good-luck sign, hung on a pivot so it swings when slapped
    signPivot = new THREE.Group(); signPivot.position.set(0, 3.12, 44); ik.root.add(signPivot);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.86, 0.05), new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.6 })); plank.position.y = -0.55; signPivot.add(plank);
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.8, roughness: 0.4 })); ch.position.set(sd * 1.5, -0.06, 0); signPivot.add(ch); }
    const sf = ik.text('', 0, -0.55, -0.03, { w: 3.36, h: 0.74, px: 128, ry: Math.PI, bg: NAVY, lines: [''], draw: (g, W, HH) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `900 ${HH * 0.34}px system-ui, sans-serif`; g.fillText('PLAY FOR THE NAMES', W / 2, HH * 0.3); g.fillStyle = '#ff8a3c'; g.fillText('ON THE COLUMNS', W / 2, HH * 0.7); } });
    const sb = ik.text('', 0, -0.55, 0.03, { w: 3.36, h: 0.74, px: 128, ry: 0, bg: NAVY, lines: [''], draw: (g, W, HH) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `900 ${HH * 0.3}px system-ui, sans-serif`; g.fillText('GOOD GAME.', W / 2, HH * 0.3); g.fillStyle = '#ff8a3c'; g.fillText('HYDRATE. GO TO CLASS.', W / 2, HH * 0.7); } });
    signPivot.add(sf, sb);
    ik.spot('ms-slap', 0, 43.3, 'Slap the sign for luck', (g) => {
      S.swingV -= 4.2; drumHit(g, 'snare', 0.22); try { const A = audioOf(g); A && A.thud && A.thud(); } catch { /* silent */ }
      const n = (I.flags['ms.slaps'] || 0) + 1; I.setFlag('ms.slaps', n);
      if (S.run) S.run.slapped = true;
      if (once('ms.slap', 5, 'Slapped the sign')) toast('Thwack', '"Play for the names on the columns." Everybody who has ever run out of here has slapped that sign. Now you have too.', 5000);
      else if (n % 10 === 0) toast('Thwack', `${n} slaps. The sign is fine. Your hand is orange.`, 3000);
    }, { r: 1.7 });
    // smoke machines by the mouth
    for (const sd of [-1, 1]) { ik.box('matte', sd * 1.75, 0, 51.2, sd * 2.4, 0.42, 52.1, { color: '#17191c', collide: [0, 0.5] }); ik.cyl('steel', sd * 2.05, 0.42, 51.65, 0.12, 0.14, 0.12, { color: '#444' }); }
    smokeG = new THREE.Group(); smokeG.visible = false; ik.root.add(smokeG);
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; { const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const st = new THREE.CanvasTexture(sc);
    for (let i = 0; i < 28; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: i % 3 ? '#eef2f7' : '#ffd9b8', transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 4; smokeG.add(m); puffs.push(m); }
    // the mouth
    for (const sd of [-1, 1]) ik.box('concrete', sd * 2.2, 0, TZ1 - 0.3, sd * 2.5, 3.2, TZ1 + 0.3, { color: '#8d8a84' });
    ik.box('concrete', -2.5, 2.8, TZ1 - 0.3, 2.5, 3.2, TZ1 + 0.3, { color: '#8d8a84' });
    ik.floorZone([[-2.5, TZ1], [2.5, TZ1], [2.5, TZ1 + 1.5], [-2.5, TZ1 + 1.5]], 0);
    ik.solidBox(-3.2, TZ1 + 1.0, 3.2, TZ1 + 1.5, 0, 3); ik.solidBox(-3.2, TZ1 + 0.3, -2.5, TZ1 + 1.5, 0, 3); ik.solidBox(2.5, TZ1 + 0.3, 3.2, TZ1 + 1.5, 0, 3);
    ik.exit(0, TZ1 + 0.4, { door: 1, r: 4.6, label: 'Run out onto the field' });
    recSign = dyn(ik, -2.44, 1.95, 33.0, { w: 1.9, h: 0.62, px: 96, ry: Math.PI / 2, glow: 1.25 }, drawRec);
    ik.spot('ms-run', 0, 32.0, 'Take the field: run out of the tunnel', (g) => {
      if (S.run) return;
      S.run = { t0: S.t, slapped: false }; S.smokeOn = true;
      if (S.roar) S.roar.stop(); S.roar = roar(g, 16, 0.26); try { const A = audioOf(g); A && A.whoosh && A.whoosh(); } catch { /* silent */ }
      toast('GO GO GO', 'Smoke on. Sixty thousand people are on their feet. Run for the light, and slap the sign on the way.', 3200);
    }, { r: 1.6 });
  }

  // ============================================================================================ press box (upstairs)
  function drawScore(g, W, HH) {
    g.fillStyle = '#060a12'; g.fillRect(0, 0, W, HH); g.textBaseline = 'middle';
    g.fillStyle = '#ff7a2a'; g.font = `900 ${HH * 0.2}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText('ILLINOIS', W * 0.05, HH * 0.3); g.textAlign = 'right'; g.fillText(String(S.score[0]), W * 0.95, HH * 0.3);
    g.fillStyle = '#e8eaee'; g.textAlign = 'left'; g.fillText('VISITORS', W * 0.05, HH * 0.6); g.textAlign = 'right'; g.fillText(String(S.score[1]), W * 0.95, HH * 0.6);
    g.fillStyle = '#ffd24a'; g.font = `700 ${HH * 0.1}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(S.tdN ? `${['1ST', '2ND', '3RD', '4TH'][Math.min(3, Math.floor(S.tdN / 3))]} QUARTER   ·   YOUR CALLS: ${S.tdN}` : '1ST QUARTER   ·   WAITING FOR A VOICE', W / 2, HH * 0.86);
  }
  function press() {
    const x0 = -14, x1 = 14, z0 = 31, z1 = 38.4, H = 3.1, Y = PY;
    ik.room(x0, z0, x1, z1, { y: Y, h: H, floor: { preset: 'carpet', color: '#3b4960' }, slab: 0.3, ceil: 'ceiling', walls: 'plaster', wallColor: '#e7e9ec',
      windows: { n: [{ at: 0.4, w: 27.4, y0: 0.85, y1: 2.75, glass: 'glass' }] } });
    for (let x = -14; x <= 14.01; x += 2.8) ik.box('steel', x - 0.04, Y + 0.85, z1, x + 0.04, Y + 2.75, z1 + 0.2, { color: '#2b2d30' });
    for (const x of [-10, -4, 2, 9.5]) ik.lightPanel(x, Y + H - 0.01, 34.4, 1.2, 0.3, { k: 2.6 });
    // the broadcast booth at the north end
    ik.wall('plaster', 5, z0 - 0.1, 5, z1 + 0.1, Y, Y + H, { color: '#dfe2e7', openings: [{ at: 0.9, w: 1.3, y0: Y, y1: Y + 2.2 }] });
    ik.text('BROADCAST BOOTH', 4.88, Y + 2.5, 32.45, { w: 1.5, h: 0.24, px: 48, ry: -Math.PI / 2, bg: NAVY, glow: 1.1 });
    onAir = ik.text('ON AIR', 5.12, Y + 2.5, 32.45, { w: 0.9, h: 0.3, px: 64, ry: Math.PI / 2, bg: '#3a0d0d', fg: '#ff6a5a', glow: 1.0, weight: 900 });
    ik.table(9.5, 37.6, 7.6, 0.9, { y: Y, topColor: '#2a2d33' });
    for (const x of [7.2, 9.5, 11.8]) { ik.tube('steel', [x, Y + 0.74, 37.75], [x, Y + 1.0, 37.55], 0.012); ik.geo('matte', new THREE.SphereGeometry(0.045, 8, 6), x, Y + 1.02, 37.52, { color: '#1b1c1f' }); ik.boxC('plastic', x + 0.5, Y + 0.74, 37.7, 0.34, 0.02, 0.26, { color: '#d9d9d9' }); }
    ik.officeChair(7.2, 36.75, 0, { y: Y }); ik.officeChair(11.8, 36.75, 0, { y: Y });
    scoreSign = dyn(ik, x1 - 0.02, Y + 1.75, 34.9, { w: 3.2, h: 1.5, px: 256, ry: -Math.PI / 2, glow: 1.25 }, drawScore);
    ik.screen('scores', 5.12, Y + 1.6, 35.6, 1.5, 0.88, { ry: Math.PI / 2 });
    ik.npc(7.2, 36.75, { y: Y, pose: 'sit', ry: 0, name: 'Play-by-play', say: ['The spare mic is the one in the middle. Lean in, press E, and mean it.', 'We have a rule up here: no cheering in the press box. The booth is technically not the press box.', 'I have called four hundred games in this booth and I still stand up for the tunnel run.'] });
    ik.npc(11.8, 36.75, { y: Y, pose: 'sit', ry: 0, name: 'Colour Analyst', say: ['What you have to understand is that the team that scores more points usually wins. I have film on this.', 'When you call it, hold the "touchdown" for two full seconds. Any shorter and it does not count.'] });
    ik.spot('ms-mic', 9.5, 36.6, 'Call a touchdown on the mic', (g) => {
      const calls = ['"He is at the 30... the 20... he is past the Morrow Plots... TOUCHDOWN, ILLINOIS!"', '"TOUCHDOWN ILLINI! Ring the bells in Altgeld, he walked in untouched!"', '"Oh my! Caught it, kept it, TOUCHDOWN! Somewhere on the Quad a squirrel just dropped its acorn!"', '"Nobody is going to catch him! He could run to Urbana! TOUCHDOWN, ILLINOIS!"', '"Flag? No flag! TOUCHDOWN! Somebody check on the visitors, they look like they have a midterm tomorrow!"', '"I-L-L!" (sixty thousand people: "I-N-I!") "TOUCHDOWN!"'];
      S.tdN++; S.score[0] += 7; if (S.tdN % 4 === 0) S.score[1] += 3;
      scoreSign.redraw(); S.crowd = 1; S.airT = 4;
      if (S.roar) S.roar.stop(); S.roar = roar(g, 4.5, 0.3);
      toast('ON THE CALL', calls[(S.tdN - 1) % calls.length] + (S.tdN % 4 === 0 ? ' (The visitors kick a field goal. We do not talk about it.)' : ''), 5200);
      if (!once('ms.mic', 10, 'Called a touchdown') && S.tdN === 6 && once('ms.voice', 10, 'Voice of the Illini')) toast('Voice of the Illini', 'Six touchdowns called. The play-by-play man slides you his headset. "Same time next Saturday?"', 5200);
    }, { y: Y, r: 1.6 });
    // press row along the glass
    for (const x of [-10.6, -4.6, 1.4]) ik.table(x, 37.65, 5.6, 0.85, { y: Y, topColor: '#3a3d44' });
    for (let k = 0; k < 8; k++) {
      const x = -12.8 + k * 2.2; ik.chair(x, 36.85, 0, { y: Y, color: '#2a2d33' });
      ik.boxC('plastic', x, Y + 0.74, 37.6, 0.34, 0.015, 0.24, { color: '#b9bcc2' }); ik.boxC('glow', x, Y + 0.76, 37.74, 0.33, 0.21, 0.012, { color: new THREE.Color(k % 2 ? '#bcd6ff' : '#fff1d6').multiplyScalar(1.1) });
    }
    ik.npc(-10.6, 36.85, { y: Y, pose: 'type', ry: 0, name: 'Beat Writer', say: ['Lede: "On a day when the tunnel was louder than the kickoff..." No. Too much. Keep it. No.', 'The stats crew brings the sheet at the end of every quarter. The cookies come once. Plan accordingly.'] });
    ik.npc(-6.2, 36.85, { y: Y, pose: 'type', ry: 0, seed: 5151 }); ik.npc(0.4, 36.85, { y: Y, pose: 'type', ry: 0, seed: 6262 });
    for (const x of [-7.4, -1.6]) ik.table(x, 34.9, 5.6, 0.8, { y: Y, topColor: '#3a3d44' });
    for (let k = 0; k < 6; k++) { const x = -9.6 + k * 2.0; ik.chair(x, 34.15, 0, { y: Y, color: '#2a2d33' }); if (k % 2 === 0) { ik.boxC('plastic', x, Y + 0.74, 34.85, 0.34, 0.015, 0.24, { color: '#b9bcc2' }); ik.boxC('glow', x, Y + 0.76, 34.99, 0.33, 0.21, 0.012, { color: new THREE.Color('#fff1d6').multiplyScalar(1.1) }); } else ik.boxC('matte', x, Y + 0.74, 34.9, 0.22, 0.012, 0.3, { ry: 0.2, color: '#f4f1ea' }); }
    ik.npc(-5.6, 34.15, { y: Y, pose: 'type', ry: 0, name: 'Stats Crew', say: ['Tunnel run times go on the sheet too. Yours is in pencil until you beat it.', 'Fun stat: every guest announcer so far has called a touchdown. Nobody has ever called a punt.'] });
    ik.screen('scores', -8.4, Y + 2.0, z0 + 0.02, 1.5, 0.86, {}); ik.text('', 2.2, Y + 1.95, z0 + 0.02, { w: 2.0, h: 1.1, px: 192, bg: '#f7f7f4', lines: [''], draw: (g, W, HH) => { g.fillStyle = NAVY; g.fillRect(0, 0, W, HH * 0.2); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `800 ${HH * 0.11}px system-ui, sans-serif`; g.fillText('GAME NOTES', W * 0.05, HH * 0.1); g.fillStyle = '#222'; g.font = `500 ${HH * 0.075}px system-ui, sans-serif`; ['Kickoff: when the tunnel run ends', 'Weather: Illinois. All four seasons by halftime', 'Attendance: everybody', 'Guest announcer: you, apparently', 'Wi-Fi: OskeeWowWow (capital O, capital W, capital W)'].forEach((l, i) => g.fillText('·  ' + l, W * 0.05, HH * (0.33 + i * 0.13), W * 0.9)); } });
    for (let k = 0; k < 3; k++) { const a = k * 2.094; ik.tube('steel', [12.6, Y + 1.25, 32.2], [12.6 + Math.cos(a) * 0.45, Y, 32.2 + Math.sin(a) * 0.45], 0.018, 6, { color: '#2b2d30' }); }
    ik.boxC('plastic', 12.6, Y + 1.25, 32.2, 0.24, 0.26, 0.5, { ry: -0.25, color: '#1b1c1f' }); ik.geo('plastic', new THREE.CylinderGeometry(0.075, 0.085, 0.26, 12), 12.67, Y + 1.38, 32.52, { rx: Math.PI / 2, ry: -0.25, color: '#0e0f11' });
    ik.solidCircle(12.6, 32.2, 0.4, Y, Y + 1.6);
    for (const x of [8.0, 10.2]) ik.desk(x, z0 + 0.5, Math.PI, { y: Y, monitors: 2, screen: x < 9 ? 'scores' : 'terminal', topColor: '#2a2d33' });
    ik.npc(8.0, z0 + 0.72, { y: Y, pose: 'type', ry: Math.PI, name: 'Producer', say: ['Camera two, stay on the tunnel. Camera one, find me a squirrel. There is always a squirrel.', 'When the guest calls a touchdown I put it on the big board. I do not check whether it happened.'] });
    ik.text('NO CHEERING IN THE PRESS BOX', -4.5, Y + 2.45, z0 + 0.02, { w: 4.6, h: 0.36, px: 64, bg: '#f4ead8', fg: '#13294b' });
    // the buffet and the lift
    ik.table(-2.2, z0 + 0.5, 3.2, 0.7, { y: Y, topColor: '#f4f1ea' }); ik.cyl('chrome', -3.2, Y + 0.74, z0 + 0.5, 0.14, 0.14, 0.38, { seg: 14 });
    for (let k = 0; k < 7; k++) ik.cyl('matte', -2.5 + (k % 4) * 0.2, Y + 0.745, z0 + 0.4 + Math.floor(k / 4) * 0.2, 0.07, 0.07, 0.02, { color: '#b9864a', seg: 10 });
    ik.boxC('plastic', -1.2, Y + 0.74, z0 + 0.5, 0.6, 0.02, 0.4, { color: '#e8e8e8' });
    ik.spot('ms-cookie', -2.2, z0 + 1.4, 'Take a press-box cookie', () => {
      if (S.cookie) { toast('Press box buffet', 'One per quarter. The beat writers are watching you. One of them is writing it down.', 3600); return; }
      S.cookie = true; if (!once('ms.cookie', 3, 'Press-box cookie')) award(1, 'Press-box cookie');
      toast('Press box buffet', 'Chocolate chip, still warm. The cookies are for media. You have a notepad now. You are media.', 4200);
    }, { y: Y, r: 1.5 });
    liftDoors(-11.8, Y, z0, 0);
    ik.text('FIELD LEVEL', -11.8, Y + 2.45, z0 + 0.02, { w: 1.6, h: 0.26, px: 48, bg: NAVY, glow: 1.1 });
    ik.spot('ms-lift-down', -11.8, z0 + 1.2, 'Ride the lift down to field level', () => ride(false), { y: Y, r: 1.5 });
  }

  // ============================================================================================ the bowl (scenery)
  // What you see from the tunnel mouth and the press box: turf, lines, the stands and a crowd. Unlit, daylight-bright.
  function bowl() {
    const f = FLD, G = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
    const flat = (x0, z0, x1, z1, y, c) => ik.quad('glow', [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c);
    flat(f.xs, f.z0, f.xn, f.z1, -0.02, G('#3f8a34', 0.95));
    for (let k = 0; k < 20; k++) if (k % 2) flat(f.cx - f.ez + k * 4.572, f.cz - f.hw, f.cx - f.ez + (k + 1) * 4.572, f.cz + f.hw, 0, G('#4a9a3c', 0.98));
    flat(f.cx + f.ez, f.cz - f.hw, f.cx + f.hl, f.cz + f.hw, 0.005, G('#e2591a', 1.05)); flat(f.cx - f.hl, f.cz - f.hw, f.cx - f.ez, f.cz + f.hw, 0.005, G('#e2591a', 1.05));
    const white = G('#ffffff', 1.15);
    for (let k = 0; k <= 20; k++) { const x = f.cx - f.ez + k * 4.572, w = k % 10 === 0 ? 0.18 : 0.1; flat(x - w, f.cz - f.hw, x + w, f.cz + f.hw, 0.012, white); }
    flat(f.cx - f.hl - 1.2, f.cz + f.hw, f.cx + f.hl + 1.2, f.cz + f.hw + 1.2, 0.012, white); flat(f.cx - f.hl - 1.2, f.cz - f.hw - 1.2, f.cx + f.hl + 1.2, f.cz - f.hw, 0.012, white);
    flat(f.cx + f.hl, f.cz - f.hw, f.cx + f.hl + 1.2, f.cz + f.hw, 0.012, white); flat(f.cx - f.hl - 1.2, f.cz - f.hw, f.cx - f.hl, f.cz + f.hw, 0.012, white);
    // the Block I at midfield (it reads from the west stands)
    const or = G('#e2591a', 1.1);
    flat(f.cx - 1.2, f.cz - 3.0, f.cx + 1.2, f.cz + 3.0, 0.02, or); flat(f.cx - 3.4, f.cz - 4.3, f.cx + 3.4, f.cz - 3.0, 0.02, or); flat(f.cx - 3.4, f.cz + 3.0, f.cx + 3.4, f.cz + 4.3, 0.02, or);
    // end-zone lettering
    const ez = (x, flip) => { const me = ik.text('ILLINOIS', x, 0.03, f.cz, { w: 34, h: 5.6, px: 96, bg: null, fg: '#ffffff', weight: 900, glow: 1.1 }); me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, flip ? -1 : 1), new THREE.Vector3(flip ? -1 : 1, 0, 0), new THREE.Vector3(0, 1, 0))); };
    ez(f.cx + (f.ez + f.hl) / 2, false); ez(f.cx - (f.ez + f.hl) / 2, true);
    // goalposts
    for (const sg of [-1, 1]) { const x = f.cx + sg * (f.hl + 1.4), y = G('#ffd21f', 1.2); ik.tube('glow', [x, 0, f.cz], [x, 3.05, f.cz], 0.12, 8, { color: y }); ik.tube('glow', [x, 3.05, f.cz - 2.82], [x, 3.05, f.cz + 2.82], 0.08, 6, { color: y }); for (const dz of [-2.82, 2.82]) ik.tube('glow', [x, 3.05, f.cz + dz], [x, 12, f.cz + dz], 0.06, 6, { color: y }); }
    // two teams lined up at midfield, and the officials
    for (let i = 0; i < 11; i++) { const z = f.cz - 9 + i * 1.8; ik.box('glow', f.cx + 0.9, 0, z - 0.25, f.cx + 1.4, 1.85, z + 0.25, { color: G('#ff5f05', 1.1) }); ik.box('glow', f.cx - 1.4, 0, z - 0.25, f.cx - 0.9, 1.85, z + 0.25, { color: G('#f2f2f2', 1.05) }); }
    for (const [dx, dz] of [[6, -14], [-7, 12], [0, -20]]) ik.box('glow', f.cx + dx - 0.2, 0, f.cz + dz - 0.2, f.cx + dx + 0.2, 1.8, f.cz + dz + 0.2, { color: G('#222222') });
    // the stands, wearing a crowd
    const tex = crowdTexture(), CR = { glow: true, map: tex, side: 'double', tile: 8 };
    const wallC = G('#16305c', 0.9), conc = G('#b9b5ab', 0.9);
    // east: wall, lower bowl, glass band, upper deck
    ik.box('glow', f.xs, 0, f.z1, f.xn, 1.2, f.z1 + 0.4, { color: wallC });
    ik.quad(CR, [f.xs, 1.2, f.z1 + 0.4], [f.xs, 10.4, f.z1 + 22.4], [f.xn, 10.4, f.z1 + 22.4], [f.xn, 1.2, f.z1 + 0.4]);
    ik.box('glow', f.xs, 10.4, f.z1 + 22.4, f.xn, 14.6, f.z1 + 22.8, { color: G('#24344e') });
    ik.quad(CR, [f.xs, 14.6, f.z1 + 22.8], [f.xs, 24, f.z1 + 47.2], [f.xn, 24, f.z1 + 47.2], [f.xn, 14.6, f.z1 + 22.8]);
    ik.box('glow', f.xs, 24, f.z1 + 47.2, f.xn, 25.4, f.z1 + 47.8, { color: conc });
    ik.text('I  L  L  I  N  O  I  S', f.cx, 12.5, f.z1 + 22.36, { w: 64, h: 3.2, px: 64, ry: Math.PI, bg: '#13294b', fg: '#ff7a2a', weight: 900, glow: 1.2 });
    tdRibbon = ik.text('T O U C H D O W N   I L L I N O I S !', f.cx, 12.5, f.z1 + 22.3, { w: 64, h: 3.6, px: 64, ry: Math.PI, bg: '#ff5f05', fg: '#ffffff', weight: 900, glow: 1.6, size: 0.86 }); tdRibbon.visible = false;
    // north end and the south horseshoe (rows run the other way: swap the texture axes)
    const uvx = (p) => [p[2], p[0]];
    ik.box('glow', f.xn, 0, f.z0, f.xn + 0.4, 1.2, f.z1, { color: wallC }); ik.quad(CR, [f.xn + 0.4, 1.2, f.z0], [f.xn + 0.4, 1.2, f.z1], [f.xn + 22.4, 10.4, f.z1], [f.xn + 22.4, 10.4, f.z0], undefined, uvx);
    ik.box('glow', f.xn + 22.4, 10.4, f.z0, f.xn + 23, 17, f.z1, { color: G('#e9e6de') });
    ik.box('glow', f.xs - 0.4, 0, f.z0, f.xs, 1.2, f.z1, { color: wallC }); ik.quad(CR, [f.xs - 0.4, 1.2, f.z0], [f.xs - 22.4, 10.4, f.z0], [f.xs - 22.4, 10.4, f.z1], [f.xs - 0.4, 1.2, f.z1], undefined, (p) => [p[2], -p[0]]);
    ik.box('glow', f.xs - 23, 10.4, f.z0, f.xs - 22.4, 11.6, f.z1, { color: G('#7a3b2a') });
    // west (the near side, under the press box): the lower bowl in two halves either side of the tunnel roof
    const zt = PY - 0.2, zTop = 38.62;
    for (const [xa, xb] of [[f.xs, -3], [3, f.xn]]) ik.quad(CR, [xa, zt, zTop], [xb, zt, zTop], [xb, 1.2, f.z0], [xa, 1.2, f.z0]);
    ik.quad(CR, [-3, zt, zTop], [3, zt, zTop], [3, 3.5, 54.6], [-3, 3.5, 54.6]);
    ik.box('glow', -3, 3.26, 54.6, 3, 3.5, f.z0 + 0.3, { color: conc, skip: 'b' });
    for (const sd of [-1, 1]) ik.box('glow', sd * 2.7, 0, 54.6, sd * 3, 3.5, f.z0 + 0.3, { color: conc });
    for (const [xa, xb] of [[f.xs, -3], [3, f.xn]]) ik.box('glow', xa, 0, f.z0 - 0.3, xb, 1.2, f.z0, { color: wallC });
    // the sky all round
    const SKY = { glow: true, window: true, side: 'double' }, sk = new THREE.Color(0.7, 0.72, 0.75);
    ik.quad(SKY, [-190, -4, 226], [170, -4, 226], [170, 150, 226], [-190, 150, 226], sk);
    ik.quad(SKY, [150, -4, 20], [150, -4, 226], [150, 150, 226], [150, 150, 20], sk);
    ik.quad(SKY, [-170, -4, 20], [-170, -4, 226], [-170, 150, 226], [-170, 150, 20], sk);
    ik.quad(SKY, [-190, 150, 20], [170, 150, 20], [170, 150, 226], [-190, 150, 226], sk);
    return ik.material(CR).mat;
  }

  // ============================================================================================ the drum line
  // E on the beat, sixteen times: four lamps count the bar and a ring closes on the drum head.
  const BEAT = 0.6, NB = 16;
  const lamps = [];
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: '#33261c' })); m.position.set(24.2 - k * 0.4, 2.15, 7.49); ik.root.add(m); lamps.push(m); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0 })); ring.position.set(23.6, 0.975, 6.0); ik.root.add(ring);
  const drumSign = dyn(ik, 23.6, 1.78, 7.515, { w: 1.7, h: 0.4, px: 96, ry: Math.PI, glow: 1.2 }, (g, W, HH) => drawDrum(g, W, HH, 'SNARE AUDITIONS', 'press E at the drum', '#ffd24a'));
  function drawDrum(g, W, HH, a, b, c) { g.fillStyle = '#0c0f14'; g.fillRect(0, 0, W, HH); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c || '#ffffff'; g.font = `900 ${HH * 0.42}px system-ui, sans-serif`; g.fillText(a, W / 2, HH * 0.32); g.fillStyle = '#c9d2dc'; g.font = `600 ${HH * 0.26}px system-ui, sans-serif`; g.fillText(b, W / 2, HH * 0.76); }
  const drumSpot = ik.spot('ms-snare', 23.6, 5.2, 'Audition on the snare (E on every beat)', (g, spot) => {
    const D = S.drum;
    if (!D) {
      S.drum = { t0: S.t + BEAT * 4, hit: new Array(NB).fill(0), perfect: 0, good: 0, combo: 0, best: 0, next: -4, spot };
      spot.label = 'Hit the snare!';
      drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, 'COUNT IN...', 'four clicks, then sixteen beats', '#ffd24a'));
      return;
    }
    drumHit(g, 'snare', 0.34);
    const u = (S.t - D.t0) / BEAT, k = Math.round(u), off = Math.abs(u - k) * BEAT;
    if (k < 0 || k >= NB || D.hit[k]) { D.combo = 0; drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, k < 0 ? 'WAIT FOR IT' : 'EXTRA NOTE', 'only on the beat', '#ff6a5a')); return; }
    if (off <= 0.1) { D.hit[k] = 2; D.perfect++; D.combo++; } else if (off <= 0.2) { D.hit[k] = 1; D.good++; D.combo++; } else { D.hit[k] = -1; D.combo = 0; }
    D.best = Math.max(D.best, D.combo);
    const lab = D.hit[k] === 2 ? 'PERFECT' : D.hit[k] === 1 ? 'GOOD' : 'OFF THE BEAT';
    drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, lab + (D.combo > 1 ? `  x${D.combo}` : ''), `${D.perfect + D.good} of ${NB} on the beat`, D.hit[k] === 2 ? '#7dff9a' : D.hit[k] === 1 ? '#ffd24a' : '#ff6a5a'));
  }, { r: 1.5 });
  function drumEnd(g) {
    const D = S.drum; if (!D) return; S.drum = null; if (D.spot) D.spot.label = 'Audition on the snare (E on every beat)';
    const n = D.perfect + D.good;
    const verdict = n === NB && D.perfect >= 12 ? ['FIRST CHAIR', 'Sixteen for sixteen. The Drum Major writes your name on the snare line, in pen.'] : n >= 12 ? ['YOU MADE THE LINE', `${n} of ${NB} on the beat. "You march on Saturday. Bring sunscreen and both sticks."`] : n >= 7 ? ['ALTERNATE', `${n} of ${NB}. "You are an alternate. That means you carry the water and you love it."`] : ['KEEP PRACTISING', `${n} of ${NB}. "Listen for the click, watch the ring close, and hit when it touches the rim."`];
    drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, verdict[0], `${n} of ${NB}  ·  ${D.perfect} perfect  ·  best run ${D.best}`, n >= 12 ? '#7dff9a' : '#ffd24a'));
    toast(verdict[0], verdict[1], 5600);
    if (n >= 12) { if (!once('ms.drum', 15, 'Made the drum line')) award(3, 'Drum line'); if (n === NB && D.perfect >= 12) once('ms.drum16', 10, 'First chair snare'); try { const A = audioOf(g); A && A.success && A.success(); } catch { /* silent */ } }
    else if (n >= 7) award(1, 'Drum line alternate');
    if (n > (I.flags['ms.drumBest'] || 0)) I.setFlag('ms.drumBest', n);
  }
  void drumSpot;
  // the sousaphones: an eight-note bass line, one honk at a time
  const RIFF = [58.27, 58.27, 87.31, 77.78, 69.3, 58.27, 51.91, 58.27];
  ik.spot('ms-sousa', 28.2, 4.0, 'Honk a sousaphone', (g) => {
    tone(g, RIFF[S.honk % RIFF.length] * 2, 0.55, 0.26, 'sawtooth', 420); S.honk++;
    if (once('ms.sousa', 3, 'Honked a sousaphone')) toast('BWOMP', 'The whole room looks at you. The sousaphone section nods with respect. Keep going: there are eight notes in the riff.', 4600);
    else if (S.honk % RIFF.length === 0) { toast('The whole riff', 'Eight notes, all of them low. A sousaphone player hands you a valve oil sticker. You are one of them now.', 4200); if (!once('ms.riff', 5, 'Played the sousaphone riff')) award(1, 'Sousaphone riff'); }
  }, { r: 1.6 });

  // ============================================================================================ every frame
  ik.onUpdate((dt, t, g, it) => {
    S.t += dt; S.it = it;
    const [lx, lz] = localOf(it), py = g.player.pos.y;
    // ---- the tunnel run
    const R = S.run;
    if (R) {
      const el = S.t - R.t0;
      if (lz > 57.4 && py < 2 && Math.abs(lx) < 3.2) {
        S.run = null; S.smokeOn = false;
        const best = I.flags['ms.runBest'], rec = !best || el < best; if (rec) { I.setFlag('ms.runBest', Math.round(el * 100) / 100); if (recSign) recSign.redraw(); }
        if (S.roar) S.roar.stop(); S.roar = roar(g, 5, 0.34);
        const first = once('ms.run', 15, 'Ran out of the tunnel'); if (!first) award(rec ? 3 : 1, 'Tunnel run');
        if (R.slapped) award(1, 'Slapped the sign on the way out');
        toast(`YOU TAKE THE FIELD: ${el.toFixed(1)} s`, (rec && best ? 'A new personal best. ' : '') + (R.slapped ? 'Sign slapped, smoke behind you, and the whole stadium is on its feet.' : 'The whole stadium is on its feet. (You forgot to slap the sign. The kicker noticed.)'), 6000);
      } else if (el > 40 || lz < 28 || py > 2) { S.run = null; S.smokeOn = false; if (S.roar) { S.roar.stop(); S.roar = null; } toast('The smoke clears', 'The crowd sits back down. The start line is still there when you are ready.', 3200); }
    }
    // chase lights
    const run = !!S.run;
    arches.forEach((m, k) => { const ph = run ? (t * 3.2 - k * 0.3) % 1 : (t * 0.35 - k * 0.14) % 1, u = ((ph % 1) + 1) % 1, b = run ? 0.5 + 3.2 * Math.pow(1 - u, 3) : 0.35 + 0.5 * Math.pow(1 - u, 2); m.material.color.setRGB(1 * b, 0.37 * b, 0.02 * b); });
    // smoke
    S.smoke += ((S.smokeOn ? 1 : 0) - S.smoke) * Math.min(1, dt * 1.6);
    if (smokeG) {
      smokeG.visible = S.smoke > 0.02;
      if (smokeG.visible) puffs.forEach((m, i) => { const u = (t * 0.4 + i / puffs.length) % 1, sd = i % 2 ? 1 : -1; m.position.set(sd * (2.0 - u * 1.7) + Math.sin(i * 2.4) * 0.3, 0.45 + u * 1.9, 51.6 + (i % 5) * 1.5 + u * 1.2); const sz = 1.2 + u * 3.8; m.scale.set(sz, sz, 1); m.material.opacity = S.smoke * 0.85 * (1 - u) * Math.min(1, u * 8); });
    }
    // the sign swings
    S.swingV += (-S.swing * 26 - S.swingV * 1.5) * dt; S.swing += S.swingV * dt; if (signPivot) signPivot.rotation.x = Math.max(-1.2, Math.min(1.2, S.swing));
    // ---- the speech
    const SP = S.speech;
    if (SP) {
      const el = S.t - SP.t0, k = Math.floor((el - 1.4) / 3.4);
      if (k >= SP.said && SP.said < 3 && el > 1.4) { toast('You say', SP.lines[SP.said], 3300); SP.said++; }
      if (!SP.cheer && el > 1.4 + 3 * 3.4) {
        SP.cheer = true; if (S.roar) S.roar.stop(); S.roar = roar(g, 3.5, 0.22);
        const first = once('ms.speech', 10, 'Gave the pre-game speech'); if (!first) award(1, 'Pre-game speech');
        toast('"I-L-L!"', 'The whole room, on its feet: "I-N-I!" Lockers rattle. Somebody is crying and it might be the long snapper.', 5200);
      }
      const ch = SP.cheer ? Math.max(0, 1 - (el - (1.4 + 3 * 3.4)) / 4.2) : 0;
      if (SP.cheer) for (const i of team) { const p = it.npcs[i]; if (!p) continue; const j = Math.abs(Math.sin(t * 7 + i)) * 0.22 * ch; p.holder.position.y = p.def.y + j + 0.12 * Math.min(1, ch * 3); if (p.ch.arms) for (const a of p.ch.arms) { a.sh.rotation.x = -2.7 * Math.min(1, ch * 2) + Math.sin(t * 9 + i) * 0.15; a.sh.rotation.z = a.s * 0.25; a.el.rotation.x = -0.25; } }
      if (SP.cheer && ch <= 0) { for (const i of team) { const p = it.npcs[i]; if (p) p.holder.position.y = p.def.y; } S.speech = null; }
    }
    // ---- the drum line
    const D = S.drum;
    if (D) {
      const u = (S.t - D.t0) / BEAT, k = Math.floor(u), fr = u - k;
      if (k > D.next) { D.next = k; if (k < NB) { try { const A = audioOf(g); A && A.blip && A.blip(k < 0 ? 990 : (k % 4 === 0 ? 880 : 660), 0.05, 'square', 0.05); } catch { /* silent */ } if (k === 0) drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, 'GO!', 'E on every click', '#7dff9a')); } }
      lamps.forEach((m, i) => { const on = (((k % 4) + 4) % 4) === i && fr < 0.45; m.material.color.set(on ? (k < 0 ? '#ffd24a' : i === 0 ? '#ff7a2a' : '#7dff9a') : '#33261c'); if (on) m.material.color.multiplyScalar(2.4); });
      const nx = 1 - fr; ring.scale.setScalar(1 + nx * 1.6); ring.material.opacity = k >= -1 && k < NB - 1 ? 0.25 + 0.75 * fr : 0;
      if (u > NB - 0.4) { ring.material.opacity = 0; lamps.forEach(m => m.material.color.set('#33261c')); drumEnd(g); }
      else if (Math.hypot(lx - 23.6, lz - 5.2) > 4.5) { if (D.spot) D.spot.label = 'Audition on the snare (E on every beat)'; S.drum = null; ring.material.opacity = 0; drumSign.redraw((c, W, HH) => drawDrum(c, W, HH, 'SNARE AUDITIONS', 'you walked off. press E at the drum', '#ffd24a')); }
    }
    // ---- the crowd and the ON AIR light
    if (S.crowd > 0) S.crowd = Math.max(0, S.crowd - dt / 4.5);
    const cb = run ? 0.5 : S.crowd;
    crowdMat.color.setScalar(1 + cb * 0.45 * (0.6 + 0.4 * Math.sin(t * 13)));
    if (crowdMat.map) crowdMat.map.offset.y = cb > 0 ? Math.abs(Math.sin(t * 9)) * 0.012 * cb : 0;
    if (tdRibbon) tdRibbon.visible = S.crowd > 0.08 && Math.sin(t * 9) > -0.45;
    if (S.airT > 0) S.airT -= dt;
    if (onAir) onAir.material.color.setScalar(S.airT > 0 ? 2.2 + Math.sin(t * 10) * 0.5 : 0.7);
  });

  // leaving: stop whatever was running
  if (I && I.on) I.on('exit', (e) => {
    if (!e || e.id !== 'memorial-stadium') return;
    if (S.drum && S.drum.spot) S.drum.spot.label = 'Audition on the snare (E on every beat)';
    if (S.it) for (const i of team) { const q = S.it.npcs[i]; if (q) q.holder.position.y = q.def.y; }
    S.run = null; S.speech = null; S.drum = null; S.smokeOn = false; S.smoke = 0; S.riding = false; S.cookie = false; if (smokeG) smokeG.visible = false;
    ring.material.opacity = 0;
    if (S.roar) { const r = S.roar; S.roar = null; setTimeout(() => r.stop(), 2500); }
  });
}
