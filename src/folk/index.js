// The campus characters: people (and one squirrel) you remember, each with one small, odd request of its own. They run on the
// same engine as the students' quests (fun/quests.js: talk, take it, do it, be thanked), one file each:
//   export default { id, cast, def }
//   cast   who they are and where they stand, as in CAST (fun/quests.js), and any of:
//            dress(ch, THREE)    called once on their Character: costume, props in the hand
//            make(fun, d)        returns your own stand-in for NPC (same x, z, name, role, voice, setMark, update(dt, P, done))
//   def    (Q) => the request, as in DEFS (fun/quests.js): title, where, reward, brief, intro, accept, remind, done, after,
//          begin, tick, prompt, objective, events, cleanup ...
// Each is a class in the catalogue too (degree/classes.js FOLK, by id). A new character: its file, a line here, a line there.
import statue from './statue.js';
import gus from './gus.js';
import quill from './quill.js';
import kernel from './kernel.js';
import mayor from './mayor.js';
import tilly from './tilly.js';
import ollie from './ollie.js';
import bram from './bram.js';
import ghost from './ghost.js';
import duck from './duck.js';

const ALL = [statue, gus, quill, kernel, mayor, tilly, ollie, bram, ghost, duck];

export const FOLK_CAST = Object.fromEntries(ALL.map(f => [f.id, f.cast]));
export const folkDefs = (Q) => ALL.map(f => ({ id: f.id, giver: f.id, folk: true, ...f.def(Q) }));
