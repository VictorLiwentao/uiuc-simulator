// Activities: everything the player can do, the journal, and the interaction prompt.
import * as THREE from 'three';
import { Audio } from './acts/audio.js';
import { Squirrels } from './acts/squirrels.js';
import { Traffic } from './acts/traffic.js';
import { buildCorn, buildKoi, buildFlame, marker, Frisbee, Caps } from './acts/features.js';
import { Collision } from './collision.js';
import { isTouch } from './config.js';
import { say } from './input.js';
import { bus } from './bus.js';
import { onLandmarks } from './lmwatch.js';
import { freeMouse } from './mouse.js';

const JOURNAL = [
  ['pinto', 'Find and befriend Pinto Bean, the piebald squirrel'],
  ['feed5', 'Befriend five Main Quad squirrels'],
  ['lincoln', "Rub Lincoln's nose in Lincoln Hall for luck"],
  ['chimes', 'Play the Altgeld chimes'],
  ['alma', 'Pose with the Alma Mater'],
  ['walk', 'Walk the Quad, Illini Union to Foellinger'],
  ['quad', 'Hang out on the Main Quad (sit, or throw a frisbee)'],
  ['morrow', 'Inspect the Morrow Plots (stay out of the corn)'],
  ['passing', 'Engineering Quad to South Quad in one passing period'],
  ['koi', 'Feed the koi at Japan House'],
  ['flame', 'Kiss under the Eternal Flame'],
  ['gameday', 'Visit Memorial Stadium and State Farm Center'],
  ['blocki', 'Collect the 16 Block I tokens around campus'],
  ['overheard', 'Overhear 20 conversations on your walks'],
  ['wind', 'Brave a wind tunnel (Settings → Winter wind)'],
  ['secret', '???'],
];
// Altgeld chimes: 15 bells, a diatonic run from G4 (keys 1-0, then Q W R T Y on desktop)
const BELLS = [392.0, 440.0, 493.9, 523.3, 587.3, 659.3, 740.0, 784.0, 880.0, 987.8, 1046.5, 1174.7, 1318.5, 1480.0, 1568.0];
const BELL_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyY'];
const BELL_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'R', 'T', 'Y'];
// Westminster Quarters (traditional, public domain) on bells: B=2? map notes G A B D -> indices
const WM = { G: 7, A: 8, B: 9, D: 4 };
const WESTMINSTER = ['B A G D', 'G B A D', 'G A B G', 'B G A D', 'D A B G'].map(s => s.split(' ').map(n => WM[n]));
// prompts a landmark module gives (its interact list), by the module that gives them
const FROM_LANDMARK = { lincoln: 'Lincoln Hall', 'altgeld-chimes': 'Altgeld Hall', 'altgeld-secret': 'Altgeld Hall', 'alma-mater': 'Alma Mater' };

export class Activities {
  constructor(game) {
    this.g = game; this.hud = game.hud;
    this.audio = new Audio();
    this.state = this.load();
    this.windOn = false; this.luck = 0; this.prompt = null;
    this.squirrels = new Squirrels(game, this);
    this.traffic = new Traffic(game, this);
    this.corn = null; game.chores.add(() => buildCorn(game, (c) => { this.corn = c; }));   // (behind the title)
    this.koi = buildKoi(game);
    this.flame = buildFlame(game);
    this.frisbee = new Frisbee(game);
    this.caps = new Caps(game);
    const W = game.world;
    const place = (n) => W.places.find(p => p.n === n);
    this.placeC = (n) => { const p = place(n); return p ? [p.c[0] / 10, p.c[1] / 10] : null; };
    this.placePoly = (n) => { const p = place(n); if (!p || !p.poly) return null; const r = []; for (let i = 0; i < p.poly.length; i += 2) r.push([p.poly[i] / 10, p.poly[i + 1] / 10]); return r; };
    this.mainQuad = this.placePoly('Main Quad');
    this.benches = W.props.bench.map(b => [b[0] / 10, b[1] / 10]);
    this.bgrid = new Map(); for (const [x, z] of this.benches) { const k = Math.floor(x / 20) + ',' + Math.floor(z / 20); let a = this.bgrid.get(k); if (!a) this.bgrid.set(k, a = []); a.push([x, z]); }
    // fixed interactables
    this.fixed = [];
    const rec = (name) => game.buildings.records.find(r => r.name === name);
    // The Lincoln, chimes, basement door and Alma Mater prompts are the landmark modules' own (their interact lists).
    // A module built after the start (streaming.js) gives its prompts then: until it is, its prompt waits where the
    // stand-in below puts it, switched off (r: 0); a module that never loads leaves the stand-in, switched on.
    const fb = {};
    const lincoln = rec('Lincoln Hall');
    if (lincoln) { const p = this.nearestOnOutline(lincoln.outer, 0, lincoln.cz); fb.lincoln = { id: 'lincoln', x: p[0], z: p[1], r: 4, label: "Step inside and rub Lincoln's nose" }; }
    const altgeld = rec('Altgeld Hall') || { outer: [[-103, -227]], cx: -103, cz: -227 };
    { const p = this.nearestOnOutline(altgeld.outer, 0, 0); fb['altgeld-chimes'] = { id: 'altgeld-chimes', x: p[0], z: p[1], r: 5, label: 'Climb to the Altgeld chimes', bell: [altgeld.cx, 30, altgeld.cz] }; }
    { const p = this.nearestOnOutline(altgeld.outer, -400, -300); fb['altgeld-secret'] = { id: 'altgeld-secret', x: p[0], z: p[1], r: 2.5, label: 'A mysterious basement door' }; }
    const almaC = this.placeC('Alma Mater') || [-108, -290];
    fb['alma-mater'] = { id: 'alma-mater', x: almaC[0], z: almaC[1] + 5, r: 4.5, label: 'Pose with the Alma Mater', cam: [almaC[0] + 2, 1.7, almaC[1] + 12], look: [almaC[0], 2.2, almaC[1]] };
    this.fallback = fb;
    const lm = (id) => this.fromLandmark(id);
    if (lm('lincoln')) this.fixed.push(lm('lincoln'));
    if (this.flame) this.fixed.push({ id: 'flame', x: this.flame.x, z: this.flame.z, r: 3.5, label: 'Kiss under the Eternal Flame' });
    const chimes = lm('altgeld-chimes'), secret = lm('altgeld-secret'), alma = lm('alma-mater');
    this.chimesPos = chimes.bell || [chimes.x, 30, chimes.z];
    // Memorial Stadium: a gate onto the field (the stands ring is solid in collision)
    const stad = game.buildings.records.find(r => r.id === 'r1952939');
    if (stad && stad.holes && stad.holes[0]) {
      const h = stad.holes[0]; let hx = 0, hz = 0; for (const [x, z] of h) { hx += x; hz += z; } hx /= h.length; hz /= h.length;
      const gate = this.nearestOnOutline(stad.outer, hx, hz - 2000);
      this.fieldSpot = [hx, hz - 25];
      this.fixed.push({ id: 'stadium-in', x: gate[0], z: gate[1] - 1, r: 5, label: 'Walk through the tunnel onto the field', to: this.fieldSpot });
      this.fixed.push({ id: 'stadium-out', x: hx, z: hz - 25, r: 4, label: 'Head back out through the north gate', to: [gate[0], gate[1] - 3] });
    }
    this.fixed.push(chimes, secret, alma);
    // passing period
    this.ppStart = this.placeC('Bardeen Quadrangle'); this.ppEnd = this.placeC('South Quad');
    if (this.ppStart) { this.ppMarker = marker(game, this.ppStart[0], this.ppStart[1], '#ff5f05'); this.fixed.push({ id: 'pp-start', x: this.ppStart[0], z: this.ppStart[1], r: 3.2, label: 'Start the passing period: 10 minutes to the South Quad' }); }
    if (this.ppEnd) { this.ppEndMarker = marker(game, this.ppEnd[0], this.ppEnd[1], '#c9a35c'); this.ppEndMarker.visible = false; }
    this.pp = null;
    // koi
    if (this.koi) { const b = this.koi.pond; let cx = 0, cz = 0; for (const [x, z] of b) { cx += x; cz += z; } this.koiC = [cx / b.length, cz / b.length]; }
    this.walk = { union: -1e9, foel: -1e9 };
    this.gust = { t: 5, on: 0, str: 0, dir: new THREE.Vector2(0.75, 0.66) };
    this.inMorrow = false;
    this.cooldown = 0;
    // other modules (quests, mini-games) add interaction prompts here: (pos) => null | { d, label, onInteract() }
    this.extra = [];
    onLandmarks(game, () => this.landmarkPrompts(), 1);
  }
  // a landmark prompt: the module's own once it is built; meanwhile its stand-in, switched off while the module is
  // still to be built (and on if it never loads or failed to build)
  fromLandmark(id) {
    const L = this.g.landmarks, own = L && L.interact && L.interact.find(i => i.id === id);
    if (own) return own;
    const f = this.fallback[id]; if (!f) return null;
    const name = FROM_LANDMARK[id], built = L && L.list && L.list.some(r => r.meta.name === name);
    const coming = !built && L && L.registry && L.registry.includes(name) && L.plan && L.plan(0, 0, Infinity).some(m => m.name === name);
    return coming ? { ...f, r: 0, waiting: true } : f;
  }
  // after each batch of landmarks: the prompts their modules give take their places in the list
  landmarkPrompts() {
    for (const id of Object.keys(FROM_LANDMARK)) {
      const i = this.fixed.findIndex(f => f.id === id); if (i < 0 || !this.fixed[i].waiting) continue;
      const now = this.fromLandmark(id); if (!now || now.waiting) continue;
      this.fixed[i] = now;
      if (id === 'altgeld-chimes') this.chimesPos = now.bell || [now.x, 30, now.z];
    }
  }
  nearestOnOutline(outer, x, z) {
    let best = outer[0], bd = 1e9;
    for (let i = 0; i < outer.length; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t));
      const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < bd) { bd = d; best = [px, pz]; }
    }
    // step 1.5 m outside the wall
    let cx = 0, cz = 0; for (const p of outer) { cx += p[0]; cz += p[1]; } cx /= outer.length; cz /= outer.length;
    const ox = best[0] - cx, oz = best[1] - cz, ol = Math.hypot(ox, oz) || 1;
    return [best[0] + ox / ol * 1.5, best[1] + oz / ol * 1.5];
  }
  load() { try { return JSON.parse(localStorage.getItem('uiuc.journal') || '{}'); } catch { return {}; } }
  save() { localStorage.setItem('uiuc.journal', JSON.stringify(this.state)); }
  quad(text) { if (!this.isDone('walk')) this.done('walk', 'Walked the Quad', text); this.walk.foel = this.walk.union = -1e9; }   // (said once: whoever goes to and fro there knows)
  done(id, title, text) {
    this.state.done = this.state.done || {};
    const first = !this.state.done[id];
    this.state.done[id] = true; this.save();
    bus.emit('journal', { id, first });
    const n = JOURNAL.filter(([j]) => this.isDone(j)).length;
    this.hud.toast(first ? `${title} <span class="dim" style="font-size:12px;letter-spacing:0">· ${n} of ${JOURNAL.length}</span>` : title, text, 6000, { ambient: true });
    if (first) { if (this.g.music) this.g.music.stinger(id === 'pinto' ? 'rare' : 'achieve'); else this.audio.success(); }
    this.hud.refreshJournal();
  }
  isDone(id) { return !!(this.state.done && this.state.done[id]); }
  journalHTML() {
    const n = JOURNAL.filter(([id]) => this.isDone(id)).length;
    const fed = (this.state.fed || []).filter(k => k !== 'pinto').length;
    return `<h3>Things to do</h3><div class="dim" style="font-size:12px;margin-bottom:8px">${n} of ${JOURNAL.length}${say(' · press J to close', '')}</div><ul>${JOURNAL.map(([id, t]) =>
      `<li class="${this.isDone(id) ? 'done' : ''}">${id === 'secret' && this.isDone(id) ? 'Found the secret of Altgeld' : t}${id === 'feed5' && !this.isDone(id) ? ` (${fed}/5)` : ''}${id === 'blocki' && !this.isDone(id) && this.g.collect ? ` (${this.g.collect.count()}/${this.g.collect.total})` : ''}${id === 'overheard' && !this.isDone(id) ? ` (${Math.min(20, this.state.heard || 0)}/20)` : ''}</li>`).join('')}</ul>
      ${this.state.ppBest ? `<div class="dim" style="font-size:12px;margin-top:8px">Best passing period: ${this.state.ppBest.toFixed(0)} s to spare</div>` : ''}`;
  }

  // ------------------------------------------------------------------ interaction
  candidates(P) {
    const out = [];
    if (this.g.indoors) {   // inside a building: only what's in here (doors, spots and people come from the interiors)
      for (const f of this.extra) { const c = f(P); if (c && c.indoor) out.push(c); }
      out.sort((a, b) => a.d - b.d); return out[0] || null;
    }
    const cn = this.g.gadgets && this.g.gadgets.cannon; if (cn && cn.busy) return cn.prompt(P);   // (in the cannon E is the way out of it, whoever stands beside it)
    const I = this.g.interiors; if (I && I.busy && !I.dawn) return null;   // (a door is opening: you are on your way in)
    for (const it of this.fixed) { const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < it.r) out.push({ ...it, d }); }
    const sq = this.squirrels.nearestFeedable(P.x, P.z);
    if (sq) out.push({ id: 'squirrel', sq, d: Math.hypot(sq.x - P.x, sq.z - P.z) - 0.5, label: `Offer a pecan to ${sq.pinto ? 'Pinto Bean' : sq.name}` });
    if (this.frisbee.state === 'ground' && Math.hypot(this.frisbee.pos.x - P.x, this.frisbee.pos.z - P.z) < 1.6) out.push({ id: 'frisbee', d: 0, label: 'Pick up the frisbee' });
    if (this.koi && Math.hypot(this.koiC[0] - P.x, this.koiC[1] - P.z) < 30) {
      // near the pond edge
      let dmin = 1e9; const pd = this.koi.pond; for (let i = 0; i < pd.length; i++) { const a = pd[i], b = pd[(i + 1) % pd.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((P.x - a[0]) * dx + (P.z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); dmin = Math.min(dmin, Math.hypot(P.x - a[0] - dx * t, P.z - a[1] - dz * t)); }
      if (dmin < 2.5) out.push({ id: 'koi', d: dmin, label: 'Feed the koi' });
    }
    const bk = this.bgrid.get(Math.floor(P.x / 20) + ',' + Math.floor(P.z / 20));
    if (bk) for (const [x, z] of bk) { const d = Math.hypot(x - P.x, z - P.z); if (d < 1.4) { out.push({ id: 'bench', x, z, d: d + 0.3, label: 'Sit on the bench' }); break; } }
    for (const f of this.extra) { const c = f(P); if (c) out.push(c); }
    if (!out.length && this.mainQuad && !this.g.player.sitting && !this.g.player.riding && !this.g.player.boarding && this.g.player.onGround && this.stillT > 1.2 && Collision.pip(P.x, P.z, this.mainQuad) && this.g.surface && this.g.surface.kind(P.x, P.z) === 'grass') out.push({ id: 'lawn', d: 9, label: 'Sit on the lawn and read for a while' });
    out.sort((a, b) => a.d - b.d);
    return out[0] || null;
  }
  interact(it) {
    const g = this.g, P = g.player;
    if (it.onInteract) { it.onInteract(it); return; }
    switch (it.id) {
      case 'squirrel': this.squirrels.feed(it.sq); break;
      case 'lincoln':
        this.luck = 300; P.boost = 1.12; this.audio.success();
        this.done('lincoln', "Lincoln's nose", 'You rub the shiny bronze nose like generations before you. Luck +1 for five minutes: a little faster, and rare squirrels like you more.');
        if (this.mainQuad && !this.squirrels.pinto.active) setTimeout(() => this.squirrels.spawnPinto(), 15000);
        break;
      case 'flame': this.squirrels.spawnHeart(it.x, it.z); this.squirrels.spawnHeart(it.x + 0.5, it.z); this.done('flame', 'Under the Eternal Flame', 'Legend says a couple who kiss under the Eternal Flame will stay together. Your secret is safe with the squirrels.'); break;
      case 'altgeld-chimes': this.openChimes(); break;
      case 'altgeld-secret':
        this.done('secret', 'The Altgeld rumour', "You push the basement door. Behind it: a humming freezer, a hand-lettered sign, and the faint smell of soft-serve. The secret Altgeld Dairy Queen was real all along. (Don't tell anyone.)");
        this.audio.chirp(); break;
      case 'alma-mater': this.openPhoto(it); break;
      case 'pp-start': this.startPassing(); break;
      case 'stadium-in': case 'stadium-out':
        g.sim.tp(it.to[0], it.to[1], it.id === 'stadium-in' ? Math.PI : 0);
        if (it.id === 'stadium-in') { this.hud.toast('Memorial Stadium', 'Grass under your feet and 60,000 empty seats. Imagine the Marching Illini at halftime.', undefined, { ambient: true }); this.state.stadium = true; this.save(); }
        break;
      case 'frisbee': this.frisbee.state = 'held'; this.frisbee.mesh.visible = false; break;
      case 'koi': this.koi.feed(P.pos.x + Math.sin(P.facing) * 2, P.pos.z - Math.cos(P.facing) * 2); this.audio.blip(500, 0.1, 'sine', 0.1); this.done('koi', 'Koi pond', 'The koi rush to the surface. Japan House is the quietest place on campus.'); break;
      case 'bench': case 'lawn':
        P.sitting = true; P.speed = 0;
        if (it.id === 'bench') { P.pos.x = it.x; P.pos.z = it.z; }
        if (this.mainQuad && Collision.pip(P.pos.x, P.pos.z, this.mainQuad)) this.done('quad', 'Quad time', 'Golden light, the chimes in the distance, squirrels everywhere. This is the Main Quad.');
        break;
    }
  }

  // ------------------------------------------------------------------ chimes
  openChimes() {
    const g = this.g; const prev = g.state; g.state = 'chimes';
    freeMouse();
    const d = document.createElement('div'); d.id = 'chimes'; d.className = 'panel';
    d.innerHTML = BELLS.map((f, i) => `<button data-i="${i}">${isTouch ? i + 1 : BELL_LABELS[i]}</button>`).join('') +
      `<div style="flex-basis:100%;height:0"></div><button class="wide" id="wm">Westminster Quarters</button><button class="wide" id="cl">Climb down${say(' (Esc)', '')}</button>
       <div style="flex-basis:100%;font-size:12px;opacity:.62;text-align:center;margin-top:6px">The Altgeld chimes ring at 12:50 every weekday. Know "Hail to the Orange"? Play it.</div>`;
    this.hud.root.appendChild(d);
    this.chimeUI = d;
    // camera: look up at the tower
    const cam = g.camera; const [bx, by, bz] = this.chimesPos;
    this.chimeCam = { pos: new THREE.Vector3(bx + (g.player.pos.x - bx) * 2.2, 2, bz + (g.player.pos.z - bz) * 2.2) };
    cam.position.copy(this.chimeCam.pos); cam.lookAt(bx, by * 0.8, bz);
    const ring = (i) => { this.ringBell(i); const b = d.querySelector(`[data-i="${i}"]`); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160); };
    d.querySelectorAll('[data-i]').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); ring(+b.dataset.i); }));
    d.querySelector('#wm').onclick = () => this.playWestminster();
    const close = () => { d.remove(); this.chimeUI = null; g.state = prev === 'chimes' ? 'play' : prev; removeEventListener('keydown', onKey); };
    d.querySelector('#cl').onclick = close;
    const onKey = (e) => { if (e.code === 'Escape') close(); const i = BELL_KEYS.indexOf(e.code); if (i >= 0 && !e.repeat) ring(i); };
    addEventListener('keydown', onKey);
    this.chimeNotes = 0;
  }
  ringBell(i, quiet = false) {
    const P = this.g.player.pos; const [bx, , bz] = this.chimesPos;
    const d = Math.hypot(P.x - bx, P.z - bz); const vol = this.chimeUI ? 0.5 : Math.max(0.03, 0.5 * Math.min(1, 60 / Math.max(d, 1)));
    this.audio.bell(BELLS[i], vol);
    if (!quiet && this.chimeUI && ++this.chimeNotes === 8) this.done('chimes', 'The Altgeld chimes', 'Your melody rolls out over the Main Quad. Somewhere a squirrel pauses mid-acorn to listen.');
  }
  playWestminster() {
    let t = 0;
    for (const phrase of WESTMINSTER) { for (const n of phrase) { setTimeout(() => this.ringBell(n, true), t * 1000); t += 0.75; } t += 0.6; }
    if (this.chimeUI) setTimeout(() => this.done('chimes', 'The Altgeld chimes', 'The Westminster Quarters roll out over the Main Quad.'), 2000);
  }

  // ------------------------------------------------------------------ photo at the Alma Mater
  openPhoto(it) {
    const g = this.g; const prev = g.state; g.state = 'photo';
    freeMouse();
    const P = g.player;
    P.pos.x = it.x; P.pos.z = it.z;
    const cam = g.camera;
    const c = it.cam || [it.x, 1.7, it.z + 6], l = it.look || [it.x, 2, it.z - 3];
    cam.position.set(...c); cam.lookAt(...l);
    P.facing = Math.atan2(c[0] - it.x, -(c[2] - it.z));
    P.obj.rotation.y = Math.PI - P.facing; P.obj.position.copy(P.pos);
    this.hud.root.classList.add('hidden');
    const bar = document.createElement('div'); bar.className = 'panel'; bar.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + var(--sab));transform:translateX(-50%);padding:10px 16px;z-index:30;display:flex;gap:14px;font-size:15px;pointer-events:auto';
    bar.innerHTML = `<button id="ph-toss">Toss caps</button><button id="ph-save">Save photo</button><button id="ph-done">Done</button>`;
    document.body.appendChild(bar);
    this.photoT = 0;
    const flash = () => { this.hud.flash.style.transition = 'none'; this.hud.flash.style.opacity = 0.9; requestAnimationFrame(() => { this.hud.flash.style.transition = 'opacity 0.6s'; this.hud.flash.style.opacity = 0; }); };
    bar.querySelector('#ph-toss').onclick = () => { this.caps.toss(it.x, it.z); this.audio.success(); };
    bar.querySelector('#ph-save').onclick = () => {
      g.post.render(0);
      // (on black: leaves drawn straight to the screen leave their edges a little see-through)
      const src = g.renderer.domElement, cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
      const c2 = cv.getContext('2d', { alpha: false }); c2.drawImage(src, 0, 0);
      const url = cv.toDataURL('image/png');
      const a = document.createElement('a'); a.href = url; a.download = 'uiuc-simulator-alma-mater.png'; a.click(); flash();
    };
    bar.querySelector('#ph-done').onclick = () => close();
    const close = () => { bar.remove(); this.hud.root.classList.remove('hidden'); g.state = prev === 'photo' ? 'play' : prev; removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.code === 'Escape') close(); };
    addEventListener('keydown', onKey);
    flash(); setTimeout(() => this.caps.toss(it.x, it.z), 400);
    this.done('alma', 'Alma Mater', '"To thy happy children of the future, those of the past send greetings." Congratulations, graduate.');
  }

  // ------------------------------------------------------------------ passing period
  startPassing() {
    if (this.pp) return;
    this.pp = { t: 180, hits: 0 }; // 10 in-game minutes = 180 real seconds
    this.ppEndMarker.visible = true; this.ppMarker.visible = false;
    this.traffic.boost = 1; if (this.g.fun) this.g.fun.track();
    this.hud.toast('Passing period', 'Ten minutes to get from the Engineering Quad to the South Quad. Sprint (Shift), ride your bike (B), and watch for bikes and buses.', 6000);
    this.audio.bell(BELLS[7], 0.3);
  }
  // (what the compass and the goal line point at meanwhile: fun.goal())
  classGoal() { return this.pp ? { label: 'Get to class on the South Quad', x: this.ppEnd[0], z: this.ppEnd[1] } : null; }
  updatePassing(dt) {
    if (!this.pp) return;
    const P = this.g.player.pos;
    this.pp.t -= dt;
    const d = Math.hypot(P.x - this.ppEnd[0], P.z - this.ppEnd[1]);
    const gameSec = Math.max(0, this.pp.t) / 180 * 600; const mm = Math.floor(gameSec / 60), ss = Math.floor(gameSec % 60);
    this.hud.setStatus(`<div class="big">${mm}:${String(ss).padStart(2, '0')}</div><div class="dim">to the South Quad · ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}</div>`);
    if (d < 6) {
      const spare = gameSec;
      this.done('passing', 'Made it to class!', `You slid into your seat with ${mm}:${String(ss).padStart(2, '0')} to spare${this.pp.hits ? ` (and ${this.pp.hits} near-misses)` : ''}.`);
      if (!this.state.ppBest || spare > this.state.ppBest) { this.state.ppBest = spare; this.save(); }
      this.endPassing();
    } else if (this.pp.t <= 0) {
      this.hud.toast('Late again', 'The doors closed. Try again from the Engineering Quad, or take your bike.', 6000);
      this.g.music && this.g.music.stinger('fail');
      this.endPassing();
    }
  }
  endPassing() { this.pp = null; this.hud.setStatus(''); this.ppEndMarker.visible = false; this.ppMarker.visible = true; this.traffic.boost = 0; }
  hitBy(kind, a) {
    if (this.cooldown > 0) return;
    const P = this.g.player; this.cooldown = 2.5;
    P.stun = 0.9; P.speed = 0;
    const ang = Math.atan2(P.pos.x - a.x, P.pos.z - a.z); const [x, z] = this.g.collision.resolve(P.pos.x + Math.sin(ang) * 1.2, P.pos.z + Math.cos(ang) * 1.2, 0.35);
    P.pos.x = x; P.pos.z = z;
    this.audio.thud();
    const msg = P.riding
      ? (kind === 'bike' ? 'You clip another cyclist. "Sorry! On your left!"' : kind === 'bus' ? 'The bus driver leans on the horn. Give buses room!' : 'A car screeches to a stop. Eyes up on the road!')
      : kind === 'bike' ? 'A cyclist clips you. "On your left!" (a bit late)' : kind === 'bus' ? 'The bus driver leans on the horn. Look both ways on Green Street!' : 'A car screeches to a stop. Use the crosswalks!';
    if (!(this.g.fun && this.g.fun.had)) this.hud.toast('Watch out', msg, 3500);   // (in a game the bump says it: kept words would all come out over the result)
    if (this.pp) { this.pp.t -= 10; this.pp.hits++; }
  }

  // ------------------------------------------------------------------ wind tunnels
  windForce(dt) {
    if (!this.windOn) { if (this.gust.on) { this.gust.on = 0; this.audio.wind(0); } return null; }
    const G = this.gust; G.t -= dt;
    if (G.t <= 0) { if (G.on) { G.on = 0; G.t = 5 + Math.random() * 8; } else { G.on = 1; G.t = 2 + Math.random() * 3; } }
    const P = this.g.player.pos, C = this.g.collision;
    // tunnel factor: buildings close on both sides perpendicular to the wind
    const px = -G.dir.y, pz = G.dir.x; let tunnel = 1;
    let l = false, r = false; for (const s of [6, 12, 18]) { if (C.inside(P.x + px * s, P.z + pz * s)) l = true; if (C.inside(P.x - px * s, P.z - pz * s)) r = true; }
    if (l && r) tunnel = 2.4;
    const target = G.on ? 2.2 * tunnel : 0.3;
    G.str += (target - G.str) * Math.min(1, dt * 1.5);
    this.audio.wind(Math.min(1, G.str / 4));
    if (G.on && tunnel > 2 && this.g.player.speed > 1 && !this.isDone('wind')) {
      const into = Math.sin(this.g.player.facing) * G.dir.x - Math.cos(this.g.player.facing) * G.dir.y < -0.3;
      if (into) this.done('wind', 'Wind tunnel', 'You lean into a gust howling between the buildings, the classic Illinois winter walk to class.');
    }
    return { x: G.dir.x * G.str, z: G.dir.y * G.str };
  }

  // ------------------------------------------------------------------ places
  onPlace(p) {
    const now = this.g.t;
    if (p.name === 'Illini Union') { if (now - this.walk.foel < 420) this.quad('Foellinger to the Union, the classic walk. The whole quad, end to end.'); this.walk.union = now; }
    if (p.name === 'Foellinger Auditorium') { if (now - this.walk.union < 420) this.quad('Union to Foellinger, the classic walk down the Main Quad.'); this.walk.foel = now; }
    if (p.name === 'Memorial Stadium') { this.state.stadium = true; this.save(); }
    if (p.name === 'State Farm Center') { this.state.sfc = true; this.save(); }
    if (this.state.stadium && this.state.sfc && !this.isDone('gameday')) this.done('gameday', 'Game day', 'Memorial Stadium and State Farm Center: Illini country. (Full game days are coming in a later version.)');
    if (p.name === 'Main Quad' && (this.luck > 0 || (this.state.fed || []).length >= 3)) setTimeout(() => this.squirrels.spawnPinto(), 6000);
    if (p.name === 'Morrow Plots') this.hud.toast('Morrow Plots', 'The oldest experimental cornfield in the United States (1876). Look, but please stay out of the rows.', undefined, { ambient: true });
  }

  // ------------------------------------------------------------------ per frame
  update(dt) {
    const g = this.g; if (g.state === 'title') { this.traffic.update(dt); return; }
    this.cooldown = Math.max(0, this.cooldown - dt);
    // a switch left off on this device is easy to forget (it is remembered): say so once, a few seconds in
    if (!this.soundNote && g.state === 'play') {
      this.soundNote = true;
      const a = this.audio, m = g.music, vol0 = m && m.volume <= 0;
      const msg = a.muted ? 'Sound is switched off on this device. Turn it back on in Menu > Settings > Sound.'
        : m && (m.off || vol0) ? 'Music is switched off on this device (the effects still play). Turn it back on in Menu > Settings > Music.' : null;
      if (msg) setTimeout(() => this.hud.toast(a.muted ? 'Sound off' : 'Music off', msg, 6000, { ambient: true }), 4000);
    }
    const P = g.player;
    this.squirrels.update(dt);
    this.traffic.update(dt);
    // the koi swim only while someone could see them (each fish tests the pond outline twice a frame)
    if (this.koi && (!this.koiC || Math.abs(g.camera.position.x - this.koiC[0]) + Math.abs(g.camera.position.z - this.koiC[1]) < 300)) this.koi.update(dt, g.t);
    this.caps.update(dt);
    if (this.flame) this.flame.flame.material.emissiveIntensity = 0.25 + 0.15 * Math.sin(g.t * 3) + g.env.state.night * 1.5;
    if (this.luck > 0) { this.luck -= dt; if (this.luck <= 0) { P.boost = 1; this.hud.toast('Luck', "Lincoln's luck has worn off.", undefined, { ambient: true }); } }
    if (this.pp) this.updatePassing(dt);
    // the Altgeld chimes ring at 12:50 (when the clock is running)
    const hr = g.env.hour;
    if (this.lastHour !== undefined && this.lastHour < 12.8333 && hr >= 12.8333 && hr - this.lastHour < 0.1) {   // (not when you set the clock past it)
      this.playWestminster();
      this.hud.toast('12:50', 'The Altgeld chimes ring out across the Main Quad.', undefined, { ambient: true });
    }
    this.lastHour = hr;
    if (this.ppMarker) this.ppMarker.rotation.y += dt * 0.5;
    const landed = this.frisbee.update(dt);
    if (landed) { this.squirrels.scare(landed.x, landed.z, 5); if (this.mainQuad && Collision.pip(landed.x, landed.z, this.mainQuad)) this.done('quad', 'Frisbee on the Quad', 'A perfect throw across the Main Quad lawn.'); }
    if (this.chimeUI && this.chimeCam) { g.camera.position.copy(this.chimeCam.pos); g.camera.lookAt(this.chimesPos[0], this.chimesPos[1] * 0.8, this.chimesPos[2]); }
    if (g.state === 'photo') { P.char.pose(0, 0, g.t); P.char.arms.forEach(a => { a.sh.rotation.x = -2.6; a.sh.rotation.z = a.s * 0.4; a.el.rotation.x = -0.2; }); }
    if (g.state !== 'play') { this.hud.setPrompt(''); return; }
    // Morrow Plots: stepping into the corn
    if (this.corn) {
      const inside = P.pos.y < 1.5 && Collision.pip(P.pos.x, P.pos.z, this.corn.poly); // flying over is fine
      if (inside && !this.inMorrow) {
        this.state.morrowSteps = (this.state.morrowSteps || 0) + 1; this.save();
        this.hud.toast('Off the plots!', this.state.morrowSteps > 2 ? `That's ${this.state.morrowSteps} times in the Morrow Plots. The agronomists have your description.` : "You're trampling 150 years of soil science! Back onto the path.", 4000);
        this.audio.thud();
      }
      if (!inside && !this.isDone('morrow')) {
        let dmin = 1e9; const pd = this.corn.poly; for (let i = 0; i < pd.length; i++) { const a = pd[i], b = pd[(i + 1) % pd.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((P.pos.x - a[0]) * dx + (P.pos.z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); dmin = Math.min(dmin, Math.hypot(P.pos.x - a[0] - dx * t, P.pos.z - a[1] - dz * t)); }
        if (dmin < 3 && !this.state.morrowSteps) this.done('morrow', 'Morrow Plots', 'Corn has grown here every year since 1876. You admired it from the path, as one should.');
      }
      this.inMorrow = inside;
    }
    // inputs
    this.stillT = P.speed < 0.3 ? (this.stillT || 0) + dt : 0;
    const it = (P.boarding && P.pos.y > 1.6) || (g.spawns && g.spawns.going) || g.arriving ? null : this.candidates(P.pos); // nothing to interact with up in the air, on the way somewhere, or under "Getting ready…" (no game may start behind it)
    this.prompt = it;
    this.hud.setPrompt(it ? it.label : '');
    if (g.input.wasPressed('KeyE') && it) { if (P.boarding) P.setBoard(false, true); this.interact(it); } // step off the board first
    if (g.input.wasPressed('KeyV') && this.pp && !P.boarding) this.hud.toast('No hoverboards', 'Not during the passing period: run or take your bike!', 2600);
    else if (g.input.wasPressed('KeyV')) {
      const r = P.setBoard(!P.boarding);
      // switching itself shows on the travel dock (src/travel.js), which also teaches the board's controls
      const T = { landing: ['Coming down', 'Bringing the board down so you can step off.'], roof: ['Rooftop', 'Nothing to stand on right here. Move in from the edge.'] }[r];
      if (T) this.hud.toast(T[0], T[1], r === 'on' ? 3600 : 2200);
    }
    if (g.input.wasPressed('KeyB')) {
      if (P.boarding) {
        if (P.setBike(true)) { /* shown on the travel dock */ }
        else if (P.landTo === 'bike') this.hud.toast('Coming down', 'Landing first, then onto the bike.', 2200);
        else this.hud.toast('Rooftop', 'Nothing to stand on right here. Move in from the edge.', 2200);
      } else P.setBike(!P.riding);
    }
    if (P.notice) { this.hud.toast(P.notice[0], P.notice[1], 2200); P.notice = null; }
    if (g.input.wasPressed('KeyF') && (this.frisbee.state === 'held' || this.frisbee.state === 'rally') && !P.riding && !P.boarding && !(g.toys && g.toys.disc.throw())) { this.frisbee.throw(P.pos, g.rig.yaw, g.rig.pitch); }
  }
}
