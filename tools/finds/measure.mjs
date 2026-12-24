// The drawn height right at a spot, to the centimetre: measure(p, spots) in a page of the running game with everything
// built. The game's own roof map has a point every 1.5 m; a nest of leaves shows a gap of 5 cm. Everything solid within
// 1.2 m of a spot is drawn once from straight above, cut off at the spot's `top` (so the floor under a portico is found,
// not its roof), its height as the colour, and read back.
// With `seek` the evenest piece within that many metres is looked for (x, z in the answer): a nest wants 0.6 m of flat.
//   spots [{ x, z, top, seek, y (wanted, if known) }] -> x, z and y (the middle's height), lo, hi (within 0.32 m), rim (the highest within 0.7 m), hole (the
//   share of the 0.32 m where nothing is drawn within 2.4 m below top), open (the share of what is seen
//   from the nest, level to 60 degrees up, all round, that is further off than 3 m: a nest behind glass or under a bush has little)
export const measure = (p, spots) => p.evaluate(async (spots) => {
  const { THREE, scene, renderer: R, terrain } = game, N = 192, W = 7.2, H = W / N, ROOTS = /^(landmark:|buildings$|areas$|roads$|ground|street$|props$|courts$|block-|hall-door|home-doors$)/;
  const T = (() => { const m = new THREE.MeshBasicMaterial(); let sh = null; m.onBeforeCompile = (s) => { sh = s; }; const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), s = new THREE.Scene(); s.add(o); R.compile(s, new THREE.PerspectiveCamera()); return sh.uniforms; })();
  const uWin = { value: new THREE.Vector4() }, rt = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const mat = new THREE.ShaderMaterial({ uniforms: { ...Object.fromEntries(Object.entries(T).filter(([k]) => /^u/.test(k))), uWin }, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: '#include <common>\nuniform vec4 uWin; varying float vY; void main() { vec4 q = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vec4 w = modelMatrix * q; vY = w.y; gl_Position = vec4((w.x - uWin.x) * uWin.z, (w.z - uWin.y) * uWin.z, 0.0, 1.0); }',
    fragmentShader: 'uniform vec4 uWin; varying float vY; void main() { float h = (vY - uWin.w + 2.4) / 2.4; if (h < 0.0 || h > 1.0) discard; gl_FragDepth = 1.0 - h; float q = floor(h * 65534.0 + 0.5) + 1.0; gl_FragColor = vec4(floor(q / 256.0) / 255.0, mod(q, 256.0) / 255.0, 0.0, 1.0); }' });
  const mat2 = new THREE.ShaderMaterial({ uniforms: { ...Object.fromEntries(Object.entries(T).filter(([k]) => /^u/.test(k))), uWin }, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 q = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vec4 w = modelMatrix * q; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vW; void main() { float d = min(1.0, distance(vW, cameraPosition) / 25.5); gl_FragColor = vec4(d, 0.0, 0.0, 1.0); }' }), eye = new THREE.PerspectiveCamera(90, 1, 0.12, 60), V = 48, rt2 = new THREE.WebGLRenderTarget(V, V, { generateMipmaps: false }), px2 = new Uint8Array(V * V * 4);
  void terrain; const cam = new THREE.OrthographicCamera(-W / 2, W / 2, W / 2, -W / 2, 0.1, 400); cam.up.set(0, 0, -1); const px = new Uint8Array(N * N * 4), out = [];
  for (const s of spots) {
    await sim.tp(s.x, s.z + 6, 0); sim.step(3, 1 / 30);
    const was = scene.children.map(o => o.visible), bg = scene.background, env = scene.environment, fog = scene.fog, ov = scene.overrideMaterial, C = R.getClearColor(new THREE.Color()), A = R.getClearAlpha(), au = R.shadowMap.autoUpdate, ne = R.shadowMap.needsUpdate, ar = scene.onAfterRender, br = scene.onBeforeRender;
    for (const o of scene.children) o.visible = ROOTS.test(o.name);
    uWin.value.set(s.x, s.z, 2 / W, s.top); cam.position.set(s.x, 300, s.z); cam.lookAt(s.x, 0, s.z); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    scene.background = null; scene.environment = null; scene.fog = null; scene.overrideMaterial = mat; R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null);
    const seen = (x, y, z) => { let far = 0, n = 0; scene.overrideMaterial = mat2; for (const o of scene.children) o.visible = ROOTS.test(o.name) || /landmark|corn|hedge|plant|shrub|car/i.test(o.name); for (let k = 0; k < 4; k++) { eye.position.set(x, y + 0.3, z); eye.up.set(0, 1, 0); eye.lookAt(x + [1, 0, -1, 0][k], y + 0.3, z + [0, 1, 0, -1][k]); eye.updateMatrixWorld(true); R.setClearColor(0xffffff, 1); R.setRenderTarget(rt2); R.clear(); R.render(scene, eye); R.readRenderTargetPixels(rt2, 0, 0, V, V, px2); for (let j = V / 2; j < V; j++) for (let i = 0; i < V; i++) { n++; if (px2[(j * V + i) * 4] > 30) far++; } } R.setRenderTarget(null); return far / n; };
    const back = () => { scene.background = bg; scene.environment = env; scene.fog = fog; scene.overrideMaterial = ov; R.setClearColor(C, A); R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = ne; scene.onAfterRender = ar; scene.onBeforeRender = br; scene.children.forEach((o, i) => { o.visible = was[i]; }); };
    const at = (i, j) => { if (i < 0 || j < 0 || i >= N || j >= N) return null; const o = (j * N + i) * 4, q = px[o] * 256 + px[o + 1]; return q ? s.top - 2.4 + (q - 1) / 65534 * 2.4 : null; };
    const disc = (ci, cj, st) => {   // what lies in the 0.32 m round there, and the 0.7 m
      let lo = 1e9, hi = -1e9, rim = -1e9, hole = 0, n = 0; const mid = [], m = Math.ceil(0.7 / H);
      for (let j = -m; j <= m; j += st) for (let i = -m; i <= m; i += st) { const r = Math.hypot(i, j) * H; if (r > 0.7) continue; const y = at(ci + i, cj + j); if (r < 0.32) { n++; if (y === null) hole++; else { lo = Math.min(lo, y); hi = Math.max(hi, y); if (r < 0.16) mid.push(y); } } if (y !== null) rim = Math.max(rim, y); }
      mid.sort((a, b) => a - b); return { y: mid.length ? mid[mid.length >> 1] : null, lo, hi, rim, hole: hole / n };
    };
    let bi = N / 2, bj = N / 2; if (s.seek) { let bs = 1e9; const m = Math.round(s.seek / H); for (let j = -m; j <= m; j += 4) for (let i = -m; i <= m; i += 4) { const e = Math.hypot(i, j) * H; if (e > s.seek) continue; const d = disc(N / 2 + i, N / 2 + j, 3); if (d.y === null) continue; const c = (d.hi - d.lo) * 8 + d.hole * 20 + e * 0.12 + (s.y === undefined ? 0 : Math.abs(d.y - s.y) * 6) - (s.high ? d.y * s.high : 0); if (c < bs) { bs = c; bi = N / 2 + i; bj = N / 2 + j; } } }
    const r3 = (v) => (v === null || Math.abs(v) > 1e8 ? null : Math.round(v * 1000) / 1000), d = disc(bi, bj, 1);
    const free = d.y === null ? 0 : seen(s.x + (bi - N / 2) * H, d.y, s.z + (bj - N / 2) * H); back();
    out.push({ open: +free.toFixed(2), x: +(s.x + (bi - N / 2) * H).toFixed(2), z: +(s.z + (bj - N / 2) * H).toFixed(2), y: r3(d.y), lo: r3(d.lo), hi: r3(d.hi), rim: r3(d.rim), hole: +d.hole.toFixed(2) });
  }
  rt.dispose(); mat.dispose(); rt2.dispose(); mat2.dispose(); return out;
}, spots);
