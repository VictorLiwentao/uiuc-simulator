// Loads the baked world pack with streaming progress and gzip inflate in the browser.
export async function loadWorld(onProgress) {
  const base = window.__PACK || './data/pack/';
  const man = await fetchRetry(base + 'manifest.json').then(r => r.json());
  const total = man.files.reduce((a, f) => a + f.bytes, 0);
  let got = 0;
  const out = {};
  for (const f of man.files) {
    const res = await fetchRetry(base + f.name);
    const reader = res.body.getReader();
    const chunks = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      onProgress(Math.min(got / total, 1));
    }
    const blob = new Blob(chunks);
    const body = new Response(blob.stream().pipeThrough(new DecompressionStream('gzip')));
    if (f.name.endsWith('.bin.gz')) out[f.name.replace('.bin.gz', '')] = { grid: f.grid, buf: await body.arrayBuffer() };
    else out[f.name.replace('.json.gz', '')] = JSON.parse(await body.text());
  }
  if (out.terrain) out.world.terrain = out.terrain;
  return out.world;
}

async function fetchRetry(url, tries = 3) {
  let err;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
      return r;
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 400 * (i + 1))); }
  }
  throw new Error(`Could not download the campus data (${err && err.message}). Check your connection and reload.`);
}

// Decode helpers: decimetre ints -> metres.
export const ring = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
