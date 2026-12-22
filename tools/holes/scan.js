// Page side of tools/holes-check.mjs: window.__holes looks at the campus from many places and reports where the first
// surface in sight is the back of a one-sided face. The game does not draw those: you look through them.
//
// How: init() copies every still, solid mesh of the scene into one buffer of world-space triangles (real ground
// heights included) in its own WebGL context, sorted into 40 m blocks. run() draws 64 small square views at a time into
// one picture whose pixels hold, instead of a colour, where the point is and which triangle it belongs to, with a flag
// where the viewer sees that triangle's back. Views with backs in them are drawn once more the way the game draws
// (one-sided), to tell how far behind each missing surface the next visible one is: a back lying flat against another
// wall cannot be noticed, one with metres of air behind it is a hole. What is seen from all the views is gathered in
// 2.5 m cells, and cells() hands them out with the mesh, colour, facing and (?trace) source lines of the triangles.
//
// Left out: whatever is drawn from both sides on purpose, cut-out textures (foliage, fences, flags), see-through
// materials, people, vehicles and everything else that moves.
window.__holes = (() => {
  const T = game.THREE, H = {}, TILE = 160, GRID = 8, SIZE = TILE * GRID, BLOCK = 40, CELL = 2.5;
  const LEAVE = /^(ground|sky|water|trees|squirrel|crowd|remote|grass|traffic|walker|fun-|social|gadget|web-line|suit|paraglider|cannon|board|transform|sill|blocki|flashlight|rainfall|snowfall|corn|soybeans|koi|shop-trail|areas|roads|lamps|tunnel-hatches)/;
  const MESH = H.meshes = [];   // { mod, mesh, mat, two, o, m (material), g }
  let triMesh, triIdx, triInst, nTri = 0, POS;   // per triangle of the buffer: its mesh, its number there, its instance
  const blocks = [];            // { x0, x1, y0, y1, z0, z1, a0, a1 (one-sided vertices), b0, b1 (two-sided) }
  const ground = (x, z) => game.terrain.height(x, z);

  // ------------------------------------------------------------------ gathering the triangles
  H.init = () => {
    for (const c of game.landmarks.cull || []) { c.m.visible = true; c.hidden = false; }
    // the plain city's boards, gutters and sills: switched off or thinned out by distance, all wanted here
    game.scene.traverse((o) => { if (o.isLOD) for (const l of o.levels) { l.object.visible = true; if (l.object.isInstancedMesh) l.object.count = l.object.instanceMatrix.count; } });
    game.scene.updateMatrixWorld(true);
    const left = {}, why = (k) => { left[k] = (left[k] || 0) + 1; };
    // a cut-out sheet (leaves, fences, signs): which of its triangles lie on solid parts of the picture, if that can still be read
    const SHEETS = new Map(), cutOut = (m) => {
      const t = m.map, im = t && t.image; if (!im || !im.width) return null;
      if (!SHEETS.has(t)) {
        let f = null;
        try {
          const w = Math.min(1024, im.width), h = Math.min(1024, im.height), c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(im, 0, 0, w, h);
          const A = c.getImageData(0, 0, w, h).data, fr = (q) => q - Math.floor(q);
          f = (u, v) => A[4 * (Math.min(h - 1, Math.floor(fr(t.flipY ? 1 - v : v) * h)) * w + Math.min(w - 1, Math.floor(fr(u) * w))) + 3] / 255 > m.alphaTest;
        } catch { /* a picture that is gone, or only on the graphics card */ }
        SHEETS.set(t, f);
      }
      return SHEETS.get(t);
    };
    // the middle and three points towards the corners all solid?
    const onSolid = (r, i) => {
      const U = r.g.attributes.uv, I = r.g.index; if (!U) return false;
      const q = [0, 1, 2].map(k => { const s = I ? I.getX(i + k) : i + k; return [U.getX(s), U.getY(s)]; });
      return [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]].every(w => { const n = w[0] + w[1] + w[2]; return r.solid((q[0][0] * w[0] + q[1][0] * w[1] + q[2][0] * w[2]) / n, (q[0][1] * w[0] + q[1][1] * w[1] + q[2][1] * w[2]) / n); });
    };
    // the underside and the edges of paving (all under 25 cm, not facing up): its top follows the land (landmarks/lay.js), they
    // hang straight between their corners, and in a hollow stand over it; from above the game never draws them
    const paving = (V) => {
      if (V[1] > 0.25 || V[4] > 0.25 || V[7] > 0.25) return false;
      const ax = V[3] - V[0], ay = V[4] - V[1], az = V[5] - V[2], bx = V[6] - V[0], by = V[7] - V[1], bz = V[8] - V[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      return ny < 0.5 * Math.hypot(nx, ny, nz);
    };
    for (const top of game.scene.children) {
      const name = top.name || '', lm = name.startsWith('landmark:') ? name.slice(9) : '';
      if (!lm && (!name || LEAVE.test(name))) continue;
      const walk = (o) => {
        if (!o.visible) return;
        for (const c of o.children) walk(c);
        if (!o.isMesh || o.isSkinnedMesh) return;
        const g = o.geometry, P = g && g.attributes.position; if (!P || !P.count || !P.array || !P.array.length) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        const solid = m.alphaTest > 0 ? cutOut(m) : null; if (m.alphaTest > 0 && !solid) return why('cut-outs');
        if (m.transparent || m.blending !== T.NormalBlending || m.colorWrite === false) return why('see-through');
        if (m.isShaderMaterial) return why('own shader');
        const kind = m.userData && m.userData.kind;
        MESH.push({ solid, mod: lm || name, lm: !!lm, mesh: o.name || '', two: m.side !== T.FrontSide, o, m, g, mat: (m.name || (kind !== undefined ? ['brick', 'k1', 'stone', 'k3', 'glass', 'metal', 'roof', 'rock'][kind] || 'k' + kind : m.type.replace(/^Mesh|Material$/g, ''))) });
      };
      walk(top);
    }
    // two passes: count the triangles of each block, then put them in
    const range = (g) => { const n = g.index ? g.index.count : g.attributes.position.count, a = Math.max(0, g.drawRange.start), b = Math.min(n, a + g.drawRange.count); return [a, b - (b - a) % 3]; };
    const count = new Map(), a = new T.Vector3(), M = new T.Matrix4(), I4 = new T.Matrix4();
    const each = (fn) => {
      const V = new Float64Array(9);
      MESH.forEach((r, mi) => {
        const { o, g } = r, P = g.attributes.position, I = g.index, [i0, i1] = range(g), n = o.isInstancedMesh ? o.count : 1;
        for (let q = 0; q < n; q++) {
          if (o.isInstancedMesh) { o.getMatrixAt(q, I4); M.multiplyMatrices(o.matrixWorld, I4); } else M.copy(o.matrixWorld);
          const flip = M.determinant() < 0;
          for (let i = i0; i < i1; i += 3) {
            for (let k = 0; k < 3; k++) { const s = i + (flip && k ? 3 - k : k); a.fromBufferAttribute(P, I ? I.getX(s) : s).applyMatrix4(M); V[k * 3] = a.x; V[k * 3 + 1] = a.y; V[k * 3 + 2] = a.z; }
            if (paving(V) || (r.solid && !onSolid(r, i))) continue;
            fn(V, mi, r.two, (i - i0) / 3, q);
          }
        }
      });
    };
    const key = (V, two) => ((Math.floor((V[0] + V[3] + V[6]) / 3 / BLOCK) + 512) * 1024 + Math.floor((V[2] + V[5] + V[8]) / 3 / BLOCK) + 512) * 2 + (two ? 1 : 0);
    each((V, mi, two) => { const k = key(V, two); count.set(k, (count.get(k) || 0) + 1); nTri++; });
    const at = new Map(), bl = new Map(); let n = 0;
    for (const k of [...count.keys()].sort((x, y) => x - y)) {
      at.set(k, n); const b = k >> 1; let B = bl.get(b); if (!B) { bl.set(b, B = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, a0: n * 3, a1: n * 3, b0: n * 3, b1: n * 3 }); blocks.push(B); }
      n += count.get(k); if (k & 1) { B.b0 = at.get(k) * 3; B.b1 = n * 3; } else B.a1 = n * 3;
    }
    POS = new Float32Array(nTri * 9); triMesh = new Uint16Array(nTri); triIdx = new Uint32Array(nTri); triInst = new Uint16Array(nTri);
    each((V, mi, two, i, q) => {
      const k = key(V, two), t = at.get(k), B = bl.get(k >> 1); at.set(k, t + 1);
      for (let w = 0; w < 9; w += 3) {
        const x = V[w], z = V[w + 2], y = V[w + 1] + ground(x, z);
        POS[t * 9 + w] = x; POS[t * 9 + w + 1] = y; POS[t * 9 + w + 2] = z;
        if (x < B.x0) B.x0 = x; if (x > B.x1) B.x1 = x; if (y < B.y0) B.y0 = y; if (y > B.y1) B.y1 = y; if (z < B.z0) B.z0 = z; if (z > B.z1) B.z1 = z;
      }
      triMesh[t] = mi; triIdx[t] = i; triInst[t] = q;
    });
    setup();
    return { meshes: MESH.length, triangles: nTri, blocks: blocks.length, left };
  };

  // ------------------------------------------------------------------ the drawing side: a WebGL context of its own
  // (the triangle's number travels as two small floats, the same at its three corners: a flat integer would have Chrome
  // rewrite every draw's vertex order on Macs, where the graphics card takes flat values from the other end of a triangle,
  // which made this a thousand times slower)
  let gl, U, UG, vao, vaoG, prog, progG, nG = 0;
  const A = new Uint32Array(SIZE * SIZE * 4), A2 = new Uint32Array(SIZE * SIZE * 4), F = new Float32Array(A.buffer), F2 = new Float32Array(A2.buffer);
  const VS = `#version 300 es
    precision highp float; layout(location = 0) in vec3 p; uniform mat4 uPV; out vec2 vT; out vec3 vP;
    void main() { vP = p; int t = gl_VertexID / 3 + 1; vT = vec2(t >> 12, t & 4095); gl_Position = uPV * vec4(p, 1.0); }`;
  const FS = `#version 300 es
    precision highp float; precision highp int; uniform bool uOne; in vec2 vT; in vec3 vP; layout(location = 0) out highp uvec4 o;
    void main() { o = uvec4(floatBitsToUint(vP), ((uint(vT.x + 0.5) << 12) | uint(vT.y + 0.5)) | (uOne && !gl_FrontFacing ? 0x80000000u : 0u)); }`;
  function setup() {
    gl = H.gl = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    U = { pv: gl.getUniformLocation(prog, 'uPV'), one: gl.getUniformLocation(prog, 'uOne') };
    const arr = (data) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); return v; };
    vao = arr(POS);
    // the ground, so that nothing under it is seen: 8 m squares at the real heights, a hair low so as not to cover feet of walls
    const S = 8, x0 = Math.floor(blocks.reduce((m, b) => Math.min(m, b.x0), 1e9) / S) * S - 80, x1 = blocks.reduce((m, b) => Math.max(m, b.x1), -1e9) + 80, z0 = Math.floor(blocks.reduce((m, b) => Math.min(m, b.z0), 1e9) / S) * S - 80, z1 = blocks.reduce((m, b) => Math.max(m, b.z1), -1e9) + 80;
    const nx = Math.ceil((x1 - x0) / S), nz = Math.ceil((z1 - z0) / S), G = new Float32Array(nx * nz * 18); let k = 0;
    const P = (i, j) => { const x = x0 + i * S, z = z0 + j * S; G[k++] = x; G[k++] = ground(x, z) - 0.12; G[k++] = z; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { P(i, j); P(i, j + 1); P(i + 1, j); P(i + 1, j); P(i, j + 1); P(i + 1, j + 1); }
    vaoG = arr(G); H.gr = { x0, z0, nx, nz, S };
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const rb = (f, a) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, f, SIZE, SIZE); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); };
    rb(gl.RGBA32UI, gl.COLOR_ATTACHMENT0); rb(gl.DEPTH_COMPONENT32F, gl.DEPTH_ATTACHMENT);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no framebuffer');
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); gl.cullFace(gl.BACK); gl.useProgram(prog);
  }
  const ZERO = new Uint32Array(4), ONE = new Float32Array([1]);
  const begin = () => { gl.viewport(0, 0, SIZE, SIZE); gl.scissor(0, 0, SIZE, SIZE); gl.clearBufferuiv(gl.COLOR, 0, ZERO); gl.clearBufferfv(gl.DEPTH, 0, ONE); };
  const read = (buf) => { gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA_INTEGER, gl.UNSIGNED_INT, buf); };
  const cam = new T.PerspectiveCamera(90, 1, 0.15, 100), PV = new T.Matrix4(), PVa = new Float32Array(16), vis = [];
  H.draws = 0; H.tris = 0;
  // one view into tile k: v = { x, y (above the ground there), z, dx, dy, dz (unit), far }; one: draw as the game does
  function draw(v, k, one) {
    const eye = v.ey; cam.position.set(v.x, eye, v.z); const steep = Math.abs(v.dy) > 0.99; cam.up.set(0, steep ? 0 : 1, steep ? -1 : 0); cam.lookAt(v.x + v.dx, eye + v.dy, v.z + v.dz); cam.updateMatrixWorld();
    if (cam.far !== v.far) { cam.far = v.far; cam.updateProjectionMatrix(); }
    PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); PVa.set(PV.elements);
    // blocks in sight: a box is out when it is wholly behind one of the view's six sides
    const e = PV.elements; vis.length = 0;
    for (const b of blocks) {
      if (b.x0 > v.x + v.far * 1.8 || b.x1 < v.x - v.far * 1.8 || b.z0 > v.z + v.far * 1.8 || b.z1 < v.z - v.far * 1.8) continue;
      let out = false;
      for (let s = 0; s < 6 && !out; s++) {
        const i = s >> 1, g = s & 1 ? -1 : 1, px = e[3] + g * e[i], py = e[7] + g * e[4 + i], pz = e[11] + g * e[8 + i], pw = e[15] + g * e[12 + i];
        if (px * (px > 0 ? b.x1 : b.x0) + py * (py > 0 ? b.y1 : b.y0) + pz * (pz > 0 ? b.z1 : b.z0) + pw < 0) out = true;
      }
      if (!out) { const dx = (b.x0 + b.x1) / 2 - v.x, dz = (b.z0 + b.z1) / 2 - v.z; b.d = dx * dx + dz * dz; vis.push(b); }
    }
    vis.sort((a, b) => a.d - b.d);
    const tx = (k % GRID) * TILE, ty = Math.floor(k / GRID) * TILE; gl.viewport(tx, ty, TILE, TILE); gl.scissor(tx, ty, TILE, TILE);
    gl.uniformMatrix4fv(U.pv, false, PVa);
    gl.bindVertexArray(vao); if (one) gl.enable(gl.CULL_FACE);
    gl.uniform1i(U.one, 1); for (const b of vis) if (b.a1 > b.a0) { gl.drawArrays(gl.TRIANGLES, b.a0, b.a1 - b.a0); H.draws++; H.tris += (b.a1 - b.a0) / 3; }
    gl.disable(gl.CULL_FACE); gl.uniform1i(U.one, 0); for (const b of vis) if (b.b1 > b.b0) { gl.drawArrays(gl.TRIANGLES, b.b0, b.b1 - b.b0); H.draws++; }
    // the ground: the rows of squares in reach
    gl.bindVertexArray(vaoG); const g = H.gr, i0 = Math.max(0, Math.floor((v.x - v.far * 1.5 - g.x0) / g.S)), i1 = Math.min(g.nx, Math.ceil((v.x + v.far * 1.5 - g.x0) / g.S)), j0 = Math.max(0, Math.floor((v.z - v.far * 1.5 - g.z0) / g.S)), j1 = Math.min(g.nz, Math.ceil((v.z + v.far * 1.5 - g.z0) / g.S));
    if (i1 > i0) for (let j = j0; j < j1; j++) gl.drawArrays(gl.TRIANGLES, (j * g.nx + i0) * 6, (i1 - i0) * 6);
  }

  // ------------------------------------------------------------------ going through the pixels
  const cells = new Map(), views = H.views = [];   // views: the ones that saw a back
  const PX = (2 / TILE) * (2 / TILE);
  const NRM = (t) => { const p = t * 9, ax = POS[p + 3] - POS[p], ay = POS[p + 4] - POS[p + 1], az = POS[p + 5] - POS[p + 2], bx = POS[p + 6] - POS[p], by = POS[p + 7] - POS[p + 1], bz = POS[p + 8] - POS[p + 2]; const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  H.GAP = 0.3; H.inside = 0;
  function through(batch) {
    const hot = [];
    for (let k = 0; k < batch.length; k++) {
      const tx = (k % GRID) * TILE, ty = Math.floor(k / GRID) * TILE; let n = 0;
      for (let j = 0; j < TILE; j++) { let i = ((ty + j) * SIZE + tx) * 4 + 3; for (let q = 0; q < TILE; q++, i += 4) if (A[i] > 0x7fffffff) n++; }
      if (n > TILE * TILE * 0.6) H.inside++; else if (n >= 4) hot.push(k);   // (mostly backs: the eye is inside something)
    }
    if (!hot.length) return;
    begin(); for (const k of hot) draw(batch[k], k, true); read(A2);
    for (const k of hot) {
      const v = batch[k], tx = (k % GRID) * TILE, ty = Math.floor(k / GRID) * TILE, mine = new Map(), ey = v.ey;
      for (let j = 0; j < TILE; j++) for (let q = 0; q < TILE; q++) {
        const i = ((ty + j) * SIZE + tx + q) * 4, a = A[i + 3]; if (a <= 0x7fffffff) continue;
        const x = F[i], y = F[i + 1], z = F[i + 2], dx = x - v.x, dy = y - ey, dz = z - v.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1) continue;
        let gap = 99; if (A2[i + 3]) { const ax = F2[i] - v.x, ay = F2[i + 1] - ey, az = F2[i + 2] - v.z; gap = Math.min(99, Math.sqrt(ax * ax + ay * ay + az * az) - d); }
        if (gap < H.GAP) continue;
        const t = (a & 0x7fffffff) - 1, mi = triMesh[t];
        const kk = ((Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048) * 65536 + Math.min(63, Math.max(0, Math.floor((y - ground(x, z)) / CELL))) * 1024 + (mi & 1023) + (mi >> 10) * 2 ** 41;
        let m = mine.get(kk); if (!m) mine.set(kk, m = { mi, n: 0, ar: 0, gap: 0, lo: [x, y, z], hi: [x, y, z], t: new Map() });
        let nt = m.t.get(t); if (!nt) { const N = NRM(t); m.t.set(t, nt = { n: 0, N }); }
        nt.n++;
        const u = (q + 0.5) / TILE * 2 - 1, w = (j + 0.5) / TILE * 2 - 1, c1 = 1 / Math.sqrt(1 + u * u + w * w), N = nt.N;
        m.n++; m.ar += d * d * PX * c1 * c1 * c1 / Math.max(0.15, Math.abs(N[0] * dx + N[1] * dy + N[2] * dz) / d); m.gap += gap;
        if (x < m.lo[0]) m.lo[0] = x; if (y < m.lo[1]) m.lo[1] = y; if (z < m.lo[2]) m.lo[2] = z; if (x > m.hi[0]) m.hi[0] = x; if (y > m.hi[1]) m.hi[1] = y; if (z > m.hi[2]) m.hi[2] = z;
      }
      if (!mine.size) continue;
      const vi = views.length, seen = []; views.push({ v, seen });
      for (const [kk, m] of mine) {
        seen.push([kk, m.n]);
        let c = cells.get(kk); if (!c) cells.set(kk, c = { mi: m.mi, n: 0, bn: 0, bv: -1, area: 0, gap: 0, views: 0, lo: m.lo, hi: m.hi, t: new Map() });
        c.n += m.n; c.views++; c.gap = Math.max(c.gap, m.gap / m.n); c.area = Math.max(c.area, Math.min(m.ar, CELL * CELL * 2)); if (m.n > c.bn) { c.bn = m.n; c.bv = vi; }
        for (let w = 0; w < 3; w++) { c.lo[w] = Math.min(c.lo[w], m.lo[w]); c.hi[w] = Math.max(c.hi[w], m.hi[w]); }
        for (const [t, nt] of m.t) c.t.set(t, (c.t.get(t) || 0) + nt.n);
      }
    }
  }
  H.run = (vs) => {
    for (let i = 0; i < vs.length; i += GRID * GRID) {
      const batch = vs.slice(i, i + GRID * GRID); for (const v of batch) v.ey = v.y + ground(v.x, v.z);
      begin(); batch.forEach((v, k) => draw(v, k, false)); read(A); through(batch);
    }
    return { draws: H.draws, tris: H.tris, cells: cells.size, views: views.length, inside: H.inside, err: gl.getError() };
  };
  // colour of a triangle as painted ('' where the mesh has none), and the lines that made it (?trace)
  const colour = (t) => {
    const r = MESH[triMesh[t]], g = r.g, C = g.attributes.color, i = triIdx[t] * 3 + Math.max(0, g.drawRange.start), v = g.index ? g.index.getX(i) : i, hex = (a) => '#' + a.map(q => Math.round(Math.min(1, Math.max(0, q)) * 255).toString(16).padStart(2, '0')).join('');
    if (!C || !r.m.vertexColors) return r.m.color ? '#' + r.m.color.getHexString() : '';
    const q = [C.getX(v), C.getY(v), C.getZ(v)]; return '#' + new T.Color().setRGB(...(C.itemSize === 4 ? q.map(s => s * s) : q)).getHexString();
  };
  const source = (t) => { const r = MESH[triMesh[t]], g = r.g, S = g.attributes.srcId, i = triIdx[t] * 3, tab = globalThis.__srcTab; if (!tab) return ''; const v = g.index ? g.index.getX(i) : i, id = S ? S.getX(v) : g.__src; return tab[id] || ''; };
  H.out = () => {
    const o = [], r2 = (v) => Math.round(v * 100) / 100;
    for (const [k, c] of cells) {
      const ts = [...c.t].sort((a, b) => b[1] - a[1]), t = ts[0][0], N = NRM(t), cx = (c.lo[0] + c.hi[0]) / 2, cz = (c.lo[2] + c.hi[2]) / 2, g = ground(cx, cz), src = new Map();
      for (const [tt, n] of ts.slice(0, 40)) { const s = source(tt); if (s) src.set(s, (src.get(s) || 0) + n); }
      o.push({ m: c.mi, n: c.n, bn: c.bn, bv: c.bv, area: r2(c.area), gap: r2(c.gap), v: c.views, lo: [r2(c.lo[0]), r2(c.lo[1] - g), r2(c.lo[2])], hi: [r2(c.hi[0]), r2(c.hi[1] - g), r2(c.hi[2])], N: N.map(r2), col: colour(t), src: [...src].sort((a, b) => b[1] - a[1]).slice(0, 3).map(s => s[0]), k });
    }
    const no = new Map(); o.forEach((c, i) => { no.set(c.k, i); delete c.k; });
    return { leaks: H.leaks, cells: o, meshes: MESH.map(m => ({ mod: m.mod, mesh: m.mesh, mat: m.mat })), views: views.map(({ v, seen }) => [v.kind, r2(v.x), r2(v.y), r2(v.z), r2(v.dx), r2(v.dy), r2(v.dz), seen.flatMap(([k, n]) => [no.get(k), n]), v.name || '']) };
  };

  // ------------------------------------------------------------------ where to look from
  // the tops of everything seen from straight above, 1.5 m a pixel (0: open ground); by: the mesh it belongs to, + 1
  const TOP = H.TOP = { cell: 1.5 };
  H.bake = () => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const b of blocks) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); }
    TOP.x0 = Math.floor(x0 - 60); TOP.z0 = Math.floor(z0 - 60); TOP.w = Math.ceil((x1 + 60 - TOP.x0) / TOP.cell); TOP.d = Math.ceil((z1 + 60 - TOP.z0) / TOP.cell);
    TOP.h = new Float32Array(TOP.w * TOP.d); TOP.by = new Uint16Array(TOP.w * TOP.d);
    const o = new T.OrthographicCamera(0, SIZE * TOP.cell, 0, -SIZE * TOP.cell, 1, 700); o.up.set(0, 0, -1);
    for (let tz = 0; tz < TOP.d; tz += SIZE) for (let tx = 0; tx < TOP.w; tx += SIZE) {
      o.position.set(TOP.x0 + tx * TOP.cell, 500, TOP.z0 + tz * TOP.cell); o.lookAt(o.position.x, 0, o.position.z); o.updateMatrixWorld(); PV.multiplyMatrices(o.projectionMatrix, o.matrixWorldInverse); PVa.set(PV.elements);
      begin(); gl.uniformMatrix4fv(U.pv, false, PVa); gl.uniform1i(U.one, 0); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, nTri * 3); read(A);
      for (let zz = tz; zz < Math.min(TOP.d, tz + SIZE); zz++) for (let i = 0; i < SIZE && tx + i < TOP.w; i++) {
        const k = ((SIZE - 1 - (zz - tz)) * SIZE + i) * 4, a = A[k + 3]; if (!a) continue;
        const q = zz * TOP.w + tx + i; TOP.h[q] = F[k + 1] - ground(F[k], F[k + 2]); TOP.by[q] = triMesh[a - 1] + 1;
      }
    }
    walkable();
    return { w: TOP.w, d: TOP.d, open: WALK.open };
  };
  TOP.at = (x, z) => { const a = Math.floor((x - TOP.x0) / TOP.cell), b = Math.floor((z - TOP.z0) / TOP.cell); return a < 0 || b < 0 || a >= TOP.w || b >= TOP.d ? 0 : TOP.h[b * TOP.w + a]; };
  // on a roof: the spot nearest to (x, z), at most r metres away, with roof all round it and nothing taller than a parapet
  TOP.spot = (x, z, r) => {
    const c = TOP.cell, n = Math.floor(r / c), a0 = Math.floor((x - TOP.x0) / c), b0 = Math.floor((z - TOP.z0) / c); let best = null, bd = 1e9;
    for (let b = Math.max(1, b0 - n); b <= Math.min(TOP.d - 2, b0 + n); b++) for (let a = Math.max(1, a0 - n); a <= Math.min(TOP.w - 2, a0 + n); a++) {
      const q = (a - a0) ** 2 + (b - b0) ** 2, h = TOP.h[b * TOP.w + a]; if (q >= bd || h <= 3) continue;
      let ok = true; for (let j = -1; j < 2 && ok; j++) for (let i = -1; i < 2 && ok; i++) { const v = TOP.h[(b + j) * TOP.w + a + i]; if (v <= 3 || v > h + 1.3) ok = false; }
      if (ok) { bd = q; best = [TOP.x0 + (a + 0.5) * c, TOP.z0 + (b + 0.5) * c]; }
    }
    return best;
  };
  TOP.max = (x, z, r) => { let m = 0; for (let j = -r; j <= r; j += TOP.cell) for (let i = -r; i <= r; i += TOP.cell) m = Math.max(m, TOP.at(x + i, z + j)); return m; };
  // where one can walk: every blocker of game.collision drawn into a 0.75 m grid, then everything that can be reached from
  // outside the campus (a pocket inside a building whose walls block, but not its middle, is left out)
  const WALK = H.WALK = { c: 0.75 };
  function walkable() {
    const { c } = WALK, x0 = WALK.x0 = TOP.x0, z0 = WALK.z0 = TOP.z0, w = WALK.w = Math.ceil(TOP.w * TOP.cell / c), d = WALK.d = Math.ceil(TOP.d * TOP.cell / c), g = WALK.g = new Uint8Array(w * d), xs = [];
    for (const p of game.collision.polys) {
      if (p.removed || p.maxx < x0 || p.maxz < z0) continue;
      const rings = [p.outer, ...(p.holes || [])];
      for (let j = Math.max(0, Math.floor((p.minz - z0) / c)); j <= Math.min(d - 1, Math.floor((p.maxz - z0) / c)); j++) {
        const z = z0 + (j + 0.5) * c; xs.length = 0;
        for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][1] > z) !== (r[k][1] > z)) xs.push(r[i][0] + (z - r[i][1]) * (r[k][0] - r[i][0]) / (r[k][1] - r[i][1]));
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let q = Math.max(0, Math.ceil((xs[i] - x0) / c - 0.5)), e = Math.min(w - 1, Math.floor((xs[i + 1] - x0) / c - 0.5)); q <= e; q++) g[j * w + q] = 1;
      }
      for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) {   // (thin walls: their edges)
        const L = Math.hypot(r[i][0] - r[k][0], r[i][1] - r[k][1]), n = Math.max(1, Math.ceil(L / c * 2.5));
        for (let t = 0; t <= n; t++) { const a = Math.floor((r[k][0] + (r[i][0] - r[k][0]) * t / n - x0) / c), b = Math.floor((r[k][1] + (r[i][1] - r[k][1]) * t / n - z0) / c); if (a >= 0 && b >= 0 && a < w && b < d) g[b * w + a] = 1; }
      }
    }
    const todo = new Int32Array(w * d); let n = 0, k = 0; todo[n++] = 0; g[0] = 2;
    while (k < n) { const i = todo[k++], x = i % w; if (x && !g[i - 1]) { g[i - 1] = 2; todo[n++] = i - 1; } if (x < w - 1 && !g[i + 1]) { g[i + 1] = 2; todo[n++] = i + 1; } if (i >= w && !g[i - w]) { g[i - w] = 2; todo[n++] = i - w; } if (i + w < g.length && !g[i + w]) { g[i + w] = 2; todo[n++] = i + w; } }
    WALK.open = n; rooms();
  }
  // Of what can be reached, the parts that lie inside a drawn building: walls stand between them and the outdoors, there
  // is a roof overhead, and still nothing stops you (the blockers leave out a corner the drawing fills). Nobody should
  // stand there, so nothing is looked at from there; H.leaks lists these places, with where one gets through.
  H.leaks = [];
  function rooms() {
    const { c, x0, z0, w, d, g } = WALK, D = new Uint8Array(w * d), who = new Map();
    const put = (x, z, mi) => { const a = Math.floor((x - x0) / c), b = Math.floor((z - z0) / c); if (a < 1 || b < 1 || a >= w - 1 || b >= d - 1) return; const i = b * w + a; D[i] = 1; if (g[i] === 2 && !who.has(i)) who.set(i, mi); };
    for (let t = 0; t < nTri; t++) {   // where each triangle crosses the height of a metre above the ground
      const p = t * 9, y0 = POS[p + 1], y1 = POS[p + 4], y2 = POS[p + 7]; if (Math.min(y0, y1, y2) > 60) continue;
      const h = ground(POS[p], POS[p + 2]) + 1; if (Math.max(y0, y1, y2) < h || Math.min(y0, y1, y2) > h) continue;
      const e = []; for (let k = 0; k < 3; k++) { const a = p + k * 3, b = p + ((k + 1) % 3) * 3, ya = POS[a + 1], yb = POS[b + 1]; if ((ya > h) !== (yb > h)) { const f = (h - ya) / (yb - ya); e.push(POS[a] + (POS[b] - POS[a]) * f, POS[a + 2] + (POS[b + 2] - POS[a + 2]) * f); } }
      if (e.length < 4) continue; const n = Math.max(1, Math.ceil(Math.hypot(e[2] - e[0], e[3] - e[1]) / c * 2.5)); for (let k = 0; k <= n; k++) put(e[0] + (e[2] - e[0]) * k / n, e[1] + (e[3] - e[1]) * k / n, triMesh[t]);
    }
    const todo = new Int32Array(w * d); let n = 0, k = 0; const go = (i) => { if (g[i] === 2 && !D[i]) { g[i] = 3; todo[n++] = i; } };
    go(0); while (k < n) { const i = todo[k++], x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i + w < g.length) go(i + w); }
    for (let s = 0; s < g.length; s++) {   // what is left, pocket by pocket
      if (g[s] !== 2 || D[s]) continue; const from = n = k = 0; todo[n++] = s; g[s] = 4; let roof = 0; const gates = new Map();
      while (k < n) { const i = todo[k++]; if (TOP.at(x0 + (i % w + 0.5) * c, z0 + (Math.floor(i / w) + 0.5) * c) > 2.5) roof++; for (const q of [i - 1, i + 1, i - w, i + w]) { if (g[q] === 2 && !D[q]) { g[q] = 4; todo[n++] = q; } else if (g[q] === 2 && [q - 1, q + 1, q - w, q + w].some(r => g[r] === 3)) gates.set(q, who.get(q)); } }
      if (roof < n * 0.6) { for (let i = from; i < n; i++) g[todo[i]] = 3; continue; }   // (open to the sky: a yard)
      if (n >= 6) { let x = 0, z = 0; for (let i = 0; i < n; i++) { x += todo[i] % w; z += Math.floor(todo[i] / w); } const over = TOP.by[Math.floor((z0 + (z / n + 0.5) * c - TOP.z0) / TOP.cell) * TOP.w + Math.floor((x0 + (x / n + 0.5) * c - TOP.x0) / TOP.cell)], g0 = [...gates.values()].find(m => m !== undefined); H.leaks.push({ mod: g0 !== undefined ? MESH[g0].mod : over ? MESH[over - 1].mod : '?', x: x0 + (x / n + 0.5) * c, z: z0 + (z / n + 0.5) * c, area: n * c * c, gates: [...gates].map(([q, m]) => ({ x: x0 + (q % w + 0.5) * c, z: z0 + (Math.floor(q / w) + 0.5) * c, mod: m === undefined ? '' : MESH[m].mod })) }); }
    }
    for (let i = 0; i < g.length; i++) if (D[i]) g[i] |= 8;   // (a drawn wall crosses it)
  }
  WALK.at = (x, z) => { const a = Math.floor((x - WALK.x0) / WALK.c), b = Math.floor((z - WALK.z0) / WALK.c); return a >= 0 && b >= 0 && a < WALK.w && b < WALK.d && (WALK.g[b * WALK.w + a] & 6) === 2; };   // 2, 3 yes; 4 no
  // the place nearest to (x, z), at most r metres away, with a free step all round it (an eye right at a wall looks into it)
  WALK.spot = (x, z, r) => {
    const { c, x0, z0, w, d, g } = WALK, a0 = Math.floor((x - x0) / c), b0 = Math.floor((z - z0) / c), n = Math.floor(r / c); let best = null, bd = 1e9;
    for (let b = Math.max(1, b0 - n); b <= Math.min(d - 2, b0 + n); b++) for (let a = Math.max(1, a0 - n); a <= Math.min(w - 2, a0 + n); a++) {
      const q = (a - a0) ** 2 + (b - b0) ** 2; if (q >= bd) continue;
      let ok = true; for (let j = -1; j < 2 && ok; j++) for (let i = -1; i < 2 && ok; i++) if ((g[(b + j) * w + a + i] & 14) !== 2) ok = false;
      if (ok) { bd = q; best = [x0 + (a + 0.5) * c, z0 + (b + 0.5) * c]; }
    }
    return best;
  };
  // From the arrival spots, and from a grid of Q metres around everything a landmark (only: whose name contains that)
  // builds higher than 2.5 m: at eye height wherever one can walk,
  // standing on every roof, and from the air. Each spot looks four ways, a quarter turn wide each.
  H.points = ({ Q = 12, reach = 2, box = null, only = '' } = {}) => {
    const near = new Set(), cand = new Set(), out = [], K = 100003, mine = MESH.map(m => m.lm && (!only || m.mod.toLowerCase().includes(only)));
    for (let j = 0; j < TOP.d; j += 2) for (let i = 0; i < TOP.w; i += 2) { const q = j * TOP.w + i; if (TOP.by[q] && TOP.h[q] >= 2.5 && mine[TOP.by[q] - 1]) near.add((Math.floor((TOP.x0 + i * TOP.cell) / Q) + 1000) * K + Math.floor((TOP.z0 + j * TOP.cell) / Q) + 1000); }
    for (const k of near) for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) cand.add(k + a * K + b);
    const S = Math.SQRT1_2, D = [[[1, 0], [0, 1], [-1, 0], [0, -1]], [[S, S], [-S, S], [-S, -S], [S, -S]]], n = { arrival: 0, ground: 0, roof: 0, air: 0 };
    const push = (kind, x, y, z, d, pitch, far) => { n[kind]++; const c = Math.cos(pitch), s = Math.sin(pitch); for (const [a, b] of D[d]) out.push({ kind, x, y, z, dx: a * c, dy: s, dz: b * c, far }); };
    // where people arrive (the title's places, map travel), the first of the four looking the way they face
    const ns = (game.hud.places || []).map(p => p.name).filter((a, i, l) => l.indexOf(a) === i);
    for (const name of ns) {
      let s = null; try { s = game.spawns.find(name); } catch (e) { /* no spot */ } if (!s || (box && (s.x < box[0] || s.z < box[1] || s.x > box[2] || s.z > box[3]))) continue;
      let by = false; for (let a = -4; a <= 4 && !by; a++) for (let b = -4; b <= 4 && !by; b++) by = near.has((Math.floor(s.x / Q) + a + 1000) * K + Math.floor(s.z / Q) + b + 1000); if (!by) continue;
      n.arrival++; for (let q = 0; q < 4; q++) { const a = s.yaw + q * Math.PI / 2; out.push({ kind: 'arrival', name, x: s.x, y: 2, z: s.z, dx: Math.sin(a) * Math.cos(0.15), dy: Math.sin(0.15), dz: -Math.cos(a) * Math.cos(0.15), far: 150 }); }
    }
    for (const k of [...cand].sort((a, b) => a - b)) {
      const gx = Math.floor(k / K) - 1000, gz = k % K - 1000, x = (gx + 0.5) * Q, z = (gz + 0.5) * Q, odd = (gx + gz) & 1;
      if (box && (x < box[0] || z < box[1] || x > box[2] || z > box[3])) continue;
      const t = TOP.at(x, z);
      const e = WALK.spot(x, z, Q / 3); if (e) push('ground', e[0], odd || TOP.max(e[0], e[1], 1.5) > 2.5 ? 1.7 : 3, e[1], odd, 0.2, 80);   // (3 m up: the camera behind you; not in under the eaves)
      const f = t > 3 && TOP.spot(x, z, Q / 3); if (f) push('roof', f[0], TOP.at(f[0], f[1]) + 1.7, f[1], odd, -0.12, 80);
      if (!(gx % 3) && !(gz % 3)) for (const h of [15, 40]) if (h > TOP.max(x, z, 4.5) + 2) push('air', x, h, z, odd, h > 30 ? -0.85 : -0.5, 120);
    }
    H.count = n; return out;
  };

  // ------------------------------------------------------------------ pictures
  // what the player sees from (x, y above the ground there, z) towards the point to (flat heights), and beside it the
  // same with every missing surface painted red
  H.picture = async ({ x, y, z, to, fov = 60, w = 800, h = 500 }) => {
    const cv = document.getElementById('gl'), e0 = ground(x, z), eye = new T.Vector3(x, y, z), look = new T.Vector3(to[0], to[1] + ground(to[0], to[2]) - e0, to[2]);
    if (game.state !== 'play') game.hud.startPlay();   // (over the title the camera flies its own way)
    game.player.obj.visible = false; await sim.tp(x, z, 0); game.rig.ext.override = { pos: eye, look, fov };
    sim.step(5, 1 / 30); for (const c of game.landmarks.cull || []) { c.m.visible = true; c.hidden = false; }   // (far pieces are looked at a few at a time: after a jump, near ones can still be hidden)
    sim.step(1, 1 / 30); const im = new Image(); await new Promise((ok) => { im.onload = ok; im.src = cv.toDataURL('image/jpeg', 0.9); });
    const c = new T.PerspectiveCamera(fov, cv.width / cv.height, 0.15, 400); c.position.set(x, y + e0, z); c.lookAt(look.x, look.y + e0, look.z); c.updateMatrixWorld(); PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); PVa.set(PV.elements);
    const red = (one) => {
      begin(); gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.uniformMatrix4fv(U.pv, false, PVa); gl.bindVertexArray(vao);
      const near = blocks.filter(b => b.x1 > x - 400 && b.x0 < x + 400 && b.z1 > z - 400 && b.z0 < z + 400);
      if (one) gl.enable(gl.CULL_FACE); gl.uniform1i(U.one, 1); for (const b of near) if (b.a1 > b.a0) gl.drawArrays(gl.TRIANGLES, b.a0, b.a1 - b.a0); gl.disable(gl.CULL_FACE);
      gl.uniform1i(U.one, 0); for (const b of near) if (b.b1 > b.b0) gl.drawArrays(gl.TRIANGLES, b.b0, b.b1 - b.b0);
      gl.bindVertexArray(vaoG); gl.drawArrays(gl.TRIANGLES, 0, H.gr.nx * H.gr.nz * 6); gl.readPixels(0, 0, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, one ? A2 : A);
    };
    red(false); red(true);
    const out = Object.assign(document.createElement('canvas'), { width: w * 2 + 6, height: h }), g = out.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w * 2 + 6, h); g.drawImage(im, 0, 0, w, h); g.drawImage(im, w + 6, 0, w, h);
    const D = g.getImageData(w + 6, 0, w, h); let n = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4, a = A[k + 3]; if (a <= 0x7fffffff) continue;
      const d = (Q) => Math.hypot(Q[k] - x, Q[k + 1] - y - e0, Q[k + 2] - z); if (A2[k + 3] && d(F2) - d(F) < H.GAP) continue;
      const q = ((h - 1 - j) * w + i) * 4; D.data[q] = 255; D.data[q + 1] = D.data[q + 1] * 0.25; D.data[q + 2] = D.data[q + 2] * 0.25; n++;
    }
    g.putImageData(D, w + 6, 0); return { jpg: out.toDataURL('image/jpeg', 0.85), red: n / (w * h) };
  };
  return H;
})();
