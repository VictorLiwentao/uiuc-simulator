// Chime Hero: ring the real Altgeld bells. You stand on the lawn under the belfry with a row of bells before you; the one
// that glows is yours to ring, and ringing it starts the song. From then on the notes fly down from the belfry, each to its
// bell: ring it as the note arrives. Public-domain melodies only, all in G major because the chimes are. Opened from the
// songbook stand by the tower door, from the tower's own chimes panel, or up in the belfry.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { ACORN } from './ui.js';
import { bus } from '../bus.js';
import { BellRack } from './chimerack.js';

const BELLS = [392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 740.0, 784.0, 880.0, 987.8, 1046.5, 1174.7, 1318.5, 1480.0, 1568.0];
// a song's bells lie under your fingers from left to right, low to high: A S D F G H J K L (or 1 to 9)
const KEYS = [...'ASDFGHJKL'], CODES = KEYS.map(k => 'Key' + k);
const NAME = ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F#6', 'G6'];
const N = Object.fromEntries(NAME.map((n, i) => [n, i]));

// Score notation: note names with optional duration in beats after a colon (default 1); "-" is a rest. Bars "|" ignored.
const SONGS = [
  { id: 'west', name: 'Westminster Quarters', by: 'Traditional chime (1793)', bpm: 72, diff: 1, note: 'The tune the Altgeld chimes ring at 12:50.',
    score: 'B5 A5 G5 D5:2 | G5 B5 A5 D5:2 | G5 A5 B5 G5:2 | B5 G5 A5 D5:2 | D5 A5 B5 G5:3 | - | G4:2 G4:2 G4:2' },
  { id: 'twinkle', name: 'Twinkle, Twinkle, Little Star', by: 'Traditional (1761 melody)', bpm: 100, diff: 1,
    score: 'G4 G4 D5 D5 E5 E5 D5:2 C5 C5 B4 B4 A4 A4 G4:2 D5 D5 C5 C5 B4 B4 A4:2 D5 D5 C5 C5 B4 B4 A4:2 G4 G4 D5 D5 E5 E5 D5:2 C5 C5 B4 B4 A4 A4 G4:2' },
  { id: 'frere', name: 'Frère Jacques', by: 'Traditional French round', bpm: 112, diff: 1,
    score: 'G5 A5 B5 G5 G5 A5 B5 G5 B5 C6 D6:2 B5 C6 D6:2 D6:0.5 E6:0.5 D6:0.5 C6:0.5 B5 G5 D6:0.5 E6:0.5 D6:0.5 C6:0.5 B5 G5 G5 D5 G5:2 G5 D5 G5:2' },
  { id: 'saints', name: 'When the Saints Go Marching In', by: 'Traditional spiritual', bpm: 132, diff: 2,
    score: '- G4 B4 C5 D5:4 - G4 B4 C5 D5:4 - G4 B4 C5 D5:2 B4:2 G4:2 B4:2 A4:4 - B4 B4 A4 G4:3 G4 B4:2 D5 D5 C5:4 - B4 C5 D5:2 B4:2 G4:2 A4:2 G4:4' },
  { id: 'ode', name: 'Ode to Joy', by: 'Ludwig van Beethoven (1824)', bpm: 116, diff: 2,
    score: 'B5 B5 C6 D6 D6 C6 B5 A5 G5 G5 A5 B5 B5:1.5 A5:0.5 A5:2 B5 B5 C6 D6 D6 C6 B5 A5 G5 G5 A5 B5 A5:1.5 G5:0.5 G5:2 A5 A5 B5 G5 A5 B5:0.5 C6:0.5 B5 G5 A5 B5:0.5 C6:0.5 B5 A5 G5 A5 D5:2 B5 B5 C6 D6 D6 C6 B5 A5 G5 G5 A5 B5 A5:1.5 G5:0.5 G5:2' },
  { id: 'grace', name: 'Amazing Grace', by: 'Traditional (New Britain, 1829)', bpm: 96, diff: 2,
    score: 'D5 G5:2 B5:0.5 G5:0.5 B5:2 A5 G5:2 E5 D5:2 D5 G5:2 B5:0.5 G5:0.5 B5:2 A5 D6:3 - - B5 D6:1.5 B5:0.5 D6:0.5 B5:0.5 G5:2 D5 E5:1.5 G5:0.5 G5:0.5 E5:0.5 D5:2 D5 G5:2 B5:0.5 G5:0.5 B5:2 A5 G5:3' },
  { id: 'auld', name: 'Auld Lang Syne', by: 'Traditional Scottish', bpm: 92, diff: 2,
    score: 'D5 G5:1.5 G5:0.5 G5 B5 A5:1.5 G5:0.5 A5 B5 G5:1.5 G5:0.5 B5 D6 E6:3 E6 D6:1.5 B5:0.5 B5 G5 A5:1.5 G5:0.5 A5 B5 G5:1.5 E5:0.5 E5 D5 G5:3' },
  { id: 'jingle', name: 'Jingle Bells', by: 'James Lord Pierpont (1857)', bpm: 152, diff: 3,
    score: 'B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 B4 A4 A4 B4 A4:2 D5:2 B4 B4 B4:2 B4 B4 B4:2 B4 D5 G4:1.5 A4:0.5 B4:4 C5 C5 C5:1.5 C5:0.5 C5 B4 B4 B4:0.5 B4:0.5 D5 D5 C5 A4 G4:4' },
  { id: 'yankee', name: 'Yankee Doodle', by: 'Traditional (1770s)', bpm: 168, diff: 3,
    score: 'G5 G5 A5 B5 G5 B5 A5 D5 G5 G5 A5 B5 G5:2 F#5:2 G5 G5 A5 B5 C6 B5 A5 G5 F#5 D5 E5 F#5 G5:2 G5:2 E5:1.5 F#5:0.5 E5 D5 E5 F#5 G5:2 D5:1.5 E5:0.5 D5 C5 B4:2 D5:2 E5:1.5 F#5:0.5 E5 D5 E5 F#5 G5 E5 D5 G5 F#5 A5 G5:2 G5:2' },
];

function parse(score, bpm) {
  const spb = 60 / bpm, out = []; let beat = 0;
  for (const tok of score.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [n, d] = tok.split(':'); const dur = d ? +d : 1;
    if (n !== '-') out.push({ lane: N[n], t: beat * spb, dur: dur * spb });
    beat += dur;
  }
  return { notes: out, len: beat * spb };
}
for (const s of SONGS) { const p = parse(s.score, s.bpm); s.notes = p.notes; s.len = p.len; s.lanes = [...new Set(p.notes.map(n => n.lane))].sort((a, b) => a - b); }

const W_PERFECT = 0.075, W_GREAT = 0.135, W_GOOD = 0.2;
// each song's lanes run Illini orange -> gold -> cream -> sky -> blue, low bell to high
const PAL = [[255, 95, 5], [255, 179, 71], [255, 229, 138], [159, 232, 255], [95, 184, 255], [138, 125, 255]];
function laneRGB(k, n) { const t = n > 1 ? k / (n - 1) * (PAL.length - 1) : 0, i = Math.min(PAL.length - 2, Math.floor(t)), f = t - i, a = PAL[i], b = PAL[i + 1]; return [0, 1, 2].map(j => Math.round(a[j] + (b[j] - a[j]) * f)); }
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const TRAVEL = 1.9, FARZ = 2.5, FOV = 52; // seconds a note takes from the belfry to its bell; how much further off the belfry is than the bells
const LEARN = 8;                           // the first song you ever ring: this many notes wait for you
const GRADES = [['S', 0.95], ['A', 0.86], ['B', 0.72], ['C', 0.5]], ORDER = ['D', 'C', 'B', 'A', 'S'];
const LOCK = '<svg width="14" height="16" viewBox="0 0 16 18"><rect x="1.5" y="8" width="13" height="9" rx="2" fill="currentColor"/><path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const CSS = `
#fun-ch { position: fixed; inset: 0; z-index: 44; pointer-events: none; font-family: var(--ui); color: #fff6e2; display: none; user-select: none; -webkit-user-select: none; }
#fun-ch.on { display: block; }
#fun-ch canvas { position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); pointer-events: auto; touch-action: none; }
#fun-ch .top { position: absolute; left: 0; right: 0; top: calc(14px + var(--sat)); text-align: center; pointer-events: none; }
#fun-ch .name { display: inline-flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 999px; background: rgba(12,22,40,.82); }
#fun-ch .song { font-weight: 800; font-size: calc(21px * var(--s)); padding: 0 12px; }
#fun-ch .ar { display: none; pointer-events: auto; width: 44px; height: 44px; margin: -4px 0; border-radius: 50%; border: 0; background: #ffcf5a; color: #101d36; padding: 0; align-items: center; justify-content: center; cursor: pointer; } #fun-ch .ar svg { width: 22px; height: 22px; }
#fun-ch.ready .ar { display: inline-flex; }
#fun-ch .shelf { display: none; justify-content: center; gap: 7px; margin-top: 10px; } #fun-ch.ready .shelf { display: flex; }
#fun-ch .sg { pointer-events: auto; position: relative; width: 44px; height: 44px; border-radius: 50%; border: 0; padding: 0; background: rgba(12,22,40,.82); color: #fff6e2; font: 900 calc(17px * var(--s)) var(--ui); display: flex; align-items: center; justify-content: center; cursor: pointer; }
#fun-ch .sg.no { color: rgba(255,246,226,.45); } #fun-ch .sg.S { background: linear-gradient(180deg,#ffe58a,#e0a92b); color: #101d36; } #fun-ch .sg.A, #fun-ch .sg.B, #fun-ch .sg.C { background: #fff6e2; color: #101d36; }
#fun-ch .sg.sel { box-shadow: 0 0 0 3px #101d36, 0 0 0 6px #ffcf5a; }
#fun-ch .prog { width: min(420px, 60vw); height: 7px; background: rgba(12,22,40,.7); border-radius: 7px; margin: 9px auto 0; overflow: hidden; } #fun-ch.ready .prog { display: none; }
#fun-ch .prog i { display: block; height: 100%; width: 100%; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(90deg, #ffcf5a, #ff8a3d); }
#fun-ch .score { position: absolute; right: calc(20px + var(--sar)); top: calc(76px + var(--sat)); text-align: right; text-shadow: 0 2px 0 #101d36, 0 0 14px rgba(12,22,40,.8); } #fun-ch.ready .score { display: none; }
#fun-ch .score b { display: block; font-size: calc(36px * var(--s)); font-weight: 900; font-variant-numeric: tabular-nums; line-height: 1.05; }
#fun-ch .score .cb { display: block; font-size: calc(19px * var(--s)); font-weight: 800; min-height: 1.3em; } #fun-ch .score .mu { display: inline-block; font-size: calc(46px * var(--s)); font-weight: 900; color: #ffcf5a; line-height: 1; }
#fun-ch .score .mu.go { animation: chMu .4s; } @keyframes chMu { 0% { transform: scale(.4); } 45% { transform: scale(1.45); } }
#fun-ch .quit, #fun-ch .free { position: absolute; pointer-events: auto; font: 800 calc(14px * var(--s)) var(--ui); padding: 0 18px; min-height: 44px; border-radius: 999px; border: 1px solid rgba(255,246,226,.2); background: rgba(12,22,40,.82); color: #fff6e2; cursor: pointer; }
#fun-ch .quit { right: calc(20px + var(--sar)); top: calc(18px + var(--sat)); } #fun-ch .free { left: calc(20px + var(--sal, 0px)); top: calc(18px + var(--sat)); display: none; } #fun-ch.ready .free { display: block; }
#fun-ch.end .top, #fun-ch.end .score, #fun-ch.end .quit { display: none; }
#fun-ch .tip { position: absolute; left: 0; right: 0; margin: 0 auto; width: fit-content; max-width: 88vw; box-sizing: border-box; bottom: calc(16px + var(--sab)); padding: 9px 20px; border-radius: 14px; background: #fff6e2; color: #101d36; font-weight: 800; font-size: calc(18px * var(--s)); text-align: center; opacity: 0; transform: translateY(8px); transition: opacity .25s, transform .25s; } #fun-ch .tip.on { opacity: 1; transform: none; }
@media (max-height: 500px) { #fun-ch .top { top: calc(8px + var(--sat)); } #fun-ch .song { font-size: 16px; } #fun-ch .name { padding: 5px 8px; } #fun-ch .shelf { margin-top: 6px; gap: 5px; } #fun-ch .quit, #fun-ch .free { top: calc(8px + var(--sat)); } #fun-ch .score { top: calc(58px + var(--sat)); } #fun-ch .score b { font-size: 26px; } #fun-ch .score .cb { font-size: 15px; } #fun-ch .score .mu { font-size: 34px; } #fun-ch .tip { font-size: 15px; padding: 6px 16px; bottom: calc(8px + var(--sab)); } }
@media (orientation: portrait) and (max-width: 700px) { #fun-ch .top { top: calc(68px + var(--sat)); } #fun-ch .song { font-size: 17px; padding: 0 6px; } #fun-ch .shelf { gap: 4px; } #fun-ch .sg { width: 38px; height: 44px; border-radius: 14px; } #fun-ch .score { top: calc(140px + var(--sat)); } #fun-ch .score b { font-size: 28px; } }
`;

export class ChimeHero {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'fun-ch';
    const ar = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    this.el.innerHTML = `<canvas></canvas><div class="top"><div class="name"><button class="ar" data-d="-1" aria-label="The song before">${ar('M15 5l-7 7 7 7')}</button><span class="song"></span><button class="ar" data-d="1" aria-label="The next song">${ar('M9 5l7 7-7 7')}</button></div><div class="shelf"></div><div class="prog"><i></i></div></div>
      <div class="score"><b>0</b><span class="cb"></span><span class="mu"></span></div><button class="free">Just ring</button><button class="quit"></button><div class="tip"></div>`;
    document.body.appendChild(this.el);
    const q = (s) => this.el.querySelector(s); this.ui = { song: q('.song'), shelf: q('.shelf'), prog: q('.prog i'), score: q('.score b'), cb: q('.cb'), mu: q('.mu'), quit: q('.quit'), tip: q('.tip') };
    this.cv = q('canvas'); this.ctx = this.cv.getContext('2d');
    this.ui.quit.onclick = () => this.back(); q('.free').onclick = () => this.free();
    this.el.querySelectorAll('.ar').forEach(b => { b.onclick = () => this.turn(+b.dataset.d); });
    this.ui.shelf.onclick = (e) => { const b = e.target.closest('.sg'); if (!b) return; const i = +b.dataset.i; if (this.unlocked(i)) this.ready(i); else this.tip(`Pass ${this.missing(i)} more to open ${SONGS[i].name}.`, 3); };
    // a finger on a bell, or anywhere over or under it
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = this.play, n = this.lanes && this.lanes.length; if (!p || !n || e.clientY < innerHeight * 0.4) return; const k = Math.round((e.clientX - innerWidth / 2) / (this.rack.gap / this.rack.h * innerHeight) + (n - 1) / 2); if (k >= 0 && k < n) this.hit(this.lanes[k], e.timeStamp); });
    this.onKey = (e) => {
      if (!this.on || document.querySelector('.fun-card') || e.metaKey || e.ctrlKey || e.altKey) return;
      const c = e.code, no = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (c === 'Escape') { no(); this.back(); return; }
      if (!this.play) return;
      if (c === 'KeyR') { no(); if (!e.repeat && !this.play.ready) this.ready(this.si); return; }
      if (this.play.ready && (c === 'ArrowLeft' || c === 'ArrowRight')) { no(); if (!e.repeat) this.turn(c === 'ArrowLeft' ? -1 : 1); return; }
      let k = CODES.indexOf(c); if (k < 0 && /^Digit[1-9]$/.test(c)) k = +c[5] - 1;
      if (k >= 0) { no(); if (!e.repeat && k < this.lanes.length) this.hit(this.lanes[k], e.timeStamp); }
    };
    addEventListener('keydown', this.onKey, true);
    this.on = false; this.play = null; this.fx = []; this.v = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.bellPos = g.activities.chimesPos || [-90.7, 20.5, -240.9];
    this.door = (g.activities.fixed.find(f => f.id === 'altgeld-chimes')) || { x: -84.1, z: -241.7 };
    this.buildStand();
  }
  // a music stand with an open, glowing songbook by the tower door
  buildStand() {
    const g = this.g, x = this.door.x + 2.6, z = this.door.z - 3.2, grp = new THREE.Group(); grp.position.set(x, 0, z); grp.name = 'fun-songbook';
    const iron = new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.5, metalness: 0.7 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.05, 8), iron); post.position.y = 0.52; grp.add(post);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.04, 12), iron); foot.position.y = 0.02; grp.add(foot);
    const desk = new THREE.Group(); desk.position.y = 1.1; desk.rotation.x = -0.55; grp.add(desk);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.02), iron); desk.add(board);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const c = cv.getContext('2d');
    c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#c9b48a'; c.fillRect(126, 0, 4, 160);
    c.strokeStyle = '#5a4a32'; c.lineWidth = 1.2;
    for (const ox of [12, 140]) for (let r = 0; r < 4; r++) { for (let l = 0; l < 5; l++) { c.beginPath(); c.moveTo(ox, 22 + r * 34 + l * 4); c.lineTo(ox + 104, 22 + r * 34 + l * 4); c.stroke(); } for (let k = 0; k < 6; k++) { c.fillStyle = '#3a2a1a'; c.beginPath(); c.ellipse(ox + 10 + k * 17, 22 + r * 34 + ((k * 7 + r * 3) % 5) * 3, 3, 2.2, -0.4, 0, 7); c.fill(); } }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const book = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.36), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(1.15, 1.1, 1.0) }));
    book.position.z = 0.012; desk.add(book);
    grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const note = this.fun.fx.marker('♪', 0.045); note.visible = false; note.position.set(x, 1.6, z); g.scene.add(note); this.note = note;
    g.scene.add(grp); this.stand = grp;
    g.collision.addCircle(x, z, 0.25, 1.2, 6);
  }
  rec(id) { return this.fun.s.songs[id] || (this.fun.s.songs[id] = {}); }
  unlocked(i) { const passed = SONGS.filter(s => this.rec(s.id).pass).length; return i < 3 || passed >= i - 1; }
  // a "Songbook" stand right by the tower door (the free-play chimes keep the door itself)
  prompt(P) {
    if (this.on) return null;
    const x = this.door.x + 2.6, z = this.door.z - 3.2, d = Math.hypot(P.x - x, P.z - z);
    if (d < 2.2) return { d: d - 0.2, label: 'Open the Chime Hero songbook', onInteract: () => this.open() };
    return null;
  }
  // called every frame: add a Songbook button to the tower's own chimes panel when it opens
  patchPanel() {
    const ui = this.g.activities.chimeUI;
    if (!ui || ui.querySelector('.fun-book')) return;
    const b = document.createElement('button'); b.className = 'wide fun-book'; b.textContent = '♪ Songbook';
    b.style.cssText = 'background:linear-gradient(180deg,#e0bd72,#c9a35c);color:#0d1a30;border-color:#c9a35c';
    b.onclick = () => { const cl = ui.querySelector('#cl'); if (cl) cl.click(); setTimeout(() => this.open(), 30); };
    const wm = ui.querySelector('#wm'); if (wm) wm.before(b); else ui.appendChild(b);
  }
  open() {
    const g = this.g;
    if (this.on) return;
    if (this.fun.races.run || this.fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    this.on = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes';
    if (document.pointerLockElement) document.exitPointerLock();
    if (g.input.showTouch) g.input.showTouch(false);
    g.hud.root.classList.add('hidden');
    // on the lawn north of the tower: the belfry stands clear against the sky
    const [bx, , bz] = this.bellPos; this.cam = new THREE.Vector3(bx + 11, 6.5, bz - 32);
    if (!this.rack) { this.rack = new BellRack(g.scene); this.sprites = new Map(); }
    (g.interiors && g.interiors.inside ? g.interiors.scene : g.scene).add(this.rack.group);      // (indoors is a scene of its own)
    this.rack.show(true); this.el.classList.add('on'); this.fx.length = 0; this.kick = 0; this.warm = 0; this.lastT = this.fun.t;
    // the first song you have not passed yet, or the one you rang last
    let i = SONGS.findIndex((s, i) => this.unlocked(i) && !this.rec(s.id).pass); if (i < 0) i = this.si || 0; if (this.si !== undefined && this.unlocked(this.si) && !this.rec(SONGS[this.si].id).pass) i = this.si;
    this.ready(i);
  }
  close() {
    const g = this.g; if (!this.on) return; this.on = false; this.play = null;
    this.el.classList.remove('on', 'ready', 'end'); this.rack.show(false); this.g.scene.add(this.rack.group); clearTimeout(this.wait);
    g.camera.fov = g.rig.fovBase; g.camera.updateProjectionMatrix();
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true);
    if (g.state === 'chimes') g.state = this.prev || 'play';
  }
  back() { if (this.play && !this.play.ready && !this.play.done) this.ready(this.si); else if (this.play) this.close(); }
  free() { this.close(); const it = this.g.activities.fixed.find(f => f.id === 'altgeld-chimes'); if (it) setTimeout(() => this.g.activities.openChimes(), 30); }
  missing(i) { return Math.max(1, i - 1 - SONGS.filter(s => this.rec(s.id).pass).length); }
  turn(d) { for (let k = 1; k <= SONGS.length; k++) { const i = (this.si + d * k + SONGS.length * k) % SONGS.length; if (this.unlocked(i)) { this.fun.sfx.tick(); this.ready(i); return; } } }
  tip(t, sec = 0) { if (t) this.ui.tip.innerHTML = t; this.ui.tip.classList.toggle('on', !!t); this.tipT = sec; }
  // the bells of a song, and its first note waiting at its bell: nothing moves until you ring it
  ready(i) {
    const s = SONGS[i]; this.si = i; this.lanes = s.lanes; this.cols = s.lanes.map((_, k) => laneRGB(k, s.lanes.length));
    this.rack.set(s.lanes.length, this.cols); this.fx.length = 0; this.kick = 0;
    this.play = { s, ready: true, t0: this.now() - s.notes[0].t, t: s.notes[0].t, notes: s.notes.map(n => ({ ...n, k: s.lanes.indexOf(n.lane), hit: null })), waits: SONGS.some(x => this.rec(x.id).pass) ? 1 : LEARN, i0: 0, score: 0, combo: 0, maxCombo: 0, mult: 1, counts: { perfect: 0, great: 0, good: 0, miss: 0 }, judge: null, done: false };
    this.el.classList.add('ready'); this.el.classList.remove('end'); this.ui.song.textContent = s.name; this.ui.quit.innerHTML = `Leave${isTouch ? '' : ' <kbd>Esc</kbd>'}`;
    this.ui.shelf.innerHTML = SONGS.map((x, j) => { const r = this.rec(x.id), ok = this.unlocked(j); return `<button class="sg ${ok ? r.grade && r.grade !== 'D' ? r.grade : '' : 'no'} ${j === i ? 'sel' : ''}" data-i="${j}" aria-label="${x.name}">${ok ? (r.pass ? r.grade : j + 1) : LOCK}</button>`; }).join('');
    this.tip('Ring the glowing bell!'); this.ui.prog.style.transform = 'scaleX(0)'; this.ui.score.textContent = '0'; this.ui.cb.textContent = ''; this.ui.mu.textContent = '';
    this.g.activities.audio.ensure();
  }
  // it is rung: the song runs
  begin() { const p = this.play; p.ready = false; this.el.classList.remove('ready'); this.ui.quit.innerHTML = `Stop${isTouch ? '' : ' <kbd>Esc</kbd>'}`; this.tip(p.waits > 1 ? 'Now the next one!' : ''); this.fun.bump('songs'); }
  now() { const c = this.g.activities.audio.ctx; return c ? c.currentTime : performance.now() / 1000; }
  // map an input event's timestamp onto the audio clock (keys arrive a little after they're pressed)
  evTime(ts) { const late = ts ? Math.max(0, Math.min(0.1, (performance.now() - ts) / 1000)) : 0; return this.now() - late; }
  hit(lane, ts) {
    const p = this.play; if (!p || p.done) return;
    const k = this.lanes.indexOf(lane), a = this.g.activities.audio; if (k < 0) return;
    const t = this.evTime(ts) - p.t0; a.bell(BELLS[lane], 0.42); this.rack.ring(k, 1);
    // the note this ring is for: the nearest one of this bell that is close enough in time (one that waits for you is always right)
    let best = null, bd = W_GOOD;
    for (let i = p.i0; i < p.notes.length; i++) {
      const n = p.notes[i], far = i < p.waits ? 0.6 : W_GOOD; if (n.t - t > far) break;
      if (n.hit || n.lane !== lane) continue;
      const d = i < p.waits ? Math.max(0, n.t - t - 0.15) * 0.4 : Math.abs(n.t - t); if (d < bd) { bd = d; best = n; }
    }
    if (!best) { if (p.ready || p.stopped) { this.kick = Math.max(this.kick, 0.3); return; } if (p.combo > 4) this.judge(k, 'Off beat', '#c9d6e6'); this.drop(); return; }
    if (p.ready) this.begin();
    const kind = bd < W_PERFECT ? 'perfect' : bd < W_GREAT ? 'great' : 'good', was = p.mult;
    best.hit = kind; best.at = this.fun.t; p.counts[kind]++; p.combo++; p.maxCombo = Math.max(p.maxCombo, p.combo); p.mult = Math.min(4, 1 + Math.floor(p.combo / 8));
    p.score += { perfect: 100, great: 70, good: 40 }[kind] * p.mult; this.kick = 1;
    this.judge(k, kind === 'perfect' ? 'Perfect!' : kind === 'great' ? 'Great' : 'Good', kind === 'perfect' ? '#ffe58a' : kind === 'great' ? '#a9ffc6' : '#bfe4ff');
    this.fx.push({ k, t: 0, kind });
    // the better it goes, the more of the tower joins in: the octave below, the octave above, then the great bells hum along
    const f = BELLS[lane], sfx = this.fun.sfx; if (p.mult > 1) a.bell(f / 2, 0.13); if (p.mult > 2) a.bell(f * 2, 0.05, 0.03);
    if (p.mult > 3) { sfx.tone(98, 0, Math.max(0.7, best.dur * 1.3), 'triangle', 0.05, 0.03); sfx.tone(146.8, 0, Math.max(0.7, best.dur * 1.3), 'triangle', 0.03, 0.03); }
    if (p.mult > was) { this.ui.mu.textContent = '×' + p.mult; this.ui.mu.classList.remove('go'); void this.ui.mu.offsetWidth; this.ui.mu.classList.add('go'); sfx.ring(p.mult * 2); this.rack.bells.forEach((q, i) => { if (i < this.lanes.length) this.rack.ring(i, 0.45); }); }
    this.ui.score.textContent = p.score.toLocaleString(); this.ui.cb.textContent = p.combo > 2 ? `${p.combo} in a row` : '';
    // sparkles off the bell, and notes out of the belfry
    const [bx, by, bz] = this.bellPos, inn = this.inside, v = this.rack.world(k, this.v), z = this.rack.size;
    if (!inn) { this.fun.fx.burst('spark', v.x, v.y, v.z, kind === 'perfect' ? 9 : 4, { speed: 2.6 * z, up: 0.6, size: 0.22 * z, life: 0.55 }); this.fun.fx.burst('note', bx, by + 4, bz, kind === 'perfect' ? 3 : 1, { speed: 4, up: 1, grav: -0.8, size: 0.7, life: 2 }); if (p.combo % 8 === 0) this.fun.fx.confetti(bx, by + 4, bz, 50); }
    const i = p.notes.indexOf(best); if (p.waits > 1 && i === p.waits - 1) this.tip('Now keep the beat!', 3); else if (i === 2 && p.waits > 1) this.tip('');
  }
  drop() { const p = this.play; p.combo = 0; if (p.mult > 1) { p.mult = 1; this.ui.mu.textContent = ''; } this.ui.cb.textContent = ''; }
  judge(k, txt, col) { this.play.judge = { k, txt, col, t: 0 }; }
  update(dt) {
    const g = this.g;
    this.patchPanel();
    if (this.note) { const P = g.player.pos, d = Math.hypot(P.x - this.stand.position.x, P.z - this.stand.position.z); this.note.visible = d < 180 && !this.on; this.note.position.y = 1.6 + Math.abs(Math.sin(this.fun.t * 2.6)) * 0.15; this.note.material.opacity = Math.min(1, Math.max(0.3, (d - 1.5) / 2.5)); }
    if (!this.on) return;
    dt = Math.min(dt, 0.05); if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.tip('');
    // the camera looks up past the bells at the belfry, swaying gently
    const [bx, by, bz] = this.bellPos, c = g.camera, far = this.cam.distanceTo(this.look.set(bx, by, bz)), inn = this.inside = far < 9;
    // (up in the belfry itself: past the ringers' stand, looking up at the fifteen bells on their frame)
    const from = this.from || (this.from = new THREE.Vector3()), ux = (this.cam.x - bx) / far, uz = (this.cam.z - bz) / far; if (inn) from.set(bx - ux * 1.2, by + 1.75, bz - uz * 1.2); else from.set(bx, by + 3, bz);
    if (inn) c.position.set(bx + ux * 1.95, this.cam.y, bz + uz * 1.95); else c.position.copy(this.cam); c.position.x += Math.sin(this.fun.t * 0.3) * 0.012 * Math.min(far, inn ? 2 : 99);
    if (c.fov !== FOV) { c.fov = FOV; c.updateProjectionMatrix(); }
    c.lookAt(bx, by + 2, bz); if (inn) c.lookAt(from); c.rotateX(-Math.atan((inn ? 0.5 : 0.42) * Math.tan(FOV * Math.PI / 360)));
    const small = innerHeight < 500, tall = innerHeight > innerWidth;
    this.rack.place(c, inn ? 1.3 : 4.5, small ? 0.17 : tall ? 0.22 : 0.2);
    const p = this.play; this.warm += ((p && !p.ready ? Math.min(1, p.combo / 24) : 0) - this.warm) * (1 - Math.exp(-dt * 3)); this.kick = Math.max(0, this.kick - dt * 2.6);
    if (!p) { this.rack.update(dt, this.fun.t, -1, this.warm); if (this.drawn) { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); this.drawn = false; } return; }
    let t = this.now() - p.t0; const s = p.s;
    // a note that waits holds the whole song until it is rung
    p.stopped = false; const w = p.notes.findIndex(n => !n.hit); if (w >= 0 && w < p.waits && t >= p.notes[w].t) { t = p.notes[w].t; p.t0 = this.now() - t; p.stopped = true; }
    p.t = t;
    for (let i = p.i0; i < p.notes.length; i++) {
      const n = p.notes[i];
      if (n.t > t - W_GOOD) break;
      if (!n.hit) { n.hit = 'miss'; n.at = this.fun.t; p.counts.miss++; if (p.combo >= 6) this.fun.sfx.wrong(); this.drop(); this.judge(n.k, 'Missed', '#ffb3a6'); }
      if (i === p.i0) p.i0++;
    }
    let call = -1; if (p.stopped) call = p.notes[w].k; p.still = p.stopped ? (p.still || 0) + dt : 0;
    if (p.still > 4) { p.still = -1e9; this.tip(isTouch ? 'Tap the glowing bell!' : `Press <kbd>${KEYS[call]}</kbd> to ring the glowing bell!`); } this.rack.update(dt, this.fun.t, call, this.warm);
    this.draw(t, dt); if (!p.ready) this.ui.prog.style.transform = `scaleX(${clamp(t / s.len, 0, 1).toFixed(4)})`;
    // the last note is rung: every bell once more, and then how it went
    const L = p.notes[p.notes.length - 1]; if (!p.done && L.hit && t > L.t + Math.min(1, L.dur * 0.6)) { p.done = true; this.tip(''); this.finale(); this.wait = setTimeout(() => this.on && this.results(), 1500); }
  }
  finale() {
    const p = this.play, n = this.lanes.length, good = p.counts.miss < p.notes.length * 0.4, a = this.g.activities.audio;
    for (let i = 0; i < n; i++) setTimeout(() => { if (this.play === p) { this.rack.ring(i, good ? 1.1 : 0.4); this.fx.push({ k: i, t: 0, kind: good ? 'perfect' : 'good' }); this.kick = 1; } }, 90 * i);
    if (good) [392, 587.3, 784, 987.8, 1174.7].forEach((f, i) => a.bell(f, 0.2 - i * 0.02, i * 0.09));
  }
  size() {
    const H = innerHeight, W = Math.min(innerWidth, Math.ceil(this.rack.gap / this.rack.h * H * this.lanes.length * 1.1 + 90)), d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / (W * H)));
    if (W === this.W && H === this.H && d === this.dpr) return; this.W = W; this.H = H; this.dpr = d; this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
  }
  // a ball of light in a bell's colour, painted once
  orb(col) {
    const id = col.join(); let c = this.sprites.get(id); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    let g = x.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, rgba(col, 0.75)); g.addColorStop(0.45, rgba(col, 0.28)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    g = x.createRadialGradient(56, 50, 3, 64, 64, 36); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, rgba(col.map(v => Math.round(v + (255 - v) * 0.35)), 1)); g.addColorStop(1, rgba(col, 1)); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 35, 0, 7); x.fill();
    x.lineWidth = 5; x.strokeStyle = '#fff6e2'; x.stroke(); this.sprites.set(id, c); return c;
  }
  draw(t, dt) {
    this.size(); this.drawn = true;
    const p = this.play, x = this.ctx, d = this.dpr, W = this.W, H = this.H, n = this.lanes.length, R = this.rack, T = this.fun.t, cx = W / 2, cy = H / 2, gap = R.gap / R.h * H, F = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = 'round';
    const B = this.spots || (this.spots = []); for (let k = 0; k < n; k++) { const b = R.spot(k, B[k] || (B[k] = {})); b.x = cx + b.x * H; b.y = cy + b.y * H; b.r *= H; }
    // where the notes come from: the belfry
    const S = this.v.copy(this.from).project(this.g.camera), sx = cx + S.x * innerWidth / 2, sy = cy - S.y * H / 2;
    const at = (k, u, o) => { const z = 1 + (FARZ - 1) * (1 - u), e = (1 / z - 1 / FARZ) / (1 - 1 / FARZ), ax = sx + (k - (n - 1) / 2) * H * 0.014; o.x = ax + (B[k].x - ax) * e; o.y = sy + (B[k].y - sy) * e; o.s = 1 / z; o.e = e; return o; };
    // the tower's own light: it swells with every bell, and stays the longer it goes well
    const hot = 0.2 + 0.45 * this.warm + 0.35 * this.kick, gr = H * (0.13 + 0.09 * this.warm + 0.03 * this.kick); let g = x.createRadialGradient(sx, sy, 2, sx, sy, gr); g.addColorStop(0, `rgba(255,214,120,${hot})`); g.addColorStop(0.4, `rgba(255,170,70,${hot * 0.45})`); g.addColorStop(1, 'rgba(255,150,40,0)');
    x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(sx - gr, sy - gr, gr * 2, gr * 2); x.globalCompositeOperation = 'source-over';
    // a road of light down to each bell
    const by = B[0].y, foot = by - B[0].r * 0.5; x.save(); x.beginPath(); x.rect(0, 0, W, foot); x.clip(); for (let k = 0; k < n; k++) {
      const b = B[k], ax = sx + (k - (n - 1) / 2) * H * 0.014, w0 = H * 0.006, w1 = gap * 0.43, q = R.bells[k], hit = Math.min(1, q.f + q.call * 0.5), c = this.cols[k];
      g = x.createLinearGradient(0, sy, 0, foot); g.addColorStop(0, 'rgba(12,22,40,0)'); g.addColorStop(0.35, 'rgba(12,22,40,.3)'); g.addColorStop(0.8, 'rgba(12,22,40,.42)'); g.addColorStop(1, 'rgba(12,22,40,0)'); const road = () => { x.beginPath(); x.moveTo(ax - w0, sy); x.lineTo(ax + w0, sy); x.lineTo(b.x + w1, by); x.lineTo(b.x - w1, by); x.closePath(); }; road(); x.fillStyle = g; x.fill();
      g = x.createLinearGradient(0, sy, 0, foot); g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.8, rgba(c, 0.14 + 0.5 * hit)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fill();
    }
    x.restore();
    // the ring that closes on a bell as its note comes in
    for (let i = p.i0, seen = 0; i < p.notes.length; i++) { const m = p.notes[i], u = m.t - t; if (u > 0.85) break; if (m.hit || u < 0 || (seen & (1 << m.k))) continue; seen |= 1 << m.k; const b = B[m.k], a = 1 - u / 0.85; x.strokeStyle = rgba(this.cols[m.k], 0.85 * a); x.lineWidth = 3 + 2 * a; x.beginPath(); x.arc(b.x, b.y, b.r * (0.62 + 0.75 * u / 0.85), 0, 7); x.stroke(); }
    // the notes, the far ones first
    const o = this.o1 || (this.o1 = {}), o2 = this.o2 || (this.o2 = {}); let last = p.i0; while (last < p.notes.length && p.notes[last].t - t < TRAVEL) last++;
    for (let i = last - 1; i >= Math.max(0, p.i0 - 3); i--) {
      const m = p.notes[i]; if (m.hit && m.hit !== 'miss') continue; const u = 1 - (m.t - t) / TRAVEL, miss = m.hit === 'miss', fade = miss ? Math.max(0, 1 - (T - m.at) * 3) : clamp(u * 7, 0, 1); if (fade <= 0) continue;
      at(m.k, Math.min(u, 1.12), o); const c = this.cols[m.k], r = Math.min(gap * 0.33, H * 0.062) * o.s * (i === 0 && p.ready ? 1 + 0.06 * Math.sin(T * 5.2) : 1); at(m.k, u - 0.13, o2);
      x.globalAlpha = fade * 0.5; g = x.createLinearGradient(o2.x, o2.y, o.x, o.y); g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, 1)); x.strokeStyle = g; x.lineWidth = r * 1.1; x.beginPath(); x.moveTo(o2.x, o2.y); x.lineTo(o.x, o.y); x.stroke();
      x.globalAlpha = miss ? fade * 0.6 : fade; const z = r * 3.65; x.drawImage(this.orb(c), o.x - z / 2, o.y - z / 2 + (miss ? (1 - fade) * 40 : 0), z, z);
      if (!isTouch && !miss && r > 9) { x.fillStyle = '#101d36'; x.font = `900 ${Math.round(r * 1.05)}px ${F}`; x.fillText(KEYS[m.k], o.x, o.y + r * 0.05); }
    }
    x.globalAlpha = 1;
    // what rang: rings and rays off the bell
    this.fx = this.fx.filter(f => { f.t += dt; const a = 1 - f.t / 0.5; if (a <= 0) return false; const b = B[f.k]; if (!b) return false; const e = 1 - a * a, c = f.kind === 'perfect' ? '255,229,138' : f.kind === 'great' ? '169,255,198' : '191,228,255'; x.strokeStyle = `rgba(${c},${a})`; x.lineWidth = 6 * a + 1; x.beginPath(); x.arc(b.x, b.y, b.r * (0.5 + e * 0.95), 0, 7); x.stroke();
      if (f.kind === 'perfect') { x.lineWidth = 5 * a + 1; x.beginPath(); for (let i = 0; i < 10; i++) { const w = i * 0.628 + 0.3, r0 = b.r * (0.62 + e * 0.6), r1 = r0 + b.r * 0.34 * a; x.moveTo(b.x + Math.cos(w) * r0, b.y + Math.sin(w) * r0); x.lineTo(b.x + Math.cos(w) * r1, b.y + Math.sin(w) * r1); } x.stroke(); } return true; });
    // the key under each bell; the one whose turn it is hops, with an arrow over its bell
    const cap = clamp(gap * 0.36, 24, 46);
    for (let k = 0; k < n; k++) {
      const b = B[k], q = R.bells[k], on = q.call, y = B[0].y + B[0].r * 0.6 + cap * 0.62 + q.f * 5 - on * Math.abs(Math.sin(T * 5.2)) * 6;
      if (!isTouch) { x.fillStyle = '#101d36'; rr(x, b.x - cap / 2 - 2, y - cap / 2 - 2, cap + 4, cap + 8, 11); x.fill(); x.fillStyle = on > 0.5 ? '#e0a92b' : '#c9b991'; rr(x, b.x - cap / 2, y - cap / 2, cap, cap + 4, 9); x.fill(); x.fillStyle = on > 0.5 ? '#ffcf5a' : q.f > 0.4 ? '#ffe9b0' : '#fff6e2'; rr(x, b.x - cap / 2, y - cap / 2, cap, cap, 9); x.fill(); x.fillStyle = '#101d36'; x.font = `900 ${Math.round(cap * 0.56)}px ${F}`; x.fillText(KEYS[k], b.x, y + 1); }
    }
    // how that one was, over its bell
    const j = p.judge; if (j) { j.t += dt; const a = 1 - j.t / 0.75, b = B[j.k]; if (a > 0 && b) { const s = Math.round(clamp(gap * 0.3, 22, 38) * (1 + 0.25 * Math.max(0, 1 - j.t * 9))); x.globalAlpha = Math.min(1, a * 2.2); x.font = `900 ${s}px ${F}`; const w = x.measureText(j.txt).width / 2 + 6, X = clamp(b.x, w, W - w), Y = b.y - b.r * 0.85 - (1 - a) * 26; x.lineJoin = 'round'; x.lineWidth = s * 0.26; x.strokeStyle = '#101d36'; x.strokeText(j.txt, X, Y); x.fillStyle = j.col; x.fillText(j.txt, X, Y); x.globalAlpha = 1; } }
  }
  results() {
    const p = this.play, fun = this.fun; if (!p) return;
    const s = p.s, i = this.si, n = p.notes.length, c = p.counts, acc = (c.perfect + c.great * 0.7 + c.good * 0.4) / n;
    let grade = (GRADES.find(g => acc >= g[1]) || ['D'])[0]; if (grade === 'S' && c.miss) grade = 'A';
    const R = this.rec(s.id), open = SONGS.map((_, j) => this.unlocked(j)), old = R.best;
    const better = !R.grade || ORDER.indexOf(grade) > ORDER.indexOf(R.grade), isBest = !R.best || p.score > R.best, pass = grade !== 'D';
    let pts = 10;
    if (pass && !R.pass) pts += 50 * s.diff;
    if (better && (grade === 'A' || grade === 'S')) pts += grade === 'S' ? (R.grade === 'A' ? 100 : 150) : 50;
    if (pass) R.pass = true;
    if (better) R.grade = grade; if (isBest) R.best = p.score;
    fun.save();
    bus.emit('chime', { song: s.id });
    this.play = null; this.el.classList.add('end');
    if (pass) fun.emit('chime-pass', { id: s.id, grade });
    if (SONGS.every(x => this.rec(x.id).grade === 'S')) fun.shop.unlock('maestro');
    const [bx, by, bz] = this.bellPos, fresh = SONGS.filter((_, j) => !open[j] && this.unlocked(j)), nx = SONGS.findIndex((x, j) => j !== i && this.unlocked(j) && !this.rec(x.id).pass);
    if (grade === 'S' || grade === 'A') { if (!this.inside) fun.fx.confetti(bx, by + 4, bz, 140); fun.sfx.fanfare('gold'); fun.sfx.crowd(3); } else fun.sfx.fanfare(pass ? 'bronze' : 'none');
    // the one thing to go for next
    const up = grade === 'S' ? null : GRADES[GRADES.findIndex(g => g[0] === grade) - 1] || GRADES[GRADES.length - 1], go = !up ? '' : up[0] === 'S' ? '95% and none missed' : `${Math.round(up[1] * 100)}%`;
    const html = `<div class="k">${s.name}</div><h2>${grade === 'S' ? 'Flawless!' : grade === 'A' ? 'Beautiful!' : grade === 'B' ? 'Nicely rung!' : grade === 'C' ? 'You made it!' : 'So close! Once more?'}</h2>
      <div class="medal" style="background:${grade === 'S' ? 'linear-gradient(180deg,#ffe58a,#e0a92b)' : grade === 'A' ? 'linear-gradient(180deg,#f2f4f7,#c9a35c)' : 'linear-gradient(180deg,#dfe6ee,#8b97a6)'}">${grade}</div>
      <div class="big">${p.score.toLocaleString()}</div>${isBest && old ? '<div class="nb">Best score</div>' : ''}
      <div class="rows"><div><span>In time</span><b>${Math.round(acc * 100)}%</b></div><div><span>Most in a row</span><b>${p.maxCombo} of ${n}</b></div>${up ? `<div><span>For ${up[0] === 'S' || up[0] === 'A' ? 'an' : 'a'} ${up[0]}</span><b>${go}</b></div>` : ''}${fresh.length ? `<div><span>New song</span><b>${fresh[0].name}</b></div>` : ''}</div><div class="rew">${ACORN}+${pts}</div>`;
    const again = { label: 'Play again', key: 'R', code: 'KeyR', fn: () => this.ready(i) }, next = pass && nx >= 0 ? { label: 'Next song', key: 'Enter', code: 'Enter', gold: true, fn: () => this.ready(nx) } : null; if (!next) again.gold = true;
    fun.ui.card(html, [...(next ? [next] : []), again, { label: 'Songs', key: 'Esc', code: 'Escape', fn: () => this.ready(i) }]);
    setTimeout(() => fun.award(pts, `${grade} · ${s.name}`), 500);
  }
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, Math.min(r, w / 2, h / 2)); }
export { SONGS };
