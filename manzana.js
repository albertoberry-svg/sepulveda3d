// Las casas que van junto a la escalinata de San Bartolomé hasta la esquina de los soportales:
// Subida Picota, 2 (la de la esquina, 7521301VL3772S) y San Bartolomé, 2 y 4 (7521302 y 7521303|part1).
// Modeladas a mano sobre la planta del Catastro a partir de las fotos que mandó Alberto.
// Mismas coordenadas que bart.js: x al este, y al norte; h relativa al LiDAR (explanada de la iglesia = -2,4).
import * as THREE from './vendor/three.module.js';
import { crearTaller } from './taller.js?v=2';
import { Q, suelta, fusiona, vigila } from './economia.js?v=1';
import { ALERO25 } from './trigo.js?v=2';

const LL = [-3.7473746, 41.2968813], EXPLANADA = -2.4, PUNTOS_INI = Array(30).fill(-11);

// con el rally abierto encima, el mapa no repasa nada: daba un tirón cada 8 s
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
export function crearManzana(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const T = crearTaller(grupo, aLocal, teja, LL, [1, 0], [0, 1]);
  const { grados, sillares, mamposteria, lam, sombra, madera, hierro, pano, muro, faldon, malla } = T;
  const sillar = lam({ map: sillares('#d0ab7e') }), revoco = lam({ color: '#cdb390' }), crema = lam({ color: '#d9c19b' }), amarillo = lam({ color: '#d3b07a' }),
    claro = lam({ color: '#dccaa4' }), marco = lam({ color: '#c99f74' }), persiana = lam({ color: '#b8a284' }), vidrio = lam({ color: '#5a6a70' }),
    carpinteria = lam({ color: '#7a4c2c' }), pino = lam({ color: '#a9763f' }), ripio = lam({ map: mamposteria() }), losa = lam({ color: '#a89c8a' }), verde = lam({ color: '#3f4b48' }),
    barro = lam({ color: '#a4532f' }), hoja = lam({ color: '#4f6b34' }), flor = lam({ color: '#b83a32' }), oscura = lam({ color: '#4a2f1e' }), toldo = lam({ color: '#e6dcc3' });

  let G = 0, g1 = -9.5, g2 = -5.6, g3 = -4.6, g4 = -10.6, g5 = -9.8, g6 = -11.4, g9 = -3.6, g10 = -2.8, g11 = -7.6, g12 = -5.6, gp = PUNTOS_INI;
  const z = (h) => G + h - EXPLANADA;
  const forma = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));

  // texto pintado sobre un paño
  function rotulo(w, s, h, ancho, alto, texto, fondo, tinta, f = 0.12) {
    const cv = document.createElement('canvas'); const nitido = Math.max(Q.min, Math.min(Q.max, ancho * Q.rot)) / 512; cv.width = Math.round(512 * nitido); cv.height = Math.max(4, Math.round(512 * nitido * alto / ancho));
    const g = cv.getContext('2d'); if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, cv.width, cv.height); }
    g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
    texto.forEach((t, i) => { let px = Math.round(cv.height / (texto.length + 0.5)); do { g.font = `bold ${px}px Georgia, serif`; px -= 2; } while (g.measureText(t).width > cv.width * 0.94); g.fillText(t, cv.width / 2, cv.height * (i + 0.75) / (texto.length + 0.5)); });
    const tx = suelta(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const pts = [[s - ancho / 2, h], [s + ancho / 2, h], [s + ancho / 2, h + alto], [s - ancho / 2, h + alto]].map(([a, b]) => w.en(a, z(b), f));
    const uvs = new Map(pts.map((p, i) => [p, [[0, 0], [1, 0], [1, 1], [0, 1]][i]]));
    malla(pts, lam({ map: tx, transparent: true, alphaTest: 0.3 }), (p) => uvs.get(p));
  }
  // hueco con cerco de piedra: tipo 'persiana', 'balconera' (puerta vidriera), 'reja' o 'puerta'
  function hueco(w, s, h, an, al, tipo) {
    w.rect(s - an / 2 - 0.22, s + an / 2 + 0.22, z(h - 0.08), z(h + al + 0.22), marco, 0.07);
    w.rect(s - an / 2 - 0.3, s + an / 2 + 0.3, z(h + al + 0.22), z(h + al + 0.34), marco, 0.14, 0.14);
    const fondo = { persiana, balconera: vidrio, reja: sombra, puerta: pino }[tipo];
    w.rect(s - an / 2, s + an / 2, z(h), z(h + al), fondo, 0.09);
    if (tipo === 'persiana') for (let y = h + 0.12; y < h + al; y += 0.14) w.rect(s - an / 2, s + an / 2, z(y), z(y + 0.025), marco, 0.1);
    if (tipo === 'balconera') { for (const k of [-1, 0, 1]) w.rect(s + k * (an / 2 - 0.05) - 0.05, s + k * (an / 2 - 0.05) + 0.05, z(h), z(h + al), carpinteria, 0.11); for (const y of [h, h + al * 0.38, h + al - 0.08]) w.rect(s - an / 2, s + an / 2, z(y), z(y + 0.08), carpinteria, 0.11); w.rect(s - an / 2, s + an / 2, z(h), z(h + al * 0.38), carpinteria, 0.1); }
    if (tipo === 'reja') { for (let x = s - an / 2 + 0.14; x < s + an / 2; x += 0.17) w.rect(x - 0.015, x + 0.015, z(h), z(h + al), hierro, 0.12); w.rect(s - an / 2, s + an / 2, z(h + al / 2), z(h + al / 2 + 0.03), hierro, 0.12); }
    if (tipo === 'puerta') { for (const x of [s - an / 4, s + an / 4]) for (let y = h + 0.2; y < h + al - 0.45; y += 0.58) w.rect(x - an * 0.17, x + an * 0.17, z(y), z(y + 0.42), carpinteria, 0.11, 0.02); w.rect(s - 0.015, s + 0.015, z(h), z(h + al), hierro, 0.12); }
  }
  // barandilla de forja con su cenefa; vuelo = cuánto sale del paño
  function baranda(w, s0, s1, h, vuelo) {
    for (const y of [h + 0.04, h + 0.3, h + 0.98]) w.rect(s0, s1, z(y), z(y + 0.05), hierro, vuelo, 0.05);
    for (let s = s0; s <= s1 + 0.001; s += (s1 - s0) / Math.round((s1 - s0) / 0.13)) w.rect(s - 0.015, s + 0.015, z(h), z(h + 1), hierro, vuelo, 0.03);
    for (let s = s0 + 0.14; s < s1 - 0.1; s += 0.26) { const aro = new THREE.Shape(); aro.absarc(s, z(h + 0.17), 0.11, 0, Math.PI * 2); const h2 = new THREE.Path(); h2.absarc(s, z(h + 0.17), 0.075, 0, Math.PI * 2); aro.holes.push(h2); w.forma(aro, hierro, vuelo + 0.01); }
    for (const x of [s0, s1]) for (const y of [h + 0.04, h + 0.98]) w.rect(x - 0.025, x + 0.025, z(y), z(y + 0.05), hierro, vuelo, vuelo);
  }
  function balcon(w, s, h, an, vuelo = 0.6) {
    w.rect(s - an / 2 - 0.08, s + an / 2 + 0.08, z(h - 0.16), z(h), marco, vuelo + 0.04, vuelo + 0.04);
    w.rect(s - an / 2 + 0.05, s + an / 2 - 0.05, z(h - 0.32), z(h - 0.16), marco, vuelo * 0.65, vuelo * 0.65);
    baranda(w, s - an / 2, s + an / 2, h, vuelo);
  }
  // balcón de piedra sobre ménsulas, como los de la taberna
  function balconMensulas(w, s0, s1, h, n, macetas) {
    w.rect(s0 - 0.1, s1 + 0.1, z(h - 0.2), z(h), marco, 0.76, 0.76); w.rect(s0, s1, z(h - 0.32), z(h - 0.2), marco, 0.62, 0.62);
    for (let i = 0; i < n; i++) { const x = s0 + 0.35 + (s1 - s0 - 0.7) * i / (n - 1); w.rect(x - 0.12, x + 0.12, z(h - 0.52), z(h - 0.32), marco, 0.55, 0.55); w.rect(x - 0.1, x + 0.1, z(h - 0.74), z(h - 0.52), crema, 0.32, 0.32); }
    baranda(w, s0, s1, h, 0.7);
    if (macetas) for (let x = s0 + 0.2, i = 0; x < s1 - 0.15; x += 0.36, i++) { w.rect(x - 0.1, x + 0.1, z(h), z(h + 0.2), barro, 0.62, 0.2); w.rect(x - 0.14, x + 0.14, z(h + 0.2), z(h + 0.34 + (i % 5 === 0 ? 0.6 : (i % 3) * 0.08)), hoja, 0.6, 0.14); if (i % 4 === 1) w.rect(x - 0.06, x + 0.06, z(h + 0.34), z(h + 0.42), flor, 0.62, 0.08); }
  }
  // escudo de piedra (labra genérica)
  function escudo(w, s, h) {
    w.forma(forma([[s - 0.34, z(h + 0.95)], [s + 0.34, z(h + 0.95)], [s + 0.34, z(h + 0.45)], [s, z(h)], [s - 0.34, z(h + 0.45)]]), marco, 0.12);
    for (const k of [-1, 1]) w.forma(forma([[s + k * 0.34, z(h + 0.1)], [s + k * 0.72, z(h + 0.02)], [s + k * 0.55, z(h + 0.55)], [s + k * 0.34, z(h + 0.75)]]), marco, 0.09);
    w.arco(s, z(h + 0.95), 0.42, 0.34, marco, 0.11);
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) w.rect(s + i * 0.11 - 0.035, s + i * 0.11 + 0.035, z(h + 0.3 + j * 0.15), z(h + 0.37 + j * 0.15), sombra, 0.13);
  }
  // paño con arcos de medio punto calados, sobre pilares con imposta
  function soportal(a, b, alto, arcos, suelo) {
    const w = pano(a, b), sh = forma([[0, z(g1 - 5)], [w.L, z(g1 - 5)], [w.L, z(alto)], [0, z(alto)]]);
    const curva = (s, an, mas = 0) => { const r = an / 2 + mas, k = z(suelo + 2.15), c = new THREE.Shape(); c.moveTo(s - r, mas ? k : z(suelo)); if (!mas) { c.lineTo(s + r, z(suelo)); c.lineTo(s + r, k); } else { c.moveTo(s + r, k); } c.absarc(s, k, r, 0, Math.PI); if (!mas) c.lineTo(s - r, z(suelo)); return c; };
    for (const [s, an] of arcos) sh.holes.push(new THREE.Path(curva(s, an).getPoints(16)));
    w.forma(sh, sillar, 0, 0.55);
    for (const [s, an] of arcos) {
      const aro = new THREE.Shape(); aro.absarc(s, z(suelo + 2.15), an / 2 + 0.34, 0, Math.PI, false); aro.absarc(s, z(suelo + 2.15), an / 2, Math.PI, 0, true); w.forma(aro, crema, 0.04);
      for (const k of [-1, 1]) { const x = s + k * (an / 2 + 0.17); w.rect(x - 0.27, x + 0.27, z(suelo + 1.95), z(suelo + 2.15), marco, 0.12, 0.72); w.rect(x - 0.25, x + 0.25, z(suelo), z(suelo + 0.3), marco, 0.08, 0.66); }
    }
    return w;
  }
  const fijos = new Set([sillar, ripio, ...Object.values(T)]);
  const vaciar = () => { while (grupo.children.length) { const m = grupo.children.pop(); m.geometry.dispose(); if (m.material.map && !fijos.has(m.material)) { m.material.map.dispose(); m.material.dispose(); } } };
  function construir() {
    vaciar();
    const marca = (rc, desde) => grupo.children.slice(desde).forEach((m) => { m.userData.rc = rc; });
    let n0 = grupo.children.length;

    // ================= la casa de la esquina (Subida Picota, 2) =================
    const P = g1 + 0.15, F1 = g1 + 4.1, F2 = F1 + 3.4, E = F2 + 3.1, hondo = g1 - 5;
    const NE = [-24, 12.75], NO = [-35.7, 12.55], SO = [-36.2, 3.15], SE = [-24, 3.1];
    // --- fachada norte: CaixaBank, ventanas, el escudo y el arco de la esquina ---
    const no = soportal(NE, NO, F1, [[10.35, 2]], P);
    muro(NE, NO, z(F1), z(E), revoco);
    const fn = pano(NE, NO), L = fn.L;
    fn.rect(0, L - 2.7, z(F1 - 0.14), z(F1), marco, 0.08); fn.rect(0, L, z(F2 - 0.2), z(F2 - 0.02), marco, 0.12, 0.12);
    // portal de CaixaBank, con sus escalones
    const pb = g1 + (g2 - g1) * 0.85;
    hueco(fn, 1.55, pb + 0.35, 1.3, F1 + 2.3 - pb - 0.35, 'reja');
    fn.rect(0.45, 2.65, z(hondo), z(pb + 0.18), losa, 0.55, 0.55); fn.rect(0.65, 2.45, z(pb + 0.18), z(pb + 0.35), losa, 0.3, 0.3);
    rotulo(fn, 1.55, F1 + 2.75, 2.1, 0.45, ['CaixaBank'], null, '#2a2a2a', 0.14);
    for (const s of [4.1, 6.7]) {
      hueco(fn, s, F1 + 0.1, 1.15, 2.4, 'balconera'); baranda(fn, s - 0.68, s + 0.68, F1 + 0.1, 0.16);
      hueco(fn, s, g1 + 2.5, 1.1, 0.6, 'reja');
    }
    for (const s of [1.55, 4.1, 6.7]) { hueco(fn, s, F2 + 0.05, 0.95, 2.05, 'persiana'); balcon(fn, s, F2 + 0.05, 1.7); }
    escudo(fn, 8.9, F2 + 0.7);
    for (const x of [2.9, 5.4]) fn.rect(x - 0.04, x + 0.04, z(g2 - 2), z(E - 0.3), marco, 0.12, 0.08);
    // --- fachada de poniente (calle Sancho García): dos arcos sobre pilares ---
    soportal(NO, SO, F1, [[2.2, 2.75], [5.6, 2.45]], P);
    muro(NO, SO, z(F1), z(E), revoco);
    const fo = pano(NO, SO);
    fo.rect(0, fo.L, z(F1 - 0.14), z(F1), marco, 0.08); fo.rect(0, fo.L, z(F2 - 0.2), z(F2 - 0.02), marco, 0.12, 0.12);
    hueco(fo, 6.6, F1 + 0.15, 1.1, 2.4, 'balconera'); balcon(fo, 6.6, F1 + 0.15, 1.8);
    hueco(fo, 6.6, F2 + 0.05, 0.95, 2.05, 'persiana'); balcon(fo, 6.6, F2 + 0.05, 1.8);
    escudo(fo, 3.4, F2 + 0.8);
    rotulo(fo, 3.1, F1 + 0.65, 1, 1.05, ['CALLE', 'DE SANCHO', 'GARCÍA'], '#efe8d6', '#27408a', 0.1);
    fo.rect(4.05, 4.55, z(F1 + 0.8), z(F1 + 1.12), sombra, 0.07);
    fo.rect(fo.L - 0.35, fo.L - 0.25, z(hondo), z(E - 0.3), marco, 0.14, 0.1);
    // --- balcones de esquina: una sola losa que dobla por las dos fachadas ---
    for (const [h, tipo] of [[F1 + 0.15, 'balconera'], [F2 + 0.05, 'persiana']]) {
      const al = tipo === 'balconera' ? 2.4 : 2.05;
      hueco(fn, L - 0.75, h, 1.05, al, tipo); hueco(fo, 0.75, h, 1.05, al, tipo);
      balcon(fn, L - 0.55, h, 1.9, 0.65); balcon(fo, 0.55, h, 1.9, 0.65);
      malla([[NO[0] - 0.7, NO[1], z(h)], [NO[0], NO[1], z(h)], [NO[0], NO[1] + 0.7, z(h)], [NO[0] - 0.7, NO[1] + 0.7, z(h)]], marco, (p) => [p[0], p[1]]);
    }
    // --- dentro de los soportales: suelo, techo, escaparate y puertas ---
    const dn = [-33.3, 12.2], ds = [-33.3, 3.6];
    const dentro = muro(dn, ds, z(hondo), z(F1), sillar);
    hueco(dentro, 2.4, P + 0.55, 1.7, 1.9, 'reja'); dentro.rect(1.55, 3.25, z(P + 0.55), z(P + 2.45), verde, 0.1); for (const x of [1.95, 2.4, 2.85]) dentro.rect(x - 0.03, x + 0.03, z(P + 0.55), z(P + 2.45), claro, 0.12); dentro.rect(1.55, 3.25, z(P + 1.5), z(P + 1.56), claro, 0.12);
    hueco(dentro, 4.6, P + 0.02, 1, 2.4, 'puerta'); hueco(dentro, 7.2, P + 0.02, 1.1, 2.4, 'puerta');
    muro(ds, [-36.1, 3.4], z(hondo), z(F1), sillar); muro([-33.3, 12.6], dn, z(hondo), z(F1), sillar);
    for (const [h, mat] of [[P, losa], [F1 - 0.35, claro]]) malla([[-33.3, 3.6, z(h)], [-33.3, 12.6, z(h)], [-35.8, 12.55, z(h)], [-36.2, 3.4, z(h)]], mat, (p) => [p[0], p[1]]);
    // --- resto de muros, alero y tejado a cuatro aguas ---
    muro(SO, SE, z(hondo), z(E), revoco); muro(SE, NE, z(hondo), z(E), revoco);
    for (const w of [fn, fo, pano(SO, SE)]) { w.rect(-0.1, w.L + 0.1, z(E - 0.28), z(E - 0.1), marco, 0.18, 0.18); w.rect(-0.2, w.L + 0.2, z(E - 0.1), z(E + 0.04), crema, 0.3, 0.3); }
    const al = [[-23.9, 13.15], [-36.15, 12.95], [-36.65, 2.75], [-23.9, 2.7]].map((p) => [...p, z(E)]), c1 = [-27.5, 7.9, z(E + 2)], c2 = [-32.2, 7.9, z(E + 2)];
    faldon([al[0], al[1], c2, c1]); faldon([al[1], al[2], c2]); faldon([al[2], al[3], c1, c2]); faldon([al[3], al[0], c1]);
    const chim = pano([-27, 10], [-26.5, 10]); chim.rect(0, 0.5, z(E + 0.5), z(E + 2.9), lam({ color: '#9a948a' }), 0.25, 0.5);
    marca('7521301VL3772S', n0); n0 = grupo.children.length;

    // ================= San Bartolomé, 2: la casa amarilla de los balcones =================
    const H1 = g2 + 3.2, H2 = H1 + 2.9, Ea = H2 + 2.7;
    const a = [-20, 12.75], b = [-24, 12.7], c = [-24, -0.9], d = [-20.1, -0.9];
    const f2 = muro(a, b, z(g2 - 5), z(Ea), amarillo);
    muro(b, c, z(g2 - 5), z(Ea), revoco); muro(c, d, z(g2 - 5), z(Ea), revoco); muro(d, [-20, 9.25], z(g2 - 5), z(Ea), revoco);
    hueco(f2, 2.55, g2 + 0.2, 1.25, 2.55, 'puerta'); f2.rect(1.6, 3.5, z(g2 - 3), z(g2 + 0.2), losa, 0.3, 0.3);
    hueco(f2, 1.7, H1 + 0.1, 0.95, 2.1, 'persiana'); balcon(f2, 1.7, H1 + 0.1, 2.1);
    for (const s of [1.1, 3]) hueco(f2, s, H2 + 0.05, 0.95, 2, 'persiana');
    f2.rect(3.82, 3.92, z(g2 - 2), z(Ea), lam({ color: '#8d9396' }), 0.12, 0.08);
    faldon([[-19.8, 13.6, z(Ea)], [-24.2, 13.6, z(Ea)], [-24.2, 6, z(Ea + 1.3)], [-19.8, 6, z(Ea + 1.3)]]);
    faldon([[-24.2, -1.3, z(Ea)], [-19.8, -1.3, z(Ea)], [-19.8, 6, z(Ea + 1.3)], [-24.2, 6, z(Ea + 1.3)]]);
    for (const [u, q] of [[-24, b], [-20, a]]) malla([[u, q[1], z(Ea)], [u, -0.9, z(Ea)], [u, 6, z(Ea + 1.3)]], revoco, (p) => [p[1], p[2]]);
    marca('7521302VL3772S', n0); n0 = grupo.children.length;

    // ================= San Bartolomé, 4: el tramo junto a la escalinata, con su portalillo =================
    const e = [-14.8, 12.95], f = [-20, 12.8];
    const f4 = muro(e, f, z(g2 - 5), z(Ea), claro);
    muro([-14.8, 9.25], e, z(g2 - 5), z(Ea), claro); muro([-20, 9.25], [-14.8, 9.25], z(g2 - 5), z(Ea), claro);
    f4.rect(3.6, f4.L, z(g2 - 2), z(g3 + 0.9), ripio, 0.04);
    hueco(f4, 0.9, H2 + 0.35, 0.42, 0.62, 'reja'); hueco(f4, 1.3, H1 + 0.35, 0.55, 0.75, 'reja');
    rotulo(f4, 2.55, H1 + 0.45, 0.62, 0.8, ['CALLE DE', 'SAN', 'BARTOLOMÉ'], '#efe8d6', '#7a2a22', 0.06);
    // portalillo que sobresale, con puerta, ventanuco y tejaroz
    f4.rect(1.5, 4.1, z(g2 - 2), z(g3 + 2.55), crema, 0.22, 0.22);
    const pp = pano(f4.en(1.5, 0, 0.23).slice(0, 2), f4.en(4.1, 0, 0.23).slice(0, 2));
    hueco(pp, 0.75, g3 - 0.15, 0.72, 2, 'puerta'); hueco(pp, 1.85, g3 + 0.75, 0.55, 0.75, 'reja');
    faldon([[-15.9, 13.85, z(g3 + 2.55)], [-19.2, 13.8, z(g3 + 2.55)], [-19.2, 12.85, z(g3 + 3)], [-15.9, 12.9, z(g3 + 3)]]);
    // balcón corrido de arriba, a lo largo de las dos casas
    balcon(f4, 4.4, H2, 1.9, 0.7); balcon(f2, 2, H2, 3.9, 0.7); hueco(f4, 4.2, H2 + 0.05, 0.9, 1.95, 'persiana');
    // alero de madera y chimenea
    for (const w of [f2, f4]) { w.rect(0, w.L, z(Ea - 0.16), z(Ea), carpinteria, 0.75, 0.75); for (let s = 0.3; s < w.L; s += 0.6) w.rect(s - 0.06, s + 0.06, z(Ea - 0.34), z(Ea - 0.16), carpinteria, 0.6, 0.6); }
    faldon([[-14.5, 13.7, z(Ea)], [-20.2, 13.6, z(Ea)], [-20.2, 9, z(Ea + 0.9)], [-14.5, 9, z(Ea + 0.9)]]);
    malla([[-14.8, 12.95, z(Ea)], [-14.8, 9.25, z(Ea)], [-14.8, 9.25, z(Ea + 0.85)]], claro, (p) => [p[1], p[2]]);
    const ch = pano([-18.2, 11], [-17.5, 11]); ch.rect(0, 0.7, z(Ea), z(Ea + 1.9), claro, 0.3, 0.6); ch.rect(-0.08, 0.78, z(Ea + 1.9), z(Ea + 2.1), hierro, 0.38, 0.76);
    marca('7521303VL3772S', n0); n0 = grupo.children.length;

    // ================= Subida Picota, 1: La Taberna del Peri (fachada a la plaza y lateral) =================
    const B0 = Math.min(g4, g5), S = g4 + 0.1, A1 = S + 4, A2 = A1 + 3.3, A3 = A2 + 3.1, Et = A3 + 1.9;
    const pn = [-43.3, 29.5], ps = [-44.35, 21.6], pe = [-35.2, 22.55], pne = [-35.3, 29.6];
    const pr = muro(pn, ps, z(B0 - 5), z(Et), claro), la = muro(ps, pe, z(B0 - 5), z(Et), claro);
    muro(pe, pne, z(B0 - 5), z(Et), revoco); const nn = muro(pne, pn, z(Math.min(B0, g6) - 5), z(Et), claro);
    const M = pr.L;
    // esquinas de sillería, impostas y alero
    for (const w of [pr, la, nn]) {
      for (let y = B0, i = 0; y < Et - 0.4; y += 0.42, i++) { const a = i % 2 ? 0.62 : 0.4; w.rect(0, a, z(y), z(y + 0.39), marco, 0.05); w.rect(w.L - (i % 2 ? 0.4 : 0.62), w.L, z(y), z(y + 0.39), marco, 0.05); }
      w.rect(0, w.L, z(A3 - 0.12), z(A3 + 0.06), marco, 0.08);
      w.rect(-0.15, w.L + 0.15, z(Et - 0.25), z(Et - 0.05), marco, 0.2, 0.2); w.rect(-0.25, w.L + 0.25, z(Et - 0.05), z(Et + 0.07), lam({ color: '#8d9396' }), 0.34, 0.34);
    }
    // planta baja: el portón acristalado, la puerta, el toldo y los rótulos
    for (const [s, an] of [[2.45, 2.9], [6, 1.9]]) {
      pr.rect(s - an / 2 - 0.2, s + an / 2 + 0.2, z(S), z(S + 3.05), marco, 0.07); pr.rect(s - an / 2, s + an / 2, z(S), z(S + 2.85), oscura, 0.09);
      const hojas = an > 2 ? 3 : 2, paso = an / hojas;
      for (let i = 0; i < hojas; i++) { const c = s - an / 2 + paso * (i + 0.5); pr.rect(c - paso * 0.36, c + paso * 0.36, z(S + 1.35), z(S + 2.3), vidrio, 0.11); pr.arco(c, z(S + 2.3), paso * 0.72, paso * 0.36 + 0.02, vidrio, 0.11); for (let x = c - paso * 0.3; x < c + paso * 0.35; x += paso * 0.2) pr.rect(x - 0.01, x + 0.01, z(S + 0.15), z(S + 1.15), hierro, 0.105); pr.rect(c + paso / 2 - 0.02, c + paso / 2 + 0.02, z(S), z(S + 2.8), hierro, 0.12); }
    }
    pr.rect(0.65, 7.25, z(S + 3.12), z(S + 3.62), toldo, 0.3, 0.3); pr.rect(0.65, 7.25, z(S + 3.62), z(S + 3.7), crema, 0.36, 0.36);
    rotulo(pr, 3.95, S + 3.14, 5.6, 0.45, ['LA TABERNA DEL PERI'], null, '#1d1d1d', 0.33);
    rotulo(pr, 7.45, S + 1.95, 0.66, 0.6, ['BAR DE', 'COPAS'], '#d9c19b', '#4a2f1e');
    rotulo(pr, 7.3, S + 3.85, 0.62, 0.7, ['PLAZA', 'DE', 'ESPAÑA'], '#efe8d6', '#27408a');
    for (let h = S; h < S + 0.95; h += 0.3) pr.rect(7.15 - (h < S + 0.6 ? 0.03 : 0), 7.75 + (h < S + 0.6 ? 0.03 : 0), z(h), z(h + 0.3), oscura, 0.5, 0.45);
    // las dos plantas de balcones corridos y el ventanuco de arriba
    for (const h of [A1, A2]) { hueco(pr, 3.9, h + 0.02, 1.15, 2.4, 'balconera'); pr.rect(3.33, 4.47, z(h + 1.95), z(h + 2.42), carpinteria, 0.12); balconMensulas(pr, 0.95, 6.95, h, 6, true); }
    hueco(pr, 3.9, A3 + 0.5, 0.65, 0.85, 'reja');
    // lateral a la Subida a la Picota
    const g45 = (s) => g4 + (g5 - g4) * s / la.L;
    hueco(la, 4, g45(4) + 1.35, 0.95, 1.75, 'balconera');
    hueco(la, 7.2, g45(7.2) + 0.15, 0.95, 2.35, 'puerta');
    hueco(la, 4, A1 + 0.1, 0.9, 2.15, 'balconera'); baranda(la, 3.45, 4.55, A1 + 0.1, 0.14);
    hueco(la, 7.3, A1 + 0.9, 0.6, 0.8, 'reja'); hueco(la, 6.8, A3 - 0.95, 0.55, 0.65, 'reja');
    hueco(la, 4.2, A2 + 0.02, 1.05, 2.25, 'balconera'); balconMensulas(la, 2.75, 5.75, A2, 4, false);
    hueco(la, 4.1, A3 + 0.45, 0.6, 0.75, 'reja');
    rotulo(la, 0.95, A1 + 0.55, 0.75, 0.9, ['SUBIDA', 'A LA', 'PICOTA'], '#efe8d6', '#27408a');
    la.rect(2.3, 2.4, z(g45(2.3) - 1), z(Et - 0.25), verde, 0.12, 0.08);
    // lateral norte, a Isabel la Católica: zócalo de mampostería, rótulos del Figón Postigo y huecos
    const Ln = nn.L, dx = (x) => Ln - x; // x = distancia a la esquina de la plaza
    const calleN = (x) => g4 + (g6 - g4) * x / Ln;
    nn.forma(forma([[0, z(Math.min(g4, g6) - 4)], [Ln, z(Math.min(g4, g6) - 4)], [Ln, z(S + 3.15)], [0, z(S + 3.15)]]), ripio, 0.055);
    hueco(nn, dx(2), calleN(2) + 0.55, 0.85, 0.9, 'reja');
    hueco(nn, dx(6.4), calleN(6.4) + 0.1, 1, 2.2, 'puerta');
    for (const [x, h, an, al] of [[2.9, A1 + 0.5, 0.65, 1], [6.3, A1 + 0.5, 0.65, 1], [6.3, A2 + 0.6, 0.65, 1], [2.9, A3 + 0.2, 0.55, 0.8]]) hueco(nn, dx(x), h, an, al, 'reja');
    hueco(nn, dx(4.6), A2 + 0.02, 0.95, 2.1, 'balconera'); balconMensulas(nn, dx(5.5), dx(3.7), A2, 2, false);
    rotulo(nn, dx(1.05), S + 3.35, 0.72, 1.3, ['CALLE', 'DE', 'ISABEL', 'LA', 'CATÓLICA'], '#efe8d6', '#27408a', 0.1);
    rotulo(nn, dx(3.3), calleN(3.3) + 1.9, 0.75, 1.15, ['FIGÓN', 'POSTIGO', 'Cordero asado', 'RESTAURANTE'], '#15130f', '#f4f0e6', 0.11);
    // rótulo colgante, a dos caras, perpendicular a la pared
    for (const k of [-0.03, 0.03]) {
      const x0 = pn[0] + 5.1 + k, cartel = pano([x0, k > 0 ? 29.75 : 31.15], [x0, k > 0 ? 31.15 : 29.75]);
      rotulo(cartel, 0.7, S + 3.3, 1.4, 1.1, ['FIGÓN POSTIGO', 'Cordero lechal', 'asado en horno de leña', 'RESTAURANTE'], '#15130f', '#f4f0e6', 0);
    }
    nn.rect(dx(1.8), dx(0.55), z(S + 4.72), z(S + 4.75), hierro, 0.12, 0.03);
    nn.rect(dx(0.5), dx(0.4), z(calleN(0.5) + 0.3), z(Et - 0.25), lam({ color: '#a9b0b3' }), 0.14, 0.1);
    for (const [x, h] of [[3.4, A1 - 0.5], [7, A1 - 0.3]]) nn.rect(dx(x + 0.9), dx(x - 0.9), z(h), z(h + 0.05), sombra, 0.09, 0.03);

    const cima = [-39.6, 25.7, z(Et + 2.1)], ale = [[-43.6, 29.85], [-44.75, 21.25], [-34.85, 22.2], [-34.95, 29.95]].map((p) => [...p, z(Et + 0.05)]);
    ale.forEach((a, i) => faldon([a, ale[(i + 1) % 4], cima]));
    marca('7522101VL3772S', n0); n0 = grupo.children.length;

    // ================= Subida Picota, 3 (el estanco) y 5, enfrente de la escalinata =================
    const tejado2 = (so, se, ne, no, alero, sube, muroMat) => {
      const med = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ro = med(so, no), re = med(se, ne), k = (p, dy) => [p[0], p[1] + dy, z(alero)], c = (p) => [p[0], p[1], z(alero + sube)];
      faldon([k(so, -0.55), k(se, -0.55), c(re), c(ro)]); faldon([k(ne, 0.3), k(no, 0.3), c(ro), c(re)]);
      for (const [p, q, r] of [[so, no, ro], [se, ne, re]]) malla([[...p, z(alero)], [...q, z(alero)], c(r)], muroMat, (v) => [v[1], v[2]]);
    };
    const ladrillo = lam({ color: '#a8603f' }), blanco = lam({ color: '#dcd0bc' });
    function casa(so, se, ne, no, ga, gb, mat, E, sube) {
      const base = Math.min(ga, gb) - 5, w = muro(so, se, z(base), z(E), mat);
      muro(se, ne, z(base), z(E), mat); muro(ne, no, z(base), z(E), mat); muro(no, so, z(base), z(E), mat);
      w.rect(-0.1, w.L + 0.1, z(E - 0.34), z(E - 0.12), ladrillo, 0.22, 0.22); w.rect(-0.2, w.L + 0.2, z(E - 0.12), z(E + 0.04), marco, 0.4, 0.4);
      tejado2(so, se, ne, no, E, sube, mat);
      return { w, calle: (x) => ga + (gb - ga) * x / w.L };
    }
    // -- número 3 --
    const S3 = (g5 + g11) / 2, B1 = S3 + 3.9, B2 = B1 + 3.3, E3 = B2 + 3.3;
    const n3 = casa([-35.4, 22.3], [-25.6, 22.7], [-26.4, 29.5], [-35.6, 29.3], g5, g11, blanco, E3, 1.7), w3 = n3.w;
    for (const h of [B1, B2]) {
      for (const x of [2, 5, 7.9]) { hueco(w3, x, h + 0.02, 1.1, 2.35, 'balconera'); w3.rect(x - 0.56, x + 0.56, z(h + 1.55), z(h + 2.37), carpinteria, 0.13); for (let y = h + 1.62; y < h + 2.3; y += 0.1) w3.rect(x - 0.54, x + 0.54, z(y), z(y + 0.025), persiana, 0.14); }
      balconMensulas(w3, 0.55, w3.L - 0.45, h, 8, false);
    }
    // estanco con su cierre metálico, portón y puerta con montante
    const y1 = n3.calle(2.1);
    w3.rect(1.25, 2.95, z(y1 - 0.4), z(y1 + 2.75), oscura, 0.09); for (let y = y1; y < y1 + 2.7; y += 0.12) w3.rect(1.3, 2.9, z(y), z(y + 0.03), carpinteria, 0.1);
    rotulo(w3, 2.1, y1 + 2.75, 2, 0.55, ['TABACOS', 'Exp. n.º 1'], '#6e5546', '#f2ede4', 0.13);
    for (const [x, al, m] of [[5.2, 2.7, oscura], [7.95, 2.5, carpinteria]]) {
      const g = n3.calle(x);
      w3.rect(x - 0.85, x + 0.85, z(g - 0.4), z(g + al + 0.16), marco, 0.07); w3.rect(x - 0.68, x + 0.68, z(g - 0.4), z(g + al), m, 0.09);
      for (const k of [-0.34, 0.34]) for (let y = g + 0.2; y < g + al - 0.6; y += 0.6) w3.rect(x + k - 0.22, x + k + 0.22, z(y), z(y + 0.44), carpinteria, 0.11, 0.02);
      w3.rect(x - 0.015, x + 0.015, z(g), z(g + al), hierro, 0.12);
      if (m === carpinteria) w3.rect(x - 0.68, x + 0.68, z(g + al - 0.5), z(g + al - 0.04), vidrio, 0.12);
    }
    w3.rect(0.2, 0.3, z(n3.calle(0) - 1), z(E3 - 0.3), lam({ color: '#6d6158' }), 0.14, 0.1);
    for (const x of [0, w3.L]) w3.rect(Math.max(0, x - 0.3), Math.min(w3.L, x + 0.3), z(n3.calle(x) - 1), z(n3.calle(x) + 1), marco, 0.05);
    marca('7522102VL3772S', n0); n0 = grupo.children.length;

    // -- número 5: la del machón de sillería y el remate de ladrillo --
    const S5 = (g11 + g12) / 2, C1 = S5 + 3.6, C2 = C1 + 3.1, E5 = C2 + 2.8;
    const n5 = casa([-25.55, 21.8], [-18.6, 21.3], [-19.8, 30], [-26.4, 29.5], g11, g12, claro, E5, 1.6), w5 = n5.w;
    w5.rect(0, 1.05, z(n5.calle(0) - 3), z(E5 - 1.3), sillar, 0.1); w5.rect(0, 1.05, z(E5 - 1.3), z(E5 - 0.34), ladrillo, 0.1);
    for (let y = E5 - 1.25; y < E5 - 0.4; y += 0.14) w5.rect(0, 1.05, z(y), z(y + 0.025), crema, 0.11);
    for (const h of [C1, C2]) {
      for (const x of [2.3, 4.9]) { hueco(w5, x, h + 0.02, 1, 2.2, 'balconera'); }
      balconMensulas(w5, 1.3, 6.3, h, 5, false);
    }
    const d1 = n5.calle(1.9); hueco(w5, 1.9, d1 + 0.05, 1, 2.4, 'puerta');
    rotulo(w5, 1.9, d1 + 2.72, 0.3, 0.32, ['5'], '#efe8d6', '#27408a', 0.14);
    const d2 = n5.calle(3.7); w5.rect(3.05, 4.3, z(d2 - 0.2), z(d2 + 2.5), crema, 0.07);
    const d3 = n5.calle(5.6); hueco(w5, 5.6, d3, 1.9, 2.75, 'puerta');
    w5.rect(1.0, 1.1, z(n5.calle(1) - 1), z(C1 - 0.6), lam({ color: '#8a5a45' }), 0.16, 0.1);
    const chim5 = pano([-21.5, 25], [-20.9, 25]); chim5.rect(0, 0.6, z(E5 + 0.6), z(E5 + 2.3), blanco, 0.3, 0.6); chim5.rect(-0.1, 0.7, z(E5 + 2.3), z(E5 + 2.48), ladrillo, 0.4, 0.8);
    marca('7522103VL3772S', n0); n0 = grupo.children.length;

    // ================= la casa del Figón, con el pasadizo que sale por detrás =================
    const P0 = g9, PF = g10, F1f = P0 + 3.1, F2f = F1f + 3.2, Ef = F2f + 2.7, Er = Ef - 0.6, abajo = Math.min(P0, PF) - 5;
    const fa = [-9.4, 19.9], fb = [-8.8, 14.4];
    // paño con la boca del pasadizo
    const conArco = (a, b, alto, centro) => {
      const w = pano(a, b), sh = forma([[0, z(abajo)], [w.L, z(abajo)], [w.L, z(alto)], [0, z(alto)]]), c = centro(w.L), hoyo = new THREE.Path();
      hoyo.moveTo(c - 0.82, z(PF)); hoyo.lineTo(c + 0.82, z(PF)); hoyo.lineTo(c + 0.82, z(PF + 1.95)); hoyo.absarc(c, z(PF + 1.95), 0.82, 0, Math.PI); hoyo.lineTo(c - 0.82, z(PF)); sh.holes.push(hoyo);
      w.forma(sh, blanco, 0, 0.3);
      const aro = new THREE.Shape(); aro.absarc(c, z(PF + 1.95), 1.14, 0, Math.PI, false); aro.absarc(c, z(PF + 1.95), 0.82, Math.PI, 0, true); w.forma(aro, marco, 0.05);
      for (const k of [-0.98, 0.98]) w.rect(c + k - 0.16, c + k + 0.16, z(PF), z(PF + 1.95), marco, 0.05);
      return w;
    };
    const ff = conArco(fa, fb, Ef, (L) => L - 1.15);
    hueco(ff, 1.55, P0 + 0.85, 1.15, 1.2, 'reja'); ff.rect(0.7, 2.4, z(P0 + 0.2), z(P0 + 0.85), marco, 0.06);
    hueco(ff, 2.25, F1f + 0.1, 0.95, 2.1, 'balconera'); baranda(ff, 1.7, 2.8, F1f + 0.1, 0.14);
    hueco(ff, 1.5, F2f + 0.15, 1.05, 1.7, 'persiana'); hueco(ff, 2.9, F2f + 0.45, 0.55, 1.1, 'persiana'); hueco(ff, 4.45, F2f - 0.35, 0.95, 2.3, 'persiana');
    ff.rect(0.45, 3.45, z(F2f - 0.35), z(F2f - 0.18), marco, 0.55, 0.55);
    rotulo(ff, 1.95, F2f - 0.18, 3, 1.2, ['FIGÓN ZUTE EL MENOR', 'CORDERO ASADO', 'EN HORNO DE LEÑA', '← a 70 m'], '#e9e1ce', '#3a1f16', 0.58);
    for (let x = 0.5; x <= 3.4; x += 0.2) ff.rect(x - 0.012, x + 0.012, z(F2f + 1), z(F2f + 1.35), hierro, 0.55, 0.02); ff.rect(0.45, 3.45, z(F2f + 1.33), z(F2f + 1.38), hierro, 0.55, 0.04);
    rotulo(ff, 0.75, P0 + 3.05, 0.9, 0.45, ['Figón Zute–MENOR', 'Traslado ←'], '#17181a', '#f4f0e6', 0.1);
    rotulo(ff, 0.72, P0 + 2.15, 0.75, 0.75, ['P'], '#1f4fa8', '#ffffff', 0.1);
    ff.rect(0.12, 0.22, z(P0), z(Ef - 0.2), lam({ color: '#a9b0b3' }), 0.14, 0.1);
    // fachada a la calle, con el tejaroz de madera
    const fc = muro([-2.4, 21.1], fa, z(abajo), z(Ef), blanco);
    for (const x of [2.2, 5.2]) hueco(fc, x, P0 - 0.1, 0.9, 2.25, 'puerta');
    for (const x of [1.6, 4.2]) hueco(fc, x, F2f + 0.2, 0.8, 1.2, 'persiana');
    fc.rect(2.6, fc.L - 0.3, z(P0 + 2.9), z(P0 + 3.08), carpinteria, 0.7, 0.7); for (let x = 2.8; x < fc.L - 0.4; x += 0.5) fc.rect(x - 0.05, x + 0.05, z(P0 + 2.72), z(P0 + 2.9), carpinteria, 0.55, 0.55);
    muro([-1.7, 17], [-2.4, 21.1], z(abajo), z(Ef), blanco); muro([-1.7, 14.4], [-1.7, 17], z(Er - 0.2), z(Ef), blanco);
    muro(fb, [-1.7, 14.4], z(abajo), z(Ef), blanco); 
    muro([5, 16.7], [-1.7, 16.7], z(abajo), z(Er), claro);
    muro([5, 14.4], [5, 16.7], z(abajo), z(Er), claro);
    const fd = conArco([-1.7, 14.4], [5, 14.4], Er, (L) => L - 1.6); // la salida, por detrás
    hueco(fd, 1.6, PF + 3.4, 0.6, 0.75, 'reja');
    // el pasadizo: paredes, suelo, techo y pasamanos
    muro([-9.05, 16.37], [4.25, 16.37], z(PF - 1), z(PF + 2.8), sillar); muro([2.55, 14.68], [-8.85, 14.68], z(PF - 1), z(PF + 2.8), sillar); muro([4.25, 16.37], [4.25, 14.45], z(PF - 1), z(PF + 2.8), sillar);
    for (const [h, mat] of [[PF + 0.02, losa], [PF + 2.79, carpinteria]]) { malla([[-8.95, 14.68, z(h)], [4.25, 14.68, z(h)], [4.25, 16.37, z(h)], [-9.1, 16.37, z(h)]], mat, (p) => [p[0], p[1]]); malla([[2.55, 14.45, z(h)], [4.25, 14.45, z(h)], [4.25, 14.68, z(h)], [2.55, 14.68, z(h)]], mat, (p) => [p[0], p[1]]); }
    const pm = pano([-9.9, 16.15], [-7.9, 16.15]); pm.rect(0, 2, z(PF + 0.95), z(PF + 1), hierro, 0, 0.05); for (const x of [0.05, 1.95]) pm.rect(x - 0.025, x + 0.025, z(PF - 0.3), z(PF + 0.95), hierro, 0, 0.05);
    faldon([[-9.95, 20.35, z(Ef)], [-9.3, 14, z(Ef)], [-5.4, 14, z(Ef + 1.5)], [-5.8, 20.9, z(Ef + 1.5)]]);
    faldon([[-1.4, 14, z(Ef)], [-2, 21.6, z(Ef)], [-5.8, 20.9, z(Ef + 1.5)], [-5.4, 14, z(Ef + 1.5)]]);
    malla([[-8.8, 14.4, z(Ef)], [-1.7, 14.4, z(Ef)], [-5.4, 14.4, z(Ef + 1.5)]], blanco, (p) => [p[0], p[2]]);
    malla([[-2.4, 21.1, z(Ef)], [-9.4, 19.9, z(Ef)], [-5.8, 20.6, z(Ef + 1.5)]], blanco, (p) => [p[0], p[2]]);
    faldon([[-1.7, 14, z(Er)], [5.3, 14, z(Er)], [5.3, 15.55, z(Er + 0.55)], [-1.7, 15.55, z(Er + 0.55)]]);
    faldon([[5.3, 17, z(Er)], [-1.7, 17, z(Er)], [-1.7, 15.55, z(Er + 0.55)], [5.3, 15.55, z(Er + 0.55)]]);
    marca('7522812VL3772S', n0);
    // ================= frente sur de la plaza: Fidelia, Yente, el 16, la farmacia, la esquina y las casas viejas =================
    {
      const [gF, gY, g16, gFa, gEs, gEste, gVe, gVo, gFu] = gp;
      const A = [-56.7, 19.3], B = [-66.1, 20.7], C = [-72.9, 21.8], D = [-81.8, 25.5], E = [-88.3, 28.2], H = [-92.4, 29.9];
      const Ab = [-58.5, 10.4], Bb = [-67.4, 12.2], Cb = [-74.3, 17.6], Db = [-84.5, 19], Eb = [-91, 21.7], Hb = [-94.6, 23.2];
      const gris = lam({ color: '#565a55' }), cristal = lam({ color: '#8d9ea6' }), verdeP = lam({ color: '#7d9e80' }), verdeO = lam({ color: '#5c7d62' }), teja16 = lam({ color: '#8d8880' });
      const persianaVerde = (w, s, h, an, al) => { hueco(w, s, h, an, al, 'persiana'); w.rect(s - an / 2, s + an / 2, z(h), z(h + al), verdeP, 0.115, 0.01); for (let y = h + 0.1; y < h + al; y += 0.13) w.rect(s - an / 2, s + an / 2, z(y), z(y + 0.025), verdeO, 0.125); };
      const chico = (w, s, h, an = 0.6, al = 0.75) => hueco(w, s, h, an, al, 'reja');
      // cuatro paredes y tejado; fa/fb = esquinas de la fachada (izquierda y derecha vistas de frente)
      function bloque(fa, fb, bb, ba, g, alto, mat, lado, sube) {
        const E0 = g + alto, base = z(g - 7), f = muro(fa, fb, base, z(E0), mat);
        muro(fb, bb, base, z(E0), lado); muro(bb, ba, base, z(E0), lado); muro(ba, fa, base, z(E0), lado);
        for (const w of [f]) { w.rect(0, w.L, z(E0 - 0.3), z(E0 - 0.1), marco, 0.2, 0.2); w.rect(-0.05, w.L + 0.05, z(E0 - 0.1), z(E0 + 0.05), crema, 0.34, 0.34); w.rect(0, w.L, z(g - 1), z(g + 0.7), marco, 0.04); }
        if (sube) tejado2(bb, ba, fa, fb, E0, sube, mat);
        else malla([fa, fb, bb, ba].map((p) => [...p, z(E0)]), teja16, (p) => [p[0], p[1]]);
        return f;
      }
      const puerta = (w, s, g, an, al, mat) => { w.rect(s - an / 2 - 0.2, s + an / 2 + 0.2, z(g - 0.6), z(g + al + 0.2), marco, 0.07); w.rect(s - an / 2, s + an / 2, z(g - 0.6), z(g + al), mat, 0.09); for (const k of [-an / 4, an / 4]) for (let y = g + 0.2; y < g + al - 0.5; y += 0.62) w.rect(s + k - an * 0.16, s + k + an * 0.16, z(y), z(y + 0.45), carpinteria, 0.11, 0.02); w.rect(s - 0.015, s + 0.015, z(g), z(g + al), hierro, 0.12); };
      const senal = (w, s, h) => { w.arco(s, z(h), 0.7, 0.35, lam({ color: '#c2352c' }), 0.1); w.rect(s - 0.35, s + 0.35, z(h - 0.35), z(h), lam({ color: '#c2352c' }), 0.1); w.rect(s - 0.24, s + 0.24, z(h - 0.22), z(h + 0.22), lam({ color: '#2a4fa0' }), 0.11); };
      let n = grupo.children.length; const fin = (rc) => { marca(rc, n); n = grupo.children.length; };

      // -- Fidelia: esquina con la fuente, cuatro plantas y balcón corrido --
      const F = bloque(A, B, Bb, Ab, gF, 13.2, lam({ color: '#d6bd93' }), lam({ color: '#e2dacb' }), 1.6);
      puerta(F, 2.3, gF, 1.7, 2.7, carpinteria); rotulo(F, 2.3, gF + 2.85, 1.7, 0.7, ['Fidelia'], '#cfd8cc', '#3a2c20', 0.14);
      puerta(F, 6.9, gF, 1.3, 2.8, oscura); senal(F, 4.6, gF + 2.3); rotulo(F, 0.75, gF + 1.9, 0.42, 0.5, ['B'], '#1f4fa8', '#ffffff', 0.1);
      const pie = gF + 3.9;
      for (const s of [2.6, 6.9]) { persianaVerde(F, s, pie + 0.02, 1.2, 2.3); for (const h of [pie + 3.25, pie + 6.3]) { persianaVerde(F, s, h, 1.05, 2); balcon(F, s, h, 1.75, 0.55); } }
      balconMensulas(F, -0.75, F.L - 0.05, pie, 7, false);
      const Fe = pano(Ab, A), Le = Fe.L; // fachada de la fuente
      hueco(Fe, 2.6, gEste + 0.9, 1.1, 1.8, 'reja'); puerta(Fe, 6.4, gEste + 0.3, 1.6, 2.6, carpinteria);
      Fe.rect(5.55, 7.25, z(gEste + 3), z(gEste + 3.55), hierro, 0.1); for (let x = 5.65; x < 7.2; x += 0.22) Fe.rect(x, x + 0.05, z(gEste + 3.05), z(gEste + 3.5), marco, 0.11);
      for (const s of [2.6, 6.4]) { persianaVerde(Fe, s, pie + 0.02, 1.15, 2.3); for (const h of [pie + 3.25, pie + 6.3]) { persianaVerde(Fe, s, h, 1, 2); balcon(Fe, s, h, 1.7, 0.55); } }
      balconMensulas(Fe, 0.05, Le + 0.75, pie, 7, false);
      // losa de la esquina y buhardilla
      malla([[A[0], A[1], z(pie)], [A[0] + 0.76, A[1] - 0.15, z(pie)], [A[0] + 0.88, A[1] + 0.62, z(pie)], [A[0] + 0.11, A[1] + 0.75, z(pie)]], marco, (p) => [p[0], p[1]]);
      const bh = pano([-59.4, 16.2], [-59.7, 14.6]); bh.rect(0, bh.L, z(gF + 13.5), z(gF + 15), crema, 0.1, 1); bh.rect(0.4, 1.2, z(gF + 13.9), z(gF + 14.7), sombra, 0.12); bh.rect(-0.15, bh.L + 0.15, z(gF + 15), z(gF + 15.15), carpinteria, 0.3, 1.3);
      fin('7422804VL3772S');

      // -- Café-Bar Yente --
      const Y = bloque(B, C, Cb, Bb, gY, 13.1, lam({ color: '#cfab7a' }), revoco, 1.6), py = gY + 4.15;
      puerta(Y, 1.25, gY, 1.25, 2.9, oscura); puerta(Y, 4.3, gY, 1.9, 3, carpinteria);
      for (const x of [3.7, 4.3, 4.9]) for (const y of [gY + 1.35, gY + 2.1]) Y.rect(x - 0.22, x + 0.22, z(y), z(y + 0.6), cristal, 0.125);
      rotulo(Y, 4.2, gY + 3.15, 3.1, 0.6, ['Café-Bar Yente'], '#17140f', '#f2ede0', 0.14);
      persianaVerde(Y, 4.2, py + 0.02, 1.2, 2.3);
      for (const h of [py + 3.2, py + 6.2]) { hueco(Y, 4.2, h, 1.05, 2, 'balconera'); balcon(Y, 4.2, h, 1.85, 0.55); chico(Y, 6, h + 0.6); }
      balconMensulas(Y, 0.1, Y.L - 0.25, py, 6, false);
      for (let h = gY; h < gY + 0.95; h += 0.3) Y.rect(6.0, 6.6, z(h), z(h + 0.3), oscura, 0.55, 0.5);
      Y.rect(Y.L - 0.18, Y.L - 0.08, z(gY - 0.5), z(gY + 12.8), lam({ color: '#a9b0b3' }), 0.14, 0.1);
      fin('7422803VL3772S');

      // -- número 16: tres ejes de balcones, persianas verdes y barandilla en la azotea --
      const S = bloque(C, D, Db, Cb, g16, 13.6, lam({ color: '#e0d5c0' }), revoco, 1.7);
      for (const x of [0.12, S.L - 0.12]) for (let y = g16 + 4, i = 0; y < g16 + 13.2; y += 0.42, i++) S.rect(Math.max(0, x - (i % 2 ? 0.45 : 0.28)), Math.min(S.L, x + (i % 2 ? 0.45 : 0.28)), z(y), z(y + 0.39), marco, 0.05);
      S.rect(0, S.L, z(g16 + 3.35), z(g16 + 3.65), marco, 0.09, 0.09);
      for (const h of [g16 + 6.9, g16 + 10.1]) S.rect(0, S.L, z(h - 0.25), z(h - 0.08), marco, 0.07);
      hueco(S, 1.7, g16 + 0.9, 1.7, 2.1, 'balconera'); puerta(S, 4.8, g16, 1.75, 3, oscura); puerta(S, 7.9, g16, 1.45, 2.9, carpinteria);
      rotulo(S, 4.8, g16 + 3.2, 0.34, 0.3, ['16'], '#efe8d6', '#27408a', 0.14);
      for (const s of [1.7, 4.8, 7.9]) for (const h of [g16 + 3.95, g16 + 7.15, g16 + 10.35]) { persianaVerde(S, s, h, 1.2, 2.2); balcon(S, s, h, 1.95, 0.55); }
      baranda(S, 0.1, S.L - 0.1, g16 + 13.65, 0.2);
      fin('7422802VL3772S');

      // -- la farmacia: escaparates, balcón de piedra con mirador de cristal y galería de arriba --
      const Fa = bloque(D, E, Eb, Db, gFa, 13.2, lam({ color: '#d9bd88' }), revoco, 1.7);
      Fa.rect(0, Fa.L, z(gFa - 0.6), z(gFa + 0.85), marco, 0.06); Fa.rect(0.1, Fa.L - 0.1, z(gFa + 0.85), z(gFa + 3.2), lam({ color: '#e8dcc4' }), 0.05);
      for (const s of [1.35, 3.5, 5.6]) { Fa.rect(s - 0.85, s + 0.85, z(gFa + 0.85), z(gFa + 3.15), oscura, 0.09); Fa.rect(s - 0.75, s + 0.75, z(gFa + 0.95), z(gFa + 3.05), cristal, 0.11); }
      rotulo(Fa, 2.4, gFa + 3.3, 2.4, 0.7, ['Farmacia'], '#3a2a20', '#f4efe2', 0.16);
      Fa.rect(6.35, 6.9, z(gFa + 3.25), z(gFa + 4.05), oscura, 0.4, 0.3); rotulo(Fa, 6.62, gFa + 3.4, 0.45, 0.5, ['✚'], null, '#2fa64a', 0.42);
      const pf = gFa + 4.55, mirador = (w, s0, s1, h0, h1, v, cols, filas) => {
        w.rect(s0, s1, z(h0), z(h1), cristal, v, v);
        for (let i = 0; i <= cols; i++) { const x = s0 + (s1 - s0) * i / cols; w.rect(x - 0.035, x + 0.035, z(h0), z(h1), gris, v + 0.02, 0.03); }
        for (let j = 0; j <= filas; j++) { const y = h0 + (h1 - h0) * j / filas; w.rect(s0, s1, z(y - 0.035), z(y + 0.035), gris, v + 0.02, 0.03); }
        w.rect(s0 - 0.1, s1 + 0.1, z(h1), z(h1 + 0.14), gris, v + 0.1, v + 0.1);
      };
      balconMensulas(Fa, 0.45, 6.55, pf, 5, false);
      Fa.rect(0.45, 6.55, z(pf), z(pf + 1.15), gris, 0.66, 0.05); for (let x = 0.6; x < 6.5; x += 0.22) Fa.rect(x, x + 0.09, z(pf + 0.22), z(pf + 0.92), crema, 0.68);
      Fa.rect(3.2, 3.85, z(pf + 0.1), z(pf + 1.05), hierro, 0.7); mirador(Fa, 0.45, 6.55, pf + 1.15, pf + 2.9, 0.72, 11, 3);
      mirador(Fa, 2.2, 4.7, pf + 4.3, pf + 5.6, 0.55, 5, 3); Fa.rect(2.3, 4.6, z(pf + 3.35), z(pf + 4.3), cristal, 0.1); baranda(Fa, 2.3, 4.6, pf + 3.3, 0.3);
      hueco(Fa, 3.2, gFa + 10.6, 1.1, 1.9, 'balconera'); persianaVerde(Fa, 3.2, gFa + 11.3, 1.1, 1.2); baranda(Fa, 2.6, 3.8, gFa + 10.6, 0.14);
      chico(Fa, 5.7, pf + 3.6, 0.6, 0.7); chico(Fa, 1.1, gFa + 11.6, 0.55, 0.55);
      Fa.rect(0, 0.12, z(gFa - 0.5), z(gFa + 13), lam({ color: '#8d9396' }), 0.14, 0.1);
      fin('7422802VL3772S');

      // -- la casa estrecha de la esquina, con el cuerpo volado --
      const Q = bloque(E, H, Hb, Eb, gEs, 11.6, lam({ color: '#e3d8c6' }), lam({ color: '#e3d8c6' }), 1.2);
      hueco(Q, 2.6, gEs + 0.5, 1.2, 2.3, 'reja');
      Q.rect(0, Q.L, z(gEs + 3.9), z(gEs + 11.3), lam({ color: '#e6dccb' }), 0.4, 0.4); Q.rect(0, Q.L, z(gEs + 4.3), z(gEs + 4.55), marco, 0.43);
      for (const x of [0.5, 2.2, 3.9]) Q.rect(x - 0.18, x + 0.18, z(gEs + 3.55), z(gEs + 3.9), marco, 0.4, 0.4);
      const Qv = pano(Q.en(0, 0, 0.41).slice(0, 2), Q.en(Q.L, 0, 0.41).slice(0, 2));
      persianaVerde(Qv, 2.1, gEs + 4.7, 1.25, 2.6); Qv.rect(1.45, 2.75, z(gEs + 4.7), z(gEs + 7.3), teja16, 0.13); baranda(Qv, 1.4, 2.8, gEs + 4.7, 0.18);
      for (const s of [1.4, 3]) hueco(Qv, s, gEs + 8.9, 0.6, 0.95, 'persiana');
      Qv.rect(0, Qv.L, z(gEs + 8), z(gEs + 8.18), marco, 0.05);
      fin('7422801VL3772S');

      // -- las dos casas viejas tras la fuente (callejón entre ellas y Fidelia) --
      const Va = [-44, 7], Vo = [-66.8, 8.5], Vob = [-68.2, -3.1], Vab = [-44.3, -5.5];
      const vm = [-59.4, 8], vmb = [-59.2, -4.2], viejo = lam({ color: '#cbb491' }), viejo2 = lam({ color: '#c6ab80' });
      const baja = bloque(Va, vm, vmb, Vab, gVe, 6.4, viejo, viejo, 1.7), alta = bloque(vm, Vo, Vob, vmb, gVo, 8, viejo2, viejo2, 1.5);
      baja.rect(0, baja.L, z(gVe - 4), z(gVe + 1.5), ripio, 0.05); alta.rect(0, alta.L, z(gVo - 4), z(gVo + 3), ripio, 0.05);
      rotulo(baja, 2.2, gVe + 3.7, 3.4, 0.9, ['CUERPO', 'SEGOVIA · ADMINISTRACIÓN'], '#e6dfce', '#6b655a', 0.07);
      puerta(baja, 5.4, gVe, 1.9, 2.9, carpinteria); hueco(baja, 5.4, gVe + 3.45, 1.1, 2.1, 'balconera'); balcon(baja, 5.4, gVe + 3.45, 2.1, 0.4);
      baja.rect(7.6, 9.2, z(gVe), z(gVe + 0.45), losa, 0.5, 0.45);
      puerta(baja, 11, gVe, 1.3, 2.5, oscura); hueco(baja, 11, gVe + 3.3, 1, 1.9, 'balconera'); balcon(baja, 11, gVe + 3.3, 1.7, 0.4); chico(baja, 11.1, gVe + 5.45, 0.55, 0.5);
      escudo(baja, 13.1, gVe + 3.6); baja.rect(12.45, 13.75, z(gVe + 3.45), z(gVe + 5), marco, 0.05);
      puerta(baja, 14.3, gVe, 0.85, 2.3, lam({ color: '#7d3527' }));
      hueco(alta, 3, gVo + 3.5, 1, 2, 'balconera'); balcon(alta, 3, gVo + 3.5, 1.7, 0.4); for (const s of [2.2, 4]) chico(alta, s, gVo + 6.3, 0.6, 0.65);
      hueco(alta, 1.8, gVo + 0.9, 1.2, 0.95, 'persiana'); puerta(alta, 4.8, gVo - 0.1, 0.9, 2.3, sombra); rotulo(alta, 5.6, gVo + 2.5, 0.8, 0.5, ['Bar'], '#1d1a14', '#f0e8d4', 0.12);
      fin('7421501VL3772S');

      // -- la fuente y sus bolardos --
      const prisma = (cx, cy, r, h0, h1, mat, r1 = r) => {
        const P = (i, rr, h) => [cx + rr * Math.cos(i * Math.PI / 4), cy + rr * Math.sin(i * Math.PI / 4), z(h)];
        for (let i = 0; i < 8; i++) malla([P(i, r, h0), P(i + 1, r, h0), P(i + 1, r1, h1), P(i, r1, h1)], mat, (p) => [(p[0] + p[1]) * 0.5, p[2] * 0.5]);
        malla([0, 1, 2, 3, 4, 5, 6, 7].map((i) => P(i, r1, h1)), mat, (p) => [p[0], p[1]]);
      };
      const fx = -52.8, fy = 15.8, f0 = gFu;
      prisma(fx, fy, 1.7, f0 - 1, f0 + 0.3, sillar); prisma(fx, fy, 1.25, f0 + 0.3, f0 + 0.55, losa);
      prisma(fx, fy, 0.5, f0 + 0.55, f0 + 1.8, sillar); prisma(fx, fy, 0.65, f0 + 1.8, f0 + 1.98, marco);
      prisma(fx, fy, 0.36, f0 + 1.98, f0 + 2.95, sillar); prisma(fx, fy, 0.48, f0 + 2.95, f0 + 3.1, marco);
      prisma(fx, fy, 0.16, f0 + 3.1, f0 + 3.3, sillar, 0.28); prisma(fx, fy, 0.28, f0 + 3.3, f0 + 3.55, sillar, 0.08);
      for (const k of [-1, 1]) prisma(fx, fy + k * 0.75, 0.22, f0 + 0.55, f0 + 1.05, sillar, 0.36);
      prisma(fx, fy + 0, 0.02, f0 + 3.55, f0 + 3.75, hierro);
      for (const [dx, dy] of [[2.6, -1.2], [2.7, 0.9], [1.6, 2.5]]) prisma(fx + dx, fy + dy, 0.22, f0 - 0.6, f0 + 0.55, losa, 0.11);
      marca('', n);

      // ================= el lado norte: números 8 a 11 (BBVA) =================
      {
        const [g8, g9b, g10b, g11b] = gp.slice(17, 21);
        const F = [[-83.9, 39.9], [-76.3, 37.5], [-67.5, 34.4], [-57.4, 32], [-48.4, 30.7]];
        const T = [[-81.8, 45.5], [-74.6, 43.9], [-65.5, 40.7], [-56.8, 39.5], [-48.1, 38.5]];
        const casaN = (i, g, alto, mat, sube) => { const w = bloque(F[i], F[i + 1], T[i + 1], T[i], g, alto, mat, mat, 0); tejado2(F[i], F[i + 1], T[i + 1], T[i], g + alto, sube, mat); return w; };
        const sill = (w, x0, x1, g, h) => { for (let y = g + 0.75; y < g + h; y += 0.42) w.rect(x0, x1, z(y), z(y + 0.015), marco, 0.03); };
        const esquina = (w, x, g, h) => { for (let y = g, i = 0; y < g + h - 0.4; y += 0.42, i++) { const a = i % 2 ? 0.55 : 0.35; w.rect(Math.max(0, x - a), Math.min(w.L, x + a), z(y), z(y + 0.39), marco, 0.06); } };
        const cable = (w, h) => w.rect(0, w.L, z(h), z(h + 0.04), sombra, 0.1, 0.02);
        let n = grupo.children.length; const fin = (rc) => { marca(rc, n); n = grupo.children.length; };

        // -- número 8: la casa alta de la esquina, con sus cantos de sillería --
        const revo8 = lam({ color: '#d8c3a2' });
        const c8 = casaN(0, g8, 12, revo8, 1.3);
        c8.rect(0, c8.L, z(g8 - 1), z(g8 + 3.3), lam({ color: '#e3d3b8' }), 0.02);
        esquina(c8, 0, g8, 12); esquina(c8, c8.L, g8, 12);
        puerta(c8, 2.9, g8, 1.3, 2.75, carpinteria); puerta(c8, 5.9, g8, 1.15, 2.7, carpinteria);
        rotulo(c8, 5.9, g8 + 2.95, 0.28, 0.3, ['8'], '#efe8d6', '#27408a', 0.13);
        c8.arco(0.95, z(g8 + 2.1), 0.7, 0.35, lam({ color: '#c2352c' }), 0.1); c8.rect(0.6, 1.3, z(g8 + 1.75), z(g8 + 2.1), lam({ color: '#c2352c' }), 0.1); c8.rect(0.7, 1.2, z(g8 + 1.85), z(g8 + 2.35), lam({ color: '#2a4fa0' }), 0.11);
        for (const h of [g8 + 3.8, g8 + 6.8]) { hueco(c8, 2.9, h, 1.15, 2.1, 'balconera'); balcon(c8, 2.9, h, 1.9, 0.55); }
        for (const h of [g8 + 4.6, g8 + 7.5, g8 + 10.2]) chico(c8, 6, h, 0.65, 0.85);
        chico(c8, 2.9, g8 + 10.2, 0.65, 0.85); cable(c8, g8 + 6.3);
        const po = pano(T[0], F[0]); // costado de poniente
        esquina(po, po.L, g8, 12);
        hueco(po, 2.8, g8 + 0.9, 0.55, 1.2, 'reja');
        hueco(po, 3.4, g8 + 3.8, 1.1, 2.2, 'balconera'); balconMensulas(po, 1, po.L + 0.7, g8 + 3.8, 4, true);
        hueco(po, 3.4, g8 + 7.2, 1, 1.9, 'balconera'); balcon(po, 3.4, g8 + 7.2, 1.8, 0.55); chico(po, 3.4, g8 + 10.3, 0.55, 0.7);
        fin('7422701VL3772S');

        // -- número 9: la casa blanca de los tres ejes --
        const blanca = lam({ color: '#e6ddcd' });
        const c9 = casaN(1, g9b, 13.8, blanca, 1.2);
        c9.rect(0, c9.L, z(g9b - 1), z(g9b + 0.9), sillar, 0.04); esquina(c9, 0, g9b, 13.5);
        const arcoPuerta = (x, an) => { c9.arco(x, z(g9b - 0.4), an + 0.45, 3.45, marco, 0.07); c9.arco(x, z(g9b - 0.4), an, 3.22, carpinteria, 0.09); c9.arco(x, z(g9b + 2.2), an - 0.12, an / 2 - 0.02, sombra, 0.11); c9.rect(x - 0.02, x + 0.02, z(g9b), z(g9b + 2.2), hierro, 0.12); };
        arcoPuerta(1.9, 1.3); arcoPuerta(7.7, 0.95);
        hueco(c9, 4.8, g9b + 0.6, 1.3, 2.4, 'reja'); c9.arco(4.8, z(g9b + 3), 1.3, 0.3, sombra, 0.1);
        const b9 = g9b + 4.1;
        for (const x of [1.9, 4.8]) { hueco(c9, x, b9 + 0.05, 1.2, 2.2, 'balconera'); for (const k of [-0.56, 0, 0.56]) c9.rect(x + k - 0.035, x + k + 0.035, z(b9 + 0.05), z(b9 + 2.25), crema, 0.13); for (const y of [b9 + 0.6, b9 + 1.15, b9 + 1.7, b9 + 2.2]) c9.rect(x - 0.6, x + 0.6, z(y), z(y + 0.05), crema, 0.13); }
        persianaVerde(c9, 7.5, b9 + 0.05, 1, 2.2);
        balconMensulas(c9, 0.4, c9.L - 0.3, b9, 7, false);
        for (const h of [g9b + 7.6, g9b + 10.7]) for (const x of [1.9, 4.8, 7.5]) { persianaVerde(c9, x, h, 1, 2); balcon(c9, x, h, 1.7, 0.5); }
        c9.rect(0.1, 0.2, z(g9b - 0.5), z(g9b + 13.4), lam({ color: '#8d9396' }), 0.14, 0.1); cable(c9, g9b + 3.55);
        fin('7422702VL3772S');

        // -- número 10: la casa del banco, con dos balcones corridos --
        const crema10 = lam({ color: '#ddc49c' });
        const c10 = casaN(2, g10b, 13.7, crema10, 1.3);
        c10.rect(0, c10.L, z(g10b - 1), z(g10b + 3.55), lam({ color: '#d3ab84' }), 0.02); c10.rect(0, c10.L, z(g10b - 1), z(g10b + 0.8), sillar, 0.04);
        sill(c10, 0, c10.L, g10b + 3.6, 9.6); esquina(c10, 0, g10b, 13.4);
        puerta(c10, 2, g10b, 1.6, 2.9, carpinteria); rotulo(c10, 2, g10b + 3.15, 0.34, 0.3, ['10'], '#efe8d6', '#27408a', 0.13);
        puerta(c10, 5.1, g10b, 1.55, 2.95, pino); c10.rect(5.2, 5.75, z(g10b + 0.6), z(g10b + 2.3), oscura, 0.13); for (const y of [0.75, 1.2, 1.65]) c10.rect(4.55, 4.95, z(g10b + y), z(g10b + y + 0.35), lam({ color: '#1f55a8' }), 0.14);
        rotulo(c10, 5.1, g10b + 3.05, 1.7, 0.55, ['BBVA'], null, '#8a6a1e', 0.14);
        c10.rect(6.3, 7.25, z(g10b + 0.95), z(g10b + 2.55), marco, 0.07); rotulo(c10, 6.77, g10b + 1.05, 0.8, 1.4, ['BBVA'], '#1c46a0', '#ffffff', 0.11);
        hueco(c10, 8.8, g10b + 0.7, 1.7, 2.2, 'balconera'); for (let x = 8; x <= 9.65; x += 0.2) c10.rect(x, x + 0.03, z(g10b + 0.7), z(g10b + 2.9), hierro, 0.16);
        rotulo(c10, 8.8, g10b + 3.05, 1.3, 0.55, ['Agente', 'Autorizado'], '#c7a27c', '#5a4320', 0.12);
        const b10 = g10b + 4.2, b10b = g10b + 7.7;
        hueco(c10, 2.2, b10 + 0.02, 1.2, 2.4, 'balconera'); persianaVerde(c10, 5.3, b10 + 0.02, 1.2, 2.4); persianaVerde(c10, 8.4, b10 + 0.02, 1.2, 2.4);
        for (const x of [2.2, 5.3, 8.4]) hueco(c10, x, b10b + 0.02, 1.05, 2, 'balconera');
        for (const h of [b10, b10b]) balconMensulas(c10, 0.45, c10.L - 0.2, h, 8, false);
        hueco(c10, 2.2, g10b + 10.8, 1, 1.9, 'balconera'); baranda(c10, 1.65, 2.75, g10b + 10.8, 0.14);
        hueco(c10, 5.3, g10b + 10.9, 1, 1.8, 'balconera'); balcon(c10, 5.3, g10b + 10.9, 1.8, 0.55);
        hueco(c10, 8.4, g10b + 10.8, 1, 1.9, 'balconera'); baranda(c10, 7.85, 8.95, g10b + 10.8, 0.14);
        c10.rect(0.55, 0.65, z(g10b - 0.5), z(g10b + 13.4), lam({ color: '#8d9396' }), 0.14, 0.1);
        fin('7422703VL3772S');

        // -- número 11: la casa blanca del alero de ladrillo --
        const cal11 = lam({ color: '#ece5d8' });
        const c11 = casaN(3, g11b, 11.6, cal11, 1.3);
        c11.rect(0, c11.L, z(g11b - 1), z(g11b + 0.8), lam({ color: '#ddc8b0' }), 0.04);
        c11.rect(-0.05, c11.L + 0.05, z(g11b + 11.05), z(g11b + 11.3), ladrillo, 0.3, 0.3); c11.rect(-0.05, c11.L + 0.05, z(g11b + 11.3), z(g11b + 11.62), marco, 0.45, 0.45); for (let x = 0.15; x < c11.L; x += 0.34) c11.rect(x, x + 0.17, z(g11b + 11.32), z(g11b + 11.5), ladrillo, 0.47);
        puerta(c11, 1.9, g11b, 1.45, 2.8, carpinteria); rotulo(c11, 1.9, g11b + 3.1, 0.34, 0.3, ['11'], '#efe8d6', '#27408a', 0.13);
        puerta(c11, 7.3, g11b - 0.2, 1.1, 2.6, carpinteria);
        c11.rect(3.6, 4.4, z(g11b + 1.3), z(g11b + 2.2), crema, 0.08); c11.rect(3.7, 4.3, z(g11b + 1.4), z(g11b + 2.1), lam({ color: '#f4f1ea' }), 0.1);
        for (const h of [g11b + 4.4, g11b + 7.5]) hueco(c11, 2, h, 0.75, 1.25, 'persiana');
        chico(c11, 2, g11b + 10, 0.4, 0.5); chico(c11, 6.2, g11b + 10, 0.4, 0.5);
        hueco(c11, 6.5, g11b + 3.9, 1.15, 2.2, 'balconera'); balconMensulas(c11, 4.9, 8.6, g11b + 3.9, 5, false);
        hueco(c11, 6.3, g11b + 7.3, 1, 1.9, 'balconera'); balcon(c11, 6.3, g11b + 7.3, 1.7, 0.55); c11.rect(5.5, 7.1, z(g11b + 9.45), z(g11b + 9.62), marco, 0.25, 0.25);
        c11.rect(c11.L - 0.18, c11.L - 0.08, z(g11b - 0.5), z(g11b + 11), sombra, 0.14, 0.1);
        fin('7422704VL3772S');
      }

      // ================= calle de la Barbacana: La Queda, Casa Paulino, las casas blancas y el nº 1 =================
      {
        const [gQ, gPb, g6b, g8b, g10c, g1b, gCa, gLq, g5b] = gp.slice(21);
        let n = grupo.children.length; const fin = (rc) => { marca(rc, n); n = grupo.children.length; };
        // planta cualquiera (vértices en sentido antihorario): paredes y tejado a la cumbrera central
        const planta = (pts, g, E, mat, sube) => {
          const caras = pts.map((a, i) => muro(a, pts[(i + 1) % pts.length], z(g - 7), z(E), mat));
          const c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length, z(E + sube)];
          if (pts.length === 4) { // a dos aguas, con la cumbrera paralela a la fachada
            const [a, b, d, e] = pts, m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z(E + sube)], md = m(b, d), mi = m(e, a), k = (p) => [...p, z(E)];
            faldon([k(a), k(b), md, mi]); faldon([k(d), k(e), mi, md]);
            malla([k(b), k(d), md], mat, (v) => [v[1], v[2]]); malla([k(e), k(a), mi], mat, (v) => [v[1], v[2]]);
          } else pts.forEach((a, i) => faldon([[...a, z(E)], [...pts[(i + 1) % pts.length], z(E)], c]));
          return caras;
        };
        const cornisaP = (w, E, dientes) => { w.rect(0, w.L, z(E - 0.28), z(E - 0.1), marco, 0.24, 0.24); w.rect(-0.05, w.L + 0.05, z(E - 0.1), z(E + 0.05), crema, 0.42, 0.42); if (dientes) for (let s = 0.2; s < w.L - 0.1; s += 0.55) w.rect(s, s + 0.2, z(E - 0.55), z(E - 0.28), marco, 0.2, 0.2); };
        const cantos = (w, x, g, E) => { for (let y = g, i = 0; y < E - 0.5; y += 0.45, i++) { const a = i % 2 ? 0.6 : 0.38; w.rect(Math.max(0, x - a), Math.min(w.L, x + a), z(y), z(y + 0.42), marco, 0.06); } };
        const farol = (w, s, h) => { w.rect(s - 0.03, s + 0.03, z(h), z(h + 0.05), hierro, 0.8, 0.8); w.rect(s - 0.18, s + 0.18, z(h - 0.45), z(h - 0.02), lam({ color: '#e9dfae' }), 0.88, 0.28); w.rect(s - 0.24, s + 0.24, z(h - 0.02), z(h + 0.1), hierro, 0.94, 0.4); w.rect(s - 0.12, s + 0.12, z(h - 0.58), z(h - 0.45), hierro, 0.82, 0.16); };

        const revoQ = lam({ color: '#d9c4a6' }), rosaQ = lam({ color: '#c58f76' }), EQ = gLq + 14;
        // -- número 4: Casa Paulino, con su terraza en alto --
        const revoP = lam({ color: '#dacab0' }), EP = gQ + 10.6;
        const p = planta([[-131.2, 77.6], [-125.4, 69.5], [-114, 76.5], [-123.2, 86.7]], gPb, EP, revoP, 1.5)[0];
        p.rect(0, p.L, z(gPb - 2), z(gQ + 0.7), rosaQ, 0.03); p.rect(4, p.L, z(gQ + 0.7), z(gQ + 3.2), rosaQ, 0.025); cornisaP(p, EP, true); cantos(p, 0, gPb, EP);
        for (const s of [3, 7]) {
          persianaVerde(p, s, gQ + 3.95, 1.1, 2.2); baranda(p, s - 0.95, s + 0.95, gQ + 3.9, 0.55); p.rect(s - 1.05, s + 1.05, z(gQ + 3.7), z(gQ + 3.9), marco, 0.6, 0.6);
          hueco(p, s, gQ + 7.35, 1, 1.9, 'balconera'); balcon(p, s, gQ + 7.35, 1.75, 0.55);
          for (let x = s - 0.75; x < s + 0.8; x += 0.3) { p.rect(x - 0.1, x + 0.1, z(gQ + 7.95), z(gQ + 8.12), barro, 0.66, 0.16); p.rect(x - 0.12, x + 0.12, z(gQ + 8.12), z(gQ + 8.36), hoja, 0.66, 0.14); }
        }
        // puertas de abajo, a nivel de la calle
        puerta(p, 0.85, gPb, 0.9, 2.25, oscura); rotulo(p, 0.85, gPb + 2.5, 0.95, 0.42, ['horno', 'de leña'], '#e2c14a', '#3a2410', 0.12);
        puerta(p, 2.55, gPb, 1.05, 2.2, carpinteria);
        { const logo = document.createElement('canvas'); logo.width = 512; logo.height = 400; const c = logo.getContext('2d'), tx = new THREE.CanvasTexture(logo); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
          const pinta = (mono) => { c.fillStyle = '#f4efe4'; c.fillRect(0, 0, 512, 400); c.strokeStyle = '#8a6f45'; c.lineWidth = 12; c.strokeRect(6, 6, 500, 388); if (mono) c.drawImage(mono, 166, 24, 180, 180); c.fillStyle = '#14130F'; c.textAlign = 'center'; c.font = '700 54px Georgia, serif'; c.fillText('SEBASTIÁN GIL', 256, 282, 470); c.fillStyle = '#6B645A'; c.font = '700 36px Georgia, serif'; c.fillText('ARQUITECTOS', 256, 344, 440); tx.needsUpdate = true; map.triggerRepaint(); };
          pinta(null);
          fetch(new URL('img/marca/logo-monograma-bronce.svg', import.meta.url)).then((r) => r.text()).then((t2) => { const im = new Image(); im.onload = () => pinta(im); im.src = URL.createObjectURL(new Blob([/<svg[^>]*\swidth=/.test(t2) ? t2 : t2.replace('<svg ', '<svg width="240" height="240" ')], { type: 'image/svg+xml' })); });
          const pts = [[1.98, gPb + 0.85], [3.12, gPb + 0.85], [3.12, gPb + 1.74], [1.98, gPb + 1.74]].map(([s, h]) => p.en(s, z(h), 0.16)), uv = new Map(pts.map((v, i) => [v, [[0, 0], [1, 0], [1, 1], [0, 1]][i]]));
          malla(pts, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }), (v) => uv.get(v)); }
        rotulo(p, 3.6, gPb + 0.35, 0.6, 1.5, ['La', 'Cocina', 'Lechazo', 'asado'], '#d9d3c4', '#2c3350', 0.1);
        hueco(p, 2.4, gQ + 0.35, 1.1, 2.4, 'balconera'); baranda(p, 1.65, 3.15, gQ + 0.35, 0.3);
        // la entrada del restaurante, el cartel y el toldo
        rotulo(p, 4.95, gQ + 1.05, 1.55, 1.2, ['Casa Paulino', 'Restaurante', 'Cordero asado · Brasa'], '#efe9da', '#7a1f1a', 0.1);
        p.rect(6, 7.4, z(gQ - 0.1), z(gQ + 2.6), sombra, 0.09); rotulo(p, 8.45, gQ + 1, 0.8, 1.15, ['Cordero', 'lechal', 'Carnes', 'Pescados'], '#201c18', '#e8e0cc', 0.11);
        { const a = p.en(4, z(gQ + 3.35), 0.05), b = p.en(9.4, z(gQ + 3.35), 0.05), c2 = p.en(9.4, z(gQ + 2.85), 1.7), d = p.en(4, z(gQ + 2.85), 1.7); malla([a, b, c2, d], toldo, (v) => [v[0], v[2]]); }
        p.rect(4, 9.4, z(gQ + 2.4), z(gQ + 2.85), toldo, 1.7, 0.03); rotulo(p, 6.7, gQ + 2.42, 5.2, 0.42, ['Bar-Restaurante   Casa Paulino'], null, '#2c2016', 1.73);
        farol(p, p.L - 0.05, gQ + 4.5);
        fin('7422906VL3772S');

        // -- número 2: «La Queda», cuatro plantas --
        const q = muro([-125.45, 68.9], [-125.45, 57.35], z(gLq - 7), z(EQ), revoQ);
        q.rect(0, q.L, z(gLq - 2), z(gLq + 1.45), rosaQ, 0.04); cornisaP(q, EQ, true); cantos(q, 0, gLq + 1.5, EQ); cantos(q, q.L, gLq + 1.5, EQ);
        for (const h of [gLq + 3.85, gLq + 7.45]) q.rect(0, q.L, z(h - 0.2), z(h - 0.08), marco, 0.05);
        for (const s of [2.25, 5.95, 9.55]) {
          persianaVerde(q, s, gLq + 4.15, 1.15, 2.35); q.rect(s - 0.55, s + 0.55, z(gLq + 4.15), z(gLq + 5.35), crema, 0.13); balcon(q, s, gLq + 4.15, 1.95, 0.62);
          hueco(q, s, gLq + 7.8, 1.05, 2.1, 'balconera'); balcon(q, s, gLq + 7.8, 1.8, 0.55);
          persianaVerde(q, s, gLq + 11.1, 1, 1.55); balcon(q, s, gLq + 11.1, 1.65, 0.48);
        }
        puerta(q, 2.35, gLq, 1.7, 3, carpinteria); q.rect(1.6, 3.1, z(gLq + 2.35), z(gLq + 3), sombra, 0.13); for (let x = 1.7; x < 3.05; x += 0.2) q.rect(x, x + 0.03, z(gLq + 2.35), z(gLq + 3), hierro, 0.15);
        rotulo(q, 2.35, gLq + 3.25, 0.34, 0.3, ['2'], '#efe8d6', '#27408a', 0.13);
        q.arco(6.15, z(gLq - 0.3), 1.65, 3.5, marco, 0.07); q.arco(6.15, z(gLq - 0.3), 1.3, 3.3, carpinteria, 0.09); q.rect(5.62, 6.68, z(gLq + 1.45), z(gLq + 2.4), vidrio, 0.11); q.rect(5.62, 6.68, z(gLq + 1.9), z(gLq + 1.97), carpinteria, 0.13);
        q.rect(7.55, 8.65, z(gLq + 0.95), z(gLq + 3.35), lam({ color: '#e8ceb4' }), 0.08); q.rect(7.65, 8.55, z(gLq + 1.8), z(gLq + 2.85), lam({ color: '#a9c6d8' }), 0.1); q.arco(8.1, z(gLq + 1.75), 0.75, 0.95, lam({ color: '#2f5140' }), 0.12); q.rect(8.07, 8.13, z(gLq + 1.8), z(gLq + 2.3), crema, 0.13); q.rect(7.92, 8.28, z(gLq + 2.02), z(gLq + 2.09), crema, 0.13);
        rotulo(q, 8.1, gLq + 2.75, 1.05, 0.55, ['LA QUEDA'], null, '#1d2a22', 0.14); rotulo(q, 8.1, gLq + 0.98, 1, 0.8, ['BAR', 'PINCHOS'], null, '#1d2a22', 0.14);
        q.arco(10.1, z(gLq - 0.3), 1.35, 3.4, marco, 0.07); q.arco(10.1, z(gLq - 0.3), 1.05, 3.2, oscura, 0.09); q.rect(10.08, 10.12, z(gLq), z(gLq + 2.4), hierro, 0.11);
        rotulo(q, 11.05, gLq + 2.5, 0.55, 0.65, ['CALLE', 'DE LA', 'BARBACANA'], '#efe6d2', '#7a2a22', 0.11);
        farol(q, 0.35, gLq + 4.3); farol(q, q.L - 0.1, gLq + 4.6);
        fin('7422907VL3772S');


        // -- la acera en alto, con su pretil de piedra --
        const acera = (w, s0, s1, fondo, g, verja) => {
          const v = [w.en(s0, z(g), 0), w.en(s0, z(g), fondo), w.en(s1, z(g), fondo), w.en(s1, z(g), 0)];
          malla(v, losa, (u) => [u[0] / 2, u[1] / 2]);
          w.rect(s0, s1, z(g - 4), z(g + 0.02), ripio, fondo); w.rect(s0, s1, z(g), z(g + 0.2), sillar, fondo + 0.02, 0.35);
          for (const s of [s0, s1]) muro([w.en(s, 0, 0)[0], w.en(s, 0, 0)[1]], [w.en(s, 0, fondo)[0], w.en(s, 0, fondo)[1]], z(g - 4), z(g + 0.02), ripio);
          if (verja) { const k = Math.round((s1 - s0) / 2.2); for (let i = 0; i <= k; i++) { const x = s0 + 0.15 + (s1 - s0 - 0.3) * i / k; w.rect(x - 0.14, x + 0.14, z(g + 0.2), z(g + 1.15), sillar, fondo + 0.02, 0.28); w.rect(x - 0.17, x + 0.17, z(g + 1.15), z(g + 1.27), marco, fondo + 0.05, 0.34); }
            for (const y of [g + 0.45, g + 0.95]) w.rect(s0, s1, z(y), z(y + 0.04), hierro, fondo - 0.1, 0.04);
            for (let x = s0 + 0.2; x < s1 - 0.5; x += 0.55) w.forma(forma([[x, z(g + 0.45)], [x + 0.05, z(g + 0.45)], [x + 0.55, z(g + 0.97)], [x + 0.5, z(g + 0.97)]]), hierro, fondo - 0.1); }
        };
        acera(p, 3.8, p.L, 2.7, gQ, true); acera(q, 0, q.L, 2.4, gQ, false);
        for (const [w, s, f] of [[q, 0.9, 1.6], [p, 9.3, 0.6]]) { const c = w.en(s, 0, f); prisma(c[0], c[1], 0.36, gQ, gQ + 0.55, carpinteria, 0.45); prisma(c[0], c[1], 0.45, gQ + 0.55, gQ + 1.1, carpinteria, 0.36); for (const h of [0.12, 0.55, 0.96]) prisma(c[0], c[1], 0.47, gQ + h, gQ + h + 0.06, hierro); }
        for (const s of [4.9, 7.4]) { const c = p.en(s, 0, 1.6); prisma(c[0], c[1], 0.04, gQ, gQ + 0.72, hierro); prisma(c[0], c[1], 0.38, gQ + 0.72, gQ + 0.77, hierro); for (const k of [-0.65, 0.65]) { const d = p.en(s + k, 0, 1.6); prisma(d[0], d[1], 0.24, gQ + 0.4, gQ + 0.48, oscura); prisma(d[0], d[1], 0.03, gQ, gQ + 0.4, hierro); const e = p.en(s + k * 1.35, 0, 1.6); prisma(e[0], e[1], 0.04, gQ + 0.4, gQ + 0.95, oscura); } }
        fin('');

        // -- las casas blancas calle abajo (números 6, 8 y 10) --
        const blanco1 = lam({ color: '#e9e3d6' }), blanco2 = lam({ color: '#e3dccd' });
        const blanca = (pts, g, alto, mat, ejes, rc, toldos) => {
          const w = planta(pts, g, g + alto, mat, 1.2)[0]; cornisaP(w, g + alto, false); w.rect(0, w.L, z(g - 2), z(g + 0.6), sillar, 0.04); cantos(w, w.L, g, g + alto);
          for (let i = 0; i < ejes; i++) {
            const s = w.L * (i + 0.5) / ejes;
            if (i % 2) hueco(w, s, g + 0.9, 0.8, 1.3, 'reja'); else puerta(w, s, g, 1.05, 2.35, i % 4 ? oscura : carpinteria);
            persianaVerde(w, s, g + 3.3, 0.85, 1.55); baranda(w, s - 0.55, s + 0.55, g + 3.25, 0.12);
            persianaVerde(w, s, g + 5.85, 0.95, 1.9); balcon(w, s, g + 5.85, 1.5, 0.45);
            if (toldos) w.rect(s - 0.65, s + 0.65, z(g + 7.55), z(g + 7.75), crema, 0.5, 0.5);
          }
          fin(rc);
        };
        blanca([[-137.7, 84.9], [-131.2, 77.6], [-123.2, 86.7], [-128.6, 93.8]], g5b, 9, blanco2, 3, '7422905VL3772S', false);
        blanca([[-142.7, 90.7], [-137.7, 84.9], [-128.6, 93.8], [-132.9, 99.5]], g6b, 8.7, blanco1, 2, '7422904VL3772S', false);
        blanca([[-148.6, 99.8], [-142.7, 90.7], [-132.9, 99.5], [-139.8, 107.7]], g8b, 8.4, blanco2, 3, '7422903VL3772S', true);
        blanca([[-159.4, 116.4], [-148.6, 99.8], [-139.8, 107.7], [-149.8, 123.4]], g10c, 8, blanco1, 5, '7422902VL3772S', false);

        // -- número 1, de sillería, y la casita de «El Castillo» contra la roca --
        const piedra1 = lam({ map: sillares('#d9bf98') }), E1 = g1b + 9;
        const caras = planta([[-131.6, 60.8], [-135.5, 74.5], [-136.7, 74.1], [-141.6, 62.8], [-132.2, 57.8]], g1b, E1, piedra1, 1.3), u = caras[0], k = caras[4];
        for (const w of [u, k]) cornisaP(w, E1, false);
        u.rect(0.9, 3.9, z(g1b - 0.6), z(g1b + 2.85), pino, 0.07); u.rect(1.05, 3.75, z(g1b - 0.6), z(g1b + 2.7), oscura, 0.09); for (let y = g1b - 0.4; y < g1b + 2.65; y += 0.14) u.rect(1.05, 3.75, z(y), z(y + 0.03), carpinteria, 0.1);
        puerta(u, 6.2, g1b, 1.6, 3, carpinteria); rotulo(u, 6.2, g1b + 3.3, 0.34, 0.34, ['1'], '#efe8d6', '#27408a', 0.13);
        puerta(u, 10.6, g1b - 0.2, 1.15, 2.6, oscura);
        for (const s of [2.4, 7.6]) { hueco(u, s, g1b + 4, 0.75, 1.45, 'reja'); u.rect(s - 0.35, s + 0.35, z(g1b + 4.9), z(g1b + 5.15), barro, 0.3, 0.16); hueco(u, s, g1b + 6.8, 0.7, 1.05, 'reja'); }
        for (const [h, al] of [[g1b + 3.7, 2.1], [g1b + 6.5, 1.7]]) { hueco(u, 11.3, h, 0.95, al, 'balconera'); balcon(u, 11.3, h, 1.9, 0.6); }
        u.rect(0, u.L, z(g1b + 3.45), z(g1b + 3.52), hierro, 0.08);
        puerta(k, 1.55, gCa, 1.15, 2.5, carpinteria);
        for (const [h, al] of [[gCa + 3, 2], [gCa + 5.8, 1.6]]) { hueco(k, 1.6, h, 1, al, 'balconera'); balcon(k, 1.6, h, 2.7, 0.65); for (const s of [0.45, 1, 2.3, 2.8]) { k.rect(s - 0.1, s + 0.1, z(h), z(h + 0.18), barro, 0.62, 0.14); k.rect(s - 0.11, s + 0.11, z(h + 0.18), z(h + 0.38), hoja, 0.62, 0.14); } }
        rotulo(k, 1.6, gCa + 3.25, 1.7, 0.75, ['Pastelería y Bollería', 'Artesanal', 'El Castillo'], '#e9dcb8', '#3a2410', 0.69);
        fin('7322604VL3772S');
        // el remate de la muralla: torreón sobre la roca, muro de sillería hacia la plaza y sus carteles
        {
          const g = gCa - 0.4, cx = -131.9, cy = 55.9, N = 18;
          const mamp = lam({ map: mamposteria() }), roca = lam({ map: mamposteria(), color: '#b9ad9a' }), sill2 = lam({ map: sillares('#c9a77c') });
          // tronco de cono irregular, siempre igual (el ruido sale del seno, no del azar)
          const torre = (h0, h1, r0, r1, mat, rugo, k) => {
            const ruido = (i, j) => 1 + rugo * Math.sin((i % N) * 2.7 + j * 4.1 + k) * Math.cos((i % N) * 1.3 - j * 2.2);
            const P = (i, j, n) => { const a = i / N * Math.PI * 2, r = (r0 + (r1 - r0) * j / n) * ruido(i, j); return [cx + r * Math.cos(a), cy + r * Math.sin(a), z(h0 + (h1 - h0) * j / n)]; };
            const n = Math.max(1, Math.round((h1 - h0) / 0.9));
            for (let j = 0; j < n; j++) for (let i = 0; i < N; i++) malla([P(i, j, n), P(i + 1, j, n), P(i + 1, j + 1, n), P(i, j + 1, n)], mat, (p) => [Math.atan2(p[1] - cy, p[0] - cx) * r0 / 2.5, p[2] / 2.5]);
            malla([...Array(N)].map((_, i) => P(i, n, n)), mat, (p) => [p[0] / 2, p[1] / 2]);
          };
          torre(g - 4, g + 2.4, 3, 2.45, roca, 0.14, 1); torre(g + 2.4, g + 4.2, 2.45, 2.05, roca, 0.1, 3); torre(g + 4.2, g + 13, 2.02, 1.7, mamp, 0.025, 5);
          for (const [a, alto] of [[0.3, 1.5], [0.9, 2.1], [1.5, 0.9], [2.2, 0.5], [3.6, 0.8], [5, 0.6], [5.7, 1.1]]) prisma(cx + 1.3 * Math.cos(a), cy + 1.3 * Math.sin(a), 0.45, g + 13, g + 13 + alto, mamp, 0.32);
          for (const [a, h, r] of [[0.7, 2.7, 2.45], [1.15, 3.1, 2.3], [0.2, 1.1, 2.75]]) prisma(cx + r * Math.cos(a), cy + r * Math.sin(a), 0.22, g + h, g + h + 0.28, hoja, 0.12);
          // un paño tangente a la torre, mirando hacia el ángulo dado
          const cara = (ang, r, ancho) => { const n = [Math.cos(ang), Math.sin(ang)], d = [-n[1], n[0]], p = [cx + n[0] * r, cy + n[1] * r]; return pano([p[0] - d[0] * ancho / 2, p[1] - d[1] * ancho / 2], [p[0] + d[0] * ancho / 2, p[1] + d[1] * ancho / 2]); };
          const lapida = cara(0.75, 2.08, 0.9); lapida.rect(0, 0.9, z(g + 6), z(g + 7.6), lam({ color: '#d8c49c' }), 0.05, 0.12); rotulo(lapida, 0.45, g + 6.15, 0.75, 1.3, ['— — —', '— — — —', '— — —', '— — — —'], null, '#8a7456', 0.07);
          const flecha = cara(0.85, 2.85, 1.7); flecha.forma(forma([[0, z(g + 2)], [1.4, z(g + 2)], [1.75, z(g + 2.42)], [1.4, z(g + 2.84)], [0, z(g + 2.84)]]), oscura, 0.08);
          flecha.forma(forma([[0.06, z(g + 2.06)], [1.38, z(g + 2.06)], [1.66, z(g + 2.42)], [1.38, z(g + 2.78)], [0.06, z(g + 2.78)]]), crema, 0.1); rotulo(flecha, 0.74, g + 2.08, 1.3, 0.68, ['Restaurante Bar', 'Casa Paulino'], null, '#6a1f16', 0.12);
          // el muro de sillería, con su cornisa, la bajante, los cables y el rótulo de Correos
          const tramos = [pano([-126.8, 53.75], [-129.15, 55.35]), pano([-129.15, 55.35], [-131, 56.5])], H = g + 12.6;
          for (const w of tramos) { w.rect(0, w.L, z(g - 4), z(H), sill2); w.rect(0, w.L, z(H - 0.25), z(H + 0.08), marco, 0.3, 0.3); w.rect(0, w.L, z(g - 1), z(g + 0.55), roca, 0.12, 0.12); }
          const m0 = tramos[0];
          m0.rect(0, 0.35, z(g), z(H), marco, 0.07);
          for (const s of [0.55, 0.75]) m0.rect(s, s + 0.09, z(g - 0.5), z(H), lam({ color: '#6d5a50' }), 0.14, 0.1);
          m0.rect(0.95, 0.99, z(g + 2.6), z(H), sombra, 0.1); m0.rect(0.95, 2.6, z(g + 2.6), z(g + 2.64), sombra, 0.1);
          rotulo(m0, 1.95, g + 3.55, 1.35, 0.34, ['CORREOS'], '#e6b92e', '#14214f', 0.11);
          m0.rect(1.3, 1.9, z(g + 3.05), z(g + 3.5), lam({ color: '#cfcabb' }), 0.14, 0.12); m0.rect(2.1, 2.45, z(g + 2.05), z(g + 2.35), oscura, 0.1, 0.06);
          // el mirador redondo de la esquina, con su barandilla
          const mx = -126.75, my = 53.85;
          for (const [h0, h1, r0, r1] of [[g + 3.9, g + 4.3, 0.25, 0.55], [g + 4.3, g + 4.7, 0.55, 0.85], [g + 4.7, g + 5.05, 0.95, 0.95]]) prisma(mx, my, r0, h0, h1, marco, r1);
          prisma(mx, my, 0.3, g - 1, g + 3.9, sill2, 0.24);
          for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; prisma(mx + 0.88 * Math.cos(a), my + 0.88 * Math.sin(a), 0.025, g + 5.05, g + 6.1, hierro); const b = a + Math.PI / 20; prisma(mx + 0.88 * Math.cos(b), my + 0.88 * Math.sin(b), 0.07, g + 6.08, g + 6.14, hierro); }
          // el poyo de piedra junto a la casa
          prisma(-130.2, 58.2, 0.45, g - 1, g + 0.55, marco, 0.4);
        }
        // y el resto de roca al otro extremo del número 1
        prisma(-136.1, 75.4, 1.1, g1b - 3, g1b + 4.5, ripio, 0.8);
        fin('');
      }

      // -- cara de poniente de la casa de la esquina: la tienda «El Goloso» --
      n = grupo.children.length;
      const Go = pano(H, Hb);
      Go.rect(0, 0.9, z(gEs - 1), z(gEs + 3.6), sillar, 0.05); Go.rect(0, Go.L, z(gEs - 2), z(gEs + 0.3), marco, 0.04);
      Go.rect(1.7, 3.4, z(gEs - 0.3), z(gEs + 2.75), marco, 0.07); Go.rect(1.9, 3.2, z(gEs - 0.3), z(gEs + 2.55), sombra, 0.09); Go.rect(2.75, 3.2, z(gEs - 0.3), z(gEs + 2.55), pino, 0.12);
      puerta(Go, 5.3, gEs, 1.5, 2.6, carpinteria);
      rotulo(Go, 2.55, gEs + 2.9, 1.7, 0.95, ['ALIMENTACIÓN', 'EL', 'GOLOSO'], null, '#221c18', 0.1);
      rotulo(Go, 0.55, gEs + 3.7, 0.65, 0.75, ['PLAZA', 'DE', 'ESPAÑA'], '#efe8d6', '#7a2a22', 0.1);
      rotulo(Go, 1.15, gEs + 0.9, 0.55, 0.9, ['Para', 'llevar'], '#b8382c', '#ffffff', 0.12);
      hueco(Go, 4.4, gEs + 4.55, 1, 2.1, 'balconera'); balconMensulas(Go, 2.6, 6.3, gEs + 4.55, 2, false);
      hueco(Go, 3.7, gEs + 8, 1.05, 2, 'persiana'); baranda(Go, 3.05, 4.35, gEs + 8, 0.14);
      for (const s of [3.2, 4.05]) chico(Go, s, gEs + 11.75, 0.45, 0.6);
      Go.rect(0, Go.L, z(gEs + 7.45), z(gEs + 7.62), marco, 0.07);
      marca('7422801VL3772S', n);

      // ================= el lado de poniente: soportales, mesón y esquina de las loterías =================
      {
        const [g18, g19, g20, g21, g22, g23, g24, g25] = gp.slice(9, 17);
        const P = [[-90.1, 14.5], [-98.3, 18.2], [-104.9, 22.1], [-108, 24.7], [-110.8, 29], [-114.3, 31.8], [-119.3, 34.2], [-118.2, 37.9], [-122.4, 38.8], [-127.4, 39.4]];
        const tras = (p) => (p === P[6] ? [-120.88, 24.1] : p === P[8] ? [-125.7, 26.13] : [p[0] - 4.3, p[1] - 7.2]); // el fondo del nº 24, en su sitio del Catastro
        const maderaO = lam({ color: '#4a3526' }), madera2 = lam({ color: '#7a5236' }), cal = lam({ color: '#e4dac6' }), amar = lam({ color: '#e0c48a' }), rosa = lam({ color: '#c99a94' }), piedra = lam({ map: sillares('#cfa878') }), ocre = lam({ color: '#d1ad7c' }), gastado = lam({ color: '#d8bd96' }), lona = lam({ color: '#eeeae0' });
        const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 128;
        { const c = lienzo.getContext('2d'); c.fillStyle = '#d9c8aa'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#a98f6c'; c.lineWidth = 6; for (const [x, y, r] of [[32, 32, 24], [96, 96, 24], [96, 32, 24], [32, 96, 24], [64, 64, 14], [0, 0, 14], [128, 128, 14], [0, 128, 14], [128, 0, 14]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x, y, r / 3, 0, Math.PI * 2); c.stroke(); } }
        const txE = new THREE.CanvasTexture(lienzo); txE.colorSpace = THREE.SRGBColorSpace; txE.wrapS = txE.wrapT = THREE.RepeatWrapping; txE.repeat.set(1.25, 1.25);
        const esgrafiado = lam({ map: txE });
        const columna = (p, g, h) => { prisma(p[0], p[1], 0.34, g - 0.8, g + 0.25, marco); prisma(p[0], p[1], 0.24, g + 0.25, g + h - 0.2, sillar, 0.2); prisma(p[0], p[1], 0.36, g + h - 0.2, g + h, marco); };
        const ventana = (w, s, h, an, al) => { w.rect(s - an / 2 - 0.14, s + an / 2 + 0.14, z(h - 0.12), z(h + al + 0.14), maderaO, 0.09); w.rect(s - an / 2, s + an / 2, z(h), z(h + al), vidrio, 0.11); for (const x of [s - an / 2 + 0.05, s, s + an / 2 - 0.05]) w.rect(x - 0.05, x + 0.05, z(h), z(h + al), madera2, 0.13); for (const y of [h, h + al / 2, h + al - 0.07]) w.rect(s - an / 2, s + an / 2, z(y), z(y + 0.07), madera2, 0.13); };
        const alero = (w, E, vuelo = 0.7) => { w.rect(-0.05, w.L + 0.05, z(E - 0.14), z(E + 0.04), maderaO, vuelo, vuelo); for (let s = 0.3; s < w.L; s += 0.55) w.rect(s - 0.07, s + 0.07, z(E - 0.34), z(E - 0.14), maderaO, vuelo - 0.1, vuelo - 0.1); };
        const forjado = (w, h, vuelo) => { w.rect(0, w.L, z(h - 0.16), z(h), maderaO, vuelo, vuelo); for (let s = 0.25; s < w.L; s += 0.6) w.rect(s - 0.07, s + 0.07, z(h - 0.34), z(h - 0.16), maderaO, vuelo - 0.05, vuelo - 0.05); };
        // casa con soportal: pilares delante, portal retranqueado y la fachada volando encima
        function portico(a, b, g, alto, mat) {
          const E0 = g + alto, base = z(g - 7), ta = tras(a), tb = tras(b), f = muro(a, b, z(g + 3.2), z(E0), mat);
          muro(b, tb, base, z(E0), revoco); muro(tb, ta, base, z(E0), revoco); muro(ta, a, z(g + 3.2), z(E0), revoco);
          const hondo = (p) => [p[0] - 1, p[1] - 1.7], d = muro(hondo(a), hondo(b), base, z(g + 3.2), gastado);
          muro(hondo(b), tb, base, z(g + 3.2), revoco); muro(ta, hondo(a), base, z(g + 3.2), revoco);
          malla([a, b, hondo(b), hondo(a)].map((p) => [...p, z(g + 3.15)]), maderaO, (p) => [p[0], p[1]]);
          f.rect(0, f.L, z(g + 2.9), z(g + 3.22), maderaO, 0.06, 0.3);
          tejado2(tb, ta, a, b, E0, 1.4, mat); alero(f, E0);
          return { f, d };
        }
        // -- número 18: la casa del esgrafiado --
        n = grupo.children.length;
        const c18 = portico(P[0], P[1], g18, 9.8, esgrafiado), e = c18.f;
        for (const s of [0.25, 4.6, e.L - 0.25]) columna(e.en(s, 0, -0.1), g18, 2.9);
        for (const s of [2.2, 6.6]) { ventana(e, s, g18 + 3.75, 1.05, 2.05); baranda(e, s - 0.95, s + 0.95, g18 + 3.55, 0.22); ventana(e, s, g18 + 6.95, 0.95, 1.8); baranda(e, s - 0.65, s + 0.65, g18 + 6.85, 0.14); }
        forjado(e, g18 + 6.55, 0.2);
        hueco(c18.d, 1.6, g18 + 0.9, 1, 1.1, 'reja'); puerta(c18.d, 4.3, g18, 1.5, 2.5, carpinteria);
        c18.d.rect(6.2, 8.4, z(g18), z(g18 + 2.8), sombra, 0.06); for (let s = 6.3; s < 8.35; s += 0.2) c18.d.rect(s, s + 0.03, z(g18), z(g18 + 2.8), hierro, 0.09);
        marca('7422108VL3772S', n); n = grupo.children.length;
        // -- número 19: el entramado de madera, La Peña --
        const c19 = portico(P[1], P[2], g19, 9.9, cal), t = c19.f;
        for (const [h0, h1] of [[3.22, 6.45], [6.6, 9.55]]) { for (let s = 0.07; s < t.L; s += 0.62) t.rect(s - 0.055, s + 0.055, z(g19 + h0), z(g19 + h1), maderaO, 0.06); t.rect(0, t.L, z(g19 + (h0 + h1) / 2 - 0.06), z(g19 + (h0 + h1) / 2 + 0.06), maderaO, 0.065); t.rect(0, t.L, z(g19 + h1 - 0.14), z(g19 + h1), maderaO, 0.08); }
        forjado(t, g19 + 3.4, 0.7); forjado(t, g19 + 6.65, 0.25);
        for (const s of [2.2, 5.5]) { ventana(t, s, g19 + 3.45, 1.15, 2.2); ventana(t, s, g19 + 7.35, 1.05, 1.45); }
        baranda(t, 0.1, t.L - 0.05, g19 + 3.4, 0.68);
        rotulo(t, 3.7, g19 + 3.55, 2.7, 0.95, ['La Peña', 'Artesanos del dulce', 'Pastelería · Bollería'], '#e6d49a', '#4a2a4a', 0.76);
        for (const s of [0.2, 4.1, t.L - 0.2]) columna(t.en(s, 0, -0.1), g19, 2.9);
        c19.d.rect(0.7, 3.1, z(g19 - 0.3), z(g19 + 2.55), maderaO, 0.07); c19.d.rect(0.85, 2.95, z(g19 + 0.8), z(g19 + 2.4), vidrio, 0.09); for (const x of [1.45, 2.35]) c19.d.rect(x - 0.04, x + 0.04, z(g19), z(g19 + 2.5), madera2, 0.11);
        puerta(c19.d, 5.6, g19, 1.5, 2.45, carpinteria);
        marca('7422107VL3772S', n); n = grupo.children.length;
        // -- número 20: la Hospedería de los Templarios --
        const c20 = portico(P[2], P[3], g20, 12.6, amar), h = c20.f;
        for (const s of [0.12, h.L - 0.12]) h.rect(s - 0.12, s + 0.12, z(g20 + 3.2), z(g20 + 12.2), rosa, 0.05);
        for (const [y, al] of [[3.45, 2.3], [6.75, 2.3]]) { h.rect(1.1, 2.9, z(g20 + y - 0.12), z(g20 + y + al + 0.25), rosa, 0.06); ventana(h, 2, g20 + y, 1.3, al); baranda(h, 0.1, h.L - 0.1, g20 + y, 0.65); forjado(h, g20 + y, 0.68); }
        h.rect(1.4, 2.6, z(g20 + 10), z(g20 + 11.8), rosa, 0.06); ventana(h, 2, g20 + 10.15, 0.85, 1.35); baranda(h, 1.55, 2.45, g20 + 10.15, 0.14);
        rotulo(h, 1.7, g20 + 3.65, 2.1, 0.9, ['Hospedería', 'de los', 'Templarios'], '#5a4634', '#f0e6cc', 0.74);
        for (const s of [0.45, 1.15]) columna(h.en(s, 0, -0.1), g20, 2.9);
        puerta(c20.d, 2.6, g20, 1.3, 2.5, oscura);
        marca('7422106VL3772S', n); n = grupo.children.length;
        // -- número 21: la casa de sillería --
        const m1 = bloque(P[3], P[4], tras(P[4]), tras(P[3]), g21, 10.6, piedra, revoco, 1.3), y1 = g21 + 3.85;
        puerta(m1, 2.9, g21, 1.9, 2.9, pino); senal(m1, 0.9, g21 + 2.5);
        for (const h0 of [y1, g21 + 7.3]) { m1.rect(1.95, 3.65, z(h0 - 0.05), z(h0 + 2.55), marco, 0.06); hueco(m1, 2.8, h0, 1.15, 2.2, 'persiana'); }
        balcon(m1, 2.8, g21 + 7.3, 1.8, 0.55);
        marca('7422105VL3772S', n); n = grupo.children.length;
        // -- número 22: el mesón --
        const m2 = bloque(P[4], P[5], tras(P[5]), tras(P[4]), g22, 12.8, piedra, revoco, 1.4), y2 = g22 + 3.85;
        for (const s of [1.1, 3.5]) { m2.rect(s - 0.75, s + 0.75, z(g22 - 0.5), z(g22 + 2.75), marco, 0.07); m2.rect(s - 0.6, s + 0.6, z(g22 - 0.5), z(g22 + 2.6), carpinteria, 0.09); m2.rect(s - 0.45, s + 0.45, z(g22 + 1), z(g22 + 2.4), vidrio, 0.11); m2.rect(s - 0.03, s + 0.03, z(g22), z(g22 + 2.6), oscura, 0.12); }
        rotulo(m2, 2.25, g22 + 2.85, 3.8, 0.5, ['FIGÓN LA IMPRENTA'], '#17140f', '#f2ede0', 0.14);
        hueco(m2, 2.25, y2, 1.3, 2.5, 'balconera'); m2.rect(1.6, 2.9, z(y2), z(y2 + 2.5), carpinteria, 0.1); for (const x of [1.9, 2.6]) m2.rect(x - 0.18, x + 0.18, z(y2 + 1), z(y2 + 2.25), vidrio, 0.12);
        rotulo(m2, 2.25, y2 + 2.65, 1.5, 0.42, ['MESÓN'], '#17140f', '#f2ede0', 0.14);
        for (const h0 of [g22 + 7.2, g22 + 10.1]) { persianaVerde(m2, 2.25, h0, 1.15, 2.1); balcon(m2, 2.25, h0, 2.3, 0.55); }
        // balcón corrido de las dos casas
        balconMensulas(m1, 0.1, m1.L, y1, 6, false); balconMensulas(m2, 0, m2.L - 0.1, y2, 6, false);
        marca('7422104VL3772S', n); n = grupo.children.length;
        // -- número 23: la casa ocre --
        const oc = bloque(P[5], P[6], tras(P[6]), tras(P[5]), g23, 12.2, ocre, revoco, 1.3), y3 = g23 + 3.95;
        puerta(oc, 1.2, g23, 1.3, 2.6, oscura); puerta(oc, 3.9, g23, 1.4, 2.8, oscura);
        for (const s of [1.2, 3.8]) { hueco(oc, s, y3, 1.05, 2.15, 'balconera'); persianaVerde(oc, s, y3 + 1.5, 1.05, 0.65); }
        baranda(oc, 0.15, 2.3, y3, 0.55); oc.rect(0.15, 2.3, z(y3 - 0.16), z(y3), marco, 0.6, 0.6); balconMensulas(oc, 2.4, oc.L, y3, 3, false);
        hueco(oc, 1.2, g23 + 7.2, 1, 2, 'balconera'); balcon(oc, 1.2, g23 + 7.2, 1.6, 0.5);
        hueco(oc, 3.7, g23 + 7.35, 1.05, 2.1, 'balconera'); balconMensulas(oc, 2.6, 4.9, g23 + 7.35, 3, false);
        hueco(oc, 1.2, g23 + 10, 0.85, 1.4, 'balconera'); baranda(oc, 0.7, 1.7, g23 + 10, 0.12); chico(oc, 3.6, g23 + 10.6, 0.8, 0.55);
        marca('7422103VL3772S', n); n = grupo.children.length;
        // -- número 24: el cuerpo saliente de la esquina --
        const E24 = g24 + 11.8, base24 = z(g24 - 7);
        const lat = muro(P[6], P[7], base24, z(E24), gastado), fre = muro(P[7], P[8], base24, z(E24), gastado);
        muro(P[8], tras(P[8]), base24, z(E24), revoco); muro(tras(P[8]), tras(P[6]), base24, z(E24), revoco); muro(tras(P[6]), P[6], base24, z(E24), revoco);
        const cima = [(P[7][0] + tras(P[7])[0]) / 2, (P[7][1] + tras(P[7])[1]) / 2, z(E24 + 1.3)], borde = [tras(P[8]), tras(P[6]), P[6], P[7], P[8]].map((p) => [...p, z(E24)]);
        borde.forEach((a, i) => faldon([a, borde[(i + 1) % borde.length], cima]));
        for (const w of [lat, fre]) { w.rect(0, w.L, z(E24 - 0.3), z(E24 - 0.05), marco, 0.25, 0.25); w.rect(0, w.L, z(g24 - 1), z(g24 + 3.4), sillar, 0.04); }
        lat.rect(lat.L - 0.4, lat.L, z(g24), z(E24 - 0.3), marco, 0.1); fre.rect(0, 0.4, z(g24), z(E24 - 0.3), marco, 0.1);
        puerta(fre, 2.2, g24, 1.3, 2.8, carpinteria); senal(fre, 3.6, g24 + 2.4);
        const y4 = g24 + 4;
        hueco(fre, 2.2, y4, 1.2, 2.5, 'balconera'); balconMensulas(fre, 0, fre.L, y4, 4, false); hueco(lat, 2.2, y4, 0.9, 2.3, 'balconera'); balconMensulas(lat, 0.3, lat.L + 0.7, y4, 4, false);
        hueco(fre, 2.2, g24 + 8.1, 1.1, 2.3, 'balconera'); balcon(fre, 2.2, g24 + 8.1, 2, 0.6); hueco(lat, 2, g24 + 8.3, 0.7, 1.4, 'balconera'); baranda(lat, 1.55, 2.45, g24 + 8.3, 0.12);
        marca('7422102VL3772S', n); n = grupo.children.length;
        // -- número 25: las loterías --
        const lo = muro(P[8], P[9], z(g25 - 7), z(g25 + ALERO25), gastado), y5 = g25 + 3.95; // el resto de la casa, en trigo.js
        puerta(lo, 1.3, g25 + 0.35, 1.2, 2.5, carpinteria); lo.rect(0.85, 1.75, z(g25 + 1.5), z(g25 + 2.7), vidrio, 0.13);
        lo.rect(2.55, 4.25, z(g25 + 0.9), z(g25 + 2.9), oscura, 0.08); lo.rect(2.65, 4.15, z(g25 + 1), z(g25 + 2.8), vidrio, 0.1); for (let x = 2.75; x < 4.05; x += 0.34) for (let y = g25 + 1.15; y < g25 + 2.6; y += 0.42) lo.rect(x, x + 0.24, z(y), z(y + 0.3), [lona, amar, rosa][Math.round((x + y) * 3) % 3], 0.12);
        rotulo(lo, 2.5, g25 + 3.05, 3.4, 0.45, ['Loterías y Apuestas del Estado'], '#d8bd96', '#8a6a1a', 0.1);
        lo.rect(0.9, 4.1, z(y5 - 0.55), z(y5 - 0.3), marco, 0.45, 0.45); lo.rect(0.7, 4.3, z(y5 - 0.3), z(y5), marco, 0.62, 0.62);
        lo.rect(1.6, 3.4, z(y5 - 0.02), z(y5 + 2.75), marco, 0.06); hueco(lo, 2.5, y5, 1.35, 2.4, 'balconera'); baranda(lo, 0.75, 4.25, y5, 0.58);
        lo.rect(-0.05, lo.L + 0.05, z(g25 + ALERO25 - 0.24), z(g25 + ALERO25 - 0.03), marco, 0.45, 0.45);
        marca('7422101VL3772S', n); n = grupo.children.length;
        // sombrillas recogidas y mesas del mesón
        for (const [s, f] of [[0.3, 2.2], [1.5, 2.6], [2.9, 2.3], [4.2, 2.8]]) { const p = m2.en(s, 0, f); prisma(p[0], p[1], 0.03, g22 - 0.3, g22 + 1.1, hierro); prisma(p[0], p[1], 0.24, g22 + 1.1, g22 + 2.7, lona, 0.04); const q = m2.en(s + 0.55, 0, f + 0.5); prisma(q[0], q[1], 0.03, g22 - 0.3, g22 + 0.72, hierro); prisma(q[0], q[1], 0.36, g22 + 0.72, g22 + 0.77, lona); }
        marca('', n);
      }
    }
    fusiona(grupo);
  }

  const PUNTOS = [[-61.3, 20.9], [-69.5, 22.2], [-77.3, 24], [-85, 27.2], [-90.6, 29.8], [-56.4, 14.8], [-49, 8], [-63, 9], [-52.8, 15.8],
    [-94, 16.8], [-101.3, 20.6], [-106, 23.9], [-109, 27.4], [-112.2, 30.9], [-116.6, 33.6], [-120.3, 39], [-125, 40],
    [-80.4, 38.2], [-72.2, 35.5], [-62.6, 32.8], [-53, 31],
    [-128, 72.6], [-132.5, 76.5], [-140.5, 87.5], [-146, 95], [-154, 107], [-133.5, 68], [-131.6, 59], [-126.5, 63], [-136.5, 82.5]];
  function mide() {
    const t = (x, y) => (map.getTerrain() ? map.queryTerrainElevation(grados(x, y)) || 0 : 0);
    const v = t(0, 11.8), rel = (x, y, def) => (map.getTerrain() ? t(x, y) - v + EXPLANADA : def);
    const nuevas = [v, rel(-36.6, 12.8, -9.5), rel(-22, 13.4, -5.6), rel(-16.5, 13.6, -4.4), rel(-44.6, 25.5, -10.6), rel(-35.5, 22, -9.8), rel(-35.4, 30.6, -11.4), rel(-10.1, 19.8, -3.6), rel(-9.6, 15.5, -2.8), rel(-25.6, 21.7, -7.6), rel(-18.8, 20.6, -5.6), ...PUNTOS.map(([x, y]) => rel(x, y, -10))], clave = nuevas.map((q) => q.toFixed(2)).join();
    [G, g1, g2, g3, g4, g5, g6, g9, g10, g11, g12, ...gp] = nuevas; return clave;
  }
  vigila(map, aLocal, grupo, mide, construir, vaciar);
  return grupo;
}
