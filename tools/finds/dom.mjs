// just enough of a browser for the game's own modules to load in node (imported first; the same few lines as suit-check.mjs)
const noop = () => {}, ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop: noop }), set: (t, k, v) => (t[k] = v, true) });
Object.assign(globalThis, { window: globalThis, localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop, innerWidth: 1280, innerHeight: 720, location: new URL('http://localhost/'), matchMedia: () => ({ matches: false, addEventListener: noop }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx, style: {} }), addEventListener: noop, documentElement: { style: {} }, querySelector: () => null, body: {} };
