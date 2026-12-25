// node tools/finds/lines-ingame.mjs [address] [part of an id ...]: a robot at the game's own controls follows every line of
// acorns, in the real game with everything built, traffic and people about: keys, camera, suit, bike, board. 80 in 100.
// --log: where the robot was. --try file.json: these lines in place of the game's own (what fly.mjs --best id wrote), to
// choose the one that is really followed
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { SETTLED } from '../page-prelude.mjs';
import { LINES } from '../../src/finds/lines.js';
const args = process.argv.slice(2), url = args.find(a => /^http/.test(a)) || 'http://localhost:8123/', LOG = args.includes('--log'), TRY = args.includes('--try') && args[args.indexOf('--try') + 1], only = args.filter(a => a !== url && a !== TRY && !a.startsWith('--')), lines = TRY ? JSON.parse(fs.readFileSync(TRY, 'utf8')) : LINES;
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], protocolTimeout: 600000 }); let bad = 0;
try {
  const p = await b.newPage(); await p.setViewport({ width: 480, height: 320 }); await p.evaluateOnNewDocument(SETTLED); await p.evaluateOnNewDocument(() => { localStorage.setItem('uiuc.mp', '0'); }); await p.goto(url + '?debug&wx=clear&t=15', { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready === true', { timeout: 120000, polling: 200 });
  await p.evaluate(async () => { game.hud.startPlay(); await game.landmarks.buildAll(); });
  for (const l of lines) {
    if (only.length && !only.some(o => l.id.includes(o))) continue;
    const { r, log, fell } = await p.evaluate(async (l) => {
      const g = game, P = g.player, F = g.finds, o = F.lines.find(q => q.l.id === l.id); if (o.l.p.join() !== l.p.join()) { const p = Float32Array.from(l.p, v => v / 10), n = p.length / 3; let x = 0, z = 0, r = 0; for (let i = 0; i < n; i++) { x += p[i * 3] / n; z += p[i * 3 + 2] / n; } for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(p[i * 3] - x, p[i * 3 + 2] - z)); Object.assign(o, { l, n, p, x, z, r, gone: new Uint8Array(n) }); } const n = o.n, L = o.p, res = [], G = g.gadgets, A = G.air, I = g.input, log = []; let fell = 0;
      for (const fps of [30, 60]) for (const [go, late] of [[0.35, 0], [0.42, 0.07]]) {
        if (l.how !== 'suit' && late) continue; const dt = 1 / fps; let calls = 0; F.lastGot = undefined;
        if (A.mode) A.toGround(); if (P.boarding) P.dismount(true); P.setBike(false); G.setSuit(l.how === 'suit' || l.from[1] > 0.5); await sim.tp(l.from[0], l.from[2], 0); if (F.run.on) F.finish(); o.gone.fill(0); o.away = 0; F.pickT = 0; g.activities.sit && 0;
        const hx = l.to ? l.to[0] : L[0], hz = l.to ? l.to[1] : L[2], yaw = Math.atan2(hx - l.from[0], -(hz - l.from[2])); P.facing = g.rig ? (g.rig.yaw = yaw) : yaw; sim.look(yaw, 0.1); if (l.from[1] > 0.5) { P.pos.set(...l.from); P.onGround = true; A.take(); A.setMode('roof'); if (G.last) G.last.copy(P.pos); }
        sim.step(3, dt); if (l.how === 'bike') P.setBike(true); if (l.how === 'board') P.setBoard(true); sim.step(l.how === 'board' ? Math.round(1.2 / dt) : 1, dt);
        let next = 0, prev = false, left = 0, idle = 0; const wants = []; I.keys.add('KeyW'); I.keys.add('ShiftLeft');
        for (let i = 0; i * dt < n * 1.1 + 8 && next < n && idle < 5; i++) {
          const t = i * dt, x = P.pos.x, z = P.pos.z, fx = Math.sin(P.facing), fz = -Math.cos(P.facing); while (next < n && (o.gone[next] || (L[next * 3] - x) * fx + (L[next * 3 + 2] - z) * fz < 0 && Math.hypot(L[next * 3] - x, L[next * 3 + 2] - z) < 14)) { next++; idle = 0; } idle += dt; const d = Math.hypot(L[next * 3] - x, L[next * 3 + 2] - z), m = Math.min(n - 1, next + (d < (l.how === 'suit' ? 9 : 2) ? 1 : 0)); let ty = Math.atan2(L[m * 3] - x, -(L[m * 3 + 2] - z)); if (l.how === 'suit' && !i) ty = yaw; if (next < n) sim.look(ty, 0.1); if (l.how === 'board') { const e = Math.atan2(Math.sin(ty - P.facing), Math.cos(ty - P.facing)); sim.look(P.facing + Math.max(-1.5, Math.min(1.5, e * 2.4)), 0.1); if (P.speed > 13) I.keys.delete('ShiftLeft'); else I.keys.add('ShiftLeft'); }   // (the board drifts: lean into it, and not flat out)
         
          let hold = false; const v = A.vel, hs = Math.hypot(v.x, v.z); I.keys.delete('KeyC'); if (l.how === 'suit') {
            if (!l.dive) hold = A.mode === 'swing' ? !(A.mt > 0.3 && Math.atan2(v.y, hs) > go) : A.mode === 'air' ? A.mt > 0.2 && v.y < 6 : A.mode === 'glide'; else { if (A.mode === 'air' && !left) left = t; const a = left ? t - left : 0; if (left && a > 0.25 && a < 0.25 + l.dive) I.keys.add('KeyC'); hold = !!left && a >= 0.3 + l.dive; }
            const run = Math.hypot(x - l.from[0], z - l.from[2]); if (!A.mode && P.pos.y < 0.5 && run > 6 && !calls) { I.pressed.add('Space'); calls = 1; } if (A.mode === 'roof' && !calls && G.sky.floor(x + fx * 3.2, z + fz * 3.2, P.pos.y, 0.5)[0] < P.pos.y - 2.5) { I.pressed.add('Space'); calls = 1; }
            // back on the grass on the way: up and on again, as anyone would (told as 'fell')
            if (!l.dive && calls && !A.mode && P.pos.y < 0.5 && t > 1.5 && i % Math.round(0.5 / dt) === 0) { I.pressed.add('Space'); fell++; }
            if (A.mode) I.keys.delete('ShiftLeft'); if (A.mode === 'roof') I.keys.add('ShiftLeft');
          } else if (l.how === 'foot' && A.mode === 'roof' && G.sky.floor(x + fx * 1.6, z + fz * 1.6, P.pos.y, 0.5)[0] < P.pos.y - 2.5) I.pressed.add('Space');
          wants.push(hold); const h = wants[Math.max(0, wants.length - 1 - Math.round(late / dt))]; G.mouse.r = h; sim.step(1, dt); if (i % Math.round(0.3 / dt) === 0) log.push(`${fps} ${t.toFixed(1)} ${P.pos.x.toFixed(0)} ${P.pos.y.toFixed(1)} ${P.pos.z.toFixed(0)} ${A.mode || (P.boarding ? 'board' : P.riding ? 'bike' : '-')} v${(A.mode ? A.vel.length() : P.speed).toFixed(0)} n${next} got${F.run.on ? F.run.got : '-'}`);
        }
        G.mouse.r = false; I.keys.clear(); let k = 0; for (let i = 0; i < n; i++) k += o.gone[i]; res.push(o.run.on ? o.run.got : Math.min(k, F.lastGot === undefined ? k : F.lastGot)); if (o.run.on) F.finish(o);
      }
      return { r: res.map(k => k / n), log, fell };
    }, l);
    const mean = r.reduce((a, c) => a + c, 0) / r.length; if (mean < 0.8) bad++; if (LOG) console.log(log.join('\n')); console.log(`${mean < 0.8 ? 'BAD' : 'ok '} ${l.id.padEnd(10)} ${l.how.padEnd(5)} ${r.map(v => (v * 100).toFixed(0)).join(' ')}${fell ? `  (${fell} jumps from the ground on the way)` : ''}`);
  }
} finally { await b.close(); } console.log(bad ? `${bad} lines not followed` : 'every line followed'); process.exit(bad ? 1 : 0);
