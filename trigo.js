// El lateral de levante de la plaza del Trigo, de la esquina de la plaza de España al mirador:
//   7422101 Loterías y La Abacería (Plaza España 25 / Trigo 8), con su costado a San Gil
//   7322703 Trigo 9 · 7322702 Casa Consistorial (Trigo 1) · 7322701 Obrador El Mirador (Trigo 2)
// Dibujado a mano sobre la planta del Catastro mirando las fotos que mandó Alberto (ninguna foto va pegada).
// Metros: x al este, y al norte sobre `LL`; las z son cotas del mapa. Entre 7322703 y 7422101 queda abierto el paso a San Gil.
import * as THREE from './vendor/three.module.js';
import { crearOficio } from './oficio.js?v=3';
import { vigila, suelta } from './economia.js?v=1';

const LL = [-3.7489, 41.2971];
export const ALERO25 = 6.9; // alero del nº 25 sobre su puerta: lo comparte manzana.js, que pone el frente a la plaza de España

const jugando = () => document.getElementById('gamewrap')?.hidden === false;
export function crearTrigo(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const { hierro, plomo, cobre, cable, vidrio, reflejo, visillo, negro, roble, robleO, nogal, nogal2, granate, granate2, grisaz, pino, vieja, rosada, rosada2, rosada3, sill, musgo, losa, losa2, pretil, revocoL, cemento, barro, barroO, boj, boj2, tejaB, viga, gris, blanco, amarillo, amarillo2, rojo, gualda, morado, claro, carmesi, luz, flor, chapa, ripio, c, azar, entre, mezcla, lienzo, revoca, grieta, desconchon, rotulo, cuadro, letras, placa, forma, pared, tubo, hilo, disco, bola, cerco, carpinteria, reja, aro, baranda, repisa, esquina, canalon, bajante, bocas, farol, maceta, puerta, solado, alero, limpia, funde, grados, lam, pano, muro, faldon, malla } = crearOficio(grupo, aLocal, teja, LL);

  // ---- plantas (Catastro) ----
  const A1 = [0.25, 15.12], A2 = [-6.28, 5.6], A3 = [1.73, 1.81], A4 = [3.17, 6.81], A5 = [4.35, 10.88], A0 = [5.1, 14.5]; // Loterías / La Abacería
  const N1 = [-4.04, 2.81], N2 = [-9, -0.62], N3 = [-2.84, -9.66], N4 = [2.92, -6.07];                              // nº 9
  const C2 = [-21.32, -8.95], C3 = [-15.99, -17.82];                                                                 // Casa Consistorial: N2, C2, C3, N3
  const M2 = [-28.79, -9.75], M3 = [-29.87, -15.1], M4 = [-30.32, -17.37], M5 = [-23.33, -18.46], M6 = [-23.09, -16.23]; // El Mirador
  const HONDO = 9, medio = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], fuera = (a, b, k, f) => { const w = pano(a, b); return w.en(w.L * k, 0, f).slice(0, 2); };

  // ============ Loterías y La Abacería ============
  function abaceria(ga, gb, gs, g25) {
    const E = g25 + ALERO25, w = pano(A1, A2), L = w.L, z0 = gb - 0.5, H = E - z0, g = (s) => ga + (gb - ga) * s / L; // la calle cae hacia San Gil
    const v1 = { s: 2.05, z: g(2.05) + 0.95, an: 1.12, al: 2.05, jamba: nogal }, v2 = { s: 4.45, z: g(4.45) + 1.05, an: 1.2, al: 2.15, jamba: nogal }, resp = { s: 4.2, z: g(4.2) + 0.05, an: 1, al: 0.42 },
      p8 = { s: 7.05, z: g(7.05), an: 1, al: 2.15 }, ab = { s: 9.35, z: g(9.35), an: 1.35, al: 2.2 }, vr = { s: 8.2, z: g(8.2) + 2.75, an: 0.72, al: 1.15 }, bal = { s: 3.25, z: E - 2.65, an: 1.02, al: 1.95 }, sae = { s: 5.85, z: E - 1.55, an: 0.36, al: 0.62 }, vp = { s: 9.15, z: E - 2.25, an: 0.72, al: 0.95 };
    const zp = Math.max(v1.z + v1.al, v2.z + v2.al) + 0.12, zr = zp + 0.62; // cartel y remate del paño rosa
    const pintura = lienzo(L, H, (c2) => {
      revoca(c2, L, H, '#d6b383', { fuerza: 1, grietas: 9 });
      const y = (z) => z - z0; // remiendos del revoco viejo, a la altura del forjado
      desconchon(c2, 7.6, y(zr + 0.35), 0.95, 0.3, 'rgba(140,112,78,.75)'); desconchon(c2, 8.7, y(zr + 0.05), 0.75, 0.2, 'rgba(150,120,85,.7)'); desconchon(c2, 6.7, y(zr - 0.3), 0.4, 0.45, 'rgba(224,204,170,.8)');
      desconchon(c2, 9.9, y(E - 0.85), 0.55, 0.2, 'rgba(190,142,98,.7)'); desconchon(c2, 10.2, y(E - 1.7), 0.6, 0.14, 'rgba(196,150,104,.7)'); desconchon(c2, 8.4, y(g(8.4) + 1), 0.4, 1.1, 'rgba(176,146,108,.8)');
      c2.fillStyle = '#e0b48c'; c2.fillRect(0.5, 0, 5.9, y(zr)); // zócalo y paño nuevos, rosados
      for (let i = 0; i < 260; i++) { c2.fillStyle = azar() < 0.5 ? 'rgba(255,232,205,.12)' : 'rgba(150,95,60,.08)'; c2.beginPath(); c2.ellipse(0.5 + azar() * 5.9, azar() * y(zr), entre(0.1, 0.6), entre(0.1, 0.4), 0, 0, 7); c2.fill(); }
      c2.strokeStyle = 'rgba(130,82,52,.5)'; c2.lineWidth = 0.02; for (const s of [1.25, 2.85, 3.6, 5.3]) { c2.beginPath(); c2.moveTo(s, y(g(s) + 0.85)); c2.lineTo(s, y(zr)); c2.stroke(); } for (let s = 1; s < 6.4; s += 0.85) { c2.beginPath(); c2.moveTo(s, 0); c2.lineTo(s, y(g(s) + 0.85)); c2.stroke(); }
      c2.beginPath(); c2.moveTo(0.5, y(g(0.5) + 0.85)); c2.lineTo(6.4, y(g(6.4) + 0.85)); c2.stroke(); c2.strokeRect(0.5, 0, 5.9, y(zr));
      c2.fillStyle = 'rgba(222,186,140,.55)'; c2.fillRect(bal.s - 0.85, y(bal.z) - 0.4, 1.7, 2.65);
      desconchon(c2, 4.4, y(bal.z) - 0.55, 1.4, 0.13, 'rgba(232,214,184,.8)');
    });
    pared(w, z0, E, pintura, [v1, v2, resp, p8, ab, vr, bal, sae, vp], { jamba: rosada2 }); w.rect(0, L, z0 - HONDO, z0, ripio);
    // escaparates de la administración
    for (const h of [v1, v2]) {
      cerco(w, h, 0.13, nogal, 0.05, 0, false); w.rect(h.s - h.an / 2 - 0.13, h.s + h.an / 2 + 0.13, h.z - 0.14, h.z, nogal, 0.08, 0.08); carpinteria(w, h, nogal, { filas: 1, hojas: 1, f: -0.16 });
      for (let i = 0; i < 4; i++) { const s = h.s - 0.36 + i * 0.24; w.rect(s - 0.09, s + 0.09, h.z + h.al - 0.36, h.z + h.al - 0.17, gris, -0.13); aro(w, s, h.z + h.al - 0.265, 0.065, -0.125); }
      baranda(w, h.s - h.an / 2, h.s + h.an / 2, h.z + 0.02, 0.0, { al: 0.95, lados: false });
    }
    rotulo(w, v2.s + 0.02, v2.z + 0.98, 0.92, 0.72, -0.12, (c2, W, Q) => { c2.fillStyle = '#7fb4cf'; c2.fillRect(W * 0.42, 0, W * 0.58, Q); c2.fillStyle = '#e8cfa0'; c2.beginPath(); c2.arc(W * 0.7, Q * 0.4, Q * 0.24, 0, 7); c2.fill(); letras(c2, 'LOTERÍA', W * 0.71, Q * 0.82, 60, W * 0.5, '#ffffff', 'Arial'); c2.fillStyle = '#f4f1e8'; c2.fillRect(0, 0, W * 0.38, Q * 0.45); letras(c2, 'PREMIO', W * 0.19, Q * 0.22, 60, W * 0.32, '#a03024', 'Arial'); c2.fillStyle = '#c23a2c'; c2.fillRect(0, Q * 0.56, W * 0.38, Q * 0.44); letras(c2, 'SUERTE', W * 0.19, Q * 0.78, 60, W * 0.32, '#ffffff', 'Arial'); });
    bola(...w.en(v1.s + 0.1, v1.z + 0.75, -0.13), 0.1, boj2, 0.42);
    w.rect(0.95, 5.35, zp - 0.02, zp + 0.5, chapa, 0.16, 0.03); rotulo(w, 3.15, zp - 0.02, 4.4, 0.52, 0.165, (c2, W, Q) => { c2.fillStyle = '#cdbd9b'; c2.fillRect(0, 0, W, Q); c2.fillStyle = '#e9c878'; c2.fillRect(0, 0, W, Q * 0.07); c2.shadowColor = '#6d4a1c'; c2.shadowBlur = 3; letras(c2, 'Loterías y', W * 0.31, Q * 0.56, 36, W * 0.24, '#fff3cf', 'Arial', 'italic bold'); letras(c2, 'Apuestas del Estado', W * 0.71, Q * 0.56, 36, W * 0.42, '#fff3cf', 'Arial', 'italic bold'); c2.strokeStyle = '#fff3cf'; c2.lineWidth = 3; c2.strokeRect(W * 0.443, Q * 0.18, W * 0.044, Q * 0.62); c2.fillStyle = '#fff3cf'; c2.beginPath(); c2.arc(W * 0.465, Q * 0.72, Q * 0.17, 0, 7); c2.fill(); });
    for (const s of [1.4, 2.7, 3.9, 5]) w.rect(s - 0.025, s + 0.025, zp - 0.08, zp + 0.52, gris, 0.15, 0.15);
    // respiradero del sótano, con su dintel
    w.rect(resp.s - 0.75, resp.s + 0.75, resp.z + 0.42, resp.z + 0.72, rosada2, 0.03, 0.03); w.rect(resp.s - 0.5, resp.s + 0.5, resp.z, resp.z + 0.42, negro, -0.2); reja(w, resp.s, resp.z, 1, 0.42, { trav: [0.9] });
    // azulejo de la iglesia de Santiago, en su arco
    rotulo(w, 0.78, g(0.78) + 1.75, 0.46, 0.95, 0.04, (c2, W, Q) => { c2.beginPath(); c2.moveTo(0, Q); c2.lineTo(0, W / 2); c2.arc(W / 2, W / 2, W / 2, Math.PI, 0); c2.lineTo(W, Q); c2.fillStyle = '#b98f66'; c2.fill(); c2.beginPath(); c2.moveTo(W * 0.1, Q * 0.96); c2.lineTo(W * 0.1, W / 2); c2.arc(W / 2, W / 2, W * 0.4, Math.PI, 0); c2.lineTo(W * 0.9, Q * 0.96); c2.fillStyle = '#f1ead9'; c2.fill(); c2.fillStyle = '#34507e'; c2.fillRect(W * 0.28, Q * 0.3, W * 0.44, Q * 0.12); c2.fillRect(W * 0.55, Q * 0.18, W * 0.16, Q * 0.22); ['IGLESIA', 'DE', 'SANTIAGO'].forEach((t, i) => letras(c2, t, W / 2, Q * (0.54 + i * 0.13), 84, W * 0.7, '#34507e')); }, true);
    // puerta del nº 8, con su cortina de tiras
    cerco(w, p8, 0.24, rosada3, 0.03, 0.05, false); w.rect(p8.s - 0.5, p8.s + 0.5, p8.z, p8.z + 2.15, nogal, -0.12); for (let s = p8.s - 0.48; s < p8.s + 0.48; s += 0.045) w.rect(s, s + 0.026, p8.z + 0.03, p8.z + 2.08, Math.round(s * 100) % 3 ? granate2 : robleO, -0.09 + 0.012 * Math.sin(s * 40), 0.02); w.rect(p8.s - 0.65, p8.s + 0.65, p8.z - 0.3, p8.z + 0.06, losa, 0.12, 0.3);
    placa(w, 7.32, p8.z + 2.52, 0.3, 0.3, ['8']); placa(w, 6.8, p8.z + 3.55, 0.27, 0.32, ['MANZANA', '2']); w.rect(6.52, 6.86, p8.z + 2.5, p8.z + 2.98, chapa, 0.14, 0.14);
    // ventana enrejada con guardapolvo y cruz
    for (const [a, b, p, q] of [[-0.72, -0.36, -0.05, 1.4], [0.36, 0.72, -0.05, 1.4], [-0.62, 0.62, 1.15, 1.55]]) w.rect(vr.s + a, vr.s + b, vr.z + p, vr.z + q, sill[1], 0.03, 0.03);
    for (const [m, y, f] of [[0.78, -0.12, 0.2], [0.72, -0.2, 0.14], [0.66, -0.28, 0.08]]) w.rect(vr.s - m, vr.s + m, vr.z + y, vr.z + y + 0.085, rosada2, f, f);
    carpinteria(w, vr, granate, { filas: 2 }); reja(w, vr.s, vr.z - 0.02, 0.98, 1.4, { f: 0.24, paso: 0.16, trav: [0.12, 0.5, 0.92] }); for (const k of [-0.49, 0.49]) for (const y of [0.15, 0.68, 1.27]) w.rect(vr.s + k - 0.012, vr.s + k + 0.012, vr.z + y, vr.z + y + 0.024, hierro, 0.24, 0.24);
    { const q = (s, y) => w.en(vr.s + s, vr.z + y, 0.235); hilo([q(-0.45, 1.38), q(-0.36, 1.52), q(-0.2, 1.55), q(-0.08, 1.72), q(0, 1.76), q(0.08, 1.72), q(0.2, 1.55), q(0.36, 1.52), q(0.45, 1.38)], 0.014, hierro); hilo([q(0, 1.36), q(0, 2.06)], 0.015, hierro); hilo([q(-0.1, 1.94), q(0.1, 1.94)], 0.015, hierro); }
    // La Abacería: puerta de madera y cristal, cartel, girasoles y tajo
    w.rect(ab.s - 0.95, ab.s + 1, ab.z + 2.2, ab.z + 2.5, rosada, 0.03, 0.03); for (let y = 0, i = 0; y < 2.2; y += 0.44, i++) for (const k of [-1, 1]) w.rect(Math.min(ab.s + k * 0.675, ab.s + k * (i % 2 ? 0.92 : 1.02)), Math.max(ab.s + k * 0.675, ab.s + k * (i % 2 ? 0.92 : 1.02)), ab.z + y + 0.01, ab.z + y + 0.43, sill[(i + (k > 0 ? 1 : 0)) % 4], 0.03, 0.03);
    carpinteria(w, ab, roble, { filas: 2, tabla: 0.3 }); w.rect(ab.s - 0.6, ab.s - 0.05, ab.z + 1.35, ab.z + 2.05, visillo, -0.17); bola(...w.en(ab.s - 0.35, ab.z + 1.0, -0.12), 0.09, flor); placa(w, ab.s + 0.1, ab.z + 2.24, 0.17, 0.22, ['8']);
    rotulo(w, ab.s + 0.15, ab.z + 2.78, 1.3, 0.62, 0.09, (c2, W, Q) => { c2.beginPath(); c2.moveTo(6, Q * 0.16); for (let x = 0; x <= W; x += W / 9) c2.lineTo(Math.min(W - 8, x + 8), Q * (0.05 + 0.07 * ((x * 7) % 3))); for (let y = 0.15; y < 0.9; y += 0.16) c2.lineTo(W - 6 - ((y * 100) % 3) * 9, Q * y); for (let x = W; x >= 0; x -= W / 9) c2.lineTo(Math.max(6, x - 8), Q * (0.95 - 0.06 * ((x * 5) % 3))); c2.closePath(); c2.fillStyle = '#7d3f22'; c2.fill(); c2.strokeStyle = '#4a2413'; c2.lineWidth = 8; c2.stroke(); c2.strokeStyle = 'rgba(60,28,14,.5)'; c2.lineWidth = 2; for (let y = 0.2; y < 0.9; y += 0.11) { c2.beginPath(); c2.moveTo(20, Q * y); c2.bezierCurveTo(W * 0.3, Q * (y - 0.05), W * 0.6, Q * (y + 0.05), W - 24, Q * y); c2.stroke(); } letras(c2, 'La Abacería de', W / 2, Q * 0.34, 70, W * 0.84, '#26120a', 'Georgia', 'italic bold'); letras(c2, 'Sepúlveda', W / 2, Q * 0.68, 78, W * 0.7, '#26120a', 'Georgia', 'italic bold'); }, true);
    for (const y of [1.45, 1.78]) { const q = w.en(ab.s - 0.86, ab.z + y, 0.06); tubo(q, w.en(ab.s - 0.86, ab.z + y, 0.1), 0.14, roble, 10); const o = new THREE.Shape(); o.absarc(ab.s - 0.86, ab.z + y, 0.14, 0, 6.2832); w.forma(o, roble, 0.1); }
    w.rect(ab.s + 0.78, ab.s + 1.1, ab.z + 1.05, ab.z + 1.95, gris, 0.12, 0.12); for (const y of [1.28, 1.72]) { w.rect(ab.s + 0.83, ab.s + 1.05, ab.z + y - 0.17, ab.z + y + 0.17, nogal, 0.13); const o = new THREE.Shape(); o.absarc(ab.s + 0.94, ab.z + y, 0.1, 0, 6.2832); w.forma(o, flor, 0.14); const i = new THREE.Shape(); i.absarc(ab.s + 0.94, ab.z + y, 0.045, 0, 6.2832); w.forma(i, nogal, 0.15); }
    w.rect(ab.s + 0.8, ab.s + 1.05, ab.z + 2.3, ab.z + 2.65, chapa, 0.13, 0.13); { const q = w.en(ab.s + 1.05, 0, 0.45), y = g(10.4); tubo([q[0], q[1], y - 0.2], [q[0], q[1], y + 0.08], 0.22, viga, 10); tubo([q[0], q[1], y], [q[0], q[1], y + 1.02], 0.07, viga, 8); tubo([q[0], q[1], y + 0.5], [q[0], q[1], y + 0.72], 0.13, viga, 8); tubo([q[0], q[1], y + 0.98], [q[0], q[1], y + 1.05], 0.16, roble, 8); disco(q[0], q[1], y + 1.05, 0.16, roble); }
    { const a = w.en(ab.s - 0.95, ab.z + 0.02, 0.75), b = w.en(ab.s - 0.4, ab.z + 0.02, 0.55), c3 = w.en(ab.s - 0.42, ab.z + 1.15, 0.32), d = w.en(ab.s - 0.97, ab.z + 1.15, 0.5), m = lienzo(0.6, 1.15, (c2) => { c2.fillStyle = '#7a4526'; c2.fillRect(0, 0, 1, 2); c2.fillStyle = '#1f2422'; c2.fillRect(0.05, 0.05, 0.5, 1.05); c2.strokeStyle = '#d9d6c8'; c2.lineWidth = 0.014; for (let y = 0.16; y < 1; y += 0.075) { c2.beginPath(); c2.moveTo(0.1, y); c2.lineTo(entre(0.36, 0.5), y); c2.stroke(); } }, 220); const q = [a, b, c3, d]; malla(q, m, (p) => [[0, 0], [1, 0], [1, 1], [0, 1]][q.indexOf(p)]); }
    // planta alta
    cerco(w, bal, 0.16, rosada3, 0.02, 0, false); carpinteria(w, bal, granate2, { filas: 2, tabla: 0.28, cortina: 0.9 }); baranda(w, bal.s - 0.56, bal.s + 0.56, bal.z - 0.02, 0.05, { al: 1.05, lados: false }); w.rect(bal.s - 0.6, bal.s + 0.6, bal.z + 0.99, bal.z + 1.05, hierro, 0.07, 0.05);
    w.rect(sae.s - 0.18, sae.s + 0.18, sae.z, sae.z + 0.62, negro, -0.2); reja(w, sae.s, sae.z, 0.34, 0.5, { f: -0.1, paso: 0.06, trav: [0.95] }); carpinteria(w, vp, granate2, { filas: 1, cortina: 0.6 }); baranda(w, vp.s - 0.36, vp.s + 0.36, vp.z, -0.03, { al: 0.32, lados: false });
    // sillares, alero de canecillos, canalones y cables
    esquina(w, 0, 1, g(0) - 0.5, E - 0.35, { corto: 0.3, largo: 0.5 }); esquina(w, L, -1, g(L) - 0.5, E - 0.3, { corto: 0.5, largo: 0.95 });
    const s = pano(A2, A3); alero(w, E); alero(s, E); canalon(w, E - 0.02, 0.72); canalon(s, E - 0.02, 0.72);
    bajante(w, 0.42, g(0.4), E - 0.05, 0.7); bajante(w, 10.55, g(10.5), E - 0.05, 0.7);
    hilo([w.en(0.55, E - 0.6, 0.05), w.en(3, E - 0.48, 0.05), w.en(6, E - 0.5, 0.05), w.en(9.2, E - 0.45, 0.05), w.en(10.5, E - 0.6, 0.12)]); hilo([w.en(0.6, E - 0.6, 0.06), w.en(0.62, zp + 0.3, 0.06), w.en(0.55, g(0.6) + 2.2, 0.06)], 0.025); hilo([w.en(7.9, E - 0.5, 0.06), w.en(8.7, E - 1.05, 0.05), w.en(10.4, E - 1.75, 0.08), w.en(10.35, ab.z + 2.6, 0.06)]);
    w.rect(0.6, 0.86, zp - 0.1, zp + 0.25, chapa, 0.13, 0.13);

    // ---- costado a San Gil: balcón corrido de madera, balcón de forja y mampostería ----
    const zc = gs - 0.6, Hs = E - zc, b1 = gb + 2.75, b2 = E - 2.75;
    const q1 = { s: 1.75, z: b1, an: 0.95, al: 2.1 }, q2 = { s: 4.55, z: b1 + 0.95, an: 0.75, al: 1.05, jamba: blanco }, q3 = { s: 3.1, z: b2, an: 0.95, al: 2.05 }, q4 = { s: 6.9, z: b2, an: 0.9, al: 2 }, q5 = { s: 7.2, z: b1 + 0.3, an: 0.8, al: 1.5 };
    const ripiado = lienzo(s.L, Hs, (c2) => {
      revoca(c2, s.L, Hs, '#a98f6c', { fuerza: 1.6 });
      for (let i = 0; i < s.L * Hs * 16; i++) { c2.fillStyle = ['#c2a57d', '#b39468', '#98794f', '#cdb48e', '#a98058'][Math.floor(azar() * 5)]; c2.beginPath(); c2.ellipse(azar() * s.L, azar() * Hs, entre(0.08, 0.24), entre(0.06, 0.14), entre(-0.3, 0.3), 0, 7); c2.fill(); }
      for (const [x, y, rx, ry] of [[2.2, b1 - zc + 1.4, 1.7, 1.5], [2.4, b2 - zc + 1.3, 2.4, 1.2], [6.6, b2 - zc + 1.2, 1.7, 1.1]]) desconchon(c2, x, y, rx, ry, 'rgba(197,176,142,.88)');
      c2.strokeStyle = 'rgba(70,48,28,.45)'; c2.lineWidth = 0.02; for (let i = 0; i < 5; i++) grieta(c2, azar() * s.L, azar() * Hs, 1.5);
    });
    pared(s, zc, E, ripiado, [q1, q2, q3, q4, q5], { jamba: rosada2 }); s.rect(0, s.L, zc - HONDO, zc, ripio); esquina(s, 0, 1, gb - 0.6, E - 0.3, { corto: 0.5, largo: 0.9 });
    s.rect(0.6, s.L, b1 - 0.95, b1 - 0.72, rosada2, 0.1, 0.1);
    carpinteria(s, q1, granate, { filas: 2, tabla: 0.35, cortina: 0.8 }); carpinteria(s, q2, blanco, { filas: 1, hojas: 1, f: -0.1 }); for (const h of [q3, q4]) { carpinteria(s, h, granate, { filas: 2, tabla: 0.35 }); } carpinteria(s, q5, granate, { filas: 2 });
    repisa(s, 0.85, 3.3, b1, 0.6, viga); baranda(s, 0.85, 3.3, b1, 0.6);
    s.rect(0.55, s.L - 0.2, b2 - 0.1, b2, viga, 0.95, 0.95); s.rect(0.55, s.L - 0.2, b2 - 0.16, b2 - 0.02, viga, 1.0, 0.08); for (let x = 0.75; x < s.L - 0.2; x += 0.72) { s.rect(x - 0.08, x + 0.08, b2 - 0.32, b2 - 0.1, viga, 0.92, 0.92); s.rect(x - 0.08, x + 0.08, b2 - 0.46, b2 - 0.32, viga, 0.5, 0.5); } baranda(s, 0.6, s.L - 0.25, b2, 0.93);
    { const q = [[4.05, b2 + 0.95], [4.05, b2 + 0.2], [5.2, b2 + 0.2], [5.2, b2 + 0.95]]; for (const [k0, k1, m] of [[0, 0.25, rojo], [0.25, 0.75, gualda], [0.75, 1, rojo]]) s.rect(q[0][0], q[2][0], q[1][1] + 0.75 * k0, q[1][1] + 0.75 * k1, m, 0.985, 0.01); }
    for (const x of [1.1, 1.5, 2.7]) { const q = s.en(x, b2, 0.78); maceta(q[0], q[1], b2, 0.1, 0.18, barro, 0.22); }
    placa(s, 0.62, gb + 1.55, 0.5, 0.75, ['CALLE', 'SAN', 'GIL'], '#efe8d6', '#7a2a22'); farol(s, 4.3, gb + 1.35); hilo([s.en(0.1, b2 - 0.35, 0.08), s.en(2, b2 - 0.75, 0.06), s.en(3.9, b2 - 1.2, 0.06), s.en(4, b1 - 0.6, 0.06), s.en(6.5, b1 - 1.2, 0.06)]);

    // ---- cubierta: cae a la plaza de España, al Trigo y a San Gil, y muere contra el nº 24 ----
    const R1 = [4.45, 11.3, E + 2.1], R2 = [2.9, 6, E + 2.1], ea = [-0.25, 15.95, E], eb = [-7.35, 5.45, E];
    faldon([ea, eb, R2, R1]); faldon([[5.2, 15.25, E], ea, R1]); faldon([eb, [2, 1.02, E], R2]);
    malla([[2, 1.02, E], [3.2, 6.8, E], R2], ripio, (p) => [p[1] / 4, p[2] / 4]); muro(A3, A4, zc - HONDO, E, ripio); muro(A4, A5, zc - HONDO, E, ripio); muro(A5, A0, zc - HONDO, E, ripio);
    malla([[...A4, E], [...A5, E], R1, R2], ripio, (p) => [p[1] / 4, p[2] / 4]); malla([[...A5, E], [5.2, 15.25, E], R1], ripio, (p) => [p[1] / 4, p[2] / 4]);
    { const [x, y] = [1.6, 7.2], h = E + 1.4; for (const [a, b] of [[[x - 0.3, y + 0.3], [x - 0.3, y - 0.3]], [[x - 0.3, y - 0.3], [x + 0.3, y - 0.3]], [[x + 0.3, y - 0.3], [x + 0.3, y + 0.3]], [[x + 0.3, y + 0.3], [x - 0.3, y + 0.3]]]) muro(a, b, h - 1, h + 0.9, revocoL); for (const k of [-1, 1]) malla([[x + 0.38 * k, y - 0.38, h + 0.9], [x + 0.38 * k, y + 0.38, h + 0.9], [x, y + 0.38, h + 1.3], [x, y - 0.38, h + 1.3]], tejaB[1], () => [0, 0]); }
  }
  // ============ nº 9: revoco despiezado, con la persiana verde sobre el balcón ============
  function nueve(g) {
    const w = pano(N1, N2), L = w.L, H = 7.75, E = g + H, z0 = g - 0.3, y = (z) => z + 0.3;
    const d = { s: 3.72, z: g + 0.06, an: 2.15, al: 2.32 }, b1 = { s: 3.7, z: g + 3.2, an: 1.05, al: 1.95 }, b2 = { s: 3.65, z: g + 5.62, an: 1, al: 1.62 };
    const pintura = lienzo(L, H + 0.3, (c2) => {
      revoca(c2, L, H + 0.3, '#e6c79c', { fuerza: 0.45, lluvia: 0.3 }); const linea = 'rgba(158,96,66,.75)', rosa = '#e3ae86', salmon = '#d38e68';
      const raya = (x0, y0, x1, y1, an = 0.022, col = linea) => { c2.strokeStyle = col; c2.lineWidth = an; c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.stroke(); };
      // sillares del campo
      let fila = 0; for (let v = 3.02; v < 7.3; v += 0.43, fila++) { raya(0.62, y(v), L - 0.62, y(v), 0.014); for (let x = 0.62 + (fila % 2 ? 0.35 : 0.75); x < L - 0.7; x += 0.78 + 0.08 * (fila % 3)) raya(x, y(v), x, y(Math.min(7.3, v + 0.43)), 0.014); }
      // fajas rosadas: esquinas, impostas y cercos
      c2.fillStyle = rosa; for (const x of [0, L - 0.62]) c2.fillRect(x, y(2.72), 0.62, 5); for (const [a, b] of [[2.72, 3.0], [5.18, 5.48], [7.32, 7.75]]) c2.fillRect(0, y(a), L, b - a); c2.fillRect(b1.s - 0.8, y(3), 1.6, 2.42); c2.fillRect(b2.s - 0.78, y(5.4), 1.56, 2.02);
      for (const x of [0.62, L - 0.62]) raya(x, y(3), x, y(7.32)); for (const v of [2.72, 3.0, 5.18, 5.48, 7.32]) raya(v > 3.1 && v < 7 ? 0.62 : 0, y(v), v > 3.1 && v < 7 ? L - 0.62 : L, y(v)); for (let v = 3.05; v < 7.4; v += 0.52) for (const x of [0, L - 0.62]) raya(x, y(v), x + 0.62, y(v)); for (const [a, b] of [[2.72, 3.0], [5.18, 5.48], [7.32, 7.75]]) for (let x = 0.75; x < L - 0.3; x += 0.86) raya(x, y(a), x, y(b));
      for (const [h, m, t] of [[b1, 0.8, 5.42], [b2, 0.78, 7.4]]) { raya(h.s - m, y(h.z - g - 0.2), h.s - m, y(t)); raya(h.s + m, y(h.z - g - 0.2), h.s + m, y(t)); raya(h.s - m, y(t), h.s + m, y(t)); }
      // bajo: casetones salmón y zócalo gris
      c2.fillStyle = salmon; c2.fillRect(0, y(0.95), L, 1.77); c2.fillStyle = '#a29b8d'; c2.fillRect(0, 0, L, y(0.95)); raya(0, y(0.95), L, y(0.95), 0.03);
      for (let v = 0.98, i = 0; v < 2.6; v += 0.58, i++) for (let x = i % 2 ? -0.5 : 0.04; x < L; x += 1.12) { c2.strokeStyle = 'rgba(140,70,46,.8)'; c2.lineWidth = 0.02; c2.strokeRect(x + 0.03, y(v + 0.03), 1.06, 0.52); c2.strokeStyle = 'rgba(238,190,160,.8)'; c2.strokeRect(x + 0.13, y(v + 0.12), 0.86, 0.34); c2.strokeStyle = 'rgba(140,70,46,.7)'; c2.strokeRect(x + 0.16, y(v + 0.15), 0.8, 0.28); }
      for (let i = 0; i < 160; i++) { c2.fillStyle = 'rgba(90,88,80,.12)'; c2.fillRect(azar() * L, azar() * y(0.95), entre(0.05, 0.4), entre(0.02, 0.1)); } for (const v of [0.45]) raya(0, y(v), L, y(v), 0.012, 'rgba(70,66,58,.5)');
      c2.strokeStyle = 'rgba(40,34,30,.85)'; c2.lineWidth = 0.04; c2.beginPath(); c2.moveTo(0, y(2.78)); c2.bezierCurveTo(L * 0.3, y(2.66), L * 0.7, y(2.7), L - 0.1, y(2.76)); c2.stroke();
    });
    pared(w, z0, E, pintura, [d, b1, b2], { jamba: rosada }); w.rect(0, L, z0 - HONDO, z0, ripio);
    // portada
    w.rect(d.s - 1.45, d.s - 1.075, g - 0.2, g + 2.72, rosada3, 0.05, 0.05); w.rect(d.s + 1.075, d.s + 1.45, g - 0.2, g + 2.72, rosada3, 0.05, 0.05); w.rect(d.s - 1.075, d.s + 1.075, d.z + 2.32, g + 2.72, rosada3, 0.05, 0.05);
    const h1 = { ...d, s: d.s - 0.64, an: 0.87 }, h2 = { ...d, s: d.s + 0.45, an: 1.25 }; puerta(w, h1, vieja, nogal, { hojas: 1, cols: 2, filas: [0.25, 0.25, 0.25, 0.25] }); w.rect(d.s - 0.2, d.s - 0.13, d.z, d.z + 2.32, nogal, -0.08, 0.1);
    w.rect(h2.s - 0.63, h2.s + 0.63, d.z, d.z + 2.32, pino, -0.17, 0.05); for (let s = h2.s - 0.5; s < h2.s + 0.6; s += 0.18) w.rect(s - 0.006, s + 0.006, d.z, d.z + 2.32, vieja, -0.165); for (const v of [0.18, 1.15, 2.12]) for (let s = h2.s - 0.55; s < h2.s + 0.6; s += 0.1) w.rect(s - 0.02, s + 0.02, d.z + v - 0.02, d.z + v + 0.02, hierro, -0.15, 0.02); w.rect(h2.s + 0.05, h2.s + 0.35, d.z + 0.95, d.z + 0.99, hierro, -0.12, 0.05); aro(w, h1.s + 0.05, d.z + 1.15, 0.06, -0.09);
    placa(w, d.s + 0.02, g + 2.47, 0.24, 0.24, ['9']); { const q = w.en(d.s, g + 2.86, 0.16); tubo(q, [q[0], q[1], q[2] + 0.22], [0.05, 0.085], luz, 4); tubo([q[0], q[1], q[2] + 0.22], [q[0], q[1], q[2] + 0.3], [0.1, 0.02], hierro, 4); w.rect(d.s - 0.02, d.s + 0.02, g + 3.05, g + 3.12, hierro, 0.16, 0.16); }
    // balcones y persianas de tiras
    const tiras = lienzo(1, 1, (c2) => { c2.fillStyle = '#7f9a5c'; c2.fillRect(0, 0, 1, 1); for (let v = 0; v < 1; v += 0.04) { c2.fillStyle = 'rgba(48,70,34,.55)'; c2.fillRect(0, v, 1, 0.012); c2.fillStyle = 'rgba(196,210,150,.3)'; c2.fillRect(0, v + 0.02, 1, 0.01); } c2.fillStyle = 'rgba(40,60,30,.5)'; for (const x of [0.12, 0.5, 0.88]) c2.fillRect(x, 0, 0.012, 1); }, 256);
    const persiana = (s, an, linea) => { let v = 0; for (let i = 1; i < linea.length; i++) { const [za, fa] = linea[i - 1], [zb, fb] = linea[i], l = Math.hypot(zb - za, fb - fa), q = [w.en(s - an / 2, za, fa), w.en(s + an / 2, za, fa), w.en(s + an / 2, zb, fb), w.en(s - an / 2, zb, fb)], v0 = v, uv = [[0, v0], [1, v0], [1, v0 + l], [0, v0 + l]].map(([a, b]) => [a, b % 1]); if (uv[2][1] < uv[0][1]) uv[2][1] = uv[3][1] = 1; malla(q, tiras, (p) => uv[q.indexOf(p)]); v = (v + l) % 1; } };
    carpinteria(w, b1, robleO, { filas: 2, tabla: 0.35 }); repisa(w, b1.s - 0.95, b1.s + 0.95, b1.z, 0.62); baranda(w, b1.s - 0.95, b1.s + 0.95, b1.z, 0.62, { cenefa: false }); { const t = b1.z + b1.al; persiana(b1.s - 0.02, 1, [[t - 0.02, -0.04], [t - 0.3, 0.08], [t - 0.55, 0.26], [t - 0.76, 0.46], [b1.z + 1.03, 0.68], [b1.z + 0.8, 0.7], [b1.z + 0.5, 0.7], [b1.z + 0.24, 0.69]]); }
    carpinteria(w, b2, robleO, { filas: 2, tabla: 0.35 }); { const t = b2.z + b2.al; persiana(b2.s, 0.98, [[t - 0.01, -0.06], [t - 0.45, -0.05], [t - 0.95, -0.05]]); } baranda(w, b2.s - 0.52, b2.s + 0.52, b2.z, 0.02, { al: 0.98, cenefa: false, lados: false });
    // alero de teja, canalón y contadores junto a la Casa Consistorial
    bocas(w, E - 0.06, 0.3); canalon(w, E + 0.03, 0.5); bajante(w, 0.08, g, E, 0.48); for (const v of [3.62, 3.25]) w.rect(L - 0.36, L - 0.12, g + v, g + v + 0.3, chapa, 0.13, 0.13); w.rect(L - 0.3, L - 0.2, g + 4.3, g + 5, negro, 0.08, 0.08);
    // volumen: medianil a San Gil, trasera y cubierta a dos aguas
    const este = pano(N4, N1), Zc = E + 2.6, R1 = [-0.45, -1.85, Zc], R2 = [-5.75, -5.4, Zc], m = lienzo(este.L, H + 3, (c2, a, b) => revoca(c2, a, b, '#c9ac80', { fuerza: 1.6, grietas: 5 })), h1e = { s: este.L - 2.6, z: g + 3.3, an: 0.8, al: 1.15 }, h2e = { s: este.L - 6, z: g + 5.6, an: 0.7, al: 1 };
    pared(este, z0, z0 + H + 3, m, [h1e, h2e], { cima: [[este.L, E], [este.L - 5.9, Zc], [0, E]] }); este.rect(0, este.L, z0 - HONDO, z0, ripio); for (const h of [h1e, h2e]) { cerco(este, h, 0.14, rosada2, 0.03); carpinteria(este, h, granate, { filas: 2 }); }
    const tras = pano(N3, N4); pared(tras, z0, E, lienzo(tras.L, H, (c2, a, b) => revoca(c2, a, b, '#cdb084', { fuerza: 1.2 }), 50), [1.6, 4.8].flatMap((s) => [1, 3.6, 5.9].map((v) => ({ s, z: g + v, an: 0.9, al: 1.2 })))); tras.rect(0, tras.L, z0 - HONDO, z0, ripio); for (const s of [1.6, 4.8]) for (const v of [1, 3.6, 5.9]) carpinteria(tras, { s, z: g + v, an: 0.9, al: 1.2 }, robleO, { filas: 2 });
    muro(N2, N3, z0 - HONDO, E, ripio); malla([[...N2, E], [...N3, E], R2], ripio, (p) => [p[1] / 4, p[2] / 4]);
    faldon([[...w.en(-0.15, 0, 0.42).slice(0, 2), E + 0.02], [...w.en(L, 0, 0.42).slice(0, 2), E + 0.02], R2, R1]); faldon([[...tras.en(0, 0, 0.4).slice(0, 2), E], [...tras.en(tras.L + 0.15, 0, 0.4).slice(0, 2), E], R1, R2]);
  }

  // ============ Casa Consistorial ============
  const escudoTx = (() => { // cartela barroca con castillos y leones, en piedra
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 480; const g = cv.getContext('2d'), hoja = (k) => { g.beginPath(); g.moveTo(192, 20); g.bezierCurveTo(192 + k * 60, 0, 192 + k * 110, 34, 192 + k * 176, 26); g.bezierCurveTo(192 + k * 150, 76, 192 + k * 190, 110, 192 + k * 164, 160); g.bezierCurveTo(192 + k * 190, 210, 192 + k * 186, 270, 192 + k * 150, 300); g.bezierCurveTo(192 + k * 170, 360, 192 + k * 120, 390, 192 + k * 76, 400); g.bezierCurveTo(192 + k * 60, 450, 192 + k * 20, 440, 192, 470); g.closePath(); };
    for (const k of [-1, 1]) { hoja(k); g.fillStyle = '#d3a67d'; g.fill(); g.strokeStyle = '#8c6241'; g.lineWidth = 7; g.stroke(); }
    g.strokeStyle = '#9a6f4c'; g.lineWidth = 9; for (const k of [-1, 1]) for (const [x, y, r] of [[142, 60, 24], [148, 130, 18], [150, 235, 22], [118, 345, 24], [60, 40, 16]]) { g.beginPath(); g.arc(192 + k * x, y, r, 0, 5); g.stroke(); }
    const esc = () => { g.beginPath(); g.moveTo(88, 78); g.lineTo(296, 78); g.lineTo(296, 270); g.bezierCurveTo(296, 350, 230, 380, 192, 405); g.bezierCurveTo(154, 380, 88, 350, 88, 270); g.closePath(); }; esc(); g.fillStyle = '#e4bd94'; g.fill(); g.strokeStyle = '#7f573a'; g.lineWidth = 9; g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(192, 78); g.lineTo(192, 400); g.moveTo(88, 222); g.lineTo(296, 222); g.stroke();
    const castillo = (x, y) => { g.fillStyle = '#a57852'; g.fillRect(x - 32, y, 64, 36); for (const k of [-24, 0, 24]) { g.fillRect(x + k - 9, y - (k ? 26 : 44), 18, 50); for (const j of [-7, 3]) g.fillRect(x + k + j, y - (k ? 34 : 52), 5, 9); } g.fillStyle = '#6f4a30'; g.fillRect(x - 6, y + 14, 12, 22); }, leon = (x, y) => { g.strokeStyle = '#a57852'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 18, y + 40); g.quadraticCurveTo(x - 6, y + 6, x + 8, y - 16); g.moveTo(x + 4, y); g.lineTo(x + 32, y - 6); g.moveTo(x - 8, y + 18); g.lineTo(x + 20, y + 36); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(x - 20, y + 34); g.quadraticCurveTo(x - 46, y + 10, x - 26, y - 24); g.stroke(); g.fillStyle = '#a57852'; g.beginPath(); g.arc(x + 12, y - 28, 15, 0, 7); g.fill(); };
    castillo(140, 158); leon(244, 158); leon(140, 280); castillo(244, 282); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return lam({ map: t, transparent: true, alphaTest: 0.4 });
  })();
  function consistorial(g) {
    const w = pano(N2, C2), L = w.L, H = 7.9, E = g + H, z0 = g - 0.3, m = L / 2, ejes = [1.75, 4.3, 10.55, 13.1], bajas = ejes.map((s) => ({ s, z: g + 1.08, an: 1.08, al: 2.0 })), altas = ejes.map((s) => ({ s, z: g + 4.22, an: 1.08, al: 2.3 })), d = { s: m, z: g + 0.12, an: 1.95, al: 2.78 }, bc = { s: m, z: g + 4.22, an: 1.45, al: 2.35 };
    pared(w, z0, E, lienzo(L, H + 0.3, (c2) => {
      revoca(c2, L, H + 0.3, '#e7cba2', { fuerza: 1, grietas: 2, lluvia: 1.6 }); c2.fillStyle = '#d9a982'; c2.fillRect(0, 0, L, 1.3);
      for (let v = 0, i = 0; v < 1.28; v += 0.62, i++) for (let x = i ? -0.4 : 0; x < L;) { const an = entre(0.9, 1.5); c2.fillStyle = `rgba(${azar() < 0.5 ? '255,214,178' : '150,92,60'},${entre(0.06, 0.26)})`; c2.fillRect(x, v, an, 0.62); c2.strokeStyle = 'rgba(120,74,48,.6)'; c2.lineWidth = 0.02; c2.strokeRect(x, v, an, 0.62); x += an; }
      desconchon(c2, 12.2, 7.35, 1.3, 0.35, 'rgba(206,150,108,.55)'); desconchon(c2, 1.75, 1.05, 0.55, 0.3, 'rgba(140,118,84,.7)'); desconchon(c2, 6, 7.4, 0.9, 0.2, 'rgba(208,156,112,.45)');
    }), [...bajas, ...altas, d, bc], { jamba: rosada2, fondo: 0.3 }); w.rect(0, L, z0 - HONDO, z0, ripio); w.rect(0, L, g + 0.96, g + 1.02, rosada2, 0.05, 0.05);
    // cercos moldurados de dos resaltos
    const molde = (h, abajo) => { cerco(w, h, 0.24, rosada, 0.05, 0, false); const a = h.s - h.an / 2 - 0.24, b = h.s + h.an / 2 + 0.24, q = h.z + h.al + 0.24; w.rect(a - 0.1, a, abajo, q + 0.1, rosada3, 0.1, 0.1); w.rect(b, b + 0.1, abajo, q + 0.1, rosada3, 0.1, 0.1); w.rect(a, b, q, q + 0.1, rosada3, 0.1, 0.1); w.rect(a - 0.14, b + 0.14, q + 0.1, q + 0.15, rosada2, 0.13, 0.13); };
    for (const h of bajas) { molde(h, g + 1.02); carpinteria(w, h, roble, { filas: 3, tabla: 0.3, f: -0.24 }); reja(w, h.s, h.z, 1.08, 2.0, { f: -0.04 }); }
    for (const h of altas) { molde(h, g + 4.1); carpinteria(w, h, roble, { filas: 3, tabla: 0.32, f: -0.24, cortina: 1 }); baranda(w, h.s - 0.54, h.s + 0.54, h.z, -0.02, { al: 0.98, bola: true, lados: false }); }
    // imposta entre plantas y cornisa bajo el alero
    for (const [a, b, f] of [[3.62, 3.72, 0.05], [3.72, 3.98, 0.08], [3.98, 4.1, 0.15]]) for (const [s0, s1] of [[0, m - 1.95], [m + 1.95, L]]) w.rect(s0, s1, g + a, g + b, b > 3.9 && b < 4 ? rosada : rosada2, f, f);
    for (const [a, b, f] of [[7.18, 7.3, 0.06], [7.3, 7.46, 0.13], [7.46, 7.62, 0.22], [7.62, 7.78, 0.32]]) w.rect(-0.02, L + 0.02, g + a, g + b, a > 7.4 ? rosada2 : rosada, f, f);
    // portada: jambas, inscripción, ménsulas y balcón de piedra
    molde(d, g); puerta(w, d, nogal, nogal2, { filas: [0.3, 0.14, 0.34, 0.14], f: -0.24 }); w.rect(m - 0.06, m + 0.2, g + 1.02, g + 1.07, gris, -0.17, 0.02); w.rect(m - 1.25, m + 1.25, g - 0.1, g + 0.12, losa, 0.35, 0.6); placa(w, m, g + 3.0, 0.24, 0.26, ['1'], '#e9d2b4', '#4a3a30');
    rotulo(w, m, g + 3.38, 2.75, 0.36, 0.115, (c2, W, Q) => { c2.fillStyle = '#dcb48e'; c2.fillRect(0, 0, W, Q); c2.strokeStyle = '#b0805a'; c2.lineWidth = 5; c2.strokeRect(3, 3, W - 6, Q - 6); letras(c2, 'CASA  CONSISTORIAL', W / 2 + 1, Q * 0.56 + 1, 44, W * 0.88, '#f3d8b8'); letras(c2, 'CASA  CONSISTORIAL', W / 2, Q * 0.55, 44, W * 0.88, '#9c6d4a'); });
    for (const k of [-1, 1]) { const s = m + k * 1.62; for (const [a, b, f, an] of [[2.72, 2.84, 0.1, 0.13], [2.84, 3.0, 0.2, 0.16], [3.0, 3.3, 0.16, 0.13], [3.3, 3.55, 0.26, 0.14], [3.55, 3.76, 0.42, 0.17], [3.76, 3.86, 0.52, 0.2]]) w.rect(s - an, s + an, g + a, g + b, rosada, f, f); for (const [v, f] of [[2.92, 0.2], [3.62, 0.42]]) tubo(w.en(s - 0.18, g + v, f), w.en(s + 0.18, g + v, f), 0.075, rosada3, 8); }
    for (const [a, b, f, an, mt] of [[3.86, 3.95, 0.72, 1.95, rosada2], [3.95, 4.05, 0.8, 2.0, musgo], [4.05, 4.18, 0.9, 2.08, musgo]]) w.rect(m - an, m + an, g + a, g + b, mt, f, f);
    molde(bc, g + 4.18); carpinteria(w, bc, roble, { filas: 3, tabla: 0.32, f: -0.24, cortina: 0.5 }); baranda(w, m - 1.98, m + 1.98, g + 4.18, 0.82, { al: 1.05, bola: true }); for (const k of [-1, 1]) { const q = w.en(m + k * 1.5, 0, 0.5); maceta(q[0], q[1], g + 4.18, 0.17, 0.25, barro, 0.2); cuadro(w, m + k * 1.72 - 0.52, m + k * 1.72 + 0.52, g + 5.32, g + 6.6, 0.05, escudoTx); cuadro(w, m + k * 1.72 - 0.5, m + k * 1.72 + 0.5, g + 5.34, g + 6.58, 0.1, escudoTx); }
    // banderas caídas sobre el mástil: Castilla y León, España y Sepúlveda
    const bandera = (s, color, incl = 0) => {
      const en = (u, h) => { const c0 = w.en(s + incl * h, g + 4.5 + h, 0.86 + h * 0.13); void u; return c0; }; hilo([en(0, 0), en(0, 2.75)], 0.024, nogal); bola(...en(0, 2.8), 0.045, gris);
      const F = 9, K = 8, pt = (i, j) => { const u = i / F, v = j / K, y = 2.65 - v * 2.05 - u * 0.1 * v, an = 0.04 + 0.62 * Math.pow(v, 0.8); return w.en(s + incl * y + 0.03 + u * an, g + 4.5 + y - (i % 2 ? 0.03 * v : 0), 0.9 + y * 0.13 + (i % 2 ? 0.075 : -0.045) * (0.3 + v)); };
      for (let i = 0; i < F; i++) for (let j = 0; j < K; j++) malla([pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), pt(i, j)], color(i / F, j / K), () => [0, 0]);
    };
    bandera(m - 1.55, (u, v) => (v < 0.36 ? (u < 0.5 ? carmesi : claro) : v > 0.55 && v < 0.85 && u > 0.2 && u < 0.7 ? morado : u > 0.75 && v < 0.6 ? carmesi : claro)); bandera(m - 0.2, (u, v) => { const k = u * 0.85 + v * 0.18; return k < 0.24 ? rojo : k < 0.66 ? gualda : rojo; }, 0.05); bandera(m + 1.35, () => carmesi, 0.02);
    for (const s of [3.02, 11.82]) farol(w, s, g + 3.55);
    esquina(w, 0, 1, g + 1.05, E - 0.75, { corto: 0.2, largo: 0.36, mats: [rosada, rosada2, rosada3] }); esquina(w, L, -1, g + 1.05, E - 0.75, { corto: 0.2, largo: 0.36, mats: [rosada, rosada2, rosada3] });
    bocas(w, E - 0.06, 0.42); canalon(w, E + 0.04, 0.6, 0, L, c('#4a5254')); bajante(w, 0.12, g, E, 0.58, c('#5b6468')); bajante(w, L - 0.14, g, E, 0.58, c('#5b6468')); w.rect(L - 0.62, L - 0.28, g + 2.7, g + 3.15, chapa, 0.16, 0.16); for (const s of [L - 0.36, L - 0.46]) tubo(w.en(s, g + 0.1, 0.05), w.en(s, g + 2.7, 0.05), 0.025, plomo, 5);
    // bancos de piedra y maceteros redondos con boj
    for (const s of [3.05, 11.8]) { w.rect(s - 0.82, s + 0.82, g + 0.4, g + 0.54, pretil, 0.92, 0.46); for (const k of [-0.55, 0.55]) w.rect(s + k - 0.13, s + k + 0.13, g - 0.1, g + 0.4, pretil, 0.86, 0.34); }
    for (const s of [m - 1.85, m + 1.85]) { const q = w.en(s, 0, 1.05); maceta(q[0], q[1], g - 0.05, 0.56, 0.52, losa, 0.62); bola(q[0], q[1], g + 1.05, 0.3, boj, 0.42); }
    // trasera, medianiles y cubierta con sus claraboyas
    const tras = pano(C3, N3), Zc = E + 2.55, R1 = [-5.75, -5.4, Zc], R2 = [-18.65, -13.38, Zc], vt = [1.8, 5, 8.2, 11.4, 14].flatMap((s) => [1, 4.3].map((v) => ({ s, z: g + v, an: 1, al: 1.6 })));
    pared(tras, z0, E, lienzo(tras.L, H, (c2, a, b) => revoca(c2, a, b, '#d8bb90', { fuerza: 1.1 }), 45), vt); tras.rect(0, tras.L, z0 - HONDO, z0, ripio); for (const h of vt) { cerco(tras, h, 0.14, rosada2, 0.03); carpinteria(tras, h, roble, { filas: 3 }); }
    for (const [a, b, r] of [[C2, C3, R2], [N3, N2, R1]]) { muro(a, b, z0 - HONDO, E, revocoL); malla([[...a, E], [...b, E], r], revocoL, () => [0, 0]); }
    const f0 = [...w.en(0, 0, 0.52).slice(0, 2), E + 0.03], f1 = [...w.en(L, 0, 0.52).slice(0, 2), E + 0.03]; faldon([f0, f1, R2, R1]); faldon([[...tras.en(0, 0, 0.4).slice(0, 2), E], [...tras.en(tras.L, 0, 0.4).slice(0, 2), E], R1, R2]);
    const enF = (u, v, alto) => { const p = f0.map((q, i) => q + (f1[i] - q) * u), r = R1.map((q, i) => q + (R2[i] - q) * u); return p.map((q, i) => q + (r[i] - q) * v + (i === 2 ? alto : 0)); }; for (const u of [0.2, 0.4, 0.6, 0.8]) { const q = (d2, al) => [[u - 0.028 - d2, 0.5 - d2 * 3], [u + 0.028 + d2, 0.5 - d2 * 3], [u + 0.028 + d2, 0.72 + d2 * 3], [u - 0.028 - d2, 0.72 + d2 * 3]].map(([a, b]) => enF(a, b, al)); malla(q(0.006, 0.08), hierro, () => [0, 0]); malla(q(0, 0.1), reflejo, () => [0, 0]); }
    { const p = enF(0.03, 0.55, 0); for (const [a, b] of [[[-0.35, 0.3], [-0.35, -0.3]], [[-0.35, -0.3], [0.35, -0.3]], [[0.35, -0.3], [0.35, 0.3]], [[0.35, 0.3], [-0.35, 0.3]]]) muro([p[0] + a[0], p[1] + a[1]], [p[0] + b[0], p[1] + b[1]], p[2] - 0.6, p[2] + 1.1, cemento); malla([[-0.42, -0.36], [0.42, -0.36], [0.42, 0.36], [-0.42, 0.36]].map(([a, b]) => [p[0] + a, p[1] + b, p[2] + 1.12]), tejaB[1], () => [0, 0]); }
  }

  // ============ Obrador El Mirador ============
  function mirador(g) {
    const w = pano(C2, M2), L = w.L, H = 7.35, E = g + H, z0 = g - 0.4, y = (v) => v + 0.4;
    const p2 = { s: 2.75, z: g + 0.1, an: 1.12, al: 1.85 }, ga = { s: 4.95, z: g + 0.02, an: 1.26, al: 2.05 }, b1 = { s: 1.72, z: g + 2.5, an: 0.95, al: 1.95 }, v1 = { s: 4.45, z: g + 3.3, an: 0.6, al: 0.82 }, v2 = { s: 1.95, z: g + 5.95, an: 0.55, al: 0.68 }, b2 = { s: 4.42, z: g + 5.1, an: 0.9, al: 1.55 };
    pared(w, z0, E, lienzo(L, H + 0.4, (c2) => {
      revoca(c2, L, H + 0.4, '#d2ad7e', { fuerza: 0.9, grietas: 3, lluvia: 1.4 }); c2.fillStyle = 'rgba(214,160,124,.9)'; c2.fillRect(0, 0, L, y(0.72)); c2.strokeStyle = 'rgba(120,76,50,.5)'; c2.lineWidth = 0.022; for (let x = 0.9; x < L; x += 1.25) { c2.beginPath(); c2.moveTo(x, 0); c2.lineTo(x, y(0.72)); c2.stroke(); }
      c2.beginPath(); c2.moveTo(0, y(0.72)); c2.lineTo(L, y(0.72)); c2.stroke(); for (let i = 0; i < 3; i++) grieta(c2, 0.45 + i * 0.12, y(7.1 - i * 1.9), 2.6); grieta(c2, v2.s - 0.15, y(5.85), 1.1); grieta(c2, 5.4, y(4.6), 1.3);
      desconchon(c2, 6.1, y(1.7), 0.7, 0.45, 'rgba(188,144,98,.6)'); desconchon(c2, 2.1, y(1.2), 0.55, 0.4, 'rgba(222,186,146,.6)'); desconchon(c2, 5.6, y(4.6), 0.9, 0.5, 'rgba(224,192,148,.5)');
    }), [p2, ga, b1, v1, v2, b2], { jamba: rosada2 }); w.rect(0, L, z0 - HONDO, z0, ripio);
    cerco(w, p2, 0.3, rosada2, 0.03, 0, false); puerta(w, p2, granate, granate2, { filas: [0.45, 0.45] }); w.rect(p2.s - 0.7, p2.s + 0.7, g - 0.3, g + 0.1, losa, 0.15, 0.35); placa(w, p2.s + 0.05, p2.z + 2.0, 0.19, 0.19, ['2']); w.rect(p2.s + 0.62, p2.s + 0.95, p2.z + 1.5, p2.z + 1.85, chapa, 0.16, 0.16); w.rect(p2.s + 0.66, p2.s + 0.91, p2.z + 1.55, p2.z + 1.8, negro, 0.165);
    puerta(w, ga, granate, granate2, { filas: [1, 1, 1, 1, 1, 1, 1, 1], cols: 2 });
    rotulo(w, ga.s + 0.05, g + 2.24, 1.85, 0.74, 0.05, (c2, W, Q) => { // azulejo del obrador
      const d = c2.createLinearGradient(0, 0, 0, Q); d.addColorStop(0, '#e2b984'); d.addColorStop(0.5, '#efd9ad'); d.addColorStop(1, '#dba569'); c2.fillStyle = d; c2.fillRect(0, 0, W, Q); c2.strokeStyle = 'rgba(150,105,70,.4)'; c2.lineWidth = 1.5; for (let i = 1; i < 8; i++) { c2.beginPath(); c2.moveTo(W * i / 8, 0); c2.lineTo(W * i / 8, Q); c2.stroke(); } for (let i = 1; i < 3; i++) { c2.beginPath(); c2.moveTo(0, Q * i / 3); c2.lineTo(W, Q * i / 3); c2.stroke(); } c2.strokeStyle = '#c1854e'; c2.lineWidth = 9; c2.strokeRect(4, 4, W - 8, Q - 8);
      letras(c2, 'OBRADOR', W / 2, Q * 0.15, 34, W * 0.5, '#4b4a5e'); letras(c2, 'EL MIRADOR', W / 2, Q * 0.38, 62, W * 0.84, '#2f3b63'); letras(c2, 'CONFITERÍA', W / 2, Q * 0.59, 32, W * 0.5, '#5b3a2e'); letras(c2, 'PANADERÍA', W / 2, Q * 0.74, 32, W * 0.5, '#5b3a2e'); letras(c2, 'BIZCOCHOS, TORTAS Y MAGDALENAS', W / 2, Q * 0.88, 22, W * 0.8, '#8a6a4c'); });
    w.rect(ga.s + 0.1, ga.s + 0.3, g + 3.02, g + 3.17, negro, 0.2, 0.2);
    for (const h of [v1, v2]) { cerco(w, h, 0.2, rosada, 0.035); carpinteria(w, h, grisaz, { filas: 2, cortina: 0.8, f: -0.15 }); } for (const h of [b1, b2]) { cerco(w, h, 0.2, rosada, 0.035, 0.08, false); carpinteria(w, h, grisaz, { filas: 3, tabla: 0.3, cortina: 0.9, f: -0.18 }); }
    repisa(w, b1.s - 1.08, b1.s + 1.08, b1.z, 0.6, musgo); baranda(w, b1.s - 1.08, b1.s + 1.08, b1.z, 0.6); repisa(w, b2.s - 0.84, b2.s + 0.84, b2.z, 0.55, rosada2); baranda(w, b2.s - 0.84, b2.s + 0.84, b2.z, 0.55, { cenefa: false, bola: true });
    esquina(w, L, -1, g + 0.75, E - 0.3, { corto: 0.36, largo: 0.62 }); bocas(w, E - 0.04, 0.3); canalon(w, E + 0.03, 0.48); bajante(w, L - 0.06, g - 0.1, E, 0.46); hilo([w.en(0.1, g + 4.95, 0.07), w.en(2, g + 4.92, 0.06), w.en(3.35, g + 4.86, 0.06), w.en(L, g + 4.62, 0.08)], 0.03); hilo([w.en(3.3, g + 4.86, 0.06), w.en(3.4, g + 2.6, 0.05), w.en(3.85, g + 2.3, 0.05), w.en(4.05, g + 2.2, 0.05)]); hilo([w.en(1.1, g + 4.9, 0.06), w.en(0.7, g + 4.2, 0.05), w.en(0.6, g + 3.6, 0.05)]); w.rect(0.12, 0.4, g + 3.95, g + 4.35, chapa, 0.15, 0.15); w.rect(3.2, 3.42, g + 2.6, g + 2.9, chapa, 0.12, 0.12); placa(w, L - 0.62, g + 3.0, 0.17, 0.2, ['15']);
    // hastial al mirador
    const h = pano(M2, M3), Zc = E + 1.95, k = 2.75, R1 = [-29.42, -12.4, Zc], R2 = [-18.95, -12.85, Zc], hv = { s: k - 0.05, z: E + 0.55, an: 0.38, al: 0.55 };
    pared(h, z0, Zc, lienzo(h.L, Zc - z0, (c2, a, b) => { revoca(c2, a, b, '#c9ad84', { fuerza: 1.9, grietas: 4, lluvia: 0.4 }); for (let i = 0; i < 26; i++) desconchon(c2, azar() * a, azar() * b, entre(0.1, 0.6), entre(0.1, 0.5), `rgba(${azar() < 0.5 ? '176,150,114' : '216,194,156'},.35)`); for (const [x, v] of [[1.1, 2.4], [1.6, 2.2], [1.66, 2.05], [1.75, 1.95], [2, 4.6]]) { c2.fillStyle = 'rgba(70,82,44,.8)'; c2.beginPath(); c2.arc(x, v, 0.07, 0, 7); c2.fill(); } c2.strokeStyle = 'rgba(100,72,48,.4)'; c2.lineWidth = 0.03; c2.beginPath(); c2.moveTo(1.6, 5.3); c2.lineTo(a, 5.2); c2.stroke(); c2.fillStyle = 'rgba(226,208,166,.5)'; c2.fillRect(a - 0.9, 0, 0.9, 3); }), [hv], { cima: [[h.L, E], [k, Zc], [0, E]] }); h.rect(0, h.L, z0 - HONDO, z0, ripio); cerco(h, hv, 0.1, rosada2, 0.02); h.rect(hv.s - 0.19, hv.s + 0.19, hv.z, hv.z + 0.55, granate, -0.2);
    esquina(h, 0, 1, g + 0.2, E - 0.2, { corto: 0.34, largo: 0.66 }); h.rect(0.2, h.L, g - 0.4, g + 0.38, ripio, 0.42, 0.42); h.rect(0.15, h.L, g + 0.38, g + 0.5, pretil, 0.48, 0.48); for (const s of [0.18, 0.26]) tubo(h.en(s, g + 0.4, 0.05), h.en(s, g + 2.6, 0.05), 0.03, blanco, 5);
    // cuerpo bajo con terraza, a poniente
    const t0 = E - 1.95, an = pano(M3, M4), so = pano(M4, M5), es = pano(M5, M6); for (const q of [an, so, es]) { pared(q, z0, t0, lienzo(q.L, t0 - z0, (c2, a, b) => { revoca(c2, a, b, '#cdb084', { fuerza: 1.3, grietas: 1 }); c2.fillStyle = 'rgba(150,136,116,.85)'; c2.fillRect(0, b - 1.15, a, 1.15); }, 60), q === so ? [1.5, 5.2].map((s) => ({ s, z: g + 1.4, an: 0.95, al: 1.3 })) : []); q.rect(0, q.L, z0 - HONDO, z0, ripio); q.rect(-0.05, q.L + 0.05, t0 - 0.07, t0 + 0.02, cemento, 0.06, 0.3); } for (const s of [1.5, 5.2]) carpinteria(so, { s, z: g + 1.4, an: 0.95, al: 1.3 }, robleO, { filas: 2 });
    malla([M3, M4, M5, M6].map((p) => [...p, t0 - 0.9]), barroO, () => [0, 0]); for (const s of [0.2, 1.7]) tubo(an.en(s, t0, -0.15), an.en(s, t0 + 0.75, -0.15), 0.025, hierro, 4); hilo([an.en(0.2, t0 + 0.75, -0.15), an.en(1.7, t0 + 0.75, -0.15)], 0.025, hierro);
    // trasera y cubierta
    const tr = pano(M3, C3); pared(tr, z0, E, lienzo(tr.L, H, (c2, a, b) => revoca(c2, a, b, '#cdb084', { fuerza: 1.2 }), 45), [2, 5, 8.6, 11.8].map((s) => ({ s, z: g + 5.6, an: 0.9, al: 1.1 }))); tr.rect(0, tr.L, z0 - HONDO, z0, ripio); for (const s of [2, 5, 8.6, 11.8]) carpinteria(tr, { s, z: g + 5.6, an: 0.9, al: 1.1 }, robleO, { filas: 2 });
    const o = (q, s, f, z) => [...q.en(s, 0, f).slice(0, 2), z]; faldon([o(w, 0, 0.42, E + 0.03), o(w, L + 0.22, 0.42, E + 0.03), [R1[0] - 0.2, R1[1], Zc], R2]); faldon([o(tr, -0.22, 0.4, E), o(tr, tr.L, 0.4, E), R2, [R1[0] - 0.2, R1[1], Zc]]);
    { const p = [-23.5, -11.6, E + 1.4]; tubo(p, [p[0], p[1], p[2] + 2.3], 0.025, plomo, 5); hilo([[p[0] - 0.6, p[1], p[2] + 2.05], [p[0] + 0.7, p[1] + 0.1, p[2] + 2.3]], 0.015, gris); for (let i = 0; i < 6; i++) hilo([[p[0] - 0.45 + i * 0.2, p[1] - 0.25, p[2] + 2.08 + i * 0.035], [p[0] - 0.45 + i * 0.2, p[1] + 0.3, p[2] + 2.08 + i * 0.035]], 0.008, gris); }
    return { h, an };
  }

  function construir(q) {
    limpia();
    let n = 0; const marca = (rc) => { grupo.children.slice(n).forEach((m) => { m.userData.rc = rc; }); n = grupo.children.length; };
    abaceria(q.ga, q.gb, q.gs, q.g25);
    { const w = pano(A1, A2); for (const [s, f] of [[8.05, 1.35], [10.7, 1.5]]) { const p = w.en(s, 0, f); maceta(p[0], p[1], q.ga + (q.gb - q.ga) * s / w.L + 0.12, 0.3, 0.72, barro, 0.36); } }
    // pretil que separa la plaza de la bajada a San Gil: albardilla redonda, cayendo hacia el nº 9
    const C = [[-6.5, 5.45, q.gb + 1.2], [-7.35, 4.6, q.gb + 1.0], [-7.75, 3.7, (q.gb + q.g9) / 2 + 0.95], [-7.75, 2.95, q.g9 + 0.95]];
    for (let i = 1; i < C.length; i++) { const [a, b] = [C[i - 1], C[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [-(b[1] - a[1]) / L * 0.22, (b[0] - a[0]) / L * 0.22], base = q.g9 - 3; for (const k of [1, -1]) malla([[a[0] + N[0] * k, a[1] + N[1] * k, base], [b[0] + N[0] * k, b[1] + N[1] * k, base], [b[0] + N[0] * k, b[1] + N[1] * k, b[2]], [a[0] + N[0] * k, a[1] + N[1] * k, a[2]]], ripio, (p) => [(p[0] + p[1]) / 3, p[2] / 3]); tubo(a, b, 0.26, pretil, 10); bola(b[0], b[1], b[2], 0.26, pretil); }
    muro([-7.97, 2.95], [-7.53, 2.95], q.g9 - 3, q.g9 + 0.95, ripio);
    marca('7422101VL3772S');
    nueve(q.g9); solado([N1, N2, fuera(N1, N2, 1, 1.5), fuera(N1, N2, 0.34, 1.5), fuera(N1, N2, 0.34, 0.02)].reverse(), q.g9 + 0.02);
    { const p = fuera(N1, N2, 0.3, 0.7); tubo([...p, q.g9 - 1], [...p, q.g9 + 0.85], 0.2, pretil, 8); tubo([...p, q.g9 + 0.85], [...p, q.g9 + 1.0], [0.26, 0.2], losa, 8); disco(...p, q.g9 + 1, 0.2, losa); }
    marca('7322703VL3772S');
    consistorial(q.g1); solado([N2, C2, fuera(N2, C2, 1, 3.6), fuera(N2, C2, 0, 3.6)].reverse(), q.g1);
    marca('7322702VL3772S');
    mirador(q.g2); solado([C2, M2, fuera(C2, M2, 1, 3.6), fuera(C2, M2, 0, 3.6)].reverse(), q.g2 - 0.02);
    // explanada del mirador, con su pretil de sillares
    const V = [M2, M3, [-30.05, -15.95], [-38.6, -14.4], [-38.2, -8.6], fuera(C2, M2, 1, 3.6)]; solado([...V].reverse(), q.g2 - 0.05);
    { const w = pano([-38.6, -14.4], [-30.0, -15.95]); for (let s = 0; s < w.L; s += 1.3) { const e = Math.min(w.L, s + 1.28); w.rect(s, e, q.g2 - 0.4, q.g2 + 0.82, [rosada2, rosada, rosada3][Math.round(s) % 3], 0, 0.4); } w.rect(0, w.L, q.g2 + 0.82, q.g2 + 0.98, pretil, 0.05, 0.5); const r = pano([-30.0, -15.95], [-38.6, -14.4]); r.rect(0, r.L, q.g2 - 6, q.g2 + 0.82, ripio, 0.01); }
    { const p = [-31.3, -8.4], z = q.gm; tubo([...p, z - 0.1], [...p, z + 1.42], 0.27, amarillo, 18); tubo([...p, z + 1.42], [...p, z + 1.5], 0.32, amarillo, 18); for (const [r0, r1, a, b] of [[0.32, 0.26, 1.5, 1.6], [0.26, 0.12, 1.6, 1.68]]) tubo([...p, z + a], [...p, z + b], [r0, r1], amarillo2, 18); disco(...p, z + 1.68, 0.12, amarillo2); // buzón
      const w = pano([p[0] + 0.05, p[1] + 0.28], [p[0] - 0.3, p[1] - 0.05]); w.rect(0.08, 0.4, z + 1.1, z + 1.2, negro, 0.04); rotulo(w, 0.24, z + 0.25, 0.26, 0.9, 0.06, (c2, W, Q) => { c2.save(); c2.translate(W / 2, Q / 2); c2.rotate(-Math.PI / 2); letras(c2, 'Correos', 0, 0, 420, Q * 0.92, '#1c2c62', 'Arial', 'italic bold'); c2.restore(); }, true); }
    { const [x, y] = [-31.9, -6.6], z = q.gj; for (const [a, b] of [[[x - 0.9, y + 0.3], [x - 0.9, y - 0.3]], [[x - 0.9, y - 0.3], [x + 0.9, y - 0.3]], [[x + 0.9, y - 0.3], [x + 0.9, y + 0.3]], [[x + 0.9, y + 0.3], [x - 0.9, y + 0.3]]]) { const w = muro(a, b, z - 0.3, z + 0.5, rosada2); w.rect(0, w.L, z + 0.42, z + 0.54, rosada3, 0.05, 0.05); } malla([[x - 0.9, y - 0.3, z + 0.48], [x + 0.9, y - 0.3, z + 0.48], [x + 0.9, y + 0.3, z + 0.48], [x - 0.9, y + 0.3, z + 0.48]], nogal, () => [0, 0]); for (let i = 0; i < 6; i++) bola(x - 0.7 + i * 0.28, y + (i % 2 ? 0.08 : -0.08), z + 0.68 + (i % 3) * 0.07, 0.24, i % 2 ? boj : boj2); }
    marca('7322701VL3772S');
    funde();
  }

  function mide() {
    const t = (p) => (map.getTerrain() ? map.queryTerrainElevation(grados(...p)) || 0 : 0), media = (a, b, f) => [0.15, 0.4, 0.6, 0.85].reduce((s, k) => s + t(fuera(a, b, k, f)), 0) / 4;
    const q = { ga: t(fuera(A1, A2, 0, 1.4)), gb: t(fuera(A1, A2, 1, 1.4)), gs: t(fuera(A2, A3, 1, 0.8)), g25: t([2.43, 15.68]), g9: media(N1, N2, 1.7), g1: media(N2, C2, 4.4), g2: media(C2, M2, 4.4), gm: 0, gj: t([-31.9, -6.6]) };
    q.gm = Math.max(t([-31.3, -8.4]), q.g2 - 0.05); q.gj = Math.max(q.gj, q.g2 - 0.05);
    return q;
  }
  vigila(map, aLocal, grupo, () => Object.values(mide()).map((v) => v.toFixed(2)).join(), () => construir(mide()), limpia);
  return grupo;
}
