// Aficionados sentados en la peña de Los Arcos viendo pasar el rally (Alberto, 26-12-2026). La gente se modela en taller_blender/rocas_gente/.
import * as THREE from 'three';
import { LIGERO } from './ligero.js?v=2';
import { cuadrilla } from './fiesta.js?v=16';
const A = [0.395, -0.918], N = [-0.918, -0.395], EN = (t, d) => [135.2 + A[0] * t - N[0] * d, 100.2 + A[1] * t - N[1] * d], CARA = Math.atan2(N[0], N[1]); // t a lo largo de la calle, d hacia dentro de la peña
// [modelo, t, d, altura del asiento, giro, ritmo, qué lleva, piedra debajo]
const GENTE = [['anima', -4.25, 1.50, -5.52, -0.30, 5.2, '', 1], ['cerveza', -3.42, 1.72, -5.40, 0.12, 0.7, 'caña', 1], ['saluda', -0.55, 1.42, -4.78, -0.22, 4.6, '', 1], ['palmas', 0.78, 1.02, -5.69, -0.10, 7.5, '', 0], ['graba', 1.50, 1.02, -5.67, 0.16, 0.6, 'movil', 0], ['mira', 2.28, 1.42, -4.20, 0.10, 0.55, '', 1], ['senala', 3.05, 1.48, -4.32, -0.32, 0.9, '', 1], ['atras', 3.80, 1.50, -5.30, 0.05, 0.6, '', 1]];

export async function crearAficionados({ scene }) {
  const G = new THREE.Group(); G.name = 'aficionados'; scene.add(G); const p = [], c = [], C = new THREE.Color(), az = (i, k) => { const s = Math.sin(i * 57.3 + k * 131.7) * 43758.5453; return s - Math.floor(s); };
  GENTE.forEach(([, t, d, y, , , , piedra], i) => { if (!piedra) return; // la repisa: una laja metida en la peña
    const g = new THREE.BoxGeometry(0.92, 0.46, 0.92, 4, 2, 4), q = g.attributes.position, [x, z] = EN(t, d + 0.10), co = Math.cos(CARA + (az(i, 1) - 0.5) * 0.3), se = Math.sin(CARA + (az(i, 1) - 0.5) * 0.3), V = [];
    for (let k = 0; k < q.count; k++) { let a = q.getX(k), b = q.getY(k), e = q.getZ(k); const m = Math.round(a * 50) * 7 + Math.round(b * 50) * 31 + Math.round(e * 50) * 113 + i * 997, r = 1 - 0.20 * Math.max(0, Math.hypot(a, e) - 0.46) / 0.19 - (b < 0 ? 0.22 : 0); a = a * r + (az(m, 2) - 0.5) * 0.10; e = e * r + (az(m, 3) - 0.5) * 0.10; b += (az(m, 4) - 0.5) * (b > 0.1 ? 0.035 : 0.12) - (b > 0.1 && Math.hypot(a, e) > 0.42 ? 0.06 : 0); V.push([x + a * co + e * se, y - 0.235 + b, z + e * co - a * se]); }
    for (let k = 0; k < g.index.count; k += 3) { const w = 0.80 + az(k, i) * 0.34; C.set(['#b89a70', '#a98c66', '#c2a67c', '#9c8668'][Math.floor(az(k, i + 9) * 4)]).multiplyScalar(w); for (let j = 0; j < 3; j++) { p.push(...V[g.index.getX(k + j)]); c.push(C.r, C.g, C.b); } } g.dispose(); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const lajas = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 })); lajas.castShadow = lajas.receiveShadow = true; G.add(lajas);
  const S = GENTE.map(([k, t, d, y, giro, vel, lleva]) => [k, ...EN(t, d), CARA + giro, vel, lleva]);
  const gente = await cuadrilla(G, S, (x, z, k, manos) => GENTE.find((q) => q[0] === k)[3] - manos[k][0][6][2] + 0.10, [...N, 99], { cual: 'rocas', quietos: true }), [cx, cz] = EN(0, 1);
  return { G, mira(x, z) { const d = Math.hypot(x - cx, z - cz); G.visible = d < (LIGERO ? 90 : 150); gente.castShadow = d < 40; } };
}
