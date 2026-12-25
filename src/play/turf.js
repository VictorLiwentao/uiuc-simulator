// Every named place on campus remembers the best combo you kept there: three stars to earn at each. While a combo runs its
// card says what this place is worth (the next star, or what a friend made here), and that it is time to bank once you are
// past it. With other people around the best combo holds the place for as long as you are together: they can take it from you.
// Saved: 'uiuc.turf' { place: points }. The passport page is SECTION below; other players hear of it through ../social/tricks.js.
export const STARS = [500, 2500, 8000], PAY = [10, 20, 40], RANK = 60, NEAR = 75;   // points of a star, acorns for it; places up to this rank; m from the middle of one, for whoever is in none
export const starsOf = (s) => STARS.reduce((n, x) => n + (s >= x ? 1 : 0), 0);
export const show = (n) => '★'.repeat(n) + '☆'.repeat(STARS.length - n);
// what to beat here: { s, who } (who: someone holds the place with more than you have here), or null when there is nothing left
export const target = (mine, held) => { if (held && !held.me) return { s: held.s + 1, who: held.name }; const n = STARS.find((x) => mine < x); return n ? { s: n, who: '' } : mine ? { s: mine + 1, who: '' } : null; };
const fmt = (n) => Math.round(n).toLocaleString('en-US'), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEY = 'uiuc.turf';

export class Turf {
  constructor(T) {
    this.T = T; this.g = T.g; this.held = new Map(); this.here = ''; this.t = 0; this.won = null; let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* fresh */ }
    this.s = {}; if (s && typeof s === 'object') for (const k in s) if (s[k] > 0) this.s[k] = +s[k];
    try { if (this.g.passport && this.g.passport.add) this.g.passport.add(SECTION(this)); } catch (e) { console.warn('turf passport', e); }
  }
  spots() { return this.g.hud.places.filter((p) => p.rank <= RANK); }
  count() { let n = 0; for (const k in this.s) n += starsOf(this.s[k]); return n; }
  place(x, z) { const p = this.g.hud.placeAt(x, z); if (p && p.rank <= RANK) return p.name; let best = '', bd = NEAR; for (const q of this.g.hud.places) if (q.rank <= RANK) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q.name; } } return best; }
  // the corner of the combo's card: three times a second is plenty
  update(dt) {
    const S = this.g.streak, U = S && S.ui; if (!U || !U.vis || S.st === 'off' || S.n < 2 || (this.t -= dt) > 0) return; this.t = 0.33; const P = S.H.suit.on && S.H.air.mode ? S.H.air.com : this.g.player.pos;
    this.here = this.place(P.x, P.z); const a = this.here && target(this.s[this.here] || 0, this.held.get(this.here)); if (!a) return U.goal(S.boosted ? 'Boosted' : '', false);
    const past = S.score() >= a.s; U.goal(past ? 'Bank it!' : `${a.who ? a.who + ' ' : STARS.includes(a.s) ? '★ ' : 'Best '}${fmt(STARS.includes(a.s) && !a.who ? a.s : a.s - 1)}`, past);
  }
  // a combo of yours was kept (skystreak.js)
  bank({ score, x, z }) {
    const n = this.place(x, z), g = this.g, U = g.streak.ui; if (!n) return ''; const was = this.s[n] || 0, a = starsOf(was), b = starsOf(score); if (score > was) { this.s[n] = score; try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode */ } }
    if (b > a) { const pay = PAY.slice(a, b).reduce((x, y) => x + y, 0), left = STARS[b]; U.say(`<b>${esc(n)} ${show(b)}</b>${left ? `Next star here: ${fmt(left)}` : 'Every star of this place!'}`, 4.5); if (g.fun && g.fun.award) setTimeout(() => { try { g.fun.award(pay, `${n} ${show(b)}`, { noFx: true }); } catch { /* no acorns */ } }, 1100); if (this.T.snd) this.T.snd.star(b - 1); }
    else if (score > was) U.say(`<b>${esc(n)}</b>Your best here: ${fmt(score)}`, 3); return n;
  }
  // together: you kept one here → what to tell the others (tricks.js); someone else did → who holds it now
  mine(n, s) { const h = this.held.get(n); if (h && h.s >= s) return null; this.held.set(n, { me: true, name: '', s }); return h && !h.me ? h : null; }
  theirs(n, id, name, s) { const h = this.held.get(n); if (h && h.s >= s) return false; this.held.set(n, { me: false, id, name, s }); return !!(h && h.me); }
  gone(id) { for (const [n, h] of this.held) if (h.id === id) this.held.delete(n); }
}
const ICON = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z" fill="currentColor"/></svg>';
function SECTION(U) {
  return { id: 'turf', title: 'Trick spots', short: 'Spots', icon: ICON, ink: '#b5651d', count: false, total: () => U.spots().length * STARS.length, done: () => U.count(),
    view(pp) {
      const P = pp.g.player.pos, all = U.spots(), d = (p) => Math.hypot(p.x - P.x, p.z - P.z), got = all.filter((p) => U.s[p.name]).sort((a, b) => U.s[b.name] - U.s[a.name]), left = all.filter((p) => starsOf(U.s[p.name] || 0) < STARS.length).sort((a, b) => d(a) - d(b)), fresh = left.filter((p) => !U.s[p.name]), n = left[0];
      return { items: [...got.map((p) => { const s = starsOf(U.s[p.name]); return { done: s > 0, label: p.name, big: s ? show(s) : '', sub: fmt(U.s[p.name]) }; }), ...fresh.slice(0, 9).map((p) => ({ done: false, label: p.name, sub: `${fmt(d(p))} m away` }))],
        lead: `<div class="pp-p" style="margin:0 0 14px">Every named place keeps your best combo there. Stars at ${STARS.map(fmt).join(', ')} points.${got.length ? '' : ' Do different tricks one after another, then stop to bank them.'}</div>`,
        actions: [n && { label: 'Track the nearest', gold: true, run: () => pp.trackTo(n.name, n.x, n.z) }] };
    } };
}
