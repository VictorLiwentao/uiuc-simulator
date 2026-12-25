// Jobs: player-vs-player games anyone can start and anyone in the room can join from anywhere (GTA Online style).
// A host opens a lobby (race, tag or frisbee); everyone else gets an invite card and can join (they're taken to the
// start). The host starts it; a synchronised countdown runs on every client; results at the end. Once a game runs it
// needs no host: races time themselves, tag and frisbee pass an "IT" / "holder" token with a sequence number
// (highest wins, ties to the lower peer id), so everyone converges even if the host leaves.
// Messages (all small arrays):
//   lobby  ['lb', id, kind, opt, state, roster[], x, z]  host, on change + every 2 s while open
//          ['lj', id] / ['ll', id] to the host · ['lg', id, delayMs, seed] host starts it
//   race   ['rc', id, cp, ms] per checkpoint · ['rf', id, ms] finish
//   tag    ['tg', id, seq, itId] on every tag (+ a heartbeat from IT every 3 s)
//   disc   ['ft', id, seq, ox, oy, oz, dx, dz, speed, vy] throw · ['fc', id, seq, streak] catch / pick-up claim
//   end    ['rs', id, value] each player's own result (tag: ms as IT, frisbee: catches)
import * as THREE from 'three';
import { isTouch } from '../config.js';
import { say, touchWords } from '../input.js';
import { checkpointRing, groundRing, beam, textSprite, disposeObj } from './fx.js';
import { esc, fmtT, fmtMs, fmtD, ord, clamp, num, shortId, hashStr, rng } from './util.js';

export const COURSES = [
  { id: 'quad', name: 'Quad Dash', mode: 'foot', blurb: 'Down the Main Quad, Illini Union to Foellinger', pts: [[-12, -176], [-28, -140], [22, -85], [-22, -15], [24, 55], [-3, 118]] },
  { id: 'eng', name: 'Engineering Loop', mode: 'bike', blurb: 'Around the Engineering Quad and back', pts: ['Bardeen Quadrangle', 'Grainger Engineering Library', 'Siebel Center for Computer Science', 'Beckman Institute', 'Electrical and Computer Engineering Building', 'Bardeen Quadrangle'] },
  { id: 'sky', name: 'Campus Skyway', mode: 'board', blurb: 'Over the Quad to the Morrow Plots', pts: ['Alma Mater', 'Altgeld Hall', 'Lincoln Hall', 'Krannert Center for the Performing Arts', 'Foellinger Auditorium', 'Morrow Plots', 'Main Library'] },
  { id: 'south', name: 'Stadium Ride', mode: 'bike', blurb: 'Foellinger to Memorial Stadium', pts: ['Foellinger Auditorium', 'Smith Memorial Hall', 'South Quad', 'Krannert Art Museum', 'Activities and Recreation Center', 'Memorial Stadium'] },
];
export const RALLY = { id: 'rally', name: 'Hoverboard Rally', mode: 'board', blurb: 'The Illini Union to Memorial Stadium, through every ring', pts: [[-12, -172], 'Altgeld Hall', [-30, -110], 'Foellinger Auditorium', 'Main Library', 'Krannert Art Museum', 'Memorial Stadium'] };
export const MODES = { foot: 'on foot', bike: 'by bike', board: 'by hoverboard' };
const SHORT = { foot: 'on foot', bike: 'bike', board: 'board' };
const KINDS = { race: 'Race', tag: 'Tag', fris: 'Frisbee' };
const MAXP = 8;

// ============================================================================================== race
export class Race {
  // o: { id, course, mode, roster, goAt (performance.now ms), event, solo }
  constructor(J, o) {
    this.J = J; this.S = J.S; this.g = J.S.g; this.kind = 'race'; Object.assign(this, o);
    this.cps = J.resolveCourse(this.course, this.mode);
    this.rings = this.cps.map((c, i) => { const r = checkpointRing(c.r, i === this.cps.length - 1 ? '#ffd25a' : '#ff7a2a'); r.position.set(c.x, c.y, c.z); r.rotation.y = c.yaw; r.visible = false; this.g.scene.add(r); return r; });
    this.next = 1; this.prog = new Map(); this.done = null; this.counted = 0; this.wrongT = 0; this.endAt = null;
    this.grid();
  }
  members() { return this.roster; }
  grid() {
    const c0 = this.cps[0], c1 = this.cps[1], fx = c1.x - c0.x, fz = c1.z - c0.z, l = Math.hypot(fx, fz) || 1, ux = fx / l, uz = fz / l;
    const me = this.S.selfId(), i = Math.max(0, this.roster.indexOf(me));
    const back = 3 + (i >> 1) * 3.2, side = (i & 1 ? 1 : -1) * 1.8;
    const [x, z] = this.S.freeSpot(c0.x - ux * back - uz * side, c0.z - uz * back + ux * side, 12);
    this.S.place(x, z, Math.atan2(ux, -uz));
    const P = this.g.player;
    if (this.mode === 'bike') P.setBike(true); else if (this.mode === 'board') P.setBoard(true); else P.setBike(false);
    this.g.rig.yaw = P.facing;
  }
  okRide() { const P = this.g.player; return this.mode === 'bike' ? P.riding : this.mode === 'board' ? P.boarding : !P.riding && !P.boarding; }
  ms() { return performance.now() - this.goAt; }
  update(dt) {
    const S = this.S, P = this.g.player, now = performance.now();
    // countdown
    const left = (this.goAt - now) / 1000;
    if (left > 0) { P.stun = Math.max(P.stun, left + 0.05); P.speed = Math.min(P.speed, 0.1); const n = Math.ceil(left); if (n !== this.lastN && n <= 3) { this.lastN = n; S.count(n, false, this.course.name); } }
    else if (!this.went) { this.went = true; P.stun = 0; S.count('GO!', true); }
    // rings: the next one bright, the one after dim
    this.rings.forEach((r, i) => { r.visible = !this.done && (i === this.next || i === this.next + 1); r.userData.ring.material.opacity = i === this.next ? 0.95 : 0.35; r.userData.disc.material.opacity = i === this.next ? 0.14 + 0.06 * Math.sin(S.t * 5) : 0.04; });
    if (!this.done && this.went) {
      const c = this.cps[this.next], dy = P.pos.y + 1 - c.y, dh = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
      const inside = this.mode === 'board' ? Math.hypot(dh, dy) < c.r + 1 : dh < c.r + 0.8 && Math.abs(dy) < c.r + 1.5;
      this.wrong = !this.okRide();
      if (inside && !this.wrong) {
        const t = Math.round(this.ms());
        if (this.next === this.cps.length - 1) {
          this.done = t; S.mp.send('rf', this.id, t); this.prog.set(S.selfId(), { cp: this.next, t, fin: t });
          S.snd.fanfare(); S.fx.sparks(P.pos.x, P.pos.y + 1.5, P.pos.z, 80);
          const place = this.place(); S.call(`${ord(place)} place · ${fmtMs(t)}`, place === 1 ? '#ffd25a' : '#f4ead8');
          this.endAt = now + (this.others().every(id => this.prog.get(id) && this.prog.get(id).fin != null) ? 1500 : this.event ? 25000 : 40000);
          this.J.award(place === 1 && this.roster.length > 1 ? 100 : 40, place === 1 && this.roster.length > 1 ? 'Race win' : 'Race finished');
        } else {
          S.snd.cp(this.next); S.mp.send('rc', this.id, this.next, t); this.prog.set(S.selfId(), { cp: this.next, t });
          S.fx.burst(c.x, c.y, c.z, 18, { speed: 3, up: 0.6, color: [1, 0.7, 0.35] });
        }
        this.next++;
      }
      const n = this.cps[this.next]; if (n) S.mark({ x: n.x, y: n.y + 2, z: n.z, label: this.next === this.cps.length - 1 ? 'Finish' : `Checkpoint ${this.next}`, color: this.next === this.cps.length - 1 ? '#ffd25a' : '#ff7a2a', icon: String(this.next), shape: 'diamond' });
    }
    if (!this.endAt && now - this.goAt > (this.event ? 1e12 : 6 * 60000)) this.endAt = now;
    if (this.endAt && now > this.endAt && !this.event) this.J.finish();
  }
  others() { const me = this.S.selfId(); return this.roster.filter(id => id !== me); }
  // progress for ordering: finished (by time), then checkpoints, then distance to the next one
  score(id) {
    const p = this.prog.get(id) || { cp: 0, t: 0 };
    if (p.fin != null) return 1e12 - p.fin;
    const c = this.cps[Math.min(this.cps.length - 1, p.cp + 1)], r = this.S.isMe(id) ? { pos: this.g.player.pos } : this.S.mp.peer(id);
    const d = r ? Math.hypot(r.pos.x - c.x, r.pos.z - c.z) : 9999;
    return p.cp * 1e6 - d;
  }
  standings() { return this.roster.filter(id => this.S.isMe(id) || this.S.mp.peer(id) || this.prog.get(id)).sort((a, b) => this.score(b) - this.score(a)); }
  place() { return this.standings().indexOf(this.S.selfId()) + 1 || 1; }
  onMsg(type, a, id) {
    if (!this.roster.includes(id) && !this.event) return;
    if (this.event && !this.roster.includes(id)) this.roster.push(id);
    if (type === 'rc') { const cp = num(a[1], 0, 99), t = num(a[2], 0, 3.6e6); if (cp !== null && t !== null) { const p = this.prog.get(id); if (!p || p.fin == null) this.prog.set(id, { cp, t }); } }
    if (type === 'rf') {
      const t = num(a[1], 0, 3.6e6); if (t === null) return;
      this.prog.set(id, { cp: this.cps.length - 1, t, fin: t });
      const r = this.S.mp.peer(id); if (r) this.S.feed(`<b>${esc(r.name)}</b> finished · ${fmtMs(t)}`);
      if (this.done != null && !this.event && this.others().every(o => this.prog.get(o) && this.prog.get(o).fin != null)) this.endAt = Math.min(this.endAt || 1e15, performance.now() + 1500);
    }
  }
  hud() {
    const n = this.cps.length - 1, st = this.standings(), me = this.S.selfId(), place = this.place();
    const t = this.went ? (this.done != null ? this.done : this.ms()) : 0;
    const warn = this.wrong && this.went && this.done == null ? `<div class="d" style="color:#ff8a7a;font-weight:700">Wrong ride: ${this.mode === 'bike' ? touchWords('back on your bike (B)') : this.mode === 'board' ? touchWords('back on your board (V)') : `on foot only${say(' (B / V to step off)', ': tap Walk')}`}</div>` : '';
    return `<div class="k"><span>${this.event ? 'Event' : 'Race'} · ${SHORT[this.mode]}</span><span>${this.done != null ? 'Finished' : `CP ${Math.min(n, this.next - 1)}/${n}`}</span></div>
      <div class="t">${esc(this.course.name)}</div><div class="big">${fmtMs(t)}</div>${warn}
      <ol>${st.slice(0, 6).map((id, i) => { const p = this.prog.get(id); return `<li class="${id === me ? 'me' : ''}"><span><i>${i + 1}</i>${esc(this.S.isMe(id) ? 'You' : this.S.name(id))}</span><span>${p && p.fin != null ? fmtMs(p.fin) : `${p ? p.cp : 0}/${n}`}</span></li>`; }).join('')}</ol>
      ${this.roster.length > 1 ? `<div class="d">${ord(place)} of ${st.length}</div>` : ''}`;
  }
  results() {
    const st = this.standings(), n = this.cps.length - 1;
    const rows = st.map((id, i) => { const p = this.prog.get(id); return { p: p && p.fin != null ? ord(i + 1) : '—', n: this.S.isMe(id) ? 'You' : this.S.name(id), v: p && p.fin != null ? fmtMs(p.fin) : `DNF · ${p ? p.cp : 0}/${n}`, me: this.S.isMe(id) }; });
    const pl = this.place();
    return { kicker: `${this.course.name} · ${MODES[this.mode]}`, title: this.done != null ? (pl === 1 && st.length > 1 ? 'You won!' : `${ord(pl)} place`) : 'Race over', sub: this.done != null ? `Your time ${fmtMs(this.done)}` : 'Out of time', rows };
  }
  dispose() { for (const r of this.rings) disposeObj(r); this.g.player.stun = 0; }
}

// ============================================================================================== tag
export class Tag {
  // o: { id, roster, c: [x, z], r, goAt, endAt (perf ms), seed, event }
  constructor(J, o) {
    this.J = J; this.S = J.S; this.g = J.S.g; this.kind = 'tag'; Object.assign(this, o);
    this.seq = 0; this.it = null; this.itSince = 0; this.itMs = new Map(); this.immune = null; this.reported = new Map(); this.outT = 0; this.beatT = 0; this.seen = new Set();
    this.ring = groundRing(this.r, '#ff7a2a', 0.6); this.ring.position.set(this.c[0], 0.06, this.c[1]); this.g.scene.add(this.ring);
    const P = this.g.player; if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true);
    if (!this.event) {
      // spread out around the arena
      const i = Math.max(0, this.roster.indexOf(this.S.selfId())), n = this.roster.length, a = i / n * Math.PI * 2 + (this.seed % 100) / 16;
      const [x, z] = this.S.freeSpot(this.c[0] + Math.cos(a) * this.r * 0.55, this.c[1] + Math.sin(a) * this.r * 0.55, 15);
      this.S.place(x, z, Math.atan2(this.c[0] - x, -(this.c[1] - z)));
      const mem = this.roster.slice().sort(); this.setIt(1, mem[this.seed % mem.length], performance.now());
    }
  }
  members() {
    if (!this.event) return this.roster.filter(id => this.S.isMe(id) || this.S.mp.peer(id));
    const out = [this.S.selfId()];
    for (const [id, r] of this.S.others()) { const d = this.S.data.get(id); if (d && d.ev === 'tag' && Math.hypot(r.pos.x - this.c[0], r.pos.z - this.c[1]) < this.r + 15) out.push(id); }
    return out;
  }
  setIt(seq, id, now) {
    if (this.it) this.itMs.set(this.it, (this.itMs.get(this.it) || 0) + (now - this.itSince));
    const prev = this.it; this.seq = seq; this.it = id; this.itSince = now;
    this.immune = prev ? { id: prev, until: now + 3000 } : null;
    const S = this.S, me = S.isMe(id);
    S.vig.classList.toggle('on', me);
    if (me) { if (prev) { this.g.player.stun = 1.5; S.call("You're IT!", '#ff8a3d'); } else S.call("You're IT! Tag someone", '#ff8a3d'); S.snd.tag(); }
    else if (prev && S.isMe(prev)) { S.call(`Tagged ${esc(S.name(id))}!`, '#ffd28a'); }
    if (prev) S.feed(`<b>${esc(S.isMe(prev) ? 'You' : S.name(prev))}</b> tagged <b>${esc(S.isMe(id) ? 'you' : S.name(id))}</b>`);
    // the IT marker
    for (const m of this.members().concat(prev ? [prev] : [])) { const d = S.decor.get(S.isMe(m) ? 'me' : m); if (d && d.it) d.it.visible = false; }
    const key = me ? 'me' : id, obj = S.avatar(id);
    if (obj) { const d = S.decorFor(key); if (!d.it) d.it = textSprite('IT', { bg: '#ff5f05', color: '#fff', scale: 0.0034, size: 60, depthTest: false }); if (d.it.parent !== obj) obj.add(d.it); d.it.position.y = me ? 2.45 : 2.75; d.it.visible = true; }
  }
  claim(seq, id, by) {
    if (seq > this.seq || (seq === this.seq && id !== this.it && String(id) < String(this.it))) this.setIt(seq, id, performance.now());
  }
  update(dt) {
    const S = this.S, P = this.g.player, now = performance.now(), me = S.selfId();
    if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true);
    const mem = this.members(); for (const m of mem) this.seen.add(m);
    // nobody is IT yet (event start, or IT left): the agreed pick claims it
    if (!this.it || (!S.isMe(this.it) && !S.mp.peer(this.it))) {
      if (now > this.goAt && mem.length >= 2) { const pick = mem.slice().sort((a, b) => hashStr(a + this.seed) - hashStr(b + this.seed))[0]; if (S.isMe(pick)) { this.setIt(this.seq + 1, me, now); S.mp.send('tg', this.id, this.seq, me); } }
    }
    if (S.isMe(this.it) && now > this.goAt) {
      this.beatT -= dt; if (this.beatT <= 0) { this.beatT = 3; S.mp.send('tg', this.id, this.seq, me); }
      if (P.stun <= 0) for (const id of mem) {
        if (S.isMe(id) || (this.immune && this.immune.id === id && now < this.immune.until)) continue;
        const r = S.mp.peer(id); if (!r || !r.obj.visible) continue;
        if (Math.hypot(r.pos.x - P.pos.x, r.pos.z - P.pos.z) < 1.35 && Math.abs(r.pos.y - P.pos.y) < 1.5) { this.setIt(this.seq + 1, id, now); S.mp.send('tg', this.id, this.seq, id); S.snd.tag(); S.chat.pose('me', 'point'); break; }
      }
    }
    // stay in the arena
    const out = Math.hypot(P.pos.x - this.c[0], P.pos.z - this.c[1]) > this.r + 2;
    if (out && !this.event) { this.outT += dt; if (this.outT > 3) { this.outT = 0; const a = Math.atan2(P.pos.z - this.c[1], P.pos.x - this.c[0]); const [x, z] = S.freeSpot(this.c[0] + Math.cos(a) * this.r * 0.8, this.c[1] + Math.sin(a) * this.r * 0.8, 12); S.place(x, z, P.facing); } }
    else this.outT = 0;
    this.ring.material.opacity = 0.35 + 0.2 * Math.sin(S.t * 3);
    if (this.it && !S.isMe(this.it)) { const r = S.mp.peer(this.it); if (r) S.mark({ x: r.pos.x, y: r.pos.y + 2.9, z: r.pos.z, label: 'IT', color: '#ff5f05', icon: '!' }); }
    if (!this.event && now > this.endAt) this.J.finish();
  }
  itTime(id) { let t = this.itMs.get(id) || 0; if (id === this.it) t += Math.max(0, Math.min(performance.now(), this.over || this.endAt) - this.itSince); return t; }   // (the clock stops at the whistle, not when the card is written)
  onMsg(type, a, id) {
    if (type === 'tg') {
      const seq = num(a[1], 0, 1e6), it = typeof a[2] === 'string' ? a[2] : null; if (seq === null || !it) return;
      if (!this.event && !this.roster.includes(it)) return;
      if (!this.event && !this.roster.includes(id)) return;
      this.claim(seq, it, id);
    }
    if (type === 'rs') { const v = num(a[1], 0, 3.6e6); if (v !== null) this.reported.set(id, v); }
  }
  ending() { this.over = Math.min(performance.now(), this.endAt); const v = Math.round(this.itTime(this.S.selfId())); this.reported.set(this.S.selfId(), v); this.S.mp.send('rs', this.id, v); }   // (your own card shows what you told the others)
  hud() {
    const S = this.S, left = Math.max(0, (this.endAt - performance.now()) / 1000), mem = this.members(), meIt = S.isMe(this.it);
    const list = mem.map(id => ({ id, t: this.itTime(id) })).sort((a, b) => a.t - b.t);
    return `<div class="k"><span>${this.event ? 'Event · ' : ''}Tag</span><span class="${left < 20 ? 'live' : ''}">${fmtT(left)}</span></div>
      <div class="t">${performance.now() < this.goAt ? 'Get ready…' : meIt ? "You're IT!" : this.it ? `${esc(S.name(this.it))} is IT` : mem.length < 2 ? 'Waiting for players' : 'Picking IT…'}</div>
      <div class="d">${meIt ? 'Run into someone to tag them.' : "Don't get caught. Least time as IT wins."}</div>
      <ol>${list.slice(0, 6).map((x, i) => `<li class="${S.isMe(x.id) ? 'me' : ''}"><span><i>${i + 1}</i>${esc(S.isMe(x.id) ? 'You' : S.name(x.id))}${x.id === this.it ? ' ●' : ''}</span><span>${(x.t / 1000).toFixed(0)} s</span></li>`).join('')}</ol>`;
  }
  results() {
    const S = this.S, mem = new Set([...this.members(), ...this.seen, ...this.itMs.keys(), ...this.reported.keys()]);
    const list = [...mem].filter(id => S.isMe(id) || S.mp.peer(id)).map(id => ({ id, t: this.reported.has(id) ? this.reported.get(id) : this.itTime(id) })).sort((a, b) => a.t - b.t);
    const mine = list.findIndex(x => S.isMe(x.id)) + 1;
    return { kicker: this.event ? 'Quad Tag' : 'Tag', title: mine === 1 && list.length > 1 ? 'You win!' : list.length > 1 ? `${ord(mine)} place` : 'Game over', sub: `Least time as IT wins · you were IT for ${(this.itTime(S.selfId()) / 1000).toFixed(0)} s`,
      rows: list.map((x, i) => ({ p: ord(i + 1), n: S.isMe(x.id) ? 'You' : S.name(x.id), v: `${(x.t / 1000).toFixed(1)} s as IT`, me: S.isMe(x.id) })), place: mine, n: list.length };
  }
  dispose() {
    disposeObj(this.ring); this.S.vig.classList.remove('on');
    for (const [, d] of this.S.decor) if (d.it) { disposeObj(d.it); d.it = null; }
  }
}

// ============================================================================================== frisbee
// The disc flies on a closed-form curve (no integration), so every client draws the same flight.
const FG = 3.4, CURVE = 0.32;
export class Fris {
  constructor(J, o) {
    this.J = J; this.S = J.S; this.g = J.S.g; this.kind = 'fris'; Object.assign(this, o);
    this.seq = 1; this.holder = this.roster[0]; this.fly = null; this.ground = null; this.streak = 0; this.best = 0; this.catches = new Map(); this.reported = new Map(); this.claimBy = null;
    const m = new THREE.MeshStandardMaterial({ color: '#ff5f05', roughness: 0.35, emissive: new THREE.Color('#ff5f05'), emissiveIntensity: 0.35 });
    this.disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.035, 22), m); this.disc.castShadow = true; this.disc.name = 'social-disc'; this.g.scene.add(this.disc);
    this.ring = groundRing(this.r, '#5ec8ff', 0.4); this.ring.position.set(this.c[0], 0.06, this.c[1]); this.g.scene.add(this.ring);
    const P = this.g.player; if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true);
    const i = Math.max(0, this.roster.indexOf(this.S.selfId())), n = this.roster.length, a = i / n * Math.PI * 2;
    const [x, z] = this.S.freeSpot(this.c[0] + Math.cos(a) * 7, this.c[1] + Math.sin(a) * 7, 15);
    this.S.place(x, z, Math.atan2(this.c[0] - x, -(this.c[1] - z)));
  }
  members() { return this.roster.filter(id => this.S.isMe(id) || this.S.mp.peer(id)); }
  wantsThrow() { return this.S.isMe(this.holder) && performance.now() > this.goAt; }
  handPos(id, out) {
    const me = this.S.isMe(id), r = me ? this.g.player : this.S.mp.peer(id); if (!r) return null;
    const f = r.facing; return out.set(r.pos.x + Math.cos(f) * 0.32 + Math.sin(f) * 0.2, r.pos.y + 1.15, r.pos.z + Math.sin(f) * 0.32 - Math.cos(f) * 0.2);
  }
  at(t, out) { const F = this.fly; return out.set(F.ox + F.dx * F.s * t - F.dz * CURVE * t * t, F.oy + F.vy * t - 0.5 * FG * t * t, F.oz + F.dz * F.s * t + F.dx * CURVE * t * t); }
  throw() {
    const S = this.S, g = this.g, P = g.player, cam = g.camera, f = new THREE.Vector3(); cam.getWorldDirection(f);
    const o = this.handPos(S.selfId(), new THREE.Vector3());
    // aim assist: the teammate nearest the reticle (within ~20 degrees), else straight where the camera looks
    let best = null, bestA = 0.35;
    for (const id of this.members()) { if (S.isMe(id)) continue; const r = S.mp.peer(id); if (!r) continue; const v = new THREE.Vector3(r.pos.x - cam.position.x, 0, r.pos.z - cam.position.z); const d = v.length(); const fh = new THREE.Vector3(f.x, 0, f.z).normalize(); const a = Math.acos(clamp(v.dot(fh) / d, -1, 1)); if (a < bestA && d < 60) { bestA = a; best = r; } }
    let tx, tz, ty = 1.3;
    if (best) { const d = Math.hypot(best.pos.x - o.x, best.pos.z - o.z), tf = d / clamp(9 + d * 0.38, 11, 24), v = S.leadVel(best) || { x: 0, z: 0 }; tx = best.pos.x + v.x * tf; tz = best.pos.z + v.z * tf; }
    else { const l = Math.hypot(f.x, f.z) || 1, d = clamp(18 - f.y * 30, 8, 40); tx = o.x + f.x / l * d; tz = o.z + f.z / l * d; }
    const D = Math.max(2, Math.hypot(tx - o.x, tz - o.z)), s = clamp(9 + D * 0.38, 11, 24), T = D / s;
    // aim off for the curve so it arrives on target
    let dx = (tx - o.x) / D, dz = (tz - o.z) / D; const off = CURVE * T * T / D; const ndx = dx + dz * off, ndz = dz - dx * off, nl = Math.hypot(ndx, ndz); dx = ndx / nl; dz = ndz / nl;
    const vy = (ty - o.y + 0.5 * FG * T * T) / T;
    this.seq++; this.launch({ ox: o.x, oy: o.y, oz: o.z, dx, dz, s, vy, by: S.selfId(), t0: performance.now(), streak: this.streak });
    S.mp.send('ft', this.id, this.seq, Math.round(o.x * 100), Math.round(o.y * 100), Math.round(o.z * 100), Math.round(dx * 1000), Math.round(dz * 1000), Math.round(s * 100), Math.round(vy * 100));
    P.facing = Math.atan2(dx, -dz); S.chat.pose('me', 'throw'); S.snd.throw();
  }
  launch(F) { this.fly = F; this.holder = null; this.ground = null; this.claimBy = null; }
  claim(seq, id, streak) {
    if (seq < this.seq || (seq === this.seq && this.claimBy && String(id) >= String(this.claimBy))) return false;
    const S = this.S, lost = this.claimBy && S.isMe(this.claimBy) && !S.isMe(id);
    this.seq = seq; this.holder = id; this.claimBy = id; this.fly = null; this.ground = null;
    if (streak > 0) { this.streak = streak; this.best = Math.max(this.best, streak); this.catches.set(id, (this.catches.get(id) || 0) + 1); } else this.streak = 0;
    if (lost) S.call(`${esc(S.name(id))} got it first`, '#f4ead8');
    else if (streak > 0) { if (S.isMe(id)) S.call(`Catch! Streak ${streak}`, '#ffd28a'); else S.feed(`<b>${esc(S.name(id))}</b> caught it · streak ${streak}`, 3000); S.snd.catch(); const p = this.handPos(id, new THREE.Vector3()); if (p) S.fx.sparks(p.x, p.y + 0.3, p.z, 24); }
    return true;
  }
  update(dt) {
    const S = this.S, P = this.g.player, now = performance.now(), me = S.selfId(), d = this.disc;
    if (P.riding) P.setBike(false); if (P.boarding) P.setBoard(false, true);
    if (!this.started && now > this.goAt) { this.started = true; if (S.isMe(this.holder)) S.call(`You have the disc · ${isTouch ? 'tap Throw' : 'G'} to throw`, '#ffd28a'); }
    if (this.holder && !S.isMe(this.holder) && !S.mp.peer(this.holder)) { this.holder = null; this.ground = { x: this.c[0], z: this.c[1] }; }
    if (this.holder) { const p = this.handPos(this.holder, d.position); if (!p) d.visible = false; else { d.visible = true; d.rotation.set(0.2, S.t * 2, 0); } }
    else if (this.fly) {
      const t = (now - this.fly.t0) / 1000, p = this.at(t, d.position); d.visible = true; d.rotation.set(0.12, t * 22, 0.06);
      const hitWall = this.g.collision.inside(p.x, p.z, p.y);
      if (p.y <= 0.04 || hitWall || t > 8) {
        if (hitWall) this.at(Math.max(0, t - 0.05), p);
        p.y = 0.04; this.ground = { x: p.x, z: p.z }; this.fly = null;
        if (this.streak > 0) { S.call(`Dropped! Streak ${this.streak}`, '#f4ead8'); S.snd.drop(); } this.streak = 0;
      } else if (!(this.fly.by === me && t < 0.6)) {
        // catch: the disc comes within reach (a jump helps)
        const reach = P.onGround ? 1.5 : 1.9, cy = P.pos.y + 1.15;
        if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < reach && p.y > P.pos.y + 0.2 && p.y < cy + (P.onGround ? 1.2 : 1.8)) {
          const sq = this.seq + 1, st = this.fly.streak + 1; if (this.claim(sq, me, st)) S.mp.send('fc', this.id, sq, st);
        }
      }
    }
    if (this.ground) {
      d.position.set(this.ground.x, 0.04, this.ground.z); d.rotation.set(0, 0, 0); d.visible = true;
      S.mark({ x: this.ground.x, y: 1.2, z: this.ground.z, label: 'Disc', color: '#ff5f05', icon: '●' });
      if (Math.hypot(this.ground.x - P.pos.x, this.ground.z - P.pos.z) < 1.3) { const sq = this.seq + 1; if (this.claim(sq, me, 0)) { S.mp.send('fc', this.id, sq, 0); S.snd.pop(); } }
    }
    this.ring.material.opacity = 0.25 + 0.1 * Math.sin(S.t * 2);
    if (now > this.endAt) this.J.finish();
  }
  onMsg(type, a, id) {
    if (!this.roster.includes(id)) return;
    if (type === 'ft') {
      const n = a.slice(1, 10).map((x, i) => num(x, i === 0 ? 0 : -3e6, i === 0 ? 1e6 : 3e6)); if (n.some(x => x === null)) return;
      if (n[0] < this.seq || n[7] / 100 > 30) return;
      const r = this.S.mp.peer(id); if (!r) return;
      this.seq = n[0]; const l = Math.hypot(n[4], n[5]) || 1;
      this.launch({ ox: n[1] / 100, oy: n[2] / 100, oz: n[3] / 100, dx: n[4] / l, dz: n[5] / l, s: n[6] / 100, vy: n[7] / 100, by: id, t0: performance.now(), streak: this.streak });
      this.S.chat.pose(id, 'throw');
    }
    if (type === 'fc') { const sq = num(a[1], 0, 1e6), st = num(a[2], 0, 999); if (sq !== null && st !== null) this.claim(sq, id, Math.round(st)); }
    if (type === 'rs') { const v = num(a[1], 0, 9999); if (v !== null) this.reported.set(id, v); }
  }
  ending() { this.S.mp.send('rs', this.id, this.catches.get(this.S.selfId()) || 0); }
  hud() {
    const S = this.S, left = Math.max(0, (this.endAt - performance.now()) / 1000), meH = S.isMe(this.holder);
    const list = this.members().map(id => ({ id, c: this.catches.get(id) || 0 })).sort((a, b) => b.c - a.c);
    return `<div class="k"><span>Frisbee</span><span>${fmtT(left)}</span></div>
      <div class="t">${meH ? 'Your throw' : this.holder ? `${esc(S.name(this.holder))} has it` : this.fly ? 'Catch it!' : 'Grab the disc'}</div>
      <div class="big">Streak ${this.streak}<span style="font-size:.5em;opacity:.7"> · best ${this.best}</span></div>
      <div class="d">${meH ? `${isTouch ? 'Throw' : '<kbd>G</kbd>'} throws toward the player nearest your aim` : 'Run under it to catch. Keep the streak alive.'}</div>
      <ol>${list.slice(0, 6).map(x => `<li class="${S.isMe(x.id) ? 'me' : ''}"><span>${esc(S.isMe(x.id) ? 'You' : S.name(x.id))}${x.id === this.holder ? ' ●' : ''}</span><span>${x.c} catches</span></li>`).join('')}</ol>`;
  }
  results() {
    const S = this.S, list = this.members().map(id => ({ id, c: this.reported.has(id) ? this.reported.get(id) : this.catches.get(id) || 0 })).sort((a, b) => b.c - a.c);
    return { kicker: 'Frisbee', title: `Best streak ${this.best}`, sub: this.best >= 10 ? 'Ultimate team material.' : this.best >= 4 ? 'Nice passing!' : 'Keep practicing on the Quad.', rows: list.map((x, i) => ({ p: ord(i + 1), n: S.isMe(x.id) ? 'You' : S.name(x.id), v: `${x.c} catches`, me: S.isMe(x.id) })) };
  }
  dispose() { disposeObj(this.disc); disposeObj(this.ring); }
}

// ============================================================================================== manager
export class Jobs {
  constructor(S) {
    this.S = S; this.g = S.g; this.lobbies = new Map(); this.lobby = null; this.game = null; this.invited = new Map(); this.asked = new Set(); this.bcT = 0; this.hudT = 0; this.courseCache = new Map();
    const mp = S.mp;
    mp.on('lb', (a, id) => this.onLobby(a, id));
    mp.on('lj', (a, id) => this.onJoinReq(a, id));
    mp.on('ll', (a, id) => this.onLeaveReq(a, id));
    mp.on('lg', (a, id) => this.onGo(a, id));
    for (const t of ['rc', 'rf', 'tg', 'ft', 'fc', 'rs']) mp.on(t, (a, id) => { const G = this.game && a[0] === this.game.id ? this.game : t === 'rs' && this.last && a[0] === this.last.id ? this.last : null; if (G) G.onMsg(t, a, id); });   // (last: a game that is over and still waits for the others' own results)
    this.pad = beam('#ffd25a', 22, 0.4); this.pad.visible = false; this.g.scene.add(this.pad);
    this.g.activities.extra.push((P) => this.prompt(P));
  }
  // checkpoints for a course: [{ x, y, z, r, yaw }], the same on every client
  resolveCourse(course, mode) {
    const key = course.id + mode; if (this.courseCache.has(key)) return this.courseCache.get(key);
    const S = this.S, pts = course.pts.map(p => { if (typeof p === 'string') { const s = this.g.spawns.find(p); return [s.x, s.z]; } return S.freeSpot(p[0], p[1], 20); });
    const board = mode === 'board', out = pts.map(([x, z], i) => {
      const r = board ? 5.5 : mode === 'bike' ? 4.6 : 3.6;
      const y = board ? (i === 0 ? 2.6 : 7 + ((i * 5) % 3) * 6) : r * 0.82;
      return { x, y, z, r, yaw: 0 };
    });
    for (let i = 0; i < out.length; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + (i === 0 ? 1 : 0))]; out[i].yaw = Math.atan2(b.x - a.x, b.z - a.z); }
    this.courseCache.set(key, out); return out;
  }
  courseLength(course, mode) { const c = this.resolveCourse(course, mode); let d = 0; for (let i = 1; i < c.length; i++) d += Math.hypot(c[i].x - c[i - 1].x, c[i].z - c[i - 1].z); return d; }
  award(n, why) { this.S.award(n, why); }
  busy() { return !!(this.game || this.lobby); }
  wantsThrow() { return !!(this.game && this.game.wantsThrow && this.game.wantsThrow()); }
  throw() { if (this.game && this.game.throw) this.game.throw(); }
  ready() { return !!(this.S.mp.room && this.S.mp.selfId); }
  // ------------------------------------------------------------------ lobbies
  lbArgs(L) { return [L.id, L.kind, L.opt, L.st, L.roster.slice(0, MAXP), Math.round(L.x * 10), Math.round(L.z * 10)]; }
  broadcast(to) { const L = this.lobby; if (!L || !L.host || !this.S.isMe(L.host)) return; if (to) this.S.mp.sendTo(to, 'lb', ...this.lbArgs(L)); else this.S.mp.send('lb', ...this.lbArgs(L)); }
  create(kind, opt = '') {
    const S = this.S, P = this.g.player;
    if (this.game) { this.g.hud.toast('Busy', 'Finish your current game first.', 2500); return; }
    if (!this.ready()) { this.g.hud.toast('Connecting', S.mp.enabled ? 'Still connecting to the room. Try again in a moment.' : 'Turn on "See other players" in Settings to play with others.', 3500); return; }
    if (this.lobby) this.leave();
    let x = P.pos.x, z = P.pos.z;
    if (kind === 'race') { const [cid, mode] = opt.split(':'); const course = COURSES.find(c => c.id === cid) || COURSES[0]; const c0 = this.resolveCourse(course, mode || course.mode)[0]; x = c0.x; z = c0.z; }
    else [x, z] = S.freeSpot(x, z, 20);
    this.lobby = { id: shortId(), kind, opt, st: 'open', roster: [S.selfId()], x, z, host: S.selfId(), seen: performance.now() };
    this.broadcast();
    if (kind === 'race' && Math.hypot(P.pos.x - x, P.pos.z - z) > 25) S.travel(x, z, P.facing);
    const n = S.othersCount();
    this.g.hud.toast(`${KINDS[kind]} lobby open`, n ? `Everyone in the room got an invite. Press ${isTouch ? 'Start' : 'Enter'} when you're ready.` : `Nobody else is here yet. Share your room from the Online menu, or press ${isTouch ? 'Start' : 'Enter'} to go solo.`, 5000);
  }
  join(id) {
    const S = this.S, L = this.lobbies.get(id); if (!L || L.st !== 'open') { this.g.hud.toast('Too late', 'That game already started or closed.', 2500); return; }
    if (this.game) return;
    if (this.lobby && this.lobby.id !== id) this.leave(); this.left = null;
    this.lobby = { ...L, roster: L.roster.slice(), pending: true };
    S.mp.sendTo(L.host, 'lj', id);
    const P = this.g.player, d = Math.hypot(P.pos.x - L.x, P.pos.z - L.z);
    if (d > 20) S.travel(L.x + (Math.random() - 0.5) * 6, L.z + 4 + Math.random() * 3, P.facing);
  }
  leave() {
    const L = this.lobby; if (!L) return; this.lobby = null; this.left = L.id; this.S.closeCard(false, 'start-' + L.id);
    if (this.S.isMe(L.host)) { L.st = 'end'; this.S.mp.send('lb', ...this.lbArgs(L)); } else this.S.mp.sendTo(L.host, 'll', L.id);
  }
  onLobby(a, from) {
    const S = this.S, id = typeof a[0] === 'string' ? a[0].slice(0, 8) : null, kind = a[1], opt = typeof a[2] === 'string' ? a[2].slice(0, 24) : '', st = a[3], roster = Array.isArray(a[4]) ? a[4].filter(x => typeof x === 'string').slice(0, MAXP) : null;
    const x = num(a[5], -40000, 40000), z = num(a[6], -40000, 40000);
    if (!id || !KINDS[kind] || !['open', 'live', 'end'].includes(st) || !roster || x === null || z === null || roster[0] !== from) return;
    if (st === 'end') {
      this.lobbies.delete(id); S.closeCard(false, 'inv-' + id);
      if (this.lobby && this.lobby.id === id && !this.game) { this.lobby = null; this.g.hud.toast('Lobby closed', `${esc(S.name(from))} closed the lobby.`, 3000, { ambient: true }); }
      return;
    }
    const L = { id, kind, opt, st, roster, x: x / 10, z: z / 10, host: from, seen: performance.now() };
    this.lobbies.set(id, L); if (st === 'live') S.closeCard(false, 'inv-' + id);
    if (this.lobby && this.lobby.id === id) {
      const me = roster.includes(S.selfId()), was = this.lobby.pending; this.lobby = { ...L, pending: !!was && !me };   // (asked to join: you wait until the host has read it, however many lists without you were sent before that)
      if (st === 'live' && !roster.includes(S.selfId()) && !this.game) { this.lobby = null; this.g.hud.toast('Too late', `${esc(S.name(from))}'s game started without you. Next time!`, 3000, { ambient: true }); return; }
      if (!me && !this.game && (!was || roster.length >= MAXP)) { this.lobby = null; if (was) this.g.hud.toast('Lobby full', 'That game has no room left. Start one of your own!', 3000); return; }
      if (was && roster.includes(S.selfId())) this.g.hud.toast('Joined', `You're in ${esc(S.name(from))}'s ${KINDS[kind].toLowerCase()} lobby.`, 2500);
      return;
    }
    // invite: once per lobby, not while busy, and not more than one a minute from the same host
    if (!this.asked.has(id) && st === 'open' && !this.busy() && !S.events.inside()) {   // (busy just now: asked as soon as you are free, while it is still open)
      const ik = from + kind, last = this.invited.get(ik) || -1e9; if (performance.now() - last < 20000) return; this.asked.add(id);
      this.invited.set(ik, performance.now());
      const r = S.mp.peer(from), d = r ? Math.hypot(r.pos.x - this.g.player.pos.x, r.pos.z - this.g.player.pos.z) : 0;
      S.card({ id: 'inv-' + id, kicker: `${KINDS[kind]} invite`, title: `${esc(S.name(from))} started ${kind === 'race' ? 'a race' : kind === 'tag' ? 'a game of tag' : 'a frisbee game'}`, text: `${this.describe(L)} · ${roster.length} in · ${fmtD(d)} away. Joining takes you there.`, yes: 'Join', onYes: () => this.join(id), ttl: 16, prio: 2 });
    }
  }
  describe(L) {
    if (L.kind === 'race') { const [cid, mode] = L.opt.split(':'); const c = COURSES.find(x => x.id === cid) || COURSES[0]; return `${c.name} ${MODES[mode || c.mode] || ''}`; }
    return L.kind === 'tag' ? 'Tag · 2 minutes' : 'Frisbee catch · 2.5 minutes';
  }
  onJoinReq(a, from) {
    const L = this.lobby; if (!L || L.id !== a[0] || !this.S.isMe(L.host) || L.st !== 'open') return;
    if (!L.roster.includes(from) && L.roster.length < MAXP) { L.roster.push(from); this.S.snd.pop(); this.S.feed(`<b>${esc(this.S.name(from))}</b> joined your lobby`); }
    this.broadcast();
  }
  onLeaveReq(a, from) {
    const L = this.lobby; if (!L || L.id !== a[0] || !this.S.isMe(L.host)) return;
    L.roster = L.roster.filter(x => x !== from); this.broadcast();
  }
  start() {
    const L = this.lobby; if (!L || !this.S.isMe(L.host) || L.st !== 'open') return;
    if (L.kind !== 'race' && L.roster.length < 2) { this.g.hud.toast(`${KINDS[L.kind]} needs company`, 'Wait for someone to join, or invite a friend from the Online menu.', 3500); return; }
    L.st = 'live'; this.broadcast();
    const seed = (Math.random() * 1e6) | 0;
    this.S.mp.send('lg', L.id, 4000, seed);
    this.begin(L, performance.now() + 4000, seed);
  }
  onGo(a, from) {
    // (a slow page can have lost sight of the lobby it is in while it hung: the host still counts it in, so it plays)
    const known = this.lobbies.get(a[0]), L = this.lobby || (known && known.id !== this.left && known.roster.includes(this.S.selfId()) ? known : null), delay = num(a[1], 0, 10000), seed = num(a[2], 0, 1e7);
    if (!L || L.id !== a[0] || L.host !== from || this.game || delay === null || seed === null) return;
    this.begin(L, performance.now() + delay, seed | 0);
  }
  begin(L, goAt, seed) {
    const S = this.S, F = this.g.fun; S.closeCard(false); if (F && F.races.run) F.races.quit();   // (your own race ends here)
    if (L.kind === 'race') { const [cid, mode] = L.opt.split(':'); const course = COURSES.find(c => c.id === cid) || COURSES[0]; this.game = new Race(this, { id: L.id, course, mode: MODES[mode] ? mode : course.mode, roster: L.roster.slice(), goAt }); }
    else if (L.kind === 'tag') this.game = new Tag(this, { id: L.id, roster: L.roster.slice(), c: [L.x, L.z], r: 32, goAt, endAt: goAt + 120000, seed });
    else this.game = new Fris(this, { id: L.id, roster: L.roster.slice(), c: [L.x, L.z], r: 30, goAt, endAt: goAt + 150000, seed });
    this.game.lobby = L;
    if (L.kind !== 'race') { this.countdown = goAt; this.lastN = null; }
    S.sendPresence();
  }
  // events start games without a lobby
  startEvent(game) { if (this.game) this.finish(true); if (this.lobby) this.leave(); this.game = game; this.S.sendPresence(); }
  finish(silent) {
    const G = this.game; if (!G) return;
    if (G.ending) G.ending();
    const L = G.lobby, S = this.S;
    this.game = null; this.lobby = null; this.last = G; const t0 = performance.now(), first = G.kind === 'race' ? 300 : 900;
    // (the card says what each player's own game counted: it waits a little for whoever's word is still on its way)
    const show = () => {
      if (!silent && G.reported && performance.now() - t0 < 2800 && G.members().some((id) => !S.isMe(id) && !G.reported.has(id))) { setTimeout(show, 120); return; }
      if (this.last === G) this.last = null;
      if (!silent) {
        const r = G.results(); const host = L && S.isMe(L.host);
        r.buttons = L && host ? [{ label: 'Rematch', gold: true, fn: () => this.create(L.kind, L.opt) }, { label: 'Close' }] : [{ label: 'Close', gold: true }];
        S.results(r); S.snd.fanfare();
        if (G.kind === 'tag' && r.place === 1 && r.n > 1) this.award(80, 'Tag win'); else if (G.kind === 'tag') this.award(25, 'Tag');
        if (G.kind === 'fris') this.award(Math.min(150, (G.catches.get(S.selfId()) || 0) * 6 + G.best * 4), 'Frisbee');
      }
      G.dispose(); S.sendPresence();
    }; setTimeout(show, first);
    if (!silent && G.kind !== 'race') S.count('Time!', true);
  }
  quit() { if (this.game) { if (this.game.ending) this.game.ending(); this.finish(true); this.g.hud.toast('Left the game', 'You left the game.', 2000); } else this.leave(); }
  // Enter: the host starts the lobby
  enter() { if (this.lobby && !this.game && this.S.isMe(this.lobby.host)) { this.start(); return true; } return false; }
  // a game's start pad is something to walk up to
  prompt(P) {
    if (this.game || this.lobby) return null;
    let best = null;
    for (const L of this.lobbies.values()) { if (L.st !== 'open') continue; const d = Math.hypot(L.x - P.x, L.z - P.z); if (d < 4 && (!best || d < best.d)) best = { d, label: `Join ${esc(this.S.name(L.host))}'s ${KINDS[L.kind].toLowerCase()}`, onInteract: () => this.join(L.id) }; }
    return best;
  }
  onPeerJoin(id) { if (this.lobby && this.lobby.st === 'open') this.broadcast(id); }
  onPeerLeave(id) {
    if (this.lobby && this.S.isMe(this.lobby.host) && this.lobby.roster.includes(id) && !this.game) { this.lobby.roster = this.lobby.roster.filter(x => x !== id); this.broadcast(); }
    for (const [k, L] of this.lobbies) if (L.host === id) { this.lobbies.delete(k); this.S.closeCard(false, 'inv-' + k); if (this.lobby && this.lobby.id === k && !this.game) { this.lobby = null; this.g.hud.toast('Lobby closed', 'The host left.', 3000); } }
  }
  onRoomChange() { if (this.game) this.finish(true); this.lobby = null; this.lobbies.clear(); }
  update(dt) {
    const S = this.S, now = performance.now();
    if (now - (this.upAt || now) > 1500) for (const L of this.lobbies.values()) L.seen = now; this.upAt = now;   // (it was this page that stood still, not the host that went quiet)
    for (const [k, L] of this.lobbies) if (now - L.seen > 9000) { this.lobbies.delete(k); S.closeCard(false, 'inv-' + k); if (this.lobby && this.lobby.id === k && !this.game && !S.isMe(L.host)) { this.lobby = null; this.g.hud.toast('Lobby closed', 'Lost touch with the host.', 3000); } }
    if (this.lobby && !this.game && S.isMe(this.lobby.host)) { this.bcT -= dt; if (this.bcT <= 0) { this.bcT = 2; this.broadcast(); } }
    // friends (a private room): once everybody who is here is in, it starts by itself
    { const L = this.lobby; if (L && !this.game && S.mp.code && S.isMe(L.host) && L.st === 'open' && L.roster.length > 1 && L.roster.length > S.company()) { this.allIn = (this.allIn || 0) + dt; if (this.allIn > 2.5) { this.allIn = 0; this.start(); } } else this.allIn = 0; }
    // countdown for tag / frisbee (races run their own)
    if (this.game && this.countdown) { const left = (this.countdown - now) / 1000, n = Math.ceil(left); if (left > 0 && n <= 3 && n !== this.lastN) { this.lastN = n; S.count(n, false, KINDS[this.game.kind]); } if (left <= 0) { this.countdown = null; S.count('GO!', true); } }
    if (this.game) this.game.update(dt);
    // the start pad of the lobby I'm in
    const L = this.lobby;
    this.pad.visible = !!(L && !this.game && S.playing());
    if (this.pad.visible) { const far = Math.hypot(L.x - this.g.player.pos.x, L.z - this.g.player.pos.z) > 12; this.pad.position.set(L.x, 0, L.z); this.pad.children[0].visible = far; this.pad.userData.ring.scale.setScalar(2.2 + 0.2 * Math.sin(S.t * 3)); if (far) S.mark({ x: L.x, y: 2, z: L.z, label: 'Lobby', color: '#ffd25a', icon: '★' }); }
    // status panel
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      if (this.game) S.panel(this.game.hud(), this.game.event ? '' : '<button class="soc-btn" data-q="1">Leave game</button>');
      else if (L) S.panel(this.lobbyHUD(L), S.isMe(L.host) ? `<button class="soc-btn gold" data-start="1">Start${isTouch ? '' : ' <kbd>Enter</kbd>'}</button><button class="soc-btn" data-leave="1">Cancel</button>` : '<button class="soc-btn" data-leave="1">Leave</button>');
      else if (!S.events.hudOwner) S.panel(null);
      const q = S.$('#soc-panel [data-q]'); if (q && !q._b) { q._b = 1; q.onclick = () => this.quit(); }
      const st = S.$('#soc-panel [data-start]'); if (st && !st._b) { st._b = 1; st.onclick = () => this.start(); }
      const lv = S.$('#soc-panel [data-leave]'); if (lv && !lv._b) { lv._b = 1; lv.onclick = () => this.leave(); }
    }
  }
  lobbyHUD(L) {
    const S = this.S, host = S.isMe(L.host);
    return `<div class="k"><span>${KINDS[L.kind]} lobby</span><span>${L.roster.length}/${MAXP}</span></div>
      <div class="t">${esc(this.describe(L))}</div>
      <ol>${L.roster.map(id => `<li class="${S.isMe(id) ? 'me' : ''}"><span>${esc(S.isMe(id) ? 'You' : S.name(id))}</span><span>${id === L.host ? 'host' : 'ready'}</span></li>`).join('')}</ol>
      <div class="d">${host ? (L.roster.length > 1 && S.mp.code && L.roster.length > S.othersCount() ? 'Everybody is in. Here we go…' : L.roster.length > 1 || L.kind === 'race' ? 'Start when everyone is here.' : 'Waiting for players to join…') : L.pending ? 'Joining…' : `Waiting for ${esc(S.name(L.host))} to start…`}</div>`;
  }
}
export { rng };
