// What the test tools run in the page before any game script: page.evaluateOnNewDocument(ALONE or PRELUDE).

// A test never joins the public campus, where people are playing: multiplayer's code loads and runs, but its relays
// never answer. For the checks that start playing (check.mjs, memory-check.mjs, flicker-check.mjs, loading-check.mjs).
export const ALONE = () => {
  window.WebSocket = class extends EventTarget { constructor(url) { super(); this.url = String(url); this.readyState = 0; } send() {} close() {} };
  Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
};

// Somebody who has played before: Orientation is behind them. A new player gets June's phone call a few seconds in, and
// the game waits while it rings: a tool that walks or steps through the campus would go on over a stopped world. For
// every tool that calls startPlay() and isn't about the opening itself.
export const SETTLED = () => { try { if (!localStorage.getItem('uiuc.guide')) localStorage.setItem('uiuc.guide', '{"v":2,"st":"done","step":5}'); } catch (e) { /* storage off */ } };

// Two runs build and draw the same thing (pixel-compare.mjs, geo-hash.mjs): a seeded Math.random, a clock the tool
// moves, no multiplayer.
export const PRELUDE = () => {
  // Math.random: one seeded stream per place that asks (file and function), so pieces of the game loading side by side
  // can't take each other's numbers in a different order from run to run (the lawn's colour patches, the props...)
  let seed = 0x9e3779b9;
  const streams = new Map(), str = (k) => { let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return h; };
  const capture = (e, cs) => cs;
  const site = () => {
    const prep = Error.prepareStackTrace, lim = Error.stackTraceLimit;
    Error.prepareStackTrace = capture; Error.stackTraceLimit = 5;
    const cs = new Error().stack; Error.prepareStackTrace = prep; Error.stackTraceLimit = lim;
    if (!Array.isArray(cs) || cs.length < 3) return '?';
    const file = String(cs[2].getFileName() || '').replace(/^.*\//, '').replace(/[?#].*$/, '').replace(/-[A-Z0-9]{8}\.js$/, '.js');   // (no build hash)
    for (let i = 2; i < cs.length; i++) { const f = cs[i].getFunctionName(); if (f) return file + ':' + f + (i > 2 ? '<' + (i - 2) : ''); }
    return file + ':' + cs[2].getLineNumber();
  };
  Math.random = function () {
    const k = site(); let s = streams.get(k); if (s === undefined) s = str(k) ^ seed;
    s = (s + 0x6D2B79F5) | 0; streams.set(k, s);
    let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__seed = (v) => { seed = v | 0; streams.clear(); };
  const now = performance.now.bind(performance);
  window.__vt = null;   // set once loaded: performance.now() returns it, and the tool advances it frame by frame
  performance.now = () => (window.__vt === null ? now() : window.__vt);
  try { localStorage.setItem('uiuc.mp', '0'); } catch (e) { /* storage off */ }
  // downloads and image decodes under way (people, interiors), so a view can wait until they have all landed
  window.__busy = 0; window.__quietSince = 0;
  const track = (f) => function () { window.__busy++; const done = () => { window.__busy--; window.__quietSince = now(); }; const p = f.apply(this, arguments); p.then(done, done); return p; };
  window.fetch = track(window.fetch); window.createImageBitmap = track(window.createImageBitmap);
};
