// Quality presets and an Auto mode that steers render scale from measured frame times.
import { isTouch, params } from './config.js';

export const PRESETS = {
  low:    { name: 'Low',    dpr: isTouch ? 1.5 : 1, maxPx: 1.0e6, shadow: 1024, shadowEvery: 3, treeNear: 110, treeFar: 700,  treeNearCap: 1200, groundTex: 2048, aniso: 2, props: 0.45, aa: true },
  medium: { name: 'Medium', dpr: 2, maxPx: 2.3e6, shadow: 2048, shadowEvery: 2, treeNear: 160, treeFar: 1400, treeNearCap: 2000, groundTex: isTouch ? 2048 : 4096, aniso: 4, props: 0.7, aa: true },
  high:   { name: 'High',   dpr: 2, maxPx: 3.7e6, shadow: isTouch ? 2048 : 4096, shadowEvery: 1, treeNear: 220, treeFar: 2400, treeNearCap: 3200, groundTex: isTouch ? 2048 : 4096, aniso: 8, props: 1.0, aa: true },
};

// ------------------------------------------------------------------ Auto's first pick
// What GPU is this? A rough tier from the renderer string (WEBGL_debug_renderer_info; Firefox gives a rounded-off name,
// Safari "Apple GPU" for every Mac, iPhone and iPad), so Auto starts close to where it will settle. Examples, as browsers
// report them (tools/quality-check.mjs checks each):
//   'low'   the processor draws (no graphics card at work: a few frames a second at any setting): SwiftShader, llvmpipe,
//           Microsoft Basic Render Driver. Small phone, tablet and ARM Chromebook graphics: Mali-400 / T / G31-G57,
//           Adreno 2xx-5xx and 600-619 (also the Snapdragon 7c in cheap Windows and Chrome laptops), PowerVR, VideoCore.
//   'mid'   laptop graphics built into an older Intel processor: Intel HD / UHD Graphics, Iris and Iris Plus (Intel
//           laptops up to 2020; the dual-core Celerons and Pentiums of cheap laptops and Chromebooks say UHD too).
//           Newer phone graphics (other Mali and Adreno, also the Snapdragon X in Windows laptops).
//   'high'  everything else: Apple M-series and "Apple GPU", Intel Iris Xe and Arc (laptops from 2020 on), AMD Radeon
//           (Ryzen laptops' built-in graphics too), NVIDIA, and a name we can't read.
// (one WebGL context, once: main.js and the boot both ask)
let gpu0 = null;
export function gpuInfo() {
  if (gpu0) return gpu0;
  let name = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    }
  } catch (e) { /* no WebGL2: main.js reports it */ }
  return (gpu0 = { name, tier: gpuTier(name) });
}
export function gpuTier(name) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'low';
  if (/mali-(4|t|g[0-5]\d\b)|adreno[^\d]*([2-5]\d\d|6[0-1]\d)\b|powervr|videocore/i.test(name)) return 'low';
  if (/intel.*(hd|uhd) graphics|intel\(r\) (hd|uhd)|mali|adreno|intel.*iris(?!.*xe)/i.test(name)) return 'mid';
  return 'high';
}

// Phone or computer? The touch test (config.js) also counts every laptop with a touch screen (most Windows 2-in-1s,
// many Windows laptops and Chromebooks): their browsers offer touch, so they came out as touch devices and started on
// Low with the phones. They are computers: a computer's memory for the page (the reason phones start on Low is memory)
// and a computer's graphics. A touch device counts as a computer when it runs Windows, or when it is no phone or tablet
// system (Android, iOS, iPadOS: iPads say they're Macs, but Macs have no touch screen) and has Intel, AMD or NVIDIA
// graphics, which phones and tablets never have (theirs are Apple, Adreno, Mali, PowerVR, Xclipse: an Android tablet in
// desktop mode says Linux, but keeps its Mali). Where the browser tells the memory (Chrome, Edge), under 4 GB stays Low.
const DESKTOP_GPU = /\b(intel|amd|radeon|nvidia|geforce|quadro)\b/i;
export function touchComputer(gpuName, ua, touchPoints, memGB) {
  const mobileOS = /Android|iPhone|iPad|iPod|Mobile/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (mobileOS || (memGB && memGB < 4)) return false;
  return /Windows NT/.test(ua) || DESKTOP_GPU.test(gpuName);
}

// Auto's pick from the signals the browser gives. Phones and tablets start on Low: the browser gives a page far less
// memory there than on a computer, and on Medium a phone with 3-4 GB of RAM ran out of it and the page was killed (a
// phone whose browser has already killed the game once for memory: lowmem, set by main.js). Medium and High stay in
// Settings for strong phones. Computers, touch screen or not, by their graphics: low -> Low, mid -> Medium, high -> High
// (the frame-time steps below then settle it, and remember where per GPU).
// d: { name (renderer string), touch (config.js isTouch), ua, touchPoints, memGB (navigator.deviceMemory), lowmem }
export function autoPick(d) {
  const tier = gpuTier(d.name || ''), computer = !d.touch || touchComputer(d.name || '', d.ua || '', d.touchPoints || 0, d.memGB || 0);
  const key = !computer || d.lowmem ? 'low' : tier === 'low' ? 'low' : tier === 'mid' ? 'medium' : 'high';
  return { key, tier, computer };
}
const nav = typeof navigator === 'undefined' ? {} : navigator;
const signals = (gpu) => ({ name: gpu.name, touch: isTouch, ua: nav.userAgent || '', touchPoints: nav.maxTouchPoints || 0, memGB: nav.deviceMemory || 0,
  lowmem: isTouch && !!localStorage.getItem('uiuc.lowmem'), aaSlowAt: +localStorage.getItem('uiuc.aaslow') || 0 });
// phone rules (Low on Auto, and Low after a lost context): a touch device that isn't a touch-screen computer
export const phoneRules = () => !autoPick(signals(gpuInfo())).computer;

// The newest Pixel phones (10 and 11, PowerVR graphics) lose the 3D picture, or the whole browser, after some thousands of
// draws that read a shadow map, in any 3D page and whichever way it is read (three.js issue 34311; December 2026), and
// smooth edges came out black there: they get neither. Nor does a phone whose browser ended the game a second time
// although it was on the lightest settings already (main.js notes it; tried again after a month). ?shadows=1 or 0 decides it.
const NO_SHADOWS = /powervr|imagination/i;
export const shadowsSafe = (name, struckAt = 0) => !NO_SHADOWS.test(name) && !(Date.now() - struckAt < 30 * 864e5);

// Smooth edges (four samples a pixel; set when the page opens, fixed from then on). Phone graphics work through the
// picture in small tiles, where the samples cost little time, but the picture being drawn is kept four times over: some
// 25 MB on Low. So on Low, phones and tablets have them unless memory or graphics are short (the smallest graphics, under
// 4 GB, or a game once killed for memory), and a computer goes without: it is on Low for speed.
// A phone that could not keep up with them even at its lowest sharpness (AutoScaler notes when) goes without for a month.
export const smoothEdges = (key, d) => PRESETS[key].aa && !(key === 'low' && Date.now() - (d.aaSlowAt || 0) < 30 * 864e5) && !NO_SHADOWS.test(d.name || '') && (key !== 'low' || (!autoPick(d).computer && gpuTier(d.name || '') !== 'low' && !d.lowmem && !(d.memGB && d.memGB < 4)));

export function initialQuality() {
  const q = params.get('q') || localStorage.getItem('uiuc.quality') || 'auto';
  const auto = q === 'auto' && !params.has('snap');
  const gpu = gpuInfo(), d = signals(gpu);
  let key = PRESETS[q] ? q : 'high';
  if (q === 'auto') key = autoPick(d).key;
  return { key, auto, gpu, ...PRESETS[key], aa: params.has('aa') ? params.get('aa') !== '0' : smoothEdges(key, d),
    shadows: params.has('shadows') ? params.get('shadows') !== '0' : shadowsSafe(gpu.name, +localStorage.getItem('uiuc.noshadows')) };
}
// The browser lost the 3D context (hud.js reloads the page): the next start is lighter. Phones go to Low (memory, as
// before); a computer one step down from where it was (a driver reset or the GPU running out of room on a weaker
// laptop: High -> Medium -> Low), not straight to Low for good.
export const afterContextLoss = (key) => (phoneRules() || key === 'low' || key === 'medium' ? 'low' : 'medium');

// Auto graphics. Watches frame times and walks a ladder of settings: each step down saves GPU time for the least loss
// of picture (ambient occlusion, a little render scale, shadow refresh, far grass, bloom, shadow resolution, tree
// distance, more scale...). It steps down when frames run under ~55 fps, and steps back up when frames sit at the
// display's refresh rate, waiting longer each time a step up had to be undone, so it settles instead of flickering.
// The level it settles on is remembered per GPU, so the next visit starts there.
export class AutoScaler {
  constructor(renderer, quality) {
    this.r = renderer; this.q = quality; this.scale = 1;
    this.win = []; this.cool = 2.5; this.slowN = 0; this.fastN = 0; this.backoff = 1; this.lastUp = -1e9; this.t = 0;
    this.vsync = 16.7; this.capMs = 0; this.level = 0; this.steps = []; this.med = 0;
    this.key = 'uiuc.autoLevel:' + quality.key + ':' + (quality.gpu ? quality.gpu.name : '');
    addEventListener('visibilitychange', () => { this.win.length = 0; this.cool = Math.max(this.cool, 1.5); });
  }
  pixelRatioFor(w, h) {
    const dpr = Math.min(devicePixelRatio || 1, this.q.dpr);
    const px = w * h * dpr * dpr;
    const cap = px > this.q.maxPx ? Math.sqrt(this.q.maxPx / px) : 1;
    return dpr * cap * this.scale;
  }
  // build the ladder once the game exists
  attach(game) {
    this.g = game;
    const g = game, q = this.q, post = g.post, sun = g.env.sun;
    const S = [];
    const scale = (v) => S.push({ name: `render scale ${Math.round(v * 100)}%`, scale: v });
    let shadowNow = q.shadow;
    const shadowSize = (n) => { if (shadowNow > n) { const prev = shadowNow; shadowNow = n; S.push({ name: `shadow map ${n}`, on: () => setShadow(n), off: () => setShadow(prev) }); } };
    const setShadow = (n) => { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } g.renderer.shadowMap.needsUpdate = true; };   // (drawn in the very next frame: until then there would be no shadows)
    if (post && post.available && post.aoOn) S.push({ name: 'ambient occlusion off', on: () => post.setAO(false, false), off: () => post.setAO(true, false) });
    scale(0.9);
    if ((q.shadowEvery || 1) < 2) S.push({ name: 'shadows every 2nd frame', on: () => { q.shadowEvery = 2; }, off: () => { q.shadowEvery = 1; } });
    if (g.grass && g.grass.on) S.push({ name: 'far grass off', on: () => g.grass.setFar(false), off: () => g.grass.setFar(true) });
    scale(0.8);
    if (post && post.enabled) S.push({ name: 'bloom off', on: () => { post.enabled = false; }, off: () => { post.enabled = true; } });
    shadowSize(2048);
    S.push({ name: 'shorter tree distance', on: () => this.trees(0.7), off: () => this.trees(1 / 0.7) });
    const far = g.renderer.farSun; if (far) S.push({ name: 'no shadows far off', on: () => { far.on = false; }, off: () => { far.on = true; } });
    scale(0.7);
    if ((q.shadowEvery || 1) < 3) S.push({ name: 'shadows every 3rd frame', on: () => { this.se = q.shadowEvery; q.shadowEvery = 3; }, off: () => { q.shadowEvery = this.se; } });
    scale(0.62);
    shadowSize(1024);
    scale(0.55);
    // scale steps remember the scale they replace
    let cur = 1;
    for (const st of S) if (st.scale) { const prev = cur; const v = st.scale; st.on = () => { this.scale = v; return true; }; st.off = () => { this.scale = prev; return true; }; cur = v; }
    this.steps = S;
    // start where this GPU settled last time, one step up so it can check whether there is now room
    const saved = this.q.auto ? +(localStorage.getItem(this.key) || 0) : 0;
    let resize = false;
    for (let i = 0; i < Math.min(S.length, Math.max(0, saved - 1)); i++) resize = this.down() || resize;
    return resize;
  }
  trees(f) {
    const q = this.q; q.treeNear *= f; q.treeFar *= f; q.treeNearCap = Math.round(q.treeNearCap * f);
    if (this.g.trees) this.g.trees.update(this.g.camera.position, true);
  }
  down() { const st = this.steps[this.level]; if (!st) return false; this.level++; return !!st.on(); }
  up() { if (this.level <= 0) return false; this.level--; const st = this.steps[this.level]; return !!st.off(); }
  status() { return { level: this.level, of: this.steps.length, active: this.steps.slice(0, this.level).map(s => s.name), frameMs: +this.med.toFixed(1), vsyncMs: +this.vsync.toFixed(1), scale: this.scale }; }
  // feed one frame interval; returns true when the canvas must be resized
  sample(dtMs) {
    if (!this.q.auto || !this.steps.length) return false;
    this.t += dtMs / 1000; this.cool -= dtMs / 1000;
    this.win.push(dtMs);
    if (this.win.length < 50) return false;
    const w = this.win.sort((a, b) => a - b); this.win = [];
    const med = w[w.length >> 1];
    this.med = med;
    // the display's frame period: the best median seen (a fast GPU sits right at it); a browser that caps the rate
    // (battery saver at 30 fps) shows up as stepping down without getting faster, handled below
    this.vsync = Math.min(this.vsync, Math.max(6.5, med));
    if (this.cool > 0) return false;
    let changed = false;
    const slow = med > Math.max(18.2, this.capMs * 1.1);
    if (slow) { this.fastN = 0; this.slowN++; } else if (med < Math.min(this.vsync * 1.1, 17.6) || (this.capMs && med < this.capMs * 1.1)) { this.slowN = 0; this.fastN++; } else { this.slowN = 0; this.fastN = 0; }
    if (this.slowN >= 2 || (med > 30 && !this.capMs)) {
      if (this.t - this.lastUp < 8) this.backoff = Math.min(16, this.backoff * 2);   // the last step up did not hold
      // three steps down without any gain: the frame rate is capped by the browser, not by our drawing; undo them
      if (this.downMed && med > this.downMed * 0.93) this.noGain = (this.noGain || 0) + 1; else { this.noGain = 0; this.downMed = med; }
      if (this.noGain >= 3) { for (let i = 0; i < 3; i++) changed = this.up() || changed; this.capMs = med; this.noGain = 0; this.downMed = 0; }
      else {
        changed = this.down() || changed;
        if (med > 30) changed = this.down() || changed;
        if (this.scale <= 0.62 && this.q.aa && this.q.key === 'low') localStorage.setItem('uiuc.aaslow', String(Date.now()));   // (smoothEdges: the next visit)
      }
      this.slowN = 0; this.cool = 1.2;
      localStorage.setItem(this.key, String(this.level));
    } else if (this.fastN >= 3 * this.backoff && this.level > 0) {
      changed = this.up(); this.fastN = 0; this.lastUp = this.t; this.cool = 1.2;
      localStorage.setItem(this.key, String(this.level));
    }
    return changed;
  }
}
