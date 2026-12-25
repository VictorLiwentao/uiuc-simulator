// Keyboard, mouse (pointer lock) and touch input, merged into one state object read by the game each frame.
import { isTouch } from './config.js';

// Phones have no E key: the button that does the same shows a hand, and a word for what it would do right now (Sit,
// Enter, Talk; "Use" when the prompt doesn't start with a plain verb). The prompt's chip shows the same hand.
export const HAND = '<svg class="hand-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14V4.6a1.7 1.7 0 0 1 3.4 0V11M12.4 10.4a1.6 1.6 0 0 1 3.2 0V12M15.6 11.2a1.6 1.6 0 0 1 3.2 0v4.1c0 3.6-2.4 6.2-5.8 6.2-2.6 0-4.2-1-5.5-3l-2.8-4.4a1.6 1.6 0 0 1 2.6-1.9L9 14.4"/></svg>';
const VERBS = new Set('Answer Board Buy Call Catch Check Cheer Clap Climb Cook Dance Deliver Draw Drink Eat Enter Feed Fill Flip Get Give Go Grab Hang Hit Hold Join Kick Kiss Knock Leave Lie Lift Light Listen Look Meet Move Offer Open Order Pet Pick Pitch Play Pose Pull Push Put Race Read Reshelve Rest Return Ride Ring Rub Run Scan Search Sell Serve Shoot Shop Sign Sit Skate Sleep Spin Stand Start Step Stop Swim Switch Take Talk Throw Toss Touch Try Turn Vote Walk Wash Watch Water Wave Write'.split(' '));
const SHORT = { Photograph: 'Photo', Head: 'Go' };
export function verbOf(label) {
  const m = /^\s*([A-Z][a-z]+)(?: (up|in|on|off|down|out)\b)?/.exec(String(label).replace(/<[^>]*>/g, ''));
  if (!m) return 'Use';
  if (SHORT[m[1]]) return SHORT[m[1]];
  if (!VERBS.has(m[1])) return 'Use';
  const two = m[2] && m[1].length + m[2].length < 7 && (/^(up|off|down|out)$/.test(m[2]) || /^(Get|Hop|Turn|Put)$/.test(m[1]));   // (Pick up, Get on; but Sit, on the lawn)
  return two ? `${m[1]} ${m[2]}` : m[1];
}
// Is it played by hand? By what you point with, not by what the screen could do (a laptop with a touch screen has its
// keys); and a tablet's keyboard counts from its first key on
let keys = !matchMedia('(pointer: coarse)').matches;
export const byHand = () => isTouch && !keys;
export const say = (withKeys, withHand) => (byHand() ? withHand : withKeys);   // (where the two need words of their own)
// Texts can say "press E" everywhere: on a phone it reads "tap the hand". Toasts, prompts, dialogues and painted signs
// go through here by themselves; anything else that names the key should too. tools/words-check.mjs (npm run words)
// reads every text in the game and fails on one that still names a key afterwards.
const VERB = { press: 'tap', pressing: 'tapping', tap: 'tap', tapping: 'tapping', hit: 'tap', mash: 'mash', mashing: 'mashing', hold: 'hold', holding: 'holding' };
const KEY = '(?:<kbd>)?E(?:</kbd>)?';
const SAID = new RegExp(`\\b(${Object.keys(VERB).join('|')}) ${KEY}(?![\\w'])`, 'gi');
const BARE = new RegExp(`(^|\\(|then |[.!?:;·…] +| {2,})${KEY}(?=\\)|:| (?:on|when|to|at|again|right|for|as|next|changes)\\b)`, 'g');   // (a line of a sign that breaks between the two; "(E on every beat)")
const OTHERS = / \((?:Shift|Esc|Enter|Tab|Space|[A-Z])(?: ?(?:\/|or) ?[A-Z])*\)/g;   // ("your bike (B)", "the menu (Esc)": phones have a button that says so)
export function touchWords(s) {
  if (!byHand() || typeof s !== 'string') return s;
  if (s.includes('E')) s = s.replace(SAID, (_, v) => { const w = VERB[v.toLowerCase()]; return `${v[0] < 'a' ? w[0].toUpperCase() + w.slice(1) : w} the hand`; }).replace(BARE, (_, p) => `${p}${/^$|[.!?·…] +$| {2,}$/.test(p) ? 'The' : 'the'} hand`);
  return s.includes('(') ? s.replace(OTHERS, '') : s;
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set(); this.pressed = new Set();
    this.look = { dx: 0, dy: 0 }; this.zoom = 0;
    this.move = { x: 0, y: 0 }; this.sprint = false; this.enabled = false; this.lastLook = 0; this.boardMode = false;
    this.sens = +(localStorage.getItem('uiuc.sens') || 1); this.invert = localStorage.getItem('uiuc.invert') === '1';
    addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.isTrusted) keys = true;
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code) && this.enabled) e.preventDefault();
      // Ctrl drops the hoverboard: keep Ctrl+S / D / A from opening browser dialogs while flying (Ctrl+W can't be stopped)
      if (this.enabled && this.boardMode && e.ctrlKey && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyV', 'KeyE'].includes(e.code)) e.preventDefault();
    });
    // (first of all, before a text box keeps it to itself: W let go while the chat has the keys walked on for ever, and the Enter that opened it stayed down, so the next one did nothing)
    addEventListener('keyup', (e) => this.keys.delete(e.code), true);
    addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('click', () => { if (this.enabled && !isTouch && document.pointerLockElement !== canvas) { const r = canvas.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); } });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas || this.dragging) { this.look.dx += e.movementX; this.look.dy += e.movementY; if (e.movementX || e.movementY) this.lastLook = performance.now(); }
    });
    canvas.addEventListener('mousedown', (e) => { if (e.button === 2 || e.button === 0) this.dragging = true; });
    addEventListener('mouseup', () => { this.dragging = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    if (isTouch) this.setupTouch();
  }
  setupTouch() {
    const root = document.createElement('div'); root.id = 'touch';
    root.innerHTML = `<div id="stick-zone"></div><div id="look-zone"></div>
      <div id="stick" class="hidden"><div id="stick-knob"></div></div>
      <div id="tbtns">
        <button data-k="KeyM" class="tb">Map</button>
        <button data-k="KeyH" class="tb" data-role="wave">Wave</button>
        <button data-k="Space" class="tb" data-role="jump">Jump</button>
        <button data-k="KeyL" class="tb" data-role="light"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5l-1.5 2.5V20a1.5 1.5 0 0 1-3 0v-9.5L9 8z"/><path d="M12 13.2v1.6"/></svg><span>Light</span></button>
        <button data-k="KeyE" class="tb act" data-role="act">${HAND}<span>Use</span></button>
        <button data-k="KeyF" class="tb" data-role="throw">Throw</button>
      </div>`;
    document.body.appendChild(root);
    this.touchRoot = root; this.actBtn = root.querySelector('[data-role="act"]');
    // (the signs painted in the rooms name the key too)
    const C = CanvasRenderingContext2D.prototype;
    for (const f of ['fillText', 'strokeText', 'measureText']) { const o = C[f]; C[f] = function (t, ...a) { return o.call(this, touchWords(t), ...a); }; }
    const stick = root.querySelector('#stick'), knob = root.querySelector('#stick-knob');
    const sz = root.querySelector('#stick-zone'), lz = root.querySelector('#look-zone');
    let sid = null, sx = 0, sy = 0; const R = 56;
    sz.addEventListener('pointerdown', (e) => {
      sid = e.pointerId; sx = e.clientX; sy = e.clientY; sz.setPointerCapture(e.pointerId);
      stick.classList.remove('hidden'); stick.style.left = (sx - 70) + 'px'; stick.style.top = (sy - 70) + 'px'; knob.style.transform = '';
    });
    sz.addEventListener('pointermove', (e) => {
      if (e.pointerId !== sid) return;
      let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy);
      this.sprint = d > R * 1.25;
      const k = Math.min(1, d / R); if (d > 0) { dx = dx / d * k; dy = dy / d * k; }
      this.move.x = dx; this.move.y = -dy;
      knob.style.transform = `translate(${dx * R}px, ${dy * R}px)`;
    });
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; this.move.x = this.move.y = 0; this.sprint = false; stick.classList.add('hidden'); };
    sz.addEventListener('pointerup', end); sz.addEventListener('pointercancel', end);
    const pts = new Map();
    lz.addEventListener('pointerdown', (e) => { lz.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
    lz.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) { this.look.dx += (e.clientX - p[0]) * 1.6; this.look.dy += (e.clientY - p[1]) * 1.6; this.lastLook = performance.now(); }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
        p[0] = e.clientX; p[1] = e.clientY;
        const [c, d] = [...pts.values()]; const d1 = Math.hypot(c[0] - d[0], c[1] - d[1]);
        this.zoom += (d0 - d1) * 0.02; return;
      }
      p[0] = e.clientX; p[1] = e.clientY;
    });
    const lend = (e) => pts.delete(e.pointerId);
    lz.addEventListener('pointerup', lend); lz.addEventListener('pointercancel', lend);
    // a quick tap on the words of the prompt does it too: they look like a button (a drag that starts there still looks round)
    const from = new Map(); root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.tb')) from.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); }, true); root.addEventListener('pointercancel', (e) => from.delete(e.pointerId), true);
    root.addEventListener('pointerup', (e) => {
      const a = from.get(e.pointerId), q = a && document.querySelector('#prompt.on'); from.delete(e.pointerId); if (!q || e.timeStamp - a[2] > 350 || Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 14 || +getComputedStyle(q).opacity < 0.5) return;
      const r = q.getBoundingClientRect(); if (a[0] > r.left - 6 && a[0] < r.right + 6 && a[1] > r.top - 6 && a[1] < r.bottom + 6) this.pressed.add('KeyE');
    }, true);
    root.querySelectorAll('.tb').forEach(b => {
      // remember which key this press holds: on the board some buttons change key (Jump -> Up, Throw -> Down)
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); b._k = b.dataset.k; this.pressed.add(b._k); this.keys.add(b._k); });
      const rel = () => { if (b._k) this.keys.delete(b._k); b._k = null; };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel);
    });
  }
  // what the button with the hand would do right now ('': nothing), lit while there is something
  setAction(word) {
    const b = this.actBtn; if (!b || b._w === word) return; b._w = word;
    b.classList.toggle('lit', !!word); b.lastChild.textContent = word || 'Use';
  }
  // the Wave button is the move you could do right now (movefx.js); '': Wave again
  setMove(w) {
    if (!this.touchRoot || this._mv === w) return; this._mv = w; const b = this._mb || (this._mb = this.touchRoot.querySelector('[data-role="wave"]'));
    b.dataset.k = w ? 'KeyC' : 'KeyH'; b.textContent = w || 'Wave'; b.classList.toggle('mv', !!w);
  }
  // on the bike the jump button hops and skids, and the bell is where the wave was (bike-moves.js)
  setBike(on) { if (!this.touchRoot || this.boardMode || this._bk === on) return; this._bk = on; this.touchRoot.querySelector('[data-role="jump"]').textContent = on ? 'Hop' : 'Jump'; const w = this.touchRoot.querySelector('[data-role="wave"]'); if (!this._mv) w.textContent = on ? 'Bell' : 'Wave'; }
  // Called by the player every frame; relabels the touch buttons while on the hoverboard (hold Up / Down to climb / drop).
  setBoarding(on) {
    if (this.boardMode === on) return;
    this.boardMode = on; this._bk = null;
    if (!this.touchRoot) return;
    const q = (r) => this.touchRoot.querySelector(`[data-role="${r}"]`);
    const j = q('jump'), f = q('throw'), b = q('board');
    if (j) j.textContent = on ? '▲ Up' : 'Jump';
    if (f) { f.dataset.k = on ? 'KeyC' : 'KeyF'; f.textContent = on ? '▼ Down' : 'Throw'; }
    if (b) { b.textContent = on ? 'Land' : 'Board'; b.style.borderColor = on ? 'rgba(120,220,255,0.9)' : ''; b.style.boxShadow = on ? '0 0 12px rgba(110,215,255,0.55)' : ''; }
  }
  showTouch(on) { if (this.touchRoot) this.touchRoot.style.display = on ? '' : 'none'; }
  axis() {
    let x = this.move.x, y = this.move.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return [x, y];
  }
  isSprint() { return this.sprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); }
  wasPressed(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); this.look.dx = this.look.dy = 0; this.zoom = 0; }
}
