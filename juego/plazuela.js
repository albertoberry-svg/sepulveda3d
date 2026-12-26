// Plazuela de la fuente (Alberto, 26-12-2026): fuente, casa del escudo con su costado a Sancho García, casa de al lado y casa blanca del bar Fidelia, modeladas en Blender (taller_blender/plazuela/).
// `despeja` quita del pueblo ya construido lo que sustituye. Si algo no carga, se queda lo dibujado.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
import { vacia } from './reloj.js?v=2';
import { llanoFuente, entre, BORDE, IZQ } from './suelo-plaza.js?v=2';
export const FACHADAS = { escudo: [[137.36, 23.78], [122.54, 22.82]], lado: [[137.06, 36.2], [137.36, 23.78]], alta: [[122.54, 22.82], [115.14, 22.32]], blanca: [[123.44, 20.42], [125.24, 11.52]], fidelia: [[125.24, 11.52], [115.84, 10.12]] };
const PIVOTES = [[135.3, 19.3], [134.75, 17.4], [133.0, 15.85], [131.25, 14.2], [129.5, 12.8], [127.5, 12.15]]; // los de piedra, junto al bordillo
// un cono naranja delante de cada pivote, en la calzada, pegado al bordillo (Alberto, 26-12-2026)
export const conos = () => { const L = BORDE.map(([z, x]) => [x, z]); return PIVOTES.map(([x, z]) => { let m = 1e9, q = null; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], ex = L[i][0] - a, ez = L[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(a + ex * t - x, b + ez * t - z); if (d < m) { m = d; q = [a + ex * t, b + ez * t]; } } const k = (m + 0.42) / (m || 1); return [x + (q[0] - x) * k, z + (q[1] - z) * k]; }); };
export const punto = ([P, Q], s, o = 0) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), a = (Q[0] - P[0]) / l, b = (Q[1] - P[1]) / l; return [P[0] + a * s - b * o, P[1] + b * s + a * o]; }; // s: metros de izquierda a derecha según se mira; o: hacia la calle
export const mirada = ([P, Q]) => Math.atan2(-(Q[1] - P[1]), Q[0] - P[0]); // giro para que +z mire a la calle
const altura = (x, z) => llanoFuente(x, z) + 0.16 + 0.03 * Math.max(0, Math.min(1, (16 - z) / 3));
const losa = ([P, Q], s0, s1, dentro, delante, y0, y1) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), a = (Q[0] - P[0]) / l, b = (Q[1] - P[1]) / l, s = (p) => (p[0] - P[0]) * a + (p[2] - P[1]) * b, o = (p) => -(p[0] - P[0]) * b + (p[2] - P[1]) * a; return [(p) => s(p) - s0, (p) => s1 - s(p), (p) => o(p) + dentro, (p) => delante - o(p), (p) => p[1] - y0, (p) => y1 - p[1]]; };
const F = FACHADAS, cubo = (x0, x1, z0, z1, y0, y1) => [(p) => p[0] - x0, (p) => x1 - p[0], (p) => p[2] - z0, (p) => z1 - p[2], (p) => p[1] - y0, (p) => y1 - p[1]];
const CAJAS = [losa(F.escudo, -0.35, 15.0, 13.2, 0.9, -4, 9.5), losa(F.alta, 0, 7.42, 1.65, 0.8, -4, 6.4), losa(F.blanca, -0.2, 9.9, 0.7, 1.25, -4, 14), losa(F.fidelia, -1.2, 9.47, 0.7, 1.25, -4, 14), cubo(126.8, 131.5, 12.6, 17.4, -4, 5), cubo(130.2, 136.6, 12, 21, -4, 1.2)];
export const despeja = (objetos) => vacia(objetos, { PL: CAJAS, R: 15, cx: [126.5, 23], aqui: (x, z) => [x, z], lejos: 1e9, acera: -99 });
// Bordillo de piedra siguiendo el canto del empedrado: piezas de un metro con su junta
function bordillo(y, ground) {
  const L = BORDE.slice(1, 10).map(([z, x]) => [x, z]); L[8] = [136.5, 23.75]; const D = []; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 0.5)); for (let j = 0; j < n; j++) D.push([a + (c - a) * j / n, b + (d - b) * j / n]); } D.push(L[8]);
  const P = [], K = [], I = [], C = new THREE.Color(), N = D.map((p, i) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(D.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); // hacia la calzada
  for (let i = 0; i + 1 < D.length; i++) { const t = 0.74 + 0.16 * Math.abs(Math.sin(Math.floor(i / 2) * 12.9)), v0 = P.length / 3; for (const [q, m, s] of [[D[i], N[i], i % 2 ? 0 : 0.012], [D[i + 1], N[i + 1], i % 2 ? 0.012 : 0]]) { const x = q[0], z = q[1], ty = m[0], tz = -m[1], h = Math.max(y(x - m[0] * 0.12, z - m[1] * 0.12), ground(x + m[0] * 0.1, z + m[1] * 0.1) + 0.10) + 0.035; for (const [o, b, k] of [[-0.14, -0.05, 0.8], [-0.13, 0, 1], [0.10, 0, 1], [0.13, -0.025, 1.05], [0.145, -0.45, 0.72]]) { P.push(x + m[0] * o, h + b, z + m[1] * o); C.set('#cdb892').multiplyScalar(t * k * (s ? 0.88 : 1)); K.push(C.r, C.g, C.b); } } for (let j = 0; j < 4; j++) { const a = v0 + j, b = v0 + j + 5; I.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); o.name = 'plazuela-bordillo'; o.position.copy(SUELO.position); o.receiveShadow = true; return o;
}
let SUELO = null; // junto a la calzada el terreno va a nivel de la carretera: el empedrado, siempre por encima
export const piso = (ground) => (x, z) => Math.max(altura(x, z), Math.max(ground(x, z), x > 131 ? Math.max(ground(x + 1, z), ground(x - 1, z), ground(x, z + 1), ground(x, z - 1)) - 0.01 : -9) + (x > 131.5 && z > 17.5 ? 0.13 : 0.09));
export function choque(SEG, addSeg, ground) {
  if (SUELO && ground) { const y = piso(ground), p = SUELO.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x - 129.14, z - 15) > 2.3 && !SUELO.userData.canto[i]) p.setY(i, y(x, z)); } p.needsUpdate = true; SUELO.geometry.computeVertexNormals(); SUELO.parent.add(bordillo(y, ground)); }
  const den = (x, z) => (x > 115.2 && x < 137.9 && z > 21.6 && z < 36.1) || (x > 126.8 && x < 136.6 && z > 12 && z < 21) || (x > 116 && x < 126.6 && z > 10.4 && z < 20.4), sobra = new Set(); for (const L of SEG.values()) for (const s of L) if (den(s[0], s[1]) && den(s[2], s[3])) sobra.add(s);
  for (const [k, l] of SEG) if (l.some((s) => sobra.has(s))) SEG.set(k, l.filter((s) => !sobra.has(s)));
  const tira = (L) => { for (let i = 1; i < L.length; i++) addSeg([...L[i - 1], ...L[i]]); }, rueda = (x, z, r, n) => { const L = []; for (let i = 0; i <= n; i++) L.push([x + r * Math.cos(i / n * 2 * Math.PI), z + r * Math.sin(i / n * 2 * Math.PI)]); tira(L); };
  tira([F.lado[0], F.lado[1], F.escudo[1], F.alta[1]]); tira([F.blanca[0], F.blanca[1], F.fidelia[1]]); rueda(129.14, 15, 1.5, 10); for (const [x, z] of PIVOTES) rueda(x, z, 0.3, 5);
  return sobra.size;
}
// Empedrado: una malla sobre el pavimento de antes, desde el bordillo hasta las casas; alrededor de la fuente se hunde para que asome la rejilla.
async function empedrado(u) {
  const T = new THREE.TextureLoader(), [c, n] = await Promise.all([T.loadAsync(u(MAT + 'canto.webp?v=1')), T.loadAsync(u(MAT + 'canto_n.webp?v=1'))]); for (const t of [c, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LIGERO ? 4 : 8; } c.colorSpace = THREE.SRGBColorSpace;
  const P = [], U = [], I = [], B = [], nx = LIGERO ? 26 : 52, nz = LIGERO ? 28 : 56; for (let j = 0; j <= nz; j++) { const z = 10.73 + j / nz * 13.1, a = entre(IZQ, z), b = entre(BORDE, z); for (let i = 0; i <= nx; i++) { const x = a + (b - a) * i / nx, f = Math.hypot(x - 129.14, z - 15), canto = i === nx || j === 0 ? 0.30 : 0; B.push(canto > 0); P.push(x, altura(x, z) - canto - 0.10 * Math.max(0, Math.min(1, (2.09 - f) / 0.12)), z); U.push(x / 3, -z / 3); if (i < nx && j < nz) { const k = j * (nx + 1) + i; I.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughness: 0.82, envMapIntensity: 0.8 })); o.name = 'plazuela-suelo'; o.userData.canto = B; SUELO = o; o.receiveShadow = true; return o;
}
export async function crearPlazuela(scene, fino) {
  const u = (n) => new URL(n, import.meta.url).href, C = new THREE.TextureLoader(), m = LIGERO || fino >= 26 ? '' : '_m', foto = (k) => C.loadAsync(u(`${MAT}plazuela_${k}${m}.webp?v=1`)), [g, ac, an, bc, bn] = await Promise.all([leeGlb(new GLTFLoader(), u(`mat/plazuela${m}.glb?v=1`)), foto('ac'), foto('an'), foto('bc'), foto('bn')]);
  for (const t of [ac, an, bc, bn]) { t.flipY = false; t.anisotropy = LIGERO ? 4 : 8; } ac.colorSpace = bc.colorSpace = THREE.SRGBColorSpace;
  const G = new THREE.Group(); G.name = 'plazuela'; G.position.set(130, 0, 18); g.scene.updateMatrixWorld(true);
  const M = { piedra_a: { map: ac, normalMap: an, roughness: 0.93, emissive: '#ffe2b8', emissiveMap: ac, emissiveIntensity: 0.05 }, vidrio_a: { map: ac, roughness: 0.14, metalness: 0.1, envMapIntensity: 1.1 }, piedra_b: { map: bc, normalMap: bn, roughness: 0.95, envMapIntensity: 0.9, emissive: '#ffe2b8', emissiveMap: bc, emissiveIntensity: 0.05 }, metal_b: { map: bc, roughness: 0.5, metalness: 0.05 } };
  const L = []; g.scene.traverse((o) => { if (o.isMesh) L.push(o); }); for (const o of L) { const k = o.material.name, h = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...(M[k] || M.piedra_b) })); h.name = 'plazuela-' + k; h.castShadow = k !== 'vidrio_a'; h.receiveShadow = true; G.add(h); }
  const s = await empedrado(u); s.position.set(-130, 0, -18); G.add(s); scene.add(G); return G;
}
