// A list of numbers that grows in one buffer, for shapes put together by the hundred thousand corners. A plain array that
// outgrows its place is copied to a larger one and the old one is left for the collector: the ground's lists left 400 MB
// behind in one go, at the very moment a phone's page is largest. Here the old place is handed back at once
// (ArrayBuffer.transfer; browsers without it copy, and leave a third of that).
//   n.push(x, y, z)   up to six at a time          n.a[i], n.length   read and write (n.a changes when it grows)
//   n.tri(a, b, c)   three corners [x, y, z]
//   n.done()          the numbers as an array of just that length; the list is empty afterwards
export class Nums {
  constructor(Type, room = 1024) { this.a = new Type(room); this.length = 0; }
  fit(n) {
    const a = this.a, T = a.constructor; if (n <= a.length) return;
    const m = Math.max(n, Math.ceil(a.length * 1.6));
    if (a.buffer.transfer) this.a = new T(a.buffer.transfer(m * a.BYTES_PER_ELEMENT)); else { this.a = new T(m); this.a.set(a); }
  }
  push(p, q, r, s, t, u) {
    const k = arguments.length, i = this.length; if (i + k > this.a.length) this.fit(i + k);
    const a = this.a; a[i] = p;
    if (k > 1) { a[i + 1] = q; if (k > 2) { a[i + 2] = r; if (k > 3) { a[i + 3] = s; if (k > 4) { a[i + 4] = t; if (k > 5) a[i + 5] = u; } } } }
    this.length = i + k;
  }
  // one triangle, corners as [x, y, z]
  tri(p, q, r) {
    const i = this.length; if (i + 9 > this.a.length) this.fit(i + 9);
    const a = this.a; a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = q[0]; a[i + 4] = q[1]; a[i + 5] = q[2]; a[i + 6] = r[0]; a[i + 7] = r[1]; a[i + 8] = r[2];
    this.length = i + 9;
  }
  concat(more) { const i = this.length, n = i + more.length; this.fit(n); this.a.set(more.a.subarray(0, more.length), i); this.length = n; return this; }   // (added in place)
  [Symbol.iterator]() { return this.a.subarray(0, this.length)[Symbol.iterator](); }
  done() {
    const a = this.a, T = a.constructor, n = this.length, out = a.buffer.transfer ? new T(a.buffer.transfer(n * a.BYTES_PER_ELEMENT)) : a.slice(0, n);
    this.a = new T(0); this.length = 0; return out;
  }
}
// a wall kit's list of corners for one colour (kits keep hundreds of them, most short)
export const corners = () => new Nums(Float32Array, 288);
// corner numbers in the smallest kind that holds them (three.js's own rule for a plain array)
export const indexOf = (nums, corners) => { const a = nums.done(); return corners < 65535 ? new Uint16Array(a) : a; };
