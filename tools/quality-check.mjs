// Auto graphics' first pick (src/quality.js autoPick) for devices as their browsers describe them: the renderer string,
// whether the game's touch test says touch, the user agent, touch points and memory. Fails if any pick changes, so a
// new rule can't quietly move phones off Low or laptops onto it.  Usage: node tools/quality-check.mjs
globalThis.matchMedia = () => ({ matches: false });   // (config.js reads these when it loads; autoPick is given its signals)
globalThis.location = { search: '' }; globalThis.window = globalThis;
const { autoPick, smoothEdges, shadowsSafe } = await import('../src/quality.js');

const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const WINFF = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const MACCH = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CROS = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const ATAB = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// [what, renderer string, touch, ua, touch points, memory GB, expected pick]
const CASES = [
  // laptops and desktops without a touch screen (unchanged)
  ['MacBook Air M2, Chrome', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', false, MACCH, 0, 8, 'high'],
  ['any Mac, Safari', 'Apple GPU', false, MAC, 0, 0, 'high'],
  ['Intel MacBook, Chrome', 'ANGLE (Intel Inc., Intel(R) Iris(TM) Plus Graphics 655, OpenGL 4.1)', false, MACCH, 0, 8, 'medium'],
  ['Windows laptop, UHD 620', 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'medium'],
  ['Windows laptop, Iris Xe', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'high'],
  ['Windows laptop, Ryzen', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'high'],
  ['gaming laptop', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'high'],
  ['Windows laptop, Firefox', 'ANGLE (Intel, Intel(R) HD Graphics 620 Direct3D11 vs_5_0 ps_5_0), or similar', false, WINFF, 0, 0, 'medium'],
  ['Chromebook, Celeron', 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 600 (GLK 2), OpenGL ES 3.2)', false, CROS, 0, 4, 'medium'],
  ['Linux laptop, AMD', 'AMD Radeon Graphics (radeonsi, renoir, LLVM 15.0.7, DRM 3.49, 6.1.0)', false, LINUX, 0, 8, 'high'],
  ['no hardware drawing', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', false, WIN, 0, 8, 'low'],
  ['Windows in a VM', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'low'],
  ['ARM Chromebook', 'ANGLE (ARM, Mali-G52 MC2, OpenGL ES 3.2)', false, CROS, 0, 4, 'low'],
  ['Snapdragon X laptop', 'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) X1-85 GPU (0x0C36) Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 8, 'medium'],
  ['Snapdragon 7c laptop', 'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) 618 GPU Direct3D11 vs_5_0 ps_5_0, D3D11)', false, WIN, 0, 4, 'low'],
  // laptops with a touch screen: were Low with the phones, now as computers
  ['Windows 2-in-1, UHD', 'ANGLE (Intel, Intel(R) UHD Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)', true, WIN, 10, 8, 'medium'],
  ['Windows touch laptop, Iris Xe', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)', true, WIN, 10, 8, 'high'],
  ['Windows touch laptop, Ryzen', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)', true, WIN, 10, 8, 'high'],
  ['Windows touch laptop, Firefox', 'ANGLE (Intel, Intel(R) HD Graphics 620 Direct3D11 vs_5_0 ps_5_0), or similar', true, WINFF, 10, 0, 'medium'],
  ['Snapdragon X 2-in-1', 'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) X1-85 GPU (0x0C36) Direct3D11 vs_5_0 ps_5_0, D3D11)', true, WIN, 10, 8, 'medium'],
  ['touch Chromebook, Celeron', 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 600 (GLK 2), OpenGL ES 3.2)', true, CROS, 10, 4, 'medium'],
  ['touch Chromebook, Core i5', 'ANGLE (Intel, Mesa Intel(R) Xe Graphics (TGL GT2), OpenGL ES 3.2)', true, CROS, 10, 8, 'high'],
  ['Windows tablet, 2 GB', 'ANGLE (Intel, Intel(R) HD Graphics 400 Direct3D11 vs_5_0 ps_5_0, D3D11)', true, WIN, 10, 2, 'low'],
  // phones and tablets: Low, as before
  ['iPhone', 'Apple GPU', true, IPHONE, 5, 0, 'low'],
  ['iPad (says Mac)', 'Apple GPU', true, MAC, 5, 0, 'low'],
  ['Android phone', 'ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)', true, ANDROID, 5, 8, 'low'],
  ['Android tablet', 'ANGLE (ARM, Mali-G78, OpenGL ES 3.2)', true, ATAB, 5, 8, 'low'],
  ['Android tablet, desktop mode', 'ANGLE (ARM, Mali-G610, OpenGL ES 3.2)', true, LINUX, 5, 8, 'low'],
  ['ARM Chromebook tablet', 'ANGLE (ARM, Mali-G72 MP3, OpenGL ES 3.2)', true, CROS, 10, 4, 'low'],
  ['touch, name unreadable', '', true, LINUX, 5, 0, 'low'],
];

let bad = 0;
for (const [what, name, touch, ua, touchPoints, memGB, want] of CASES) {
  const r = autoPick({ name, touch, ua, touchPoints, memGB, lowmem: false });
  const ok = r.key === want; if (!ok) bad++;
  console.log(`${ok ? '  ' : 'X '}${what.padEnd(32)} ${r.key.padEnd(7)}${ok ? '' : `(want ${want})`} tier ${r.tier}${touch ? (r.computer ? ', touch computer' : ', phone rules') : ''}`);
}
// a phone whose browser killed the game for memory stays on Low whatever its graphics
if (autoPick({ name: 'Apple GPU', touch: true, ua: IPHONE, touchPoints: 5, lowmem: true }).key !== 'low') { bad++; console.log('X lowmem phone not Low'); }
// smooth edges on Low: phones and tablets with room for them; Medium and High always
for (const [what, key, d, want] of [
  ['iPhone', 'low', { name: 'Apple GPU', touch: true }, true],
  ['Android phone, 8 GB', 'low', { name: 'ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)', touch: true, memGB: 8 }, true],
  ['Android phone, 2 GB', 'low', { name: 'ANGLE (ARM, Mali-G76, OpenGL ES 3.2)', touch: true, memGB: 2 }, false],
  ['Android phone, small graphics', 'low', { name: 'ANGLE (Qualcomm, Adreno (TM) 610, OpenGL ES 3.2)', touch: true, memGB: 4 }, false],
  ['iPhone, once out of memory', 'low', { name: 'Apple GPU', touch: true, lowmem: true }, false],
  ['iPhone, too slow last week', 'low', { name: 'Apple GPU', touch: true, aaSlowAt: Date.now() - 7 * 864e5 }, false],
  ['iPhone, too slow in the spring', 'low', { name: 'Apple GPU', touch: true, aaSlowAt: Date.now() - 90 * 864e5 }, true],
  ['computer on Low', 'low', { name: 'ANGLE (Intel, Intel(R) UHD Graphics 620, D3D11)', touch: false, memGB: 8 }, false],
  ['computer on Medium', 'medium', { name: 'ANGLE (Intel, Intel(R) UHD Graphics 620, D3D11)', touch: false, memGB: 8 }, true],
]) { const r = !!smoothEdges(key, d); if (r !== want) bad++; console.log(`${r === want ? '  ' : 'X '}${what.padEnd(32)} smooth edges ${r ? 'on' : 'off'}`); }
// graphics that crash on shadow maps get none, and no smooth edges on any setting
const PIXEL10 = 'ANGLE (Imagination Technologies, PowerVR D-Series DXT-48-1536 MC1, OpenGL ES 3.2)';
for (const [what, got, want] of [
  ['Pixel 10, shadows', shadowsSafe(PIXEL10), false],
  ['Pixel 10 on Medium, smooth edges', !!smoothEdges('medium', { name: PIXEL10, touch: true, memGB: 8 }), false],
  ['iPhone, shadows', shadowsSafe('Apple GPU'), true],
  ['Pixel 8, shadows', shadowsSafe('ANGLE (ARM, Mali-G715, OpenGL ES 3.2)'), true],
  ['ended twice last week, shadows', shadowsSafe('Apple GPU', Date.now() - 7 * 864e5), false],
  ['ended twice in the summer, shadows', shadowsSafe('Apple GPU', Date.now() - 90 * 864e5), true],
]) { if (got !== want) bad++; console.log(`${got === want ? '  ' : 'X '}${what.padEnd(36)} ${got ? 'on' : 'off'}`); }
if (bad) { console.error(`QUALITY CHECK FAILED: ${bad} pick(s) changed`); process.exit(1); }
console.log(`quality check passed (${CASES.length} devices)`);
