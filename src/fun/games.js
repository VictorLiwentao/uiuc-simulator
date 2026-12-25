// Every game on campus, in one list: the Games tab shows a card for each, the maps show its badge. A new game adds itself with one entry:
//   fun.games.add({ id, name, place, blurb, icon, at: [x, z], record: () => 'text' or '' (the best so far), go: optional });
// icon: a name from ICONS below, or a function (c) that draws in white on a badge 24 wide (-12..12). `at` may be a function, or a list of
// places ([[x, z], ...]) for a game played in several; the first is where Go takes you, unless `go` says otherwise.
// door: 'interior key' and spot: 'spot id' for a game inside a building: Go walks you in and up to it.
// map: false keeps it off the maps.
import { LANE, TIDE, TOWER, TAG_PAD } from './spots.js';
import { COURSES, modeOf } from './races.js';
import { HOLES, PAR } from './discgolf.js';
import { fmtTime } from './ui.js';
import { SPOT } from '../planets/index.js';
import { WORLDS, pieces } from '../planets/world/list.js';

const T = Math.PI * 2, line = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1])); c.stroke(); }, disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
export const ICONS = {
  golf: (c) => { line(c, -7, -7, 7, -7); line(c, 0, -7, 0, 9); for (const x of [-5, -1.7, 1.7, 5]) line(c, x, -7, x * 0.55, 0); c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(0, 6, 6, 1); c.closePath(); c.fill(); },
  board: (c) => { c.beginPath(); c.arc(0, -1, 7.5, 0, T); c.stroke(); c.save(); c.translate(0, 5.5); c.rotate(-0.12); c.beginPath(); c.roundRect(-9, -1.6, 18, 3.6, 1.8); c.fill(); c.restore(); },
  bike: (c) => { for (const x of [-5.5, 5.5]) { c.beginPath(); c.arc(x, 3, 4.2, 0, T); c.stroke(); } line(c, -5.5, 3, -1.5, -4, 3.6, -4, 5.5, 3); line(c, -1.5, -4, 0.5, 3, 3.6, -4); line(c, 3.6, -4, 3, -7, 6, -7); line(c, -4, -5.5, 0, -5.5); },
  suit: (c) => { line(c, -9, -8, 1, 1); disc(c, 3.5, -1.5, 2.6); c.lineWidth = 2.8; line(c, 2, 2, -1.5, 6, 3, 9); line(c, 2, 2, 7, 5); },
  tag: (c) => { disc(c, 2.4, -7.2, 2.7); c.lineWidth = 2.7; line(c, 1.5, -4, -1, 2, 3, 5, 2, 10); line(c, -1, 2, -4, 6, -8.5, 6); line(c, -6.5, -1.5, -3.5, -3.5, 1.5, -3.6, 5, 0, 8.5, -1.5); },
  bowl: (c) => { c.beginPath(); c.moveTo(3.4, 9); c.bezierCurveTo(-1, 3, 3.4, -1, 2.9, -4); c.arc(5, -6.5, 2.9, Math.PI * 0.75, Math.PI * 0.25); c.bezierCurveTo(6.6, -1, 11, 3, 6.6, 9); c.closePath(); c.fill(); disc(c, -4.5, 4.5, 5); c.fillStyle = c.badge; for (const [x, y] of [[-6, 2.4], [-3.6, 2], [-4.6, 4.4]]) disc(c, x, y, 0.9); },
  slap: (c) => { c.lineWidth = 2.8; line(c, 7, -9, -1, 6, -8, 7.5); c.beginPath(); c.ellipse(5, 7.4, 3.6, 1.9, 0, 0, T); c.fill(); },
  climb: (c) => { c.beginPath(); c.moveTo(-10, 9); c.lineTo(-3, -4); c.lineTo(0, 0.5); c.lineTo(3.5, -8); c.lineTo(10, 9); c.closePath(); c.fill(); c.fillStyle = c.badge; for (const [x, y] of [[-3, 5], [2, 2], [5, 6], [3, -3]]) disc(c, x, y, 1.2); },
  wall: (c) => { c.lineWidth = 1.8; for (const [x, y, w] of [[-9, -8, 8], [1, -8, 8], [-9, -2.5, 4], [-3, -2.5, 8], [7, -2.5, 2.5], [-9, 3, 8], [1, 3, 8]]) { c.beginPath(); c.roundRect(x, y, w, 4, 0.8); c.stroke(); } },
  bell: (c) => { c.beginPath(); c.moveTo(-4, -7); c.quadraticCurveTo(0, -10.5, 4, -7); c.quadraticCurveTo(5, 1, 9, 5); c.lineTo(-9, 5); c.quadraticCurveTo(-5, 1, -4, -7); c.fill(); disc(c, 0, 7.6, 2.3); },
  blocks: (c) => { for (const [x, y] of [[-8, 3], [-2.6, 3], [2.8, 3], [-2.6, -2.4], [2.8, -7.8]]) { c.beginPath(); c.roundRect(x, y, 4.8, 4.8, 1); c.fill(); } },
  planet: (c) => { disc(c, 0, 0, 5.6); c.save(); c.rotate(-0.4); c.beginPath(); c.ellipse(0, 0, 10.5, 3.4, 0, 0, T); c.stroke(); c.restore(); },
  jump: (c) => { c.beginPath(); c.moveTo(0, -9); c.lineTo(6, -2); c.lineTo(2.4, -2); c.lineTo(2.4, 4); c.lineTo(-2.4, 4); c.lineTo(-2.4, -2); c.lineTo(-6, -2); c.closePath(); c.fill(); c.beginPath(); c.ellipse(0, 8, 8, 1.6, 0, 0, T); c.fill(); },
};
const GLASS = WORLDS.reduce((n, w) => n + w.total, 0);
export const COLORS = { golf: '#e0641f', board: '#1590b8', bike: '#2c9a4b', suit: '#d2452b', tag: '#d9791b', bowl: '#3b62c9', slap: '#2779a7', climb: '#8a5a34', wall: '#a8562a', bell: '#95234a', blocks: '#7a4fc0', planet: '#6a4bb5', jump: '#c23f7c' };
// the badge: a round square (people who need you are round), its colour, a white drawing
export function drawBadge(c, icon, X, Y, s = 1, color) {
  const f = typeof icon === 'function' ? icon : ICONS[icon] || ICONS.jump, col = color || COLORS[icon] || '#c23f7c'; c.save(); c.translate(X, Y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = '#fff8ea'; c.lineWidth = 2; c.beginPath(); c.roundRect(-14, -14, 28, 28, 8); c.fill(); c.stroke();
  c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.badge = col; c.scale(0.95, 0.95); f(c); c.restore();
}

export class Games {
  constructor(fun) {
    this.fun = fun; this.list = []; const s = () => fun.s, fl = (k) => (fun.g.interiors && fun.g.interiors.flags && fun.g.interiors.flags[k]) || 0;
    const races = (m) => COURSES.filter(c => modeOf(c) === m), won = (m) => { const R = races(m).map(c => s().races[c.id]).filter(r => r && r.medal), g = R.filter(r => r.medal === 'gold').length; return R.length ? `${R.length} of ${races(m).length} medals${g ? ` · ${g} gold` : ''}` : ''; };
    // Go: the first course without a gold medal
    const pad = (m) => { const L = races(m), c = L.find(c => (s().races[c.id] || {}).medal !== 'gold') || L[0]; return [c.pad, ...L.filter(x => x !== c).map(x => x.pad)]; };
    this.add({ id: 'golf', name: 'Quad disc golf', place: 'Main Quad', blurb: 'Ride the disc through the elms. Brush the trunks to fly on.', icon: 'golf', at: [HOLES[0].tee[0] + 1, HOLES[0].tee[1] - 1], record: () => (s().golf.best ? `Best round ${s().golf.best} · par ${PAR}` : '') });
    this.add({ id: 'tag', name: 'Quad Tag', place: 'Main Quad', blurb: 'You are IT. Catch a chain of friends and run them all into the leaves.', icon: 'tag', at: TAG_PAD, record: () => { const t = s().tag; return t && t.best ? `Best ${t.best.toLocaleString()}${t.medal && t.medal !== 'none' ? ` · ${t.medal}` : ''}` : t && t.medal && t.medal !== 'none' ? `${t.medal[0].toUpperCase()}${t.medal.slice(1)}` : ''; } });
    this.add({ id: 'board', name: 'Hoverboard races', place: `${races('board').length} courses`, blurb: 'Through the rings, over the domes, against three others.', icon: 'board', at: () => pad('board'), record: () => won('board') });
    this.add({ id: 'bike', name: 'Bike races', place: `${races('bike').length} course${races('bike').length > 1 ? 's' : ''}`, blurb: 'Skid the corners, hop the planks and save your legs for the street.', icon: 'bike', at: () => pad('bike'), record: () => won('bike') });
    this.add({ id: 'suit', name: 'Illini Suit races', place: `${races('suit').length} course${races('suit').length > 1 ? 's' : ''}`, blurb: 'Off a roof and down Green Street, from balloon to balloon.', icon: 'suit', at: () => pad('suit'), record: () => won('suit') });
    this.add({ id: 'wall', name: 'Wall run', place: 'Lincoln Hall', blurb: 'Jump into the wall and run along its ledges.', icon: 'wall', at: () => { const w = fun.wall, d = w && w.doors && w.doors[0]; return d && d.spot ? [d.spot.x ?? d.spot[0], d.spot.z ?? d.spot[1]] : null; }, record: () => { const W = Object.values(s().walls || {})[0]; return W && W.time ? `Best ${fmtTime(W.time)}${W.medal && W.medal !== 'none' ? ` · ${W.medal}` : ''}` : ''; } });
    this.add({ id: 'bowl', name: 'The Long Lane', place: 'Illini Union, south lawn', blurb: 'You are the ball. One roll over the Quad, ten racks, one loop.', icon: 'bowl', at: [LANE.x, LANE.z + 2.4], record: () => { const r = s().lane || {}; return r.best ? `Best ${r.best} of 300${r.medal && r.medal !== 'none' ? ` · ${r.medal}` : ''}` : ''; } });
    this.add({ id: 'slap', name: 'Break the Ice', place: 'Ice Arena', blurb: 'Old 31, a giant goalie made of ice, has not let one in since 1931. Break him.', icon: 'slap', door: 'ice-arena', spot: 'slap', record: () => { const r = s().rink || {}; return r.best ? `Best ${r.best.toLocaleString('en-US')}${r.medal && r.medal !== 'none' ? ` · ${r.medal}` : ''}` : ''; } });
    this.add({ id: 'climb', name: 'High Tide', place: 'ARC, outdoor pool', blurb: 'The pool will not stop filling. Leap from hold to hold, a hundred meters up. A new wall every day.', icon: 'climb', at: [TIDE.x, TIDE.z], record: () => { const r = s().tide || {}; return r.time ? `Bell in ${r.time.toFixed(1)} s` : r.best ? `Best ${r.best} m` : ''; } });
    this.add({ id: 'planet', name: 'Worlds in the telescope', place: 'The Observatory', blurb: `Four big round worlds to run, swing and jump around, with ${GLASS} pieces of glass to find.`, icon: 'planet', at: [SPOT.x, SPOT.z - 1], record: () => { const n = pieces(s()), r = (s().planets || {}).quad; return [n ? `${n} of ${GLASS} pieces` : '', r && r.time ? `Four Moons ${fmtTime(r.time)}` : ''].filter(Boolean).join(' · '); } });
    this.add({ id: 'tower', name: 'The Full Peal', place: 'McFarland Bell Tower, South Quad', blurb: 'Bricks fall from the bells. Fill the rows to ring them.', icon: 'blocks', at: () => [TOWER.x, TOWER.z], record: () => { const r = s().tower || {}; return r.best ? `Best ${r.best.toLocaleString()} · ${r.rows || 0} rows` : ''; } });
    this.add({ id: 'bell', name: 'Chime Hero', place: 'Altgeld Hall', blurb: 'Play the tower\'s bells over the whole campus.', icon: 'bell', at: [-81.5, -244.9], go: () => fun.tabs.go(-80.5, -243, 'Altgeld Hall'), record: () => { const n = Object.values(s().songs || {}).filter(x => x && x.best).length; return n ? `${n} song${n > 1 ? 's' : ''} played` : ''; } });
  }
  // inside a building: a star over the game in it, to be seen from the door, whatever stands in between
  star(on) {
    if (this.stars) { for (const m of this.stars) m.removeFromParent(); this.stars = null; } const I = this.fun.g.interiors, it = on && I && I.inside && I.inside.it; if (!it || !it.spotsW) return;
    this.stars = this.list.filter(e => e.door === it.key).map(e => it.spotsW.find(s => s.id === e.spot)).filter(Boolean).map((s) => { const m = this.fun.fx.marker('★', 0.06), y = (s.y || 0) + 2.5; m.material.depthTest = false; m.position.set(s.x, y, s.z); m.onBeforeRender = () => { m.position.y = y + Math.abs(Math.sin(this.fun.t * 3)) * 0.16; }; I.scene.add(m); return m; });
  }
  add(e) { const i = this.list.findIndex(x => x.id === e.id); if (i >= 0) this.list[i] = e; else this.list.push(e); return e; }
  get(id) { return this.list.find(x => x.id === id); }
  // the button on a results card for the nearest game you have not played yet (none left: no button). leave: what to do first
  onward(id, leave) {
    const P = this.fun.g.player.pos, far = (e) => { const p = this.spots(e)[0]; return p ? Math.hypot(p[0] - P.x, p[1] - P.z) : 1e9; };
    const e = this.list.filter(e => e.id !== id && !(e.record && e.record()) && far(e) < 1e9).sort((a, b) => far(a) - far(b))[0]; return e ? [{ label: `Try ${e.name}`, key: 'N', code: 'KeyN', fn: () => { if (leave) leave(); this.go(e); } }] : [];
  }
  // where it is: a list of [x, z], none if it is not to be found
  spots(e) {
    if (e.door) { const I = this.fun.g.interiors, d = I && I.doors.find(d => d.key === e.door); return d ? [[d.x + (d.nx || 0) * 1.6, d.z + (d.nz || 0) * 1.6]] : []; }
    const a = typeof e.at === 'function' ? e.at() : e.at; return !a ? [] : Array.isArray(a[0]) ? a : [a];
  }
  go(e) {
    if (typeof e === 'string') e = this.get(e); if (!e) return; const g = this.fun.g; if (e.go) { e.go(); return; } const p = this.spots(e)[0]; if (!p) return;
    if (!e.door) { this.fun.tabs.go(p[0], p[1] + 1.2, e.name); return; }
    const I = g.interiors, d = I.doors.find(d => d.key === e.door); g.hud.menu.close(); const there = (it) => { const s = it && it.spotsW && it.spotsW.find(s => s.id === e.spot); if (!s) return; const P = g.player; P.pos.set(s.x, s.y || 0, s.z); P.speed = 0; if (it.coll) it.coll.cur = s.y || 0; g.rig.hasHead = false; };
    if (I.inside && I.inside.it.key === e.door) { there(I.inside.it); return; }
    g.spawns.travel({ x: p[0], z: p[1], yaw: Math.atan2(-(d.nx || 0), d.nz || 0), name: e.name }, async () => {
      for (let i = 0; i < 60 && (I.inside || I.busy); i++) await new Promise(r => setTimeout(r, 100));   // (the building you were in lets you go first)
      await I.enter(d); there(I.inside && I.inside.it);
    });
  }
}
