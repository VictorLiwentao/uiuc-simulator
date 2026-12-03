// Keyboard, mouse (pointer lock) and touch input, merged into one state object read by the game each frame.
import { isTouch } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set(); this.pressed = new Set();
    this.look = { dx: 0, dy: 0 }; this.zoom = 0;
    this.move = { x: 0, y: 0 }; this.sprint = false; this.enabled = false; this.lastLook = 0; this.boardMode = false;
    this.sens = +(localStorage.getItem('uiuc.sens') || 1); this.invert = localStorage.getItem('uiuc.invert') === '1';
    addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code) && this.enabled) e.preventDefault();
      // Ctrl drops the hoverboard: keep Ctrl+S / D / A from opening browser dialogs while flying (Ctrl+W can't be stopped)
      if (this.enabled && this.boardMode && e.ctrlKey && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyV', 'KeyE'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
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
        <button data-k="KeyH" class="tb">Wave</button>
        <button data-k="Space" class="tb" data-role="jump">Jump</button>
        <button data-k="KeyL" class="tb" data-role="light"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v5l-1.5 2.5V20a1.5 1.5 0 0 1-3 0v-9.5L9 8z"/><path d="M12 13.2v1.6"/></svg><span>Light</span></button>
        <button data-k="KeyE" class="tb big">E</button>
        <button data-k="KeyF" class="tb" data-role="throw">Throw</button>
      </div>`;
    document.body.appendChild(root);
    this.touchRoot = root;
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
    root.querySelectorAll('.tb').forEach(b => {
      // remember which key this press holds: on the board some buttons change key (Jump -> Up, Throw -> Down)
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); b._k = b.dataset.k; this.pressed.add(b._k); this.keys.add(b._k); });
      const rel = () => { if (b._k) this.keys.delete(b._k); b._k = null; };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel);
    });
  }
  // Called by the player every frame; relabels the touch buttons while on the hoverboard (hold Up / Down to climb / drop).
  setBoarding(on) {
    if (this.boardMode === on) return;
    this.boardMode = on;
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
