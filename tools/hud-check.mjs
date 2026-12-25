// HUD check: on a phone, nothing on the screen may cover anything else, or your character's head and shoulders
// (src/hudlayout.js is the rule that sees to it). Plays the crowded moments of a first visit at eight phone sizes, by day
// and by night, and watches every frame's boxes. It fails, naming the two pieces and where they are, when
//   - two pieces overlap, or one covers your character, for longer than a piece needs to slide out of the way (on a very
//     small phone something that asks for an answer, or has waited its time, may stand over the body, never the head),
//   - a piece runs off the screen, or words are cut short,
//   - something that was asked for is never seen (a message, a card, the chat box that was opened), or one long message
//     keeps the next from being seen,
//   - a message is seen, goes and is back within one scene,
//   - the button that answers a card shows without the card.
//
//   node tools/hud-check.mjs              the source (.), all of it: about ten minutes
//   node tools/hud-check.mjs --dist       the built dist/ instead (--url http://... : a copy that is already served)
//   --size 360x640 --time day             part of it, about a minute; also --only news,race (turns: one message at a time)
//   --shots DIR                           a picture of every scene, and sheet-*.jpg with all of them to look over
//   --laptop                              1280x720 and 1440x900 with a mouse instead of the phones
//   --why                                 with each fault: what the layout had decided at that moment
//   --slow 4  --again 5                   a processor that many times slower; every moment that many times over
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const LAPTOP = argv.includes('--laptop'), WHY = argv.includes('--why'), SHOTS = opt('--shots', ''), ONLY = (opt('--only', '') || '').split(',').filter(Boolean);
const SIZES = (opt('--size', '') || (LAPTOP ? '1280x720,1440x900' : '390x844,844x390,360x640,667x375,390x664,375x553,360x560,320x568')).split(',').map(s => s.split('x').map(Number));
const SLOW = +opt('--slow', 1), AGAIN = +opt('--again', 1);
const TIMES = opt('--time', '') ? [opt('--time', '')] : ['day', 'night'];
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------------------------------------- in the page
// every painted box on the screen, piece by piece; what overlaps; what each message was seen for
const PAGE = (HOLD, WHY) => {
  const W = () => innerWidth, H = () => innerHeight, range = document.createRange();
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; const a = m[1].split(','); return a.length > 3 ? parseFloat(a[3]) : 1; };
  const skip = (e) => e.matches('script, style, noscript, template, #gl, .hl-wait, .hl-skip, .later, .fun-spark, #soc-splat, #soc-vig, #soc-ret, #chatter, #lm-ready');   // (#lm-ready: "Getting ready…", a screen of its own over a dimmed game)
  const paints = (e, cs) => {
    if (/^(CANVAS|IMG|svg|INPUT|VIDEO)$/.test(e.tagName)) return true;
    if (alpha(cs.backgroundColor) > 0.05 || (cs.backgroundImage && cs.backgroundImage !== 'none')) return true;
    return ['Top', 'Right', 'Bottom', 'Left'].some(s => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && alpha(cs['border' + s + 'Color']) > 0.05);
  };
  const clip = (r) => { const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(W(), r.right), y1 = Math.min(H(), r.bottom); return x1 - x0 > 1 && y1 - y0 > 1 ? [x0, y0, x1, y1] : null; };
  const name = (e) => (e.id ? '#' + e.id : '.' + (typeof e.className === 'string' && e.className.trim() ? e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase()));
  const boxesOf = (e, op, p) => {
    const cs = getComputedStyle(e); if (cs.display === 'none' || skip(e)) return;
    op *= +cs.opacity; if (op < 0.08) return;
    const vis = cs.visibility !== 'hidden', r = e.getBoundingClientRect();
    if (vis && paints(e, cs) && r.width > 1 && r.height > 1) { const b = clip(r); if (b) p.b.push(b); if (/^(CANVAS|IMG|svg|INPUT)$/.test(e.tagName)) return; }
    if (vis) words(e, cs, p);
    for (const n of e.children) boxesOf(n, op, p);
  };
  const words = (e, cs, p) => {
    const list = e.closest('#soc-chat.open .log'), L = list && list.getBoundingClientRect();   // (what has scrolled out of the open chat's list isn't on the screen, nor meant to be)
    for (const n of e.childNodes) {
      if (n.nodeType !== 3 || !n.data.trim()) continue;
      range.selectNodeContents(n);
      for (const q of range.getClientRects()) {
        if (L && (q.top < L.top - 1 || q.bottom > L.bottom + 1)) continue;
        const b = clip(q); if (b) p.b.push(b);
        if (q.width > 2 && (q.left < -2 || q.right > W() + 2 || q.top < -2 || q.bottom > H() + 2)) p.off = n.data.trim().slice(0, 40);
      }
      if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) p.cut = n.data.trim().slice(0, 60);
    }
  };
  // a layer covers the screen, or has no box of its own: what is in it are the pieces
  const pieces = (root, op, out, at) => {
    for (const e of root.children) {
      if (skip(e)) continue;
      const cs = getComputedStyle(e); if (cs.display === 'none') continue;
      const o = op * +cs.opacity; if (o < 0.08) continue;
      const r = e.getBoundingClientRect(), layer = (r.width >= W() - 1 && r.height >= H() - 1) || (!paints(e, cs) && e.children.length && (r.height < 1 || r.width < 1));
      if (layer) { pieces(e, o, out, at + name(e) + ' '); continue; }
      const p = { n: at + name(e), e, b: [], op: o }; boxesOf(e, op, p); if (p.b.length) out.push(p);
    }
  };
  const all = () => { const out = []; pieces(document.body, 1, out, ''); return out; };
  const hit = (a, b, m = 1.5) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > m;
  // your character on the screen, hips to the top of the head
  const who = () => {
    const g = window.game; if (!g || !g.player || !g.player.obj.visible || (g.state !== 'play' && g.state !== 'paused')) return null;
    const P = g.player.pos, C = g.camera, v = P.clone(), rx = Math.cos(g.rig.yaw), rz = Math.sin(g.rig.yaw), b = [1e9, 1e9, -1e9, -1e9]; C.updateMatrixWorld();
    for (const [s, y] of [[-0.3, 1.45], [0.3, 1.45], [-0.3, 0.95], [0.3, 0.95], [-0.12, 1.8], [0.12, 1.8]]) {
      v.set(P.x + rx * s, P.y + y, P.z + rz * s).project(C); if (v.z > 1) return null;
      const x = (v.x + 1) / 2 * W(), y2 = (1 - v.y) / 2 * H(); b[0] = Math.min(b[0], x); b[2] = Math.max(b[2], x); b[1] = Math.min(b[1], y2); b[3] = Math.max(b[3], y2);
    }
    return b;
  };
  const say = (b) => b.map(Math.round).join(',');
  const f = (b) => b && say([b.x0, b.y0, b.x1, b.y1]);
  const why = () => { const L = window.game.hud.layout; return `\n     me ${f(L.me)}` + L.pieces.filter(p => p.st || p.going).map(p => `\n     ${p.q || name(p.el)} ${['off', 'up', 'waits'][p.st]}${p.going ? ' going' : ''}${p.over ? ' over' : ''}, look ${p.dom}, home ${f(p.home)}, moved ${p.tx},${p.ty}, at ${f(p.box)}`).join(''); };
  const clashes = () => {
    const ps = all(), me = who(), out = [];
    for (let i = 0; i < ps.length; i++) {
      if (ps[i].off) out.push([`${ps[i].n} runs off the screen: "${ps[i].off}"`, '']);
      if (ps[i].cut) out.push([`${ps[i].n} is cut short: "${ps[i].cut}"`, '']);
      for (let j = i + 1; j < ps.length; j++) {
        if (ps[i].n.startsWith('#curtain') && ps[j].n.startsWith('#curtain')) continue;   // (the title's own lines, one under the other: tall letters' boxes touch)
        let w = null; for (const a of ps[i].b) { for (const b of ps[j].b) if (hit(a, b)) { w = [a, b]; break; } if (w) break; }
        if (w && ps.some(p => p.e.matches('#soc-chat.open') && (p === ps[i] || p === ps[j])) && [ps[i], ps[j]].some(p => p.e.matches('#mini, #menubtn, #fun-pts, #compass'))) continue;   // (on a phone the chat box you opened is a sheet over the gauges)
        if (w) out.push([`${ps[i].n} and ${ps[j].n} overlap`, `[${say(w[0])}] [${say(w[1])}]`]);
      }
      const may = me && game.hud.layout.pieces.find(p => p.el && p.over && p.st === 1 && (p.el === ps[i].e || p.el.contains(ps[i].e) || ps[i].e.contains(p.el)) && Math.min(W(), H()) <= 400 && Math.max(W(), H()) <= 700);
      const c = me && ps[i].b.find(a => hit(a, me)); if (c && !may) out.push([`${ps[i].n} covers the character`, `[${say(c)}] [${say(me)}]`]);
      else if (c && may.over < 2) { const head = [me[0], me[1], me[2], me[1] + (me[3] - me[1]) * 0.4], d = ps[i].b.find(a => hit(a, head)); if (d) out.push([`${ps[i].n} covers the character's head`, `[${say(d)}] [${say(head)}]`]); }
    }
    return out;
  };
  // watching: what lasts longer than HOLD seconds is a fault; and how long each toast and place name could be read
  game.hud.turn = () => true;   // (in the game news waits its turn, hud.js turn(): here it all comes at once, or there would be nothing to check)
  const since = new Map(), gone = new Map(), W8 = window.__hud = { bad: new Map(), seen: new Map(), back: true, scene: '', clashes, all: () => all().map(p => `${p.n} ${say(p.b.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]))}`) };
  // the words of every message on the screen, whether or not they can be seen; and whether they can
  const MSG = '#toasts .toast .tt, #banner .bt, #fun-splash .t, #soc-card .t, #soc-chat .ln, #soc-chat .in, #prompt span, #travel .coach .tx, #class-up .n, #sem-up .su-t, #celebrate .ct';
  const canSee = (e) => { if (!e.getClientRects().length) return false; let o = 1; for (let q = e; q && q !== document.body; q = q.parentElement) { if (q.matches('.hl-wait, .hl-skip, .later')) return false; const c = getComputedStyle(q); if (c.visibility === 'hidden') return false; o *= +c.opacity; } return o > 0.6; };
  const text = (e) => (e.tagName === 'INPUT' ? 'the chat box' : e.textContent);
  let last = 0, prev = 0;
  const tick = () => {
    requestAnimationFrame(tick); const t = performance.now(); if (t - last < 80) return; const dt = Math.min(0.3, (t - last) / 1000); last = t;
    const now = new Set();
    if (!W8.scene || t - prev < 60) { since.clear(); return; }
    for (const [k, d] of clashes()) { const id = W8.scene + '|' + k; now.add(id); if (!since.has(id)) since.set(id, t); else if (t - since.get(id) > HOLD * 1000 && !W8.bad.has(id)) W8.bad.set(id, d + (WHY ? why() : '')); }
    for (const k of since.keys()) if (!now.has(k) && !k.includes('|a card')) since.delete(k);
    const up = new Set();
    for (const e of document.querySelectorAll(MSG)) if (canSee(e)) { const k = text(e); if (!e.closest('#soc-chat')) up.add(k); W8.seen.set(k, (W8.seen.get(k) || 0) + dt); }
    // seen, gone and back (a menu or a big moment may send it away: those have the screen)
    for (const k of up) { const g = gone.get(k); if (g && g.t && t - g.t > 250 && W8.back) W8.bad.set(`${W8.scene}|"${k}" was seen, went away and came back`, `after ${((t - g.t) / 1000).toFixed(1)} s` + (WHY ? why() : '')); gone.set(k, { t: 0 }); }
    const held = new Set([...document.querySelectorAll(MSG)].filter(e => e.closest('.hl-wait, .hl-skip, .later')).map(text));   // (sent away by the layout; what its owner takes down is over)
    for (const [k, g] of gone) if (!g.t && !up.has(k)) { if (held.has(k)) g.t = t; else gone.delete(k); }
    if (document.querySelector('.fun-card, .modal:not(.hidden)') || game.fun.splashing()) gone.clear();
    // the button that answers a card, and no card
    const join = [...document.querySelectorAll('#soc-tb button[data-k="Enter"]')].some(canSee), id = W8.scene + '|a card\'s button shows and its card doesn\'t';
    if (join && !canSee(document.querySelector('#soc-card .t') || document.head)) { if (!since.has(id)) since.set(id, t); else if (t - since.get(id) > 500) W8.bad.set(id, WHY ? why() : ''); } else since.delete(id);
  };
  W8.go = (s, back = true) => { W8.scene = s; W8.back = back; since.clear(); gone.clear(); W8.seen.clear(); prev = performance.now(); };
  // an invitation with a two-line title, and a message as long as they come
  W8.card = () => { const S = game.social; S.othersCount = () => 3; S.card({ id: 'hudcheck', kicker: 'Campus event', title: 'Snowball Showdown on the Main Quad', text: 'Starts in two minutes. Everyone near the Quad is in.', yes: 'Join', ttl: 14 }); };
  W8.long = () => { game.social.othersCount = () => 3; game.hud.toast('Lost and found', 'Someone left a scarf, a calculator and one very good sandwich on the steps of the Main Library. If any of them are yours, the desk inside has them until Friday, except for the sandwich, which a squirrel has already claimed as its own.', 6000); };
  tick();
};

// ---------------------------------------------------------------------------------------------- the moments
// each sets the stage in the page; ms: how long it is watched
const LONG = 'Siebel Center for Computer Science';
const SCENES = {
  first: { ms: 1900, run: () => { const g = game; sim.tp(-124, -284, 2.6); sim.look(2.6, 0.12, 4.6); g.guide.begin(0, 0, false, 1); } },   // (a first visit's first minute: June and her card)
  more: { ms: 1700, run: () => { const g = game; g.guide.stop(); sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); window.__prompt = 'Sit on the lawn and read for a while'; if (g.travel.tEl) g.travel.more(true); } },
  five: { ms: 1700, run: () => { const g = game; g.guide.stop(); window.__prompt = 'Sit on the lawn and read for a while'; if (g.travel.tEl) g.travel.pick(true); } },
  arrive: { ms: 1900, night: true, run: (n) => { const g = game, h = g.hud; sim.tp(-124, -284, 2.6); sim.look(2.6, 0.12, 4.6); g.guide.begin(0); h.seen.clear(); h.curPlace = null; h.placeTimer = 0; if (n) g.travel.coach('light', true); else g.travel.coach('travel', true); } },
  news: { ms: 1900, night: true, run: (n) => { const g = game, h = g.hud; g.guide.begin(1); h.toast('Credit hours', "Your acorns so far are 3 credit hours: you're in Freshman Fall. 1 reward is yours in the Shop. Tap your acorns for your transcript.", 9000); if (n) h.toast('No squirrels out', "They're asleep in their nests up in the trees. Come back in the morning.", 6000); h.toast('Next goal', 'Pose with the Alma Mater · 210 m', 4000); g.fun.award(25, 'New friend', { quiet: true, noFx: true }); } },
  prompt: { ms: 1700, run: (n, L) => { const g = game, h = g.hud; sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); g.guide.begin(2); window.__prompt = `Enter the ${L}`; h.showBanner(L, 'University of Illinois', 'Discovered'); g.travel.coach('bike', true); } },
  goal: { ms: 1200, run: (n, L) => { const g = game; g.guide.stop(); window.__goal = L; window.__prompt = 'Sit on the lawn and read for a while'; } },
  invite: { ms: 1900, run: () => { const g = game, S = g.social; S.othersCount = () => 3; S.card({ id: 'hudcheck', kicker: 'Campus event', title: 'Snowball Showdown on the Main Quad', text: 'Starts in two minutes. Everyone near the Quad is in.', yes: 'Join', ttl: 14 }); window.__marks = [{ x: 60, y: 2, z: 20, label: 'Snowball Showdown', icon: '❄', color: '#7ec8ff' }, { x: -30, y: 2, z: 30, label: 'Maya', icon: '📍', color: '#ffb27a' }, { x: 6, y: 2, z: -120, label: 'Flash Mob', icon: '♪', color: '#e08aff' }]; } },
  event: { ms: 1900, run: () => { const g = game, S = g.social; window.__panel = ['<div class="k"><span>Campus event</span><span class="live">Live</span></div><div class="t">Snowball Showdown</div><div class="d">Hit the other team. First to 30 wins, and the clock is running.</div><ol><li><span>Orange</span><b>12</b></li><li><span>Blue</span><b>9</b></li></ol>', '<button class="soc-btn" data-leave>Leave</button>']; S.feed('<b>Maya</b> hit <b>Jon</b> with a snowball', 6000); S.feed('<b>Ravi</b> joined the blue team', 6000); g.hud.toast('Snowball Showdown', 'You are on the orange team.', 4000); } },
  talk: { ms: 2600, run: () => { const Q = game.fun.quests, n = Object.values(Q.npcs)[0]; sim.tp(n.x + 1.2, n.z + 1.4, -0.7); setTimeout(() => { Q.talk(n); game.fun.dlg.shown = 400; }, 500); } },
  quest: { ms: 2200, run: () => { const g = game; g.guide.begin(3); g.fun.ui.showSplash('Quest started', 'Squirrel Census', 'Count the squirrels on the Main Quad before the bell. Look up in the trees too.'); g.hud.toast('Quest', 'Follow the gold flag on the compass.', 5000); g.hud.showBanner('Main Quad', 'University of Illinois', 'Discovered'); } },
  race: { ms: 4300, run: () => { const g = game; g.guide.stop(); sim.tp(-62, -300, 0); const p = g.fun.races.prompt({ x: -62, z: -300 }); p.onInteract(); g.hud.toast('Next goal', 'Pose with the Alma Mater · 210 m', 4000); } },
  credit: { ms: 1800, run: () => { const g = game; sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); g.guide.begin(1); g.hud.toast('New place', 'Main Quad', 4000); g.degree.ui.slip([{ code: 'KIN 470', name: 'The Goalie Watches You Back', hours: 3 }, { code: 'HIST 320', name: 'Keeper of Traditions', hours: 3 }, { code: 'X', name: 'X', hours: 2 }]); g.hud.showBanner('Main Quad', 'University of Illinois', 'Discovered'); } },
  semester: { ms: 2400, run: () => { const g = game; sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); g.guide.begin(1); g.hud.toast('New place', 'Main Quad', 4000); g.progress.moment(1, 2); g.hud.showBanner('Foellinger Auditorium', 'University of Illinois', 'Discovered'); } },
  degree: { ms: 2200, run: () => { const g = game; g.progress.moment(8, 9); g.travel.coach('travel', true); } },
  suit: { ms: 2600, run: () => { const g = game; g.guide.begin(5); g.gadgets.setSuit(true); g.hud.toast('Illini Suit', 'Hold the swing button near a tall building.', 5000); } },
  streak: { ms: 1700, run: () => { const S = game.streak, U = S.ui; window.__streak = true; S.begin(); U.show(); U.move('Rooftop landing', 120, true, true); } },
  cannon: { ms: 4000, run: () => { game.gadgets.setSuit(false); game.guide.stop(); setTimeout(() => game.travel.go('cannon'), 500); } },
  fly: { ms: 2600, run: () => { game.input.pressed.add('Space'); } },
  // the ones that were wrong once: what each asks for must be seen (sees), and a message behind a long one too
  chat: { ms: 2400, sees: ['the chat box'], run: () => { const S = game.social; S.othersCount = () => 3; S.card({ id: 'hudcheck', kicker: 'Campus event', title: 'Snowball Showdown', text: 'Starts in two minutes.', yes: 'Join', ttl: 14 }); for (const t of ['Anyone at the Quad?', 'On my way, two minutes', 'Meet at the Alma Mater', 'Bring a snowball', 'Here!']) S.text.system(t); setTimeout(() => S.text.open(), 1100); } },
  boosted: { ms: 3200, sees: ['Foellinger Auditorium'], run: () => { const g = game; g.gadgets.ui.perfect('Boosted!'); setTimeout(() => g.hud.showBanner('Foellinger Auditorium', 'University of Illinois', 'Discovered'), 1300); } },
  card: { ms: 2200, sees: ['Snowball Showdown on the Main Quad'], run: () => { game.guide.begin(1); __hud.card(); } },
  names: { ms: 9000, tiny: true, sees: ['Krannert Center for the Performing Arts'], run: () => { const g = game; g.guide.begin(1); g.hud.showBanner('Krannert Center for the Performing Arts', 'University of Illinois', 'Discovered'); } },
  long: { ms: 21000, tiny: true, sees: ['Lost and found', 'Next goal'], run: () => { game.guide.begin(1); __hud.long(); game.hud.toast('Next goal', 'Pose with the Alma Mater', 4000); } },
  worst: { ms: 21000, tiny: true, sees: ['Snowball Showdown on the Main Quad', 'Lost and found'], run: () => { game.guide.begin(1); __hud.card(); __hud.long(); } },
  flipA: { ms: 9000, tiny: true, run: () => { const g = game; window.__prompt = 'Sit on the lawn and read for a while'; g.guide.begin(1); g.hud.showBanner('Main Quad', 'University of Illinois', 'Discovered'); g.hud.toast('New place', 'Main Quad', 9000); } },
  flipB: { ms: 9000, tiny: true, run: () => { const g = game; g.guide.begin(1); g.travel.coach('travel', true); g.hud.showBanner('Main Quad', 'University of Illinois', 'Discovered'); g.hud.toast('New place', 'Main Quad', 9000); } },
  photo: { ms: 1700, run: () => { const g = game, c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'); x.fillStyle = '#7a4'; x.fillRect(0, 0, 320, 240); g.fun.ui.polaroid(c.toDataURL(), 'Alma Mater'); g.hud.toast('Saved', 'Your photo is in the Journal.', 4000); g.guide.begin(4); } },
};
// between two of them: everything put away
const CLEAR = () => {
  const g = game, F = g.fun, h = g.hud; window.__prompt = window.__goal = window.__marks = window.__panel = window.__streak = null;
  if (F.dlg.on) F.dlg.close(true); if (F.races.run) F.races.stop();
  F.ui.splashQ.length = 0; F.ui.splash.classList.remove('on'); F.ui.splashUntil = 0; g.progress.after = null; g.progress.endMoment(); g.degree.ui.on = false; g.degree.ui.q.length = 0; g.degree.ui.el.classList.remove('on');
  h.$('#toasts').innerHTML = ''; if (h.banners) h.banners.length = 0; h.bannerTimer = h.bannerGap = 0; h.$('#banner').classList.remove('show'); h.$('#banner').style.opacity = 0;
  if (g.social.text.isOpen) g.social.text.close(false); g.social.text.lines.length = 0; g.social.text.render(true); g.gadgets.ui.pop.classList.remove('go');
  g.social.resCur = null; g.social.$('#soc-res').classList.remove('on');   // (the results of a campus event that was on, by the clock on the wall, when the page loaded)
  g.social.closeCard(); g.social.othersCount = () => 0; g.social.$('#soc-feed').innerHTML = ''; g.travel.hideTip(); g.streak.cancel(); g.streak.ui.hide();
  if (g.gadgets.air.mode) g.gadgets.air.toGround(); if (g.gadgets.suit.on) g.gadgets.setSuit(false);
  document.querySelectorAll('.fun-card').forEach(e => e.remove()); g.state = 'play';
};
// no campus event on the clock (they come round every 15 minutes): five minutes and more before the next
const QUIET = () => game.social.events.debugJump('snow', -500);
// what the scenes hold up as long as they last: a prompt, a goal, pins, an event's panel
const HOOKS = () => {
  game.progress.reach = () => {};   // (the acorns these scenes earn must not start a real new semester in the middle of another one)
  const g = game, h = g.hud, sp = h.setPrompt.bind(h), S = g.social, up = S.update.bind(S), pn = S.panel.bind(S);
  h.setPrompt = (t) => sp(window.__prompt ?? t);
  S.update = (dt) => { if (window.__marks) for (const m of window.__marks) S.mark(m); up(dt); if (window.__panel) pn(...window.__panel); };
  S.panel = (a, b) => { if (!window.__panel) pn(a, b); };
  const K = g.streak, ku = K.update.bind(K); K.update = (dt) => { if (window.__streak) K.ui.update(dt); else ku(dt); };
  const T = g.tracker, goals = T.goals.bind(T); T.goals = () => (window.__goal ? [{ id: 'hudcheck', label: `Visit the ${window.__goal}`, x: -5, z: -690, d: 750 }] : goals());
};

// ---------------------------------------------------------------------------------------------- the run
const errors = [], pics = {};
const fail = (s) => { if (!errors.includes(s)) errors.push(s); };
let srv = null, base = opt('--url', '');
if (!base) {
  const port = await new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
  srv = spawn(process.execPath, [new URL('./serve.mjs', import.meta.url).pathname, String(port), argv.includes('--dist') ? 'dist' : '.'], { stdio: 'ignore' });
  await wait(600); base = `http://localhost:${port}/`;
}
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'], timeout: 180000, protocolTimeout: 600000 });
try {
  const page = await browser.newPage(), size = ([w, h]) => page.setViewport({ width: w, height: h, isMobile: !LAPTOP, hasTouch: !LAPTOP, deviceScaleFactor: SHOTS ? 2 : 1 });
  await size(SIZES[0]);
  // tests never reach the real stats server or Cloudflare's analytics, and never join the campus other people are on
  await page.setRequestInterception(true);
  page.on('request', r => (/^https?:\/\/([a-z0-9-]+\.)*(illinoissimulator\.com|cloudflareinsights\.com)\//.test(r.url()) ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('uiuc.mp', '0'); localStorage.setItem('uiuc.clock', 'golden'); localStorage.setItem('uiuc.install', JSON.stringify({ v: 1, yes: true })); /* (the Home Screen card would cover it all after three minutes) */ } catch { /* storage off */ } });
  page.on('pageerror', e => fail('page error: ' + e.message));
  await page.goto(`${base}?debug&wx=clear`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction('window.__ready === true || !!document.querySelector("#loaderr:not(.hidden)")', { timeout: 180000, polling: 200 });
  if (SLOW > 1) await page.emulateCPUThrottling(SLOW);
  await page.evaluate(PAGE, 0.35, WHY);
  const at = (s) => `${s[0]}x${s[1]}`;
  const shoot = async (tag) => { if (!SHOTS) return; const f = path.join(SHOTS, tag.replace(/\s+/g, '-') + '.jpg'); await page.screenshot({ path: f, type: 'jpeg', quality: 74 }); const k = tag.split(' ')[0]; (pics[k] || (pics[k] = [])).push([tag, f]); };
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  // the title, over two places the camera flies by
  await wait(2200);
  if (!ONLY.length || ONLY.includes('title')) for (const time of TIMES) {
    await page.evaluate((h) => sim.time(h), time === 'day' ? 14 : 21); await wait(1100);
    for (const s of SIZES) {
      await size(s); await page.evaluate(() => { game.hud.flyLabel.style.transition = 'none'; }); await wait(700);
      for (const [k, d] of await page.evaluate(() => __hud.clashes())) fail(`${at(s)} ${time} title: ${k} ${d}`);
      await shoot(`${at(s)} ${time} title`);
    }
  }
  await size(SIZES[0]); await wait(300); await page.evaluate(HOOKS); await page.evaluate(() => game.hud.startPlay()); await wait(2600);
  for (const time of TIMES) {
    await page.evaluate((h) => sim.time(h), time === 'day' ? 14 : 21); await wait(300);
    for (const s of SIZES) {
      await size(s); await page.evaluate(QUIET); await wait(350);
      for (let k = 0; k < AGAIN; k++) for (const [name, S] of Object.entries(SCENES)) {
        if (ONLY.length ? !ONLY.includes(name) : (time === 'night' && !S.night) || (S.tiny && Math.max(...s) > 700)) continue;   // (by night: the moments that differ then; tiny: small phones only)
        await page.evaluate(() => __hud.go(''));   // (the last scene is over: what putting it away brings back, a prompt after a conversation, isn't its doing)
        if (name !== 'fly') { await page.evaluate(CLEAR); if (S.sees || S.tiny) await page.evaluate(() => { sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); window.__prompt = ''; }); await wait(120); }   // (on the open lawn, and no squirrel asks for anything)
        const tag = `${at(s)} ${time} ${name}`;
        await page.evaluate((t) => __hud.go(t), tag);
        await page.evaluate(S.run, time === 'night', LONG);
        await wait(S.ms * 0.62); await shoot(tag); await wait(S.ms * 0.38);
        for (const m of S.sees || []) { const t = await page.evaluate((m) => __hud.seen.get(m) || 0, m); if (t < 0.6) fail(`${tag}: "${m}" was asked for and was seen for ${t.toFixed(1)} s`); }
      }
      await page.evaluate(() => __hud.go('')); await page.evaluate(CLEAR);
    }
  }
  for (const [k, d] of await page.evaluate(() => [...__hud.bad])) { const [tag, what] = k.split('|'); fail(`${tag}: ${what} ${d}`); }
  // the fullest results card there is: all of it in the window, nothing to scroll for
  if (!ONLY.length || ONLY.includes('card')) for (const s of SIZES) {
    await size(s); await wait(250); await page.evaluate(() => { __hud.go(''); const U = game.fun.ui, row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`; window.__card = U.card(`<div class="k">McFarland Bell Tower</div><h2>You rang the bell!</h2><div class="medal" style="background:#ffd24a">G</div><div class="big">15.4 s</div><div class="nb">New best</div><div class="rows">${row('Your friend', '18.0 s')}${row('Leaps', 14)}${row('Acorns', '5 of 13')}${row('Fastest to the bell', '15.4 s')}</div><div class="rew">+243</div>`, [{ label: 'Climb again', key: 'R', gold: true }, { label: 'Try The Long Lane', key: 'N' }, { label: 'Leave', key: 'Esc' }]); U.dare(window.__card, () => {}); });
    await wait(700); await shoot(`${at(s)} day card`);
    const r = await page.evaluate(() => { const el = window.__card.el, q = el.getBoundingClientRect(), out = { top: Math.round(q.top), bottom: Math.round(innerHeight - q.bottom), more: el.scrollHeight - el.clientHeight, cls: el.className }; window.__card.close(); return out; });
    if (r.top < 0 || r.bottom < 0 || r.more > 2) fail(`${at(s)}: a full results card does not fit the window (${JSON.stringify(r)})`);
  }
  // the game's own turns (hud.js turn()): a stamp, a place, a tip and a card asked for in the same breath are said one after the other, all of them; none in the middle of a combo
  if (!ONLY.length || ONLY.includes('turns')) {
    await size(SIZES[0]); await page.evaluate(() => { __hud.go(''); }); await page.evaluate(CLEAR); await page.evaluate(QUIET); await wait(300);
    const r = await page.evaluate(async () => {
      const g = game, h = g.hud, S = g.social, was = h.turn, nap = (ms) => new Promise(r => setTimeout(r, ms)), had = new Set(); let most = '', n = 0; delete h.turn; g.guide.stop && g.guide.run && g.guide.stop(); sim.tp(2, 60, 0); window.__prompt = ''; g.fun.heldToasts.length = 0; g.travel.saidAt = {}; g.travel.shown = {};
      const up = () => [h.$('#toasts').children.length > 1 && 'two-toasts', h.bannerTimer > 0 && 'place', h.$('#toasts').children.length && 'toast (' + [...h.$('#toasts').children].map(e => e.textContent.trim().slice(0, 50)).join(' | ') + ')', g.travel.tip && 'tip', S.cardCur && 'card'].filter(Boolean);
      let mid = true; Object.defineProperty(g.toys, 'mid', { get: () => mid, configurable: true });
      h.toast('Passport stamp', 'Combos: first bank.', 1800, { ambient: true }); h.toast('A slackline', 'Jump on it, and keep bouncing.', 1800, { ambient: true }); h.showBanner('Main Quad', 'University of Illinois', 'Discovered'); S.card({ id: 'hudturn', kicker: 'Daily challenge', title: 'Step inside', text: 'Go in.', yes: 'Track', no: 'Later', ttl: 3, prio: 0 }); g.travel.want = ['bike', 30];
      await nap(1500); const early = up().filter(k => k !== 'place' || h.bannerNow && h.bannerNow[3]).join(' and '); mid = false;
      for (const t0 = performance.now(); performance.now() - t0 < 60000 && had.size < 4;) { const u = up(); if (u.length > n) { n = u.length; most = u.join(' with '); } for (const k of u) had.add(k.split(' ')[0]); await nap(80); }
      delete g.toys.mid; h.turn = was; return { most: n > 1 && most, early, missing: ['place', 'toast', 'tip', 'card'].filter(k => !had.has(k)) };
    });
    if (r.early) fail(`turns: ${r.early} came up in the middle of a combo`); if (r.most) fail(`turns: said at once: ${r.most}`); if (r.missing.length) fail(`turns: never said: ${r.missing.join(', ')}`);
  }
  // nothing gets lost: seven messages at once on the smallest screen, with other players about, each one seen
  if (!ONLY.length || ONLY.includes('queue')) {
    await size(SIZES[Math.min(2, SIZES.length - 1)]); await wait(300);
    const sent = await page.evaluate(() => {
      const g = game, h = g.hud; sim.tp(2, 60, 0); sim.look(0, 0.12, 4.6); __hud.go('queue', false); g.guide.begin(1); g.social.othersCount = () => 3; window.__prompt = 'Sit on the lawn and read for a while';
      h.toast('Message one', 'The first of five that arrive together.'); h.toast('Message two', 'It has more to say than the others, so it needs a second line on a phone.'); h.toast('Message three', 'Third.'); h.toast('Message four', 'Fourth.'); h.toast('Message five', 'Last.');
      h.showBanner('Morrow Plots', 'University of Illinois', 'Discovered'); g.fun.ui.showSplash('Quest started', 'Squirrel Census', 'Count the squirrels on the Main Quad.');
      return ['Message one', 'Message two', 'Message three', 'Message four', 'Message five', 'Morrow Plots', 'Squirrel Census'];
    });
    let seen = {}; for (let i = 0; i < 90 && sent.some(m => !(seen[m] > 1.8)); i++) { await wait(500); seen = Object.fromEntries(await page.evaluate(() => [...__hud.seen])); }
    for (const m of sent) if (!(seen[m] > 1.8)) fail(`queue: "${m}" was sent and could be read for ${(seen[m] || 0).toFixed(1)} s only`);
    for (const [k, d] of await page.evaluate(() => [...__hud.bad])) if (k.startsWith('queue|')) fail(`queue: ${k.slice(6)} ${d}`);
  }
  // the sheets: one per size
  for (const [k, list] of Object.entries(pics)) {
    const tall = +k.split('x')[1] > +k.split('x')[0], q = await browser.newPage(); await q.setViewport({ width: 1500, height: 900 });
    await q.setContent(`<style>body{margin:0;background:#222;display:flex;flex-wrap:wrap;gap:6px;font:12px sans-serif;color:#fff}figure{margin:0}img{height:${tall ? 560 : 226}px;display:block}</style>` + list.map(([t, f]) => `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}"><figcaption>${t}</figcaption></figure>`).join(''));
    await wait(300); await q.screenshot({ path: path.join(SHOTS, `sheet-${k}.jpg`), type: 'jpeg', quality: 80, fullPage: true }); await q.close();
  }
} catch (e) { fail(String(e && e.stack || e)); }
await browser.close(); if (srv) srv.kill();
if (errors.length) { console.error(`HUD CHECK FAILED (${errors.length})`); for (const e of errors) console.error(' -', e); process.exit(1); }
console.log(`hud check passed: ${SIZES.map(s => s.join('x')).join(', ')}; ${TIMES.join(' and ')}`);
process.exit(0);   // (a browser that is slow to close kept the check, and whatever waited for it, hanging)
