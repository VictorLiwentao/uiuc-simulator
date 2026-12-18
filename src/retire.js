// Hand back the memory of vertex arrays the moment they are replaced, instead of at the browser's next full garbage
// collection.
//
// Loading replaces most landmark vertex arrays more than once (welded, repacked, pooled), and builds big scratch tables
// on the way. Dropped references alone left ~700 MB of dead arrays in memory for a minute or two on a desktop; Chrome
// then freed them all in one go, a 0.16-0.27 s freeze in play, and on a phone they raise the peak the browser kills
// the page at. Detaching a buffer (ArrayBuffer.transfer(0)) returns its memory at once.
//
// Only a buffer that exactly one geometry attribute in the scene views (counted by countViews) is detached, so an
// attribute shared by two geometries, or a view into a bigger buffer, is left to the collector.
const views = new Map();   // ArrayBuffer -> (geometry, attribute) pairs in the scene viewing it
const canTransfer = typeof ArrayBuffer !== 'undefined' && typeof ArrayBuffer.prototype.transfer === 'function'
  && !(typeof location !== 'undefined' && /[?&]noretire\b/.test(location.search));   // ?noretire: off, for comparisons

export function countViews(root) {
  views.clear();
  const geos = new Set();
  root.traverse(o => {
    const g = o.geometry; if (!g || geos.has(g)) return; geos.add(g);
    for (const a of Object.values(g.attributes)) note(a);
    note(g.index);
    for (const list of Object.values(g.morphAttributes || {})) for (const a of list) note(a);
  });
  root.traverse(o => { note(o.instanceMatrix); note(o.instanceColor); });
}
// count one subtree's views on top of what is counted (main.js: a landmark the moment it is built, so the weld workers'
// results can hand back its unwelded arrays during loading; countViews later recounts the whole scene)
export function noteViews(root) {
  const geos = new Set();
  root.traverse(o => {
    const g = o.geometry; if (!g || geos.has(g)) return; geos.add(g);
    for (const a of Object.values(g.attributes)) note(a);
    note(g.index);
    for (const list of Object.values(g.morphAttributes || {})) for (const a of list) note(a);
  });
}
function note(a) {
  const arr = a && (a.isInterleavedBufferAttribute ? a.data.array : a.array), B = arr && arr.buffer;
  if (B) views.set(B, (views.get(B) || 0) + 1);
}

// a: an attribute its geometry no longer uses. Returns the bytes handed back (0 if it was left alone).
export function retire(a) {
  if (!canTransfer || !a || a.isInterleavedBufferAttribute) return 0;
  const arr = a.array, B = arr && arr.buffer;
  if (!B || B.detached || views.get(B) !== 1 || arr.byteOffset !== 0 || arr.byteLength !== B.byteLength) return 0;
  views.delete(B);
  a.array = new arr.constructor(0);
  const n = B.byteLength;
  try { B.transfer(0); return n; } catch (e) { return 0; }
}

// scratch typed arrays a function is done with (each must be the only view of its buffer)
export function freeScratch(...arrs) {
  if (!canTransfer) return;
  for (const a of arrs) {
    const B = a && a.buffer;
    if (B && !B.detached && a.byteOffset === 0 && a.byteLength === B.byteLength) try { B.transfer(0); } catch (e) { /* left to the collector */ }
  }
}
