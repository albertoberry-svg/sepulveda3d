// Juan, el señor del pueblo que lo graba todo, arriba de la escalerilla de La Violeta con su cámara al hombro (homenaje de Alberto, 26-12-2026). Modelo: taller_blender/juan/.
// Sigue al coche con el cuerpo: gira de cintura para arriba y las piernas acompañan un poco. En la primera vuelta el copiloto avisa: «¡Sonríe, que nos está grabando Juan!».
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
import { T } from './cine.js?v=17';
export const SITIO = [110.93, -10.33, 100.39], FRENTE = Math.atan2(0.777, -0.63), K = 698; // en el rellano (medido en violeta.glb), al lado de la puerta y contra la pared clara; hacia la calle, y punto del circuito
export async function crearJuan(scene) {
  const u = (n) => new URL(n, import.meta.url).href, tx = (n) => new THREE.TextureLoader().loadAsync(u(n)), [g, t, n] = await Promise.all([leeGlb(new GLTFLoader(), u('mat/juan.glb?v=1')), tx(MAT + 'juan.webp?v=1'), LIGERO ? null : tx('mat/juan_n.webp?v=1')]);
  t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, n]) if (q) { q.flipY = false; q.anisotropy = 8; }
  const giro = { value: 0 }, G = new THREE.Group(); G.name = 'juan'; G.position.set(...SITIO); G.rotation.y = FRENTE; G.scale.setScalar(1.03);
  const tuerce = (m, clave) => { m.onBeforeCompile = (s) => { s.uniforms.T = T; s.uniforms.giro = giro; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform float T, giro; vec3 tuerce(vec3 p, float y) { float w = smoothstep(0.35, 1.05, y), a = giro * mix(0.12, 1.0, w) + w * (0.012 * sin(T * 1.3) + 0.006 * sin(T * 2.9)), c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = tuerce(objectNormal, position.y);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tuerce(transformed, position.y); transformed.y += 0.004 * sin(T * 1.7) * smoothstep(0.9, 1.3, position.y);'); }; m.customProgramCacheKey = () => 'juan' + clave; return m; };
  const std = (o) => new THREE.MeshStandardMaterial({ map: t, normalMap: n, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.20, ...o }), MA = { persona: tuerce(std({ roughness: 0.78, envMapIntensity: 0.85 }), 'p'), camara: tuerce(std({ roughness: 0.42, envMapIntensity: 1.0 }), 'c'), luces: tuerce(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.9, 1.8, 1.7) }), 'l') }, sombra = tuerce(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 's'), M = [];
  g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const k = Object.keys(MA).find((q) => o.name.startsWith(q) || o.parent?.name.startsWith(q)), m = new THREE.Mesh(o.geometry, MA[k] || MA.persona); m.applyMatrix4(o.matrixWorld); m.name = 'juan_' + k; m.receiveShadow = k !== 'luces'; m.customDepthMaterial = sombra; m.frustumCulled = false; if (k !== 'luces') M.push(m); G.add(m); });
  scene.add(G); G.updateMatrixWorld(true); let b = 0;
  return { G, mira(cam, x, z, dt) { const d = Math.hypot(cam.x - SITIO[0], cam.z - SITIO[2]); G.visible = d < (LIGERO ? 90 : 150); if (!G.visible) return; for (const m of M) m.castShadow = d < 40;
    let a = Math.hypot(x - SITIO[0], z - SITIO[2]) < 75 ? Math.atan2(x - SITIO[0], z - SITIO[2]) - FRENTE : 0; a -= Math.round(a / 6.28319) * 6.28319; a = Math.max(-1.15, Math.min(1.15, a)); b += (a - b) * Math.min(1, dt * 5); giro.value = b; } };
}
