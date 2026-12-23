// El pavimento de la plaza de España: adoquín oscuro en la calzada y el centro, losas lisas de piedra de Sepúlveda en bandas y aceras,
// y empedrado de canto alrededor de la fuente y delante de la casa de los arcos. Trazado con la ortofoto y las fotos de Alberto.
import * as THREE from './vendor/three.module.js';
import { crearOficio } from './oficio.js?v=3';
import { crearTajo } from './tajo.js?v=2';
import { crearSuelos } from './suelos.js?v=2';
import { vigila } from './economia.js?v=1';

const CERO = [[0, 0], [0, 0], [0, 0], [0, 0]];
const LL = [-3.7489, 41.2971];
// contornos en metros (este, norte) desde el origen del módulo
const CENTRO = [[11.5, 28.3], [37.5, 16.8], [34, 7], [8, 18]];
export const BASE = [[2.4, 33.2], [13.8, 31.2], [21.3, 30.3], [27.1, 29.5], [27.9, 31.8], [38.1, 28.8], [44.8, 26.7], [43.9, 23.5], [45.6, 21.2], [43.7, 15.7], [51.3, 13.2], [60.2, 10.1], [65.7, 8.8], [70.3, 7.8], [79.2, 6.5], [79.5, 14.2], [84.8, 14.4], [84, 5], [83.2, -2.9], [92.2, -2], [103.2, -1.6], [103.5, -11.8], [91.9, -12.2], [91.4, -21.5], [83.6, -21.5], [83.6, -17.3], [74.6, -17], [69.1, -16.6], [69.2, -14], [70.9, -5], [61.5, -3.6], [54.8, -2.5], [41.2, 3.1], [37.5, 5.3], [34.2, -2.4], [37.6, -9.8], [29.5, -6], [22.8, -2.3], [17.2, 5], [13.3, 7.7], [8.1, 9.7], [9.4, 13.6], [5.3, 14.5], [0.4, 15.2], [-0.9, 13.3], [-4.2, 18.6], [-2.6, 20.1], [0.6, 29.5], [-1.7, 30.9], [-4.3, 33.6], [-3.9, 36.7], [-6.2, 44.2], [2.4, 44.6]];
const LOSAS = [
  { ang: -0.415, P: [[11.5, 28.3], [37.5, 16.8], [34, 7], [37.3, 5.9], [40.8, 15.7], [43.6, 15.7], [44.6, 18.6], [39.2, 20.7], [13.6, 31.9], [13.8, 31.2], [2.4, 33.2], [2.4, 44.6], [-6.2, 44.2], [-3.9, 36.7], [-4.3, 33.6], [-1.7, 30.9], [0.6, 29.5], [-2.6, 20.1], [-4.2, 18.6], [-0.9, 13.3], [0.4, 15.2], [5.3, 14.5], [8, 18]] },
  { ang: -0.415, P: [[8, 18], [5.3, 14.5], [9.4, 13.6], [8.1, 9.7], [13.3, 7.7], [17.2, 5], [22.8, -2.3], [29.5, -6], [37.6, -9.8], [34.2, -2.4], [37.3, 5.9], [34, 7]] },
];
// aceras de losa pegadas a las casas: línea de fachada, ancho y lado
const ACERAS = [
  [[[43.7, 15.7], [51.3, 13.2], [60.2, 10.1], [65.7, 8.8], [70.3, 7.8], [79.2, 6.5]], 1.45, 1], [[[37.5, 5.3], [41.2, 3.1], [54.8, -2.5], [61.5, -3.6], [70.9, -5]], 1.9, -1],
  [[[83.2, -2.9], [92.2, -2], [103.2, -1.6]], 1.6, 1], [[[13.8, 31.2], [21.3, 30.3], [27.1, 29.5]], 0.8, 1], [[[27.9, 31.8], [38.1, 28.8], [44.8, 26.7]], 1.0, 1]];
const EMPEDRADO = [
  [[70.9, -5], [73.4, -4.3], [76.3, -4.1], [78.7, -5], [80.2, -6.7], [81.4, -8.8], [82.8, -11.4], [84, -14], [84.9, -17.4], [85.1, -21.5], [83.6, -21.5], [83.6, -17.3], [74.6, -17], [69.1, -16.6], [69.2, -14]],
  [[91.6, -17.5], [90, -13.6], [90.1, -10.4], [91.3, -8.9], [93.4, -8.3], [103.4, -8.4], [103.5, -11.8], [91.9, -12.2]]];
const TABERNA = [[77.4, 2.8], [78, 1.3], [80.2, -0.9], [83.3, -2.9], [84, 5], [80.6, 4.9], [78.4, 4.2]];
const TIRA = [[18.1, 6], [30.4, -5], [31.4, -3.8], [19.1, 7.3]]; // hilada de adoquín entre las losas del lado sur

export function crearPlaza(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const T = crearTajo(crearOficio(grupo, aLocal, teja, LL), map), S = crearSuelos(T), { c, azar, entre, cota, nube, limpia } = T;
  const capa = (m, n) => { m.polygonOffsetFactor = -3 - n; m.polygonOffsetUnits = -20 - n * 24; return m; };
  // cada material junta sus triángulos en una sola malla; `remata` la crea al final
  let lotes = new Map();
  const ALZA = 0.1; // el relieve pintado va a facetas y a veces sobresale de la cota que contesta
  const pon = (m, P, Q) => { P = P.map((p) => [p[0], p[1], p[2] + ALZA]); let l = lotes.get(m); if (!l) lotes.set(m, (l = { p: [], u: [] })); for (let i = 2; i < P.length; i++) for (const k of [0, i - 1, i]) { l.p.push(...T.T.P(...P[k])); l.u.push(...Q[k]); } };
  const remata = () => { for (const [m, l] of lotes) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2)); g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.userData.rc = ''; grupo.add(q); } lotes = new Map(); };
  // triangula el contorno y lo parte por el lado más largo hasta ceñirse al relieve; el dibujo va en planta, girado
  const zona = (P, m, dz, ang, L, paso = 2) => {
    const v = P.map((p) => new THREE.Vector2(...p)), ca = Math.cos(ang), sa = Math.sin(ang), uv = (p) => [(p[0] * ca + p[1] * sa) / L, (p[1] * ca - p[0] * sa) / L], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const parte = (a, b, e) => { const l = [d(a, b), d(b, e), d(e, a)], M = Math.max(...l), i = l.indexOf(M); if (M <= paso) { const q = [a, b, e]; pon(m, q.map((p) => [...p, cota(p) + dz]), q.map(uv)); return; } const Q = [a, b, e], p = Q[i], q = Q[(i + 1) % 3], r = Q[(i + 2) % 3], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; parte(p, h, r); parte(h, q, r); };
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) parte(P[i], P[j], P[k]);
  };
  const banda = (A, B, m, dz, L) => { let s = 0; for (let i = 1; i < A.length; i++) { const t = s + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]), an = Math.hypot(A[i][0] - B[i][0], A[i][1] - B[i][1]) / L, q = [A[i - 1], A[i], B[i], B[i - 1]]; pon(m, q.map((p) => [...p, cota(p) + dz]), [[s / L, 0], [t / L, 0], [t / L, an], [s / L, an]]); s = t; } };
  const cinta = (L, ancho, lado, m, dz, largo) => { const E = S.reparte(L, 2); banda(E, S.paralela(E, ancho * lado), m, dz, largo); };
  const encintado = (L, cierra, m, an = 0.17, dz = 0.16) => { const E = S.reparte(cierra ? [...L, L[0]] : L, 2); banda(S.paralela(E, an / 2), S.paralela(E, -an / 2), m, dz, 3); };

  const adoquin = (tonos, junta) => S.piso(4, 4, (g, l, al) => {
    g.fillStyle = junta; g.fillRect(0, 0, l, al); const h = 0.16, a = 0.25; let f = 0;
    for (let y = 0; y < al - 0.01; y += h, f++) for (let x = -(f % 2) * a / 2; x < l; x += a) { g.fillStyle = x < 0 || x + a > l ? tonos[f % tonos.length] : tonos[Math.floor(azar() * tonos.length)]; g.fillRect(x + 0.012, y + 0.012, a - 0.024, h - 0.024); g.fillStyle = 'rgba(255,244,230,.1)'; g.fillRect(x + 0.02, y + h - 0.045, a - 0.04, 0.025); }
    for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? 'rgba(30,27,26,.16)' : 'rgba(190,176,160,.12)'; nube(g, entre(0.6, l - 0.6), entre(0.6, al - 0.6), entre(0.2, 0.55), entre(0.2, 0.5)); }
  }, 130);
  const canto = () => S.piso(3, 3, (g, l, al) => {
    g.fillStyle = '#80745e'; g.fillRect(0, 0, l, al); const P = 0.15, t = ['#b9aa8e', '#a2957e', '#cabc9f', '#90856f', '#d2c4a6', '#aa9a80', '#beb2a0'];
    for (let j = 0; j < al / P; j++) for (let i = 0; i < l / P; i++) { const x = (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * P, y = (j + 0.5) * P, r = P * entre(0.4, 0.56), e = entre(0.68, 1), gi = entre(0, 3); g.fillStyle = t[Math.floor(azar() * t.length)]; g.beginPath(); for (let k = 0; k < 7; k++) { const an = k * 0.9, q = r * entre(0.85, 1.05); g.lineTo(x + Math.cos(an + gi) * q, y + Math.sin(an + gi) * q * e); } g.closePath(); g.fill(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = i % 3 ? 'rgba(96,110,58,.28)' : 'rgba(70,58,42,.22)'; nube(g, entre(0.3, l - 0.3), entre(0.3, al - 0.3), entre(0.06, 0.24), entre(0.05, 0.18)); }
  }, 150);

  function pavimento() {
    const ado = adoquin(['#6a6461', '#5c5755', '#756e6a', '#524e4d', '#7e7672', '#635c58'], '#383533'), los = capa(S.enlosado('#8d7a69', ['#cfb6a3', '#c5a793', '#d8c5b2', '#caaf9a', '#bfa28d', '#d3bba9']), 1), emp = capa(canto(), 1), cla = capa(adoquin(['#978c80', '#a69a8c', '#8a8076', '#b0a393'], '#645b52'), 1), bor = capa(S.enlosado('#8a7a68', ['#d6c8b2', '#cbbaa2', '#ded2be'], 3, 3), 2), rej = capa(T.lam ? T.lam({ color: '#2f2c2b' }) : c('#2f2c2b').clone(), 2);
    rej.polygonOffset = true;
    zona(BASE, ado, 0.1, -0.415, 4);
    for (const z of LOSAS) zona(z.P, los, 0.13, z.ang, 6);
    zona(TIRA, capa(adoquin(['#6a6461', '#5c5755', '#756e6a', '#7e7672'], '#383533'), 2), 0.15, -0.73, 4);
    for (const [L, a, l] of ACERAS) { cinta(L, a, l, los, 0.14, 6); encintado(S.paralela(S.reparte(L, 1.5), a * l), false, bor, 0.16, 0.17); }
    for (const P of EMPEDRADO) zona(P, emp, 0.13, 0.3, 3); zona(TABERNA, cla, 0.13, 0.9, 4);
    encintado(EMPEDRADO[0].slice(0, 10), false, bor); encintado(EMPEDRADO[1].slice(0, 6), false, bor); encintado([TABERNA[4], ...TABERNA.slice(0, 1), ...TABERNA.slice(1, 4)].slice(1), false, bor, 0.2); encintado([TABERNA[0], TABERNA[6], TABERNA[5], TABERNA[4]], false, bor, 0.2); encintado(CENTRO, true, bor, 0.12, 0.15);
    encintado([[85, -19], [91.4, -19]], false, bor, 0.26); // la hilada donde empieza el asfalto de Sancho García
    // sumideros y tapas
    for (const [x, y, a, b] of [[80.6, -4.2, 0.9, 0.6], [52, 11.2, 0.6, 0.35], [36, 18.9, 0.5, 0.5], [88, -6.3, 0.7, 0.7], [24, 14, 0.6, 0.6], [58, 3.4, 0.6, 0.6]]) pon(rej, [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => { const k = [x + p / 2, y + q / 2]; return [...k, cota(k) + 0.17]; }), CERO);
    // rejilla en media luna al pie de la fuente
    const F = [74.7, -8.5]; for (let i = 0; i < 12; i++) { const q = (k, r) => { const a = -2.3 + k * 0.26, p = [F[0] + Math.cos(a) * r, F[1] + Math.sin(a) * r]; return [...p, cota(p) + 0.17]; }; pon(rej, [q(i + 0.06, 1.95), q(i + 0.94, 1.95), q(i + 0.94, 2.35), q(i + 0.06, 2.35)], CERO); }
  }
  vigila(map, aLocal, grupo, () => [[5, 24], [11, 30], [0, 40], [22, 18], [30, 0], [40, 12], [38, 26], [55, 5], [70, 2], [81, 10], [80, -5], [76, -12], [88, -18], [98, -6]].map((p) => cota(p).toFixed(2)).join(), () => { limpia(); pavimento(); remata(); }, limpia);
  return grupo;
}
