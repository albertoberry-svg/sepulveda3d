// Santuario de la Virgen de la Peña (7227501VL3772N), modelado a mano sobre la planta del Catastro y las alturas
// del LiDAR, a partir de las fotos que mandó Alberto. Ejes: u a lo largo de la nave (hacia el ábside), v hacia el norte.
// Las alturas z de aquí son metros sobre la plaza del lado sur.
import * as THREE from './vendor/three.module.js';
import { crearTaller } from './taller.js?v=2';
import { fusiona } from './economia.js?v=1';

// con el rally abierto encima, el mapa no repasa nada: daba un tirón cada 8 s
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
export function crearPena(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const T = crearTaller(grupo, aLocal, teja, [-3.7504658, 41.3020992], [0.992, -0.126], [0.126, 0.992]);
  const { grados, sillares, mamposteria, lam, sombra, madera, hierro, bronce, malla, pano, muro, faldon } = T;
  const piedra = lam({ map: sillares('#d3b287') }), parda = lam({ map: sillares('#b89d77') }), crema = lam({ color: '#dcc29a' }),
    enfoscado = lam({ color: '#d8c8a6' }), rejas = lam({ color: '#5b3a28' });

  const ripio = lam({ map: mamposteria() });

  let G = 0;
  const z = (h) => G + h;
  const forma = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  const tabique = (a, b, h0, h1, material) => muro(a, b, z(h0), z(h1), material);
  const hondo = -5; // las paredes se hunden para no quedar en el aire

  // muro con arcos calados (galería): huecos = [centro, ancho, alféizar, clave]
  function arcada(a, b, alto, huecos) {
    const w = pano(a, b), sh = forma([[0, z(hondo)], [w.L, z(hondo)], [w.L, z(alto)], [0, z(alto)]]);
    const curva = (s, an, z0, z1, extra = 0) => { const r = an / 2 + extra, f = Math.min(r, (z1 - z0) * 0.6), c = new THREE.Shape(); c.moveTo(s - r, z(z0)); c.lineTo(s + r, z(z0)); c.lineTo(s + r, z(z1 - f)); c.absellipse(s, z(z1 - f), r, f + extra, 0, Math.PI, false); c.lineTo(s - r, z(z0)); return c; };
    for (const [s, an, z0, z1] of huecos) sh.holes.push(new THREE.Path(curva(s, an, z0, z1).getPoints(12)));
    w.forma(sh, piedra, 0, 0.55);
    for (const [s, an, z0, z1] of huecos) {
      const aro = curva(s, an, z0, z1, 0.25); aro.holes.push(new THREE.Path(curva(s, an, z0, z1).getPoints(12))); w.forma(aro, crema, 0.05);
      const f = Math.min(an / 2, (z1 - z0) * 0.6);
      for (let x = s - an / 2 + 0.14; x < s + an / 2; x += 0.24) { const k = (x - s) / (an / 2); w.rect(x - 0.04, x + 0.04, z(z0), z(z1 - f + f * Math.sqrt(Math.max(0, 1 - k * k))), rejas, -0.25, 0.06); }
      w.rect(s - an / 2, s + an / 2, z(z0 + 1.6), z(z0 + 1.7), rejas, -0.22, 0.06);
      for (const k of [-1, 1]) w.rect(s + k * an / 2 - 0.15, s + k * an / 2 + 0.15, z(z1 - f - 0.2), z(z1 - f), crema, 0.12, 0.7);
    }
    return w;
  }
  const bola = (u, v, h) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), crema); m.position.set(...T.P(u, v, z(h))); grupo.add(m); };

  function construir() {
    while (grupo.children.length) grupo.children.pop().geometry.dispose();

    // ---- nave ----
    const E = 13.2, C = 14.8, s0 = -7, n0 = 6.3, m = -0.5, o = -20.8, e = 3;
    const sur = tabique([o, s0], [e, s0], hondo, E, piedra), norte = tabique([e, n0], [o, n0], hondo, E, parda);
    for (const [u, mat] of [[e, piedra], [o, parda]]) {
      const w = u === e ? tabique([u, s0], [u, n0], hondo, E, mat) : tabique([u, n0], [u, s0], hondo, E, mat);
      w.forma(forma([[0, z(E)], [w.L, z(E)], [w.L / 2, z(C)]]), mat, 0);
    }
    faldon([[o - 0.2, s0 - 0.4, z(E)], [e + 0.2, s0 - 0.4, z(E)], [e + 0.2, m, z(C + 0.1)], [o - 0.2, m, z(C + 0.1)]]);
    faldon([[e + 0.2, n0 + 0.4, z(E)], [o - 0.2, n0 + 0.4, z(E)], [o - 0.2, m, z(C + 0.1)], [e + 0.2, m, z(C + 0.1)]]);
    sur.cornisa(z(E)); norte.cornisa(z(E));
    for (const s of [0.5, 5.4, 10.3, 15.2, 20.2]) sur.rect(s - 0.4, s + 0.4, z(6), z(E - 0.45), piedra, 0.3, 0.3);
    for (const s of [8, 13.5, 19, 23.3]) norte.rect(s - 0.4, s + 0.4, z(hondo), z(E - 0.45), parda, 0.35, 0.35);
    sur.rect(0, sur.L, z(7.3), z(7.5), crema, 0.12, 0.12); norte.rect(0, 13, z(6.6), z(6.8), crema, 0.15, 0.15);
    for (const s of [7.9, 22]) { sur.arco(s, z(8), 1.5, 2.1, crema, 0.06); sur.arco(s, z(8.1), 1.0, 1.75, sombra, 0.08); sur.rect(s - 0.03, s + 0.03, z(8.1), z(9.8), crema, 0.1); }
    norte.arco(8.5, z(1.2), 1.7, 2.7, crema, 0.06); norte.arco(8.5, z(1.2), 1.15, 2.35, sombra, 0.08);

    // ---- presbiterio, ábside y camarín ----
    const E2 = 10.8, C2 = 12.1;
    tabique([e, -5.8], [5.5, -5.8], hondo, E2, piedra).cornisa(z(E2)); tabique([5.5, 5.4], [e, 5.4], hondo, E2, piedra).cornisa(z(E2));
    faldon([[e, -6.2, z(E2)], [5.5, -6.2, z(E2)], [5.5, -0.3, z(C2)], [e, -0.3, z(C2)]]);
    faldon([[5.5, 5.8, z(E2)], [e, 5.8, z(E2)], [e, -0.3, z(C2)], [5.5, -0.3, z(C2)]]);
    const q = (g, r = 5.6) => [5.5 + r * Math.cos(g * Math.PI / 180), -0.3 + r * Math.sin(g * Math.PI / 180)];
    for (let g = -90; g < 90; g += 15) {
      const w = tabique(q(g), q(g + 15), hondo, 10, piedra); w.cornisa(z(10));
      for (const h of [5.4, 8]) w.rect(0, w.L, z(h), z(h + 0.18), crema, 0.08, 0.1);
      faldon([[...q(g, 6.1), z(10)], [...q(g + 15, 6.1), z(10)], [5.5, -0.3, z(12)]]);
    }
    for (const g of [-60, -38, 38, 60]) { const w = pano(q(g - 3, 5.65), q(g + 3, 5.65)); w.rect(w.L / 2 - 0.16, w.L / 2 + 0.16, z(hondo), z(9.5), crema, 0.2, 0.22); w.rect(w.L / 2 - 0.3, w.L / 2 + 0.3, z(9.2), z(9.5), crema, 0.3, 0.3); }
    for (const g of [-49, 49]) { const w = pano(q(g - 7, 5.66), q(g + 7, 5.66)); w.arco(w.L / 2, z(5.6), 1.4, 2.6, crema, 0.05); w.arco(w.L / 2, z(5.6), 0.95, 2.35, piedra, 0.08); }
    // camarín, detrás del ábside
    const cam = [[10, -3.4], [16.9, -3.4], [16.9, 4], [10, 4]];
    cam.forEach((a, i) => { if (i === 3) return; const w = tabique(a, cam[(i + 1) % 4], hondo, 8.6, piedra); w.cornisa(z(8.6)); w.rect(-0.1, w.L + 0.1, z(4.6), z(4.85), crema, 0.18, 0.2); w.rect(-0.15, w.L + 0.15, z(hondo), z(0.3), parda, 0.25, 0.25); });
    faldon([[10, -3.8, z(8.6)], [17.3, -3.8, z(8.6)], [14.5, 0.3, z(9.9)], [10, 0.3, z(9.9)]]);
    faldon([[17.3, 4.4, z(8.6)], [10, 4.4, z(8.6)], [10, 0.3, z(9.9)], [14.5, 0.3, z(9.9)]]);
    faldon([[17.3, -3.8, z(8.6)], [17.3, 4.4, z(8.6)], [14.5, 0.3, z(9.9)]]);
    // cuerpo bajo al norte del camarín
    tabique([15.3, 4], [15.1, 7.5], hondo, 7.6, parda); tabique([15.1, 7.5], [8.8, 7.4], hondo, 7.6, piedra).cornisa(z(7.6)); tabique([8.8, 7.4], [8.8, 4.1], hondo, 7.6, piedra);
    faldon([[15.5, 7.9, z(7.6)], [8.6, 7.8, z(7.6)], [8.6, 4, z(8.7)], [15.5, 4, z(8.7)]]);

    // ---- cuerpo del poniente: mampostería, y arriba el balcón hacia la plaza ----
    const h0 = 8, h1 = 10.2, w0 = -25.9, w1 = o;
    const oeste = tabique([w0, 6.2], [w0, -12], hondo, h0, ripio);
    oeste.rect(0, oeste.L, z(hondo), z(1.6), parda, 0.06); oeste.rect(oeste.L - 0.8, oeste.L, z(1.6), z(h0), piedra, 0.07); oeste.rect(0, oeste.L, z(h0 - 0.35), z(h0), crema, 0.2, 0.25);
    // portada apuntada y ventanucos
    for (const [an, al, mat, f] of [[2.3, 3.5, crema, 0.08], [1.75, 3.15, parda, 0.11], [1.25, 2.8, madera, 0.14]]) { const sh = new THREE.Shape(), s = 4.5, b = z(0.9); sh.moveTo(s - an / 2, b); sh.lineTo(s + an / 2, b); sh.lineTo(s + an / 2, b + al - an * 0.65); sh.quadraticCurveTo(s + an / 2, b + al - 0.2, s, b + al); sh.quadraticCurveTo(s - an / 2, b + al - 0.2, s - an / 2, b + al - an * 0.65); sh.lineTo(s - an / 2, b); oeste.forma(sh, mat, f); }
    for (const [s, h, an, al] of [[9.5, 6, 0.75, 0.95], [2.4, 5.4, 0.5, 0.9], [2.2, 3.1, 0.45, 0.7]]) { oeste.rect(s - an / 2 - 0.18, s + an / 2 + 0.18, z(h - 0.18), z(h + al + 0.18), crema, 0.05); oeste.rect(s - an / 2, s + an / 2, z(h), z(h + al), sombra, 0.08); }
    tabique([w1, 6.4], [w0, 6.2], hondo, h0, ripio).forma(forma([[0, z(h0)], [5.1, z(h0)], [0, z(h1)]]), ripio, 0);
    tabique([w1, s0], [w1, 6.4], h0, h1, ripio);
    // frente sur: el arco grande bajo el balcón
    const balcon = arcada([w0, -12], [w1, -12], 5.4, [[4.3, 2.9, 1.6, 4.7]]);
    balcon.rect(0, 1.1, z(5.4), z(h0), piedra, 0); balcon.rect(4.3, balcon.L, z(5.4), z(h0), piedra, 0);
    balcon.rect(1.1, 4.3, z(5.4), z(h0), enfoscado, -0.45);
    balcon.rect(2.2, 3.5, z(5.5), z(7.5), madera, -0.4); balcon.rect(2.35, 3.35, z(5.9), z(7.35), sombra, -0.38); balcon.rect(2.82, 2.88, z(5.5), z(7.5), madera, -0.36);
    balcon.rect(1, 4.4, z(5.3), z(5.45), crema, 0.55, 0.55); balcon.rect(1, 4.4, z(6.4), z(6.47), hierro, 0.55, 0.05);
    for (let s = 1; s <= 4.42; s += 0.17) balcon.rect(s - 0.02, s + 0.02, z(5.45), z(6.42), hierro, 0.53, 0.03);
    balcon.rect(0.6, 4.8, z(h0 - 0.25), z(h0 - 0.05), madera, 0.7, 1.15);
    for (let s = 0.8; s < 4.8; s += 0.55) balcon.rect(s - 0.07, s + 0.07, z(h0 - 0.42), z(h0 - 0.25), madera, 0.65, 1.1);
    balcon.rect(0, balcon.L, z(1.35), z(1.6), crema, 0.12, 0.14); balcon.rect(-0.4, balcon.L, z(hondo), z(0.5), parda, 0.7, 0.7);
    tabique([w1, -12], [w1, s0], h0 - 1.5, h1, piedra);
    faldon([[w0 - 0.4, 6.6, z(h0)], [w0 - 0.4, -12.5, z(h0)], [w1 + 0.1, -12.5, z(h1)], [w1 + 0.1, 6.6, z(h1)]]);
    for (const v of [-12, s0]) pano([w0, v], [w1, v]).forma(forma([[0, z(h0)], [5.1, z(h0)], [5.1, z(h1)]]), piedra, v === -12 ? 0 : -0.02);

    // ---- pórtico sur: dos arcos, la portada, otros dos arcos y la capilla ----
    const gal = arcada([w1, -12], [-13.2, -12], 5, [[1.95, 3, 1.6, 4.5], [5.5, 3, 1.6, 4.5]]);
    gal.cornisa(z(5)); gal.rect(0, gal.L, z(1.35), z(1.6), crema, 0.12, 0.14); gal.rect(0, gal.L, z(hondo), z(0.5), parda, 0.7, 0.7);
    faldon([[w1, -12.45, z(5)], [-13.2, -12.45, z(5)], [-13.2, s0, z(7)], [w1, s0, z(7)]]);
    const gal2 = arcada([-6.8, -12], [-3.9, -12], 5, [[0.75, 1.15, 1.6, 4.4], [2.15, 1.15, 1.6, 4.4]]);
    gal2.cornisa(z(5));
    faldon([[-6.8, -12.45, z(5)], [-3.9, -12.45, z(5)], [-3.9, s0, z(7)], [-6.8, s0, z(7)]]);
    // portada: cuerpo adelantado con arco de medio punto, reja y pináculos de bola
    const por = tabique([-13.2, -12.5], [-6.8, -12.5], hondo, 7.4, piedra);
    tabique([-13.2, s0], [-13.2, -12.5], hondo, 7.4, piedra); tabique([-6.8, -12.5], [-6.8, s0], hondo, 7.4, piedra);
    [[5, 6.9, crema], [4.4, 6.55, parda], [3.8, 6.2, crema], [3.1, 5.8, sombra]].forEach(([an, alt, mat], i) => por.arco(3.2, z(0.75), an, alt - 0.75, mat, 0.04 + i * 0.03));
    for (let s = 1.75; s < 4.7; s += 0.21) por.rect(s - 0.035, s + 0.035, z(0.75), z(4.1), rejas, 0.18);
    for (const h of [2.6, 4.1]) por.rect(1.65, 4.75, z(h), z(h + 0.15), rejas, 0.2);
    for (let a = 15; a < 180; a += 25) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); por.forma(forma([[3.2 + 0.04 * s, z(4.25) - 0.04 * c], [3.2 + 1.45 * c + 0.05 * s, z(4.25) + 1.45 * s - 0.05 * c], [3.2 + 1.45 * c - 0.05 * s, z(4.25) + 1.45 * s + 0.05 * c]]), rejas, 0.19); }
    for (const s of [0.35, 6.05]) { por.rect(s - 0.35, s + 0.35, z(hondo), z(8), piedra, 0.35, 0.35); bola(-13.2 + s, -12.65, 8.3); }
    bola(-10, -12.5, 8.45); por.rect(0, por.L, z(7.15), z(7.4), crema, 0.3, 0.3);
    for (let i = 0; i < 4; i++) { const w = pano([-12.6, -13 - (3 - i) * 0.38], [-7.4, -13 - (3 - i) * 0.38]); w.rect(0, w.L, z(hondo), z(0.75 - (3 - i) * 0.18), parda, 0.38, 0.38); }
    faldon([[-13.45, s0, z(7.35)], [-13.45, -12.7, z(7.35)], [-10, -12.7, z(8.15)], [-10, s0, z(8.15)]]);
    faldon([[-6.55, -12.7, z(7.35)], [-6.55, s0, z(7.35)], [-10, s0, z(8.15)], [-10, -12.7, z(8.15)]]);
    // capilla
    const cap = [[-3.9, s0], [-3.9, -12], [5.3, -12], [5.2, -5.8]];
    for (let i = 0; i < 3; i++) { const w = tabique(cap[i], cap[i + 1], hondo, 6.8, piedra); w.cornisa(z(6.8)); w.rect(-0.1, w.L + 0.1, z(hondo), z(0.8), parda, 0.2, 0.2); if (i === 1) { w.rect(4.9, 6.1, z(3.9), z(5.6), crema, 0.05); w.rect(5.05, 5.95, z(4.05), z(5.45), sombra, 0.08); for (let s = 5.2; s < 5.9; s += 0.2) w.rect(s - 0.02, s + 0.02, z(4.05), z(5.45), hierro, 0.1); } if (i === 2) { w.rect(2.4, 3.3, z(4), z(5.3), crema, 0.05); w.rect(2.52, 3.18, z(4.12), z(5.18), sombra, 0.08); } }
    const cima = [0.7, -9, z(8.6)], alero = [[-4.3, -12.4], [5.7, -12.4], [5.6, -5.8], [-4.3, -6.6]];
    alero.forEach((a, i) => faldon([[...a, z(6.8)], [...alero[(i + 1) % 4], z(6.8)], cima]));

    // ---- anexo de mampostería al noroeste ----
    const an = [[-25.9, 6.2], [-25.9, 12.1], [-19.8, 12.1], [-19.8, 6.4]], A = 4.5, R = 6;
    const ao = tabique(an[1], an[0], hondo, A, ripio), an1 = tabique(an[2], an[1], hondo, A, ripio), ae = tabique(an[3], an[2], hondo, A, ripio);
    an1.forma(forma([[0, z(A)], [6.1, z(A)], [3.05, z(R)]]), ripio, 0);
    for (const [w, s] of [[an1, 2.3], [an1, 3.9], [ao, 2], [ao, 4.6], [ae, 3]]) { w.rect(s - 0.4, s + 0.4, z(2.3), z(3.4), crema, 0.04); w.rect(s - 0.26, s + 0.26, z(2.45), z(3.25), sombra, 0.07); w.rect(s - 0.03, s + 0.03, z(2.45), z(3.25), hierro, 0.09); }
    faldon([[-26.3, 6.3, z(A)], [-26.3, 12.5, z(A)], [-22.85, 12.5, z(R + 0.1)], [-22.85, 6.3, z(R + 0.1)]]);
    faldon([[-19.4, 12.5, z(A)], [-19.4, 6.3, z(A)], [-22.85, 6.3, z(R + 0.1)], [-22.85, 12.5, z(R + 0.1)]]);

    // ---- torre ----
    const u0 = -4.1, u1 = 4.55, v0 = 5.3, v1 = 14.05, H = 25;
    const caras = [[[u0, v0], [u1, v0], 's'], [[u1, v0], [u1, v1], 'e'], [[u1, v1], [u0, v1], 'n'], [[u0, v1], [u0, v0], 'o']];
    for (const [a, b, lado] of caras) {
      const mat = lado === 'e' || lado === 's' ? piedra : parda, w = tabique(a, b, hondo, H, mat), L = w.L;
      const gemelas = (h, ancho, alto, campanas) => { for (const s of [L * 0.34, L * 0.66]) {
        w.arco(s, z(h), ancho + 0.55, alto + 0.28, crema, 0.05); w.arco(s, z(h), ancho + 0.2, alto + 0.1, mat, 0.08); w.arco(s, z(h), ancho - 0.3, alto - 0.15, sombra, 0.11);
        w.rect(s - ancho / 2 - 0.3, s + ancho / 2 + 0.3, z(h + alto - ancho / 2 - 0.2), z(h + alto - ancho / 2), crema, 0.14, 0.12);
        if (campanas) { const c = new THREE.Shape(), b0 = z(h + 0.55); c.moveTo(s - 0.45, b0); c.quadraticCurveTo(s - 0.32, b0 + 1.2, s, b0 + 1.2); c.quadraticCurveTo(s + 0.32, b0 + 1.2, s + 0.45, b0); c.lineTo(s - 0.45, b0); w.forma(c, bronce, 0.17); }
      } };
      gemelas(20.3, 2.1, 3.5, true); w.rect(-0.2, L + 0.2, z(19.9), z(20.15), crema, 0.22, 0.24);
      if (lado !== 's') { gemelas(16.2, 1.7, 2.9); gemelas(12.4, 1.7, 2.9); w.rect(-0.2, L + 0.2, z(11.9), z(12.15), crema, 0.22, 0.24); }
      for (const s of [0.3, L - 0.3]) w.rect(s - 0.3, s + 0.3, z(hondo), z(H - 0.3), mat, 0.12, 0.12);
      if (lado === 'o' || lado === 'e') for (const s of [L * 0.3, L * 0.7]) { w.arco(s, z(0.8), 3.1, 9.2, crema, 0.04); w.arco(s, z(0.8), 2.75, 9, mat, 0.07); }
      if (lado === 'e') { w.ventana(L * 0.45, z(8), 1, 2.4, 0.2); w.arco(L * 0.45, z(2.2), 0.85, 1.7, sombra, 0.14); }
      if (lado === 'n') { w.arco(L * 0.45, z(1.2), 2, 2.8, crema, 0.05); w.arco(L * 0.45, z(1.2), 1.35, 2.4, sombra, 0.08); }
      w.cornisa(z(H));
    }
    const pico = [(u0 + u1) / 2, (v0 + v1) / 2, z(26.6)];
    const al = [[u0 - 0.45, v0 - 0.45], [u1 + 0.45, v0 - 0.45], [u1 + 0.45, v1 + 0.45], [u0 - 0.45, v1 + 0.45]];
    al.forEach((a, i) => faldon([[...a, z(H)], [...al[(i + 1) % 4], z(H)], pico]));
    const aguja = pano([pico[0] - 0.4, pico[1]], [pico[0] + 0.4, pico[1]]); aguja.rect(0.37, 0.43, pico[2] - 0.1, pico[2] + 1.6, hierro);
    fusiona(grupo);
  }

  let cota = null;
  function asentar() {
    // la referencia es la plaza, delante de la portada
    const v = map.getTerrain() ? map.queryTerrainElevation(grados(-10, -14)) || 0 : 0;
    if (cota !== null && Math.abs(v - cota) < 0.1) return; cota = G = v; construir(); map.triggerRepaint();
  }
  map.on('idle', asentar); map.on('terrain', asentar); setTimeout(asentar, 1200); setInterval(() => { if (!map.isMoving() && !jugando()) asentar(); }, 8000);
  asentar();
  return grupo;
}
