// Manto de arena, dunas o pedregal que tapa la carretera cuando el quad elige ese terreno (Alberto, 23-12-2026).
// La forma (ondas, roderas, montones de las orillas y piedras) sale de mantoEn() y piedraEn(), en firme.js: la misma cuenta mueve las ruedas y levanta esta malla.
import * as THREE from 'three';
import { MANTO, mantoEn, piedraEn, CELDA } from './firme.js?v=6';
const COLS = [-3.7, -3.52, -3.3, -3.05, -2.75, -2.3, -1.8, -1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35, 1.8, 2.3, 2.75, 3.05, 3.3, 3.52, 3.7];
const TROZOS = 24, NUM = { '': 0, arena: 1, duna: 2, pedregal: 3 };
export function crearManto(scene, rm, CIR, NC, H, RW, basto = false) { // rm: la malla lisa de la calzada; basto: menos detalle (móvil y niveles bajos)
  let L = null; const grupo = new THREE.Group(); grupo.visible = false; scene.add(grupo); let trozos = [], piedras = [];
  function lineas() { // orillas y metros recorridos en cada punto del eje: los mismos de la calzada lisa
    if (L) return L; const n = NC + 1, a = new Float32Array(n * 3), b = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = i % NC, p = (i + NC - 1) % NC, q = (i + 1) % NC, tx = CIR[q * 2] - CIR[p * 2], tz = CIR[q * 2 + 1] - CIR[p * 2 + 1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, y = H[k] + 0.07; a.set([CIR[k * 2] - nx * RW, y, CIR[k * 2 + 1] - nz * RW], i * 3); b.set([CIR[k * 2] + nx * RW, y, CIR[k * 2 + 1] + nz * RW], i * 3); if (i) s[i] = s[i - 1] + Math.hypot(CIR[k * 2] - CIR[(i - 1) * 2], CIR[k * 2 + 1] - CIR[(i - 1) * 2 + 1]); }
    return (L = { a, b, s, n }); }
  const punto = (i, t, X, o, d) => { const { a, b } = L; for (let c = 0; c < 3; c++) { const p = a[i * 3 + c] + (a[i * 3 + 3 + c] - a[i * 3 + c]) * t, q = b[i * 3 + c] + (b[i * 3 + 3 + c] - b[i * 3 + c]) * t; o[d + c] = p + (q - p) * X; } };
  function levanta() {
    const { s } = lineas(), paso = basto ? 0.9 : 0.5, cols = basto ? COLS.filter((_, i) => i % 2 === 0) : COLS, nc = cols.length, filas = [];
    for (let i = 0; i < NC; i++) { const m = Math.max(1, Math.round((s[i + 1] - s[i]) / paso)); for (let k = 0; k < m; k++) filas.push([i, k / m]); } filas.push([NC - 1, 1]);
    const nf = filas.length, pos = new Float32Array(nf * nc * 3), uv = new Float32Array(nf * nc * 2), man = new Float32Array(nf * nc * 3), ix = new Uint32Array((nf - 1) * (nc - 1) * 6); let q = 0;
    filas.forEach(([i, t], f) => { const S = s[i] + (s[i + 1] - s[i]) * t; for (let c = 0; c < nc; c++) { const v = f * nc + c, X = 0.5 + cols[c] / (2 * RW), m = mantoEn(S, cols[c]); punto(i, t, X, pos, v * 3); pos[v * 3 + 1] += m.h + m.d; uv[v * 2] = X; uv[v * 2 + 1] = S / 7; man[v * 3] = m.c; man[v * 3 + 1] = m.h + m.d * 0.10; man[v * 3 + 2] = m.s; if (f < nf - 1 && c < nc - 1) { ix.set([v, v + nc, v + 1, v + 1, v + nc, v + nc + 1], q); q += 6; } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('man', new THREE.BufferAttribute(man, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals();
    const porFila = (nc - 1) * 6, box = new THREE.Box3(), p = new THREE.Vector3();
    for (let k = 0; k < TROZOS; k++) { const f0 = Math.floor((nf - 1) * k / TROZOS), f1 = Math.floor((nf - 1) * (k + 1) / TROZOS), h = new THREE.BufferGeometry(); for (const n of ['position', 'uv', 'man', 'normal']) h.setAttribute(n, g.attributes[n]); h.setIndex(g.index); h.setDrawRange(f0 * porFila, (f1 - f0) * porFila);
      box.makeEmpty(); for (let v = f0 * nc; v < (f1 + 1) * nc; v++) box.expandByPoint(p.fromArray(pos, v * 3)); h.boundingBox = box.clone(); h.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(h, rm.material); o.receiveShadow = true; grupo.add(o); trozos.push(o); }
  }
  // tres formas de piedra: canto rodado, piedra partida y laja
  const forma = (n, tos, sem) => { const g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position, M = new Map(); let s = sem; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < p.count; i++) { const k = [0, 1, 2].map((c) => p.array[i * 3 + c].toFixed(2)).join(); if (!M.has(k)) M.set(k, 1 - tos * 0.55 + r() * tos); const e = M.get(k); p.setXYZ(i, p.getX(i) * e, Math.max(-0.5, Math.min(1 - tos * 0.25, p.getY(i) * e)), p.getZ(i) * e); } g.computeVertexNormals(); return g; };
  const TONOS = [0x9a9183, 0xb09f84, 0x7d766c, 0xc0b198, 0x6b645b, 0xa58466, 0x8d8a86, 0xb8a27c, 0x82694f];
  function siembra() { // cada piedra que se ve es la que pisan las ruedas; la gravilla menuda solo acompaña
    const { s } = lineas(), tot = s[NC], lis = Array.from({ length: TROZOS * 3 }, () => []), men = Array.from({ length: TROZOS }, () => []), o = new Float32Array(3); let i = 0; const T = (S) => Math.min(TROZOS - 1, Math.floor(S / tot * TROZOS)), en = (S, L) => { while (i < NC - 1 && s[i + 1] < S) i++; while (i > 0 && s[i] > S) i--; punto(i, (S - s[i]) / (s[i + 1] - s[i]), 0.5 + L / (2 * RW), o, 0); };
    for (let a = 0; a * CELDA[0] < tot; a++) for (let b = 0; b < CELDA[2]; b++) { const e = piedraEn(a, b); if (!e || e.S >= tot - 0.5) continue; const { S, L, r, q } = e, al = e.a, sa = e.s; en(S, L); lis[T(S) * 3 + Math.floor(q * 613) % 3].push([o[0], o[1] + mantoEn(S, L).h, o[2], r, q, al, sa]);
      if (!basto) for (let k = 0, n = q > 0.45 ? 4 : 2; k < n; k++) { const u = (q * 71.3 + k * 0.381) % 1, v = (q * 37.7 + k * 0.617) % 1, S2 = Math.min(tot - 0.6, S + (u - 0.5) * 0.9), L2 = L + (v - 0.5) * 0.8; if (Math.abs(L2) > 3.4 || S2 < 0.3) continue; en(S2, L2); men[T(S2)].push([o[0], o[1] + mantoEn(S2, L2).h, o[2], 0.012 + 0.020 * ((u * 7.7) % 1), (u + v) % 1, 0.55, sa]); } }
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, flatShading: true }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(), A = new THREE.Color(0xc09a66), G = [forma(basto ? 0 : 1, 0.26, 7), forma(0, 0.55, 91), forma(basto ? 0 : 1, 0.42, 333), new THREE.OctahedronGeometry(1, 0)];
    const pon = (l, g, som) => { if (!l.length) return; const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, y, z, r, q, al, sa], k) => { const t = al < 0.45 ? 0.16 : 0.55; E.set((q * 7.1 % 1 - 0.5) * t, q * 97, (q * 13.3 % 1 - 0.5) * t); m.setMatrixAt(k, M.compose(P.set(x, y - r * al * 0.12, z), Q.setFromEuler(E), Z.set(r * 1.12, r * al * 1.12, r * (0.78 + (q * 31 % 1) * 0.44)))); m.setColorAt(k, C.set(TONOS[Math.floor(q * 997) % 9]).multiplyScalar(0.72 + (q * 53 % 1) * 0.5).lerp(A, 0.30 * sa)); }); m.receiveShadow = true; m.castShadow = som; m.computeBoundingSphere(); grupo.add(m); piedras.push(m); };
    lis.forEach((l, k) => pon(l, G[k % 3], !basto)); men.forEach((l) => pon(l, G[3], false));
  }
  const quita = () => { trozos.forEach((o) => { grupo.remove(o); o.geometry.dispose(); }); piedras.forEach((o) => { grupo.remove(o); o.dispose(); }); new Set(piedras.map((o) => o.geometry)).forEach((g) => g.dispose()); piedras[0]?.material.dispose(); trozos = []; piedras = []; };
  return { grupo, get t() { return MANTO.t; }, pon(t) { t = NUM[t] ? t : ''; if (t === MANTO.t) return; quita(); MANTO.t = t; MANTO.u.value = NUM[t]; if (t) { levanta(); if (t === 'pedregal') siembra(); } grupo.visible = !!t; rm.visible = !t; } };
}
