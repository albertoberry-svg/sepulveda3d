// Esquinas de casas en punta que se metían en la calzada, redondeadas (Alberto, 26-12-2026). El pueblo viene ya construido (pueblo-hecho.js): aquí se curva solo la punta,
// pared, alero y tejado, con su misma piedra y su mismo color, y lo mismo lo que choca. Va DESPUÉS de ocultas.js, que reconoce las casas por su huella.
import * as THREE from '../vendor/three.module.js';
// v: vértice de la pared en planta; a y b: un punto de cada pared; r: radio; alto: hasta dónde (m sobre el suelo del vértice)
export const ESQUINAS = [{ v: [-260.55, 100.01], a: [-249.18, 91.38], b: [-262.10, 92.13], r: 2.0 }]; // casa del km 1,3 en sentido contrario: la punta quedaba a 3,5 m del eje
const N = 12;
function prepara(E) {
  const u = (p) => { const x = p[0] - E.v[0], z = p[1] - E.v[1], l = Math.hypot(x, z); return [x / l, z / l]; }, a = u(E.a), b = u(E.b), m = [a[0] + b[0], a[1] + b[1]], lm = Math.hypot(...m), se = Math.sqrt((1 - (a[0] * b[0] + a[1] * b[1])) / 2), D = E.r / se;
  const O = [E.v[0] + m[0] / lm * D, E.v[1] + m[1] / lm * D], nor = (d) => { const n = [-d[1], d[0]], s = n[0] * m[0] + n[1] * m[1] > 0 ? -1 : 1; return [n[0] * s, n[1] * s]; }, nA = nor(a), nB = nor(b), t0 = Math.atan2(nA[1], nA[0]); let dt = Math.atan2(nB[1], nB[0]) - t0; dt = Math.atan2(Math.sin(dt), Math.cos(dt));
  const rayos = Array.from({ length: N + 1 }, (_, i) => { const t = t0 + dt * i / N; return [Math.cos(t), Math.sin(t)]; }), sg = Math.sign(dt);
  const lado = (i, x, z) => sg * (rayos[i][0] * (z - O[1]) - rayos[i][1] * (x - O[0])); // >0: hacia el otro rayo
  const f = (x, z) => { const dx = x - O[0], dz = z - O[1], d = Math.hypot(dx, dz) || 1; return [Math.max(dx * nA[0] + dz * nA[1], dx * nB[0] + dz * nB[1]) / d, dx / d, dz / d, d]; }; // cuánto se encoge hacia el centro
  return { ...E, O, nA, nB, rayos, lado, f, alcance: D + 1.2 };
}
const DAT = ESQUINAS.map(prepara);
// parte un polígono convexo por la recta que pasa por el centro: [dentro, fuera]
function parte(P, h) { const D = [], F = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ha = h(a), hb = h(b); if (ha >= -1e-5) D.push(a); if (ha <= 1e-5) F.push(a); if ((ha > 1e-5 && hb < -1e-5) || (ha < -1e-5 && hb > 1e-5)) { const t = ha / (ha - hb), q = a.map((v, k) => v + (b[k] - v) * t); D.push(q); F.push(q); } } return [D.length > 2 ? D : null, F.length > 2 ? F : null]; }
export function redondea(objetos) {
  let tocados = 0; const V = new THREE.Vector3(), I4 = new THREE.Matrix4();
  for (const E of DAT) for (const o of objetos) {
    const g = o.geometry, P = g.attributes.position; if (o.userData.suelo || !P || !P.array || P.isInterleavedBufferAttribute || g.groups.length > 1) continue; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, mw = o.matrixWorld; if (!mw.equals(I4)) o.updateWorldMatrix(true, false);
    const c = V.set(E.v[0], (bb.min.y + bb.max.y) / 2, E.v[1]).applyMatrix4(I4.copy(mw).invert()); I4.identity(); if (c.x < bb.min.x - 3 || c.x > bb.max.x + 3 || c.z < bb.min.z - 3 || c.z > bb.max.z + 3) continue;
    const nom = Object.keys(g.attributes), A = nom.map((k) => g.attributes[k]), off = []; let w = 0; nom.forEach((k, i) => { off[i] = w; w += A[i].itemSize; }); const ip = off[nom.indexOf('position')], jn = nom.indexOf('normal'), id = g.index, nt = (id ? id.count : P.count) / 3, vtx = (i) => id ? id.getX(i) : i;
    const mete = [], quita = new Set();
    for (let t = 0; t < nt; t++) {
      const q = [0, 1, 2].map((k) => vtx(t * 3 + k)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of q) { const x = P.getX(i), z = P.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      if (x0 > E.O[0] + E.alcance || x1 < E.O[0] - E.alcance || z0 > E.O[1] + E.alcance || z1 < E.O[1] - E.alcance) continue;
      const pol = q.map((i) => { const v = []; A.forEach((a) => { for (let k = 0; k < a.itemSize; k++) v.push(a.getComponent(i, k)); }); return v; }), L = (n, s) => (v) => s * E.lado(n, v[ip], v[ip + 2]);
      let [den, f1] = parte(pol, L(0, 1)); if (!den) continue; let f2; [den, f2] = parte(den, L(N, -1)); if (!den) continue;
      if (den.some((v) => { const [k, , , d] = E.f(v[ip], v[ip + 2]); return d * k > E.r + 0.9; })) continue; // de otra casa
      const tro = []; for (let i = 1; i < N && den; i++) { const [mas, menos] = parte(den, L(i, 1)); if (menos) tro.push(menos); den = mas; } if (den) tro.push(den);
      quita.add(t); for (const f of [f1, f2]) if (f) mete.push(f);
      for (const p of tro) mete.push(p.map((v) => { const r = v.slice(), [k, ux, uz] = E.f(v[ip], v[ip + 2]); r[ip] = E.O[0] + (v[ip] - E.O[0]) * k; r[ip + 2] = E.O[1] + (v[ip + 2] - E.O[1]) * k;
        if (jn >= 0) { const j = off[jn], nx = v[j], nz = v[j + 2], h = Math.hypot(nx, nz); for (const n of [E.nA, E.nB]) if (h > 0.9 && (nx * n[0] + nz * n[1]) / h > 0.97) { r[j] = ux * h; r[j + 2] = uz * h; break; } } return r; }));
    }
    if (!quita.size) continue; tocados += quita.size;
    let nv = 0; mete.forEach((p) => { nv += p.length; }); const base = P.count, idx = []; for (let t = 0; t < nt; t++) if (!quita.has(t)) idx.push(vtx(t * 3), vtx(t * 3 + 1), vtx(t * 3 + 2));
    nom.forEach((k, i) => { const a = A[i], s = a.itemSize, B = new a.array.constructor((base + nv) * s); B.set(a.array.subarray(0, base * s)); const b = new THREE.BufferAttribute(B, s, a.normalized); let n = base; for (const p of mete) for (const v of p) { for (let c = 0; c < s; c++) b.setComponent(n, c, v[off[i] + c]); n++; } g.setAttribute(k, b); });
    let n = base; for (const p of mete) { for (let i = 2; i < p.length; i++) idx.push(n, n + i - 1, n + i); n += p.length; } g.setIndex(base + nv > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  }
  return tocados;
}
// lo mismo con las paredes que chocan
export function redondeaChoque(SEG, addSeg) {
  let n = 0; for (const E of DAT) { const S = new Set(); for (const L of SEG.values()) for (const s of L) if (!s[4] && Math.min(Math.hypot(s[0] - E.O[0], s[1] - E.O[1]), Math.hypot(s[2] - E.O[0], s[3] - E.O[1])) < E.alcance + 12) S.add(s);
    const fuera = new Set(), pon = []; for (const s of S) { const p = (t) => [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t], T = [0, 1]; for (let i = 0; i <= N; i++) { const a = E.lado(i, s[0], s[1]), b = E.lado(i, s[2], s[3]); if (a * b < 0) T.push(a / (a - b)); } T.sort((a, b) => a - b); let toca = false; const tr = [];
      for (let i = 1; i < T.length; i++) { if (T[i] - T[i - 1] < 1e-6) continue; const m = p((T[i] + T[i - 1]) / 2), [k, , , d] = E.f(...m), den = E.lado(0, ...m) > 0 && E.lado(N, ...m) < 0 && d * k < E.r + 0.6 && d * k > E.r - 1.2, q = [p(T[i - 1]), p(T[i])]; if (den) { toca = true; tr.push(q.flatMap((v) => { const [e, ux, uz] = E.f(...v); const R = Math.hypot(v[0] - E.O[0], v[1] - E.O[1]) * e; return [E.O[0] + ux * R, E.O[1] + uz * R]; })); } else tr.push(q.flat()); }
      if (toca) { fuera.add(s); pon.push(...tr); } }
    if (fuera.size) { for (const [k, l] of SEG) if (l.some((s) => fuera.has(s))) SEG.set(k, l.filter((s) => !fuera.has(s))); pon.forEach((s) => addSeg(s)); n += pon.length; } }
  return n;
}
// el seto con alambrada de la curva que sube del Caslilla, un poco hacia fuera: así las barreras de agua (barreras.js) van por delante
const SETO = { k: [780.5, 791], lado: [3.1, 6.3], sale: 1.2 };
export function apartaSeto(objetos, CIR, ground) {
  const E = []; for (let k = Math.floor(SETO.k[0]); k < SETO.k[1]; k++) { const x = CIR[k * 2], z = CIR[k * 2 + 1], ex = CIR[k * 2 + 2] - x, ez = CIR[k * 2 + 3] - z, l = Math.hypot(ex, ez); E.push([x, z, ex / l, ez / l, l]); }
  const cx = E.map((e) => e[0]), cz = E.map((e) => e[1]), a0 = Math.min(...cx) - 9, a1 = Math.max(...cx) + 9, b0 = Math.min(...cz) - 9, b1 = Math.max(...cz) + 9; let n = 0;
  for (const o of objetos) { const P = o.geometry.attributes.position; if (o.userData.suelo || !P?.array || P.isInterleavedBufferAttribute) continue; const b = o.geometry.boundingBox; if (b && (b.min.x > a1 || b.max.x < a0 || b.min.z > b1 || b.max.z < b0)) continue;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (x < a0 || x > a1 || z < b0 || z > b1) continue; for (const [ax, az, tx, tz, l] of E) { const t = (x - ax) * tx + (z - az) * tz, d = -(x - ax) * tz + (z - az) * tx; if (t < 0 || t > l || d < SETO.lado[0] || d > SETO.lado[1]) continue; const g0 = ground(x, z), y = P.getY(i); if (y > g0 + 2.2) break; const x1 = x - tz * SETO.sale, z1 = z + tx * SETO.sale; P.setXYZ(i, x1, y + ground(x1, z1) - g0, z1); n++; break; } } }
  return n;
}
