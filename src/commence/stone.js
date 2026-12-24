// What stays of your Commencement: a small stone set in the paving of the Main Quad where its two long walks cross, with your
// year and your name. For this browser only (progress.js lays it once you have walked). One draw, one small picture.
import * as THREE from 'three';
import { fogify } from '../env.js';
import { lieFlat } from '../terrain.js';
import { PLAQUE } from './plan.js';

let mesh = null;
export function lay(g, year, name) {
  if (mesh) return; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 302; const e = cv.getContext('2d'), font = (getComputedStyle(document.documentElement).getPropertyValue('--font') || 'Georgia').trim();
  e.fillStyle = '#6f6a63'; e.fillRect(0, 0, 512, 302); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { e.fillStyle = ['rgba(255,250,240,.16)', 'rgba(20,20,26,.2)', 'rgba(190,140,110,.16)'][i % 3]; e.fillRect(rnd() * 512, rnd() * 302, 1 + rnd() * 3, 1 + rnd() * 2.4); }
  e.fillStyle = 'rgba(20,18,16,.6)'; e.fillRect(0, 0, 512, 7); e.fillRect(0, 295, 512, 7); e.fillRect(0, 0, 7, 302); e.fillRect(505, 0, 7, 302); e.strokeStyle = '#e0b061'; e.lineWidth = 4; e.strokeRect(22, 22, 468, 258);
  const cut = (t, y, px, sp = 0) => { let q = px; if ('letterSpacing' in e) e.letterSpacing = sp + 'px'; do { e.font = `600 ${q}px ${font}`; q -= 2; } while (e.measureText(t).width > 430 && q > 14); e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillStyle = 'rgba(16,14,12,.75)'; e.fillText(t, 256 + sp / 2 + 2, y + 3); e.fillStyle = '#f0c878'; e.fillText(t, 256 + sp / 2, y); };
  cut('CLASS OF', 78, 40, 8); cut(String(year), 152, 104, 4); cut(name || 'walked here', 236, 44);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // (it lies on the paving as drawn, a finger's height above it; read by someone who comes up the Quad towards Foellinger)
  const y = g.surface && g.surface.stand ? g.surface.stand(PLAQUE.x, PLAQUE.z, 0, 1) : 0, geo = new THREE.PlaneGeometry(PLAQUE.w, PLAQUE.d, 2, 2).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(PLAQUE.x, y + 0.012, PLAQUE.z);
  mesh = new THREE.Mesh(geo, lieFlat(fogify(new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1 })))); mesh.receiveShadow = true; mesh.name = 'class-stone'; mesh.renderOrder = 2; g.scene.add(mesh);
}
