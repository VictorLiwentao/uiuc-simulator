// Things to DO in the generated shops (shop.js): ordering at the counter, a tip jar, an arcade cabinet, darts, a claw
// machine, a jukebox, fortune cookies, an ATM, free samples, a photo booth, spinning washers, a punching bag...
// All original and all usable with walking + E. Fixtures are placed in the shop's LOCAL frame; "facing ry" follows
// the kit (ry 0 faces +z, into the room from the street wall). Moving parts are their own small meshes under ik.root.
import * as THREE from 'three';

const G = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
export const snd = (game, f, ...a) => { try { const au = game.activities && game.activities.audio; if (au && au[f]) au[f](...a); } catch { /* silent */ } };
export const tune = (game, notes, gap = 150, type = 'triangle') => notes.forEach((f, i) => setTimeout(() => snd(game, 'blip', f, 0.16, type, 0.07), i * gap));
export const acorns = (game) => (game.fun && game.fun.s && game.fun.s.pts) || 0;
export const pay = (game, n) => { try { return !!(game.fun && game.fun.spend(n)); } catch { return false; } };
export const give = (game, n, why) => { try { game.fun.award(n, why, { noFx: true }); } catch { /* no fun module */ } };
export const say = (game, title, text, ms = 4800) => game.hud.toast(title, text, ms);
export const first = (I, key) => { if (I.flags[key]) return false; I.setFlag(key, 1); return true; };
const near = (game, spot, r) => !!spot && Math.hypot(game.player.pos.x - spot.x, game.player.pos.z - spot.z) < r;
const front = (x, z, ry, d) => [x + Math.sin(ry) * d, z + Math.cos(ry) * d];

// ---- small scene-graph helpers for the moving parts
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0 });
const lit = (c, k = 1.5) => new THREE.MeshBasicMaterial({ color: G(c, k) });
const glassM = () => new THREE.MeshPhysicalMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r0, r1, h, s = 14) => new THREE.CylinderGeometry(r0, r1, h, s), SP = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
function P(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
function group(ik, x, z, ry = 0, y = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; ik.root.add(g); return g; }
// a small screen you can redraw: { g (2D context), W, H, flush() }
function live(parent, x, y, z, w, h, px = 256, k = 1.3) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.max(16, Math.round(px * h / w));
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: G('#ffffff', k) }));
  me.position.set(x, y, z); parent.add(me);
  return { g, W: cv.width, H: cv.height, me, flush() { tex.needsUpdate = true; } };
}
function label(p, lines, bg, fg, font = 'system-ui, sans-serif') {
  const { g, W, H } = p; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((ln, i) => { let s = H * 0.72 / lines.length; g.font = `800 ${s}px ${font}`; while (g.measureText(ln).width > W * 0.92 && s > 6) { s *= 0.9; g.font = `800 ${s}px ${font}`; } g.fillText(ln, W / 2, H * (i + 0.5) / lines.length); });
  p.flush();
}

// ---------------------------------------------------------------------------------------------- one-liners
// A spot that answers with the next line from a list (lines may be functions of game). o: { title, first (acorns the
// first time, once per key), key, why, snd: [name, ...args], then(game, spot, I, n), r }
export function quip(ik, id, x, z, lbl, lines, o = {}) {
  let i = Math.floor(Math.random() * lines.length), n = 0;
  return ik.spot(id, x, z, lbl, (game, spot, I) => {
    const ln = lines[i++ % lines.length]; n++;
    say(game, o.title || lbl, typeof ln === 'function' ? ln(game, n) : ln, o.ms);
    if (o.snd) snd(game, ...o.snd);
    if (o.first && first(I, 'shop.q.' + (o.key || id))) give(game, o.first, o.why || o.title || lbl);
    if (o.then) o.then(game, spot, I, n);
  }, { r: o.r ?? 1.3 });
}

// ---------------------------------------------------------------------------------------------- order at the counter
// E flips through the menu (the prompt shows the item and its price in acorns); stop pressing and after a moment the
// order is placed: a few acorns are spent if you have them (it is on the house if you don't), the item pops up on the
// counter at o.at and a line follows. items: [[name, acorns]]. o: { at: [x, y, z], title, label, lines, goods, fl }
const KINDS = 21;
export function order(ik, cx, cz, items, o = {}) {
  const at = o.at || [cx, 1.05, cz + 0.6];
  const g = new THREE.Group(); g.position.set(at[0], at[1], at[2]); g.visible = false; ik.root.add(g);
  const cupM = std('#f4f1ea'), foodM = std('#c98a45'), bagM = std('#b48a5a', { rough: 0.9 });
  const cup = new THREE.Group(); P(cup, C(0.052, 0.04, 0.17), cupM, 0, 0.085, 0); P(cup, C(0.055, 0.055, 0.014), std('#2b2d30'), 0, 0.176, 0); P(cup, C(0.006, 0.006, 0.13, 6), std('#ff5f05'), 0.012, 0.23, 0);
  const plate = new THREE.Group(); P(plate, C(0.15, 0.13, 0.016, 20), std('#f4f1ea'), 0, 0.008, 0); P(plate, SP(0.09, 12, 8), foodM, 0, 0.03, 0).scale.y = 0.55; P(plate, SP(0.03, 8, 6), std('#3c8d3a'), 0.06, 0.05, 0.04);
  const box = new THREE.Group(); P(box, B(0.36, 0.045, 0.36), std('#e8dcc4', { rough: 0.9 }), 0, 0.023, 0); P(box, C(0.1, 0.1, 0.002, 18), std('#c62828'), 0, 0.047, 0);
  const bag = new THREE.Group(); P(bag, B(0.24, 0.3, 0.13), bagM, 0, 0.15, 0); P(bag, B(0.15, 0.06, 0.004), std('#13294b'), 0, 0.18, 0.068); P(bag, new THREE.TorusGeometry(0.05, 0.006, 5, 12, Math.PI), std('#3a2a1c'), 0, 0.3, 0);
  g.add(cup, plate, box, bag);
  const FOODC = ['#c98a45', '#e8b04a', '#b5562a', '#f2d16b', '#8a5a36', '#e9765a', '#d9a441'], CUPC = ['#f4f1ea', '#e8d3b0', '#c9a36d', '#f6c9d8', '#cfe8c9', '#3b2416'];
  const st = { i: -1, t: 0, spot: null, pop: 0, n: 0 };
  const base = o.label || 'Order at the counter';
  const lines = o.lines || ['Enjoy!'];
  ik.spot(o.id || 'order', cx, cz, base, (game, spot, I) => {
    st.spot = spot; st.I = I; st.i = (st.i + 1) % items.length; st.t = 2.4;
    const [nm, c] = items[st.i];
    spot.label = `${nm} (${c} acorn${c === 1 ? '' : 's'}): E next, wait to ${o.goods ? 'buy' : 'order'}`;
    snd(game, 'tick');
    if (first(I, 'shop.orderhint')) say(game, o.title || 'The counter', 'Press E to flip through the menu. Stop on what you want and wait a moment: that is your order.', 5200);
  }, { r: o.r ?? 1.5 });
  ik.onUpdate((dt, t, game) => {
    if (st.pop > 0) { st.pop = Math.max(0, st.pop - dt * 2.5); const k = 1 + Math.sin(st.pop * Math.PI) * 0.35; g.scale.setScalar((1 - st.pop) * k + 0.001); g.rotation.y += dt * 3 * st.pop; }
    if (st.t <= 0) return;
    if (!near(game, st.spot, 2.4)) { st.t = 0; st.i = -1; st.spot.label = base; return; }
    st.t -= dt; if (st.t > 0) return;
    const [nm, c] = items[st.i], I = st.I, free = acorns(game) < c;
    if (!free) pay(game, c);
    const drink = /tea|coffee|latte|brew|drink|shake|beer|soda|milk|chai|mocha|horchata|cappuccino|smoothie|lassi|cider|water|mocktail|float|juice|boba|kombucha|espresso|lemonade/i.test(nm);
    const boxy = /pie|pizza|slice|pack|box|combo|nuggets|dozen|calzone|bucket/i.test(nm);
    let h = 0; for (let k = 0; k < nm.length; k++) h = (h * 31 + nm.charCodeAt(k)) >>> 0;
    cup.visible = !o.goods && drink; box.visible = !o.goods && !drink && boxy; plate.visible = !o.goods && !drink && !boxy; bag.visible = !!o.goods;
    cupM.color.set(CUPC[h % CUPC.length]); foodM.color.set(FOODC[h % FOODC.length]);
    g.visible = true; st.pop = 1; st.n++;
    const ln = lines[(h + st.n) % lines.length];
    say(game, o.title || 'Order up', `${nm}${free ? ', on the house (your acorn pouch is empty)' : ` for ${c} acorn${c === 1 ? '' : 's'}`}. ${ln}`, 5200);
    snd(game, 'bell', 1320, 0.25);
    if (o.fl && first(I, 'shop.tried.' + o.fl)) {
      const n = Object.keys(I.flags).filter(k => k.startsWith('shop.tried.')).length;
      give(game, 6, o.goods ? 'New shop' : 'New taste');
      setTimeout(() => say(game, 'Green Street regular', `That is ${n} of ${KINDS} kinds of counter in town tried.${n >= KINDS ? ' Every single one. Legend.' : ''}`, 3600), 2600);
    }
    st.spot.label = base; st.i = -1;
  });
}

// a tip jar on a counter: one acorn a go; the jar fills up and the staff notice
export function tipJar(ik, x, y, z, o = {}) {
  ik.cyl('glass', x, y, z, 0.07, 0.06, 0.16, { seg: 12 });
  const fill = P(ik.root, C(0.058, 0.052, 0.14, 12), std('#c9a04a', { metal: 0.6, rough: 0.4 }), x, y + 0.07, z); fill.scale.y = 0.15; fill.position.y = y + 0.012;
  ik.text('TIPS', x, y + 0.22, z, { w: 0.16, h: 0.07, ry: o.ry ?? Math.PI, bg: '#f4ead8', fg: '#2b2d30' });
  let n = 0;
  const thanks = o.lines || ['Thank you! That is going straight to the textbook fund.', 'You are a good person. The jar remembers.', 'The whole staff just nodded at you in unison.', 'An acorn! We can almost afford the parking now.'];
  ik.spot('tips', o.sx ?? x, o.sz ?? z - 0.75, 'Drop an acorn in the tip jar', (game, spot, I) => {
    if (acorns(game) < 1) { say(game, 'Tip jar', 'You have no acorns, so you drop in a button. They appreciate the thought.'); snd(game, 'tick'); return; }
    pay(game, 1); n++; fill.scale.y = Math.min(1, 0.15 + n * 0.12); fill.position.y = y + 0.012 + 0.07 * fill.scale.y - 0.01;
    snd(game, 'blip', 1760, 0.08, 'sine', 0.08);
    say(game, 'Tip jar', n === 5 ? 'Five acorns! The staff ring a little bell for you.' : thanks[(n - 1) % thanks.length]);
    if (n === 5) { snd(game, 'success'); if (first(I, 'shop.bigtipper')) give(game, 12, 'Big tipper'); }
  }, { r: 1.0 });
}

// fortune cookies with campus fortunes
const FORTUNES = ['You will find an open seat at Grainger during finals week. Lucky numbers: 2, 2, 5.', 'A squirrel on the Quad already knows your secret.', 'Your bus will arrive exactly when you stop looking for it.', 'The Altgeld chimes will play your song. Slightly off-key.', 'A great wind is in your future. It is coming from the South Farms.', 'You will be handed a flyer on the Quad. You will take it. You will not read it.', 'An unexpected curve will lift you. It will not be on your exam.', 'The corn is listening. The corn has ears.', 'You will get eight hours of sleep. Not in a row.', 'Do not shade the Morrow Plots, and fortune will not shade you.', 'Someone will shout I-L-L today. You know what to do.', 'Your group project partner will reply. In three to five business days.', 'The answer you seek is in the syllabus.', 'Alma Mater welcomes you with open arms. So does this cookie.'];
export function fortune(ik, x, y, z, o = {}) {
  ik.cyl('matte', x, y, z, 0.13, 0.09, 0.06, { color: '#7a1f2b', seg: 16 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; ik.geo('matte', new THREE.SphereGeometry(0.04, 7, 5).scale(1.2, 0.6, 0.8).rotateY(a), x + Math.cos(a) * 0.05, y + 0.07 + (i % 2) * 0.02, z + Math.sin(a) * 0.05, { color: '#e2b66b' }); }
  let i = Math.floor(Math.random() * FORTUNES.length);
  ik.spot('fortune', o.sx ?? x, o.sz ?? z - 0.7, 'Crack open a fortune cookie', (game, spot, I) => {
    snd(game, 'crunch'); say(game, 'Your fortune', FORTUNES[i++ % FORTUNES.length], 6000);
    if (first(I, 'shop.fortune')) give(game, 4, 'Fortune favours you');
  }, { r: 1.0 });
}

// free samples at the grocery: three a visit before the sample lady starts counting
export function samples(ik, x, z, o = {}) {
  ik.table(x, z, 0.8, 0.5, { top: 'plastic', topColor: '#f4f1ea', h: 0.9 });
  ik.boxC('steel', x, 0.9, z, 0.5, 0.02, 0.3, { color: '#cfd3d6' });
  for (let i = 0; i < 8; i++) { const px = x - 0.18 + (i % 4) * 0.12, pz = z - 0.07 + (i >> 2) * 0.14; ik.boxC('matte', px, 0.92, pz, 0.04, 0.04, 0.04, { color: ['#f2b134', '#e96f2c', '#f4f1ea', '#8a5a36'][i % 4] }); ik.tube('wood', [px, 0.94, pz], [px + 0.01, 1.03, pz], 0.003, 4, { color: '#e8d3b0' }); }
  ik.text('FREE SAMPLES', x, 1.32, z, { w: 0.7, h: 0.16, ry: o.ry ?? Math.PI, bg: '#c62828', fg: '#ffffff' });
  ik.tube('metal', [x, 0.9, z + 0.2], [x, 1.24, z + 0.2], 0.008, 5);
  const S = o.items || ['a cube of cheddar on a toothpick', 'one (1) grape', 'a thimble of corn chowder', 'half a dumpling', 'a cracker with something orange on it', 'a sliver of apple from an orchard near Urbana', 'a pretzel stick dipped in mystery mustard'];
  let n = 0, i = Math.floor(Math.random() * S.length);
  ik.spot('samples', x, z - 0.75, 'Try a free sample', (game, spot, I) => {
    n++;
    if (n > 3) { say(game, 'Free samples', n === 4 ? 'The sample lady has started keeping a tally. You back away slowly.' : 'She taps the sign: "one per customer". You have had ' + (n - 1) + '.'); return; }
    snd(game, 'crunch'); say(game, 'Free samples', `You try ${S[i++ % S.length]}. ${['Dinner is served.', 'A full meal, by student standards.', 'You nod thoughtfully, like you might buy it.'][n - 1]}`);
    if (first(I, 'shop.sample')) give(game, 3, 'Free lunch'); else give(game, 1, 'Sample');
  }, { r: 1.1 });
}

// an ATM that reads your acorn balance
export function atm(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry);
  P(g, B(0.6, 1.6, 0.45), std('#3b3f46'), 0, 0.8, 0); P(g, B(0.62, 0.3, 0.47), std(o.color || '#13294b'), 0, 1.75, 0);
  P(g, B(0.4, 0.05, 0.2), std('#1c1c1f'), 0, 0.95, 0.2).rotation.x = 0.4; P(g, B(0.3, 0.015, 0.02), lit('#3fd16a', 1.6), 0, 0.82, 0.23);
  const top = live(g, 0, 1.75, 0.24, 0.56, 0.2, 256, 1.5); label(top, ['ACORN ATM'], '#13294b', '#ffb347');
  const sc = live(g, 0, 1.32, 0.23, 0.44, 0.3, 256, 1.4); label(sc, ['WELCOME', 'press E'], '#0d1b2a', '#7fd0ff');
  ik.solidCircle(x, z, 0.38, 0, 1.9);
  const J = ['Service fee: one stern look.', 'Interest rate: the squirrels are very interested.', 'Withdrawals are dispensed emotionally only.', 'Your acorns are safe here. Mostly. There was an incident with a chipmunk.', 'Tip: acorns grow on trees. Your savings will not.'];
  let i = 0;
  const [sx, sz] = front(x, z, ry, 0.8);
  ik.spot('atm', sx, sz, 'Check your balance at the ATM', (game) => {
    const n = acorns(game); label(sc, ['BALANCE', n.toLocaleString() + ' acorns'], '#0d1b2a', '#7fd0ff'); snd(game, 'blip', 1200, 0.06, 'square', 0.04);
    say(game, 'Acorn ATM', `Balance: ${n.toLocaleString()} acorn${n === 1 ? '' : 's'}. ${n === 0 ? 'The machine prints a tiny receipt that just says "oh no".' : J[i++ % J.length]}`);
  }, { r: 1.1 });
}

// ---------------------------------------------------------------------------------------------- arcade cabinet
// "Squirrel Sprint": a one-button dash across the Quad. E starts, E hops over what rolls at you.
export function arcade(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry), col = o.color || '#13294b';
  P(g, B(0.72, 1.0, 0.7), std(col), 0, 0.5, 0); P(g, B(0.72, 0.95, 0.45), std(col), 0, 1.45, -0.125);
  P(g, B(0.72, 0.06, 0.34), std('#1c1c1f'), 0, 1.03, 0.2).rotation.x = 0.22;
  const btn = P(g, C(0.035, 0.035, 0.03), lit('#ff5f05', 2), -0.14, 1.09, 0.22);
  P(g, C(0.012, 0.012, 0.1, 6), std('#c9c9c9', { metal: 0.8 }), 0.16, 1.11, 0.2); P(g, SP(0.03, 8, 6), std('#c62828'), 0.16, 1.17, 0.2);
  P(g, B(0.04, 1.93, 0.72), std('#ff5f05'), -0.38, 0.965, 0); P(g, B(0.04, 1.93, 0.72), std('#ff5f05'), 0.38, 0.965, 0);
  const mq = live(g, 0, 1.79, 0.101, 0.7, 0.2, 256, 1.7); label(mq, ['SQUIRREL SPRINT'], '#ff5f05', '#13294b');
  const sc = live(g, 0, 1.4, 0.101, 0.62, 0.47, 192, 1.5);
  ik.solidCircle(x, z, 0.5, 0, 1.95);
  const W = sc.W, H = sc.H, GY = H - 26;
  const S = { mode: 'idle', y: 0, vy: 0, obs: [], score: 0, speed: 70, next: 1, spot: null, I: null, hi: 0, lock: 0, bl: 0 };
  const draw = (t) => {
    const c = sc.g; const sky = c.createLinearGradient(0, 0, 0, GY); sky.addColorStop(0, '#13294b'); sky.addColorStop(1, '#ff9a52'); c.fillStyle = sky; c.fillRect(0, 0, W, GY);
    c.fillStyle = '#0d1b2a'; c.beginPath(); c.arc(W * 0.7, GY, 22, Math.PI, 0); c.fill(); c.fillRect(W * 0.7 - 34, GY - 12, 68, 12);          // a dome on the horizon
    c.fillStyle = '#2f6b34'; c.fillRect(0, GY, W, H - GY); c.fillStyle = '#3d7d3a'; for (let i = 0; i < 8; i++) c.fillRect(((i * 31 - t * S.speed) % (W + 20) + W + 20) % (W + 20) - 10, GY + 6 + (i % 3) * 5, 10, 2);
    const sy = GY - 12 - S.y;                                                                                 // the squirrel
    c.fillStyle = '#c0703a'; c.beginPath(); c.ellipse(36, sy + 4, 9, 7, 0, 0, 7); c.fill(); c.beginPath(); c.arc(45, sy - 2, 5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(25, sy - 4, 5, 10, -0.5, 0, 7); c.fill(); c.fillStyle = '#111'; c.fillRect(46, sy - 3, 2, 2);
    for (const ob of S.obs) {
      if (ob.k) { c.strokeStyle = '#f4f1ea'; c.lineWidth = 2; c.beginPath(); c.arc(ob.x + 3, GY - 5, 5, 0, 7); c.stroke(); c.beginPath(); c.arc(ob.x + 13, GY - 5, 5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(ob.x + 3, GY - 5); c.lineTo(ob.x + 8, GY - 12); c.lineTo(ob.x + 13, GY - 5); c.stroke(); }
      else { c.fillStyle = '#f4f1ea'; c.fillRect(ob.x, GY - 13, 11, 13); c.fillStyle = '#c62828'; c.font = '700 9px system-ui'; c.textAlign = 'center'; c.fillText('F', ob.x + 5.5, GY - 3); }
    }
    c.fillStyle = '#ffffff'; c.font = '700 12px system-ui'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText(String(S.score), W - 6, 14);
    c.textAlign = 'left'; c.fillStyle = '#ffb347'; c.fillText('HI ' + S.hi, 6, 14);
    if (S.mode !== 'play') { c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 24, W, 62); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.font = '800 15px system-ui'; c.fillText(S.mode === 'over' ? 'GAME OVER  ' + S.score : 'SQUIRREL SPRINT', W / 2, 48); c.font = '700 11px system-ui'; if (Math.floor(t * 2) % 2) c.fillText('PRESS E', W / 2, 70); }
    sc.flush();
  };
  draw(0);
  const [sx, sz] = front(x, z, ry, 0.85);
  ik.spot(o.id || 'arcade', sx, sz, 'Play Squirrel Sprint', (game, spot, I) => {
    S.spot = spot; S.I = I; S.hi = I.flags['arcade.hi'] || 0;
    if (S.mode !== 'play') {
      if (S.lock > 0) return;
      Object.assign(S, { mode: 'play', y: 0, vy: 0, obs: [], score: 0, speed: 70, next: 0.9 }); spot.label = 'Hop!'; snd(game, 'blip', 660, 0.08, 'square', 0.05);
      if (first(I, 'arcade.played')) give(game, 5, 'First quarter');
    } else if (S.y <= 0.01) { S.vy = 155; snd(game, 'blip', 880, 0.05, 'square', 0.04); }
  }, { r: 1.2 });
  ik.onUpdate((dt, t, game) => {
    dt = Math.min(dt, 0.05); btn.material.color.setRGB(2, 0.75 + 0.5 * Math.sin(t * 6), 0.1);
    if (S.lock > 0) S.lock -= dt;
    if (S.mode !== 'play') { S.bl -= dt; if (S.bl <= 0) { S.bl = 0.5; draw(t); } return; }
    if (!near(game, S.spot, 2.4)) { S.mode = 'idle'; S.spot.label = 'Play Squirrel Sprint'; return; }
    S.vy -= 520 * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; }
    S.next -= dt; if (S.next <= 0) { S.obs.push({ x: W + 10, k: Math.random() < 0.5 ? 1 : 0 }); S.next = 0.95 + Math.random() * 0.9 - Math.min(0.35, S.score * 0.015); }
    let dead = false;
    for (const ob of S.obs) { const px = ob.x; ob.x -= S.speed * dt; const w = ob.k ? 18 : 11; if (ob.x < 46 && ob.x + w > 28 && S.y < 11) dead = true; if (px + w >= 28 && ob.x + w < 28) { S.score++; if (S.score % 5 === 0) S.speed += 9; snd(game, 'tick'); } }
    S.obs = S.obs.filter(ob => ob.x > -24);
    if (dead) {
      S.mode = 'over'; S.lock = 0.7; S.spot.label = 'Play again'; snd(game, 'thud');
      const I = S.I, best = Math.max(S.hi, S.score); if (S.score > S.hi) { I.setFlag('arcade.hi', S.score); S.hi = S.score; }
      say(game, 'Squirrel Sprint', `${S.score} hop${S.score === 1 ? '' : 's'}. ${S.score >= 20 ? 'The squirrels of the Quad salute you.' : S.score >= 10 ? 'A bike rack could not stop you. A midterm did.' : S.score >= 3 ? 'Flattened by a bike on the Quad. Relatable.' : 'That was fast. Like, concerningly fast.'} Best: ${best}.`);
      if (S.score >= 10 && first(I, 'arcade.ten')) give(game, 12, 'Squirrel Sprint: 10');
      if (S.score >= 25 && first(I, 'arcade.25')) give(game, 25, 'Squirrel Sprint: 25');
    }
    draw(t);
  });
}

// ---------------------------------------------------------------------------------------------- darts
// A board on a wall at (x, y, z) facing ry. E to start; the aim wanders; E throws where it is. Three darts a round.
export function darts(ik, x, y, z, ry, o = {}) {
  const g = group(ik, x, z, ry);
  P(g, B(1.0, 1.5, 0.04), std('#2b1b12'), 0, y - 0.2, 0.02);
  const bd = live(g, 0, y, 0.045, 0.84, 0.84, 256, 1.1), sb = live(g, 0, y - 0.66, 0.045, 0.84, 0.22, 256, 1.3);
  const S = { on: false, hits: [], total: 0, t: 0, cx: 0.5, cy: 0.5, spot: null, lock: 0 };
  const ring = (r) => r < 0.07 ? 50 : r < 0.16 ? 25 : r < 0.5 ? 20 : r < 0.75 ? 10 : r <= 1 ? 5 : 0;
  const draw = () => {
    const c = bd.g, W = bd.W, R = W * 0.46; c.fillStyle = '#1c1c1f'; c.fillRect(0, 0, W, W);
    [[1, '#13294b'], [0.75, '#f4ead8'], [0.5, '#ff5f05'], [0.16, '#2f6b34'], [0.07, '#c62828']].forEach(([k, col]) => { c.fillStyle = col; c.beginPath(); c.arc(W / 2, W / 2, R * k, 0, 7); c.fill(); });
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * R * 0.16, W / 2 + Math.sin(a) * R * 0.16); c.lineTo(W / 2 + Math.cos(a) * R, W / 2 + Math.sin(a) * R); c.stroke(); }
    for (const [hx, hy] of S.hits) { c.fillStyle = '#111'; c.beginPath(); c.arc(hx * W, hy * W, 6, 0, 7); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(hx * W, hy * W, 3, 0, 7); c.fill(); }
    if (S.on) { const ax = S.cx * W, ay = S.cy * W; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 12, 0, 7); c.moveTo(ax - 18, ay); c.lineTo(ax + 18, ay); c.moveTo(ax, ay - 18); c.lineTo(ax, ay + 18); c.stroke(); }
    bd.flush();
  };
  const board = (txt) => label(sb, [txt], '#101214', '#ffb347');
  draw(); board('DARTS  E to play');
  const [sx, sz] = front(x, z, ry, o.d ?? 1.7);
  ik.spot('darts', sx, sz, 'Play darts', (game, spot, I) => {
    S.spot = spot; if (S.lock > 0) return;
    if (!S.on) { S.on = true; S.hits = []; S.total = 0; spot.label = 'Throw!'; board('3 darts  0'); snd(game, 'tick'); return; }
    const jx = (Math.random() - 0.5) * 0.03, jy = (Math.random() - 0.5) * 0.03, hx = S.cx + jx, hy = S.cy + jy;
    const sc = ring(Math.hypot(hx - 0.5, hy - 0.5) / 0.46); S.hits.push([hx, hy]); S.total += sc; snd(game, sc >= 50 ? 'success' : 'thud');
    board(`${3 - S.hits.length} left  ${S.total}`);
    if (S.hits.length >= 3) {
      S.on = false; S.lock = 1.2; spot.label = 'Play darts'; draw();
      const best = Math.max(I.flags['darts.hi'] || 0, S.total); if (S.total > (I.flags['darts.hi'] || 0)) I.setFlag('darts.hi', S.total);
      say(game, 'Darts', `${S.total} points. ${S.total >= 120 ? 'Three in the middle. Somebody buy this legend a root beer.' : S.total >= 75 ? 'Solid. The regulars at the bar nod.' : S.total >= 40 ? 'Respectable, for someone with a 9 am tomorrow.' : S.total > 0 ? 'The board survived. So did the wall. Mostly.' : 'Three darts, zero board. The wall has feelings too.'} Best: ${best}.`);
      board(`${S.total}  best ${best}`);
      if (first(I, 'darts.played')) give(game, 4, 'First darts'); if (S.total >= 75 && first(I, 'darts.75')) give(game, 10, 'Sharp shooter');
    }
  }, { r: 1.2 });
  ik.onUpdate((dt, t, game) => {
    if (S.lock > 0) S.lock -= dt;
    if (!S.on) return;
    if (!near(game, S.spot, 2.6)) { S.on = false; S.spot.label = 'Play darts'; board('DARTS  E to play'); draw(); return; }
    S.t += dt; S.cx = 0.5 + 0.4 * Math.sin(S.t * 2.3); S.cy = 0.5 + 0.4 * Math.sin(S.t * 3.1 + 1); draw();
  });
}

// ---------------------------------------------------------------------------------------------- claw machine
const PLUSH = [['a plush squirrel', '#c0703a'], ['a plush ear of corn', '#f2c94c'], ['a Block I pillow', '#ff5f05'], ['a tiny plush Alma Mater', '#7a9a8a'], ['a plush Morrow Plot (it is a green square)', '#3d7d3a']];
export function claw(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry), col = o.color || '#c62828';
  P(g, B(0.92, 0.75, 0.82), std(col), 0, 0.375, 0); P(g, B(0.92, 0.2, 0.82), std(col), 0, 1.87, 0);
  for (const [px, pz] of [[-0.43, -0.38], [0.43, -0.38], [0.43, 0.38], [-0.43, 0.38]]) P(g, B(0.05, 1.02, 0.05), std('#e8e8e8', { metal: 0.6 }), px, 1.26, pz);
  P(g, B(0.86, 1.02, 0.76), glassM(), 0, 1.26, 0); P(g, B(0.84, 0.04, 0.74), std('#f6c9d8'), 0, 0.77, 0);
  const mq = live(g, 0, 1.87, 0.412, 0.86, 0.17, 256, 1.7); label(mq, ['ACORN GRABBER'], '#ffd24a', '#7a1f2b');
  P(g, B(0.3, 0.2, 0.02), lit('#111111', 1), 0.25, 0.3, 0.412); P(g, C(0.012, 0.012, 0.09, 6), std('#c9c9c9', { metal: 0.8 }), -0.2, 0.8, 0.44); P(g, SP(0.028, 8, 6), std('#13294b'), -0.2, 0.85, 0.44);
  const toys = PLUSH.map(([, c], i) => { const m = P(g, SP(0.075, 10, 8), std(c, { rough: 0.95 }), -0.3 + i * 0.15, 0.865, 0.02 + (i % 2) * 0.06); P(m, SP(0.03, 6, 5), std(c, { rough: 0.95 }), 0.03, 0.06, 0); P(m, SP(0.03, 6, 5), std(c, { rough: 0.95 }), -0.03, 0.06, 0); return m; });
  P(g, B(0.8, 0.03, 0.03), std('#8a8f94', { metal: 0.8 }), 0, 1.74, 0.03);
  const cg = new THREE.Group(); cg.position.set(0, 1.7, 0.03); g.add(cg);
  const cord = P(cg, C(0.006, 0.006, 1, 5), std('#555'), 0, 0.02, 0); P(cg, C(0.05, 0.02, 0.06, 8), std('#c9c9c9', { metal: 0.9, rough: 0.3 }), 0, -0.03, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; const f = P(cg, B(0.012, 0.1, 0.012), std('#c9c9c9', { metal: 0.9, rough: 0.3 }), Math.cos(a) * 0.045, -0.1, Math.sin(a) * 0.045); f.rotation.z = Math.cos(a) * 0.35; f.rotation.x = -Math.sin(a) * 0.35; }
  ik.solidCircle(x, z, 0.58, 0, 2);
  const S = { ph: 'idle', t: 0, win: -1, sweep: 0, back: 0 };
  const [sx, sz] = front(x, z, ry, 0.98);
  ik.spot('claw', sx, sz, 'Try the claw (1 acorn)', (game, spot, I) => {
    if (S.ph !== 'idle') return;
    S.I = I; if (acorns(game) >= 1) pay(game, 1); else say(game, 'Acorn Grabber', 'No acorns? The machine feels sorry for you. This one is free.', 2200);
    let best = -1, bd = 0.034; toys.forEach((m, i) => { const d = Math.abs(m.position.x - cg.position.x); if (m.visible && d < bd) { bd = d; best = i; } });
    S.win = best; S.ph = 'drop'; S.t = 0; snd(game, 'blip', 440, 0.3, 'sawtooth', 0.03);
  }, { r: 1.2 });
  ik.onUpdate((dt, t, game) => {
    if (S.back > 0) { S.back -= dt; if (S.back <= 0) toys.forEach(m => { m.visible = true; }); }
    if (S.ph === 'idle') { S.sweep += dt; cg.position.x = 0.33 * Math.sin(S.sweep * 2.0); cord.scale.y = 0.04; cord.position.y = 0.02; return; }
    S.t += dt; const k = S.ph === 'drop' ? Math.min(1, S.t / 0.7) : 1 - Math.min(1, S.t / 0.8), yy = 1.7 - 0.66 * k;
    cg.position.y = yy; cord.scale.y = Math.max(0.04, 1.74 - yy); cord.position.y = (1.74 - yy) / 2;
    if (S.win >= 0 && S.ph === 'rise') { toys[S.win].position.y = yy - 0.17; toys[S.win].position.x = cg.position.x; }
    if (S.ph === 'drop' && S.t >= 0.7) { S.ph = 'rise'; S.t = 0; }
    else if (S.ph === 'rise' && S.t >= 0.8) {
      S.ph = 'idle'; const I = S.I;
      if (S.win >= 0) {
        const m = toys[S.win]; m.visible = false; m.position.set(-0.3 + S.win * 0.15, 0.865, 0.02 + (S.win % 2) * 0.06); S.back = 6;
        const got = (I.flags['claw.got'] || 0) | (1 << S.win), isNew = got !== (I.flags['claw.got'] || 0); I.setFlag('claw.got', got);
        const n = PLUSH.filter((p, i) => got & (1 << i)).length;
        say(game, 'Acorn Grabber', `You won ${PLUSH[S.win][0]}! ${isNew ? `Collection: ${n} of ${PLUSH.length}.` : 'You already have one. Now it has a friend.'}`); snd(game, 'success');
        if (isNew) give(game, n === PLUSH.length ? 25 : n === 1 ? 10 : 4, n === PLUSH.length ? 'Every plush in town' : 'Claw win');
      } else { say(game, 'Acorn Grabber', ['So close. The claw has the grip strength of a tired freshman.', 'It grabbed air. Very good air, though.', 'The squirrel plush looks at you. It knows.', 'The claw opens at the top, dramatically, holding nothing.'][Math.floor(Math.random() * 4)], 3200); snd(game, 'thud'); }
    }
  });
}

// ---------------------------------------------------------------------------------------------- jukebox
const TRACKS = [['Corn Belt Lullaby', 'The Morrow Plots', '#f2c94c', [392, 494, 587, 494, 440, 392]], ['Green Street at 2 a.m.', 'Late Night Slice', '#ff5fa2', [330, 330, 392, 440, 392, 330]], ['Eleven Fifty-Nine', 'The Deadlines', '#c62828', [523, 494, 523, 587, 659, 784]], ['The 22 Is Not Coming', 'Bus Stop Choir', '#3b7dd8', [294, 349, 440, 349, 294, 262]], ['Chimes at Noon (Remix)', 'DJ Carillon', '#7fd0ff', [659, 523, 587, 392, 392, 587]], ['Squirrel on the Quad', 'The Acorn Economy', '#ff5f05', [440, 554, 659, 554, 659, 880]], ['South Farms Breeze', 'Wind from the South', '#3d7d3a', [262, 330, 392, 330, 294, 262]], ['Unofficial Anthem of Finals Week', 'Fourth Floor Grainger', '#5b3a7a', [349, 415, 523, 415, 349, 311]]];
export function jukebox(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry);
  P(g, B(0.82, 1.15, 0.5), std('#5b3a24'), 0, 0.575, 0); const arch = P(g, C(0.41, 0.41, 0.5, 20, 1), std('#5b3a24'), 0, 1.15, 0); arch.rotation.x = Math.PI / 2;
  const glowM = lit('#ffb347', 2); P(g, new THREE.TorusGeometry(0.36, 0.035, 8, 20, Math.PI), glowM, 0, 1.15, 0.255);
  for (const sx of [-0.36, 0.36]) P(g, B(0.07, 1.1, 0.02), glowM, sx, 0.6, 0.255);
  P(g, B(0.56, 0.3, 0.02), std('#1c1c1f'), 0, 0.32, 0.255);
  const sc = live(g, 0, 0.95, 0.256, 0.6, 0.4, 256, 1.4); label(sc, ['JUKEBOX', 'press E'], '#1c1410', '#ffb347', 'Georgia, serif');
  ik.solidCircle(x, z, 0.5, 0, 1.7);
  let i = -1, beat = 1.5; const base = new THREE.Color('#ffb347');
  const [sx, sz] = front(x, z, ry, 0.85);
  ik.spot('jukebox', sx, sz, 'Pick a song on the jukebox', (game, spot, I) => {
    i = (i + 1) % TRACKS.length; const [nm, by, c, notes] = TRACKS[i]; base.set(c); beat = 2 + (i % 3);
    label(sc, [nm, by], '#1c1410', c, 'Georgia, serif'); tune(game, notes, 170);
    say(game, 'Now playing', `"${nm}" by ${by}. ${['The whole room pretends not to hum along.', 'Someone in the back yells "TURN IT UP".', 'A classic. Allegedly.', 'This one goes out to everyone with an 8 am.'][i % 4]}`);
    if (first(I, 'shop.jukebox')) give(game, 4, 'DJ for a night');
    if (i === TRACKS.length - 1 && first(I, 'shop.jukeall')) give(game, 10, 'Played the whole jukebox');
  }, { r: 1.2 });
  ik.onUpdate((dt, t) => { const k = 1.5 + (i < 0 ? 0.3 * Math.sin(t * 2) : 0.9 * Math.abs(Math.sin(t * beat * 2))); glowM.color.copy(base).multiplyScalar(k); });
}

// ---------------------------------------------------------------------------------------------- photo booth
export function photoBooth(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry), col = o.color || '#7a1f2b';
  P(g, B(1.3, 2.05, 0.08), std(col), 0, 1.025, -0.5); P(g, B(0.08, 2.05, 1.0), std(col), -0.65, 1.025, 0); P(g, B(1.3, 0.1, 1.08), std(col), 0, 2.05, -0.04);
  P(g, B(0.5, 1.5, 0.03), std('#13294b', { rough: 0.95 }), 0.36, 1.25, 0.48); P(g, B(0.6, 0.45, 0.4), std('#2b2d30'), -0.2, 0.225, -0.2);
  const fl = P(g, B(0.5, 0.12, 0.02), lit('#fff6ea', 1.2), -0.2, 1.75, -0.45);
  const sc = live(g, -0.2, 1.4, -0.455, 0.5, 0.36, 256, 1.3); label(sc, ['PHOTOS', '4 poses'], '#101214', '#ffffff');
  const sign = live(g, 0, 2.2, 0.5, 1.2, 0.2, 256, 1.6); label(sign, ['PHOTO BOOTH'], col, '#ffd24a');
  ik.solidBox(x - 0.75, z - 0.6, x + 0.75, z + 0.6, 0, 0.01);   // (walk in freely; the walls are thin)
  const POSE = ['a serious face', 'a peace sign', 'the I-L-L arms', 'mid-sneeze', 'eyes closed', 'pointing at nothing', 'an accidental masterpiece', 'half out of frame', 'a perfect smile (the only one)', 'the "is it on?" lean'];
  const S = { t: 0, n: 0, spot: null };
  const [sx, sz] = front(x, z, ry, 0.9);
  ik.spot('photobooth', sx, sz, 'Take photo booth pictures', (game, spot, I) => { if (S.t > 0) return; S.t = 3.2; S.n = 0; S.spot = spot; S.I = I; label(sc, ['3'], '#101214', '#ffffff'); snd(game, 'tick'); }, { r: 1.3 });
  ik.onUpdate((dt, t, game) => {
    fl.material.color.setScalar(Math.max(1.2, fl.material.color.r - dt * 60));
    if (S.t <= 0) return;
    const b = Math.ceil(S.t); S.t -= dt; const a = Math.ceil(S.t);
    if (a !== b && a > 0) { label(sc, [a <= 0 ? '' : String(a)], '#101214', '#ffffff'); snd(game, 'tick'); }
    if (S.t <= 0) {
      fl.material.color.setScalar(40); snd(game, 'blip', 1800, 0.05, 'square', 0.06);
      const p = []; while (p.length < 4) { const q = POSE[Math.floor(Math.random() * POSE.length)]; if (!p.includes(q)) p.push(q); }
      label(sc, ['SMILE!'], '#ffffff', '#101214');
      say(game, 'Photo booth', `Your strip: ${p.join(', ')}. It is going on the fridge.`, 6000);
      if (first(S.I, 'shop.photobooth')) give(game, 5, 'Say cheese');
    }
  });
}

// ---------------------------------------------------------------------------------------------- laundromat
// a row of n front-loaders starting at (x, z), stepping by (dx, dz), facing ry; the drums turn, and you can start one
export function washers(ik, x, z, n, ry, dx, dz, o = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#2a3440'; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill();
  ['#ff5f05', '#f4f1ea', '#13294b', '#3d7d3a', '#f2c94c', '#c62828'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.ellipse(64 + Math.cos(i * 1.05) * 26, 64 + Math.sin(i * 1.05) * 26, 22, 12, i * 1.05 + 0.6, 0, 7); c.fill(); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const bodyG = B(0.68, 0.92, 0.64), bodyM = std(o.color || '#f1f1ef', { rough: 0.4 }), drumG = new THREE.CircleGeometry(0.2, 24), drumM = new THREE.MeshBasicMaterial({ map: tex }), ringG = new THREE.TorusGeometry(0.22, 0.03, 8, 24), ringM = std('#c9c9c9', { metal: 0.9, rough: 0.25 }), dotG = B(0.3, 0.05, 0.01);
  const M = [];
  for (let i = 0; i < n; i++) {
    const px = x + dx * i, pz = z + dz * i, g = group(ik, px, pz, ry);
    P(g, bodyG, bodyM, 0, 0.46, 0); const d = P(g, drumG, drumM, 0, 0.45, 0.322); P(g, ringG, ringM, 0, 0.45, 0.325);
    const led = P(g, dotG, lit('#3fd16a', 1.6), 0.1, 0.84, 0.322);
    ik.solidBox(px - 0.36, pz - 0.36, px + 0.36, pz + 0.36, 0, 0.92);
    M.push({ d, led, v: i % 3 === 1 ? 5 : 0, run: i % 3 === 1 ? 1e9 : 0 });
  }
  const free = M.filter(m => !m.run), DONE = ['You put in twelve socks and got back eleven. The machine keeps one. That is the deal.', 'Everything is clean. One white shirt is now Illini orange. Bold look.', 'Clean! You find a mystery sock that is not yours. It is a trade.', 'Warm, fresh, and slightly smaller than before.'];
  let k = 0;
  const mid = Math.floor(n / 2), [sx, sz] = front(x + dx * mid, z + dz * mid, ry, 0.95);
  ik.spot('wash', sx, sz, 'Start a load of laundry', (game, spot, I) => {
    const m = free.find(q => !q.run); if (!m) { say(game, 'Laundromat', 'Every machine is going. You are now part of the great laundromat wait.'); return; }
    m.run = 9; m.game = game; snd(game, 'blip', 300, 0.3, 'sawtooth', 0.04);
    say(game, 'Laundromat', 'You load the washer and it rumbles to life. Nine seconds, in laundromat time.', 3000);
    if (first(I, 'shop.laundry')) give(game, 5, 'Clean clothes');
  }, { r: 1.6 });
  ik.onUpdate((dt) => {
    for (const m of M) {
      m.v += ((m.run > 0 ? 9 : 0) - m.v) * Math.min(1, dt * 1.5); m.d.rotation.z -= m.v * dt;
      m.led.material.color.setRGB(m.run > 0 ? 2.2 : 0.3, m.run > 0 ? 0.9 : 1.8, 0.3);
      if (m.run > 0 && m.run < 1e8) { m.run -= dt; if (m.run <= 0) { m.run = 0; snd(m.game, 'bell', 1568, 0.3); say(m.game, 'Ding!', DONE[k++ % DONE.length]); } }
    }
  });
}

// ---------------------------------------------------------------------------------------------- gym: a heavy bag
export function punchBag(ik, x, z, H, o = {}) {
  const g = group(ik, x, z, 0, H - 0.05);
  P(g, C(0.01, 0.01, 0.9, 5), std('#555', { metal: 0.8 }), 0, -0.45, 0); P(g, C(0.19, 0.19, 1.1, 16), std(o.color || '#7a1f2b', { rough: 0.5 }), 0, -1.45, 0);
  P(g, C(0.195, 0.195, 0.1, 16), std('#1c1c1f'), 0, -1.2, 0);
  const S = { a: 0, v: 0, combo: 0, last: -9, t: 0, dir: 1 };
  ik.spot('bag', x, z - 0.8, 'Hit the heavy bag', (game, spot, I) => {
    S.dir = -S.dir; S.v += 2.2 * S.dir; S.combo = S.t - S.last < 1.1 ? S.combo + 1 : 1; S.last = S.t; snd(game, 'thud');
    spot.label = `Hit the heavy bag (combo ${S.combo})`;
    if (S.combo === 10) { say(game, 'Heavy bag', 'Ten-hit combo! The bag files a complaint with the front desk.'); snd(game, 'success'); if (first(I, 'shop.bag10')) give(game, 10, 'Ten-hit combo'); }
    else if (S.combo === 25) { say(game, 'Heavy bag', 'Twenty-five! Somewhere a trainer sheds a single proud tear.'); if (first(I, 'shop.bag25')) give(game, 15, 'Twenty-five hit combo'); }
    else if (S.combo === 1) say(game, 'Heavy bag', 'Keep hitting: a hit every second keeps the combo alive.', 2200);
  }, { r: 1.2 });
  ik.onUpdate((dt) => { S.t += dt; S.v += (-S.a * 14 - S.v * 1.6) * dt; S.a += S.v * dt; g.rotation.x = S.a * 0.35; g.rotation.z = S.a * 0.15; });
}

// a friendly dog that wags (vets, pet-friendly shops)
export function dog(ik, x, z, ry, o = {}) {
  const g = group(ik, x, z, ry), m = std(o.color || '#c9a36d', { rough: 0.95 }), d = std('#3a2a1c', { rough: 0.9 });
  P(g, B(0.26, 0.24, 0.5), m, 0, 0.36, 0); const head = P(g, B(0.22, 0.2, 0.22), m, 0, 0.56, 0.3); P(head, B(0.12, 0.09, 0.1), m, 0, -0.04, 0.15); P(head, B(0.05, 0.04, 0.03), d, 0, 0, 0.21);
  for (const s of [-1, 1]) { P(head, B(0.05, 0.14, 0.1), d, s * 0.12, 0.02, -0.02); P(head, B(0.03, 0.03, 0.02), d, s * 0.05, 0.04, 0.115); for (const fz of [-0.18, 0.18]) P(g, B(0.07, 0.26, 0.07), m, s * 0.09, 0.13, fz); }
  const tail = new THREE.Group(); tail.position.set(0, 0.46, -0.25); g.add(tail); P(tail, B(0.04, 0.22, 0.04), m, 0, 0.1, -0.02).rotation.x = -0.5;
  let wag = 0;
  const L = o.lines || ['Tail: maximum wag. You have been approved.', 'He leans his whole weight on your leg. You live here now.', 'She brings you a slightly damp tennis ball. An honour.', 'Good dog. The best dog. A scholar and a gentleman.'];
  quip(ik, 'dog', x, z, o.label || 'Pet the dog', L, { title: o.name || 'A very good dog', first: 5, key: 'dog', why: 'Pet the dog', r: 1.3, then: (game) => { wag = 3; snd(game, 'blip', 520, 0.09, 'square', 0.05); setTimeout(() => snd(game, 'blip', 620, 0.09, 'square', 0.05), 160); } });
  ik.onUpdate((dt, t) => { wag = Math.max(0, wag - dt); tail.rotation.z = Math.sin(t * (wag > 0 ? 22 : 5)) * (wag > 0 ? 0.7 : 0.25); head.rotation.z = wag > 0 ? Math.sin(t * 6) * 0.15 : 0; });
}

// a globe you can spin (travel agents, libraries)
export function globe(ik, x, y, z, o = {}) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#2b6cb0'; c.fillRect(0, 0, 256, 128);
  let s = 7; const rr = () => ((s = (s * 16807) % 2147483647) / 2147483647); c.fillStyle = '#4c9a5a'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(rr() * 256, 20 + rr() * 88, 8 + rr() * 26, 6 + rr() * 14, rr() * 3, 0, 7); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const g = group(ik, x, z, 0, y); P(g, C(0.1, 0.13, 0.03, 16), std('#5b3a24'), 0, 0.015, 0); P(g, C(0.012, 0.012, 0.12, 6), std('#c9a04a', { metal: 0.8 }), 0, 0.08, 0);
  const ball = P(g, SP(0.17, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), 0, 0.3, 0); ball.rotation.z = 0.4;
  let v = 0.3, pend = null;
  const D = o.places || ['Rantoul. Adventure awaits, twenty minutes north.', 'the middle of the Pacific. Pack a snorkel.', 'Urbana. You are already there. Economical!', 'Antarctica. Still warmer than waiting for the bus in January.', 'a small town in Italy that also, somehow, has a Green Street.', 'Chicago. Everyone you know says they are "from Chicago" (Naperville).', 'Savoy. There is a movie theatre. You are sold.', 'the exact spot on the Quad where you are standing in the simulator. Spooky.'];
  let i = Math.floor(Math.random() * D.length);
  ik.spot('globe', o.sx ?? x, o.sz ?? z - 0.8, 'Spin the globe', (game, spot, I) => { if (pend) return; v = 14; pend = { t: 1.8, game, I }; snd(game, 'whoosh'); }, { r: 1.1 });
  ik.onUpdate((dt) => { v += (0.3 - v) * Math.min(1, dt * 1.6); ball.rotation.y += v * dt; if (pend) { pend.t -= dt; if (pend.t <= 0) { say(pend.game, 'Your finger lands on...', D[i++ % D.length]); if (first(pend.I, 'shop.globe')) give(pend.game, 4, 'World traveller'); pend = null; } } });
}

// a pop quiz: E asks, E again answers
const QUIZ = [['What is the oldest experimental crop field in the Americas?', 'The Morrow Plots, right here on campus. Do not shade them.'], ['Which campus library was built underground so it would not shade the corn?', 'The Undergraduate Library, next to the Morrow Plots.'], ['Someone shouts "I-L-L!". You shout...?', '"I-N-I!" Full marks.'], ['Which bronze statue greets campus with open arms?', 'Alma Mater, by Lorado Taft, flanked by Labor and Learning.'], ['Which early web browser was built at NCSA here in 1993?', 'Mosaic. You are welcome, internet.'], ['Which Illinois professor made the first practical visible LED?', 'Nick Holonyak Jr., in 1962.'], ['What are the school colours?', 'Orange and blue. This one was a freebie.'], ['What rings every quarter hour from Altgeld Hall?', 'The Altgeld chimes.']];
export function quiz(ik, x, z, o = {}) {
  let i = Math.floor(Math.random() * QUIZ.length), open = false, n = 0;
  ik.spot('quiz', x, z, o.label || 'Take the pop quiz', (game, spot, I) => {
    if (!open) { open = true; spot.label = 'Reveal the answer'; say(game, 'Pop quiz', QUIZ[i % QUIZ.length][0], 7000); snd(game, 'tick'); return; }
    open = false; spot.label = o.label || 'Take the pop quiz'; n++; say(game, 'Answer', QUIZ[i++ % QUIZ.length][1], 6000); snd(game, 'blip', 988, 0.12);
    if (first(I, 'shop.quiz')) give(game, 4, 'Pop quiz'); else if (n === QUIZ.length && first(I, 'shop.quizall')) give(game, 12, 'Aced every question');
  }, { r: o.r ?? 1.3 });
}

// a desk bell: ding it enough and somebody reacts
export function bell(ik, x, y, z, o = {}) {
  ik.cyl('chrome', x, y, z, 0.06, 0.07, 0.012, { color: '#1c1c1f', seg: 12 }); ik.geo('chrome', new THREE.SphereGeometry(0.055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), x, y + 0.012, z, { color: '#d9d9d9' }); ik.cyl('chrome', x, y + 0.065, z, 0.01, 0.01, 0.02, { seg: 6 });
  let n = 0; const L = o.lines || ['Ding.', 'Ding! Somebody in the back says "one second!"', 'Ding ding. The "one second" has been going for a while.', 'DING. A head pops out, sees you, and vanishes again.', 'Okay, okay! They are coming. Probably.'];
  ik.spot('bell', o.sx ?? x, o.sz ?? z - 0.7, 'Ring the bell', (game, spot, I) => { snd(game, 'bell', 1760 + (n % 3) * 120, 0.3); say(game, 'Desk bell', L[Math.min(n, L.length - 1)], 2600); n++; if (n === 5 && first(I, 'shop.bell5')) give(game, 5, 'Persistent'); }, { r: 1.0 });
}
