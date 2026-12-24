// One stream of things the player does, for anything that wants to react to them: the play stats, the guided
// start, the passport, achievements. Game code says what happened (bus.emit('suit', { on: true })) and never needs
// to know who listens; listeners subscribe (bus.on('suit', fn)) and never patch other modules' methods.
//
// Every event is listed in EVENTS with its payload, so the list is the whole vocabulary. Add a line here before
// emitting a new one: in development an unknown name logs a warning (a typo would otherwise fail silently).
// Payloads are plain data. Listeners must not throw into the game: errors are caught and logged.

export const EVENTS = {
  play: '{ first }                 play started (from the title, or back from a fast travel pick); first: first play ever on this browser',
  suit: '{ on, boosted }           the Illini Suit went on, off, or into Boosted',
  air: '{ mode }                   the suit\'s flight mode changed: swing, air, glide, roof, para, paraG, puppet, hidden, or null (on foot)',
  cannon: '{ kind }                you were fired from a cannon: kind "travel" (pocket cannon fast travel) or "shot" (a campus cannon)',
  travel: '{ name, x, z, via }     you were moved to a place: via "cannon", "fade" (picker / skip), "link" (a shared link)',
  ride: '{ what, on }              got on or off a ride: what "bike" or "board"',
  interior: '{ key, name, on }     went inside (on: true) or came back out (on: false); key is the door\'s building key',
  place: '{ name, first }          a named place banner (first: the first time this session; the passport keeps the lasting record)',
  bowl: '{ phase, total, best }   bowling at the Rec Room: phase "start" or "end" (its score, best: a new personal best)',
  climb: '{ phase, t, best }   the ARC climbing wall: phase "start" or "top" (t seconds, best: a new personal best)',
  lane: '{ phase, score }   The Long Lane: phase "start" or "done"',
  tide: '{ phase, score }   High Tide: phase "start" or "done" (its score: meters)',
  rink: '{ phase, score }   Break the Ice: phase "start" or "done"',
  tag: '{ phase, place, best }   a round of Quad Tag: phase "start" or "end" (your place, 1 the winner; best: a new personal best)',
  race: '{ id, phase, t, medal, best }   a race: phase "start", "finish" (t seconds, medal or null, best: a new personal best) or "quit"',
  quest: '{ id, phase }            a quest: phase "accept" or "complete"',
  journal: '{ id, first }          a journal goal was done',
  collect: '{ id, n, total }       a Block I token picked up (n of total)',
  stash: '{ id, n, total, area }  a squirrel stash was found (n of total)',
  acorns: '{ id, got, of }         a line of floating acorns is over: got of its acorns taken',
  feed: '{ pinto, first }          a squirrel was fed (first: a new friend)',
  secret: '{ id, n, total }        a secret was found',
  golf: '{ phase, strokes }        disc golf: phase "hole" or "round"',
  chime: '{ song }                 a Chime Hero song was played to the end',
  tower: '{ phase, score, rows }   the bell tower\'s game: phase "start" or "done"',
  event: '{ kind }                 joined a live campus event (snow, rally, tag, mob)',
  shop: '{ id }                    bought something in the acorn shop',
  share: '{ kind }                 the player shared a link: kind "race", "game" or "place"',
  guide: '{ step, phase }          Orientation (guide.js): phase "show", "done", "skip" or "finish"',
  daily: '{ id, phase }            the daily challenge: phase "done"',
  install: '{ phase }              the Home Screen app: "offer" (its card shown), "yes" (added), "launch" (opened from the icon)',
  sill: '{ phase, n }             the squirrel feeder: "place", "refill", "visits" (n squirrels came while you were away), "collect" (n gifts)',
  class: '{ id, code, name, hours, total }  a class was passed (src/degree/classes.js); total: your credit hours now',
  semester: '{ n, name }          a new semester reached (credit hours); n 9 is graduation',
  streak: '{ phase, score, mult }  a Sky Streak in the Illini Suit: "bank" (landed on a roof), "drop" (touched the ground), "best" (a new personal best)',
  move: '{ k, hard, x, y, z, planet }  a move on foot: k "jump1" "jump2" "jump3" "leap" "flip" "dive" "slide" "roll" "stomp" "stompland" "stompjump" "wall" "ledge" "bonk" "land" (hard: landing speed, m/s)',
  space: '{ on, world }           off to another world through the telescope (on: true) or back; world "quad", "corn", "bell" or "winter": one of the big ones, none: the little planets',
  planet: '{ level, what, t }     a level up there: what "start" or "done" (t seconds)',
  worldmusic: '{ level, boss, near }   the music of a big world: level 0..3 how many play, boss: the hard version for a fight, near: the name of a place whose colour is heard (or null); a field left out stays as it was',
  error: '{ kind }                 something went wrong that the player saw: kind "context-lost", "load", "crash"',
};

const DEV = typeof __DEV__ === 'undefined' || __DEV__;

class Bus {
  constructor() { this.l = new Map(); this.last = new Map(); }
  // fn(data, name); returns a function that unsubscribes. '*' hears everything.
  on(ev, fn) {
    if (DEV && ev !== '*' && !(ev in EVENTS)) console.warn(`bus: listening for unknown event "${ev}" (add it to EVENTS in src/bus.js)`);
    let a = this.l.get(ev); if (!a) this.l.set(ev, a = []);
    a.push(fn);
    return () => { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  }
  once(ev, fn) { const off = this.on(ev, (d, n) => { off(); fn(d, n); }); return off; }
  emit(ev, data = {}) {
    if (DEV && !(ev in EVENTS)) console.warn(`bus: unknown event "${ev}" (add it to EVENTS in src/bus.js)`);
    this.last.set(ev, data);
    for (const k of [ev, '*']) {
      const a = this.l.get(k); if (!a) continue;
      for (const fn of a.slice()) { try { fn(data, ev); } catch (e) { console.error(`bus: a listener for "${ev}" failed`, e); } }
    }
  }
}

export const bus = new Bus();
