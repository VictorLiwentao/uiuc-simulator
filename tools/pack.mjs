// Gzip the baked world into data/pack/ with a manifest (the loading bar's denominator).
import fs from 'node:fs';
import zlib from 'node:zlib';
const files = ['world.json'];
fs.mkdirSync('data/pack', { recursive: true });
const manifest = { files: [] };
for (const f of files) {
  const raw = fs.readFileSync(`data/${f}`);
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(`data/pack/${f}.gz`, gz);
  manifest.files.push({ name: `${f}.gz`, bytes: gz.length, raw: raw.length });
  console.log(f, raw.length, '->', gz.length);
}
// real ground relief (tools/bake_terrain.py): binary, with its grid layout in the manifest
if (fs.existsSync('data/terrain.bin')) {
  const raw = fs.readFileSync('data/terrain.bin'), gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync('data/pack/terrain.bin.gz', gz);
  manifest.files.push({ name: 'terrain.bin.gz', bytes: gz.length, raw: raw.length, grid: JSON.parse(fs.readFileSync('data/terrain.json', 'utf8')) });
  console.log('terrain.bin', raw.length, '->', gz.length);
}
fs.writeFileSync('data/pack/manifest.json', JSON.stringify(manifest));
