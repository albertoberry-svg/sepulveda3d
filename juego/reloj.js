// El edificio del reloj de la plaza (antigua cárcel), modelado en Blender con la foto de Alberto (26-12-2026, taller_blender/reloj/): fachada, escudo, reloj, torreones, espadaña, galería y ala de las tiendas.
// Sustituye al dibujado de fachadas.js: `despeja` recorta del pueblo ya construido lo que había en su sitio. Va DESPUÉS de ocultas.js, que reconoce las casas por su huella. Las agujas dan la hora del jugador.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
export const SITIO = { x: 50.253, y: -0.10, z: -13.928, giro: 1.1029 }; // esquina izquierda de la fachada; x hacia la derecha, z hacia la plaza
const C = Math.cos(SITIO.giro), S = Math.sin(SITIO.giro);
export const aqui = (x, z) => { const a = x - SITIO.x, b = z - SITIO.z; return [a * C - b * S, a * S + b * C]; }, alli = (x, z) => [SITIO.x + x * C + z * S, SITIO.z - x * S + z * C];
// cajas que se vacían: origen, giro, x, z (hacia la plaza) y altura
const CAJAS = [{ g: 0, x: [-0.25, 11.35], z: [-2.35, 1.5], y: [-3, 22] }, { g: 0, x: [-0.6, 11.35], z: [-4.7, -2.35], y: [8.6, 22] }, { g: 0.2967, x: [-10.72, 0.3], z: [-1.45, 1.1], y: [-3, 22] }, { g: 0.2967, x: [-6.9, 0.3], z: [-3.3, -1.45], y: [9.3, 15.6] }, { g: 0, x: [11.2, 12.4], z: [-1.6, 1.7], y: [3.7, 6.9] }];
const PLANOS = CAJAS.map((c) => { const a = Math.cos(c.g), b = Math.sin(c.g), X = (x, z) => x * a + z * b, Z = (x, z) => -x * b + z * a; // el ala se va hacia atrás al alejarse
  return [(p) => X(p[0], p[2]) - c.x[0], (p) => c.x[1] - X(p[0], p[2]), (p) => Z(p[0], p[2]) - c.z[0], (p) => c.z[1] - Z(p[0], p[2]), (p) => p[1] - c.y[0], (p) => c.y[1] - p[1]]; });
function parte(P, h) { const D = [], F = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ha = h(a), hb = h(b); if (ha >= 0) D.push(a); if (ha <= 0) F.push(a); if (ha * hb < 0) { const t = ha / (ha - hb), q = a.map((v, k) => v + (b[k] - v) * t); D.push(q); F.push(q); } } return [D.length > 2 ? D : null, F.length > 2 ? F : null]; }
export const despeja = (objetos) => vacia(objetos, { PL: PLANOS, R: 18, cx: alli(1, -1), aqui, lejos: 12, acera: 0.45 });
// quita de las mallas del pueblo lo que cae dentro de unas cajas (PL: seis planos por caja, en las coordenadas que da `aqui`); lo usa también bar.js
export function vacia(objetos, { PL, R, cx, aqui, lejos, acera }) {
  let tocados = 0;
  for (const o of objetos) {
    const g = o.geometry, P = g.attributes.position; if (o.userData.suelo || !P?.array || P.isInterleavedBufferAttribute || g.groups.length > 1) continue; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (bb.min.x > cx[0] + R || bb.max.x < cx[0] - R || bb.min.z > cx[1] + R || bb.max.z < cx[1] - R) continue;
    const nom = Object.keys(g.attributes), A = nom.map((k) => g.attributes[k]), id = g.index, nt = (id ? id.count : P.count) / 3, vtx = (i) => id ? id.getX(i) : i, mete = [], quita = new Set();
    for (let t = 0; t < nt; t++) {
      const q = [vtx(t * 3), vtx(t * 3 + 1), vtx(t * 3 + 2)]; if (Math.min(...q.map((i) => Math.hypot(P.getX(i) - cx[0], P.getZ(i) - cx[1]))) > R + 14) continue;
      const v = q.map((i) => { const [a, b] = aqui(P.getX(i), P.getZ(i)); return [a, P.getY(i), b]; }); if (Math.min(v[0][0], v[1][0], v[2][0]) > lejos || Math.max(v[0][0], v[1][0], v[2][0]) < -lejos) continue;
      const e = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], f = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]], ny = e[2] * f[0] - e[0] * f[2], l = Math.hypot(e[1] * f[2] - e[2] * f[1], ny, e[0] * f[1] - e[1] * f[0]);
      if (l && Math.abs(ny) / l > 0.75 && Math.max(v[0][1], v[1][1], v[2][1]) < acera) continue; // acera
      let pol = [[...v[0], 1, 0, 0], [...v[1], 0, 1, 0], [...v[2], 0, 0, 1]], toca = false, libres = [pol];
      for (const H of PL) { const sig = []; for (const p of libres) { let d = p; const F = []; for (const h of H) { if (!d) break; const [a, b] = parte(d, h); if (b) F.push(b); d = a; } if (d) { toca = true; sig.push(...F); } else sig.push(p); } libres = sig; }
      if (!toca) continue; quita.add(t);
      for (const p of libres) mete.push(p.map((w) => A.map((a) => { const r = []; for (let k = 0; k < a.itemSize; k++) r.push(w[3] * a.getComponent(q[0], k) + w[4] * a.getComponent(q[1], k) + w[5] * a.getComponent(q[2], k)); return r; })));
    }
    if (!quita.size) continue; tocados += quita.size; const base = P.count, nv = mete.reduce((n, p) => n + p.length, 0), idx = []; for (let t = 0; t < nt; t++) if (!quita.has(t)) idx.push(vtx(t * 3), vtx(t * 3 + 1), vtx(t * 3 + 2));
    nom.forEach((k, i) => { const a = A[i], s = a.itemSize, B = new a.array.constructor((base + nv) * s); B.set(a.array.subarray(0, base * s)); const b = new THREE.BufferAttribute(B, s, a.normalized); let n = base; for (const p of mete) for (const v of p) { for (let c = 0; c < s; c++) b.setComponent(n, c, v[i][c]); n++; } g.setAttribute(k, b); });
    let n = base; for (const p of mete) { for (let i = 2; i < p.length; i++) idx.push(n, n + i - 1, n + i); n += p.length; } g.setIndex(base + nv > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  }
  return tocados;
}
// lo que choca: el poyo, los escalones y el zócalo, en vez de la línea de la fachada antigua
export function choque(SEG, addSeg) {
  const dentro = (x, z) => { const [a, b] = aqui(x, z); return a > -1.2 && a < 11.3 && b > -1.2 && b < 1.4; }, fuera = new Set(); for (const L of SEG.values()) for (const s of L) if (dentro(s[0], s[1]) && dentro(s[2], s[3])) fuera.add(s);
  for (const [k, l] of SEG) if (l.some((s) => fuera.has(s))) SEG.set(k, l.filter((s) => !fuera.has(s)));
  const L = [[-1.6, -0.75], [-1.1, 0.0], [-1.1, 0.5], [4.6, 0.5], [4.6, 0.78], [7.35, 0.78], [7.2, 0.32], [10.5, 0.3], [11.6, -0.5], [12.1, -2.2]].map((p) => alli(...p)); for (let i = 1; i < L.length; i++) addSeg([...L[i - 1], ...L[i]]); return fuera.size;
}
export async function crearReloj(scene, fino) {
  const u = (n) => new URL(n, import.meta.url).href, T = new THREE.TextureLoader(), m = LIGERO || fino >= 26 ? '' : '_m', foto = (k) => T.loadAsync(u(`${MAT}reloj_${k}${m}.webp?v=1`)), [g, ac, an, bc, bn] = await Promise.all([leeGlb(new GLTFLoader(), u(`mat/reloj${m}.glb?v=1`)), foto('ac'), foto('an'), foto('bc'), foto('bn')]);
  for (const t of [ac, an, bc, bn]) { t.flipY = false; t.anisotropy = LIGERO ? 4 : 8; } ac.colorSpace = bc.colorSpace = THREE.SRGBColorSpace;
  const G = new THREE.Group(), ag = {}; G.name = 'reloj'; G.position.set(SITIO.x, SITIO.y, SITIO.z); G.rotation.y = SITIO.giro; g.scene.updateMatrixWorld(true);
  const M = { piedra_a: { map: ac, normalMap: an, roughness: 0.93, envMapIntensity: 1, emissive: '#ffe2b8', emissiveMap: ac, emissiveIntensity: 0.07 }, vidrio_a: { map: ac, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.1 }, piedra_b: { map: bc, normalMap: bn, roughness: 0.95, envMapIntensity: 0.9, emissive: '#ffe2b8', emissiveMap: bc, emissiveIntensity: 0.05 }, metal_b: { map: bc, roughness: 0.5, metalness: 0.05, envMapIntensity: 1 } };
  const sueltas = []; g.scene.traverse((o) => { if (o.isMesh) sueltas.push(o); });
  for (const o of sueltas) { const k = o.material.name, a = /aguja_([hm])/.exec(o.name + ' ' + (o.parent?.name || '')), h = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial(M[k] ? { side: THREE.DoubleSide, ...M[k] } : { color: '#0d0d0f', roughness: 0.5 })); h.name = 'reloj-' + k; o.getWorldPosition(h.position); h.castShadow = !a && k !== 'vidrio_a'; h.receiveShadow = true; if (a) ag[a[1]] = h; G.add(h); }
  const hora = () => { const d = new Date(), q = d.getMinutes() + d.getSeconds() / 60; if (ag.m) ag.m.rotation.z = -q * Math.PI / 30; if (ag.h) ag.h.rotation.z = -(d.getHours() % 12 + q / 60) * Math.PI / 6; }; hora(); setInterval(hora, 15000);
  scene.add(G); return G;
}
