// The 20-second clip: node tools/clip/clip.mjs <folder with takes (takes.mjs)> <width> <height> <out.mp4> [--sound out.wav]
// Cuts the takes on the bars of the game's own swinging music, plays every sound the game asked for while it was filmed
// again (the takes' .json), and lays the words over it in the game's own type.
import puppeteer from 'puppeteer-core'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [dir, W, H, out] = process.argv.slice(2), FF = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg', BAR = 4 * 60 / 104, tall = +H > +W, tmp = fs.mkdtempSync(path.join(dir, 'cut-'));
// take, second it starts at, bars it lasts, words. The band comes in on the fifth bar.
const EDL = JSON.parse(fs.readFileSync(path.join(dir, 'edl.json'), 'utf8'));
let at = 0; for (const e of EDL) { e.at = at; e.sec = e.bars * BAR; at += e.sec; } const total = at;
const run = (a) => { const r = spawnSync(FF, ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] }); if (r.status) throw Error('ffmpeg'); };
// ---- the words, as pictures with nothing behind them
const css = fs.readFileSync(new URL('../../src/title.js', import.meta.url), 'utf8').includes('--font') ? '' : '';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' }), p = await b.newPage(); await p.setViewport({ width: +W, height: +H });
const FONT = `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`, UI = `-apple-system, "Segoe UI", Roboto, Arial, sans-serif`, u = Math.min(+W, +H) / 100;
for (const [i, e] of EDL.entries()) { if (!e.words && !e.card) continue;
  await p.setContent(`<style>${css} * { margin: 0; box-sizing: border-box; } body { width: 100vw; height: 100vh; color: #f7efe0; -webkit-font-smoothing: antialiased; }
    .w { position: absolute; left: 0; right: 0; bottom: ${tall ? 24 : 9}vh; text-align: center; font: 800 ${tall ? 6.6 : 5.4}${''}px ${UI}; font-size: ${(tall ? 6.4 : 5) * u}px; letter-spacing: -.01em; text-shadow: 0 ${0.3 * u}px ${2.4 * u}px rgba(6,12,26,.9), 0 0 ${0.6 * u}px rgba(6,12,26,.75); padding: 0 6vw; text-wrap: balance; }
    .c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: ${tall ? 'center' : 'center'}; text-align: center; background: radial-gradient(ellipse ${tall ? '95% 42%' : '62% 62%'} at 50% 50%, rgba(8,14,28,.78) 0%, rgba(8,14,28,.5) 55%, rgba(8,14,28,0) 100%); }
    .c h1 { font: 400 ${(tall ? 15.5 : 15) * u}px/1 ${FONT}; letter-spacing: .01em; text-shadow: 0 ${0.4 * u}px ${3 * u}px rgba(6,12,26,.8); } .c h1 em { font-style: italic; opacity: .94; }
    .c .s { margin-top: ${3 * u}px; font: 600 ${(tall ? 4.3 : 3.7) * u}px ${UI}; color: #ffd3a4; } .c .l { margin-top: ${4 * u}px; font: 800 ${(tall ? 5.3 : 4.4) * u}px ${UI}; background: #ff5f05; color: #fff; padding: ${1.7 * u}px ${3.6 * u}px; border-radius: ${9 * u}px; }</style>
    ${e.card ? `<div class="c"><h1>UIUC${tall ? '<br>' : ' '}<em>Simulator</em></h1><div class="s">Free, in your browser</div><div class="l">illinoissimulator.com</div></div>` : `<div class="w">${e.words}</div>`}`);
  await p.screenshot({ path: path.join(tmp, `w${i}.png`), omitBackground: true }); e.png = path.join(tmp, `w${i}.png`); }
await b.close();
// ---- the sound
const { studio, wav } = await import('../sound-check.mjs'); const ev = []; for (const e of EDL) { const f = path.join(dir, e.take + '.json'); if (!fs.existsSync(f)) continue; for (const [t, who, what, a] of JSON.parse(fs.readFileSync(f, 'utf8'))) if (t >= e.from && t < e.from + e.sec - 0.05) ev.push([+(t - e.from + e.at).toFixed(3), who, what, a]); if (e.card) ev.push([e.at + 0.35, 'bird', 'joined', [false]]); }
const st = await studio(8133); const f = `(() => { const E = ${JSON.stringify(ev.sort((a, b) => a[0] - b[0]))}; let i = 0, on = {}; return (S, t, x) => { S.on = false; S.mode = 'air'; S.air = 0; for (; i < E.length && E[i][0] <= t; i++) { const [, k, m, a] = E[i], o = x[k]; if (!o || !o[m]) continue; if ((k === 'lane' || k === 'tower' || k === 'tide' || k === 'rink') && !on[k]) { on[k] = 1; o.start && o.start(); } try { o[m](...a); } catch (e) { console.log(k + '.' + m + ': ' + e.message); } } }; })()`;
const r = await st.render({ sec: total + 2.5, mood: 'soar', volume: 0.85, score: 0.85, f }); await st.close(); wav(path.join(tmp, 'sound.wav'), [r[0], r[1]]);
// ---- together
EDL.forEach((e, i) => { const V = `[0:v]trim=start=${e.from}:duration=${e.sec},setpts=PTS-STARTPTS,fps=60[a]`, fade = e.card ? `fade=t=in:st=0.25:d=0.5:alpha=1` : `fade=t=in:st=0.05:d=0.18:alpha=1,fade=t=out:st=${(e.sec - 0.25).toFixed(2)}:d=0.2:alpha=1`; const o = ['-r', '60', '-t', String(e.sec), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', path.join(tmp, `c${i}.mp4`)]; if (e.png) run(['-i', path.join(dir, e.take + '.mp4'), '-loop', '1', '-framerate', '60', '-t', String(e.sec), '-i', e.png, '-filter_complex', `${V};[1:v]format=rgba,${fade}[w];[a][w]overlay=shortest=0[v]`, '-map', '[v]', ...o]); else run(['-i', path.join(dir, e.take + '.mp4'), '-filter_complex', V.replace('[a]', '[v]'), '-map', '[v]', ...o]); });
fs.writeFileSync(path.join(tmp, 'list.txt'), EDL.map((e, i) => `file 'c${i}.mp4'`).join('\n'));
run(['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-i', path.join(tmp, 'sound.wav'), '-filter_complex', `[1:a]atrim=0:${total},afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2,loudnorm=I=-15:TP=-1.2:LRA=9[s]`, '-map', '0:v', '-map', '[s]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '9M', '-bufsize', '18M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total), out]);
console.log(out, total.toFixed(1), 's', (fs.statSync(out).size / 1048576).toFixed(1), 'MB', ev.length, 'sounds'); process.exit(0);
