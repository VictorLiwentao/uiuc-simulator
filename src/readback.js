// Reading a small picture back from the graphics card without the page waiting for it.
//
// Every way WebGL has of reading pixels makes the page wait until the card has gone through all it was given before (two or
// three frames, 20-60 ms), a fence that says "done" or not. So the picture is put into a corner of the game's own canvas,
// before the frame is drawn over it, and a copy of that corner (createImageBitmap: a tenth of a millisecond, it stays on
// the card) goes to a worker with a small WebGL context of its own; there the waiting does no harm.
//
// The picture's alpha must be 1 wherever its colour counts. ok goes false for good where that is not quicker (a browser that
// reads the canvas back for the copy, a canvas smaller than the picture, no worker): then the asker does it the old way.
import * as THREE from 'three';
const WORKER = `let gl, tex, fb, pbo, size = 0;
onmessage = async (e) => { const { bm, N, id } = e.data; try {
  if (!gl) { gl = new OffscreenCanvas(1, 1).getContext('webgl2'); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); }
  const n = N * N * 4; if (size !== n) gl.bufferData(gl.PIXEL_PACK_BUFFER, size = n, gl.STREAM_READ);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bm); bm.close(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, 0); const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  for (let k = 0; k < 200 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED; k++) await new Promise(r => setTimeout(r, 4)); gl.deleteSync(s);
  const a = new Uint8Array(n), o = new Uint8Array(n), w = N * 4; gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); for (let y = 0; y < N; y++) o.set(a.subarray((N - 1 - y) * w, (N - y) * w), y * w);   // (a canvas has its first row on top)
  postMessage({ id, o: gl.getError() ? null : o }, [o.buffer]); } catch (x) { postMessage({ id, o: null }); } };`;

export class Readback {
  constructor(renderer) {
    this.r = renderer; this.ok = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined'; this.slow = 0; this.id = 0; this.wait = new Map(); this.w = null;
    this.mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; void main() { gl_FragColor = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }', depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera(); this.vp = new THREE.Vector4();
  }
  // The pixels of rt (N x N, 8 bits a colour), the first row at the bottom as readPixels has them; null when it did not work.
  // Only at a moment when the canvas is about to be drawn all over.
  read(rt, N) {
    const r = this.r, c = r.domElement; if (!this.ok || c.width < N || c.height < N) return null;
    const t = performance.now(), prev = r.getRenderTarget(), auto = r.autoClear, sm = r.shadowMap.needsUpdate, vp = r.getViewport(this.vp).clone(), k = r.getPixelRatio();
    let bm; try {
      if (!this.w) { this.w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))); this.w.onmessage = (e) => { const f = this.wait.get(e.data.id); this.wait.delete(e.data.id); if (!e.data.o) this.ok = false; f(e.data.o); }; this.w.onerror = () => { this.ok = false; for (const f of this.wait.values()) f(null); this.wait.clear(); }; }
      r.autoClear = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(null); r.setViewport(0, 0, N / k, N / k); this.mat.uniforms.t.value = rt.texture; r.render(this.scene, this.cam); bm = createImageBitmap(c, 0, c.height - N, N, N);
    } catch (e) { this.ok = false; return null; } finally { r.setViewport(vp); r.setRenderTarget(prev); r.autoClear = auto; r.shadowMap.needsUpdate = sm; }
    if (performance.now() - t > 6 && ++this.slow > 4) this.ok = false;      // (the first one makes a shader and the worker)
    const id = ++this.id; return bm.then((b) => new Promise((done) => { this.wait.set(id, done); this.w.postMessage({ bm: b, N, id }, [b]); })).catch(() => { this.ok = false; return null; });
  }
}
