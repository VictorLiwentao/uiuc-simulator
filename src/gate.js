// Nothing in play waits for a shader.
//
// A material met for the first time needs its program: three.js starts the compiler and then, in the same draw, asks for the
// result, and the page stands still until it is there (30-400 ms each; some seventy of them turn up in the first minutes, as
// people, shops and landmarks come into view). Here such a mesh is left out of the picture until its program is ready, which
// the browser says without waiting (KHR_parallel_shader_compile), and only a few milliseconds a frame go into starting new
// ones and taking finished ones into use. A thing shows up a moment later; the picture never stops.
//
// Only while the game runs by itself (main.js loop: open() ... close()), and only for the scene that is on the screen:
// loading, picture tools (sim.step) and full-screen passes draw as three.js does. A mesh that has been on the screen keeps
// its place: if its material changes to one that is not ready, it goes on with the one it had.
const WAIT = { wait: true };           // (thrown out of a draw that would have waited; never leaves this file)
const SPEND = 4;                       // ms a frame for starting programs and for taking them into use
const TAKE = 2;                        // programs taken into use a frame (the graphics card's side makes its own version of each at its first draw)
const LOST = 25;                       // meshes gone from the picture at once because all their materials changed (the lights did): waiting is better
const SETTLE = 4;                      // frames after a change of scene drawn in full, behind its curtain

export function installGate(renderer) {
  const gate = renderer.gate = { on: false, scene: null, spent: 0, held: 0, taken: 0, note: null, stats: { held: 0, made: 0, taken: 0, kept: 0 }, open, close };
  if (!renderer.getContext().getExtension('KHR_parallel_shader_compile')) { gate.open = gate.close = () => {}; return gate; }   // (no way to ask: as before)
  const now = () => performance.now(), info = renderer.info;
  // Chrome asks after every program by itself while it is being made, and one thrown away before that (its material changed
  // again before it was ever drawn) leaves a GL error behind: it goes once it is ready.
  const gl = renderer.getContext(), DONE = 0x91B1, leaving = [], del = gl.deleteProgram;   // (COMPLETION_STATUS_KHR)
  const gone = (q) => { if (!gl.isContextLost() && !gl.getProgramParameter(q, DONE)) return false; del.call(gl, q); return true; };
  gl.deleteProgram = (q) => { if (q && !gone(q)) leaving.push(q); };
  let armed = false, last = null, fresh = 0, lost = 0, frame = 0;
  function open(scene) {
    for (let i = leaving.length - 1; i >= 0; i--) if (gone(leaving[i])) leaving.splice(i, 1);
    if (scene !== last) { last = scene; fresh = SETTLE; } else if (lost > LOST) { fresh = 1; gate.stats.redone = (gate.stats.redone || 0) + 1; }
    lost = 0;
    gate.scene = scene; gate.on = fresh <= 0; if (fresh > 0) fresh--; gate.spent = gate.held = gate.taken = 0; frame++;
    if (gate.on && checking === null) { checking = renderer.debug.checkShaderErrors; renderer.debug.checkShaderErrors = false; }
  }
  // (what went wrong in a program is asked for while loading and by the tools; in play asking for it waits for the graphics card)
  let checking = null;
  function close() { gate.on = false; if (checking !== null) { renderer.debug.checkShaderErrors = checking; checking = null; } }

  // every program made: its first use goes through here
  const L = info.programs, push = L.push;
  L.push = function (...a) {
    for (const p of a) {
      gate.stats.made++; const get = p.getUniforms; let at = -1;
      p.getUniforms = function () {
        if (armed) {
          if (at === frame) throw WAIT;                      // (asked already, this frame)
          if (gate.taken >= TAKE || gate.spent > SPEND || !p.isReady()) { at = frame; throw WAIT; }
        }
        const t = now(), r = get.call(p); if (armed) { gate.spent += now() - t; gate.taken++; gate.stats.taken++; if (gate.note) gate.note('use ' + p.name); }
        p.getUniforms = get; return r;
      };
    }
    return push.apply(this, a);
  };

  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const seen = scene !== null && group === null;            // (what it wears, for when that changes: miss)
    if (!gate.on || !(scene === null || scene === gate.scene)) {
      draw.call(this, camera, scene, geometry, material, object, group); material.gateOk = true; if (seen && object.gateMat !== material) object.gateMat = material; return;
    }
    if (material.gateOk !== true) {
      // new here: three.js writes its shader now, which takes a millisecond or two by itself
      if (gate.spent > SPEND) { miss(this, camera, scene, geometry, material, object, group); return; }
      const t = now(), s = gate.spent; armed = true;
      try { draw.call(this, camera, scene, geometry, material, object, group); material.gateOk = true; if (seen) object.gateMat = material; }
      catch (e) { if (e !== WAIT) throw e; armed = false; miss(this, camera, scene, geometry, material, object, group); }
      finally { armed = false; if (gate.spent === s) gate.spent += now() - t; }
      return;
    }
    armed = true;                                             // (in use: only a change of its kind can hold it up)
    try { draw.call(this, camera, scene, geometry, material, object, group); if (seen && object.gateMat !== material) object.gateMat = material; }
    catch (e) { if (e !== WAIT) throw e; armed = false; miss(this, camera, scene, geometry, material, object, group); }
    finally { armed = false; }
  };
  // left out of this picture, or drawn with what it wore before
  function miss(r, camera, scene, geometry, material, object, group) {
    gate.held++; gate.stats.held++; if (gate.log) gate.log(object, material, scene);
    if (scene === null || group !== null) return; const old = object.gateMat; if (!old) return;
    if (old === material) { lost++; return; }                 // (it was there a moment ago, and its material has been changed)
    if (old.gateOk !== true) return;
    armed = true; try { draw.call(r, camera, scene, geometry, old, object, group); gate.stats.kept++; } catch (e) { if (e !== WAIT) throw e; } finally { armed = false; }
  }
  return gate;
}
