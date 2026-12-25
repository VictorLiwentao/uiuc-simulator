// Weather: presets and live Champaign conditions (Open-Meteo), blended smoothly into the sky, fog, wet and
// snowy surfaces, rain and snow particles around the camera, lightning, and sound.
import * as THREE from 'three';
import { U } from './env.js';
import { LAT0, LON0 } from './config.js';
import { first, FIRST } from './firstlight.js';

// cover: cloud cover 0..1 · rain / snow: falling, 0..1 · fog: fog density multiplier · wind 0..1
// storm: lightning · wet / ground: surfaces wet / snow lying (these change slowly)
export const PRESETS = {
  fair:   { label: 'Fair',   cover: 0.35, rain: 0,   snow: 0,   fog: 1,   wind: 0.2,  storm: 0, wet: 0,   ground: 0 },
  clear:  { label: 'Clear',  cover: 0.04, rain: 0,   snow: 0,   fog: 0.8, wind: 0.1,  storm: 0, wet: 0,   ground: 0 },
  cloudy: { label: 'Cloudy', cover: 0.85, rain: 0,   snow: 0,   fog: 1.6, wind: 0.35, storm: 0, wet: 0,   ground: 0 },
  rain:   { label: 'Rain',   cover: 0.95, rain: 0.7, snow: 0,   fog: 3,   wind: 0.4,  storm: 0, wet: 1,   ground: 0 },
  storm:  { label: 'Storm',  cover: 1,    rain: 1,   snow: 0,   fog: 4,   wind: 0.9,  storm: 1, wet: 1,   ground: 0 },
  snow:   { label: 'Snow',   cover: 0.9,  rain: 0,   snow: 0.75, fog: 4,  wind: 0.35, storm: 0, wet: 0,   ground: 1 },
  fog:    { label: 'Fog',    cover: 0.85, rain: 0,   snow: 0,   fog: 22,  wind: 0.05, storm: 0, wet: 0.35, ground: 0 },
};
export const MODES = [['live', 'Live'], ['fair', 'Fair'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['storm', 'Storm'], ['snow', 'Snow'], ['fog', 'Fog']];

// WMO weather codes (Open-Meteo): [label, rain, snow, fog multiplier, storm]
const WMO = {
  0: ['Clear', 0, 0], 1: ['Mostly clear', 0, 0], 2: ['Partly cloudy', 0, 0], 3: ['Overcast', 0, 0],
  45: ['Fog', 0, 0, 18], 48: ['Freezing fog', 0, 0, 18],
  51: ['Light drizzle', 0.25, 0], 53: ['Drizzle', 0.35, 0], 55: ['Heavy drizzle', 0.45, 0], 56: ['Freezing drizzle', 0.3, 0], 57: ['Freezing drizzle', 0.45, 0],
  61: ['Light rain', 0.45, 0], 63: ['Rain', 0.7, 0], 65: ['Heavy rain', 1, 0], 66: ['Freezing rain', 0.5, 0], 67: ['Freezing rain', 0.8, 0],
  71: ['Light snow', 0, 0.4], 73: ['Snow', 0, 0.7], 75: ['Heavy snow', 0, 1], 77: ['Snow grains', 0, 0.3],
  80: ['Rain showers', 0.5, 0], 81: ['Rain showers', 0.75, 0], 82: ['Heavy showers', 1, 0], 85: ['Snow showers', 0, 0.6], 86: ['Heavy snow showers', 0, 1],
  95: ['Thunderstorm', 0.9, 0, 0, 1], 96: ['Thunderstorm, hail', 1, 0, 0, 1], 99: ['Thunderstorm, hail', 1, 0, 0, 1],
};
export const SKIES = new Set(Object.values(WMO).map((w) => w[0]));   // (what live weather can be called)
const LIVE_URL = `https://api.open-meteo.com/v1/forecast?latitude=${LAT0.toFixed(3)}&longitude=${LON0.toFixed(3)}` +
  '&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation,snow_depth' +
  '&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago';

export function mapLive(c) {
  const w = WMO[c.weather_code] || ['Unknown', 0, 0];
  const rain = w[1] || 0, snow = w[2] || 0, storm = w[4] || 0;
  let fog = w[3] || (rain ? 2 + rain * 2 : snow ? 3 + snow * 3 : 1);
  let cover = (c.cloud_cover ?? 40) / 100;
  if (rain || snow) cover = Math.max(cover, 0.88); if (w[3]) cover = Math.max(cover, 0.7);
  const wind = Math.min(1, (c.wind_speed_10m || 0) / 28);
  const ground = (c.snow_depth || 0) > 0.01 || snow > 0 ? 1 : 0;
  const wet = rain > 0 ? 1 : (c.precipitation || 0) > 0 ? 0.6 : 0;
  // wind_direction is where the wind comes FROM, degrees clockwise from north; +x east, +z south
  const from = (c.wind_direction_10m || 0) * Math.PI / 180;
  return {
    params: { label: w[0], cover, rain, snow, fog, wind, storm, wet, ground },
    dir: [-Math.sin(from), Math.cos(from)],
    text: `${w[0]} · ${Math.round(c.temperature_2m)}°F`,
    temp: c.temperature_2m, // °F (crowds and squirrels read it)
  };
}

// ---------------------------------------------------------------- rain and snow around the camera
const PRECIP_VS = `
attribute vec4 aSeed;
uniform float uTime, uSpeed, uLen, uAmt; uniform vec3 uBox; uniform vec2 uWindV;
varying float vA; varying vec2 vUv;
void main() {
  float sp = uSpeed * (0.85 + 0.3 * aSeed.w);
  float y = fract(aSeed.y - uTime * sp / uBox.y) * uBox.y;
  vec3 p = vec3(aSeed.x * uBox.x, max(cameraPosition.y - uBox.y * 0.45, 0.0) + y, aSeed.z * uBox.z);
  p.xz += uWindV * (uTime + aSeed.y * 13.0) * 0.9;
#ifdef SNOW
  p.x += sin(uTime * 1.3 + aSeed.w * 40.0) * 0.45; p.z += cos(uTime * 1.1 + aSeed.x * 30.0) * 0.45;
#endif
  p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz + uBox.xz * 0.5, uBox.xz) - uBox.xz * 0.5;
  float dist = length(cameraPosition - p);
  vA = (1.0 - smoothstep(uBox.x * 0.28, uBox.x * 0.5, dist)) * smoothstep(0.4, 1.5, dist);
  vUv = position.xy;
#ifdef SNOW
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float size = (0.05 + 0.05 * aSeed.w) * max(1.0, dist * 0.05);
  mv.xy += vec2(position.x, position.y - 0.5) * size;
  gl_Position = projectionMatrix * mv;
#else
  vec3 dir = normalize(vec3(uWindV.x, -sp, uWindV.y));
  vec3 side = normalize(cross(dir, normalize(cameraPosition - p)));
  float w = max(0.006, dist * 0.0017);
  vec3 wp = p + dir * (position.y * uLen) + side * position.x * w;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
#endif
}`;
const PRECIP_FS = `
uniform vec3 uCol; uniform float uAlpha;
varying float vA; varying vec2 vUv;
void main() {
#ifdef SNOW
  float d = length(vec2(vUv.x, vUv.y - 0.5)) * 2.0;
  float a = smoothstep(1.0, 0.35, d);
#else
  float a = (1.0 - abs(vUv.x) * 2.0) * smoothstep(0.0, 0.3, vUv.y);
#endif
  gl_FragColor = vec4(uCol, a * vA * uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function precipMesh(count, snow) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const seed = new Float32Array(count * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    defines: snow ? { SNOW: '' } : {},
    uniforms: { uTime: U.uTime, uSpeed: { value: snow ? 1.3 : 9 }, uLen: { value: 0.9 }, uAmt: { value: 0 },
      uBox: { value: new THREE.Vector3(snow ? 44 : 52, snow ? 24 : 30, snow ? 44 : 52) }, uWindV: { value: new THREE.Vector2() },
      uCol: { value: new THREE.Color() }, uAlpha: { value: snow ? 0.95 : 0.32 } },
    vertexShader: PRECIP_VS, fragmentShader: PRECIP_FS, transparent: true, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false;
  mesh.name = snow ? 'snowfall' : 'rainfall'; mesh.userData.max = count;
  return mesh;
}

export class Weather {
  constructor(game) {
    this.g = game;
    const q = game.quality.key;
    this.rainMesh = precipMesh(q === 'low' ? 3000 : q === 'medium' ? 6000 : 10000, false);
    this.snowMesh = precipMesh(q === 'low' ? 2000 : q === 'medium' ? 4000 : 6500, true);
    game.scene.add(this.rainMesh, this.snowMesh);
    this.cur = { ...PRESETS.fair }; this.target = { ...PRESETS.fair };
    this.windDir = new THREE.Vector2(0.8, 0.6);
    this.live = null; this.liveT = 0; this.liveText = '';
    this.flash = 0; this.bolt = 6; this.audioT = 0;
    const url = new URLSearchParams(location.search).get('wx');
    this.soft = 0;   // (s it goes on changing slowly for: firstlight.js)
    if (first.on) this.set(FIRST.sky, true, false); else this.set(url || localStorage.getItem('uiuc.weather') || 'live', true, !url);
  }

  set(mode, instant = false, persist = true) {
    if (mode !== 'live' && !PRESETS[mode]) mode = 'fair';
    this.mode = mode; if (persist) localStorage.setItem('uiuc.weather', mode);
    if (mode === 'live') { this.liveT = 0; if (this.given) this.target = { ...this.given }; else if (this.live) this.target = { ...this.live.params }; }
    else { this.target = { ...PRESETS[mode] }; this.liveText = ''; }
    if (instant) this.cur = { ...this.target };
  }

  // the sky of a friends' room (social/room.js): what its host has, live weather included; null: your own again. Never saved
  follow(s) {
    if (!s) { this.given = null; return; } const p = { label: s.label, ...s.params }; if (this.mode !== s.mode) { this.given = null; this.set(s.mode, false, false); }
    this.given = p; this.target = { ...p }; if (s.mode === 'live' && s.label) this.liveText = s.label + (s.temp === null ? '' : ` · ${s.temp}°F`);
  }

  async fetchLive() {
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(LIVE_URL, { signal: ctl.signal }); clearTimeout(to);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const news = !this.live;
      this.live = mapLive(j.current);
      if (this.mode !== 'live') return;
      if (this.given) return;
      this.target = { ...this.live.params }; this.liveText = this.live.text;
      this.windDir.set(...this.live.dir);
      if (news && this.g.hud) this.g.hud.toast('Champaign right now', this.soft > 0 ? `${this.live.text}. From here on, the campus keeps Champaign's real time and weather. Settings can change that.` : this.live.text, this.soft > 0 ? 7000 : undefined, { ambient: true });
    } catch (e) {
      if (this.given) return;
      this.liveText = 'live weather unavailable';
      if (this.g.hud && !this.warned) { this.warned = true; this.g.hud.toast('Live weather', 'Could not reach the weather service. Showing fair weather.', undefined, { ambient: true }); }
      this.target = { ...PRESETS.fair };
    }
  }

  label() {
    if (this.mode === 'live') return this.liveText || 'checking the sky…';
    return this.mode === 'fair' ? '' : PRESETS[this.mode].label.toLowerCase();
  }

  update(dt) {
    const g = this.g, C = this.cur, T = this.target;
    if (this.mode === 'live') { this.liveT -= dt; if (this.liveT <= 0) { this.liveT = 600; this.fetchLive(); } }
    // sky, falling things and fog follow in a few seconds; wet and lying snow build and fade slowly
    if (this.soft > 0) this.soft -= dt;
    const k = 1 - Math.exp(-dt / (this.soft > 0 ? 14 : 3));
    for (const p of ['cover', 'rain', 'snow', 'fog', 'wind', 'storm']) C[p] += (T[p] - C[p]) * k;
    const toward = (p, up, down) => { const d = T[p] - C[p]; C[p] += Math.sign(d) * Math.min(Math.abs(d), dt * (d > 0 ? up : down)); };
    toward('wet', 1 / 12, 1 / 45); toward('ground', 1 / 20, 1 / 60);

    // lightning
    if (C.storm > 0.5) {
      this.bolt -= dt;
      if (this.bolt <= 0) {
        this.bolt = 6 + Math.random() * 16; this.flash = 1; this.flicker = 0.12 + Math.random() * 0.1;
        const near = Math.random(); setTimeout(() => g.activities && g.activities.audio.thunder(near), 400 + (1 - near) * 2600);
      }
    }
    if (this.flicker > 0) { this.flicker -= dt; if (this.flicker <= 0) this.flash = Math.max(this.flash, 0.7); }
    this.flash *= Math.exp(-dt * 7);

    g.env.wx.cover = C.cover; g.env.wx.fog = C.fog; g.env.wx.snow = C.ground; g.env.wx.flash = this.flash;
    U.uSnow.value = C.ground; U.uWet.value = C.wet * (1 - C.ground);
    const ws = 0.6 + C.wind * 2.2; U.uWind.value.set(this.windDir.x * ws, this.windDir.y * ws);

    // particles: colour from the sky, count from intensity
    const sky = U.uHorizon.value, lum = sky.r * 0.3 + sky.g * 0.55 + sky.b * 0.15;
    const set = (mesh, amt, col, wind) => {
      mesh.visible = amt > 0.01; if (!mesh.visible) return;
      mesh.geometry.instanceCount = Math.round(mesh.userData.max * Math.min(1, amt));
      const u = mesh.material.uniforms; u.uCol.value.copy(col); u.uWindV.value.copy(this.windDir).multiplyScalar(wind);
    };
    set(this.rainMesh, C.rain, new THREE.Color(0.55, 0.6, 0.66).multiplyScalar(0.25 + 1.6 * lum).addScalar(this.flash * 0.6), 0.5 + C.wind * 3);
    set(this.snowMesh, C.snow, new THREE.Color(0.95, 0.96, 1).multiplyScalar(0.35 + 1.4 * lum).addScalar(this.flash * 0.5), 0.3 + C.wind * 2);

    // sound, a few times a second
    this.audioT -= dt;
    const A = g.activities && g.activities.audio;
    if (A && A.ctx && this.audioT <= 0) {
      this.audioT = 0.25;
      A.rain(g.state === 'title' ? C.rain * 0.4 : C.rain);
      A.windBase = Math.max(0, C.wind - 0.25) * 0.8;
      if (!g.activities.windOn) A.wind(0);
    }
  }
}
