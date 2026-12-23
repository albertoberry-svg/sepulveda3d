// La casa grande de la calle de los Fueros (7322102, Fueros 4) con su hiedra, su escudo y sus balcones corridos,
// y el muro de piedra del jardín que la une con 7322101. Dibujado a mano mirando las fotos que mandó Alberto (ninguna va pegada).
// Metros: x al este, y al norte sobre `LL`; las z son cotas del mapa. El muro: 3 m de alto y 30 cm de grueso.
import * as THREE from './vendor/three.module.js';
import { crearOficio } from './oficio.js?v=3';
import { vigila } from './economia.js?v=1';

const LL = [-3.7489, 41.2971];
const MURO = { alto: 3, grueso: 0.3 };

export function crearFueros(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const { T, mampuesto, hojas, sentido, hiedra, marco, fondoHiedra, hierro, plomo, cable, negro, roble, robleO, viga, nogal, rosada, rosada2, rosada3, blanco, gris, rojo, barro, boj2, chapa, ripio, c, azar, entre, lienzo, revoca, desconchon, rotulo, cuadro, letras, forma, pared, tubo, hilo, bola, cerco, carpinteria, reja, aro, baranda, esquina, farol, limpia, funde, grados, pano, muro, faldon, malla } = crearOficio(grupo, aLocal, teja, LL);
  const VERDE = ['#4b7a27', '#5f9130', '#386020', '#83ad3c'].map(c), SOMBRA = ['#33561f', '#416a27', '#2a491b', '#4f7a2b'].map(c), OTONO = ['#6d2f2a', '#8a4030', '#4f7a2b', '#5b2a28'].map(c),
    portonM = c('#3c4753'), portonO = c('#2b343e'), geranio = [c('#d6336c'), c('#e2557f'), c('#c22a4d')], naranja = c('#b5622a'), azul = c('#2c56a8'), pino2 = c('#b5835a'), banco = c('#8a7461');

  // ---- plantas (Catastro) ----
  const F0 = [-105.51, -12.38], F1 = [-94.2, -9.75], F2 = [-77.98, -1.6], F4 = [-80.92, 9.58], F5 = [-88.13, 7.34], F6 = [-98.42, 4.03], F7 = [-108.99, 2.08], W0 = [-119.42, -15.1], HONDO = 9;

  // zócalo de sillares rosas con su bocel
  function zocalo(w, s0, s1, z0, z1) {
    cuadro(w, s0, s1, z0, z1, 0.07, lienzo(s1 - s0, z1 - z0, (g, L, H) => { for (let y = H, i = 0; y > 0; i++) { const h = i % 2 ? 0.62 : 0.56; for (let x = -entre(0, 0.6); x < L;) { const an = entre(0.45, 1.25); g.fillStyle = ['#e0a98a', '#d9977c', '#e8c3a0', '#e6b897', '#dcae86', '#eccfae'][Math.floor(azar() * 6)]; g.fillRect(x, y - h, an, h); g.fillStyle = 'rgba(120,80,55,.08)'; g.fillRect(x + an * azar() * 0.5, y - h * azar(), an * 0.5, h * 0.4); g.strokeStyle = 'rgba(112,68,48,.7)'; g.lineWidth = 0.018; g.strokeRect(x, y - h, an, h); x += an; } y -= h; } }));
    w.rect(s0, s1, z1 - 0.03, z1 + 0.03, rosada2, 0.09, 0.09); tubo(w.en(s0, z1 + 0.09, 0.06), w.en(s1, z1 + 0.09, 0.06), 0.085, rosada2, 8);
  }
  function forjada(w, h, n = 3) { for (let i = 0; i < n; i++) { const s = h.s - h.an / 2 + h.an * (i + 0.5) / n, e = (z) => w.en(s, z, -0.06); tubo(e(h.z), e(h.z + h.al), 0.02, hierro, 5); if (n === 3) for (const k of [0.22, 0.5, 0.74]) { tubo(e(h.z + h.al * k - 0.07), e(h.z + h.al * k), [0.018, 0.042], hierro, 6); tubo(e(h.z + h.al * k), e(h.z + h.al * k + 0.05), [0.042, 0.018], hierro, 6); } } }
  // balcón corrido de piedra sobre ménsulas de doble rollo
  function balconPiedra(w, s0, s1, z, vuelo, n, flores = 0) {
    for (const [a, b, f] of [[-0.09, 0, vuelo + 0.06], [-0.19, -0.09, vuelo], [-0.26, -0.19, vuelo - 0.08]]) w.rect(s0 - 0.04, s1 + 0.04, z + a, z + b, a > -0.1 ? rosada2 : rosada, f, f);
    for (let i = 0; i < n; i++) { const s = s0 + 0.2 + (s1 - s0 - 0.4) * i / (n - 1); w.rect(s - 0.13, s + 0.13, z - 0.5, z - 0.26, rosada, vuelo - 0.12, vuelo - 0.12); w.rect(s - 0.13, s + 0.13, z - 0.78, z - 0.5, rosada, vuelo * 0.48, vuelo * 0.48); for (const [k, f, r] of [[-0.4, vuelo - 0.14, 0.14], [-0.68, vuelo * 0.46, 0.12]]) tubo(w.en(s - 0.135, z + k, f), w.en(s + 0.135, z + k, f), r, rosada3, 9); }
    baranda(w, s0, s1, z, vuelo, { al: 1, cenefa: false }); for (const s of [s0, s1]) bola(...w.en(s, z + 1.09, vuelo), 0.06, pino2);
    for (let i = 0; i < flores; i++) { const s = s0 + 0.15 + (s1 - s0 - 0.3) * i / flores + entre(-0.05, 0.05); if (i % 5 === 0) w.rect(s - 0.3, s + 0.3, z + 0.02, z + 0.2, barro, vuelo - 0.05, 0.18); bola(...w.en(s, z + entre(0.24, 0.42), vuelo + entre(-0.1, 0.06)), entre(0.07, 0.12), boj2); bola(...w.en(s + 0.05, z + entre(0.4, 0.62), vuelo + entre(-0.04, 0.09)), entre(0.045, 0.075), geranio[i % 3]); }
  }
  function cornisa(w, E, a = 0, b = 0) { for (const [y0, y1, f, m] of [[-0.62, -0.5, 0.1, rosada2], [-0.5, -0.28, 0.24, rosada], [-0.28, -0.12, 0.38, rosada2], [-0.12, 0, 0.46, rosada3]]) w.rect(-a * f, w.L + b * f, E + y0, E + y1, m, f, f); }

  function casa(q) {
    const { gL, gB, gR, gN } = q, E = gR + 11.6, zL = gL + 1.25, zR = gR + 0.95, Zs = E - 4.15, Z1 = Zs - 2.9, base = Math.min(gL, gB) - 1, B1 = Z1 - 0.55, B2 = Zs + 0.3;
    // ---- fachada, paño de poniente ----
    const w = pano(F0, F1), v = pano(F1, F2), piedra = (L, H, o) => lienzo(L, H, (g) => mampuesto(g, L, H, o), 80);
    const a1 = { s: 2.2, z: zL + 1.05, an: 0.42, al: 0.95 }, a2 = { s: 4.3, z: zL + 0.95, an: 0.5, al: 1.3 }, a3 = { s: 7.7, z: zL + 1.1, an: 0.95, al: 1.4 }, a4 = { s: 3.5, z: Z1 + 0.35, an: 0.7, al: 0.95 }, a5 = { s: 7.8, z: Z1, an: 1.1, al: 1.75 }, a6 = { s: 2.9, z: Zs + 1.25, an: 0.75, al: 0.95 }, a7 = { s: 7.9, z: Zs + 0.95, an: 1.25, al: 1.35 }, A = [a1, a2, a3, a4, a5, a6, a7];
    pared(w, base, E, piedra(w.L, E - base), A, { jamba: rosada2, fondo: 0.32 }); w.rect(0, w.L, base - HONDO, base, ripio); zocalo(w, 0, w.L, base, zL);
    for (const h of A) marco(w, h, h.an > 0.9 ? 0.32 : 0.24, h === a2 ? blanco : rosada); for (const h of [a1, a2, a4, a6]) carpinteria(w, h, roble, { filas: 1, hojas: 1, f: -0.26 }); forjada(w, a1, 2); forjada(w, a2, 3);
    carpinteria(w, a3, pino2, { filas: 1, hojas: 1, f: -0.27 }); forjada(w, a3); carpinteria(w, a5, pino2, { filas: 1, tabla: 0.28, f: -0.25 }); baranda(w, a5.s - 0.55, a5.s + 0.55, a5.z, -0.04, { al: 0.85, cenefa: false, lados: false }); carpinteria(w, a7, robleO, { filas: 1, f: -0.26 }); baranda(w, a7.s - 0.72, a7.s + 0.72, a7.z - 0.05, 0.14, { al: 0.8, cenefa: false });
    farol(w, 10.6, Z1 + 0.35); w.rect(10.3, 10.55, Z1 + 0.05, Z1 + 0.35, chapa, 0.14, 0.14); hilo([w.en(8.6, Z1 - 0.55, 0.05), w.en(9.6, Z1 - 0.42, 0.05), w.en(10.4, Z1 + 0.05, 0.08)], 0.025);
    hiedra(w, [[-0.05, zL + 0.35], [1.2, zL + 1.0], [2.9, zL + 2.35], [4.8, zL + 2.75], [6.3, zL + 3.05], [8.9, Z1 - 0.65], [8.7, Z1 - 0.38], [6.95, Z1 + 0.1], [6.75, Z1 + 1.9], [8.6, Zs + 0.35], [8.7, Zs + 0.72], [7, Zs + 0.8], [6.3, Zs + 1.5], [5.3, Zs + 1.35], [4.5, Zs + 0.85], [3.7, Zs + 1.6], [2.3, E - 0.9], [1.4, E - 0.3], [-0.05, E - 0.1]], [a4, a5, a6], VERDE);
    // ---- fachada, paño de levante: portón, balcones, escudo ----
    const gp = gB + 0.05, P = { s: 2.9, z: gp, an: 2.6, al: 2.95 }, b1 = { s: 2.9, z: B1, an: 1.1, al: 2.3 }, d1 = { s: 1.9, z: B2, an: 1, al: 2.15 }, d2 = { s: 5.2, z: B2, an: 1, al: 2.15 }, r3 = { s: 7.6, z: zR + 0.75, an: 0.95, al: 1.4 }, r5 = { s: 7.5, z: Z1, an: 1.1, al: 1.75 }, r6 = { s: 11.7, z: zR + 0.75, an: 0.55, al: 1.15 }, r7 = { s: 11.5, z: Z1, an: 1.05, al: 1.75 }, r8 = { s: 11.4, z: Zs + 0.75, an: 0.85, al: 1.55 }, r9 = { s: 15.3, z: zR + 0.6, an: 0.85, al: 1.4 }, r10 = { s: 15.6, z: Zs + 1.2, an: 0.8, al: 1.05 }, R = [P, b1, d1, d2, r3, r5, r6, r7, r8, r9, r10];
    pared(v, base, E, piedra(v.L, E - base), R, { jamba: rosada2, fondo: 0.34 }); v.rect(0, v.L, base - HONDO, base, ripio); zocalo(v, 0, P.s - 1.72, base, zL); zocalo(v, P.s + 1.72, v.L, base, zR);
    // portón de tablas con clavos y almohadillado
    v.rect(P.s - 1.3, P.s + 1.3, gp - 1, gp + 2.95, portonM, -0.24, 0.06); for (let s = P.s - 1.3; s < P.s + 1.3; s += 0.13) v.rect(s - 0.012, s + 0.012, gp, gp + 2.95, portonO, -0.215, 0.03); v.rect(P.s - 1.3, P.s + 1.3, gp + 2.02, gp + 2.1, portonO, -0.2, 0.04); for (const s of [P.s - 0.46, P.s + 0.42]) v.rect(s - 0.02, s + 0.02, gp, gp + 2.95, negro, -0.2, 0.03);
    for (const y of [0.25, 0.8, 1.35, 1.88, 2.3, 2.75]) for (let s = P.s - 1.23; s < P.s + 1.28; s += 0.13) v.rect(s - 0.013, s + 0.013, gp + y, gp + y + 0.026, chapa, -0.2, 0.02);
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const l = i % 2 ? 0.26 : 0.42, a = P.s + k * 1.3, b = P.s + k * (1.3 + l), y = gp + i * 0.422; v.rect(Math.min(a, b), Math.max(a, b), y + 0.012, y + 0.41, rosada3, 0.09, 0.12); v.rect(Math.min(a, b) + 0.04, Math.max(a, b) - 0.04, y + 0.05, y + 0.37, [rosada3, rosada, rosada3][i % 3], 0.12, 0.05); v.rect(Math.min(a, b), Math.max(a, b), gp - 1.2, gp, rosada2, 0.1, 0.12); }
    for (let i = 0; i < 9; i++) { const x = (j) => (j / 9 - 0.5) * 2, p = [[x(i) * 1.3 + 0.01, 2.95], [x(i + 1) * 1.3 - 0.01, 2.95], [x(i + 1) * 1.72 - 0.01, 3.42], [x(i) * 1.72 + 0.01, 3.42]].map(([s, y]) => [P.s + s, gp + y]); v.forma(forma(p), i % 2 ? rosada3 : rosada, 0.12, 0.12); }
    for (const h of [b1, d1, d2]) { marco(v, h, 0.26, rosada, 0.02); carpinteria(v, h, robleO, { filas: 2, tabla: 0.28, f: -0.26 }); } balconPiedra(v, 0.75, 5.05, B1, 0.8, 4, 26); balconPiedra(v, 0.35, 6.9, B2, 0.85, 7, 14);
    for (const h of [r3, r5, r6, r7, r9]) marco(v, h, h === r6 ? 0.28 : 0.34); marco(v, r8, 0.24, rosada, 0.05); marco(v, r10, 0.28);
    carpinteria(v, r3, pino2, { filas: 1, hojas: 1, f: -0.27 }); forjada(v, r3); carpinteria(v, r6, pino2, { filas: 1, hojas: 1, f: -0.27 }); forjada(v, r6, 3); carpinteria(v, r9, pino2, { filas: 1, hojas: 1, f: -0.27 }); reja(v, r9.s, r9.z, 0.7, 1.4, { f: -0.05, paso: 0.2, trav: [] });
    for (const h of [r5, r7]) { carpinteria(v, h, pino2, { filas: 1, tabla: 0.28, f: -0.25 }); baranda(v, h.s - h.an / 2, h.s + h.an / 2, h.z, -0.04, { al: 0.85, cenefa: false, lados: false }); } carpinteria(v, r8, robleO, { filas: 2, f: -0.26 }); v.rect(r8.s - 0.62, r8.s + 0.62, r8.z - 0.14, r8.z - 0.02, rosada2, 0.34, 0.34); baranda(v, r8.s - 0.58, r8.s + 0.58, r8.z, 0.3, { al: 0.95, cenefa: false }); carpinteria(v, r10, robleO, { filas: 1, hojas: 1, f: -0.27 });
    // imposta entre el piso principal y el alto
    w.rect(8.9, w.L, Zs - 0.07, Zs + 0.05, rosada2, 0.09, 0.09); v.rect(0, v.L + 0.09, Zs - 0.07, Zs + 0.05, rosada2, 0.09, 0.09);
    // escudo: losa con corona y cuarteles
    v.rect(8.82, 10.28, Z1 + 0.1, Zs - 0.3, rosada3, 0.09, 0.09); rotulo(v, 9.55, Z1 + 0.15, 1.36, Zs - Z1 - 0.5, 0.1, (g, W, H) => {
      g.fillStyle = '#e6c49b'; g.fillRect(0, 0, W, H); const o = '#8a5f3e', m = '#c59a70'; g.lineJoin = 'round';
      g.fillStyle = m; g.strokeStyle = o; g.lineWidth = 7; g.beginPath(); g.moveTo(W * 0.04, H * 0.12); g.bezierCurveTo(W * 0.2, H * 0.02, W * 0.3, H * 0.13, W * 0.42, H * 0.08); g.lineTo(W * 0.42, H * 0.15); g.bezierCurveTo(W * 0.3, H * 0.2, W * 0.18, H * 0.1, W * 0.06, H * 0.19); g.closePath(); g.fill(); g.stroke(); letras(g, 'VERITAS', W * 0.24, H * 0.125, 30, W * 0.3, '#5d3c26');
      for (let i = 0; i < 7; i++) { const x = W * (0.24 + i * 0.087); g.beginPath(); g.moveTo(x, H * 0.4); g.lineTo(x - W * 0.035 + (i - 3) * 6, H * 0.23); g.lineTo(x + W * 0.05 + (i - 3) * 6, H * 0.25); g.lineTo(x + W * 0.05, H * 0.4); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(x + (i - 3) * 7, H * 0.215, W * 0.03, 0, 7); g.fill(); g.stroke(); }
      g.beginPath(); g.ellipse(W / 2, H * 0.41, W * 0.31, H * 0.04, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(W * 0.2, H * 0.47); g.lineTo(W * 0.8, H * 0.47); g.lineTo(W * 0.8, H * 0.8); g.bezierCurveTo(W * 0.8, H * 0.93, W * 0.6, H * 0.9, W * 0.5, H * 0.97); g.bezierCurveTo(W * 0.4, H * 0.9, W * 0.2, H * 0.93, W * 0.2, H * 0.8); g.closePath(); g.fillStyle = '#ddb58a'; g.fill(); g.lineWidth = 11; g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2, H * 0.47); g.lineTo(W / 2, H * 0.95); g.moveTo(W * 0.2, H * 0.69); g.lineTo(W * 0.8, H * 0.69); g.stroke(); g.fillStyle = m; g.fillRect(W * 0.41, H * 0.62, W * 0.18, H * 0.14); g.strokeRect(W * 0.41, H * 0.62, W * 0.18, H * 0.14);
      g.fillStyle = o; for (let i = 0; i < 4; i++) g.fillRect(W * (0.24 + i * 0.045), H * 0.5, W * 0.022, H * 0.09); for (const [x, y] of [[0.66, 0.54], [0.72, 0.58], [0.3, 0.77], [0.35, 0.84], [0.66, 0.77], [0.71, 0.83]]) { g.beginPath(); g.ellipse(W * x, H * y, W * 0.035, H * 0.018, 0.5, 0, 7); g.fill(); }
    });
    // azulejo de la calle, cables y sillares de la esquina
    v.rect(16.42, 17.02, zR + 2.0, zR + 2.82, rosada2, 0.07, 0.07); rotulo(v, 16.72, zR + 2.06, 0.5, 0.7, 0.075, (g, W, H) => { g.fillStyle = '#f3eee0'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(120,120,120,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); g.fillStyle = '#d9a37c'; g.fillRect(W * 0.12, H * 0.12, W * 0.2, H * 0.14); letras(g, 'CALLE', W * 0.66, H * 0.13, 84, W * 0.5, '#3558a0'); letras(g, 'DE LOS', W * 0.68, H * 0.25, 66, W * 0.42, '#3558a0'); letras(g, 'FUEROS', W / 2, H * 0.43, 118, W * 0.86, '#3558a0'); ['CONFIRMADOS', 'POR LOS SOBERANOS', 'DE CASTILLA Y ESPAÑA', 'DIERON A SEPÚLVEDA', 'TIERRA Y LIBERTAD'].forEach((t, i) => letras(g, t, W / 2, H * (0.6 + i * 0.075), 40, W * 0.8, '#7c86a0')); });
    esquina(v, v.L, -1, zR + 0.2, E - 0.65, { corto: 0.4, largo: 0.85, mats: [rosada, rosada2, rosada3], f: 0.03 }); { const e = (s, z) => v.en(s, zR + z, 0.08); hilo([e(17.95, 3.7), e(17.5, 3.55), e(17.35, 3), e(17.42, 2.4), e(17.62, 2.2), e(17.78, 2.6), e(17.7, 3.3)], 0.022); tubo(v.en(17.62, zR + 3.45, 0.12), v.en(17.82, zR + 2.75, 0.12), 0.06, negro, 7); }
    cornisa(w, E, 1, 0); cornisa(v, E, 0, 0.4); tubo(w.en(-0.4, E + 0.06, 0.46), w.en(w.L, E + 0.06, 0.46), 0.06, gris, 6); tubo(v.en(0, E + 0.06, 0.46), v.en(v.L + 0.1, E + 0.06, 0.46), 0.06, gris, 6);

    // ---- costado del jardín ----
    const j = pano(F7, F0), jb = Math.min(gL, gN) - 1, jh = [{ s: 1.7, z: E - 2.5, an: 0.45, al: 0.65 }, { s: 4.3, z: E - 3.95, an: 1, al: 2.1 }, { s: 8.3, z: E - 3.6, an: 0.6, al: 0.8 }], [ja, jB, jc] = jh;
    pared(j, jb, E, piedra(j.L, E - jb, { mortero: '#c79f78', tonos: ['#dcc199', '#cda97b', '#e6d2ae', '#c0976a'] }), jh, { jamba: rosada2, fondo: 0.3 }); j.rect(0, j.L, jb - HONDO, jb, ripio); for (const h of jh) { marco(j, h, 0.18, rosada, h === jB ? 0.02 : 0.18); carpinteria(j, h, robleO, { filas: 2, hojas: h === jB ? 2 : 1, f: -0.24 }); } for (const [a, b, f] of [[-0.12, 0, 0.72], [-0.3, -0.12, 0.45], [-0.45, -0.3, 0.22]]) j.rect(3.4, 5.2, jB.z + a, jB.z + b, rosada2, f, f); baranda(j, 3.45, 5.15, jB.z, 0.66, { cenefa: false }); bola(...j.en(3.7, jB.z + 0.2, 0.5), 0.16, boj2);
    for (const s of [2.95, 9.6]) { tubo(j.en(s, E - 0.3, 0.12), j.en(s, s < 5 ? jb : E - 2.2, 0.12), 0.05, viga, 6); } cornisa(j, E, 0, 1); tubo(j.en(0, E + 0.06, 0.46), j.en(j.L + 0.4, E + 0.06, 0.46), 0.06, gris, 6);
    hiedra(j, [[j.L + 0.05, zL], [9, zL + 2.5], [5.6, E - 6.2], [5.35, E - 4.2], [5.7, E - 2.7], [7.2, E - 2.2], [8.8, E - 1.6], [10.2, E - 2.1], [11.6, E - 1.2], [13, E - 0.5], [j.L + 0.05, E - 0.1]], [jc], SOMBRA, 52);

    // ---- medianil de levante y trasera ----
    const m = pano(F2, F4), k = 5.5, Zc = E + 3.2, mb = gR - 1, Rl = [-98.3, -2.6, Zc], Rr = [...m.en(k, 0, 0).slice(0, 2), Zc];
    pared(m, mb, Zc, lienzo(m.L, Zc - mb, (g, L, H) => { revoca(g, L, H, '#cda883', { fuerza: 1.3, grietas: 3 }); for (let i = 0; i < 7; i++) desconchon(g, entre(0, L), entre(0, H), 0.5, 0.35, 'rgba(226,190,160,.35)'); }), [], { cima: [[m.L, E], [k, Zc], [0, E]] }); m.rect(0, m.L, mb - HONDO, mb, ripio); m.rect(-0.05, 3, Zs - 0.07, Zs + 0.05, rosada2, 0.08, 0.08); esquina(m, 0, 1, zR, E - 0.65, { corto: 0.35, largo: 0.7, mats: [rosada, rosada2, rosada3], f: 0.03 });
    hiedra(m, [[0.1, gR], [2.9, gR], [2.9, gR + 1.5], [2.1, gR + 1.6], [1.8, gR + 2.3], [2.5, gR + 3.6], [1.2, gR + 4], [0.3, gR + 4.2], [0.35, gR + 2.4]], [], OTONO, 40);
    for (const [a, b] of [[F4, F5], [F5, F6], [F6, F7]]) { const n = pano(a, b), nh = [0.28, 0.74].map((x) => ({ s: n.L * x, z: gN + 1.05, an: 0.85, al: 1.15 })), nb = gN - 2; pared(n, nb, E, piedra(n.L, E - nb), nh, { jamba: rosada2, fondo: 0.3 }); n.rect(0, n.L, nb - HONDO, nb, ripio); for (const h of nh) { marco(n, h, 0.24, rosada, 0.24); carpinteria(n, h, robleO, { filas: 3, f: -0.25 }); reja(n, h.s, h.z, 0.8, 1.15, { f: -0.05, paso: 0.16 }); } cornisa(n, E); }

    // ---- cubierta y chimeneas ----
    const V = 0.5, sal = (a, b, d) => { const n1 = a && sentido(a)[1], n2 = b && sentido(b)[1]; return (p) => { if (!n1 || !n2) { const n = n1 || n2; return [p[0] + n[0] * d, p[1] + n[1] * d, E + 0.02]; } const e = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * e, p[1] + (n1[1] + n2[1]) * e, E + 0.02]; }; };
    const n1 = pano(F4, F5), n2 = pano(F5, F6), n3 = pano(F6, F7), e0 = sal(j, w, V)(F0), e1 = sal(w, v, V)(F1), e2 = sal(v, null, V)(F2), e4 = sal(null, n1, V)(F4), e5 = sal(n1, n2, V)(F5), e6 = sal(n2, n3, V)(F6), e7 = sal(n3, j, V)(F7);
    faldon([e7, e0, Rl]); faldon([e0, e1, Rl]); faldon([e1, e2, Rr, Rl]); faldon([e4, e5, Rr]); faldon([e5, e6, Rl, Rr]); faldon([e6, e7, Rl]);
    for (const [x, y, an, al, z] of [[-103.4, -6.2, 0.55, 2.3, E + 0.6], [-88, -1.2, 0.4, 1.5, E + 2]]) { const C = [[x - an, y - an * 0.7], [x + an, y - an * 0.7], [x + an, y + an * 0.7], [x - an, y + an * 0.7]]; C.forEach((a, i) => { const b = C[(i + 1) % 4], h = muro(a, b, z - 1, z + al, ripio); h.rect(-0.06, h.L + 0.06, z + al, z + al + 0.12, rosada2, 0.06, 0.06); }); malla(C.map((p) => [...p, z + al + 0.12]), rosada2, () => [0, 0]); }
    // papelera de la calle
    { const p = w.en(0.55, gL - 0.1, 0.55); tubo([p[0], p[1], gL - 1.2], [p[0], p[1], gL + 1.15], 0.035, plomo, 6); const r = w.en(0.3, 0, 0.6); tubo([r[0], r[1], gL + 0.4], [r[0], r[1], gL + 0.95], [0.16, 0.2], plomo, 12); }
  }

  // ============ muro del jardín ============
  function tapia(q) {
    const w = pano(W0, F0), L = w.L, G = MURO.grueso, za = q.mA, zb = q.gL, base = Math.min(za, zb) - 1, top = (s) => za + (zb - za) * s / L + MURO.alto, g = (s) => top(s) - MURO.alto, H = top(L) - base, puerta = { s: 0.95, z: g(0.95), an: 0.95, al: 2.05 };
    const tx = lienzo(L, H, (c2) => {
      mampuesto(c2, L, H, { mortero: '#bd9870', tonos: ['#e3cda4', '#d6b98c', '#efe2c4', '#cda277', '#d99f7c'], tam: 0.27, dens: 0.72 });
      const d = c2.createLinearGradient(0, 0, 0, H * 0.7); d.addColorStop(0, 'rgba(172,98,52,.34)'); d.addColorStop(1, 'rgba(172,98,52,0)'); c2.fillStyle = d; c2.fillRect(0, 0, L, H * 0.7);
      for (let i = 0; i < 70; i++) { c2.fillStyle = 'rgba(248,240,222,.2)'; c2.beginPath(); c2.ellipse(entre(5.6, 8.6), entre(1.1, 2.3), entre(0.1, 0.4), entre(0.08, 0.3), 0, 0, 7); c2.fill(); }
      c2.fillStyle = '#eadfca'; c2.fillRect(puerta.s - 0.66, 0, 1.32, puerta.z - base + 2.2);
    }, 100);
    pared(w, base, Math.max(top(0), top(L)), tx, [puerta], { cima: [[L, top(L)], [0, top(0)]], jamba: blanco, fondo: 0.14 }); w.rect(0, L, base - HONDO, base, ripio);
    malla([w.en(0, top(0), 0), w.en(L, top(L), 0), w.en(L, top(L), -G), w.en(0, top(0), -G)], ripio, (p) => [p[0] / 4, p[1] / 4]); malla([w.en(L, base - HONDO, -G), w.en(0, base - HONDO, -G), w.en(0, top(0), -G), w.en(L, top(L), -G)], ripio, (p) => [p[0] / 4, p[2] / 4]);
    // puerta de chapa
    w.rect(puerta.s - 0.475, puerta.s + 0.475, puerta.z, puerta.z + 2.05, naranja, -0.1, 0.05); for (const y of [0.66, 1.34]) w.rect(puerta.s - 0.475, puerta.s + 0.475, puerta.z + y, puerta.z + y + 0.02, robleO, -0.09, 0.02); w.rect(puerta.s + 0.22, puerta.s + 0.42, puerta.z + 1.55, puerta.z + 1.6, negro, -0.04, 0.06);
    // hiedra que asoma y cuelga por la albardilla, y el cable
    const [u, v] = sentido(w); hojas(2300, () => { const s = entre(0.4, L + 0.1), k = 0.55 + 0.3 * Math.sin(s * 1.7) + 0.2 * Math.sin(s * 4.1); return [w.en(s, top(s) + entre(-0.28 * k, 0.16 + 0.42 * k), entre(-0.42, 0.2)), u, v]; }, VERDE);
    for (let s = 0.6; s < L; s += 0.42) bola(...w.en(s, top(s) + 0.14, -0.14), 0.26, fondoHiedra, 0.2); hilo([0, 2.5, 5, 7.5, 10, L].map((s, i) => w.en(s, top(s) - (i % 2 ? 0.34 : 0.26), 0.05)), 0.02);
    // banco de listones
    { const s = 4.3, z = g(s) - 0.05, x0 = s - 1.2, x1 = s + 1.2; for (let i = 0; i < 6; i++) w.rect(x0, x1, z + 0.45, z + 0.49, banco, 0.46 + i * 0.09 + 0.07, 0.07); for (let i = 0; i < 6; i++) w.rect(x0, x1, z + 0.55 + i * 0.075, z + 0.61 + i * 0.075, banco, 0.46 - i * 0.03, 0.03); for (const x of [x0 + 0.3, x1 - 0.3]) { w.rect(x - 0.03, x + 0.03, z - 1.2, z + 0.45, negro, 0.98, 0.05); w.rect(x - 0.03, x + 0.03, z - 0.8, z + 0.98, negro, 0.44, 0.05); w.rect(x - 0.03, x + 0.03, z + 0.4, z + 0.45, negro, 0.98, 0.54); } }
    // prohibido aparcar
    { const s = L - 0.55, z = g(s) - 0.3, d = (r, m, f) => { const o = new THREE.Shape(); o.absarc(s, z + 2.1, r, 0, 6.2832); w.forma(o, m, f); }; tubo(w.en(s, z - 1, 0.5), w.en(s, z + 2.35, 0.5), 0.03, gris, 7); d(0.3, gris, 0.535); d(0.3, rojo, 0.545); d(0.215, azul, 0.555); w.forma(forma([[s - 0.2, z + 2.24], [s - 0.14, z + 2.3], [s + 0.2, z + 1.96], [s + 0.14, z + 1.9]]), rojo, 0.565); }
  }

  function construir(q) { limpia(); casa(q); tapia(q); grupo.children.forEach((m) => { m.userData.rc = '7322102VL3772S'; }); funde(); }
  function mide() {
    const t = (p) => (map.getTerrain() ? map.queryTerrainElevation(grados(...p)) || 0 : 0), junto = (a, b, s, f = 0.4) => t(pano(a, b).en(s, 0, f).slice(0, 2));
    const q = { gL: junto(F0, F1, 0.6), gB: junto(F1, F2, 2.9), gR: junto(F1, F2, 17.4), gN: junto(F5, F6, 5.4), mA: junto(W0, F0, 0.6) };
    return q;
  }
  vigila(map, aLocal, grupo, () => Object.values(mide()).map((v) => v.toFixed(2)).join(), () => construir(mide()), limpia);
  return grupo;
}
