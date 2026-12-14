// Clear the garbage loading leaves, behind the loading screen, on a computer running Chrome.
//
// Loading leaves a few hundred MB of garbage (every box and slab the landmarks were built from), and play makes little
// long-lived garbage after that, so Chrome's collector saw no reason for a full collection until its 100 s watchdog
// fired in play. That one is a memory-reducing collection, done in one go on the main thread, and with the load's
// garbage still there it froze play for 0.13-0.17 s (measured 13 Dec 2026). With the garbage cleared at load, the same
// watchdog collection takes 0.065-0.09 s, and the ordinary ones after it 6-10 ms.
//
// Making 1 GB of buffers and dropping them at once starts an ordinary full collection: Chrome counts the buffers' size
// against its limit for memory held outside the JS heap. Untouched, they are address space only, never real memory,
// and that collection frees them. (Doing it again in play does nothing: by then Chrome's limits have moved on.)
//
// Computers with 8 GB or more only (navigator.deviceMemory is undefined outside Chrome: taken as 8). Phones' browsers
// decide differently, and their memory is tight.
export function nudgeCollector(isTouch, params) {
  if (isTouch || (navigator.deviceMemory || 8) < 8 || params.has('nogcnow')) return 0;
  let hold = [];
  try { for (let i = 0; i < 4; i++) hold.push(new ArrayBuffer(256 << 20)); } catch (e) { /* no room: skip */ }
  const n = hold.length; hold = null;
  return n;
}
