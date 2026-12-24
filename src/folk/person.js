// The people of src/folk: an NPC with a costume and belongings, and what a phone leaves out of them. Everything that stands
// in the scene by itself (things()) goes out of the picture with distance; on Low it goes sooner, and what nobody can make
// out from across a lawn (FINE) is only drawn from close by.
import { NPC } from '../fun/npc.js';
const FINE = new Set(['npc-spectacles', 'npc-headset', 'npc-lanyard', 'npc-coins', 'npc-tie', 'npc-plate', 'npc-moustache', 'npc-feather', 'npc-binsign', 'npc-straps', 'npc-hose', 'npc-cane', 'npc-lid']);
const SEEN = 90, SEEN_LOW = 45, CLOSE = 16;   // m
const NONE = [];
export class Folk extends NPC {
  // his things outside this.obj: an array kept by whoever has any (their visible is set here and nowhere else)
  things() { return NONE; }
  // out of sight or not: a request that is running keeps its things in view from anywhere
  update(dt, P, doneHere) {
    const d = super.update(dt, P, doneHere), g = this.fun.g, low = !!(g.quality && g.quality.props < 0.6), a = this.fun.quests.active, mine = !!a && a.def.giver === this.id;
    const on = !!this.char && !this.warming && (mine ? d < 400 : d < (low ? SEEN_LOW : SEEN)), T = this.things(); for (let i = 0; i < T.length; i++) if (T[i]) T[i].visible = on;
    if (low && d < 130) { const D = this.fun.dlg, c = d < CLOSE + (this.fine ? 2 : 0) || !!(D.on && D.speaker && D.speaker.npc === this);   // (or the camera has gone to him: a talk may begin from across the lawn)
       if (c !== this.fine || (this.fineT = (this.fineT || 0) - dt) < 0) { this.fine = c; this.fineT = 1.5; const set = (o) => { if (FINE.has(o.name)) o.visible = c; }; this.obj.traverse(set); for (const o of T) if (o) o.traverse(set); } }
    return d;
  }
}
