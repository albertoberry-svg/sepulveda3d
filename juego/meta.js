// Arco de salida y meta: truss de aluminio con la placa del rally, el escudo y los patrocinadores del pueblo, botellas hinchables, piruletas, flores y banderas que ondean.
// Modelo y rótulos: taller_blender/meta/. Va montado sobre el punto 0 del recorrido, de cara a quien llega.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';

let M0 = null; // sitio, para apartar árboles y público
export function libreMeta(x, z, m = 0) { if (!M0) return true; const dx = x - M0.x, dz = z - M0.z, a = Math.abs(dx * M0.nx + dz * M0.nz), f = -(dx * M0.tx + dz * M0.tz); // a: a lo ancho; f: hacia el que llega
  return !(a > 4 && a < 12 + m && f > -2.6 - m && f < 3.4 + m) && !(m > 1 && a < 11 && f > 0 && f < 46); } // ni nada alto delante
export async function crearMeta({ scene, CIR, H, addSeg }) {
  const u = (n) => new URL(n, import.meta.url).href, x = CIR[0], z = CIR[1], L = Math.hypot(CIR[2] - x, CIR[3] - z), tx = (CIR[2] - x) / L, tz = (CIR[3] - z) / L; M0 = { x, z, tx, tz, nx: -tz, nz: tx };
  const [g, t] = await Promise.all([leeGlb(new GLTFLoader(), u('mat/meta.glb?v=1')), new THREE.TextureLoader().loadAsync(u(MAT + 'meta.webp?v=1'))]);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = LIGERO ? 4 : 16;
  const G = new THREE.Group(), viento = { value: 0 }; G.position.set(x, H[0], z); G.rotation.y = Math.atan2(-tx, -tz); G.userData.meta = true; g.scene.updateMatrixWorld(true); // el frente (+z del modelo) mira a quien llega
  const std = (o) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0, ...o });
  const tela = std({ side: THREE.DoubleSide, roughness: 0.9 }); tela.onBeforeCompile = (s) => { s.uniforms.viento = viento; s.vertexShader = 'uniform float viento;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float palo = fract(position.x * 0.5 + 0.11), q = position.y > 9.0 ? 1.0 : 0.35, f = position.x * 3.1 + position.y * 0.8 - viento * 5.2; transformed.z += q * sin(f) * 0.13 * smoothstep(0.0, 1.0, uvVuelo(position)); transformed.y += q * cos(f * 0.8) * 0.03 * uvVuelo(position); }`); s.vertexShader = s.vertexShader.replace('void main() {', `float uvVuelo(vec3 p){ if (p.y < 9.6) return 0.5; float a = 1e3; ${[-8.22, 8.22, -5.62, 5.62].map((v) => `a = min(a, p.x >= ${v.toFixed(2)} - 0.02 ? p.x - ${v.toFixed(2)} : 1e3);`).join(' ')} return clamp(a / 1.9, 0.0, 1.0); }\nvoid main() {`); };
  const MA = { mate: std({}), lona: std({ roughness: 0.62, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.26, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }), metal: std({ roughness: 0.38, metalness: LIGERO ? 0.35 : 0.72 }), brillo: std({ roughness: 0.2, metalness: 0.02 }), hojas: std({ side: THREE.DoubleSide, roughness: 0.85 }), tela, foco: new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.7, 1.6, 1.35) }) };
  g.scene.traverse((o) => { if (!o.isMesh) return; const k = o.material.name, m = new THREE.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), MA[k] || MA.mate); m.name = 'meta_' + k; m.castShadow = k !== 'foco'; m.receiveShadow = k !== 'foco'; m.matrixAutoUpdate = true; G.add(m); });
  scene.add(G); G.updateMatrixWorld(true); G.traverse((o) => { o.matrixAutoUpdate = false; });
  const c = Math.cos(G.rotation.y), s = Math.sin(G.rotation.y), P = (a, f) => [x + a * c + f * s, z - a * s + f * c]; // choques: los dos pies y lo que los acompaña
  for (const [a0, a1, f0, f1] of [[-8.5, -5.32, -1.65, 0.35], [5.32, 8.5, -1.65, 0.35], [8.6, 11.4, -0.2, 2.6], [-11.2, -8.7, 0.3, 2.4]]) { const q = [P(a0, f0), P(a1, f0), P(a1, f1), P(a0, f1)]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; addSeg([a[0], a[1], b[0], b[1]]); } }
  return { grupo: G, paso(dt, cam) { const d = Math.hypot(cam.position.x - x, cam.position.z - z); G.visible = d < 900; if (d < 220) viento.value += dt; } };
}
