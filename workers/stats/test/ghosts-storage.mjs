// A stand-in for Durable Object storage in tests and local mock servers: an in-memory Map behind the same async
// get / put / delete / list calls, copying values in and out as the real one does (structured clone).
export class FakeStorage {
  constructor() { this.m = new Map(); }
  async get(k) {
    if (Array.isArray(k)) { const r = new Map(); for (const x of k) if (this.m.has(x)) r.set(x, structuredClone(this.m.get(x))); return r; }
    return this.m.has(k) ? structuredClone(this.m.get(k)) : undefined;
  }
  async put(k, v) {
    if (k && typeof k === 'object') { for (const [a, b] of Object.entries(k)) this.m.set(a, structuredClone(b)); return; }
    this.m.set(k, structuredClone(v));
  }
  async delete(k) {
    if (Array.isArray(k)) { let n = 0; for (const x of k) if (this.m.delete(x)) n++; return n; }
    return this.m.delete(k);
  }
  async list({ prefix = '', limit = Infinity, startAfter } = {}) {
    return new Map([...this.m].filter(([k]) => k.startsWith(prefix) && (startAfter === undefined || k > startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, limit).map(([k, v]) => [k, structuredClone(v)]));
  }
}
