// The campus shop: spend acorns on hoverboard decks, board glows, trails, bike paints and hats, in four rarities.
// Some items can't be bought, only earned: by semester (sem: the credit-hour ladder in src/progress.js says which
// semester gives which, and from then on they are yours), or by secrets, all gold medals, an ace, a perfect songbook,
// helping every student and a few journal goals. The Shop tab has a live 3D preview (shoppreview.js) that tries the selected item on your own
// board, bike or head. Equipped looks run every frame with no allocation: uniforms on three patched materials
// (shopfx.js), one pooled trail system (trails.js) and self-animating hats (hats.js).
import * as THREE from 'three';
import { ACORN } from './ui.js';
import { U } from '../env.js';
import { fitHat } from '../people.js';
import { patchDeck, patchGlow, patchPaint, glowSample, deckArt, DECK_ART } from './shopfx.js';
import { buildHat as makeHat } from './hats.js';
import { TrailFX } from './trails.js';
import { ShopPreview } from './shoppreview.js';
import { bus } from '../bus.js';
import { SEMESTERS, semesterOf, creditHours, semLabel, PER } from '../progress.js';

export const CATS = [['deck', 'Decks'], ['glow', 'Glows'], ['trail', 'Trails'], ['bike', 'Bike paint'], ['hat', 'Hats']];
export const RARITIES = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
const I = (cat) => (id, name, r, price, d, o = {}) => ({ id, cat, name, r, price, d, ...o });
const D = I('deck'), G = I('glow'), T = I('trail'), K = I('bike'), H = I('hat');
// price: 0 = yours from the start, -1 = earned only (hint says how, or the semester that gives it)
export const ITEMS = [
  D('classic', 'Illini Classic', 'common', 0, 'The original: graphite grip, orange rails, navy belly.'),
  D('prairie', 'Prairie Quilt', 'common', 400, 'Champaign County from thirty thousand feet: corn, beans and a lazy creek.', { rm: [0.82, 0] }),
  D('altgeld', 'Altgeld Sandstone', 'common', 500, 'Warm sandstone carved with a row of pointed arches, like the bell tower.', { rm: [0.88, 0], bump: 0.9 }),
  D('sunset', 'Golden Hour', 'rare', 900, 'A striped sun going down behind the towers.', { rm: [0.32, 0.15] }),
  D('stripes', 'Victory Stripes', 'rare', 900, 'Cream, orange and navy racing livery. Fast standing still.', { rm: [0.2, 0.1], bump: 0.25 }),
  D('midnight', 'Midnight Carbon', 'rare', 1000, 'Woven carbon fibre with ice-blue pinstripes.', { rm: [0.24, 0.55], bump: 0.2 }),
  D('walnut', 'Walnut Inlay', 'rare', 1100, 'Hand-rubbed walnut with maple and brass marquetry.', { rm: [0.4, 0], bump: 0.3 }),
  D('pixel', '8-Bit Dusk', 'rare', 1200, 'A dithered sunset and a row of pixel acorns. Press start.', { rm: [0.6, 0], bump: 0.3 }),
  D('golden', '24k Gold', 'epic', 2500, 'Engraved scrollwork in solid gold that throws sparks of light as you turn.', { fx: 7, A: '#fff0b8', rm: [0.2, 1], bump: 0.12, tags: ['Glitter'] }),
  D('grid', 'Neon Grid', 'epic', 2800, 'Retro grid lines that race by faster the faster you ride.', { fx: 4, A: '#ff3cc8', B: '#38e0ff', C: '#06041a', rm: [0.35, 0.3], bump: 0.2, tags: ['Animated', 'Glows at night'] }),
  D('holo', 'Holo Foil', 'epic', 3000, 'Shifts through the whole rainbow as you lean, turn and climb.', { fx: 1, rm: [0.16, 0.85], bump: 0.08, tags: ['Iridescent'] }),
  D('chrome', 'Liquid Chrome', 'epic', 3200, 'A perfect mirror with a slow ripple running through it.', { fx: 5, A: '#bfe6ff', rm: [0.035, 1], bump: 0, tags: ['Mirror', 'Animated'] }),
  D('lava', 'Magma Flow', 'epic', 3500, 'A cooling crust drifting over rivers of molten rock.', { fx: 3, A: '#ff2a00', B: '#ffd040', C: '#2a0800', rm: [0.85, 0], bump: 0.6, tags: ['Animated', 'Glows at night'] }),
  D('galaxy', 'Deep Field', 'legendary', 6000, 'A slice of the night sky, nebulas and all, drifting nose to tail.', { fx: 2, A: '#8a3cff', B: '#21a8ff', C: '#03040f', rm: [0.3, 0.2], bump: 0.15, tags: ['Animated', 'Glows at night'] }),
  D('fairway', 'Fairway', 'rare', -1, 'Freshly mowed stripes with a basket on the nose.', { rm: [0.75, 0], hint: 'Shoot under par on a full round of Quad disc golf' }),
  D('pinto', 'Pinto Bean', 'epic', -1, 'Soft piebald fur. A thank-you from a certain squirrel.', { rm: [0.9, 0], bump: 0.4, hint: 'A secret gift from a certain squirrel', prog: 'pinto' }),
  D('aurora', 'Aurora', 'legendary', -1, 'Northern lights rippling across the deck.', { fx: 6, A: '#3dffb0', B: '#b45cff', C: '#050a1c', rm: [0.35, 0.1], bump: 0.15, tags: ['Animated', 'Glows at night'], hint: 'Win gold on every hoverboard ring race' }),
  D('laude', 'Summa Cum Laude', 'legendary', -1, 'Navy and gold foil: a laurel wreath round an acorn, for the graduate who saw all of campus.', { fx: 7, A: '#fff0b8', rm: [0.3, 0.5], bump: 0.15, tags: ['Gold foil', 'Glitter'] }),

  G('cyan', 'Ion Cyan', 'common', 0, 'Cool ion blue. Standard issue.', { ca: '#6bdcff' }),
  G('orange', 'Illini Orange', 'common', 300, 'Pads and rails in a warm orange.', { gm: 0, ca: '#ff6a10' }),
  G('lime', 'Glowstick', 'common', 350, 'Snap, shake, ride.', { gm: 0, ca: '#9dff4a' }),
  G('rose', 'Rose', 'common', 400, 'A soft pink glow.', { gm: 0, ca: '#ff5c9d' }),
  G('gold', 'Chime Gold', 'rare', 700, 'Breathes slowly in and out, like a bell fading.', { gm: 1, ca: '#ffc840', tags: ['Pulse'] }),
  G('violet', 'Ultraviolet', 'rare', 800, 'Thumps on a heartbeat: lub-dub, lub-dub.', { gm: 2, ca: '#a35cff', tags: ['Heartbeat'] }),
  G('split', 'Split Decision', 'rare', 1200, 'Orange on the left, blue on the right. Never choose.', { gm: 3, ca: '#ff6a10', cb: '#2f7bff', tags: ['Two-tone'] }),
  G('rainbow', 'Rainbow Flow', 'epic', 2000, 'Every colour at once, flowing from nose to tail.', { gm: 5, ca: '#ffffff', tags: ['Colour cycle'] }),
  G('runway', 'Runway', 'epic', 2200, 'Landing lights chasing down the rails.', { gm: 4, ca: '#ffffff', cb: '#38d6ff', tags: ['Chase'] }),
  G('storm', 'Thunderstruck', 'legendary', 5000, 'A storm in a bottle: crackling rails and lightning flashes.', { gm: 7, ca: '#e6eeff', cb: '#5a3cff', tags: ['Lightning'] }),
  G('ember', 'Eternal Flame', 'epic', -1, 'Pads and rails that flicker like a live flame.', { gm: 6, ca: '#ffd040', cb: '#ff2a00', tags: ['Flicker'], hint: 'Kiss under the Eternal Flame (a journal goal)' }),
  G('maestro', 'Maestro', 'legendary', -1, 'Pulses gold on the beat.', { gm: 8, ca: '#fff4cc', cb: '#ffb020', tags: ['On the beat'], hint: 'S rank on every song in the Chimes Songbook' }),
  G('lamplight', 'Lamplight', 'rare', -1, 'The warm glow of the Quad lamps on the walk home from the library.', { gm: 1, ca: '#ffb24a', tags: ['Pulse'] }),
  G('midnightoil', 'Midnight Oil', 'epic', -1, 'Flickers like a desk lamp at 3 a.m. in a grad office.', { gm: 6, ca: '#ffe2a0', cb: '#ff7a1a', tags: ['Flicker'] }),
  G('tenure', 'Tenure Track', 'epic', -1, 'Gold lights running the length of the rails, on schedule, for life.', { gm: 4, ca: '#ffd27a', cb: '#3a5ca8', tags: ['Chase'] }),
  G('spotlight', 'Spotlight', 'epic', -1, 'A bright white-gold glow. People notice when you ride by.', { gm: 1, ca: '#fff4dc', tags: ['Pulse'] }),
  G('legend', 'Living Legend', 'legendary', -1, 'Gold lightning crackling down the rails. The squirrels tell stories about it.', { gm: 7, ca: '#fff0b8', cb: '#ff9a1e', tags: ['Lightning'] }),

  T('none', 'No trail', 'common', 0, 'Clean air behind you.'),
  T('bubbles', 'Bubbles', 'common', 450, 'Shimmering bubbles that pop into sparkles.'),
  T('sparkle', 'Stardust', 'common', 500, 'Twinkling stars in your wake.'),
  T('leaves', 'Autumn Leaves', 'common', 600, 'Maple leaves that tumble down and settle on the path.'),
  T('notes', 'Chime Notes', 'rare', 900, 'Golden notes that float up and sway.'),
  T('confetti', 'Parade Confetti', 'rare', 1000, 'Confetti and curly streamers. Every ride is a parade.'),
  T('petals', 'Petal Drift', 'rare', 1100, 'Pink petals spiralling in your slipstream.'),
  T('pixels', 'Pixel Dust', 'rare', 1200, 'Chunky pixels that drop in steps, retro style.'),
  T('embers', 'Embers', 'epic', 2200, 'Hot sparks and curls of smoke rising off your tail.', { tags: ['Glows at night'] }),
  T('comet', 'Comet Tail', 'epic', 3000, 'A long blazing ribbon of light, shedding sparks.', { tags: ['Ribbon', 'Glows at night'] }),
  T('prism', 'Rainbow Wake', 'epic', 3500, 'A rainbow ribbon that follows every turn.', { tags: ['Ribbon'] }),
  T('lightning', 'Lightning', 'legendary', 6000, 'A crackling bolt chained to your tail.', { tags: ['Ribbon', 'Glows at night'] }),
  T('acorns', 'Acorn Rain', 'legendary', -1, 'Golden acorns tumbling and bouncing behind you.', { hint: 'Collect all 16 Block I tokens (a journal goal)', prog: 'blocki' }),
  T('homecoming', 'Homecoming', 'rare', -1, 'Orange and navy confetti, like the stands on homecoming weekend.'),
  T('streamers', 'Gold Streamers', 'legendary', -1, 'Curls of gold ribbon and glinting stars. Every ride is commencement.', { tags: ['Graduation', 'Glows at night'] }),

  K('borange', 'Illini Orange', 'common', 0, 'The classic orange, glossy and bright.', { a: '#ff5f05' }),
  K('bcream', 'Vintage Cream', 'common', 250, 'Old-school cream, like a bike from the fifties.', { pm: 0, a: '#efe4cc', metal: 0.05, rough: 0.32 }),
  K('bnavy', 'Navy Metallic', 'common', 300, 'Deep navy with a fine metallic flake.', { pm: 1, a: '#1a3466', metal: 0.6, rough: 0.3, tags: ['Flake'] }),
  K('bmatte', 'Stealth Matte', 'common', 400, 'Flat black. No shine, no fuss.', { pm: 0, a: '#1e2024', metal: 0.05, rough: 0.94 }),
  K('bmint', 'Mint Pearl', 'rare', 800, 'Mint with a pearl sheen that blushes at the edges.', { pm: 2, a: '#8fe0c0', b: '#f4fff9', metal: 0.2, rough: 0.24, tags: ['Pearl'] }),
  K('bmaroon', 'Candy Maroon', 'rare', 900, 'Deep candy red over a sparkling flake.', { pm: 1, a: '#8a1024', metal: 0.55, rough: 0.2, tags: ['Flake'] }),
  K('bfade', 'Sunset Fade', 'epic', 2000, 'Orange melting into violet down the frame.', { pm: 3, a: '#ff5f05', b: '#7a2cff', metal: 0.45, rough: 0.28, tags: ['Two-tone', 'Flake'] }),
  K('bopal', 'Opal', 'epic', 2400, 'Milky white that flashes every colour as it turns.', { pm: 2, a: '#f2f0f6', b: '#a8e4ff', metal: 0.2, rough: 0.16, tags: ['Pearl'] }),
  K('bchrome', 'Chrome', 'epic', 2600, 'Mirror-polished, head to tail.', { pm: 0, a: '#eef2f6', metal: 1, rough: 0.05, tags: ['Mirror'] }),
  K('bgold', 'Gold Leaf', 'epic', 3000, 'Hand-laid squares of gold leaf that glint in the sun.', { pm: 5, a: '#e3b14c', metal: 1, rough: 0.25, tags: ['Glitter'] }),
  K('bneon', 'Neon Rider', 'legendary', 5000, 'A black frame outlined in light, with a pulse running through it.', { pm: 4, col: '#17191e', a: '#38e0ff', metal: 0.5, rough: 0.3, tags: ['Glows at night', 'Animated'] }),
  K('bcrit', 'Crit Champion', 'epic', -1, 'Illini navy melting into orange, with a podium sparkle in the flake.', { pm: 3, a: '#13294b', b: '#ff5f05', metal: 0.55, rough: 0.2, tags: ['Two-tone', 'Flake'], hint: 'Win gold on every bike race' }),
  K('crabapple', 'Crabapple Pearl', 'rare', -1, 'Pale pink pearl, the colour of the crabapple blossoms on the Quad in April.', { pm: 2, a: '#f3b3c4', b: '#fff2f5', metal: 0.2, rough: 0.24, tags: ['Pearl'] }),
  K('brickivy', 'Brick and Ivy', 'epic', -1, 'Red brick fading into ivy green, like the walls you walked past for four years.', { pm: 3, a: '#9a3b2a', b: '#3d6b35', metal: 0.35, rough: 0.34, tags: ['Two-tone'] }),
  K('chalk', 'Chalkboard', 'rare', -1, 'Matte slate green, the colour of every lecture hall\'s best board.', { pm: 0, a: '#2f4a40', metal: 0.02, rough: 0.95 }),
  K('ivory', 'Ivory Tower', 'epic', -1, 'Warm ivory pearl with a blush of gold. Very distinguished.', { pm: 2, a: '#f1ead6', b: '#ffe2a6', metal: 0.25, rough: 0.2, tags: ['Pearl'] }),
  K('bronze', 'Statue Bronze', 'legendary', -1, 'Cast bronze going green at the edges, like every statue on campus.', { pm: 3, a: '#8a5e2e', b: '#4f8f7a', metal: 0.85, rough: 0.36, tags: ['Two-tone', 'Patina'] }),

  H('nohat', 'No hat', 'common', 0, 'Let the hair breathe.'),
  H('cone', 'Traffic Cone', 'common', 300, 'Found on Green Street at 2 a.m. Reflective, too.'),
  H('ears', 'Squirrel Ears', 'common', 350, 'Blend in with the locals.'),
  H('gradcap', 'Graduation Cap', 'common', 400, 'Tassel on the right until you graduate.'),
  H('beanie', 'Propeller Beanie', 'common', 450, 'Four panels and a three-blade prop. Spins all day.'),
  H('flowers', 'Flower Crown', 'rare', 800, 'Fresh from the Quad flower beds (don\'t tell anyone).'),
  H('boppers', 'Star Boppers', 'rare', 900, 'Two glowing stars on springs. Boing.'),
  H('headphones', 'Studio Headphones', 'rare', 1200, 'Over-ears with rings that pulse to the beat.', { tags: ['Animated'] }),
  H('visor', 'Neon Visor', 'epic', 2200, 'A wraparound visor with a light sweeping through it.', { tags: ['Animated', 'Glows at night'] }),
  H('halo', 'Halo', 'epic', 3000, 'For the angel who returns every library book on time.', { tags: ['Glows at night'] }),
  H('cloud', 'Storm Cloud', 'legendary', 5000, 'Your own tiny rain cloud, with the odd flash of lightning.', { tags: ['Animated'] }),
  H('goggles', 'Flight Goggles', 'epic', -1, 'Brass and amber, pushed up on the brow. For people who take Green Street from above.', { hint: 'Win gold on every Illini Suit race' }),
  H('kingcrown', 'The King\'s Crown', 'epic', -1, 'It never quite fitted him either. The acorn on top is real.', { tags: ['Animated'], hint: 'Beat the Squirrel King in Quad Kingdom (the telescope at the Observatory)' }),
  H('popcorn', 'Popcorn Bucket', 'epic', -1, 'Still popping. Please don\'t ask how.', { tags: ['Animated'], hint: 'Find the last piece of Harvest World (the telescope at the Observatory)' }),
  H('topper', 'Clockwork Topper', 'legendary', -1, 'A tall hat with wheels that turn and a clock that is right.', { tags: ['Animated'], hint: 'Find the last piece of Clockwork World (the telescope at the Observatory)' }),
  H('snowpal', 'Snow Pal', 'legendary', -1, 'He wanted to see campus. He has opinions about the heating.', { tags: ['Animated'], hint: 'Find the last piece of Winter World (the telescope at the Observatory)' }),
  H('glassring', 'Ring of Glass', 'legendary', -1, 'Every piece of the great lens, together again and going round your head.', { tags: ['Animated', 'Glows at night'], hint: 'Find every piece of glass in the four worlds' }),
  H('lucky', 'Lucky Disc', 'rare', -1, 'A spinning disc from the perfect throw.', { hint: 'Throw an ace in Quad disc golf' }),
  H('squirrel', 'Squirrel Buddy', 'epic', -1, 'A friend for life, riding on your head and nibbling an acorn.', { tags: ['Animated'], hint: 'Befriend five Main Quad squirrels (a journal goal)', prog: 'feed5' }),
  H('crown', 'Golden Crown', 'legendary', -1, 'Gold and jewels for the hero of campus.', { hint: 'Help every student on campus' }),
];
const BY = Object.fromEntries(ITEMS.map(i => [i.id, i]));
for (const it of ITEMS) { if (it.ca) it.ca = new THREE.Color(it.ca); if (it.cb) it.cb = new THREE.Color(it.cb); }
// earned by semester: the ladder's table (SEMESTERS[n - 1].unlock) gives each such item its sem, the one field the shop
// reads: not for sale, shown as "Earned in semester n" until then, and yours, free, from then on
SEMESTERS.forEach((S, i) => { for (const id of S.unlock || []) if (BY[id]) BY[id].sem = i + 1; });
const CAT1 = { deck: 'deck', glow: 'board glow', trail: 'trail', bike: 'bike paint', hat: 'hat' };   // one of each, for messages
// ids from before rarities: anything else counts as new for players who had the old shop
const OLD_IDS = ['classic', 'midnight', 'sunset', 'prairie', 'altgeld', 'golden', 'fairway', 'pinto', 'aurora', 'cyan', 'orange', 'gold', 'violet', 'lime', 'rose', 'rainbow', 'maestro', 'none', 'sparkle', 'leaves', 'confetti', 'notes', 'bubbles', 'borange', 'bnavy', 'bcream', 'bmint', 'bmaroon', 'bgold', 'bchrome', 'nohat', 'beanie', 'gradcap', 'ears', 'cone', 'lucky', 'crown'];
const DEFAULT = { deck: 'classic', glow: 'cyan', trail: 'none', bike: 'borange', hat: 'nohat' };
const ALIAS = { chainmail: 'lucky' };                 // disc golf unlocks the ace prize under an older name
const EARN = { feed5: 'squirrel', flame: 'ember', blocki: 'acorns' };   // journal goal -> prize
const BOARD_GLOW = new THREE.Color(0.42, 0.86, 1.0);
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

const ICON = {
  deck: '<svg viewBox="0 0 24 24"><path d="M3 12.5c0-1.6 1.2-2.5 3-2.5h12c1.8 0 3 .9 3 2.5S19.8 15 18 15H6c-1.8 0-3-.9-3-2.5z" fill="currentColor"/><circle cx="7.5" cy="17.5" r="1.6" fill="currentColor"/><circle cx="16.5" cy="17.5" r="1.6" fill="currentColor"/></svg>',
  glow: '<svg viewBox="0 0 24 24"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" fill="currentColor"/><circle cx="19" cy="19" r="2" fill="currentColor"/></svg>',
  trail: '<svg viewBox="0 0 24 24"><path d="M3 17c5 0 7-3 9-6s4-6 9-6" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="5" cy="9" r="1.5" fill="currentColor"/><circle cx="9" cy="5" r="1.2" fill="currentColor"/><circle cx="14" cy="19" r="1.4" fill="currentColor"/></svg>',
  bike: '<svg viewBox="0 0 24 24"><circle cx="6" cy="16" r="4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="18" cy="16" r="4" stroke="currentColor" stroke-width="2" fill="none"/><path d="M6 16l4-7h6l2 7M10 9l3 7h-7M15 6h3" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  hat: '<svg viewBox="0 0 24 24"><path d="M5 16c0-5 3-9 7-9s7 4 7 9z" fill="currentColor"/><rect x="2" y="15.5" width="20" height="3" rx="1.5" fill="currentColor"/></svg>',
};
// the graduation deck's artwork (with the shop's other deck art in shopfx.js; same 1024 x 512 layout: u nose-to-tail
// across x, the riding surface in the middle 37% of v, drawn in metres)
DECK_ART.laude = (c, rnd) => {
  const W = 1024, H = 512;
  c.fillStyle = '#0f2142'; c.fillRect(0, 0, W, H);   // deep navy with a fine linen weave
  for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(255,255,255,${(0.012 + rnd() * 0.02).toFixed(3)})`; c.fillRect(0, y, W, 1); }
  for (let i = 0; i < 7000; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.14)'; c.fillRect(rnd() * W, rnd() * H, 2, 1); }
  const foil = (x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); for (const [t, col] of [[0, '#9c7428'], [0.2, '#f4d88e'], [0.42, '#c9a35c'], [0.6, '#fff0bf'], [0.8, '#b48a3a'], [1, '#e8c983']]) g.addColorStop(t, col); return g; };
  c.fillStyle = '#091631'; c.fillRect(0, 0, W, H * 0.155); c.fillRect(0, H * 0.845, W, H * 0.155);   // belly
  c.fillStyle = foil(0, W); c.fillRect(0, H * 0.155, W, H * 0.16); c.fillRect(0, H * 0.685, W, H * 0.16);   // gold rails
  c.save(); c.setTransform(W / 1.62, 0, 0, (H * 0.37) / 0.452, 0, H / 2);
  const gold = foil(0, 1.62); c.strokeStyle = gold; c.fillStyle = gold;
  // a diploma's frame: a double rule with diamond corners
  c.lineWidth = 0.007; c.strokeRect(0.07, -0.19, 1.48, 0.38); c.lineWidth = 0.0025; c.strokeRect(0.09, -0.172, 1.44, 0.344);
  for (const [x, y] of [[0.07, -0.19], [1.55, -0.19], [0.07, 0.19], [1.55, 0.19]]) { c.beginPath(); c.moveTo(x, y - 0.024); c.lineTo(x + 0.017, y); c.lineTo(x, y + 0.024); c.lineTo(x - 0.017, y); c.closePath(); c.fill(); }
  // a laurel wreath in the middle: two branches from the bottom up either side, paired leaves, open at the top
  const cx = 0.81, R = 0.128;
  for (const s of [-1, 1]) {
    c.lineWidth = 0.005; c.beginPath();
    for (let k = 0; k <= 24; k++) { const a = Math.PI / 2 + s * (0.2 + k / 24 * 2.3); const x = cx + Math.cos(a) * R, y = Math.sin(a) * R; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
    for (let k = 0; k < 9; k++) {
      const a = Math.PI / 2 + s * (0.32 + k * 0.255), x = cx + Math.cos(a) * R, y = Math.sin(a) * R, L = 0.036 - k * 0.0016;
      const tx = -Math.sin(a) * s, ty = Math.cos(a) * s;   // along the branch, toward its tip
      for (const o of [-0.62, 0.62]) { const r = Math.atan2(ty, tx) + o, dx = Math.cos(r), dy = Math.sin(r); c.beginPath(); c.ellipse(x + dx * L * 0.55, y + dy * L * 0.55, L * 0.55, L * 0.2, r, 0, Math.PI * 2); c.fill(); }
    }
  }
  // an acorn in the wreath, and two ribbon tails under it
  c.save(); c.translate(cx - 0.072, -0.078); c.scale(0.006, 0.006);
  c.fill(new Path2D('M5.6 10.4h12.8c0 5.6-2.9 9.8-6.4 11.4-3.5-1.6-6.4-5.8-6.4-11.4z')); c.fill(new Path2D('M3.6 9.4C3.6 6.2 7.4 4.2 12 4.2s8.4 2 8.4 5.2c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z'));
  c.lineWidth = 1.7; c.lineCap = 'round'; c.stroke(new Path2D('M12 4.4c0-1.5.6-2.6 1.8-3.1')); c.restore();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx, R * 0.98); c.lineTo(cx + s * 0.05, R + 0.06); c.lineTo(cx + s * 0.032, R + 0.062); c.lineTo(cx + s * 0.04, R + 0.08); c.lineTo(cx + s * 0.012, R + 0.035); c.closePath(); c.fill(); }
  // three stars at the nose and the tail (summa: the highest honours)
  const star = (x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? r * 0.42 : r, a = k / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  for (const x of [0.2, 1.42]) for (const y of [-0.09, 0, 0.09]) star(x, y, y ? 0.022 : 0.03);
  c.restore();
};
const LOCK = '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
.sh { --rc: #9fb3c8; }
.sh .r-common, .sh.r-common { --rc: #9fb3c8; } .sh .r-rare, .sh.r-rare { --rc: #3d9bff; } .sh .r-epic, .sh.r-epic { --rc: #b45cff; } .sh .r-legendary, .sh.r-legendary { --rc: #ffae1a; }
.sh-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; margin-bottom: 14px; }
.sh-head .gm-sub { margin-bottom: 0; }
.sh-wallet { display: flex; align-items: center; gap: 10px; padding: 8px 18px 8px 12px; border-radius: 999px; background: linear-gradient(180deg, rgba(255,207,90,.2), rgba(255,207,90,.05)); border: 1px solid rgba(255,207,90,.5); box-shadow: 0 0 26px rgba(255,190,80,.16); }
.sh-wallet .acorn { width: calc(32px * var(--s)); height: calc(32px * var(--s)); }
.sh-wallet b { display: block; font-size: calc(26px * var(--s)); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
.sh-wallet small { display: block; font-size: calc(11.5px * var(--s)); font-weight: 700; letter-spacing: .1em; text-transform: uppercase; opacity: .78; margin-top: 4px; }
.sh-cats { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 0 16px; padding: 7px 2px 2px; }
.sh-cats::-webkit-scrollbar { display: none; }
.sh-cat { flex: none; display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 14px; border: 1px solid rgba(244,234,216,.2); background: rgba(244,234,216,.05); color: inherit; font: 700 calc(14.5px * var(--s)) var(--ui); letter-spacing: .03em; position: relative; cursor: pointer; }
.sh-cat svg { width: 1.35em; height: 1.35em; }
.sh-cat:hover { border-color: rgba(201,163,92,.85); }
.sh-cat.on { background: var(--gold); color: #0d1a30; border-color: var(--gold); box-shadow: 0 4px 18px rgba(201,163,92,.35); }
.sh-cat em { position: absolute; top: -7px; right: -7px; min-width: 20px; height: 20px; border-radius: 10px; background: #ff4d6d; color: #fff; font: 900 11px var(--ui); font-style: normal; display: grid; place-items: center; padding: 0 5px; box-shadow: 0 0 0 2px #0d1a30, 0 0 12px rgba(255,77,109,.6); }
.sh-main { display: grid; grid-template-columns: minmax(330px, 5fr) 7fr; gap: 18px; align-items: start; }
.sh-stage { position: sticky; top: 0; z-index: 2; border-radius: 18px; overflow: hidden; background: #0b1426; border: 1.5px solid color-mix(in srgb, var(--rc) 60%, transparent); box-shadow: 0 0 0 1px rgba(0,0,0,.4), 0 10px 40px -10px var(--rc); transition: border-color .25s, box-shadow .25s; }
.sh-view { position: relative; aspect-ratio: 16 / 11; background: #0b1426; }
.sh-cv { width: 100%; height: 100%; display: block; touch-action: pan-y; cursor: grab; }
.sh-cv:active { cursor: grabbing; }
.sh-drag { position: absolute; right: 12px; bottom: 9px; font: 700 calc(11px * var(--s)) var(--ui); opacity: .5; letter-spacing: .12em; text-transform: uppercase; pointer-events: none; }
.sh-info { padding: 14px 16px 16px; display: grid; grid-template-columns: 1fr; gap: 8px; }
.sh-badges { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.sh-rar { font: 900 calc(11.5px * var(--s)) var(--ui); letter-spacing: .16em; text-transform: uppercase; padding: 4px 11px; border-radius: 999px; color: #0d1a30; background: var(--rc); }
.sh-rar.legendary, .sh-card.r-legendary .sh-cbody { background-size: 300% 100%; }
.sh-rar.legendary { background-image: linear-gradient(90deg, #ffcf5a, #ff8a1e, #fff0b0, #ffae1a, #ffcf5a); animation: shShine 3s linear infinite; }
.sh-tag { font: 700 calc(11px * var(--s)) var(--ui); letter-spacing: .1em; text-transform: uppercase; padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(244,234,216,.28); opacity: .88; }
.sh-name { font-family: var(--font); font-size: calc(30px * var(--s)); line-height: 1.05; }
.sh-desc { font-size: calc(15px * var(--s)); opacity: .82; line-height: 1.4; }
.sh-lockline { font-size: calc(14px * var(--s)); color: #ffc08a; display: flex; gap: 8px; align-items: flex-start; line-height: 1.35; }
.sh-lockline svg { flex: none; margin-top: .1em; }
.sh-act { display: flex; gap: 10px; align-items: center; margin-top: 2px; }
.sh-btn { flex: 1; min-height: calc(50px * var(--s)); border-radius: 14px; font: 800 calc(15px * var(--s)) var(--ui); letter-spacing: .1em; text-transform: uppercase; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid rgba(244,234,216,.3); background: rgba(244,234,216,.08); color: #f4ead8; cursor: pointer; transition: transform .1s, filter .15s; padding: 0 16px; }
.sh-btn:not([disabled]):hover { filter: brightness(1.08); } .sh-btn:not([disabled]):active { transform: scale(.97); }
.sh-btn .acorn { width: 1.45em; height: 1.45em; }
.sh-btn.buy { background: linear-gradient(180deg, #ffd77a, #f0a640); color: #2a1606; border-color: #ffd77a; box-shadow: 0 6px 22px rgba(240,166,64,.35); }
.sh-btn.confirm { background: linear-gradient(180deg, #8affb8, #2fd27a); color: #05301a; border-color: #8affb8; animation: shPulse .9s ease-in-out infinite; }
.sh-btn.equip { background: #f4ead8; color: #0d1a30; border-color: #f4ead8; }
.sh-btn.on { background: rgba(120,230,160,.14); border-color: rgba(120,230,160,.6); color: #a8f0c0; }
.sh-btn[disabled] { cursor: default; }
.sh-btn.poor { opacity: .6; }
.sh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(170px * var(--s)), 1fr)); gap: 12px; }
.sh-card { position: relative; text-align: left; padding: 0; border-radius: 14px; overflow: hidden; background: #0f1b31; border: 1.5px solid color-mix(in srgb, var(--rc) 42%, rgba(244,234,216,.08)); color: #f4ead8; display: flex; flex-direction: column; cursor: pointer; transition: transform .15s, box-shadow .15s, border-color .15s; font-family: var(--ui); }
.sh-card:hover { transform: translateY(-2px); border-color: var(--rc); }
.sh-card.sel { border-color: var(--rc); box-shadow: 0 0 0 2px var(--rc), 0 0 24px -2px var(--rc); }
.sh-card.r-legendary { box-shadow: 0 0 16px -6px var(--rc); animation: shGlow 2.4s ease-in-out infinite; }
.sh-card.r-legendary.sel { animation: none; }
.sh-thumb { position: relative; aspect-ratio: 16 / 10; background: radial-gradient(ellipse at 50% 75%, #22375e, #0b1426 70%); overflow: hidden; }
.sh-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sh-thumb img:not([src]) { visibility: hidden; }
.sh-card.r-epic .sh-thumb::after, .sh-card.r-legendary .sh-thumb::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.16) 48%, transparent 60%); background-size: 260% 100%; animation: shSheen 3.6s ease-in-out infinite; pointer-events: none; }
.sh-card.locked .sh-thumb img { filter: saturate(.35) brightness(.55); }
.sh-padlock { position: absolute; inset: 0; display: grid; place-items: center; color: #ffc08a; font-size: calc(26px * var(--s)); }
.sh-padlock svg { filter: drop-shadow(0 2px 6px rgba(0,0,0,.6)); }
.sh-cbody { padding: 8px 10px 10px; display: flex; flex-direction: column; gap: 3px; border-top: 3px solid var(--rc); }
.sh-cname { font-weight: 700; font-size: calc(15px * var(--s)); line-height: 1.2; }
.sh-cfoot { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 800; font-size: calc(13px * var(--s)); min-height: 1.5em; }
.sh-cr { color: var(--rc); letter-spacing: .12em; text-transform: uppercase; font-size: calc(10.5px * var(--s)); font-weight: 900; }
.sh-price { display: flex; gap: 4px; align-items: center; font-variant-numeric: tabular-nums; }
.sh-price .acorn { width: 1.25em; height: 1.25em; }
.sh-price.poor { opacity: .5; }
.sh-own { color: #9fe8b0; display: flex; gap: 4px; align-items: center; }
.sh-earn { color: #ffc08a; display: flex; gap: 4px; align-items: center; font-size: calc(11.5px * var(--s)); letter-spacing: .06em; text-transform: uppercase; }
.sh-eqmark { position: absolute; top: 7px; left: 7px; display: flex; align-items: center; gap: 4px; background: #f4ead8; color: #0d1a30; font-weight: 900; font-size: calc(10.5px * var(--s)); letter-spacing: .1em; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; box-shadow: 0 2px 8px rgba(0,0,0,.4); }
.sh-new { position: absolute; top: 7px; right: 7px; background: #ff4d6d; color: #fff; font-weight: 900; font-size: calc(10.5px * var(--s)); letter-spacing: .14em; padding: 3px 8px; border-radius: 999px; box-shadow: 0 0 12px rgba(255,77,109,.65); animation: shBob 1.6s ease-in-out infinite; }
.sh-burst { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.sh-burst i { position: absolute; left: 50%; top: 55%; width: 9px; height: 14px; border-radius: 2px; animation: shBurst 1.1s cubic-bezier(.15,.7,.3,1) forwards; }
.sh-stamp { position: absolute; left: 50%; top: 44%; transform: translate(-50%, -50%); font-family: var(--font); font-size: calc(34px * var(--s)); color: #fff; text-shadow: 0 0 18px var(--rc), 0 3px 0 rgba(0,0,0,.5); white-space: nowrap; animation: shStamp 1.6s ease-out forwards; pointer-events: none; }
@keyframes shShine { to { background-position: 300% 0; } }
@keyframes shSheen { 0% { background-position: 130% 0; } 55%, 100% { background-position: -130% 0; } }
@keyframes shGlow { 0%, 100% { box-shadow: 0 0 10px -6px var(--rc); } 50% { box-shadow: 0 0 22px -3px var(--rc); } }
@keyframes shBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes shPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(47,210,122,.55); } 50% { box-shadow: 0 0 0 8px rgba(47,210,122,0); } }
@keyframes shBurst { from { transform: translate(-50%, -50%) rotate(0); opacity: 1; } to { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(var(--r)); opacity: 0; } }
@keyframes shStamp { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 0; } 18% { transform: translate(-50%, -50%) scale(1.12); opacity: 1; } 30% { transform: translate(-50%, -50%) scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -62%) scale(1); } }
@media (max-width: 760px) {
  .sh-head { align-items: center; margin-bottom: 10px; flex-wrap: nowrap; }
  .sh-head .gm-sub, .sh-wallet small { display: none; }
  .sh-head .gm-h { font-size: calc(26px * var(--s)); white-space: nowrap; }
  .sh-wallet { padding: 6px 14px 6px 9px; flex: none; } .sh-wallet b { font-size: calc(22px * var(--s)); } .sh-wallet .acorn { width: calc(26px * var(--s)); height: calc(26px * var(--s)); }
  .sh-cats { margin-bottom: 10px; gap: 6px; } .sh-cat { padding: 9px 12px; font-size: calc(13.5px * var(--s)); }
  .sh-main { grid-template-columns: 1fr; gap: 12px; }
  .sh-stage { top: -16px; margin: 0 -12px; border-radius: 0 0 18px 18px; border-left: 0; border-right: 0; border-top: 0; }
  .sh-view { aspect-ratio: auto; height: 23vh; min-height: 150px; max-height: 240px; }
  .sh-info { grid-template-columns: 1fr auto; gap: 4px 12px; padding: 10px 12px 12px; align-items: center; }
  .sh-badges { grid-column: 1 / -1; }
  .sh-name { font-size: calc(22px * var(--s)); }
  .sh-desc, .sh-lockline { grid-column: 1 / -1; font-size: calc(13.5px * var(--s)); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .sh-lockline { display: flex; }
  .sh-act { grid-row: 2; grid-column: 2; margin: 0; }
  .sh-btn { min-height: 46px; font-size: calc(14px * var(--s)); padding: 0 14px; }
  .sh-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .sh-drag { display: none; }
}
`;

export class Shop {
  constructor(fun) {
    this.fun = fun; const g = this.g = fun.g;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.cat = 'deck'; this.sel = {}; this.try = null; this.open = false; this.sessNew = new Set(); this.confirmId = null;
    const s = this.s = fun.s; s.eq = { ...DEFAULT, ...(s.eq || {}) }; s.unlocked = s.unlocked || []; s.owned = s.owned || [];
    for (const [c, d] of Object.entries(DEFAULT)) if (!BY[s.eq[c]] || BY[s.eq[c]].cat !== c) s.eq[c] = d;
    if (!Array.isArray(s.seen)) s.seen = OLD_IDS.slice();
    const P = g.player, B = P.board.userData;
    this.deckMat = B.deck && B.deck.material; this.origMap = this.deckMat && this.deckMat.map;
    this.deckU = this.deckMat ? patchDeck(this.deckMat) : null;
    this.glowU = B.emisM ? patchGlow(B.emisM) : null;
    this.hats = new Map(); this.hat = null; this.hatId = null; this.hatFor = null;
    this.paint = []; this._bike = null; this._pmRef = undefined;
    this.glowC = new THREE.Color().copy(BOARD_GLOW); this.ratio = new THREE.Color(); this._glowWas = null;
    this.trails = new TrailFX(g.scene);
    this._e = new THREE.Vector3(); this._d = new THREE.Vector3(); this._m = new THREE.Vector3(); this._lp = new THREE.Vector3(); this._mv = 0;
    this.preview = new ShopPreview(this);
    // earned prizes for journal goals (and for goals finished before this shop existed)
    fun.on('journal', (id) => { if (EARN[id]) this.unlock(EARN[id]); });
    const A = g.activities; if (A && A.isDone) for (const [j, id] of Object.entries(EARN)) if (A.isDone(j)) this.unlock(id, true);
  }
  item(id) { return BY[id]; }
  owned(id) { const it = BY[id]; return !!it && (it.price === 0 || this.s.owned.includes(id) || this.s.unlocked.includes(id) || (it.sem > 0 && semesterOf(this.s.earned) >= it.sem) || (id === 'lucky' && this.s.unlocked.includes('chainmail'))); }
  // earned only (by a semester, or a hint saying how): never for sale
  earnedOnly(it) { return it.price < 0 || it.sem > 0; }
  // for other modules' messages: the category's icon and what one of it is called ("bike paint")
  catIcon(cat) { return ICON[cat] || ''; }
  catName(cat) { return CAT1[cat] || cat; }
  unlock(id, quiet = false) {
    id = ALIAS[id] || id;
    if (this.s.unlocked.includes(id) || !BY[id]) return;
    this.s.unlocked.push(id); this.s.seen = this.s.seen.filter(x => x !== id); this.fun.save();
    if (quiet) return;
    const it = BY[id];
    setTimeout(() => { this.g.hud.toast('Unlocked in the Shop', `${RARITIES[it.r]} ${CATS.find(c => c[0] === it.cat)[1].toLowerCase().replace(/s$/, '')}: ${it.name}. Equip it from the Shop tab.`, 6000); this.fun.sfx.secret(); }, 2600);
  }
  buy(id) {
    const it = BY[id]; if (!it || this.owned(id) || this.earnedOnly(it)) return false;
    if (!this.fun.spend(it.price)) { this.fun.sfx.wrong(); return false; }
    this.s.owned.push(id); this.fun.sfx.itemGet(); this.equip(id, true);
    bus.emit('shop', { id });
    return true;
  }
  equip(id, quiet = false) {
    const it = BY[id]; if (!it || !this.owned(id)) return; this.s.eq[it.cat] = id; this.fun.save(); this.apply(); if (!quiet) this.fun.sfx.pickup();
    if (this.g.mp && this.g.mp.profileChanged) this.g.mp.profileChanged();   // other players see the hat and deck
  }
  // ---------------------------------------------------------------- applying looks (equipped, or tried on in the shop)
  look(cat) { return this.try && this.try.cat === cat ? this.try.id : this.s.eq[cat]; }
  tryLook(cat, id) {
    if (this.try && this.try.cat === cat && this.try.id === id) return;
    const prev = this.try; this.try = { cat, id };
    if (prev && prev.cat !== cat) this.applyCat(prev.cat);
    this.applyCat(cat);
  }
  endTry() { if (!this.try) return; const c = this.try.cat; this.try = null; this.applyCat(c); }
  apply() { for (const c of ['deck', 'bike', 'hat']) this.applyCat(c); }
  applyCat(cat) {
    if (cat === 'deck') this.applyDeck(this.look('deck'));
    else if (cat === 'bike') this.applyPaint(this.look('bike'));
    else if (cat === 'hat') this.mountHat(this.look('hat'));
  }
  applyDeck(id) {
    const m = this.deckMat, u = this.deckU; if (!m || !u) return;
    const it = BY[id];
    if (!it || id === 'classic') { m.map = this.origMap; m.bumpScale = 0.6; u.uDFx.value = 0; u.uDRM.value.z = 0; return; }
    m.map = deckArt(it.art || id) || this.origMap; m.bumpScale = it.bump ?? 0.6;
    const rm = it.rm || [0.5, 0.2];
    u.uDFx.value = it.fx || 8; u.uDRM.value.set(rm[0], rm[1], 1);   // (8: no effect, just the finish)
    u.uDA.value.set(it.A || '#ffffff'); u.uDB.value.set(it.B || '#ffffff'); u.uDC.value.set(it.C || '#000000');
  }
  // other players' boards use the artwork alone (multiplayer.js)
  deckTex(id) { const it = BY[id]; return (it && id !== 'classic' && deckArt(it.art || id)) || this.origMap; }
  collectBike() {
    const bike = this.g.player.bike, pm = bike.userData && bike.userData.paintMats;
    if (this._bike === bike && this._pmRef === pm && (!pm || this._pmN === pm.length)) return;
    this._bike = bike; this._pmRef = pm; this._pmN = pm && pm.length;
    let mats = Array.isArray(pm) && pm.length ? [...new Set(pm)] : null;
    if (!mats) { mats = []; bike.traverse(o => { const m = o.isMesh && o.material; if (m && m.color && (m.userData.shopOrig || m.color.getHexString() === 'ff5f05') && !mats.includes(m)) mats.push(m); }); }
    this.paint = mats.map(m => {
      if (!m.userData.shopOrig) m.userData.shopOrig = { col: m.color.clone(), metal: m.metalness, rough: m.roughness };
      return { m, u: patchPaint(m) };
    });
  }
  applyPaint(id) {
    this.collectBike();
    const it = BY[id] || BY.borange;
    for (const { m, u } of this.paint) {
      const o = m.userData.shopOrig;
      if (id === 'borange' || it.pm === undefined) { m.color.copy(o.col); if (o.metal !== undefined) { m.metalness = o.metal; m.roughness = o.rough; } if (u) u.uPM.value = 0; continue; }
      m.color.set(it.col || it.a); if (m.metalness !== undefined) { m.metalness = it.metal; m.roughness = it.rough; }
      if (u) { u.uPM.value = it.pm; u.uPA.value.set(it.a); u.uPB.value.set(it.b || it.a); }
    }
  }
  // per frame while the bike is drawn: the paint shader's clock and the bike's frame of reference
  paintTick(bike, t) {
    if (!this.paint.length) return;
    const e = bike.matrixWorld.elements;
    for (const { u } of this.paint) {
      if (!u) continue;
      u.uPT.value = t; u.uPO.value.set(e[12], e[13], e[14]);
      u.uPF.value.set(e[8], e[9], e[10]).normalize(); u.uPU.value.set(e[4], e[5], e[6]).normalize();
    }
  }
  // the board's pads and rails (after animateBoard has set this frame's brightness), its beams, floor glow and streaks
  glowOn(board, P, t) {
    const u = board.userData, gu = this.glowU; if (!u.emisM || !gu) return;
    const id = this.look('glow'), it = BY[id] || BY.cyan;
    if (it.gm === undefined) {
      gu.uGM.value = -1; this.glowC.copy(BOARD_GLOW);
      if (this._glowWas !== id) { if (u.beamM) u.beamM.color.set('#ffffff'); if (P) { if (P.trail && P.trail.mesh) P.trail.mesh.material.color.set('#ffffff'); if (P.glow) P.glow.material.color.copy(BOARD_GLOW); } }
    } else {
      const k = u.emisM.color.b; u.emisM.color.setRGB(k, k, k);
      gu.uGM.value = it.gm; gu.uGA.value.copy(it.ca); gu.uGB.value.copy(it.cb || it.ca); gu.uGT.value = t;
      glowSample(it, t, this.glowC);
      this.ratio.setRGB(this.glowC.r / BOARD_GLOW.r, this.glowC.g / BOARD_GLOW.g, this.glowC.b / BOARD_GLOW.b);
      if (u.beamM) u.beamM.color.copy(this.ratio);
      if (P) { if (P.trail && P.trail.mesh) P.trail.mesh.material.color.copy(this.ratio); if (P.glow) P.glow.material.color.copy(this.glowC); }
    }
    this._glowWas = P ? id : null;
  }
  mountHat(id) {
    const ch = this.g.player.char;
    if (this.hatId === id && this.hatFor === ch.body && (!this.hat || this.hat.parent === ch.head)) return;
    if (this.hat && this.hat.parent) this.hat.parent.remove(this.hat);
    this.hat = null; this.hatId = id; this.hatFor = ch.body;
    if (!id || id === 'nohat' || !BY[id]) return;
    let h = this.hats.get(id); if (!h) { h = makeHat(id); h.userData.id = id; this.hats.set(id, h); }
    h.position.set(0, 0, 0); h.scale.setScalar(1); fitHat(ch, h);
    if (h.userData.face && ch.hatFit) h.position.y -= ch.hatFit.y || 0;   // a visor sits at the eyes, whatever the hair
    ch.head.add(h); this.hat = h;
  }
  update(dt) {
    const g = this.g, P = g.player, t = this.fun.t, e = this.s.eq;
    // the Shop tab: live preview while it shows; back to what's equipped when it closes
    const menu = g.hud.menu, showing = this.open && menu && menu.isOpen && menu.tab === 'shop' && this.root && this.root.isConnected;
    if (this.open && !showing) {
      this.open = false; this.endTry(); this.confirmId = null;
      if (!menu || !menu.isOpen) { this.preview.dispose(); this.sessNew.clear(); }
    }
    if (this.preview.r && !(menu && menu.isOpen)) this.preview.dispose();
    if (this.deckU) {
      this.deckU.uDT.value = t; this.deckU.uDSpd.value = clamp01(P.speed / 28);
      if (this.look('deck') === 'chrome') this.deckU.uDB.value.setScalar(showing ? 1 : 1 - 0.8 * (U.uNight.value || 0));   // the painted reflection dims after dark
    }
    if (P.boarding) this.glowOn(P.board, P, t);
    // trails behind the board (and the bike at speed)
    const tr = this.trails, kind = e.trail !== 'none' ? e.trail : null;
    tr.setKind(kind);
    if (kind && g.state === 'play') {
      // real ground speed (smoothed), so a rider pinned against a hedge or wall stops trailing
      const dx = P.pos.x - this._lp.x, dz = P.pos.z - this._lp.z, mv = dt > 0 ? Math.min(60, Math.sqrt(dx * dx + dz * dz) / dt) : 0;
      this._mv += (mv - this._mv) * Math.min(1, dt * 10);
      const sp = Math.min(P.speed, this._mv), on = (P.boarding && sp > 5) || (P.riding && sp > 4);
      if (on) {
        const back = P.boarding ? 0.72 : 0.95, f = P.facing;
        this._d.set(Math.sin(f), 0, -Math.cos(f));
        this._e.set(P.pos.x - this._d.x * back, P.pos.y + (P.boarding ? -0.02 : 0.32), P.pos.z - this._d.z * back);
        tr.floor = P.boarding ? (P.surfY || 0) : P.pos.y;
        tr.emit(dt, this._e, this._d, clamp01((sp - 4) / 18) * 0.85 + 0.15, this.glowC);
      }
    }
    this._lp.copy(P.pos);
    if (tr.ps.length || tr.rib.visible || tr.nPts) tr.update(dt, g.camera);
    // hats follow a rebuilt body; the bike paint keeps time while riding
    if (this.hatFor !== P.char.body) this.mountHat(this.look('hat'));
    if (P.riding) { this.collectBike(); this.paintTick(P.bike, t); }
    if (showing) this.preview.frame(dt, this.cat, BY[this.selected()]);
  }

  // ---------------------------------------------------------------- the menu tab
  selected(cat = this.cat) { const id = this.sel[cat]; return id && BY[id] ? id : this.s.eq[cat]; }
  render(root) {
    const fun = this.fun, s = this.s, [, rank] = fun.rank(), nx = fun.nextRank(), cat = this.cat;
    this.root = root; this.open = true;
    const items = ITEMS.filter(i => i.cat === cat);
    let fresh = false;
    for (const i of items) if (!s.seen.includes(i.id)) { this.sessNew.add(i.id); s.seen.push(i.id); fresh = true; }
    if (fresh) fun.save();
    const unseen = (c) => ITEMS.filter(i => i.cat === c && !s.seen.includes(i.id)).length;
    root.innerHTML = `<div class="sh"><div class="sh-head"><div><h2 class="gm-h">Campus Shop</h2><div class="gm-sub">Spend acorns on decks, glows, trails, bike paint and hats. Tap anything to try it on.</div></div>
      <div class="sh-wallet">${ACORN}<div><b>${s.pts.toLocaleString()}</b><small>${rank}${nx ? ` · ${(nx[0] - s.earned).toLocaleString()} to ${nx[1]}` : ''}</small></div></div></div>
      <div class="sh-cats">${CATS.map(([id, l]) => { const n = unseen(id); return `<button class="sh-cat ${id === cat ? 'on' : ''}" data-c="${id}">${ICON[id]}${l}${n ? `<em>${n}</em>` : ''}</button>`; }).join('')}</div>
      <div class="sh-main"><div class="sh-stage"><div class="sh-view"><div class="sh-drag">Drag to spin</div></div><div class="sh-info"></div></div>
      <div class="sh-grid">${items.map(i => this.card(i)).join('')}</div></div></div>`;
    const view = root.querySelector('.sh-view'); view.prepend(this.preview.canvas);
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (this.cat === b.dataset.c) return; this.cat = b.dataset.c; this.confirmId = null; this.render(root); });
    root.querySelectorAll('.sh-card').forEach(b => {
      b.onclick = () => this.select(b.dataset.id);
      b.ondblclick = () => { if (this.owned(b.dataset.id)) { this.equip(b.dataset.id); this.refresh(); } };
    });
    // thumbnails: the selected one first, then the rest in order
    const q = this.preview.queue; q.length = 0;
    const sel = this.selected();
    for (const i of [BY[sel], ...items]) if (i && !this.preview.thumbs.has(i.id) && !q.includes(i.id)) q.push(i.id);
    this.showInfo(sel);
  }
  card(i) {
    const own = this.owned(i.id), eq = this.s.eq[i.cat] === i.id, sel = this.selected(i.cat) === i.id, locked = this.earnedOnly(i) && !own;
    const src = this.preview.thumbs.get(i.id);
    let foot;
    if (own) foot = `<span class="sh-own">${CHECK}Owned</span>`;
    else if (locked) foot = `<span class="sh-earn">${LOCK}${i.sem ? (i.sem < 9 ? `Semester ${i.sem}` : i.sem === 9 ? 'Graduation' : SEMESTERS[i.sem - 1].short) : 'Earn it'}</span>`;
    else foot = `<span class="sh-price ${this.s.pts >= i.price ? '' : 'poor'}">${ACORN}${i.price.toLocaleString()}</span>`;
    return `<button class="sh-card r-${i.r} ${sel ? 'sel' : ''} ${locked ? 'locked' : ''}" data-id="${i.id}"><div class="sh-thumb"><img alt="" ${src ? `src="${src}"` : ''}>${locked ? `<div class="sh-padlock">${LOCK}</div>` : ''}
      ${eq ? `<span class="sh-eqmark">${CHECK}On</span>` : ''}${this.sessNew.has(i.id) || !this.s.seen.includes(i.id) ? '<span class="sh-new">NEW</span>' : ''}</div>
      <div class="sh-cbody"><div class="sh-cname">${i.name}</div><div class="sh-cfoot"><span class="sh-cr">${RARITIES[i.r]}</span>${foot}</div></div></button>`;
  }
  thumbReady(id, url) { const img = this.root && this.root.querySelector(`.sh-card[data-id="${id}"] img`); if (img) img.src = url; }
  select(id) {
    const it = BY[id]; if (!it) return;
    if (this.sel[it.cat] !== id) this.confirmId = null;
    this.sel[it.cat] = id;
    if (this.root) this.root.querySelectorAll('.sh-card').forEach(c => c.classList.toggle('sel', c.dataset.id === id));
    this.showInfo(id);
    this.fun.sfx.pickup();
  }
  // re-draw the cards' state and the panel without rebuilding the preview
  refresh() {
    const root = this.root; if (!root) return;
    const grid = root.querySelector('.sh-grid'); if (grid) grid.innerHTML = ITEMS.filter(i => i.cat === this.cat).map(i => this.card(i)).join('');
    root.querySelectorAll('.sh-card').forEach(b => { b.onclick = () => this.select(b.dataset.id); b.ondblclick = () => { if (this.owned(b.dataset.id)) { this.equip(b.dataset.id); this.refresh(); } }; });
    const w = root.querySelector('.sh-wallet b'); if (w) w.textContent = this.s.pts.toLocaleString();
    this.showInfo(this.selected());
  }
  showInfo(id) {
    const root = this.root, it = BY[id]; if (!root || !it) return;
    const stage = root.querySelector('.sh-stage'), info = root.querySelector('.sh-info'); if (!info) return;
    stage.className = `sh-stage r-${it.r}`;
    const own = this.owned(id), eq = this.s.eq[it.cat] === id, locked = this.earnedOnly(it) && !own, afford = this.s.pts >= it.price;
    let btn;
    if (eq) btn = `<button class="sh-btn on" disabled>${CHECK}Equipped</button>`;
    else if (own) btn = `<button class="sh-btn equip" data-act="equip">Equip</button>`;
    else if (locked) btn = `<button class="sh-btn" disabled>${LOCK}Locked</button>`;
    else if (this.confirmId === id) btn = `<button class="sh-btn confirm" data-act="buy">Confirm ${ACORN}${it.price.toLocaleString()}</button>`;
    else if (afford) btn = `<button class="sh-btn buy" data-act="ask">Buy ${ACORN}${it.price.toLocaleString()}</button>`;
    else btn = `<button class="sh-btn poor" disabled>${ACORN}${(it.price - this.s.pts).toLocaleString()} more</button>`;
    const tags = (it.tags || []).map(t => `<span class="sh-tag">${t}</span>`).join('');
    const prog = locked ? this.progress(it) : '';
    info.innerHTML = `<div class="sh-badges"><span class="sh-rar ${it.r}">${RARITIES[it.r]}</span>${tags}</div><div class="sh-name">${it.name}</div><div class="sh-act">${btn}</div>
      ${locked ? `<div class="sh-lockline">${LOCK}<span>${it.sem ? `Earned ${semLabel(it.sem)}` : it.hint}${prog ? ` · ${prog}` : ''}</span></div>` : `<div class="sh-desc">${it.d}</div>`}`;
    const b = info.querySelector('[data-act]');
    if (b) b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'equip') { this.equip(id); this.refresh(); }
      else if (act === 'ask') { this.confirmId = id; this.showInfo(id); this.fun.sfx.pickup(); clearTimeout(this.confirmT); this.confirmT = setTimeout(() => { if (this.confirmId === id) { this.confirmId = null; this.showInfo(this.selected()); } }, 3500); }
      else if (act === 'buy') { this.confirmId = null; if (this.buy(id)) { this.refresh(); this.celebrate(it); } else this.showInfo(id); }
    };
  }
  progress(it) {
    const g = this.g, A = g.activities;
    if (it.sem) { const left = Math.max(1, Math.ceil(PER * (it.sem - 1) - creditHours(this.s.earned))); return `${left} credit hour${left > 1 ? 's' : ''} to go`; }
    if (it.prog === 'pinto') return `${Math.min(10, this.s.pinto || 0)} of 10 pecans shared`;
    if (it.prog === 'feed5' && A && A.state) return `${Math.min(5, (A.state.fed || []).filter(k => k !== 'pinto').length)} of 5 befriended`;
    if (it.prog === 'blocki' && g.collect) return `${g.collect.count()} of ${g.collect.total} found`;
    return '';
  }
  celebrate(it) {
    const view = this.root && this.root.querySelector('.sh-view'); if (!view) return;
    const box = document.createElement('div'); box.className = 'sh-burst';
    const cols = ['#ffcf5a', '#ff5f05', '#7dd6ff', '#ff7aa8', '#5fe39a', '#ffffff', getComputedStyle(view.parentNode).getPropertyValue('--rc')];
    let h = '';
    for (let k = 0; k < 34; k++) { const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 160; h += `<i style="background:${cols[k % cols.length]};--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r * 0.7 - 30).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;animation-delay:${(Math.random() * 0.08).toFixed(2)}s"></i>`; }
    box.innerHTML = h + `<div class="sh-stamp">${it.r === 'legendary' ? 'Legendary!' : 'Yours!'}</div>`;
    view.appendChild(box); setTimeout(() => box.remove(), 1700);
    if (it.r === 'legendary' || it.r === 'epic') this.fun.sfx.fanfare && this.fun.sfx.fanfare('gold');
  }
}

// hats for other players (multiplayer.js) come from the same builder
function buildHat(id) { const h = makeHat(id); h.userData.id = id; return h; }
export { BY, buildHat };
