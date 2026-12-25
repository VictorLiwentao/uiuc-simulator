// npm run stage: a game under the open sky is never drawn from inside a building. (A door takes a moment to open: whoever ran on and
// started a game meanwhile had the room put over it, and climbed or rolled in the dark.) In node, no browser.
import './finds/dom.mjs';
import fs from 'node:fs';
const { Stage } = await import('../src/fun/stage.js'), { Activities } = await import('../src/activities.js');
let bad = 0; const ok = (c, s) => { console.log(`${c ? 'ok ' : 'BAD'} ${s}`); if (!c) bad++; }, none = () => {}, cls = { add: none, remove: none, toggle: none };
// a campus with a building in it, as far as a game asks (src/interiors/index.js: exit() does nothing while a door is moving)
const world = (inside, busy) => { const I = { inside: inside ? {} : null, busy, dawn: false, exit(o) { if (!this.inside || this.busy) return; I.how = o; this.inside = null; g.indoors = null; } }, g = { interiors: I, indoors: inside ? {} : null, state: 'play', input: {}, hud: { root: { classList: cls }, toast: none }, rig: {}, camera: { position: { clone: none }, quaternion: { clone: none }, fov: 60 }, player: { obj: { visible: true }, pos: { x: 0, y: 0, z: 0 } } }; return g; };
const start = (inside, busy, opt = {}) => { const g = world(inside, busy), s = new Stage({ g, races: {}, golf: {}, sfx: { secret: none }, bump: none, s: {} }, { id: 'x', name: 'x', line: '', css: '', html: '', ...opt }); s.el = { classList: cls }; s.made = true; s.start = () => { s.began = !!g.interiors.inside; }; const on = s.enter(); return { on, began: s.began, g }; };
{ const a = start(false, false), b = start(true, false), c = start(false, true), d = start(true, true), e = start(true, false, { inside: true });
  ok(a.on && a.began === false, 'outdoors a game starts');
  ok(b.on && b.began === false && b.g.interiors.how && b.g.interiors.how.instant && b.g.interiors.how.keepPos, 'started from inside a building, you are out of it before the game begins');
  ok(!c.on && !d.on && c.g.state === 'play', 'while a door is opening no game starts, and nothing is left half done');
  ok(e.on && e.began === true, 'a game that is played in a room stays in it'); }
{ const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), D = fs.readdirSync(new URL('../src/', import.meta.url)).filter(d => fs.existsSync(new URL(`../src/${d}/index.js`, import.meta.url)) && /extends Stage/.test(src(`${d}/index.js`))), IN = D.filter(d => /inside: true/.test(src(`${d}/index.js`)));
  ok(D.length >= 4 && IN.join() === 'rink', `of ${D.join(', ')} only the rink is played indoors (${IN.join(', ')})`); }
{ const A = (busy) => { const g = world(false, busy); return Activities.prototype.candidates.call({ g, fixed: [{ x: 0, z: 0, r: 2, label: 'here' }], squirrels: { nearestFeedable: none }, frisbee: {}, bgrid: new Map(), extra: [() => ({ d: 0.5, label: 'Climb: High Tide' })] }, { x: 0, y: 0, z: 0 }); };
  ok(A(false) && !A(true), 'while a door is opening there is nothing to press E for'); }
console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
