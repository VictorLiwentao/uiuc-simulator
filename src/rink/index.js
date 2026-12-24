// Break the Ice: at the Ice Arena, on its own rink. play.js has the rules, draw.js the ice, sound.js what you hear; here are your
// hands (point and shoot, hold for a slap shot), your own body with the stick, the camera and the words. kit: what the arena lends
// (src/interiors/slapshot.js): { root, stick(q, f, x), S, SB, horn }.
import * as THREE from 'three';
import { bus } from '../bus.js';
import { Stage } from '../fun/stage.js';
import { byHand } from '../input.js';
import { RinkPlay, WAVES, MEDALS, WIND, FROM, BACK, lead } from './play.js';
import { RinkDraw } from './draw.js';
import { RinkSound } from './sound.js';

export const Z0 = 31.2;   // where you stand, down the rink
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (k, dt) => 1 - Math.exp(-k * dt), DEEP = { star: '#ffc21e', heart: '#ff5f95', fish: '#ff9a4a', engine: '#ff6a2a', squirrel: '#5be0a0', king: '#a58cff' };
const CSS = `
.rink .time { position: relative; background: rgba(12,22,40,.84); border-radius: 18px; padding: 6px 18px 8px; text-align: center; min-width: 66px; font-variant-numeric: tabular-nums; } .rink .time span { display: block; font-size: calc(12.5px * var(--s)); font-weight: 700; opacity: .72; } .rink .time b { font-size: calc(34px * var(--s)); font-weight: 900; line-height: 1.05; } .rink .time.low { background: #c22b1d; animation: rinkLow .5s infinite alternate; } @keyframes rinkLow { to { transform: scale(1.06); } }
.rink .mul { display: flex; align-items: center; background: #ff5f05; border-radius: 18px; padding: 0 16px; font-size: calc(30px * var(--s)); font-weight: 900; transition: opacity .2s, transform .2s; } .rink .mul.off { opacity: 0; transform: scale(.6); } .rink .mul.pop { animation: rinkPop .3s; } @keyframes rinkPop { 40% { transform: scale(1.3); } }
.rink .aim { position: absolute; left: 0; top: 0; width: 54px; height: 54px; margin: -27px 0 0 -27px; opacity: 0; } .rink .aim.on { opacity: 1; } .rink .aim circle { fill: none; } .rink.mouse .grab { cursor: none; }
.rink .pt { position: absolute; left: 0; top: 0; font-size: calc(26px * var(--s)); font-weight: 900; color: #fff6e2; text-shadow: 0 2px 0 #13294b, 0 0 10px rgba(12,22,40,.8); opacity: 0; will-change: transform, opacity; }
.rink.end .aim, .rink.in .aim { opacity: 0; } @media (max-height: 500px), (orientation: portrait) and (max-width: 700px) { .rink .time { padding: 3px 13px 4px; min-width: 52px; border-radius: 14px; } .rink .time b { font-size: 23px; } .rink .time span { font-size: 11px; } .rink .mul { font-size: 22px; padding: 0 12px; border-radius: 14px; } }
`;

export class BreakTheIce extends Stage {
  constructor(fun) { super(fun, { id: 'rink', game: 'slap', name: 'Break the Ice', line: 'The game starts in a minute, and the rink is full of ice.', css: CSS, mouse: true, html: '<div class="sum"><span>Score</span><b>0</b></div><div class="time"><span>Time</span><b>60</b></div><div class="mul off">x2</div>' }); this.lead = lead; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.nd = new THREE.Vector2(); this.c1 = new THREE.Color(); }
  make() {
    const q = this.$; Object.assign(this.ui, { sum: q('.sum b'), time: q('.time'), tb: q('.time b'), mul: q('.mul') }); const a = this.ui.aim = document.createElement('div'); a.className = 'aim'; a.innerHTML = '<svg viewBox="0 0 54 54" width="54" height="54"><circle cx="27" cy="27" r="20" stroke="#101d36" stroke-width="7"/><circle cx="27" cy="27" r="20" stroke="#fff" stroke-width="3.500"/><circle class="w" cx="27" cy="27" r="20" stroke="#ff5f05" stroke-width="6" stroke-dasharray="0 200" transform="rotate(-90 27 27)"/><circle cx="27" cy="27" r="3.500" style="fill:#ff5f05"/></svg>'; this.el.append(a); this.ui.wind = a.querySelector('.w'); this.ui.pts = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'pt'; this.el.append(e); return e; }); this.pi = 0;
    this.sound = new RinkSound(this.fun.sfx); this.art = new RinkDraw(); this.hands(q('.grab'));
  }
  start(first, it, kit) { this.it = it; this.kit = kit; this.ex0 = it.ik.exposure ?? 1; kit.root.add(this.art.group); this.art.group.visible = true; this.play = new RinkPlay(); this.wire(); this.begin(true); bus.emit('rink', { phase: 'start' }); }
  again() { if (this.mode !== 'in') this.begin(false); }
  begin(first) { this.play.reset(); this.art.clear(); this.mode = 'in'; this.mt = first ? 0 : 1.7; this.cx = innerWidth / 2; this.cy = innerHeight * 0.55; this.holdT = 0; this.held = false; this.swing = 9; this.shake = 0; this.slow = 1; this.slowT = 0; this.showed = false; this.camX = 0; this.told = {}; this.el.classList.add('in'); this.el.classList.remove('end'); this.ui.name.classList.add('on'); this.ui.mul.classList.add('off'); this.ui.sum.textContent = '0'; }
  end() { this.art.clear(); this.art.group.visible = false; this.it.ik.exposure = this.ex0; const A = this.it.ik.ambient; this.g.interiors.hemi.color.set(A.sky); this.g.interiors.hemi.groundColor.set(A.ground); this.kit.SB.msg = 'PUBLIC SKATE'; const P = this.g.player; if (P.char.pose) P.char.pose(0, 0, 0); this.kit.hide(); }
  put(P) { this.kit.stand(P); return undefined; }

  // ------------------------------------------------------------------ hands: where you point; press and let go. Or the arrows and Space
  hands(grab) {
    this.keys = new Set(); this.letGo = () => { this.keys.clear(); this.held = false; this.holdT = 0; }; const M = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
    this.key = (c, down, again) => { if (!down) { if (this.keys.delete(c) && c === 'Space') this.fire(); return true; } if (!(c in M) && c !== 'Space' && c !== 'KeyE' && c !== 'KeyF') return false; if (again) return true; if (this.skip()) return true; this.keys.add(c); if (c === 'Space') { this.held = true; this.holdT = 0; } return true; }; this.push = (dt) => { let x = 0, y = 0; for (const k of this.keys) if (M[k]) { x += M[k][0]; y += M[k][1]; } if (x || y) { const s = Math.min(innerWidth, innerHeight * 1.6) * 0.75 * dt; this.cx = clamp(this.cx + x * s, 10, innerWidth - 10); this.cy = clamp(this.cy + y * s, 10, innerHeight - 10); } };
    const at = (e) => { this.cx = e.clientX; this.cy = e.clientY; }; grab.addEventListener('pointermove', (e) => { at(e); }); grab.addEventListener('pointerdown', (e) => { at(e); if (this.skip()) return; this.held = true; this.holdT = 0; try { grab.setPointerCapture(e.pointerId); } catch { /* gone already */ } }); grab.addEventListener('pointerup', (e) => { at(e); this.fire(); }); grab.addEventListener('pointercancel', () => { this.held = false; });
  }
  skip() { if (this.mode === 'in' && this.mt > 0.5) { this.mt = Math.max(this.mt, 2.6); return true; } return this.mode !== 'run'; }
  // what you point at: the nearest piece round the ray, or the ice or the boards behind
  target() {
    const c = this.g.camera, r = this.ray; this.nd.set(this.cx / innerWidth * 2 - 1, 1 - this.cy / innerHeight * 2); r.setFromCamera(this.nd, c); const inv = new THREE.Matrix4().copy(this.kit.root.matrixWorld).invert(), o = r.ray.origin.clone().applyMatrix4(inv), d = r.ray.direction.clone().transformDirection(inv); let best = null, far = 1e9; const slack = byHand() ? 0.55 : 0.28;
    for (const p of this.play.pieces) { if (p.gone || p.safe) continue; this.v.set(p.x, p.y, Z0 - p.d).sub(o); const s = this.v.dot(d), m = this.v.addScaledVector(d, -s).length(); if (s > 0 && m < p.r + slack && s + m * 4 < far) { far = s + m * 4; best = p; } }
    let s; if (best) s = this.w.set(best.x, best.y, Z0 - best.d).sub(o).dot(d); else { s = d.z < -0.01 ? (Z0 - 11 - o.z) / d.z : 14; if (d.y < -0.001) s = Math.min(s, (0.1 - o.y) / d.y); } this.w.copy(o).addScaledVector(d, s); const e = best ? 0.65 : 0; return best ? [this.w.x + (best.x - this.w.x) * e, this.w.y + (best.y - this.w.y) * e, best.d, best] : [this.w.x, Math.max(0.1, this.w.y), Z0 - this.w.z];
  }
  fire() { if (!this.held) return; this.held = false; const q = clamp(this.holdT / WIND, 0, 1); this.holdT = 0; this.sound.k = 0; if (this.mode !== 'run') return; const t = this.target(); let a = t; if (t[3] && WAVES[this.play.wave] && WAVES[this.play.wave].move) { const l = lead(this.play, t[3]); if (l) { const k = byHand() ? 0.85 : 0.6; a = [t[0] + (l[0] - t[3].x) * k, t[1] + (l[1] - t[3].y) * k, l[2]]; } } this.play.shoot(a[0], a[1], a[2], q); }

  // ------------------------------------------------------------------ what happens
  world(x, y, d) { return this.v.set(x, y, Z0 - d).applyMatrix4(this.kit.root.matrixWorld); }
  float(txt, x, y, d, big) { const p = this.world(x, y, d).project(this.g.camera); if (p.z > 1) return; const e = this.ui.pts[this.pi = (this.pi + 1) % 10], X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight; e.textContent = txt; e.style.color = big ? '#ffcf5a' : '#fff6e2'; e.animate([{ transform: `translate(${X}px,${Y}px) translate(-50%,-50%) scale(.6)`, opacity: 1 }, { transform: `translate(${X}px,${Y - 34}px) translate(-50%,-50%) scale(1.15)`, opacity: 1, offset: 0.3 }, { transform: `translate(${X}px,${Y - 70}px) translate(-50%,-50%) scale(1)`, opacity: 0 }], { duration: 750, easing: 'ease-out' }); }
  wire() {
    const p = this.play, s = this.sound, on = p.on, A = this.art, F = this.fun, SB = this.kit.SB;
    on.shot = (heavy) => { s.shot(heavy); this.swing = 0; this.heavy = heavy; this.shake = Math.max(this.shake, heavy ? 0.4 : 0.16); };
    on.break = (q, n, how) => { const big = q.k === 'king', z = Z0 - q.d; s.break(p.run, big); A.burst(q.x, q.y, z, big ? 170 : q.k === 'engine' ? 34 : 15, big ? 11 : how === 'slap' ? 8 : 5.5, DEEP[q.k] || '#d9f3ff', big ? 2.6 : 1, how === 'slap' ? -9 : -4); this.shake = Math.max(this.shake, big ? 1 : 0.22); this.float(`+${n}`, q.x, q.y + 0.5, q.d, p.mult > 3); this.ui.sum.textContent = p.score; this.multi(); if (big) { this.slowT = 1.5; this.kit.S.lampS = 4; this.kit.S.cheer = 6; } if (F.bump && p.broke % 10 === 0) F.bump('ice'); };
    on.crack = (q) => { s.crack(q.hp); A.burst(q.x + (Math.random() - 0.5) * 1.6, q.y + (Math.random() - 0.3) * 1.6, Z0 - q.d + 1.4, 11, 5, DEEP[q.k] || '#d9f3ff', 0.9, 3); this.shake = Math.max(this.shake, 0.3); this.ui.sum.textContent = p.score; this.multi(); };
    on.miss = () => { s.miss(); this.multi(); }; on.tick = (n) => s.tick(n);
    on.wave = (i, W) => { this.say(W.boss ? W.name + '!' : W.name, '', W.boss ? 'hot' : 'sm'); SB.msg = `WAVE ${i + 1} OF ${WAVES.length}`; if (W.boss) s.horn(); if (W.say && (this.rec.rounds || 0) < 2) this.hint(W.say[byHand() ? 1 : 0], 4); };
    on.clear = (i, b) => { s.clear(i); if (i < WAVES.length - 1) this.say(['Cleared!', 'Smashed!', 'Nothing left!'][i % 3], b ? `+${b} seconds` : '', 'sm hot'); this.kit.S.cheer = 2; if (F.sfx.crowd) F.sfx.crowd(0.9); }; on.won = () => { this.sound.horn(); const v = this.world(0, 4, 11); F.fx.confetti(v.x, v.y, v.z, 170); if (F.sfx.crowd) F.sfx.crowd(3); this.finish(); }; on.time = () => { s.horn(); this.say('Time!', '', ''); this.finish(); };
  }
  multi() { const m = this.play.mult, e = this.ui.mul; if (m !== this.m0) { this.m0 = m; if (m > 1) e.textContent = `x${m}`; e.classList.toggle('off', m < 2); e.classList.remove('pop'); void e.offsetWidth; if (m > 1) e.classList.add('pop'); } }
  finish() { this.mode = 'end'; this.mt = 0; this.held = false; this.hush(); this.res = this.settle(this.play.score, MEDALS, { per: 80 }); const R = this.rec; R.wave = Math.max(R.wave || 0, this.play.won ? WAVES.length + 1 : this.play.wave + 1); this.fun.save(); }
  results() { const p = this.play, r = this.res; this.result(r, { title: p.won ? { gold: 'Not an ice cube left', silver: 'The rink is clear!', bronze: 'The rink is clear!', none: 'The rink is clear!' }[r.medal] : { gold: 'Ice cold', silver: 'That is a lot of ice', bronze: 'A good start', none: 'The ice won this one' }[r.medal], big: r.score, small: 'points', rows: [['Waves', `${p.won ? WAVES.length : p.wave} of ${WAVES.length}`], ['Pieces broken', p.broke], ['Most in a row', p.best]], again: 'Play again' }); }

  // ------------------------------------------------------------------ each frame
  each(dt) {
    if (!this.g.indoors || this.g.indoors !== this.it) { this.leave(); return; } this.mt += dt; dt = Math.min(dt, 0.05); const p = this.play; if (this.mode === 'in') { if (this.mt > 2) this.ui.name.classList.remove('on'); if (this.mt > 2.6) { this.mode = 'run'; this.mt = 0; this.el.classList.remove('in'); } }
    this.push(dt); if (this.bot && this.mode === 'run') this.bot(p, dt); if (this.held) { this.holdT += dt; this.sound.wind(clamp(this.holdT / WIND, 0, 1)); }
    if (this.slowT > 0) this.slowT -= dt; this.slow += ((this.slowT > 0 ? 0.2 : 1) - this.slow) * near(this.slowT > 0 ? 30 : 5, dt); if (this.mode !== 'in') p.step(dt * this.slow); if (!this.on) return; this.art.update(dt * this.slow, p, this.t, Z0);
    const c = Math.ceil(p.clock); if (c !== this.c0) { this.c0 = c; this.ui.tb.textContent = c; this.ui.time.classList.toggle('low', c <= 10 && this.mode === 'run'); } const a = this.ui.aim; a.style.transform = `translate(${this.cx}px,${this.cy}px) scale(${this.held ? 0.85 : 1})`; a.classList.toggle('on', this.mode === 'run' && (!byHand() || this.held)); this.ui.wind.setAttribute('stroke-dasharray', `${(clamp((this.holdT - 0.12) / (WIND - 0.12), 0, 1) * 125.7).toFixed(1)} 200`);
    // the lights go down for you, and up again at the end
    const lit = this.mode === 'end' ? ss(1.2, 2.4, this.mt) : 1 - ss(0.4, 1.6, this.mode === 'in' ? this.mt : 9); this.it.ik.exposure = this.ex0 * (0.24 + 0.76 * lit); const I = this.g.interiors, A = this.it.ik.ambient; I.hemi.color.set('#7fa8ff').lerp(this.c1.set(A.sky), lit); I.hemi.groundColor.set('#39407a').lerp(this.c1.set(A.ground), lit);
    this.swing += dt; const q = this.held ? clamp(0.35 + this.holdT / WIND * 0.65, 0, 1) : this.swing < 0.45 ? 1 : 0, f = this.swing < 0.45 ? clamp(this.swing / 0.16, 0, 1) : 0; this.kit.stick(this.held ? q : f > 0 ? 1 : 0.12, this.held ? 0 : f, Z0, this.t); if (this.mode === 'end' && this.mt > (p.won ? 2.6 : 1.8) && !this.showed) { this.showed = true; this.results(); } this.shake = Math.max(0, this.shake - dt * 2.2);
  }
  camera(dt, c) {
    const tall = innerWidth < innerHeight, M = this.kit.root.matrixWorld, k = this.mode === 'in' ? ss(0.2, 2.5, this.mt) : 1, e = this.mode === 'end' ? ss(0.4, 3, this.mt) : 0; this.camX += ((this.cx / innerWidth - 0.5) * 1.1 - this.camX) * near(4, dt); const s = this.shake * this.shake * 0.35;
    const pos = new THREE.Vector3(this.camX * 0.8 + (tall ? 0.2 : 0.9), 2.5 + e * 1.4, Z0 + (tall ? 5.6 : 4.1) + e * 1.5).lerp(new THREE.Vector3(-8.5, 5.2, Z0 - 2), 1 - k), L = new THREE.Vector3(this.camX * 1.2, tall ? 2.1 : 1.75, Z0 - 9).lerp(new THREE.Vector3(3, 1, Z0 - 15), 1 - k); pos.x += (Math.random() - 0.5) * s; pos.y += (Math.random() - 0.5) * s; c.up.set(0, 1, 0); c.position.copy(pos).applyMatrix4(M); c.lookAt(L.applyMatrix4(M)); if (this.mode === 'in' && this.mt < 0.5) c.position.lerpVectors(this.cam0.p, c.position.clone(), ss(0, 0.5, this.mt)); this.fov += ((tall ? 72 : 52) - (this.held ? clamp(this.holdT / WIND, 0, 1) * 4 : 0) - this.fov) * near(8, dt); return this.fov;
  }
}
void FROM; void BACK;
