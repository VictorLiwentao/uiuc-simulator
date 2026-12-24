// node tools/finds/ingame.mjs [address]: every squirrel stash, taken in the real game with everything built. On foot (set
// down beside it, as near as walls allow) and, up on roofs, coming down on it in the Illini Suit. Fails on one that is
// not taken either way; says which hold you only one way.
import puppeteer from 'puppeteer-core';
import { SETTLED } from '../page-prelude.mjs';
import { KINDS } from '../../src/finds/rules.js';
import { STASHES } from '../../src/finds/stashes.js';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 600000 }); let bad = 0;
try {
  const p = await b.newPage(); await p.setViewport({ width: 480, height: 320 }); await p.evaluateOnNewDocument(SETTLED); await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); }); await p.goto((process.argv[2] || 'http://localhost:8123/') + '?debug&wx=clear&t=15', { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  await p.evaluate(async () => { game.hud.startPlay(); await game.landmarks.buildAll(); }); const all = STASHES.map(s => ({ ...s, up: KINDS[s.kind].level > 0 && s.y > 1 })), res = [];
  for (let i = 0; i < all.length; i += 20) res.push(...await p.evaluate(async (S) => {
    const out = [], P = game.player, G = game.gadgets, F = game.finds, A = G.air;
    for (const s of S) {
      const r = { id: s.id, kind: s.kind, foot: false, suit: null }; await sim.tp(s.x, s.z, 0);
      for (let d = 0.9; d >= 0 && !r.foot; d -= 0.3) for (let k = 0; k < 8 && !r.foot; k++) {
        const a = k / 8 * 6.283; delete F.got[s.id]; F.off = () => true; P.pos.set(s.x + Math.cos(a) * d, s.y + 0.05, s.z + Math.sin(a) * d); sim.step(8, 1 / 30); const dy = P.pos.y - s.y; delete F.off; if (dy > -0.6 && dy < 1) { F.pickT = 0; sim.step(2, 1 / 30); r.foot = !!F.got[s.id]; r.at = [d, +dy.toFixed(2)]; }
      }
      if (s.up) { delete F.got[s.id]; G.setSuit(true); P.pos.set(s.x + 0.4, s.y + 3, s.z); A.take(); A.com.set(s.x + 0.4, s.y + 4, s.z); A.vel.set(0, 0, 0); A.setMode('air'); G.last.copy(P.pos); F.pickT = 0; let mode = ''; for (let i = 0; i < 40 && !F.got[s.id]; i++) sim.step(1, 1 / 30); mode = A.mode; r.suit = !!F.got[s.id]; r.mode = mode; if (A.mode) A.toGround(); G.setSuit(false); }
      out.push(r);
    }
    return out;
  }, all.slice(i, i + 20)));
  for (const r of res) { if (!r.foot && !r.suit) { bad++; console.log('  NOT TAKEN', JSON.stringify(r)); } else if (!r.foot || r.suit === false) console.log('  one way only', JSON.stringify(r)); }
  console.log(`${res.length - bad} of ${res.length} stashes taken in the game`);
} finally { await b.close(); } process.exit(bad ? 1 : 0);
