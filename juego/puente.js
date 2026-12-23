// Puente Grande sobre el río Caslilla: tablero a nivel, tres arcos de piedra y pretiles, y las cotas reales de la carretera en los dos puentes.
import * as THREE from 'three';

// Cotas de la calzada medidas en el LiDAR del IGN (PNOA 2025), una por punto del circuito y ya restadas de la de la plaza. El relieve de 8 m
// se hunde al cruzar los ríos (ahí mide el cauce, no el tablero) y convertía el puente en un vado de 14 m con salto.
const COTAS = [
  [184, [-50.5, -50.57, -50.64, -50.71, -50.75, -50.83, -50.88, -50.94, -50.97, -50.96, -50.95, -50.94, -50.96, -50.96, -51.02, -51.03, -51.06, -51.06, -51.07, -51.08, -51.09, -51.12, -51.08, -51.01, -51.0, -50.97, -50.94, -50.91, -50.85, -50.73, -50.61, -50.51, -50.35, -50.36, -50.32, -50.25, -50.14, -50.01, -49.82, -49.64, -49.46, -49.24, -49.0, -48.74, -48.47, -48.22, -47.96]], // Puente Grande, río Caslilla
  [794, [-51.92, -52.29, -52.58, -52.93, -53.24, -53.55, -53.84, -54.14, -54.41, -54.71, -55.01, -55.29, -55.59, -55.82, -56.06, -56.32, -56.55, -56.73, -56.89, -56.95, -57.02, -57.04, -57.06, -57.07, -57.04, -57.02, -56.94, -56.84, -56.7, -56.56, -56.38, -56.18, -55.96, -55.74, -55.49, -55.28, -55.03, -54.72, -54.48]], // puente de la calle Sancho García
];
const ENLACE = 8; // puntos en los que se pasa de una rasante a otra
export function rasanteReal(H, NC) {
  if (NC !== 891) return false; // con otro trazado estos puntos no caerían en los puentes
  for (const [k0, C] of COTAS) C.forEach((z, i) => { const t = Math.min(1, (i + 1) / ENLACE, (C.length - i) / ENLACE), w = t * t * (3 - 2 * t); H[k0 + i] += (z - H[k0 + i]) * w; });
  return true;
}

export const TRAMO = [195.5, 210]; // de estribo a estribo, en puntos del circuito
const ESTRIBO = 4.5, PILA = 3.5, LUZ = 14, CLAVE = 1.2, DENTRO = 3.9, FUERA = 4.35;
export const bajoTablero = (u) => u > TRAMO[0] + 0.4 && u < TRAMO[1] - 0.4; // aquí el terreno es el del río; en los estribos sigue el terraplén

export function crearPuente(scene, addSeg, { M, natural, piedra, labra }) {
  const a0 = TRAMO[0] * 4, a1 = TRAMO[1] * 4, r = LUZ / 2, arcos = [0, 1, 2].map((i) => a0 + ESTRIBO + r + i * (LUZ + PILA));
  const en = (f) => { const i = Math.min(M.length - 2, Math.floor(f)), t = f - i, a = M[i], b = M[i + 1], m = (k) => a[k] + (b[k] - a[k]) * t; return { x: m('x'), z: m('z'), nx: m('nx'), nz: m('nz'), h: m('h') }; };
  const pt = (m, o, y) => [m.x + m.nx * o, y, m.z + m.nz * o], suelo = (m, o) => Math.min(natural(m.x + m.nx * o, m.z + m.nz * o), m.h) - 1;
  const intra = (m, f, c, R = r) => m.h - CLAVE - r + Math.sqrt(Math.max(0, R * R - (f - c) ** 2)), lista = [];
  const caja = () => { const p = [], u = []; return { p, u, cara: (a, b, c, d, u0, u1, va, vb, vc, vd) => { p.push(...a, ...b, ...c, ...a, ...c, ...d); u.push(u0, va, u1, vb, u1, vc, u0, va, u1, vc, u0, vd); } }; };
  const S = caja(), A = caja(); // sillería y piezas labradas (albardilla, imposta y dovelas)
  const cortes = new Set(); for (let f = a0; f <= a1 + 1e-6; f += 0.5) cortes.add(+f.toFixed(3)); for (const c of arcos) for (let g = 0; g <= 24; g++) cortes.add(+(c - r * Math.cos(Math.PI * g / 24)).toFixed(3));
  const F = [...cortes].sort((x, y) => x - y);
  for (let i = 0; i < F.length - 1; i++) {
    const f = F[i], g = F[i + 1], m = en(f), n = en(g), arco = arcos.find((c) => (f + g) / 2 > c - r && (f + g) / 2 < c + r), U = f / 2.2, V = g / 2.2;
    for (const s of [1, -1]) {
      const y0 = arco ? intra(m, f, arco) : suelo(m, FUERA * s), y1 = arco ? intra(n, g, arco) : suelo(n, FUERA * s), v = (y, q) => (y - q.h) / 1.1, L = (o0, h0, o1, h1, e = 1) => A.cara(pt(m, o0 * s, m.h + h0), pt(n, o0 * s, n.h + h0), pt(n, o1 * s, n.h + h1), pt(m, o1 * s, m.h + h1), f / 2.4, g / 2.4, 0, 0, e, e);
      S.cara(pt(m, FUERA * s, y0), pt(n, FUERA * s, y1), pt(n, FUERA * s, n.h + 0.84), pt(m, FUERA * s, m.h + 0.84), U, V, v(y0, m), v(y1, n), 0.76, 0.76); // tímpano y cara de fuera del pretil
      S.cara(pt(m, DENTRO * s, m.h - 0.3), pt(n, DENTRO * s, n.h - 0.3), pt(n, DENTRO * s, n.h + 0.84), pt(m, DENTRO * s, m.h + 0.84), U, V, -0.27, -0.27, 0.76, 0.76);
      L(DENTRO - 0.05, 0.84, DENTRO - 0.05, 0.93, 0.3); L(DENTRO - 0.05, 0.93, DENTRO + 0.07, 1.0, 0.3); L(DENTRO + 0.07, 1.0, FUERA - 0.07, 1.0, 0.8); L(FUERA - 0.07, 1.0, FUERA + 0.05, 0.93, 0.3); L(FUERA + 0.05, 0.93, FUERA + 0.05, 0.84, 0.3); L(FUERA + 0.05, 0.84, FUERA, 0.84, 0.1); L(DENTRO - 0.05, 0.84, DENTRO, 0.84, 0.1); // albardilla gastada
      L(FUERA, 0.0, FUERA + 0.12, -0.04, 0.2); L(FUERA + 0.12, -0.04, FUERA + 0.12, -0.24, 0.4); L(FUERA + 0.12, -0.24, FUERA, -0.3, 0.2); // imposta a la altura del tablero
    }
    if (arco) { const y0 = intra(m, f, arco), y1 = intra(n, g, arco), l0 = Math.acos(Math.max(-1, Math.min(1, (f - arco) / r))) * r, l1 = Math.acos(Math.max(-1, Math.min(1, (g - arco) / r))) * r; S.cara(pt(m, -FUERA, y0), pt(n, -FUERA, y1), pt(n, FUERA, y1), pt(m, FUERA, y0), l0 / 2.2, l1 / 2.2, 0, 0, 8, 8); }
  }
  for (const c of arcos) {
    for (const f of [c - r, c + r]) { const m = en(f), y = intra(m, f, c), b = Math.min(suelo(m, -FUERA), suelo(m, 0), suelo(m, FUERA)); if (b < y) S.cara(pt(m, -FUERA, b), pt(m, FUERA, b), pt(m, FUERA, y), pt(m, -FUERA, y), 0, 4, b / 1.1, b / 1.1, y / 1.1, y / 1.1); } // costados de pilas y estribos
    for (let k = 0; k < 24; k++) { const a = Math.PI * k / 24, b = Math.PI * (k + 1) / 24, P = (w, q, s, o) => { const f = c - Math.cos(w) * q, m = en(f); return pt(m, o * s, m.h - CLAVE - r + Math.sin(w) * q); }; for (const s of [1, -1]) { A.cara(P(a, r, s, FUERA + 0.04), P(b, r, s, FUERA + 0.04), P(b, r + 0.62, s, FUERA + 0.04), P(a, r + 0.62, s, FUERA + 0.04), k % 2 * 0.5, k % 2 * 0.5 + 0.48, 0, 0, 1, 1); A.cara(P(a, r + 0.62, s, FUERA + 0.04), P(b, r + 0.62, s, FUERA + 0.04), P(b, r + 0.62, s, FUERA), P(a, r + 0.62, s, FUERA), 0, 0.4, 0, 0, 0.1, 0.1); A.cara(P(a, r, s, FUERA + 0.04), P(b, r, s, FUERA + 0.04), P(b, r, s, FUERA), P(a, r, s, FUERA), 0, 0.4, 0, 0, 0.1, 0.1); } } // dovelas
  }
  for (const f of [a0, a1]) { const m = en(f); for (const s of [1, -1]) { const b = suelo(m, FUERA * s); S.cara(pt(m, DENTRO * s, b), pt(m, FUERA * s, b), pt(m, FUERA * s, m.h + 0.84), pt(m, DENTRO * s, m.h + 0.84), 0, 0.2, (b - m.h) / 1.1, (b - m.h) / 1.1, 0.76, 0.76); A.cara(pt(m, (DENTRO - 0.05) * s, m.h + 0.84), pt(m, (FUERA + 0.05) * s, m.h + 0.84), pt(m, (FUERA + 0.05) * s, m.h + 0.97), pt(m, (DENTRO - 0.05) * s, m.h + 0.97), 0, 0.2, 0, 0, 0.2, 0.2); } }
  for (let i = Math.floor(a0); i < a1; i++) for (const s of [1, -1]) { const a = M[i], b = M[i + 1], p = pt(a, DENTRO * s, 0), q = pt(b, DENTRO * s, 0), cx = (a.x + b.x) / 2 + a.nx * 4.05 * s, cz = (a.z + b.z) / 2 + a.nz * 4.05 * s; addSeg([p[0], p[2], q[0], q[2], { h: a.h, baja: true, x: cx, z: cz }]); lista.push([cx, cz, s]); }
  const malla = (c, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  malla(S, piedra); malla(A, labra);
  return { lista };
}
