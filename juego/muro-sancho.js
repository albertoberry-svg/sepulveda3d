// El pretil de Sancho García, junto al aparcamiento de Correos (captura de Alberto, 26-12-2026): nace casi a ras de calle en la esquina de la casa, corre a nivel mientras la calzada baja,
// remata en un pilar, hace el escalón y sigue más bajo con la pendiente. Mampostería a la vista y albardilla ancha de caliza, gastada y con líquenes.
import * as THREE from 'three';
import { mamposteria } from './muro-segovia.js?v=7';

const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function caliza(W) { // color y relieve de la albardilla
  const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = W; c.height = b.height = W / 2; const H = W / 2, g = c.getContext('2d'), q = b.getContext('2d'), r = azar(911), e = W / 1024;
  g.fillStyle = '#aba290'; g.fillRect(0, 0, W, H); q.fillStyle = '#808080'; q.fillRect(0, 0, W, H);
  const man = (z, x, y, R, col, al) => { for (const a of [-W, 0, W]) for (const o of [-H, 0, H]) { const X = x + a, Y = y + o; if (X < -R || X > W + R || Y < -R || Y > H + R) continue; const d = z.createRadialGradient(X, Y, 0, X, Y, R); d.addColorStop(0, `rgba(${col},${al})`); d.addColorStop(1, `rgba(${col},0)`); z.fillStyle = d; z.fillRect(X - R, Y - R, 2 * R, 2 * R); } };
  for (let i = 0; i < 170; i++) { const x = r() * W, y = r() * H, R = (14 + r() * 80) * e; man(g, x, y, R, ['196,188,170', '122,114,99', '150,141,124', '92,88,79', '176,160,134'][i % 5], 0.14 + r() * 0.30); if (i % 2) man(q, x, y, R, i % 4 > 1 ? '170,170,170' : '70,70,70', 0.35); }
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, R = (3 + r() * 11) * e; man(g, x, y, R, ['214,211,196', '176,150,72', '70,70,64'][i % 3], 0.30 + r() * 0.35); } // líquenes
  for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, R = (0.8 + r() * 2.6) * e; g.fillStyle = `rgba(58,52,44,${0.15 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, R * 1.3, R, r() * 3, 0, 7); g.fill(); q.fillStyle = `rgba(20,20,20,${0.3 + r() * 0.5})`; q.beginPath(); q.ellipse(x, y, R * 1.4, R * 1.1, 0, 0, 7); q.fill(); }
  const T = (z, s) => { const t = new THREE.CanvasTexture(z); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; }; return [T(c, true), T(b)];
}

// S: secciones del borde de la calzada, de arriba (la casa) abajo (la entrada): { x, z, nx, nz (hacia el aparcamiento), h (calzada), b (base) }
export function crearMuroSancho({ scene, S, cine, LIGERO }) {
  if (S.length < 6) return null; const D = 0.07, G = 0.225, r = azar(53); // D: separación del eje del muro al que tenía; G: medio grueso
  const P = []; let s = 0; S.forEach((q, i) => { if (i) s += Math.hypot(q.x - S[i - 1].x, q.z - S[i - 1].z); P.push({ ...q, s }); }); const L = s;
  const en = (d) => { let i = 1; while (i < P.length - 1 && P[i].s < d) i++; const a = P[i - 1], b = P[i], t = Math.max(0, Math.min(1, (d - a.s) / (b.s - a.s))), m = (k) => a[k] + (b[k] - a[k]) * t, l = Math.hypot(m('nx'), m('nz')); return { x: m('x'), z: m('z'), nx: m('nx') / l, nz: m('nz') / l, h: m('h'), b: m('b') }; };
  const ESC = 8.1, NIV = P[0].h + 0.40, bajo = (d) => en(d).h + 0.66 - 0.05 * Math.max(0, 1 - (d - ESC) / 2), arriba = (d) => NIV - 0.012 * d; // coronación de cada tramo
  const mk = () => ({ p: [], u: [], c: [] }), M = mk(), A = mk(), K = new THREE.Color(); const quad = (o, V, uv, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { o.p.push(...V[i]); o.u.push(...uv[i]); K.set(Array.isArray(k) ? k[i] : k); o.c.push(K.r, K.g, K.b); } };
  const pt = (d, o, y) => { const q = en(d); return [q.x + q.nx * (D + o), y, q.z + q.nz * (D + o)]; };
  const PIE = '#8f8a72', CLA = '#d8cbb2', SOM = '#a2967f';
  const paño = (d0, d1, alto, g = G, col = CLA) => { const n = Math.max(1, Math.round((d1 - d0) / 0.5)); for (let i = 0; i < n; i++) { const a = d0 + (d1 - d0) * i / n, b = d0 + (d1 - d0) * (i + 1) / n; for (const l of [-1, 1]) { const o = l * g, ha = l < 0 ? en(a).h - 0.12 : en(a).b, hb = l < 0 ? en(b).h - 0.12 : en(b).b, ta = alto(a) - 0.19, tb = alto(b) - 0.19, ma = ha + (ta - ha) * 0.45, mb = hb + (tb - hb) * 0.45, u = (v) => v / 3.6, w = (y) => y / 1.8;
        for (const [p0, p1, q0, q1, k0, k1] of [[ha, ma, hb, mb, PIE, col], [ma, ta, mb, tb, col, SOM]]) { const V = [pt(a, o, p0), pt(b, o, q0), pt(b, o, q1), pt(a, o, p1)], U = [[u(a), w(p0)], [u(b), w(q0)], [u(b), w(q1)], [u(a), w(p1)]], C = [k0, k0, k1, k1]; l < 0 ? quad(M, [V[1], V[0], V[3], V[2]], [U[1], U[0], U[3], U[2]], [C[1], C[0], C[3], C[2]]) : quad(M, V, U, C); } } }
    for (const [d, l] of [[d0, -1], [d1, 1]]) { const q = en(d), t = alto(d) - 0.19, b = Math.min(q.b, q.h - 0.12), V = [pt(d, -g, b), pt(d, g, b), pt(d, g, t), pt(d, -g, t)], U = [[0, b / 1.8], [g / 1.8, b / 1.8], [g / 1.8, t / 1.8], [0, t / 1.8]]; quad(M, l > 0 ? V : [V[1], V[0], V[3], V[2]], U, [PIE, PIE, col, col]); } };
  // losas de la albardilla: perfil con bocel por debajo, cantos comidos y cada una asentada a su manera
  const PF = [[-G + 0.005, -0.205], [-0.285, -0.135], [-0.292, -0.045], [-0.262, -0.004], [-0.09, 0.006], [0.09, 0.006], [0.262, -0.004], [0.292, -0.045], [0.285, -0.135], [G - 0.005, -0.205]];
  const losas = (d0, d1, alto, vu0 = 0, vu1 = 0) => { let d = d0 - vu0; const fin = d1 + vu1; while (d < fin - 0.05) { let e = d + 1.15 + r() * 0.75; if (fin - e < 0.7) e = fin; const n = Math.max(2, Math.round((e - d) / 0.24)), dy = (r() - 0.5) * 0.016, dl = (r() - 0.5) * 0.014, inc = (r() - 0.5) * 0.02, tono = ['#e6dfd0', '#d9d1c0', '#eee6d6', '#cfc7b7'][Math.floor(r() * 4)], u0 = r(), F = [];
      for (let i = 0; i <= n; i++) { const a = d + 0.006 + (e - d - 0.012) * i / n, ex = i === 0 || i === n ? 0.010 : 0; F.push(PF.map(([o, y], j) => { const k = j > 1 && j < 8 ? 0.007 : 0.003, q = Math.max(0, Math.min(L, a)), p = en(q), v = pt(q, o * (1 - ex * 1.5) + dl + (r() - 0.5) * k, alto(q) + y - (y > -0.05 ? ex : 0) + dy + inc * o * 2 + (r() - 0.5) * k); const f = a - q; if (f) { v[0] += p.nz * f * SG; v[2] += -p.nx * f * SG; } return v; })); }
      let v = 0; const vv = PF.map((p, j) => { if (j) v += Math.hypot(p[0] - PF[j - 1][0], p[1] - PF[j - 1][1]); return v / 0.9; });
      for (let i = 0; i < n; i++) for (let j = 0; j < PF.length - 1; j++) { const x = (k) => u0 + (d + (e - d) * k / n) / 1.8, k = j < 1 || j > 7 ? '#8b8271' : tono; quad(A, [F[i][j], F[i][j + 1], F[i + 1][j + 1], F[i + 1][j]], [[x(i), vv[j]], [x(i), vv[j + 1]], [x(i + 1), vv[j + 1]], [x(i + 1), vv[j]]], k); }
      for (const [f, l] of [[F[0], 1], [F[n], 0]]) for (let j = 0; j < 4; j++) { const V = [f[j], f[9 - j], f[8 - j], f[j + 1]], U = V.map((_, i) => [u0 + PF[[j, 9 - j, 8 - j, j + 1][i]][0] / 1.8, PF[[j, 9 - j, 8 - j, j + 1][i]][1] / 0.9]); quad(A, l ? V : [V[1], V[0], V[3], V[2]], l ? U : [U[1], U[0], U[3], U[2]], tono); }
      d = e; } };
  const SG = (() => { const a = P[0], b = P[1], dx = b.x - a.x, dz = b.z - a.z; return dx * a.nz - dz * a.nx > 0 ? 1 : -1; })(); // sentido de la marcha del muro respecto a su normal
  paño(0, ESC - 0.62, arriba); paño(ESC - 0.62, ESC, arriba, 0.25, '#d9cfba'); paño(ESC, L, bajo); losas(0, ESC, arriba, 0.02, 0.05); losas(ESC + 0.05, L, bajo, 0, 0.04);
  { const q = pt(0, -0.10, 0), p = en(0), t = [p.nz * SG, -p.nx * SG], x = q[0] - t[0] * 0.30, z = q[2] - t[1] * 0.30, y = p.h - 0.1, R = [[0.175, 0], [0.18, 0.30], [0.165, 0.50], [0.12, 0.60], [0.05, 0.64], [0, 0.645]], N = 14; // el guardacantón de la esquina
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) { const f = (j, h) => { const a = j / N * 6.2832, w = 1 + 0.06 * Math.sin(a * 3 + 1); return [x + Math.cos(a) * R[h][0] * w, y + R[h][1], z + Math.sin(a) * R[h][0] * w]; }; quad(A, [f(k + 1, i), f(k, i), f(k, i + 1), f(k + 1, i + 1)], [[(k + 1) / N * 0.6, R[i][1]], [k / N * 0.6, R[i][1]], [k / N * 0.6, R[i + 1][1]], [(k + 1) / N * 0.6, R[i + 1][1]]], i < 1 ? '#a39b88' : '#d3cbba'); } }
  const [m0, b0] = mamposteria(LIGERO ? 512 : 1024, LIGERO ? 256 : 512), [m1, b1] = caliza(LIGERO ? 256 : 1024);
  const malla = (o, map, bumpMap, e, nombre) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.computeVertexNormals(); const mt = cine ? new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: e, vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 }) : new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mt); m.name = nombre; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); return m; };
  return { obra: malla(M, m0, b0, 1.6, 'muro_sancho'), losas: malla(A, m1, b1, 1.2, 'muro_sancho_albardilla') };
}
