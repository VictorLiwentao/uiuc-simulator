// An in-memory stand-in for a Durable Object's storage (the parts the stats Worker uses), and a fake namespace binding
// that gives each name its own object, for tests and the local mock server.
export class FakeStorage {
  constructor() { this.map = new Map(); }
  async get(k) { return Array.isArray(k) ? new Map(k.filter(x => this.map.has(x)).map(x => [x, this.map.get(x)])) : this.map.get(k); }
  async put(k, v) { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) this.map.set(a, b); else this.map.set(k, v); }
  async delete(k) { if (Array.isArray(k)) { let n = 0; for (const x of k) n += this.map.delete(x) ? 1 : 0; return n; } return this.map.delete(k); }
  async list({ prefix = '', limit = Infinity, startAfter } = {}) {
    return new Map([...this.map.keys()].filter(k => k.startsWith(prefix) && (startAfter === undefined || k > startAfter)).sort().slice(0, limit).map(k => [k, this.map.get(k)]));
  }
}

// env.STATS: idFromName(name) -> name; get(name) -> the object for that name (made on first use). names lists the
// names asked for, in order.
export function fakeEnv(Cls) {
  const objs = new Map(), names = [];
  const obj = (n) => { if (!objs.has(n)) { const storage = new FakeStorage(); objs.set(n, { storage, o: new Cls({ storage }) }); } return objs.get(n); };
  return {
    names, store: (n) => obj(n).storage,
    STATS: { idFromName: (n) => { names.push(n); return n; }, get: (n) => ({ fetch: (req) => obj(n).o.fetch(req) }) },
  };
}
