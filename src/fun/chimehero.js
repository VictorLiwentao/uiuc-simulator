// Chime Hero: a rhythm game on the real 15 Altgeld bells (a diatonic run from G4, keys 1-0 Q W R T Y as in the
// tower). Notes fall toward the bells; ring them on time. Public-domain melodies only, all in G major because the
// chimes are. Opened from a Songbook button added to the tower's chimes panel, or from the songbook stand.
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { ACORN } from './ui.js';
import { bus } from '../bus.js';

const BELLS = [392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 740.0, 784.0, 880.0, 987.8, 1046.5, 1174.7, 1318.5, 1480.0, 1568.0];
const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyY'];
const LABEL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'R', 'T', 'Y'];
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
const DIFF = ['', 'Easy', 'Medium', 'Hard'];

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
const shade = (c, k) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
const TRAVEL = 1.9; // seconds a note takes to fall to the bells

const CSS = `
#fun-ch { position: fixed; inset: 0; z-index: 44; pointer-events: none; font-family: var(--ui); color: #f4ead8; display: none; }
#fun-ch.on { display: block; }
#fun-ch .top { position: absolute; left: 50%; top: calc(14px + var(--sat)); transform: translateX(-50%); text-align: center; text-shadow: 0 2px 12px rgba(0,0,0,.8); width: 94vw; }
#fun-ch .song { font-family: var(--font); font-size: calc(24px * var(--s)); }
#fun-ch .by { font-size: calc(12.5px * var(--s)); opacity: .75; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; }
#fun-ch .prog { width: min(420px, 80vw); height: 4px; background: rgba(244,234,216,.2); border-radius: 4px; margin: 8px auto 0; overflow: hidden; }
#fun-ch .prog i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--gold), #ff8a3d); }
#fun-ch .score { position: absolute; right: calc(20px + var(--sar)); top: calc(16px + var(--sat)); text-align: right; text-shadow: 0 2px 10px rgba(0,0,0,.8); }
#fun-ch .score b { display: block; font-size: calc(30px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
#fun-ch .score span { font-size: calc(13px * var(--s)); font-weight: 700; letter-spacing: .1em; opacity: .85; }
#fun-ch canvas { position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); pointer-events: auto; touch-action: none; }
#fun-ch .quit { position: absolute; left: calc(16px + var(--sal)); top: calc(16px + var(--sat)); pointer-events: auto; font-weight: 800; font-size: 13px; letter-spacing: .12em; text-transform: uppercase;
  padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(244,234,216,.3); background: rgba(12,22,40,.6); color: #f4ead8; }
#fun-book { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 46; width: min(calc(560px * var(--s)), 94vw); max-height: 88vh; overflow: auto; padding: 22px 24px; font-family: var(--ui); color: #f4ead8; pointer-events: auto; }
#fun-book h2 { font-family: var(--font); font-weight: 400; font-size: calc(30px * var(--s)); margin: 0; }
#fun-book .sub { opacity: .75; font-size: calc(14px * var(--s)); margin: 4px 0 14px; }
#fun-book .sg { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; padding: 11px 14px; border-radius: 12px; border: 1px solid rgba(244,234,216,.13); background: rgba(244,234,216,.04); margin-bottom: 7px; color: #f4ead8; font-family: var(--ui); min-height: 52px; }
#fun-book .sg:hover:not([disabled]), #fun-book .sg.sel { border-color: rgba(201,163,92,.9); background: rgba(201,163,92,.14); }
#fun-book .sg[disabled] { opacity: .42; }
#fun-book .sg .nm { flex: 1; } #fun-book .sg .nm b { display: block; font-size: calc(16.5px * var(--s)); font-weight: 700; } #fun-book .sg .nm span { font-size: calc(12.5px * var(--s)); opacity: .7; }
#fun-book .sg .df { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: .12em; text-transform: uppercase; opacity: .8; width: 64px; text-align: right; }
#fun-book .sg .gr { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; background: rgba(244,234,216,.08); }
#fun-book .sg .gr.S { background: linear-gradient(180deg,#ffe58a,#e0a92b); color: #0d1a30; } #fun-book .sg .gr.A { background: #c9a35c; color: #0d1a30; }
#fun-book .row2 { display: flex; justify-content: space-between; gap: 10px; margin-top: 12px; }
#fun-book button.b { font-family: var(--ui); font-weight: 800; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; padding: 10px 18px; border-radius: 999px; border: 1px solid rgba(244,234,216,.28); background: rgba(244,234,216,.07); color: #f4ead8; min-height: 44px; }
`;

export class ChimeHero {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'fun-ch';
    this.el.innerHTML = `<button class="quit">Stop${isTouch ? '' : ' <kbd>Esc</kbd>'}</button><div class="top"><div class="song"></div><div class="by"></div><div class="prog"><i></i></div></div>
      <div class="score"><b>0</b><span class="cb"></span></div><canvas></canvas>`;
    document.body.appendChild(this.el);
    this.cv = this.el.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.el.querySelector('.quit').onclick = () => this.stopSong(true);
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!this.play) return; const r = this.cv.getBoundingClientRect(); const k = Math.floor((e.clientX - r.left) / r.width * this.lanes.length); if (k >= 0 && k < this.lanes.length) this.hit(this.lanes[k], e.timeStamp); });
    this.onKey = (e) => {
      if (!this.on || document.querySelector('.fun-card')) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.play) this.stopSong(true); else this.close(); return; }
      const i = KEYS.indexOf(e.code);
      if (i >= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && this.play) this.hit(i, e.timeStamp); }
    };
    addEventListener('keydown', this.onKey, true);
    this.on = false; this.play = null; this.fx = []; this.v = new THREE.Vector3();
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
    const note = this.fun.fx.marker('♪'); note.visible = false; note.position.set(x, 2.1, z); note.scale.set(0.045, 0.045, 1); g.scene.add(note); this.note = note;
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
    if (this.fun.races.run || this.fun.golf.round) { g.hud.toast('Busy', 'Finish what you\'re doing first.', 2500); return; }
    this.on = true; this.prev = g.state === 'chimes' ? 'play' : g.state; g.state = 'chimes';
    if (document.pointerLockElement) document.exitPointerLock();
    if (g.input.showTouch) g.input.showTouch(false);
    g.hud.root.classList.add('hidden');
    const P = g.player.pos, [bx, by, bz] = this.bellPos;
    const dx = P.x - bx, dz = P.z - bz, l = Math.hypot(dx, dz) || 1;
    this.cam = new THREE.Vector3(bx + dx / l * 26, 6, bz + dz / l * 26);
    this.showBook();
  }
  close() {
    const g = this.g; this.on = false; this.play = null;
    this.el.classList.remove('on'); if (this.book) { this.book.remove(); this.book = null; }
    g.hud.root.classList.remove('hidden'); if (g.input.showTouch) g.input.showTouch(true);
    if (g.state === 'chimes') g.state = this.prev || 'play';
  }
  showBook() {
    if (this.book) this.book.remove();
    const b = this.book = document.createElement('div'); b.id = 'fun-book'; b.className = 'panel';
    const done = SONGS.filter(s => this.rec(s.id).pass).length;
    b.innerHTML = `<h2>The Chimes Songbook</h2><div class="sub">${done} of ${SONGS.length} songs passed · pass a song to unlock the next · ${isTouch ? 'tap the lanes' : 'bells are <kbd>1</kbd>–<kbd>0</kbd> <kbd>Q</kbd> <kbd>W</kbd> <kbd>R</kbd> <kbd>T</kbd> <kbd>Y</kbd>, low to high'}</div>
      ${SONGS.map((s, i) => { const r = this.rec(s.id), ok = this.unlocked(i); return `<button class="sg" data-i="${i}" ${ok ? '' : 'disabled'}><div class="gr ${r.grade || ''}">${ok ? (r.grade || '') : '<svg width="16" height="18" viewBox="0 0 16 18"><rect x="1.5" y="8" width="13" height="9" rx="2" fill="currentColor"/><path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" stroke="currentColor" stroke-width="2" fill="none"/></svg>'}</div><div class="nm"><b>${s.name}</b><span>${ok ? s.by + (r.best ? ` · best ${r.best.toLocaleString()}` : '') : 'Pass more songs to unlock'}</span></div><div class="df">${'●'.repeat(s.diff)}${'○'.repeat(3 - s.diff)}<br>${DIFF[s.diff]}</div></button>`; }).join('')}
      <div class="row2"><button class="b" data-free>Free play</button><button class="b" data-close>Climb down${isTouch ? '' : ' <kbd>Esc</kbd>'}</button></div>`;
    document.body.appendChild(b);
    b.querySelectorAll('.sg').forEach(x => x.onclick = () => { if (!x.disabled) { b.remove(); this.book = null; this.startSong(SONGS[+x.dataset.i]); } });
    b.querySelector('[data-close]').onclick = () => this.close();
    b.querySelector('[data-free]').onclick = () => { this.close(); const it = this.g.activities.fixed.find(f => f.id === 'altgeld-chimes'); if (it) setTimeout(() => this.g.activities.openChimes(), 30); };
  }
  startSong(s) {
    const fun = this.fun, a = this.g.activities.audio, c = a.ensure();
    this.lanes = s.lanes;
    const lead = 2.4 + TRAVEL;
    this.play = { s, t0: (c ? c.currentTime : 0) + lead, notes: s.notes.map(n => ({ ...n, hit: null })), i0: 0, score: 0, combo: 0, maxCombo: 0, counts: { perfect: 0, great: 0, good: 0, miss: 0 }, judge: null, ticks: 0, done: false, flash: new Float32Array(15) };
    this.el.classList.add('on');
    this.el.querySelector('.song').textContent = s.name; this.el.querySelector('.by').textContent = s.by;
    this.resize();
    fun.bump('songs');
  }
  stopSong(toBook) { this.play = null; this.el.classList.remove('on'); if (toBook) this.showBook(); }
  now() { const c = this.g.activities.audio.ctx; return c ? c.currentTime : performance.now() / 1000; }
  // map an input event's timestamp onto the audio clock (keys arrive a little after they're pressed)
  evTime(ts) { const late = ts ? Math.max(0, Math.min(0.1, (performance.now() - ts) / 1000)) : 0; return this.now() - late; }
  hit(lane, ts) {
    const p = this.play, fun = this.fun; if (!p || p.done) return;
    const t = this.evTime(ts) - p.t0;
    this.fun.g.activities.audio.bell(BELLS[lane], 0.42);
    p.flash[lane] = 1;
    // nearest unhit note in this lane within the window
    let best = null, bd = W_GOOD;
    for (let i = p.i0; i < p.notes.length; i++) {
      const n = p.notes[i]; if (n.t - t > W_GOOD) break;
      if (n.hit || n.lane !== lane) continue;
      const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n; }
    }
    if (!best) { if (p.combo > 4) this.judge('Off beat', '#9fb3c8'); p.combo = 0; return; }
    const kind = bd < W_PERFECT ? 'perfect' : bd < W_GREAT ? 'great' : 'good';
    best.hit = kind; p.counts[kind]++; p.combo++; p.maxCombo = Math.max(p.maxCombo, p.combo);
    const mult = Math.min(4, 1 + Math.floor(p.combo / 8));
    p.score += { perfect: 100, great: 70, good: 40 }[kind] * mult;
    this.judge(kind === 'perfect' ? 'Perfect!' : kind === 'great' ? 'Great' : 'Good', kind === 'perfect' ? '#ffe58a' : kind === 'great' ? '#7dffa8' : '#9fd8ff');
    this.fx.push({ lane, t: 0, kind });
    // sparkles from the belfry
    const [bx, by, bz] = this.bellPos;
    if (kind !== 'good') fun.fx.burst(kind === 'perfect' ? 'star' : 'spark', bx + (Math.random() - 0.5) * 6, by + 3, bz + (Math.random() - 0.5) * 6, kind === 'perfect' ? 6 : 3, { speed: 3, up: 0.6 });
    if (p.combo && p.combo % 16 === 0) { fun.fx.burst('note', bx, by + 6, bz, 10, { speed: 3, up: 1, grav: -0.6 }); }
  }
  judge(txt, col) { const p = this.play; p.judge = { txt, col, t: 0 }; }
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.min(innerWidth * 0.96, Math.max(360, this.lanes.length * 74)), h = Math.min(innerHeight * 0.68, 560);
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.dpr = dpr; this.W = w; this.H = h;
  }
  update(dt) {
    const g = this.g;
    this.patchPanel();
    if (this.note) { const P = g.player.pos, d = Math.hypot(P.x - this.stand.position.x, P.z - this.stand.position.z); this.note.visible = d < 180 && !this.on; this.note.position.y = 2.0 + Math.abs(Math.sin(this.fun.t * 2.6)) * 0.15; this.note.material.opacity = Math.min(1, Math.max(0.3, (d - 1.5) / 2.5)); }
    if (!this.on) return;
    // the camera looks up at the belfry, swaying gently
    const [bx, by, bz] = this.bellPos, c = g.camera;
    c.position.copy(this.cam); c.position.x += Math.sin(this.fun.t * 0.3) * 1.2;
    c.lookAt(bx, by + 2, bz);
    const p = this.play; if (!p) return;
    const t = this.now() - p.t0, s = p.s;
    // count-in ticks: four beats before the first note
    const spb = 60 / s.bpm;
    const tickN = Math.floor((t + 4 * spb) / spb);
    if (t < 0 && tickN > p.ticks && tickN <= 4) { p.ticks = tickN; this.fun.sfx.tone(tickN === 4 ? 1500 : 1100, 0, 0.05, 'square', 0.03); this.judge(String(5 - tickN), '#f4ead8'); }
    // misses
    for (let i = p.i0; i < p.notes.length; i++) {
      const n = p.notes[i];
      if (n.t > t - W_GOOD) break;
      if (!n.hit) { n.hit = 'miss'; p.counts.miss++; if (p.combo >= 6) this.fun.sfx.wrong(); p.combo = 0; this.judge('Miss', '#ff8a7a'); }
      if (i === p.i0) p.i0++;
    }
    this.draw(t);
    this.el.querySelector('.prog i').style.width = Math.max(0, Math.min(100, t / s.len * 100)) + '%';
    this.el.querySelector('.score b').textContent = p.score.toLocaleString();
    const mult = Math.min(4, 1 + Math.floor(p.combo / 8));
    this.el.querySelector('.score .cb').textContent = p.combo > 2 ? `${p.combo} combo · x${mult}` : '';
    if (!p.done && t > s.len + 1.2) { p.done = true; setTimeout(() => this.results(), 400); }
  }
  draw(t) {
    const p = this.play, x = this.ctx, d = this.dpr, W = this.W, H = this.H, L = this.lanes, lw = W / L.length, hitY = H - 74;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    // highway
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(8,14,28,0)'); gr.addColorStop(0.25, 'rgba(8,14,28,0.55)'); gr.addColorStop(1, 'rgba(8,14,28,0.88)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let k = 0; k < L.length; k++) {
      const cx = k * lw, col = laneRGB(k, L.length);
      const lg = x.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, rgba(col, 0)); lg.addColorStop(1, rgba(col, k % 2 ? 0.08 : 0.12));
      x.fillStyle = lg; x.fillRect(cx, 0, lw, H);
      // anticipation: the target warms up as its next note arrives
      let soon = 9; for (let i = p.i0; i < p.notes.length; i++) { const n = p.notes[i]; if (n.t - t > 0.5) break; if (n.lane === L[k] && !n.hit) { soon = n.t - t; break; } }
      if (soon < 0.5) { const a = 1 - Math.max(0, soon) / 0.5; const rg = x.createRadialGradient(cx + lw / 2, hitY, 2, cx + lw / 2, hitY, lw * 0.6); rg.addColorStop(0, rgba(col, 0.5 * a)); rg.addColorStop(1, rgba(col, 0)); x.fillStyle = rg; x.fillRect(cx, hitY - lw * 0.6, lw, lw * 1.2); }
      const f = p.flash[L[k]]; if (f > 0) { const g2 = x.createLinearGradient(0, hitY - 160, 0, hitY + 30); g2.addColorStop(0, 'rgba(255,207,90,0)'); g2.addColorStop(1, `rgba(255,207,90,${0.35 * f})`); x.fillStyle = g2; x.fillRect(cx, hitY - 160, lw, 190); p.flash[L[k]] = Math.max(0, f - 0.06); }
    }
    // beat lines
    const spb = 60 / p.s.bpm;
    x.strokeStyle = 'rgba(244,234,216,0.08)'; x.lineWidth = 1;
    for (let b = Math.ceil(t / spb); b * spb < t + TRAVEL; b++) { const y = hitY - (b * spb - t) / TRAVEL * hitY; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    // hit line + bell targets
    x.strokeStyle = 'rgba(201,163,92,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, hitY); x.lineTo(W, hitY); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k < L.length; k++) {
      const cx = k * lw + lw / 2, f = p.flash[L[k]] || 0;
      bellShape(x, cx, hitY + 2, Math.min(28, lw * 0.36) * (1 + f * 0.15), f);
      x.fillStyle = '#f4ead8'; x.font = `800 ${Math.round(Math.min(18, lw * 0.28))}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
      x.fillText(isTouch ? NAME[L[k]].replace(/\d/, '') : LABEL[L[k]], cx, hitY + 46);
      x.globalAlpha = 0.55; x.font = `600 11px -apple-system, Arial, sans-serif`; x.fillText(isTouch ? '' : NAME[L[k]], cx, hitY + 64); x.globalAlpha = 1;
    }
    // notes
    for (let i = p.i0 > 2 ? p.i0 - 2 : 0; i < p.notes.length; i++) {
      const n = p.notes[i]; const dtn = n.t - t; if (dtn > TRAVEL) break;
      if (n.hit && n.hit !== 'miss') continue;
      const k = L.indexOf(n.lane), cx = k * lw + lw / 2, y = hitY - dtn / TRAVEL * hitY;
      const tail = Math.max(0, n.dur / TRAVEL * hitY - 30);
      if (tail > 10 && !n.hit) { x.fillStyle = rgba(laneRGB(k, L.length), 0.24); x.fillRect(cx - 5, y - tail, 10, tail); }
      const r = Math.min(22, lw * 0.3), miss = n.hit === 'miss';
      x.globalAlpha = miss ? 0.35 : 1;
      const nc = laneRGB(k, L.length), g3 = x.createRadialGradient(cx, y - r * 0.3, 2, cx, y, r * 1.1); g3.addColorStop(0, miss ? '#7a8594' : '#fffaf0'); g3.addColorStop(0.45, miss ? '#4a5260' : rgba(nc, 1)); g3.addColorStop(1, miss ? '#2a3038' : shade(nc, 0.55));
      if (!miss) { x.shadowColor = rgba(nc, 0.9); x.shadowBlur = 14; }
      x.fillStyle = g3; x.beginPath(); x.arc(cx, y, r, 0, Math.PI * 2); x.fill();
      x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#3a1d00'; x.font = `900 ${Math.round(r * 0.9)}px -apple-system, Arial, sans-serif`; x.fillText(isTouch ? '' : LABEL[n.lane], cx, y + 1);
      x.globalAlpha = 1;
    }
    // hit bursts
    this.fx = this.fx.filter(f => { f.t += 1 / 60; const k = L.indexOf(f.lane), cx = k * lw + lw / 2; const a = 1 - f.t / 0.45; if (a <= 0) return false; x.strokeStyle = f.kind === 'perfect' ? `rgba(255,229,138,${a})` : f.kind === 'great' ? `rgba(125,255,168,${a})` : `rgba(159,216,255,${a})`; x.lineWidth = 3; x.beginPath(); x.arc(cx, hitY, 18 + f.t * 120, 0, Math.PI * 2); x.stroke(); return true; });
    // a hot combo lights up the edges of the highway
    if (p.combo >= 8) { const a = Math.min(1, (p.combo - 8) / 24) * (0.55 + 0.25 * Math.sin(this.fun.t * 9)); x.strokeStyle = `rgba(255,170,60,${a})`; x.lineWidth = 3; x.shadowColor = '#ffb347'; x.shadowBlur = 16; x.strokeRect(1.5, 1.5, W - 3, H - 3); x.shadowBlur = 0; }
    // judgement
    if (p.judge) {
      p.judge.t += 1 / 60; const a = Math.max(0, 1 - p.judge.t / 0.7);
      if (a > 0) { x.globalAlpha = a; x.fillStyle = p.judge.col; x.font = `900 ${Math.round(30 + (1 - a) * 6)}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`; x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = 10; x.fillText(p.judge.txt, W / 2, hitY * 0.42); x.shadowBlur = 0; x.globalAlpha = 1; }
    }
  }
  results() {
    const p = this.play, fun = this.fun; if (!p) return;
    const s = p.s, n = p.notes.length, c = p.counts;
    const acc = (c.perfect + c.great * 0.7 + c.good * 0.4) / n;
    const grade = acc >= 0.95 && c.miss === 0 ? 'S' : acc >= 0.86 ? 'A' : acc >= 0.72 ? 'B' : acc >= 0.5 ? 'C' : 'D';
    const R = this.rec(s.id), order = ['D', 'C', 'B', 'A', 'S'];
    const better = !R.grade || order.indexOf(grade) > order.indexOf(R.grade);
    const isBest = !R.best || p.score > R.best;
    let pts = 10;
    const pass = grade !== 'D';
    if (pass && !R.pass) pts += 50 * s.diff;
    if (better && (grade === 'A' || grade === 'S')) pts += grade === 'S' ? (R.grade === 'A' ? 100 : 150) : 50;
    if (pass) R.pass = true;
    if (better) R.grade = grade; if (isBest) R.best = p.score;
    fun.save();
    bus.emit('chime', { song: s.id });
    this.play = null; this.el.classList.remove('on');
    if (pass) fun.emit('chime-pass', { id: s.id, grade });
    if (SONGS.every(x => this.rec(x.id).grade === 'S')) fun.shop.unlock('maestro');
    const [bx, by, bz] = this.bellPos;
    if (grade === 'S' || grade === 'A') { fun.fx.confetti(bx, by + 4, bz, 140); fun.sfx.fanfare('gold'); } else fun.sfx.fanfare(pass ? 'bronze' : 'none');
    const html = `<div class="k">${s.name}</div><h2>${grade === 'S' ? 'Flawless!' : grade === 'A' ? 'Beautiful' : grade === 'B' ? 'Nicely rung' : grade === 'C' ? 'You made it' : 'Keep practising'}</h2>
      <div class="medal" style="background:${grade === 'S' ? 'linear-gradient(180deg,#ffe58a,#e0a92b)' : grade === 'A' ? 'linear-gradient(180deg,#f2f4f7,#c9a35c)' : 'linear-gradient(180deg,#dfe6ee,#8b97a6)'}">${grade}</div>
      <div class="big">${p.score.toLocaleString()}</div>${isBest && R.best && p.score > 0 ? '<div class="nb">Best score</div>' : ''}
      <div class="rows"><div><span>Perfect · Great · Good</span><b>${c.perfect} · ${c.great} · ${c.good}</b></div><div><span>Missed</span><b>${c.miss}</b></div><div><span>Best combo</span><b>${p.maxCombo}</b></div><div><span>Accuracy</span><b>${Math.round(acc * 100)}%</b></div></div>
      ${pass && SONGS.findIndex(x => x.id === s.id) < SONGS.length - 1 && !this.unlockedBefore ? '' : ''}<div class="rew">${ACORN}+${pts}</div>`;
    fun.ui.card(html, [{ label: 'Play again', key: 'R', code: 'KeyR', gold: true, fn: () => this.startSong(s) }, { label: 'Songbook', key: 'Esc', code: 'Escape', fn: () => this.showBook() }]);
    setTimeout(() => fun.award(pts, `${grade} · ${s.name}`), 500);
  }
}

// a little bell silhouette for the hit targets
function bellShape(x, cx, cy, r, glow) {
  x.save(); x.translate(cx, cy);
  x.shadowColor = `rgba(255,200,90,${0.3 + glow * 0.7})`; x.shadowBlur = 8 + glow * 18;
  const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#f4d48a'); g.addColorStop(1, '#a8762c');
  x.fillStyle = g; x.beginPath();
  x.moveTo(-r * 0.45, -r * 0.8); x.quadraticCurveTo(0, -r * 1.15, r * 0.45, -r * 0.8);
  x.quadraticCurveTo(r * 0.6, r * 0.1, r, r * 0.55); x.lineTo(-r, r * 0.55); x.quadraticCurveTo(-r * 0.6, r * 0.1, -r * 0.45, -r * 0.8); x.fill();
  x.shadowBlur = 0; x.fillStyle = '#6b4a1c'; x.beginPath(); x.arc(0, r * 0.62, r * 0.16, 0, Math.PI * 2); x.fill();
  x.restore();
}
export { SONGS };
