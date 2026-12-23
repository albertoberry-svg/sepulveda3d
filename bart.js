// Iglesia de San Bartolomé (7521304VL3772S) con su pórtico, escalinata y crucero, modelada a mano sobre la planta del
// Catastro y las alturas del LiDAR a partir de las fotos que mandó Alberto. Lo que no se ve (alzado sur y poniente,
// huecos de la torre) va inventado en el mismo estilo. Coordenadas en metros: x al este, y al norte, sobre `LL`;
// las alturas h son las del LiDAR (0 = suelo medio; la explanada del pórtico está a -2,4).
import * as THREE from './vendor/three.module.js';
import { crearTaller } from './taller.js?v=2';
import { fusiona } from './economia.js?v=1';

const LL = [-3.7473746, 41.2968813], EXPLANADA = -2.4;

// con el rally abierto encima, el mapa no repasa nada: daba un tirón cada 8 s
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
export function crearBart(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const T = crearTaller(grupo, aLocal, teja, LL, [1, 0], [0, 1]);
  const { grados, sillares, mamposteria, lam, sombra, madera, hierro, pano, muro, faldon, malla } = T;
  const piedra = lam({ map: sillares('#d2b183') }), vieja = lam({ map: sillares('#b9a07a') }), ripio = lam({ map: mamposteria() }),
    crema = lam({ color: '#dbc39b' }), revoco = lam({ color: '#d9c9a8' }), ladrillo = lam({ color: '#a9653f' }), reja = lam({ color: '#4a2f22' }), losa = lam({ color: '#a89c8a' });

  let G = 0;
  const z = (h) => G + h - EXPLANADA, hondo = -10;
  const forma = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  const tabique = (a, b, h0, h1, material) => muro(a, b, z(h0), z(h1), material);
  // hueco de medio punto: s = centro, h0 = alféizar, alto hasta la clave
  const curva = (s, an, h0, alto, mas = 0) => { const r = an / 2 + mas, c = new THREE.Shape(), a = z(h0), k = a + alto - an / 2; c.moveTo(s - r, a); c.lineTo(s + r, a); c.lineTo(s + r, k); c.absarc(s, k, r, 0, Math.PI); c.lineTo(s - r, a); return c; };
  const ventanuco = (w, s, h, an, al, barrotes = true) => { w.rect(s - an / 2 - 0.16, s + an / 2 + 0.16, z(h - 0.16), z(h + al + 0.16), crema, 0.04); w.rect(s - an / 2, s + an / 2, z(h), z(h + al), sombra, 0.07); if (barrotes) for (let x = s - an / 2 + 0.16; x < s + an / 2; x += 0.2) w.rect(x - 0.015, x + 0.015, z(h), z(h + al), hierro, 0.1); };
  const pieza = (geo, material, x, y, h) => { const m = new THREE.Mesh(geo, material); m.position.set(...T.P(x, y, z(h))); grupo.add(m); return m; };
  const enPie = (geo) => geo.rotateX(Math.PI / 2); // los cilindros de three van tumbados en este mapa (z arriba)

  function construir() {
    while (grupo.children.length) grupo.children.pop().geometry.dispose();
    const F = EXPLANADA;

    // ---- pórtico norte: tres arcos con reja de madera y la portada de arquivoltas ----
    // la casa vecina (nº 4) tapa la mitad de poniente: a la vista quedan 8 m, con tres arcos y la portada
    const A = [-1.9, 7.8], B = [-9.9, 7.5], Hp = F + 4.1;
    const por = pano(A, B), sh = forma([[0, z(hondo)], [por.L, z(hondo)], [por.L, z(Hp)], [0, z(Hp)]]);
    const arcos = [0.95, 2.7, 4.45], puerta = 6.65, an = 1.45;
    for (const s of arcos) sh.holes.push(new THREE.Path(curva(s, an, F + 1.35, 2.35).getPoints(14)));
    sh.holes.push(new THREE.Path(curva(puerta, 2, F + 0.45, 3.1).getPoints(14)));
    por.forma(sh, piedra, 0, 0.55);
    por.rect(0, 5.3, z(F), z(F + 1.2), revoco, 0.04); por.rect(0, 5.3, z(F + 1.2), z(F + 1.38), vieja, 0.14, 0.16);
    for (const s of arcos) {
      const aro = curva(s, an, F + 1.35, 2.35, 0.14); aro.holes.push(new THREE.Path(curva(s, an, F + 1.35, 2.35).getPoints(14))); por.forma(aro, crema, 0.05);
      for (let x = s - 0.56; x < s + 0.7; x += 0.22) por.rect(x - 0.04, x + 0.04, z(F + 1.35), z(F + 2.95 + Math.sqrt(Math.max(0, 0.52 - (x - s) ** 2))), reja, -0.22, 0.07);
      por.rect(s - 0.72, s + 0.72, z(F + 2.5), z(F + 2.62), reja, -0.18, 0.06);
    }
    for (const s of [0.12, 1.82, 3.57, 5.3]) por.rect(s - 0.22, s + 0.22, z(F + 2.75), z(F + 2.95), crema, 0.12, 0.66);
    [[0.42, crema, 0.05], [0.27, vieja, 0.08], [0.12, crema, 0.1]].forEach(([mas, mat, f]) => { const aro = curva(puerta, 2, F + 0.45, 3.1, mas); aro.holes.push(new THREE.Path(curva(puerta, 2, F + 0.45, 3.1).getPoints(14))); por.forma(aro, mat, f); });
    for (let a = 8; a < 180; a += 14) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), k = z(F + 2.55); por.forma(forma([[puerta + 1.13 * c, k + 1.13 * s], [puerta + 1.26 * c + 0.08 * s, k + 1.26 * s - 0.08 * c], [puerta + 1.39 * c, k + 1.39 * s], [puerta + 1.26 * c - 0.08 * s, k + 1.26 * s + 0.08 * c]]), vieja, 0.12); }
    // hojas de madera con casetones
    por.forma(curva(puerta, 2, F + 0.45, 3.1), madera, -0.3);
    for (let s = puerta - 0.88; s < puerta + 0.7; s += 0.46) for (let h = F + 0.65; h < F + 2.4; h += 0.5) por.rect(s, s + 0.36, z(h), z(h + 0.34), reja, -0.27, 0.03);
    por.rect(puerta - 0.025, puerta + 0.025, z(F + 0.45), z(F + 3.5), hierro, -0.24);
    por.rect(puerta - 1.3, puerta + 1.3, z(F - 0.5), z(F + 0.22), losa, 0.75, 0.75); por.rect(puerta - 1.1, puerta + 1.1, z(F + 0.22), z(F + 0.45), losa, 0.35, 0.35);
    tabique(B, [-9.9, 3.8], hondo, Hp, ripio); tabique([-1.9, 4.3], A, hondo, Hp, piedra);
    // canalón, suelo, banco y techo de madera del pórtico
    por.rect(-0.1, por.L + 0.2, z(Hp - 0.12), z(Hp + 0.02), lam({ color: '#8d9396' }), 0.6, 0.12);
    malla([[-1.9, 4.2, z(F + 0.45)], [-16.2, 3.4, z(F + 0.45)], [-16.4, 7, z(F + 0.45)], [-1.9, 7.8, z(F + 0.45)]], losa, (p) => [p[0], p[1]]);
    const fondo = pano([-1.9, 4.34], [-16.2, 3.44]); fondo.rect(0, 12, z(F + 0.45), z(F + 0.95), crema, 0.45, 0.45);
    faldon([[-1.7, 8.35, z(Hp)], [-16.6, 7.5, z(Hp)], [-16.4, 3.4, z(Hp + 1.35)], [-1.5, 4.3, z(Hp + 1.35)]]);
    for (let x = -2.3; x > -16; x -= 0.9) malla([[x, 7.7, z(Hp - 0.06)], [x - 0.16, 7.7, z(Hp - 0.06)], [x - 0.16, 4.2, z(Hp + 1.2)], [x, 4.2, z(Hp + 1.2)]], madera, (p) => [p[0], p[1]]);

    // ---- nave ----
    const E = 6.3, C = 9.3, m = -2;
    const norte = tabique([-1.4, 4.3], [-16.2, 3.4], hondo, E, revoco);
    norte.rect(0, norte.L, z(E - 0.38), z(E - 0.08), ladrillo, 0.14, 0.14); norte.rect(0, norte.L, z(E - 0.08), z(E + 0.02), crema, 0.24, 0.24);
    for (const s of [3.6, 9.8]) { norte.rect(s - 0.65, s + 0.65, z(3.55), z(5.25), crema, 0.06); norte.rect(s - 0.45, s + 0.45, z(3.75), z(5.05), lam({ color: '#44607c' }), 0.09); for (const k of [-0.15, 0.15]) norte.rect(s + k - 0.012, s + k + 0.012, z(3.75), z(5.05), hierro, 0.11); }
    for (const s of [0.5, 6.7, 14.3]) norte.rect(s - 0.4, s + 0.4, z(hondo), z(E - 0.4), vieja, 0.3, 0.3);
    const oeste = tabique([-16.2, 3.4], [-15.6, -7], hondo, E, ripio);
    oeste.forma(forma([[0, z(E)], [10.4, z(E)], [5.4, z(C)]]), ripio, 0);
    oeste.arco(5.2, z(3.6), 1, 1.9, crema, 0.05); oeste.arco(5.2, z(3.7), 0.4, 1.6, sombra, 0.08);
    muro([8.6, -7], [8.6, 4.2], z(hondo), z(E), piedra).forma(forma([[0, z(E)], [11.2, z(E)], [5, z(C)]]), piedra, 0);
    muro([-10, -7], [8.6, -7], z(3), z(E), piedra).cornisa(z(E));
    faldon([[8.8, 4.7, z(E)], [-16.5, 3.9, z(E)], [-16.5, m, z(C)], [8.8, m, z(C)]]);
    faldon([[-16.5, -7.3, z(E)], [8.8, -7.3, z(E)], [8.8, m, z(C)], [-16.5, m, z(C)]]);

    // ---- ábside: columnas, canecillos, imposta ajedrezada y ventanas cegadas con saetera ----
    const q = (g, r = 4.85) => [8.6 + r * Math.cos(g * Math.PI / 180), -0.7 + r * Math.sin(g * Math.PI / 180)];
    for (let g = -84; g < 48; g += 11) {
      const w = tabique(q(g), q(g + 11), hondo, 6.5, piedra); w.cornisa(z(6.5));
      w.rect(0, w.L, z(2.55), z(2.82), vieja, 0.12, 0.14); for (let s = 0.05; s < w.L; s += 0.24) w.rect(s, s + 0.11, z(2.56), z(2.69), sombra, 0.13);
      faldon([[...q(g, 5.3), z(6.5)], [...q(g + 11, 5.3), z(6.5)], [8.6, -0.7, z(8.5)]]);
    }
    for (const g of [-40, 16]) { const w = pano(q(g - 4, 4.9), q(g + 4, 4.9)); w.rect(w.L / 2 - 0.19, w.L / 2 + 0.19, z(hondo), z(5.9), crema, 0.24, 0.26); w.rect(w.L / 2 - 0.34, w.L / 2 + 0.34, z(5.7), z(6.05), vieja, 0.34, 0.34); w.rect(w.L / 2 - 0.3, w.L / 2 + 0.3, z(2.45), z(2.9), vieja, 0.32, 0.32); }
    for (const [g, arco] of [[-64, false], [-12, false], [33, true]]) { const w = pano(q(g - 9, 4.91), q(g + 9, 4.91)); w.rect(w.L / 2 - 0.65, w.L / 2 + 0.65, z(0.75), z(2.5), crema, 0.04); w.rect(w.L / 2 - 0.05, w.L / 2 + 0.05, z(0.9), z(2.4), sombra, 0.07); if (arco) { w.arco(w.L / 2, z(2.82), 1.5, 1, vieja, 0.08); w.arco(w.L / 2, z(2.82), 0.95, 0.72, piedra, 0.11); } }

    // ---- cuerpo norte, junto al ábside (mampostería con ventana enrejada) ----
    const este = tabique([12.3, 2.8], [12, 10.1], hondo, 4.6, ripio); ventanuco(este, 4.4, 1.5, 1.1, 1.3);
    este.forma(forma([[0, z(4.6)], [este.L, z(4.6)], [0, z(E)]]), ripio, 0);
    const n1 = tabique([12, 10.1], [6.2, 10.5], hondo, 4.6, ripio), n2 = tabique([6.2, 10.5], [-2, 10.5], hondo, 4.6, ripio);
    n2.rect(0, n2.L, z(4.3), z(4.6), crema, 0.12, 0.12); ventanuco(n2, 6.2, 1, 0.6, 0.8); ventanuco(n2, 2.2, -1.4, 0.55, 0.45, false); ventanuco(n1, 2.8, 0.8, 0.6, 0.8);
    const o1 = tabique([-2, 10.5], [-1.4, 4.3], hondo, 4.6, ripio); o1.forma(forma([[0, z(4.6)], [o1.L, z(4.6)], [o1.L, z(E)]]), ripio, 0);
    faldon([[12.5, 10.95, z(4.6)], [-2.4, 10.95, z(4.6)], [-1.7, 4.2, z(E + 0.05)], [12.5, 4.2, z(E + 0.05)]]);

    // ---- cuerpo sur (inventado, en el mismo estilo) ----
    const sur = [[-10, -12.4], [-5.2, -12.9], [-0.5, -12], [10.1, -10.4], [9.1, -5]];
    for (let i = 0; i < 4; i++) { const w = tabique(sur[i], sur[i + 1], hondo, 4.3, i === 3 ? ripio : vieja); w.cornisa(z(4.3)); if (i === 2) for (const s of [2.8, 7.6]) ventanuco(w, s, 2.2, 0.6, 0.85); if (i === 3) ventanuco(w, 2.6, 1.6, 0.9, 1.2); }
    faldon([[-10, -12.85, z(4.3)], [-0.5, -12.45, z(4.3)], [-0.5, -7, z(E - 0.1)], [-10, -7, z(E - 0.1)]]);
    faldon([[-0.5, -12.45, z(4.3)], [10.5, -10.75, z(4.3)], [9, -7, z(E - 0.1)], [-0.5, -7, z(E - 0.1)]]);
    malla([[10.1, -10.4, z(4.3)], [9.1, -5, z(4.3)], [9, -7, z(E - 0.1)]], ripio, (p) => [p[1] / 4, p[2] / 4]);

    // ---- torre ----
    const t = [[-15.4, -12.6], [-10, -12.4], [-10, -7], [-15.7, -7]], Ht = 15;
    for (let i = 0; i < 4; i++) {
      const w = tabique(t[i], t[(i + 1) % 4], hondo, Ht, i < 2 ? piedra : vieja), L = w.L;
      for (const h of [8.6, 11.3]) w.rect(-0.12, L + 0.12, z(h), z(h + 0.2), crema, 0.16, 0.18);
      w.arco(L / 2, z(11.8), 1.9, 2.7, crema, 0.05); w.arco(L / 2, z(11.8), 1.55, 2.5, vieja, 0.08); w.arco(L / 2, z(11.8), 1.05, 2.25, sombra, 0.11);
      w.cornisa(z(Ht));
      if (i === 1) { w.rect(L / 2 - 0.32, L / 2 + 0.32, z(9.6), z(10.3), crema, 0.04); w.rect(L / 2 - 0.2, L / 2 + 0.2, z(9.72), z(10.18), sombra, 0.07); }
    }
    const al = [[-15.85, -13.05], [-9.55, -12.85], [-9.55, -6.55], [-16.15, -6.55]];
    al.forEach((a, i) => faldon([[...a, z(Ht)], [...al[(i + 1) % 4], z(Ht)], [-12.8, -9.8, z(16.6)]]));

    // ---- escalinata (boceto de Alberto): tramo recto, meseta, giro a la derecha, meseta y giro a la izquierda ----
    const h0 = Math.min(F - 2, pie), h1 = F - 0.95, h2 = F - 0.45;
    const caja = (pts, h, material = losa) => { // meseta o peldaño macizo: pts en planta, antihorario
      pts.forEach((a, i) => tabique(a, pts[(i + 1) % pts.length], hondo, h, material));
      malla(pts.map((p) => [...p, z(h)]), material, (p) => [p[0], p[1]]);
    };
    // tramo desde a hasta b (centros de arranque y llegada), de ancho `an`, subiendo de ha a hb
    const tramo = (a, b, an, ha, hb) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), D = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [-D[1] * an / 2, D[0] * an / 2];
      const n = Math.max(2, Math.round((hb - ha) / 0.18)), en = (i, k) => [a[0] + D[0] * L * i / n + N[0] * k, a[1] + D[1] * L * i / n + N[1] * k];
      for (let i = 0; i < n; i++) {
        const h = ha + (hb - ha) * (i + 1) / n;
        caja([en(i, -1), en(i + 1, -1), en(i + 1, 1), en(i, 1)], h);
        tabique(en(i, 1), en(i, -1), h - 0.07, h - 0.005, vieja).rect(0, an, z(h - 0.07), z(h), crema, 0.04, 0.04); // vuelo de la huella
      }
    };
    // muro de 1 m sobre los peldaños, de 40 cm, siguiendo una línea de puntos [x, y, altura del peldaño]
    const muroEsc = (linea) => linea.slice(1).forEach(([x1, y1, b], i) => {
      const [x0, y0, a] = linea[i], L = Math.hypot(x1 - x0, y1 - y0), N = [-(y1 - y0) / L * 0.2, (x1 - x0) / L * 0.2];
      const cara = forma([[0, z(hondo)], [L, z(hondo)], [L, z(b + 1)], [0, z(a + 1)]]);
      for (const k of [1, -1]) { const p = [x0 + N[0] * k, y0 + N[1] * k], q = [x1 + N[0] * k, y1 + N[1] * k]; const w = k > 0 ? pano(q, p) : pano(p, q); w.forma(k > 0 ? forma([[0, z(hondo)], [L, z(hondo)], [L, z(a + 1)], [0, z(b + 1)]]) : cara, ripio, 0); }
      malla([[x0 - N[0], y0 - N[1], z(a + 1)], [x1 - N[0], y1 - N[1], z(b + 1)], [x1 + N[0], y1 + N[1], z(b + 1)], [x0 + N[0], y0 + N[1], z(a + 1)]], crema, (p) => [p[0], p[1]]);
      for (const [x, y, h] of [[x0, y0, a], [x1, y1, b]]) tabique([x - N[0], y - N[1]], [x + N[0], y + N[1]], hondo, h + 1, ripio);
    });
    const remate = (x, y, h) => { pieza(enPie(new THREE.CylinderGeometry(0.24, 0.26, 0.5, 10)), crema, x, y, h + 1.25); pieza(new THREE.SphereGeometry(0.27, 12, 8), crema, x, y, h + 1.75); };

    tramo([-22.6, 14.8], [-15, 14.8], 3, h0, h1);
    caja([[-15, 13.3], [-10.6, 13.3], [-10.6, 16.3], [-15, 16.3]], h1);
    tramo([-12.2, 13.3], [-12.2, 11.6], 3.2, h1, h2);
    caja([[-13.8, 9.4], [-10.6, 9.4], [-10.6, 11.6], [-13.8, 11.6]], h2);
    tramo([-10.6, 10.65], [-8.6, 10.65], 2.5, h2, F);
    caja([[-8.6, 9.4], [-7, 9.4], [-7, 11.9], [-8.6, 11.9]], F);

    // los dos muros: el de la calle (con sus bolas) y el de dentro, que rodea la subida alta
    muroEsc([[-22.6, 16.5, h0], [-15, 16.5, h1], [-10.4, 16.5, h1]]);
    muroEsc([[-10.4, 16.5, h1], [-10.4, 12.1, h1]]);
    muroEsc([[-10.4, 12.1, h2], [-8.6, 12.1, F], [-6.6, 12.1, F]]);
    remate(-22.4, 16.5, h0); remate(-10.4, 16.5, h1);

    // ---- crucero, sobre la esquina del muro alto ----
    const [cx, cy] = [-10.35, 12.15], base = h2 + 1;
    pieza(enPie(new THREE.CylinderGeometry(0.5, 0.58, 1.2, 8)), vieja, cx, cy, base - 0.3);
    pieza(enPie(new THREE.CylinderGeometry(0.32, 0.4, 0.6, 8)), crema, cx, cy, base + 0.6);
    pieza(enPie(new THREE.CylinderGeometry(0.16, 0.22, 2.7, 10)), crema, cx, cy, base + 2.2);
    pieza(enPie(new THREE.CylinderGeometry(0.33, 0.16, 0.42, 8)), vieja, cx, cy, base + 3.75);
    pieza(new THREE.BoxGeometry(0.16, 0.16, 1.2), vieja, cx, cy, base + 4.55);
    pieza(new THREE.BoxGeometry(0.16, 0.92, 0.16), vieja, cx, cy, base + 4.68);
    pieza(new THREE.BoxGeometry(0.22, 0.2, 0.55), crema, cx - 0.04, cy, base + 4.57);
    fusiona(grupo);
  }

  let cota = null, pie = -5.2;
  function asentar() {
    // la referencia es la explanada, delante del pórtico
    const v = map.getTerrain() ? map.queryTerrainElevation(grados(0, 11.8)) || 0 : 0;
    const abajo = map.getTerrain() ? (map.queryTerrainElevation(grados(-22.6, 14.8)) || 0) - v + EXPLANADA + 0.15 : -5.2;
    if (cota !== null && Math.abs(v - cota) < 0.1 && Math.abs(abajo - pie) < 0.2) return; cota = G = v; pie = abajo; construir(); map.triggerRepaint();
  }
  map.on('idle', asentar); map.on('terrain', asentar); setTimeout(asentar, 1200); setInterval(() => { if (!map.isMoving() && !jugando()) asentar(); }, 8000);
  asentar();
  return grupo;
}
