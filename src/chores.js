// Work that is too much for one frame, done a little in each: add a generator that yields often (every fraction of a
// millisecond), and it gets what is left of each frame's time (main.js loop), at least MIN, until it is through. One after
// another, in the order they came. Stepped by hand (sim.step: tests, pictures) each is done at once.
//
//   game.chores.add(function* () { for (...) { ...; if (!(i & 63)) yield; } })
const MIN = 1, MOST = 5;               // ms a frame
export class Chores {
  constructor() { this.list = []; }
  add(gen, first = false) { this.list[first ? 'unshift' : 'push']((function* () { const it = gen(); if (it && it.next) yield* it; })()); }   // (a plain function is a chore of one step)   // (first: before the others)
  // spare: ms left of this frame (Infinity: all of it now)
  run(spare) {
    if (!this.list.length) return; const end = performance.now() + (spare === Infinity ? Infinity : Math.min(MOST, Math.max(MIN, spare)));
    while (this.list.length) {
      let done = true; try { done = this.list[0].next().done; } catch (e) { this.list.shift(); throw e; }
      if (done) this.list.shift(); if (performance.now() >= end) return;
    }
  }
}
