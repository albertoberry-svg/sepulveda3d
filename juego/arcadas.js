// El edificio de los soportales, esquina de la plaza con Sancho García (Alberto, 26-12-2026), modelado en Blender (taller_blender/arcadas/) y sacado a la línea del vecino de abajo:
// antes la fachada quedaba 3 m metida. Sustituye al de manzana.js: `despeja` lo recorta del pueblo ya construido. Si no carga, se queda el dibujado.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
import { vacia } from './reloj.js?v=2';
export const ESQUINA = [144.55, -0.5, 18.1]; // Sancho García baja hacia +z; San Bartolomé sube hacia +x
const CAJAS = [[144.4, 157.86, 18.0, 27.86, -4, 17], [145.2, 158.3, 17.0, 28.3, 9.75, 17]].map(([x0, x1, z0, z1, y0, y1]) => [(p) => p[0] - x0, (p) => x1 - p[0], (p) => p[2] - z0, (p) => z1 - p[2], (p) => p[1] - y0, (p) => y1 - p[1]]);
// delante de la fachada norte había peldaños, sillares sueltos y zócalos del edificio de antes: fuera hasta ras de la calle, que ahí sube
for (const [x0, x1, a, b] of [[144.4, 149.5, -0.36, 0], [149.5, 151.2, -0.36, 0.72], [151.2, 157.86, 0.86, 0.133]]) CAJAS.push([(p) => p[0] - x0, (p) => x1 - p[0], (p) => p[2] - 16.9, (p) => 18.0 - p[2], (p) => p[1] - a - b * (p[0] - x0), (p) => 17 - p[1]]);
export const despeja = (objetos) => vacia(objetos, { PL: CAJAS, R: 17, cx: [151, 22.8], aqui: (x, z) => [x, z], lejos: 1e9, acera: -99 });
export function choque(SEG, addSeg) { // la fachada nueva y la terraza de piedra, en vez de los soportales de antes
  const den = (x, z) => x > 144.7 && x < 157.75 && z > 16.9 && z < 27.8, fuera = new Set(); for (const L of SEG.values()) for (const s of L) if (den(s[0], s[1]) && den(s[2], s[3])) fuera.add(s);
  for (const [k, l] of SEG) if (l.some((s) => fuera.has(s))) SEG.set(k, l.filter((s) => !fuera.has(s)));
  const P = [[144.56, 28.7], [144.4, 27.8], [144.36, 18.0], [144.85, 17.9], [144.85, 16.5], [149.1, 16.5], [150.7, 16.8], [152.6, 17.0], [155.1, 16.85], [157.3, 16.85], [157.8, 18.2]]; for (let i = 1; i < P.length; i++) addSeg([...P[i - 1], ...P[i]]); return fuera.size;
}
export async function crearArcadas(scene, fino) {
  const u = (n) => new URL(n, import.meta.url).href, T = new THREE.TextureLoader(), m = LIGERO || fino >= 26 ? '' : '_m', foto = (k) => T.loadAsync(u(`${MAT}arcadas_${k}${m}.webp?v=1`)), [g, ac, an, bc, bn] = await Promise.all([leeGlb(new GLTFLoader(), u(`mat/arcadas${m}.glb?v=1`)), foto('ac'), foto('an'), foto('bc'), foto('bn')]);
  for (const t of [ac, an, bc, bn]) { t.flipY = false; t.anisotropy = LIGERO ? 4 : 8; } ac.colorSpace = bc.colorSpace = THREE.SRGBColorSpace;
  const G = new THREE.Group(); G.name = 'arcadas'; G.position.set(...ESQUINA); G.rotation.y = -Math.PI / 2; g.scene.updateMatrixWorld(true);
  const M = { piedra_a: { map: ac, normalMap: an, roughness: 0.93, emissive: '#ffe2b8', emissiveMap: ac, emissiveIntensity: 0.06 }, vidrio_a: { map: ac, roughness: 0.14, metalness: 0.1, envMapIntensity: 1.1 }, piedra_b: { map: bc, normalMap: bn, roughness: 0.95, envMapIntensity: 0.9, emissive: '#ffe2b8', emissiveMap: bc, emissiveIntensity: 0.05 }, metal_b: { map: bc, roughness: 0.5, metalness: 0.05 } };
  const L = []; g.scene.traverse((o) => { if (o.isMesh) L.push(o); }); for (const o of L) { const k = o.material.name, h = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...(M[k] || M.piedra_b) })); h.name = 'arcadas-' + k; h.castShadow = k !== 'vidrio_a'; h.receiveShadow = true; G.add(h); }
  scene.add(G); return G;
}
