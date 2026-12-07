// The campus shop: spend acorns on hoverboard decks, board glows, trails, bike paints and hats. Some items can't be
// bought, only earned (secrets, all gold medals, an ace, a perfect songbook, becoming a Campus Legend).
// Equipped items are applied to the player's own board, bike and head every frame (cheap colour writes).
import * as THREE from 'three';
import { fogify } from '../env.js';
import { ACORN } from './ui.js';
import { fitHat } from '../people.js';

export const CATS = [['deck', 'Board decks'], ['glow', 'Board glow'], ['trail', 'Trails'], ['bike', 'Bike paint'], ['hat', 'Hats']];
// id, cat, name, price (0 = default, -1 = earned only), colours, unlock hint
export const ITEMS = [
  { id: 'classic', cat: 'deck', name: 'Illini Classic', price: 0, c: ['#13294b', '#ff5f05', '#202328'] },
  { id: 'midnight', cat: 'deck', name: 'Midnight', price: 400, c: ['#05070d', '#38d6ff', '#14161c'] },
  { id: 'sunset', cat: 'deck', name: 'Golden Hour', price: 600, c: ['#ff5f05', '#ff7aa8', '#3a1f2e'], grad: true },
  { id: 'prairie', cat: 'deck', name: 'Prairie Corn', price: 500, c: ['#2f5d3a', '#e0b84a', '#2a2a1c'] },
  { id: 'altgeld', cat: 'deck', name: 'Altgeld Sandstone', price: 700, c: ['#8a5a3c', '#d8cdb4', '#5a3a28'] },
  { id: 'golden', cat: 'deck', name: '24k Gold', price: 2500, c: ['#b8862b', '#ffe58a', '#7a5a1c'], metal: true },
  { id: 'fairway', cat: 'deck', name: 'Fairway', price: -1, c: ['#3f7a3a', '#f4ead8', '#2d4a2a'], hint: 'Shoot under par on a full round of Quad disc golf' },
  { id: 'pinto', cat: 'deck', name: 'Pinto Bean', price: -1, c: ['#f2efe8', '#8a5a36', '#e6e0d4'], spots: true, hint: 'A secret gift from a certain squirrel' },
  { id: 'aurora', cat: 'deck', name: 'Aurora', price: -1, c: ['#3a1d6e', '#5fffc0', '#1a1030'], grad: true, hint: 'Win gold on every ring race' },
  { id: 'cyan', cat: 'glow', name: 'Ion Cyan', price: 0, c: ['#6bdcff'] },
  { id: 'orange', cat: 'glow', name: 'Illini Orange', price: 300, c: ['#ff6a10'] },
  { id: 'gold', cat: 'glow', name: 'Chime Gold', price: 350, c: ['#ffc840'] },
  { id: 'violet', cat: 'glow', name: 'Ultraviolet', price: 400, c: ['#a35cff'] },
  { id: 'lime', cat: 'glow', name: 'Glowstick', price: 400, c: ['#9dff4a'] },
  { id: 'rose', cat: 'glow', name: 'Rose', price: 450, c: ['#ff5c9d'] },
  { id: 'rainbow', cat: 'glow', name: 'Rainbow', price: 1500, c: ['#ff4a4a', '#ffd24a', '#4aff8a', '#4ad2ff', '#c44aff'] },
  { id: 'maestro', cat: 'glow', name: 'Maestro', price: -1, c: ['#fff4cc', '#ffcf5a'], hint: 'S rank on every song in the Chimes Songbook' },
  { id: 'none', cat: 'trail', name: 'No trail', price: 0, c: ['#4a4f57'] },
  { id: 'sparkle', cat: 'trail', name: 'Stardust', price: 500, c: ['#fff4cc', '#ffcf5a'] },
  { id: 'leaves', cat: 'trail', name: 'Autumn Leaves', price: 600, c: ['#c8642a', '#e0b84a'] },
  { id: 'confetti', cat: 'trail', name: 'Parade Confetti', price: 800, c: ['#ff5f05', '#13294b', '#7dd6ff', '#ffcf5a'] },
  { id: 'notes', cat: 'trail', name: 'Chime Notes', price: 700, c: ['#ffcf5a', '#ffe7a8'] },
  { id: 'bubbles', cat: 'trail', name: 'Bubbles', price: 450, c: ['#9fe8ff', '#d8f6ff'] },
  { id: 'borange', cat: 'bike', name: 'Illini Orange', price: 0, c: ['#ff5f05'] },
  { id: 'bnavy', cat: 'bike', name: 'Navy', price: 200, c: ['#13294b'] },
  { id: 'bcream', cat: 'bike', name: 'Cream', price: 200, c: ['#f4ead8'] },
  { id: 'bmint', cat: 'bike', name: 'Mint', price: 250, c: ['#7fd8b0'] },
  { id: 'bmaroon', cat: 'bike', name: 'Maroon', price: 250, c: ['#7a1f2b'] },
  { id: 'bgold', cat: 'bike', name: 'Gold Leaf', price: 500, c: ['#d8a83a'], metal: true },
  { id: 'bchrome', cat: 'bike', name: 'Chrome', price: 600, c: ['#d8dde2'], metal: true },
  { id: 'nohat', cat: 'hat', name: 'No hat', price: 0, c: ['#4a4f57'] },
  { id: 'beanie', cat: 'hat', name: 'Propeller Beanie', price: 450, c: ['#ff5f05', '#13294b'] },
  { id: 'gradcap', cat: 'hat', name: 'Graduation Cap', price: 400, c: ['#13294b', '#ffcf5a'] },
  { id: 'ears', cat: 'hat', name: 'Squirrel Ears', price: 350, c: ['#9a643c', '#d9a46c'] },
  { id: 'cone', cat: 'hat', name: 'Traffic Cone', price: 300, c: ['#ff6a10', '#f4ead8'] },
  { id: 'lucky', cat: 'hat', name: 'Lucky Disc', price: -1, c: ['#ff5f05', '#ffcf5a'], hint: 'Throw an ace in Quad disc golf' },
  { id: 'crown', cat: 'hat', name: 'Golden Crown', price: -1, c: ['#ffcf5a', '#b8862b'], hint: 'Help every student on campus' },
];
const BY = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const DEFAULT = { deck: 'classic', glow: 'cyan', trail: 'none', bike: 'borange', hat: 'nohat' };
const BOARD_GLOW = new THREE.Color(0.42, 0.86, 1.0);

const CSS = `
.fs-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 14px; }
.fs-wallet { display: flex; align-items: center; gap: 10px; font-size: calc(28px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; }
.fs-wallet .acorn { width: 1.2em; height: 1.2em; }
.fs-wallet small { font-size: .45em; font-weight: 700; opacity: .7; letter-spacing: .08em; text-transform: uppercase; display: block; }
.fs-cats { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
.fs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.fs-item { background: rgba(244,234,216,0.05); border: 1px solid rgba(244,234,216,0.12); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.fs-item.eq { border-color: var(--gold); box-shadow: 0 0 0 1px var(--gold) inset, 0 0 18px rgba(201,163,92,.25); }
.fs-sw { height: 74px; border-radius: 10px; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.fs-sw .deck { width: 78%; height: 26px; border-radius: 13px; box-shadow: 0 6px 14px rgba(0,0,0,.45); }
.fs-sw .orb { width: 36px; height: 36px; border-radius: 50%; }
.fs-sw .dots i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin: 3px; }
.fs-item b { font-size: calc(15.5px * var(--s)); font-weight: 700; }
.fs-item .hint { font-size: calc(12.5px * var(--s)); opacity: .72; line-height: 1.35; min-height: 2.2em; }
.fs-item button { font-family: var(--ui); font-weight: 800; font-size: calc(12.5px * var(--s)); letter-spacing: .1em; text-transform: uppercase; padding: 9px 12px; border-radius: 999px;
  border: 1px solid rgba(244,234,216,.28); background: rgba(244,234,216,.07); color: #f4ead8; display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; }
.fs-item button .acorn { width: 1.3em; height: 1.3em; }
.fs-item button.buy { background: var(--gold); border-color: var(--gold); color: #0d1a30; }
.fs-item button[disabled] { opacity: .45; }
.fs-item .lock { font-size: 11.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #ffb27a; }
`;

export class Shop {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.cat = 'deck';
    this.s = fun.s; this.s.eq = { ...DEFAULT, ...(this.s.eq || {}) }; this.s.unlocked = this.s.unlocked || [];
    this.tex = {}; this.hatFor = null; this.hat = null;
    const P = g.player, B = P.board.userData;
    this.deckMat = B.deck && B.deck.material; this.origMap = this.deckMat && this.deckMat.map; this.origMetal = this.deckMat && this.deckMat.metalnessMap;
    this.bikeMats = []; P.bike.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHexString() === new THREE.Color('#ff5f05').getHexString()) { if (!this.bikeMats.includes(o.material)) this.bikeMats.push(o.material); } });
    this.glowC = new THREE.Color(); this.ratio = new THREE.Color(); this.trailT = 0;
  }
  owned(id) { const it = BY[id]; return it && (it.price === 0 || this.s.owned.includes(id) || this.s.unlocked.includes(id)); }
  unlock(id) {
    if (this.s.unlocked.includes(id)) return;
    this.s.unlocked.push(id); this.fun.save();
    const it = BY[id]; if (!it) return;
    setTimeout(() => { this.g.hud.toast('Unlocked in the Shop', `${it.name} (${CATS.find(c => c[0] === it.cat)[1].toLowerCase()}). Equip it from the Shop tab.`, 6000); this.fun.sfx.secret(); }, 2600);
  }
  buy(id) {
    const it = BY[id]; if (!it || this.owned(id) || it.price < 0) return;
    if (!this.fun.spend(it.price)) { this.fun.sfx.wrong(); return; }
    this.s.owned.push(id); this.fun.sfx.itemGet(); this.equip(id);
  }
  equip(id) {
    const it = BY[id]; if (!it || !this.owned(id)) return; this.s.eq[it.cat] = id; this.fun.save(); this.apply(); this.fun.sfx.pickup();
    if (this.g.mp && this.g.mp.profileChanged) this.g.mp.profileChanged();   // other players see the hat and deck
  }
  // ---------------------------------------------------------------- applying to the player
  apply() {
    const e = this.s.eq;
    // deck
    if (this.deckMat) {
      if (e.deck === 'classic') { this.deckMat.map = this.origMap; this.deckMat.color.set('#ffffff'); }
      else { this.deckMat.map = this.deckTex(e.deck); }
      this.deckMat.needsUpdate = true;
    }
    // bike
    const b = BY[e.bike] || BY.borange;
    for (const m of this.bikeMats) { m.color.set(b.c[0]); m.metalness = b.metal ? 0.95 : 0.5; m.roughness = b.metal ? 0.18 : 0.4; m.needsUpdate = true; }
    this.hatFor = null; // re-attach on the next frame
  }
  deckTex(id) {
    if (this.tex[id]) return this.tex[id];
    const it = BY[id], [base, rail, grip] = it.c, W = 512, H = 256;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const Y = (v) => (1 - v) * H, band = (v0, v1, f) => { c.fillStyle = f; c.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); };
    if (it.grad) { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, base); g.addColorStop(1, rail); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    else band(0, 1, base);
    for (const [v0, v1] of [[0.155, 0.315], [0.685, 0.845]]) band(v0, v1, rail);
    band(0.315, 0.685, grip);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 6000; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.25)'; c.fillRect(rnd() * W, Y(0.32 + rnd() * 0.36), 1.4, 1.4); }
    if (it.spots) { c.fillStyle = rail; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 26, 8 + rnd() * 18, rnd() * 3, 0, 7); c.fill(); } }
    if (it.metal) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // nose and tail chevrons in the rail colour
    c.strokeStyle = rail; c.lineWidth = 5;
    for (const [x0, dir] of [[0.86 * W, 1], [0.12 * W, -1]]) for (let k = 0; k < 2; k++) { const x = x0 + dir * k * 18; c.beginPath(); c.moveTo(x, Y(0.4)); c.lineTo(x + dir * 18, Y(0.5)); c.lineTo(x, Y(0.6)); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (this.tex[id] = t);
  }
  glowColor(t) {
    const id = this.s.eq.glow, it = BY[id] || BY.cyan;
    if (id === 'rainbow') return this.glowC.setHSL((t * 0.25) % 1, 0.95, 0.6);
    if (id === 'maestro') return this.glowC.set(it.c[0]).lerp(new THREE.Color(it.c[1]), 0.5 + 0.5 * Math.sin(t * 3));
    return this.glowC.set(it.c[0]);
  }
  update(dt) {
    const g = this.g, P = g.player, t = this.fun.t, e = this.s.eq;
    // glow: rescale whatever animateBoard wrote this frame into our colour
    if (P.boarding && (e.glow !== 'cyan')) {
      const u = P.board.userData, col = this.glowColor(t);
      if (u.emisM) { const k = u.emisM.color.b; u.emisM.color.copy(col).multiplyScalar(k); }
      this.ratio.setRGB(col.r / BOARD_GLOW.r, col.g / BOARD_GLOW.g, col.b / BOARD_GLOW.b);
      if (u.beamM) u.beamM.color.copy(this.ratio);
      if (P.trail && P.trail.mesh) P.trail.mesh.material.color.copy(this.ratio);
      if (P.glow) P.glow.material.color.copy(col);
    } else if (this._glowWas !== e.glow) {
      const u = P.board.userData; if (u.beamM) u.beamM.color.set('#ffffff'); if (P.trail && P.trail.mesh) P.trail.mesh.material.color.set('#ffffff'); if (P.glow) P.glow.material.color.copy(BOARD_GLOW);
    }
    this._glowWas = e.glow;
    // trails behind the board (and the bike at speed)
    if (e.trail !== 'none' && g.state === 'play') {
      const sp = P.speed, on = (P.boarding && sp > 6) || (P.riding && sp > 5);
      if (on) {
        this.trailT -= dt * Math.min(40, 6 + sp * 1.4);
        while (this.trailT < 0) {
          this.trailT += 1;
          const back = P.boarding ? 0.8 : 0.9, x = P.pos.x - Math.sin(P.facing) * back + (Math.random() - 0.5) * 0.4, z = P.pos.z + Math.cos(P.facing) * back + (Math.random() - 0.5) * 0.4;
          const y = P.pos.y + (P.boarding ? 0 : 0.5);
          const kind = e.trail === 'sparkle' ? 'spark' : e.trail === 'leaves' ? 'leaf' : e.trail === 'notes' ? 'note' : e.trail === 'bubbles' ? 'bubble' : 'confetti';
          this.fun.fx.emit(kind, x, y, z, { speed: 0.8, up: 0.8, life: kind === 'confetti' || kind === 'leaf' ? 1.6 : 0.9, colors: kind === 'spark' ? [BY.sparkle.c[0], BY.sparkle.c[1], '#' + this.glowColor(t).getHexString()] : undefined });
        }
      }
    }
    // hats: (re)attach whenever the character body is rebuilt
    const ch = P.char;
    if (this.hatFor !== ch.body || (this.hat && this.hat.userData.id !== e.hat)) {
      if (this.hat && this.hat.parent) this.hat.parent.remove(this.hat);
      this.hat = e.hat !== 'nohat' ? buildHat(e.hat) : null;
      if (this.hat) { this.hat.userData.id = e.hat; fitHat(ch, this.hat); ch.head.add(this.hat); }
      this.hatFor = ch.body;
    }
    if (this.hat && this.hat.userData.prop) this.hat.userData.prop.rotation.y += dt * (6 + Math.min(40, P.speed * 2.5));
  }

  // ---------------------------------------------------------------- the menu tab
  render(root) {
    const fun = this.fun, s = this.s, [, rank] = fun.rank(), nx = fun.nextRank();
    root.innerHTML = `<div class="fs-head"><div><h2 class="gm-h">Shop</h2><div class="gm-sub" style="margin-bottom:0">Spend acorns on boards, glows, trails, bike paint and hats. Equipped items save on this device.</div></div>
      <div class="fs-wallet">${ACORN}<div>${s.pts.toLocaleString()}<small>${rank}${nx ? ` · ${(nx[0] - s.earned).toLocaleString()} to ${nx[1]}` : ''}</small></div></div></div>
      <div class="fs-cats">${CATS.map(([id, l]) => `<button class="chip ${id === this.cat ? 'on' : ''}" data-c="${id}">${l}</button>`).join('')}</div>
      <div class="fs-grid">${ITEMS.filter(i => i.cat === this.cat).map(i => this.card(i)).join('')}</div>`;
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { this.cat = b.dataset.c; this.render(root); });
    root.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { this.buy(b.dataset.buy); this.render(root); });
    root.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { this.equip(b.dataset.eq); this.render(root); });
  }
  card(i) {
    const own = this.owned(i.id), eq = this.s.eq[i.cat] === i.id, afford = this.s.pts >= i.price;
    const grad = i.c.length > 1 ? `linear-gradient(90deg, ${i.c.join(', ')})` : i.c[0];
    let sw;
    if (i.cat === 'deck') sw = `<div class="fs-sw" style="background:linear-gradient(160deg,#1d2c46,#0d1a30)"><div class="deck" style="background:${i.grad ? `linear-gradient(90deg,${i.c[0]},${i.c[1]})` : i.spots ? `radial-gradient(circle at 30% 40%, ${i.c[1]} 0 9px, transparent 10px), radial-gradient(circle at 70% 60%, ${i.c[1]} 0 7px, transparent 8px), ${i.c[0]}` : i.c[0]};border:3px solid ${i.c[1]}"></div></div>`;
    else if (i.cat === 'glow') sw = `<div class="fs-sw" style="background:#0a1222"><div class="orb" style="background:${grad};box-shadow:0 0 24px 8px ${i.c[0]}88"></div></div>`;
    else if (i.cat === 'trail') sw = `<div class="fs-sw" style="background:linear-gradient(160deg,#1d2c46,#0d1a30)"><div class="dots">${i.id === 'none' ? '<span style="opacity:.5">—</span>' : Array.from({ length: 9 }, (_, k) => `<i style="background:${i.c[k % i.c.length]};opacity:${1 - k * 0.09};${i.id === 'leaves' || i.id === 'confetti' ? 'border-radius:2px;transform:rotate(' + k * 37 + 'deg)' : ''}"></i>`).join('')}</div></div>`;
    else if (i.cat === 'bike') sw = `<div class="fs-sw" style="background:linear-gradient(160deg,#1d2c46,#0d1a30)"><svg width="90" height="56" viewBox="0 0 90 56"><circle cx="20" cy="38" r="14" fill="none" stroke="#111" stroke-width="4"/><circle cx="70" cy="38" r="14" fill="none" stroke="#111" stroke-width="4"/><path d="M20 38 L38 16 L62 16 L70 38 M38 16 L46 38 L62 16 M46 38 L20 38" fill="none" stroke="${i.c[0]}" stroke-width="5" stroke-linejoin="round"/><path d="M58 10 h10" stroke="#222" stroke-width="4"/></svg></div>`;
    else sw = `<div class="fs-sw" style="background:linear-gradient(160deg,#1d2c46,#0d1a30)">${hatIcon(i)}</div>`;
    let btn;
    if (eq) btn = `<button disabled>Equipped</button>`;
    else if (own) btn = `<button data-eq="${i.id}">Equip</button>`;
    else if (i.price < 0) btn = `<button disabled>Locked</button>`;
    else btn = `<button class="buy" data-buy="${i.id}" ${afford ? '' : 'disabled'}>${ACORN}${i.price.toLocaleString()}</button>`;
    const hint = i.price < 0 ? (own ? 'Earned. Nicely done.' : i.hint) : i.price === 0 ? 'The classic. Always yours.' : own ? 'Yours to keep.' : afford ? 'Treat yourself.' : `${(i.price - this.s.pts).toLocaleString()} more acorns`;
    return `<div class="fs-item ${eq ? 'eq' : ''}">${sw}<div>${i.price < 0 && !own ? '<div class="lock">Earned only</div>' : ''}<b>${i.name}</b></div><div class="hint">${hint}</div>${btn}</div>`;
  }
}

function hatIcon(i) {
  const [a, b] = i.c;
  const sh = {
    nohat: `<circle cx="45" cy="34" r="16" fill="#e0ac85"/>`,
    beanie: `<path d="M27 36 a18 16 0 0 1 36 0 z" fill="${a}"/><rect x="25" y="34" width="40" height="6" rx="3" fill="${b}"/><line x1="45" y1="20" x2="45" y2="12" stroke="#333" stroke-width="2"/><ellipse cx="45" cy="11" rx="14" ry="3" fill="#ffcf5a"/>`,
    gradcap: `<path d="M20 24 L45 14 L70 24 L45 34 z" fill="${a}"/><path d="M33 29 v8 a12 5 0 0 0 24 0 v-8" fill="${a}"/><path d="M62 26 v14" stroke="${b}" stroke-width="2"/><circle cx="62" cy="41" r="3" fill="${b}"/>`,
    ears: `<path d="M28 40 L33 12 L42 36 z" fill="${a}"/><path d="M48 36 L57 12 L62 40 z" fill="${a}"/><path d="M31 36 L34 20 L39 34 z" fill="${b}"/><path d="M51 34 L56 20 L59 36 z" fill="${b}"/><rect x="26" y="38" width="38" height="4" rx="2" fill="#333"/>`,
    cone: `<path d="M45 6 L60 44 L30 44 z" fill="${a}"/><path d="M40 20 h10 l3 8 h-16 z" fill="${b}"/><rect x="24" y="43" width="42" height="5" rx="2" fill="${a}"/>`,
    lucky: `<ellipse cx="45" cy="32" rx="24" ry="7" fill="${a}"/><ellipse cx="45" cy="30" rx="18" ry="4" fill="${b}" opacity=".6"/>`,
    crown: `<path d="M24 42 L26 18 L36 30 L45 12 L54 30 L64 18 L66 42 z" fill="${a}" stroke="${b}" stroke-width="2"/><circle cx="45" cy="34" r="3" fill="#ff5f05"/>`,
  }[i.id] || '';
  return `<svg width="90" height="56" viewBox="0 0 90 56">${sh}</svg>`;
}

// hats sit on the head group (origin at the head centre, top of the skull at y ~0.124)
function buildHat(id) {
  const g = new THREE.Group(), M = (c, o = {}) => fogify(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }));
  if (id === 'beanie') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M('#ff5f05')); cap.position.y = 0.02; g.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18), M('#13294b')); band.position.y = 0.025; g.add(band);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), M('#333')); stem.position.y = 0.17; g.add(stem);
    const prop = new THREE.Group(); prop.position.y = 0.205; g.add(prop);
    for (const s of [-1, 1]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.035), M(s > 0 ? '#ffcf5a' : '#7dd6ff')); bl.position.x = s * 0.08; bl.rotation.x = s * 0.25; prop.add(bl); }
    g.userData.prop = prop;
  } else if (id === 'gradcap') {
    const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.07, 18), M('#13294b')); skull.position.y = 0.07; g.add(skull);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.32), M('#13294b')); board.position.y = 0.11; board.rotation.y = Math.PI / 4; g.add(board);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), M('#ffcf5a')); tassel.position.set(0.15, 0.05, 0); g.add(tassel);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), M('#ffcf5a')); knob.position.y = 0.12; g.add(knob);
  } else if (id === 'ears') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 20, Math.PI), M('#333')); band.rotation.y = Math.PI / 2; band.position.y = 0.01; g.add(band);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), M('#9a643c')); e.position.set(s * 0.08, 0.13, 0); e.rotation.z = -s * 0.25; g.add(e); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 8), M('#d9a46c')); inner.position.set(s * 0.08, 0.125, 0.018); inner.rotation.z = -s * 0.25; g.add(inner); }
  } else if (id === 'cone') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 16), M('#ff6a10')); c.position.y = 0.25; g.add(c);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.05, 16), M('#f4ead8')); s.position.y = 0.26; g.add(s);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.24), M('#ff6a10')); base.position.y = 0.1; g.add(base);
  } else if (id === 'lucky') {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.025, 24), M('#ff5f05', { roughness: 0.35 })); d.position.y = 0.13; d.rotation.z = 0.12; g.add(d);
  } else if (id === 'crown') {
    const gold = M('#ffcf5a', { metalness: 0.9, roughness: 0.25, emissive: '#3a2a00' });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.115, 0.06, 18, 1, true), gold); ring.position.y = 0.11; g.add(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, p = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), gold); p.position.set(Math.cos(a) * 0.115, 0.17, Math.sin(a) * 0.115); g.add(p); }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5f05' })); gem.position.set(0, 0.11, 0.12); g.add(gem);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export { BY, buildHat };
