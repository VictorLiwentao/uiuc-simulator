// Player counts from the stats Worker (workers/stats): "N playing now" and all-time totals.
// Sends only a random per-browser ID. Local and test copies read the counts but never report (unless ?stats).
const API = 'https://stats.illinoissimulator.com';
const REPORT = /(^|\.)illinoissimulator\.com$|\.github\.io$/.test(location.hostname) || new URLSearchParams(location.search).has('stats');

// Called first thing in main.js, before anything loads. (Round 20: the play stats count opens here.)
export function markBoot() {}

export class Stats {
  constructor(game) {
    this.g = game; this.data = null; this.hello = false; this.t = 0;
    let id = localStorage.getItem('uiuc.sid');
    if (!/^[a-z0-9]{12,32}$/.test(id || '')) { id = Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 20); localStorage.setItem('uiuc.sid', id); }
    this.id = id;
    this.refresh();
    addEventListener('pagehide', () => { if (this.hello && REPORT) navigator.sendBeacon(API + '/bye', this.id); });
  }
  async refresh() {
    try { const r = await fetch(API + '/stats', { cache: 'no-store' }); if (r.ok) this.data = await r.json(); } catch { /* offline or not deployed: just no counts */ }
  }
  async post(path) {
    try { const r = await fetch(API + path, { method: 'POST', body: JSON.stringify({ id: this.id }), keepalive: true }); if (r.ok) return await r.json(); } catch {}
    return null;
  }
  update(dt) {
    const s = this.g.state, inGame = s !== 'title';
    this.t -= dt;
    if (inGame && !this.hello && REPORT) {
      this.hello = true; this.t = 30;
      this.post('/hello').then(d => { if (d) this.data = d; });
      return;
    }
    if (this.t > 0 || document.hidden) return;
    this.t = 30;
    if (this.hello && REPORT) this.post('/ping').then(d => { if (d) this.data = { ...(this.data || {}), ...d }; });
    else this.refresh();
  }
}
