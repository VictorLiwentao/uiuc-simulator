// All on-screen UI: title menu, settings, character editor, place banners, minimap, full map, prompts, toasts, journal.
import * as THREE from 'three';
import { MODES as WX_MODES } from './weather.js';
import { escapeHTML } from './multiplayer.js';
import { isTouch } from './config.js';
import { LOOKS, saveLook } from './player.js';
import { ring } from './data.js';
import { Collision } from './collision.js';

const CSS = `
#hud { position: fixed; inset: 0; pointer-events: none; z-index: 20; font-family: var(--font); color: var(--ink); }
#hud .panel { pointer-events: auto; }
#banner { position: absolute; top: calc(12vh + var(--sat)); left: 0; right: 0; text-align: center; opacity: 0; transition: opacity 1.2s ease; }
#banner .bt { font-size: clamp(30px, 4.6vw, 56px); letter-spacing: 0.03em; text-shadow: 0 2px 24px rgba(0,0,0,0.55); }
#banner .bs { font-size: 13px; letter-spacing: 0.4em; text-transform: uppercase; opacity: 0.62; margin-top: 6px; text-shadow: 0 1px 10px rgba(0,0,0,0.6); }
#banner .br { width: 220px; margin: 12px auto 0; }
#mini { position: absolute; left: calc(16px + var(--sal)); bottom: calc(16px + var(--sab)); width: 176px; text-align: center; }
#mini canvas { width: 176px; height: 176px; border-radius: 50%; border: 1px solid rgba(201,163,92,0.7); box-shadow: 0 6px 30px rgba(0,0,0,0.4); display: block; }
#mini .loc { margin-top: 8px; font-size: 14px; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
#mini .peers { font-size: 12px; color: #ffb27a; text-shadow: 0 1px 8px rgba(0,0,0,0.8); }
#c-name { font: inherit; font-size: 15px; color: #f4ead8; background: rgba(244,234,216,0.08); border: 1px solid rgba(201,163,92,0.6); border-radius: 6px; padding: 5px 9px; width: 190px; }
#mini .clock { font-size: 12px; opacity: 0.62; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
#prompt { position: absolute; left: 50%; bottom: calc(18vh + var(--sab)); transform: translateX(-50%); padding: 10px 18px; font-size: 17px; opacity: 0; transition: opacity 0.25s; white-space: nowrap; }
#prompt.on { opacity: 1; }
#prompt kbd { font-family: var(--font); border: 1px solid rgba(244,234,216,0.6); border-radius: 3px; padding: 0 7px; margin-right: 8px; }
.modal kbd { font-family: var(--font); font-size: 14px; border: 1px solid rgba(244,234,216,0.5); border-radius: 3px; padding: 1px 8px; }
#toasts { position: absolute; right: calc(16px + var(--sar)); top: calc(52px + var(--sat)); display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
.toast { padding: 10px 16px; font-size: 15px; max-width: 320px; animation: tin 0.4s ease; }
.toast .tt { font-size: 11px; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.62; margin-bottom: 3px; }
@keyframes tin { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
#status { position: absolute; left: 50%; top: calc(84px + var(--sat)); transform: translateX(-50%); font-size: 15px; text-align: center; text-shadow: 0 1px 10px rgba(0,0,0,0.7); }
#status .big { font-size: 34px; letter-spacing: 0.04em; }
#hint { position: absolute; right: calc(16px + var(--sar)); bottom: calc(30px + var(--sab)); max-width: 46vw; font-size: 12px; opacity: 0.62; transition: opacity 1.5s; text-align: right; line-height: 1.6; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
.modal { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; z-index: 50; pointer-events: auto; background: rgba(8,14,28,0.35); }
.modal .panel { padding: 26px 30px; width: min(520px, 92vw); max-height: 86vh; overflow: auto; }
.modal .panel.wide { width: min(860px, 94vw); }
.spots { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; margin-top: 14px; }
.spot { text-align: left; padding: 10px 12px; border: 1px solid rgba(244,234,216,0.18); border-radius: 4px; background: rgba(244,234,216,0.04); transition: background 0.15s, border-color 0.15s; }
.spot:hover, .spot:focus-visible { background: rgba(201,163,92,0.16); border-color: rgba(201,163,92,0.7); outline: none; }
.spot b { display: block; font-weight: 400; font-size: 17px; color: #f4ead8; }
.spot span { display: block; font-size: 13px; opacity: 0.62; margin-top: 2px; }
.spot.hi { border-color: rgba(255,95,5,0.6); }
#fullmap canvas { cursor: pointer; }
.modal h2 { margin: 0; font-weight: 400; font-size: 28px; letter-spacing: 0.03em; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 12px 0; font-size: 16px; }
.row .opts { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.chip { padding: 4px 11px; border: 1px solid rgba(244,234,216,0.3); border-radius: 2px; font-size: 14px; opacity: 0.62; }
.chip.on { opacity: 1; border-color: var(--gold); }
.sw { width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(244,234,216,0.35); }
.sw.on { outline: 2px solid var(--gold); outline-offset: 2px; }
input[type=range] { accent-color: #c9a35c; width: 180px; }
.close { margin-top: 14px; font-size: 18px; opacity: 0.8; letter-spacing: 0.06em; }
.close:hover { opacity: 1; }
#flylabel { position: fixed; left: 0; right: 0; bottom: calc(70px + var(--sab)); text-align: center; z-index: 41; font-size: 14px; letter-spacing: 0.35em; text-transform: uppercase; opacity: 0; transition: opacity 0.8s; pointer-events: none; text-shadow: 0 1px 10px rgba(0,0,0,0.6); }
#fullmap { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(8,14,28,0.55); pointer-events: auto; }
#fullmap canvas { max-width: 94vw; max-height: 86vh; border: 1px solid rgba(201,163,92,0.6); box-shadow: 0 10px 50px rgba(0,0,0,0.5); }
#fullmap .cap { position: absolute; top: calc(14px + var(--sat)); left: 0; right: 0; text-align: center; font-size: 13px; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.62; }
#journal { position: absolute; right: calc(16px + var(--sar)); top: 50%; transform: translateY(-50%); width: 270px; padding: 16px 18px; font-size: 14px; }
#journal h3 { margin: 0 0 6px; font-weight: 400; font-size: 18px; letter-spacing: 0.04em; }
#journal li { list-style: none; margin: 6px 0; opacity: 0.62; } #journal li.done { opacity: 1; }
#journal li.done::before { content: '✓ '; color: var(--gold); } #journal li:not(.done)::before { content: '○ '; }
#journal ul { padding: 0; margin: 0; }
#chimes { position: absolute; left: 50%; bottom: calc(26vh + var(--sab)); transform: translateX(-50%); padding: 14px 16px; display: flex; gap: 6px; pointer-events: auto; flex-wrap: wrap; justify-content: center; max-width: 94vw; }
#chimes button { width: 38px; height: 58px; border: 1px solid rgba(201,163,92,0.6); border-radius: 2px 2px 12px 12px; font-size: 13px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 6px; background: linear-gradient(180deg, rgba(201,163,92,0.25), rgba(201,163,92,0.05)); }
#chimes button.hit { background: rgba(201,163,92,0.6); }
#chimes .wide { width: auto; height: 40px; padding: 0 12px; border-radius: 2px; align-items: center; padding-bottom: 0; }
#photo-flash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 60; transition: opacity 0.6s; }
#touch #stick-zone { position: fixed; left: 0; bottom: 0; width: 45vw; height: 60vh; pointer-events: auto; z-index: 15; }
#touch #look-zone { position: fixed; right: 0; top: 0; width: 55vw; height: 100vh; pointer-events: auto; z-index: 14; }
#touch #stick { position: fixed; width: 140px; height: 140px; border-radius: 50%; border: 1px solid rgba(244,234,216,0.4); background: rgba(13,26,48,0.25); z-index: 16; pointer-events: none; }
#touch #stick-knob { position: absolute; left: 45px; top: 45px; width: 50px; height: 50px; border-radius: 50%; background: rgba(244,234,216,0.5); }
#tbtns { position: fixed; right: calc(14px + var(--sar)); bottom: calc(14px + var(--sab)); display: grid; grid-template-columns: repeat(3, 60px); gap: 10px; z-index: 17; }
#tbtns .tb { width: 60px; height: 60px; border-radius: 50%; background: rgba(13,26,48,0.55); border: 1px solid rgba(201,163,92,0.6); font-size: 13px; pointer-events: auto; }
#tbtns .tb.big { grid-row: span 1; font-size: 22px; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #mini { top: calc(12px + var(--sat)); bottom: auto; width: 112px; }
  #mini canvas { width: 112px; height: 112px; }
  #mini .loc { font-size: 12px; } #mini .clock { font-size: 11px; }
  #prompt { bottom: calc(190px + var(--sab)); font-size: 15px; white-space: normal; max-width: 88vw; text-align: center; }
  #toasts { top: auto; bottom: calc(260px + var(--sab)); right: 10px; left: 10px; align-items: stretch; }
  .toast { max-width: none; font-size: 14px; }
  #journal { right: 10px; left: 10px; width: auto; top: calc(160px + var(--sat)); transform: none; max-height: 50vh; overflow: auto; }
  #banner { top: calc(205px + var(--sat)); } #banner .bt { font-size: 26px; } #banner .bs { font-size: 11px; letter-spacing: 0.25em; } #banner .br { width: 140px; margin-top: 8px; }
  #hint { display: none; }
  #lockhint { top: 36%; width: 80vw; text-align: center; font-size: 13px; }
}
#lockhint { position: absolute; left: 50%; top: 36%; transform: translateX(-50%); font-size: 14px; letter-spacing: 0.04em; opacity: 0; transition: opacity 0.5s; text-shadow: 0 1px 10px rgba(0,0,0,0.9); pointer-events: none; }
#menubtn { position: absolute; right: calc(16px + var(--sar)); top: calc(16px + var(--sat)); pointer-events: auto; font-size: 13px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.7; padding: 6px 10px; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
`;

export class HUD {
  constructor(game) {
    this.g = game;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const root = this.root = document.createElement('div'); root.id = 'hud'; root.className = 'hidden';
    root.innerHTML = `
      <div id="banner"><div class="bt"></div><div class="rule br"></div><div class="bs"></div></div>
      <div id="status"></div>
      <div id="mini"><canvas width="352" height="352"></canvas><div class="loc"></div><div class="clock"></div><div class="peers"></div></div>
      <div id="prompt" class="panel"></div>
      <div id="toasts"></div>
      <div id="hint">${isTouch ? '' : 'WASD walk · Shift run · Space jump (bell on bike) · E interact · B bike<br>F frisbee · H wave · T next goal · M map · J journal · Esc menu'}</div>
      <div id="lockhint">Click to look around with the mouse · Esc to free it</div>
      <button id="menubtn">Menu</button>`;
    document.body.appendChild(root);
    this.flyLabel = document.createElement('div'); this.flyLabel.id = 'flylabel'; document.body.appendChild(this.flyLabel);
    this.flash = document.createElement('div'); this.flash.id = 'photo-flash'; document.body.appendChild(this.flash);
    this.$ = (s) => root.querySelector(s);
    this.$('#menubtn').addEventListener('click', () => this.openPause());
    this.buildPlaces();
    this.buildMinimap();
    this.placeTimer = 0; this.curPlace = null; this.bannerTimer = 0; this.seen = new Set();
    this.promptText = '';
    document.getElementById('btn-play').addEventListener('click', () => this.startPlay());
    document.getElementById('btn-where').addEventListener('click', () => this.g.spawns.openPicker('Where to start', (s) => this.startPlay(s)));
    document.getElementById('btn-continue').addEventListener('click', () => { const l = this.g.spawns.last(); this.startPlay(l); });
    document.getElementById('btn-custom').addEventListener('click', () => this.openCustomize());
    document.getElementById('btn-settings').addEventListener('click', () => this.openSettings());
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.g.state === 'play') { if (this.full) this.toggleMap(); else this.openPause(); }
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.g.state === 'play' && !this.modalOpen && !isTouch) { /* stays in play; click to re-lock */ }
    });
    if (game.input.touchRoot) game.input.showTouch(false);
    // a soft tick on every button
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) game.activities && game.activities.audio.tick(); }, true);
  }

  // ---------------------------------------------------------------- menus
  showMenu() {
    const last = this.g.spawns && this.g.spawns.last(), bc = document.getElementById('btn-continue');
    if (last) { bc.textContent = last.name ? `Continue near ${last.name}` : 'Continue where you left off'; bc.classList.remove('hidden'); }
    document.getElementById('loadwrap').classList.add('hidden');
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('curtain').classList.add('live');
  }
  startPlay(spawn) {
    if (spawn) this.g.sim.tp(spawn.x, spawn.z, spawn.yaw);
    const c = document.getElementById('curtain'); c.classList.add('gone');
    this.flyLabel.style.opacity = 0;
    this.root.classList.remove('hidden'); document.body.classList.add('playing');
    this.g.state = 'play';
    this.g.input.enabled = true;
    if (this.g.input.touchRoot) this.g.input.showTouch(true);
    if (!isTouch) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
    const p = this.g.player, r = this.g.rig;
    r.yaw = p.facing; r.cur = r.targetDist;
    this.g.trees.update(p.pos, true);
    this.placeTimer = 0;
    this.g.mp && this.g.mp.join();
    this.g.music && this.g.music.stinger('start');
    if (!this.welcomed) { this.welcomed = true; setTimeout(() => this.toast('Welcome to campus', 'The squirrels are watching. Press J for things to do.'), 1500); }
  }
  setFlyLabel(name, u) {
    this.flyLabel.textContent = name;
    this.flyLabel.style.opacity = u > 0.08 && u < 0.9 ? 0.62 : 0;
  }
  modal(html, onClose) {
    if (document.pointerLockElement) document.exitPointerLock();
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="panel">${html}<div class="rule"></div><button class="close">Done</button></div>`;
    document.body.appendChild(m);
    this.modalOpen = true;
    const close = () => { m.remove(); this.modalOpen = false; onClose && onClose(); };
    m.querySelector('.close').addEventListener('click', close);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) close(); });
    const esc = (e) => { if (e.code === 'Escape') { removeEventListener('keydown', esc); close(); } };
    setTimeout(() => addEventListener('keydown', esc), 50);
    return m;
  }
  openPause() {
    const prev = this.g.state; this.g.state = 'paused';
    const m = this.modal(`<h2>Paused</h2><div class="rule"></div>
      <div class="row"><button class="chip on" id="p-resume">Resume walking</button></div>
      <div class="row"><button class="chip" id="p-custom">Dress for class</button></div>
      <div class="row"><button class="chip" id="p-settings">Settings</button></div>
      <div class="row"><button class="chip" id="p-keys">Controls</button></div>
      <div class="row"><button class="chip" id="p-spawn">Travel somewhere else</button></div>`, () => { if (this.g.state === 'paused') this.g.state = prev === 'paused' ? 'play' : prev; });
    m.querySelector('#p-resume').onclick = () => m.querySelector('.close').click();
    m.querySelector('#p-custom').onclick = () => { m.querySelector('.close').click(); this.openCustomize(); };
    m.querySelector('#p-settings').onclick = () => { m.querySelector('.close').click(); this.openSettings(); };
    m.querySelector('#p-keys').onclick = () => { m.querySelector('.close').click(); this.openControls(); };
    m.querySelector('#p-spawn').onclick = () => { m.querySelector('.close').click(); this.g.spawns.openPicker('Travel to', (s) => this.g.spawns.travel(s)); };
  }
  openControls() {
    const g = this.g, prevState = g.state; if (g.state === 'play') g.state = 'paused';
    const K = isTouch
      ? [['Left thumb', 'Walk (push past the rim to run)'], ['Drag right side', 'Look around'], ['Pinch', 'Zoom the camera'], ['E', 'Interact'], ['Jump', 'Jump (bell on the bike)'], ['Bike', 'Get on or off the bike'], ['Throw', 'Throw the frisbee'], ['Wave', 'Wave to other players'], ['Map', 'Campus map (tap a place to travel)']]
      : [['W A S D', 'Walk'], ['Shift', 'Run (faster on the bike)'], ['Mouse', 'Look (click to capture, or drag)'], ['Wheel', 'Zoom the camera'], ['Space', 'Jump · bell on the bike'], ['E', 'Interact'], ['B', 'Get on or off the bike'], ['F', 'Throw the frisbee'], ['H', 'Wave'], ['T', 'Next goal on the compass'], ['M', 'Campus map (click a place to travel)'], ['J', 'Journal'], ['Esc', 'Menu']];
    this.modal(`<h2>Controls</h2><div class="rule"></div>${K.map(([k, v]) => `<div class="row" style="margin:8px 0"><kbd style="min-width:96px;text-align:center">${k}</kbd><span style="flex:1;text-align:right;opacity:0.85">${v}</span></div>`).join('')}`,
      () => { if (g.state === 'paused') g.state = prevState === 'paused' ? 'play' : prevState; });
  }
  openSettings() {
    const g = this.g, env = g.env, q = localStorage.getItem('uiuc.quality') || 'auto';
    const prevState = g.state; if (g.state === 'play') g.state = 'paused';
    const chips = (id, opts, cur) => `<div class="opts" id="${id}">${opts.map(([v, l]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
    const m = this.modal(`<h2>Settings</h2><div class="rule"></div>
      <div class="row">Quality ${chips('s-q', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], q)}</div>
      <div class="row">Time of day <input type="range" id="s-time" min="5" max="22" step="0.05" value="${env.hour}"></div>
      ${g.post && g.post.available ? `<div class="row"><span>Bloom and colour grading</span>${chips('s-fx', [[1, 'On'], [0, 'Off']], g.post.enabled ? 1 : 0)}</div>` : ''}
      <div class="row"><span>Clock</span>${chips('s-clock', [['golden', 'Golden hour'], ['pass', 'Let it pass'], ['real', 'Champaign now']], env.clockMode())}</div>
      <div class="row"><span>Weather</span>${chips('s-wx', WX_MODES, g.weather.mode)}</div>
      <div class="row"><span>Winter wind</span>${chips('s-wind', [[1, 'On'], [0, 'Off']], g.activities.windOn ? 1 : 0)}</div>
      <div class="row"><span>See other players</span>${chips('s-mp', [[1, 'On'], [0, 'Off']], g.mp.enabled ? 1 : 0)}</div>
      <div class="row dim" style="font-size:13px">Players connect directly to each other (peer-to-peer), so other players can see your IP address. Turn this off to walk alone.</div>
      <div class="row">Look sensitivity <input type="range" id="s-sens" min="0.3" max="2.5" step="0.05" value="${g.input.sens}"></div>
      <div class="row"><span>Invert look</span>${chips('s-inv', [[0, 'Off'], [1, 'On']], g.input.invert ? 1 : 0)}</div>
      <div class="row">Music <input type="range" id="s-music" min="0" max="1" step="0.05" value="${g.music.volume}"></div>
      <div class="row">Sound effects <input type="range" id="s-vol" min="0" max="1" step="0.05" value="${g.activities.audio.volume}"></div>
      <div class="row"><span>Camera follows you</span>${chips('s-follow', [[1, 'On'], [0, 'Off']], g.rig.follow ? 1 : 0)}</div>
      <div class="row dim" style="font-size:13px">Map data © OpenStreetMap contributors (ODbL). Live weather by Open-Meteo.com (CC BY 4.0). Unofficial fan project; not affiliated with the University of Illinois.</div>`,
      () => { if (g.state === 'paused') g.state = prevState === 'paused' ? 'play' : prevState; });
    const bindChips = (id, fn) => m.querySelectorAll(`#${id} .chip`).forEach(b => b.onclick = () => { m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.v); });
    bindChips('s-q', (v) => { localStorage.setItem('uiuc.quality', v); this.toast('Quality', 'Reload the page to apply.'); });
    const setChip = (id, v) => m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.toggle('on', x.dataset.v === v));
    bindChips('s-clock', (v) => { env.setClock(v); localStorage.setItem('uiuc.clock', v); m.querySelector('#s-time').value = env.hour; });
    bindChips('s-wx', (v) => {
      g.weather.set(v);
      // live weather looks wrong at a made-up hour: show Champaign's real time with it
      if (v === 'live' && !env.real) { env.setClock('real'); localStorage.setItem('uiuc.clock', 'real'); setChip('s-clock', 'real'); m.querySelector('#s-time').value = env.hour; }
    });
    bindChips('s-wind', (v) => { g.activities.windOn = v === '1'; });
    bindChips('s-mp', (v) => g.mp.setEnabled(v === '1'));
    bindChips('s-inv', (v) => { g.input.invert = v === '1'; localStorage.setItem('uiuc.invert', v); });
    m.querySelector('#s-time').oninput = (e) => {
      if (env.real) { env.setClock('pass'); localStorage.setItem('uiuc.clock', 'pass'); setChip('s-clock', 'pass'); }
      env.setHour(+e.target.value);
    };
    m.querySelector('#s-sens').oninput = (e) => { g.input.sens = +e.target.value; localStorage.setItem('uiuc.sens', e.target.value); };
    m.querySelector('#s-vol').oninput = (e) => { g.activities.audio.setVolume(+e.target.value); };
    m.querySelector('#s-music').oninput = (e) => { g.music.setVolume(+e.target.value); };
    if (g.post && g.post.available) bindChips('s-fx', (v) => g.post.setEnabled(v === '1'));
    bindChips('s-follow', (v) => { g.rig.follow = v === '1'; localStorage.setItem('uiuc.follow', v); });
  }
  openCustomize() {
    const g = this.g, ch = g.player.char, L = { ...ch.look };
    const prevState = g.state; g.state = 'custom';
    const curtain = document.getElementById('curtain'); const wasTitle = !curtain.classList.contains('gone');
    if (wasTitle) curtain.style.opacity = 0;
    this.custT = 0;
    const sw = (key) => `<div class="opts" data-key="${key}">${LOOKS[key].map((c, i) => `<button class="sw ${L[key] === i ? 'on' : ''}" style="background:${c}" data-i="${i}"></button>`).join('')}</div>`;
    const ch2 = (key, names) => `<div class="opts" data-key="${key}">${names.map((n, i) => `<button class="chip ${L[key] === i ? 'on' : ''}" data-i="${i}">${n}</button>`).join('')}</div>`;
    const m = this.modal(`<h2>Dress for class</h2><div class="rule"></div>
      <div class="row">Name <input id="c-name" maxlength="18" autocomplete="off" spellcheck="false" value="${escapeHTML(g.mp.name)}"></div>
      <div class="row">Skin ${sw('skin')}</div>
      <div class="row">Hair ${sw('hair')}</div>
      <div class="row">Hair style ${ch2('hairStyle', ['Short', 'Long', 'Bun', 'Cap'])}</div>
      <div class="row">Top ${ch2('style', ['Hoodie', 'Tee', 'Blazer'])}</div>
      <div class="row">Colour ${sw('top')}</div>
      <div class="row">Trousers ${sw('bottom')}</div>
      <div class="row">Backpack <div class="opts" data-key="backpack"><button class="chip ${L.backpack ? 'on' : ''}" data-i="1">On</button><button class="chip ${!L.backpack ? 'on' : ''}" data-i="0">Off</button></div></div>`,
      () => { g.state = prevState === 'custom' ? 'title' : prevState; if (wasTitle) curtain.style.opacity = ''; saveLook(ch.look); g.mp.setName(m.querySelector('#c-name').value); g.mp.profileChanged(); });
    m.style.justifyContent = 'flex-end'; m.style.background = 'transparent'; m.querySelector('.panel').style.marginRight = '4vw';
    m.querySelectorAll('.opts').forEach(o => o.querySelectorAll('button').forEach(b => b.onclick = () => {
      o.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
      const k = o.dataset.key; L[k] = k === 'backpack' ? b.dataset.i === '1' : +b.dataset.i; ch.setLook({ ...L });
    }));
  }
  customCamera(dt) {
    const p = this.g.player, cam = this.g.camera; this.custT += dt;
    const f = p.facing, d = 2.6;
    cam.position.set(p.pos.x + Math.sin(f) * d - Math.cos(f) * 0.9, 1.45, p.pos.z - Math.cos(f) * d - Math.sin(f) * 0.9);
    cam.lookAt(p.pos.x - Math.cos(f) * 0.75, 1.05, p.pos.z - Math.sin(f) * 0.75);
    p.char.pose(0, 0, this.custT);
    p.obj.position.copy(p.pos); p.obj.rotation.y = Math.PI - f;
  }
  contextLost() {
    const m = this.modal(`<h2>The graphics card took a break</h2><p class="dim">Your browser lost the 3D context (this happens on busy phones). Reload to continue, on Low quality.</p>`, () => { localStorage.setItem('uiuc.quality', 'low'); location.reload(); });
    m.querySelector('.close').textContent = 'Reload';
  }

  // ---------------------------------------------------------------- places and banners
  buildPlaces() {
    const W = this.g.world;
    this.places = W.places.map(p => ({ name: p.n, rank: p.rank, x: p.c[0] / 10, z: p.c[1] / 10, poly: p.poly ? ring(p.poly) : null, r: p.r ? p.r / 10 : 0 }));
    for (const p of this.places) {
      if (p.poly) { let A = 0; for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length]; A += a[0] * b[1] - b[0] * a[1]; } p.area = Math.abs(A / 2); p.reach = 0; }
      else p.area = Math.PI * p.r * p.r;
    }
    // named buildings as minor places (for the location line)
    this.named = this.g.buildings.records.filter(r => r.name);
    this.pgrid = new Map(); const C = 40;
    const add = (k, v) => { let a = this.pgrid.get(k); if (!a) this.pgrid.set(k, a = []); a.push(v); };
    this.places.forEach((p, i) => {
      let x0, x1, z0, z1;
      if (p.poly) { x0 = Math.min(...p.poly.map(q => q[0])) - 12; x1 = Math.max(...p.poly.map(q => q[0])) + 12; z0 = Math.min(...p.poly.map(q => q[1])) - 12; z1 = Math.max(...p.poly.map(q => q[1])) + 12; }
      else { x0 = p.x - p.r; x1 = p.x + p.r; z0 = p.z - p.r; z1 = p.z + p.r; }
      for (let gx = Math.floor(x0 / C); gx <= Math.floor(x1 / C); gx++) for (let gz = Math.floor(z0 / C); gz <= Math.floor(z1 / C); gz++) add(gx + ',' + gz, i);
    });
    this.C = C;
  }
  placeAt(x, z) {
    const a = this.pgrid.get(Math.floor(x / this.C) + ',' + Math.floor(z / this.C));
    let best = null;
    if (a) for (const i of a) {
      const p = this.places[i];
      let inside;
      if (p.poly) {
        inside = Collision.pip(x, z, p.poly);
        if (!inside && p.area < 30000) { // near a building counts (within 10 m of its walls)
          let d = 1e9; for (let k = 0, j = p.poly.length - 1; k < p.poly.length; j = k++) { const [ax, az] = p.poly[j], [bx, bz] = p.poly[k]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
          inside = d < 10;
        }
      } else inside = Math.hypot(x - p.x, z - p.z) < p.r;
      if (inside && (!best || p.area < best.area)) best = p;
    }
    return best;
  }
  showBanner(title, sub) {
    const b = this.$('#banner'); b.querySelector('.bt').textContent = title; b.querySelector('.bs').textContent = sub || '';
    b.style.opacity = 1; this.bannerTimer = 4.2;
  }
  toast(title, text, ms = 4800) {
    const t = document.createElement('div'); t.className = 'toast panel';
    t.innerHTML = `<div class="tt">${title}</div><div>${text}</div>`;
    this.$('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity 0.6s'; t.style.opacity = 0; setTimeout(() => t.remove(), 700); }, ms);
  }
  setPrompt(text) {
    if (text === this.promptText) return;
    this.promptText = text;
    const p = this.$('#prompt');
    if (text) { p.innerHTML = `<kbd>${isTouch ? 'E' : 'E'}</kbd>${text}`; p.classList.add('on'); } else p.classList.remove('on');
  }
  setStatus(html) { if (html !== this._status) { this._status = html; this.$('#status').innerHTML = html || ''; } }

  // ---------------------------------------------------------------- minimap
  buildMinimap() {
    const W = this.g.world; const [x0, z0, x1, z1] = W.bounds.map(v => v / 10);
    const S = 2048; const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'); const sx = S / (x1 - x0), sz = S / (z1 - z0);
    this.map = { cv, x0, z0, sx, sz, S };
    g.fillStyle = '#c9c2a8'; g.fillRect(0, 0, S, S);
    const poly = (flat) => { g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const X = (flat[i] / 10 - x0) * sx, Y = (flat[i + 1] / 10 - z0) * sz; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); };
    const AC = { grass: '#a9ba84', wood: '#8ea474', pitch: '#9cbf7a', stadium: '#9cbf7a', farm: '#d7c48f', water: '#7fa3ad', parking: '#b8b3a6', plaza: '#ddd5c2', court: '#8fb09a', track: '#c08a70', urban: '#c6bea9', sand: '#dccfa8', playground: '#d0c09a', rail: '#b0a79a' };
    for (const [cls, f] of W.areas) { g.fillStyle = AC[cls] || '#c9c2a8'; poly(f); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [cls, w, f] of W.roads) {
      g.strokeStyle = cls <= 2 ? '#f6f1e4' : '#efe6d2'; g.lineWidth = Math.max(cls <= 2 ? 2 : 1, (w / 10) * sx * (cls <= 2 ? 1 : 0.8));
      g.beginPath(); for (let i = 0; i < f.length; i += 2) { const X = (f[i] / 10 - x0) * sx, Y = (f[i + 1] / 10 - z0) * sz; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    }
    g.fillStyle = '#7f5f4f';
    for (const b of W.b) { poly(b[0]); g.fill(); }
    g.fillStyle = '#13294b';
    const imp = new Set(this.places.filter(p => p.rank <= 30).map(p => p.name));
    for (const b of W.b) { const n = b[6] >= 0 ? W.names[b[6]] : null; if (n && [...imp].some(q => n.includes(q) || q.includes(n))) { poly(b[0]); g.fill(); } }
    this.miniCtx = this.$('#mini canvas').getContext('2d');
  }
  drawMinimap() {
    const c = this.miniCtx, p = this.g.player.pos, M = this.map;
    const R = 176, scale = 2.2; // canvas px per map px
    c.save(); c.clearRect(0, 0, 352, 352);
    c.beginPath(); c.arc(176, 176, 176, 0, Math.PI * 2); c.clip();
    c.translate(176, 176); c.rotate(-this.g.rig.yaw); c.scale(scale, scale);
    c.drawImage(M.cv, -(p.x - M.x0) * M.sx, -(p.z - M.z0) * M.sz);
    const mp = this.g.mp;
    if (mp && mp.peers.size) {
      c.fillStyle = '#13294b'; c.strokeStyle = '#ffb27a'; c.lineWidth = 2.5 / scale;
      for (const r of mp.peers.values()) if (r.obj.visible) { c.beginPath(); c.arc((r.pos.x - p.x) * M.sx, (r.pos.z - p.z) * M.sz, 7 / scale, 0, 6.3); c.fill(); c.stroke(); }
    }
    c.restore();
    // player arrow (camera-up)
    c.save(); c.translate(176, 176); c.rotate(this.g.player.facing - this.g.rig.yaw);
    c.fillStyle = '#ff5f05'; c.strokeStyle = '#f4ead8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke();
    c.restore();
    // north tick
    c.save(); c.translate(176, 176); c.rotate(-this.g.rig.yaw); c.fillStyle = '#13294b'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.fillText('N', 0, -142); c.restore();
  }
  toggleMap() {
    if (this.full) { this.full.remove(); this.full = null; return; }
    const M = this.map; const f = document.createElement('div'); f.id = 'fullmap';
    const cv = document.createElement('canvas'); cv.width = cv.height = 1400;
    const g = cv.getContext('2d'); const k = 1400 / M.S;
    g.drawImage(M.cv, 0, 0, 1400, 1400);
    g.font = '15px Georgia'; g.textAlign = 'center';
    for (const p of this.places) {
      if (p.rank > 45) continue;
      const X = (p.x - M.x0) * M.sx * k, Y = (p.z - M.z0) * M.sz * k;
      g.fillStyle = 'rgba(19,41,75,0.9)'; g.beginPath(); g.arc(X, Y, 3, 0, 6.3); g.fill();
      g.fillStyle = '#13294b'; g.strokeStyle = 'rgba(246,241,228,0.9)'; g.lineWidth = 4;
      g.strokeText(p.name, X, Y - 7); g.fillText(p.name, X, Y - 7);
    }
    if (this.g.mp) for (const r of this.g.mp.peers.values()) if (r.obj.visible) {
      const X = (r.pos.x - M.x0) * M.sx * k, Y = (r.pos.z - M.z0) * M.sz * k;
      g.fillStyle = '#13294b'; g.beginPath(); g.arc(X, Y, 6, 0, 6.3); g.fill(); g.strokeStyle = '#ffb27a'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#13294b'; g.strokeStyle = 'rgba(246,241,228,0.9)'; g.lineWidth = 4; g.font = 'italic 14px Georgia'; g.textAlign = 'center';
      g.strokeText(r.name, X, Y + 20); g.fillText(r.name, X, Y + 20);
    }
    const P = this.g.player.pos; const X = (P.x - M.x0) * M.sx * k, Y = (P.z - M.z0) * M.sz * k;
    g.fillStyle = '#ff5f05'; g.beginPath(); g.arc(X, Y, 8, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#13294b'; g.font = '13px Georgia'; g.textAlign = 'right'; g.fillText('© OpenStreetMap contributors', 1390, 1390);
    f.innerHTML = `<div class="cap">Urbana-Champaign · click a place to travel there · M to close</div>`; f.appendChild(cv);
    f.addEventListener('pointerdown', (e) => {
      if (e.target === cv) {
        const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 1400, my = (e.clientY - r.top) / r.height * 1400;
        let best = null, bd = 28;
        for (const p of this.places) { if (p.rank > 45) continue; const X = (p.x - M.x0) * M.sx * k, Y = (p.z - M.z0) * M.sz * k; const d = Math.hypot(X - mx, Y - my); if (d < bd) { bd = d; best = p; } }
        if (best) { this.toggleMap(); this.g.spawns.travel(this.g.spawns.find(best.name)); return; }
      }
      this.toggleMap();
    });
    document.body.appendChild(f); this.full = f;
  }
  toggleJournal() {
    const j = this.$('#journal');
    if (j) { j.remove(); return; }
    const d = document.createElement('div'); d.id = 'journal'; d.className = 'panel';
    d.innerHTML = this.g.activities.journalHTML(); this.root.appendChild(d);
  }
  refreshJournal() { const j = this.$('#journal'); if (j) j.innerHTML = this.g.activities.journalHTML(); }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const g = this.g;
    if (g.state !== 'play') return;
    if (g.input.wasPressed('KeyM')) this.toggleMap();
    if (g.input.wasPressed('KeyJ') || g.input.wasPressed('Tab')) this.toggleJournal();
    this.placeTimer -= dt;
    if (this.placeTimer <= 0) {
      this.placeTimer = 0.25;
      const p = this.placeAt(g.player.pos.x, g.player.pos.z);
      if (p !== this.curPlace) {
        this.curPlace = p;
        if (p && (p.rank <= 60 || !this.seen.has(p.name))) {
          if (!this.seen.has(p.name) && p.rank <= 60) g.music && g.music.stinger('discover');
          if (!this.seen.has(p.name) || p.rank <= 12) this.showBanner(p.name, p.rank <= 12 ? 'University of Illinois' : 'Urbana-Champaign');
          this.seen.add(p.name);
          g.activities.onPlace && g.activities.onPlace(p);
        }
      }
      let loc = p ? p.name : '';
      if (!loc) {
        let bd = 30, bn = '';
        for (const r of this.named) { const d = Math.hypot(r.cx - g.player.pos.x, r.cz - g.player.pos.z); if (d < bd) { bd = d; bn = r.name; } }
        loc = bn ? 'Near ' + bn : 'Urbana-Champaign';
      }
      this.$('#mini .loc').textContent = loc;
      const n = g.mp ? g.mp.count() : 0;
      this.$('#mini .peers').textContent = n ? (n === 1 ? '1 other player on campus' : `${n} other players on campus`) : '';
      const wx = g.weather ? g.weather.label() : '';
      this.$('#mini .clock').textContent = g.env.timeLabel() + (g.env.hold && !wx && Math.abs(g.env.hour - 17.92) < 0.05 ? ' · golden hour' : g.env.real ? ' · Champaign' : '') + (wx ? ' · ' + wx : '');
    }
    this.playT = (this.playT || 0) + dt; if (this.playT > 60 && !this.hintDim) { this.hintDim = true; this.$('#hint').style.opacity = 0.28; }
    if (!isTouch) { const free = !document.pointerLockElement && !g.input.dragging && !this.modalOpen; this.lockT = free ? (this.lockT || 0) + dt : 0; this.$('#lockhint').style.opacity = this.lockT > 2.5 && this.lockT < 14 ? 0.75 : 0; }
    if (this.bannerTimer > 0) { this.bannerTimer -= dt; if (this.bannerTimer <= 0) this.$('#banner').style.opacity = 0; }
    this.drawMinimap();
  }
}
