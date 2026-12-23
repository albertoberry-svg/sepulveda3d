// Las calles redibujadas en el mapa (trigo.js, fueros.js… senorio.js y el suelo de plaza.js), preparadas para el rally.
// En el mapa cada módulo se apunta en economia.js y se construye más tarde; aquí se construyen en el acto, antes de fundir el pueblo.
// Si en tejados.js se añade un módulo o se vacía otra casa, repetirlo aquí.
import * as THREE from '../vendor/three.module.js';
import { Q, suelta, enciende } from '../economia.js?v=1';
import { trama } from './casas.js?v=4';

// casas del LiDAR que un módulo dibuja enteras (el mismo filtro que tejados.js)
export const DIBUJADA = (id) => /^(732270[123]|7322102|7221401|7222102|7121903|7321308)VL3772S/.test(id) || ['7222103VL3772S|part1', '7121814VL3772S|part3', '7421401VL3772S|part2'].includes(id);
// y las que no tienen cubierta en el LiDAR: se apuntan vacías para que tampoco salga su caja
export const SIN_CAJA = ['7422101VL3772S|part1', '7121204VL3772S|part1', '7121205VL3772S|part1', '7321316VL3772S|part1', '7321317VL3772S|part1', '7319601VL3771N|part1', '7319601VL3771N|part2', '7319601VL3771N|part3'];

const MODULOS = [['trigo', 'crearTrigo', 3], ['fueros', 'crearFueros', 3], ['aparcamiento', 'crearAparcamiento', 6], ['entrada', 'crearEntrada', 4], ['sancho', 'crearSancho', 7], ['hilera', 'crearHilera', 2], ['arcos', 'crearArcos', 3], ['molino', 'crearMolino', 4], ['gorrinos', 'crearGorrinos', 4], ['plaza', 'crearPlaza', 4], ['trasera', 'crearTrasera', 2], ['senorio', 'crearSenorio', 4]];
const ORIGEN = [-3.7489, 41.2971]; // el de todos esos módulos
const ARCEN = 3.93; // el suelo dibujado llega hasta el arcén del circuito y ahí se corta

// nitidez de lo dibujado: el rally pasa a dos metros de las fachadas, así que no vale la versión de lejos del mapa
const calidad = (fino, ligero) => (ligero ? { k: 0.21, rot: 40, min: 32, max: 96, hojas: 0.1, hoja: 2.6, manchas: 0.12 } : fino >= 26 ? { k: 0.6, rot: 150, min: 96, max: 400, hojas: 0.6, hoja: 1.15, manchas: 1 } : { k: 0.5, rot: 110, min: 80, max: 256, hojas: 0.3, hoja: 1.7, manchas: 0.35 });

export function preparaEconomia(fino, ligero, caida) { enciende(false); Object.assign(Q, calidad(fino, ligero)); if (caida) Object.assign(Q, { k: 0.12, rot: 24, min: 16, max: 64, hojas: 0.05 }); } // apagada no construye sola ni repasa nada

// construye ahora mismo lo que haya apuntado (cada uno mide antes sus cotas) y devuelve sus grupos
const hechos = new Set();
export function construyeYa() {
  const G = []; for (const v of window.__economia.lista) { if (hechos.has(v)) continue; hechos.add(v); try { v.clave(); v.hacer(); } catch (e) { console.error('casa sin dibujar', e); } G.push(v.grupo); } return G;
}

// en el juego no se rehace nada: soltar los constructores libera las medidas y piezas que guardaban
export function olvida() { for (const v of hechos) { v.grupo = v.clave = v.hacer = v.vacia = null; } hechos.clear(); window.__economia.lista.length = 0; }

export async function crearRedibujado({ raiz, aLocal, map, teja, ground, pintada, cerca, fino, ligero, villa, sin = [] }) {
  const mods = await Promise.all(MODULOS.map(([n, , v]) => import(`../${n}.js?v=${v}`)));
  const tejas = new Set(), grupos = [], cifras = {};
  MODULOS.forEach(([n, f], i) => { const t0 = performance.now(), t = teja.clone(); tejas.add(t); mods[i][f](raiz, aLocal, map, t); for (const g of construyeYa()) { g.userData.fino = true; g.userData.modulo = n; for (const m of g.children.filter((m) => sin.includes(m.userData.rc))) { g.remove(m); m.geometry?.dispose(); } grupos.push(g); } cifras[n] = Math.round(performance.now() - t0); });
  for (const g of grupos) for (const o of [...g.children]) if (o.isMesh && !o.material?.isMaterial) g.remove(o); // en sancho.js hay una pieza sin material: en el mapa tampoco se ve
  for (const g of grupos) cuadra(g, aLocal);
  posa(grupos, ground);
  const suelos = suelosDe(grupos, { aLocal, ground, pintada, cerca, villa });
  tejados(grupos, tejas); repetidas(grupos); const hojas = atlas(grupos, ligero ? 2048 : 4096);
   return { grupos, suelos, cifras: { ms: cifras, suelos: suelos.length, atlas: hojas } };
}

// Los módulos cuentan los metros al norte como el mapa (111 319 por grado) y el relieve del juego, a 110 574: a cien metros de la plaza las fachadas
// dibujadas quedaban 60 cm detrás de la pared del LiDAR, que tapaba puertas y ventanas. Se encogen desde su origen para que casen.
const NORTE = 110574 / 111319.49;
export function cuadra(g, aLocal) { const y0 = aLocal(ORIGEN)[1], hecha = new Set(); g.traverse((o) => { if (!o.isMesh || hecha.has(o.geometry)) return; hecha.add(o.geometry); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, y0 + (P.getY(i) + o.position.y - y0) * NORTE - o.position.y); }); }

// piezas sueltas que en el mapa se apoyan en la acera antigua: aquí, en el suelo del juego (la jardinera y el buzón de El Mirador flotaban)
function posa(grupos, ground) {
  for (const [x, y, rx, ry, hinca, alto] of [[22.46, -13.23, 1.05, 0.62, 0.3, 0.98], [23.06, -15.03, 0.42, 0.42, 0.1]]) { const V = []; let z0 = 1e9;
    for (const g of grupos) if (g.userData.modulo === 'trigo') for (const o of g.children) { if (!o.isMesh || o.material.polygonOffset) continue; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < rx && Math.abs(P.getY(i) - y) < ry) { V.push([P, i]); } }
    const zs = V.map(([P, i]) => P.getZ(i)); for (const z of zs) z0 = Math.min(z0, z); const dz = alto ? ground(x, -y) + 0.05 + alto - Math.max(...zs) : ground(x, -y) + 0.05 - z0 - hinca; console.log('posa', x, V.length, dz.toFixed(2), z0.toFixed(2), Math.max(...zs).toFixed(2)); if (dz < 0 && dz > -2) for (const [P, i] of V) P.setXYZ(i, P.getX(i) + (alto ? 0.22 : 0), P.getY(i) - (alto ? 1.23 : 0), P.getZ(i) + dz); /* la jardinera, además, un paso acera adentro */ }
}

const mallas = (grupos) => grupos.flatMap((g) => g.children.filter((o) => o.isMesh));

// los faldones pasan al material de teja del juego, con un tono por paño
function tejados(grupos, tejas) {
  const m = trama(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'teja');
  for (const o of mallas(grupos)) { if (!tejas.has(o.material.map)) continue; const n = o.geometry.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.86 + 0.2 * (((Math.floor(i / 6) * 7919) % 11) / 11); c[i * 3] = 0.52 * k; c[i * 3 + 1] = 0.27 * k; c[i * 3 + 2] = 0.19 * k; } o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.material = m; }
}

// cada módulo pinta su propia mampostería, y salen iguales: se queda una
function repetidas(grupos) {
  const una = new Map(), de = new Map();
  for (const o of mallas(grupos)) { const m = o.material, t = m.map; if (!t || t.wrapS !== THREE.RepeatWrapping || /^casa-/.test(m.name) || !t.image?.getContext) continue; if (!de.has(m)) { const k = t.image.toDataURL('image/webp', 0.5) + m.color.getHex(); if (!una.has(k)) { una.set(k, m); if (t.image.width > 256) m.name = 'dibujo'; } de.set(m, una.get(k)); } o.material = de.get(m); }
}

// los cientos de lienzos de fachada, en unas pocas hojas grandes: muchas menos órdenes de dibujo
function atlas(grupos, LADO) {
  const T = new Map(), B = 4;
  for (const o of mallas(grupos)) { const m = o.material, t = m.map, U = o.geometry.attributes.uv; if (!t || !U || t.wrapS === THREE.RepeatWrapping || !t.image?.getContext) continue; let ok = true; for (let i = 0; i < U.count && ok; i++) { const u = U.getX(i), v = U.getY(i); ok = u > -0.002 && u < 1.002 && v > -0.002 && v < 1.002; } let q = T.get(t); if (!q) T.set(t, (q = { cv: t.image, ms: [], ok: true, tr: m.transparent, al: m.alphaTest })); q.ms.push(o); q.ok = q.ok && ok; }
  let n = 0, sueltas = 0;
  for (const tr of [false, true]) {
    const L = [...T.values()].filter((q) => { if (q.ok && q.cv.width + 2 * B <= LADO && q.cv.height + 2 * B <= LADO) return q.tr === tr; if (!tr) sueltas++; return false; }).sort((a, b) => b.cv.height - a.cv.height), hojas = [];
    for (const q of L) { // estantes, de mayor a menor alto
      const w = q.cv.width + 2 * B, h = q.cv.height + 2 * B; let e = null; for (const H of hojas) { e = H.est.find((s) => s.x + w <= LADO && s.h >= h); if (!e && H.y + h <= LADO) { e = { H, x: 0, y: H.y, h }; H.est.push(e); H.y += h; } if (e) break; }
      if (!e) { const H = { est: [], y: h, qs: [] }; e = { H, x: 0, y: 0, h }; H.est.push(e); hojas.push(H); } e.H ||= hojas.find((H) => H.est.includes(e)); q.x = e.x + B; q.y = e.y + B; e.x += w; e.H.qs.push(q);
    }
    for (const H of hojas) {
      n++; const cv = document.createElement('canvas'); cv.width = LADO; cv.height = Math.min(LADO, Math.ceil(H.y / 4) * 4); const g = cv.getContext('2d');
      const t = suelta(new THREE.CanvasTexture(cv)), m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, flatShading: true, ...(tr ? { transparent: true, alphaTest: 0.35 } : {}) }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.name = 'dibujo';
      for (const q of H.qs) { const { cv: c, x, y } = q, w = c.width, h = c.height; if (!tr) g.drawImage(c, x - B, y - B, w + 2 * B, h + 2 * B); g.drawImage(c, x, y); for (const o of q.ms) { const U = o.geometry.attributes.uv; for (let i = 0; i < U.count; i++) { const u = Math.max(0, Math.min(1, U.getX(i))), v = Math.max(0, Math.min(1, U.getY(i))); U.setXY(i, (x + u * w) / LADO, 1 - (y + (1 - v) * h) / cv.height); } const viejo = o.material; o.material = m; viejo.map?.dispose(); } c.width = c.height = 0; }
    }
  }
  return { hojas: n, dibujos: T.size, sueltas };
}

// Calzadas, aceras y pavimentos: se cortan al llegar al circuito y se posan sobre el terreno que de verdad se pinta en el juego
function suelosDe(grupos, { aLocal, ground, pintada, cerca, villa = () => null }) {
  const O = aLocal(ORIGEN), nudos = new Map(), nudo = (i, j) => { const k = i * 100003 + j; let z = nudos.get(k); if (z === undefined) nudos.set(k, (z = ground(O[0] + i * 2, -(O[1] + j * 2 * NORTE)))); return z; };
  const cota = (x, y) => { const a = (x - O[0]) / 2, b = (y - O[1]) / 2 / NORTE, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return (nudo(i, j) * (1 - u) + nudo(i + 1, j) * u) * (1 - v) + (nudo(i, j + 1) * (1 - u) + nudo(i + 1, j + 1) * u) * v; }; // la misma rejilla con la que midió el módulo (piezas.js)
  const memo = new Map(), dist = (x, y) => { const k = Math.round(x * 50) + ',' + Math.round(y * 50); let d = memo.get(k); if (d === undefined) memo.set(k, (d = cerca(x, y)[0])); return d; };
  const lotes = new Map(), mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (const g of grupos) for (const o of g.children.filter((q) => q.isMesh && q.material.polygonOffset)) {
    g.remove(o); const P = o.geometry.attributes.position, U = o.geometry.attributes.uv, X = o.geometry.index, n = X ? X.count : P.count;
    const pon = (T) => { if (T.every((p) => villa(p[0], -p[1])?.cem) || T.some((p) => villa(p[0], -p[1])?.cem === 2)) return; /* delante de La Violeta, cemento (plataforma.js) */ for (const p of T) { const base = pintada(p[0], -p[1]), h = p[2] - cota(p[0], p[1]), pega = Math.max(0, Math.min(1, (1 - h) / 0.7)); p[5] = Math.max(p[2] + (base - cota(p[0], p[1])) * (h > -0.3 ? pega : 0), base + 0.06); const v = villa(p[0], -p[1]); if (v && !v.nueva) { const t = Math.max(0, Math.min(1, (v.d - 4.2) / 3)); p[5] = Math.max(base + 0.06, base + 0.06 + (p[5] - base - 0.06) * t * t * (3 - 2 * t)); } } /* la acera del Ayuntamiento arranca a ras de calle */ const k = o.material.uuid + '|' + Math.floor(T[0][0] / 80) + ',' + Math.floor(T[0][1] / 80); let l = lotes.get(k); if (!l) lotes.set(k, (l = { m: o.material, p: [], u: [] })); for (const p of T) { l.p.push(p[0], p[5], -p[1]); l.u.push(p[3], p[4]); } };
    const parte = (T, v = 0) => {
      const d = T.map((p) => dist(p[0], p[1])), L = [0, 1, 2].map((i) => Math.hypot(T[i][0] - T[(i + 1) % 3][0], T[i][1] - T[(i + 1) % 3][1])), M = Math.max(...L), min = Math.min(...d);
      if (Math.max(...d) + M < ARCEN) return;
      if (v < 9 && M > (min - M < 9 ? 0.9 : 2.6)) { const i = L.indexOf(M), a = T[i], b = T[(i + 1) % 3], c = T[(i + 2) % 3], h = mezcla(a, b, 0.5); parte([a, h, c], v + 1); parte([h, b, c], v + 1); return; }
      if (min >= ARCEN) { pon(T.map((p) => p.slice())); return; }
      const F = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] >= ARCEN) F.push(T[i].slice()); if ((d[i] >= ARCEN) !== (d[j] >= ARCEN)) F.push(mezcla(T[i], T[j], (ARCEN - d[i]) / (d[j] - d[i]))); }
      for (let i = 2; i < F.length; i++) pon([F[0].slice(), F[i - 1].slice(), F[i].slice()]);
    };
    for (let i = 0; i < n; i += 3) parte([0, 1, 2].map((k) => { const j = X ? X.getX(i + k) : i + k; return [P.getX(j), P.getY(j), P.getZ(j), U ? U.getX(j) : 0, U ? U.getY(j) : 0]; }));
    o.geometry.dispose();
  }
  return [...lotes.values()].map((l) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2)); g.computeVertexNormals(); l.m.name = 'solado'; const m = new THREE.Mesh(g, l.m); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.suelo = true; return m; });
}

// El muro de la placita (entrada.js, W) cruza el eje del circuito: cada punta se iba a su lado y la cara de piedra de los primeros 9 m acababa,
// suelta y sin grueso, en la acera de enfrente, con el muro de verdad hueco (Alberto, 23-12-2026). Aquí se asienta entero a la izquierda, siguiendo la curva.
const PLACITA = [[-299, -94.6], [-291, -90.8], [-284, -87.0], [-273, -79.7], [-265.8, -74.6]], CARA = 3.62;
export function asientaPlacita(raiz, cerca, eje, aLocal, alto, mide) {
  const O = aLocal(ORIGEN), W = PLACITA.map(([x, y]) => [O[0] + x, O[1] + y * NORTE]), NC = eje.length, v = new THREE.Vector3(), salen = [];
  const T = W.slice(1).map((b, i) => { const a = W[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, L, t: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; });
  const en = (x, y) => { let m = null; T.forEach((q, i) => { const s = (x - q.a[0]) * q.t[0] + (y - q.a[1]) * q.t[1], f = (x - q.a[0]) * q.t[1] - (y - q.a[1]) * q.t[0], g = s < 0 ? -s : s > q.L ? s - q.L : 0; if (g < 0.06 && f > -0.8 && f < 0.2 && (!m || g < m.g)) m = { i, s: Math.max(0, Math.min(q.L, s)), f, g }; }); return m; };
  const normal = (i) => { const a = eje[(i - 1 + NC) % NC], b = eje[(i + 1) % NC], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; // hacia la izquierda (x este, y norte)
  const pon = (x, y) => { const m = en(x, y), q = T[m.i], u = cerca(q.a[0] + q.t[0] * m.s, q.a[1] + q.t[1] * m.s)[3], i = Math.floor(u) % NC, t = u - Math.floor(u), a = eje[i], b = eje[(i + 1) % NC], n = normal(i), n2 = normal((i + 1) % NC), nx = n[0] + (n2[0] - n[0]) * t, ny = n[1] + (n2[1] - n[1]) * t, l = Math.hypot(nx, ny), d = CARA - m.f; return [a[0] + (b[0] - a[0]) * t + nx / l * d, a[1] + (b[1] - a[1]) * t + ny / l * d]; };
  for (const q of T) for (let s = 0; s <= q.L; s += 0.5) { const w = cerca(q.a[0] + q.t[0] * s, q.a[1] + q.t[1] * s); mide(w[3], w[4] ? -w[0] : w[0]); } // lo de detrás (árboles, matas) se sigue apartando lo mismo
  const g = new THREE.Group(); g.userData.fino = true;
  raiz.traverse((o) => { if (!o.isMesh || o.parent?.userData.modulo !== 'entrada' || Array.isArray(o.material)) return;
    const G = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = G.attributes.position, N = P.count / 3, va = new Uint8Array(N); let k = 0;
    for (let i = 0; i < N; i++) { const X = []; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(P, i * 3 + j).applyMatrix4(o.matrixWorld); if (!en(v.x, -v.z) || v.y > alto(cerca(v.x, -v.z)[3]) + 2.5) break; X.push(v.clone()); } const K = o.material.map ? null : G.attributes.color, c0 = o.material.color, verde = K ? K.getY(i * 3) > K.getX(i * 3) * 1.08 : !o.material.map && c0 && c0.g > c0.r * 1.08; if (!verde && X.length === 3 && Math.max(X[0].distanceTo(X[1]), X[1].distanceTo(X[2]), X[2].distanceTo(X[0])) > 0.7) { va[i] = 1; k++; } }
    if (!k) return; const piedra = o.material.name === 'dibujo', AT = Object.entries(G.attributes).filter(([n]) => n !== 'normal'), sale = Object.fromEntries(AT.map(([n]) => [n, []])), queda = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) if (va[i]) { const pila = [[0, 1, 2].map((j) => { v.fromBufferAttribute(P, i * 3 + j).applyMatrix4(o.matrixWorld); return AT.map(([n, A]) => (n === 'position' ? [v.x, -v.z, v.y] : Array.from({ length: A.itemSize }, (_, c) => A.getComponent(i * 3 + j, c)))); })], ip = AT.findIndex(([n]) => n === 'position');
      while (pila.length) { const t = pila.pop(); let m = 0, e = 0; for (let j = 0; j < 3; j++) { const a = t[j][ip], b = t[(j + 1) % 3][ip], h = Math.hypot(a[0] - b[0], a[1] - b[1]); if (h > m) { m = h; e = j; } }
        if (m > 1.3) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], w = a.map((A, q) => A.map((x, r) => (x + b[q][r]) / 2)); pila.push([a, w, c], [w, b, c]); continue; }
        for (const p of t) AT.forEach(([n], q) => { if (n === 'position') { const [x, y] = pon(p[q][0], p[q][1]); sale[n].push(x, y, p[q][2]); } else sale[n].push(...p[q]); }); } }
    // la testa del arranque, que quedaba abierta: la misma piedra dando la vuelta a la esquina
    if (piedra) { const F = []; for (let i = 0; i < N && F.length < 2; i++) if (va[i]) { const t = [0, 1, 2].map((j) => { v.fromBufferAttribute(P, i * 3 + j).applyMatrix4(o.matrixWorld); const m = en(v.x, -v.z); return { i: m.i, s: m.s, y: v.y, u: G.attributes.uv.getX(i * 3 + j), v: G.attributes.uv.getY(i * 3 + j) }; }); if (t.every((q) => q.i === 0 || q.s < 0.05)) F.push(t); }
      if (F.length) { const Q = F.flat(), y0 = Math.min(...Q.map((q) => q.y)), y1 = Math.max(...Q.filter((q) => q.s < 0.5).map((q) => q.y)), [a, b, c] = F[0], D = (b.s - a.s) * (c.y - a.y) - (c.s - a.s) * (b.y - a.y), uv = (s, y) => { const p = ((s - a.s) * (c.y - a.y) - (c.s - a.s) * (y - a.y)) / D, q = ((b.s - a.s) * (y - a.y) - (s - a.s) * (b.y - a.y)) / D; return [a.u + p * (b.u - a.u) + q * (c.u - a.u), a.v + p * (b.v - a.v) + q * (c.v - a.v)]; }, q = T[0], G0 = 0.6, es = (f, y) => ({ position: [...pon(q.a[0] + q.t[0] * 0.01 + q.t[1] * f, q.a[1] + q.t[1] * 0.01 - q.t[0] * f), y], uv: uv(-f, y) });
        for (const p of [es(-G0, y0), es(0, y0), es(0, y1), es(-G0, y0), es(0, y1), es(-G0, y1)]) for (const [n, A] of AT) sale[n].push(...(p[n] || Array(A.itemSize).fill(1))); } }
    for (const [n, A] of Object.entries(G.attributes)) { const s = A.itemSize, B = new A.array.constructor((N - k) * 3 * s); let w = 0; for (let i = 0; i < N; i++) if (!va[i]) { B.set(A.array.subarray(i * 3 * s, (i + 1) * 3 * s), w); w += 3 * s; } queda.setAttribute(n, new THREE.BufferAttribute(B, s, A.normalized)); }
    o.geometry = queda; const h = new THREE.BufferGeometry(); for (const [n, A] of AT) h.setAttribute(n, new THREE.Float32BufferAttribute(sale[n], A.itemSize)); salen.push([h, o.material]);
  });
  for (const [h, m] of salen) { const q = new THREE.Mesh(h, m); q.userData.fijo = true; g.add(q); }
  raiz.add(g); g.updateMatrixWorld(true); return salen.length;
}

// ---- la calzada, libre. En el mapa las casas nuevas llevan su acera, sus macetas y sus pretiles; el circuito es más ancho que alguna calle.
// Los muros y fachadas que invaden se empujan enteros (lo hace pueblo.js con `empuja`); lo suelto que siga dentro (contenedores, mesas, árboles,
// bordillos, pretiles repetidos) se quita con `quita`. Cada malla se separa en piezas: las que comparten vértices.
const DENTRO = 3.45, ALTO = 4.4;
export function despejo(raiz, cerca, muro) {
  const mallas = new Map(), v = new THREE.Vector3();
  const piezas = (o) => {
    const g = (o.geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry), P = g.attributes.position, n = P.count / 3, X = new Float32Array(P.count * 3), D = new Float32Array(P.count); let hay = false;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); X[i * 3] = v.x; X[i * 3 + 1] = v.y; X[i * 3 + 2] = v.z; }
    for (let i = 0; i < P.count; i++) { D[i] = cerca(X[i * 3], -X[i * 3 + 2])[0]; if (D[i] < 16) hay = true; } if (!hay) return null;
    const padre = new Int32Array(n).map((_, i) => i), raizDe = (a) => { while (padre[a] !== a) a = padre[a] = padre[padre[a]]; return a; }, V = new Map();
    for (let t = 0; t < n; t++) { if (Math.min(D[t * 3], D[t * 3 + 1], D[t * 3 + 2]) > 30) continue; for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, c = Math.round(X[i] * 50) * 73856093 ^ Math.round(X[i + 1] * 50) * 19349663 ^ Math.round(X[i + 2] * 50) * 83492791, q = V.get(c); if (q === undefined) V.set(c, t); else padre[raizDe(t)] = raizDe(q); } }
    const C = new Map();
    for (let t = 0; t < n; t++) {
      if (Math.min(D[t * 3], D[t * 3 + 1], D[t * 3 + 2]) > 30) continue; const r = raizDe(t); let c = C.get(r); if (!c) C.set(r, (c = { t: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9, m: [], dm: 1e9 })); c.t.push(t); c.dm = Math.min(c.dm, D[t * 3], D[t * 3 + 1], D[t * 3 + 2]);
      for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3; c.x0 = Math.min(c.x0, X[i]); c.x1 = Math.max(c.x1, X[i]); c.y0 = Math.min(c.y0, X[i + 1]); c.y1 = Math.max(c.y1, X[i + 1]); c.z0 = Math.min(c.z0, X[i + 2]); c.z1 = Math.max(c.z1, X[i + 2]); }
      for (let k = 0; k < 3; k++) { const a = (t * 3 + k) * 3, b = (t * 3 + (k + 1) % 3) * 3, l = Math.hypot(X[b] - X[a], X[b + 2] - X[a + 2]); if (Math.min(D[t * 3 + k], D[t * 3 + (k + 1) % 3]) - l > DENTRO) continue; const m = Math.max(1, Math.ceil(l / 0.8)); for (let q = 0; q < m; q++) { const x = X[a] + (X[b] - X[a]) * q / m, y = X[a + 1] + (X[b + 1] - X[a + 1]) * q / m, z = X[a + 2] + (X[b + 2] - X[a + 2]) * q / m, w = cerca(x, -z); if (w[0] < 9) { const h = y - muro.h(w[3]); if (h > -0.35 && h < ALTO) c.m.push([x, z, h, w[0], w[3], w[4]]); } } }
    }
    const L = [...C.values()].filter((c) => c.m.length); for (const c of L) { c.largo = Math.hypot(c.x1 - c.x0, c.z1 - c.z0); c.alto = c.y1 - c.y0; c.cx = (c.x0 + c.x1) / 2; c.cz = (c.z0 + c.z1) / 2; const q = c.m.reduce((a, b) => (b[3] < a[3] ? b : a)); c.h0 = Math.min(...c.m.map((p) => p[2])); c.u = q[4]; c.lado = q[5]; c.sube = Math.max(...c.m.map((p) => p[2])); const cruza = c.largo > 2.6 && c.m.some((p) => p[3] < 0.6) && c.m.some((p) => p[5] !== c.lado); c.pared = !cruza && c.sube > 1.6 && (o.material.name === 'dibujo' || /^(casa|muro)-(?!liso|teja)/.test(o.material.name) ? c.largo > 1.2 && c.alto > 1.7 : c.largo > 2.6 && c.alto > 2.1 && c.h0 < 1.2); }
    return { L, todas: [...C.values()], n };
  };
  const de = (o) => { if (!mallas.has(o)) mallas.set(o, piezas(o)); return mallas.get(o); };
  return {
    empuja(o, mide) { if (!o.isMesh || !o.parent?.userData.modulo) return false; const Q = de(o); if (Q) for (const c of Q.L) if (c.pared) for (const p of c.m) if (p[3] < DENTRO) mide(p[0], p[1]); return true; },
    fachadas(NB, SUB) { // por tramo y lado, lo más que se acerca al eje una pared de verdad
      const A = [new Float32Array(NB).fill(99), new Float32Array(NB).fill(99)];
      for (const [, Q] of mallas) if (Q) for (const c of Q.L) if (c.pared) { const n1 = c.m.filter((p) => p[5] === 1).length, la = n1 * 2 > c.m.length ? 1 : 0; for (const p of c.m) { const s = p[5] === la ? p[3] : -p[3], b = Math.floor(p[4] * SUB) % NB; A[la][b] = Math.min(A[la][b], s); } }
      return A.map((L) => L.map((_, i) => { let m = 99; for (let k = -2; k <= 2; k++) m = Math.min(m, L[(i + k + NB) % NB]); return m; }));
    },
    quita(corre) {
      const palos = []; 
      for (const [o, Q] of mallas) { if (!Q) continue; for (const c of Q.L) { if (c.pared) continue; const d = Math.min(...c.m.map((p) => corre(p[0], p[1]))); if (c.h0 > 2.7 && c.largo < 3.5) continue; if (o.parent.userData.modulo === 'entrada' && c.dm < 2.6) { if (c.alto > 2 && c.largo < 1.8 && c.h0 < 1) { c.no = true; palos.push(c); continue; } if (c.alto < 0.6 && c.h0 > 1.4) { c.no = true; continue; } } /* el plátano y la albardilla que caen sobre el eje */ if (d < (c.alto < 1.2 && c.h0 < 0.25 ? 3.35 : 3.1) || (c.largo > 1.5 && c.sube < 1.6 && c.h0 < 0.5 && d < 4.4 && muro.hay(c.u, c.lado)) || (o.parent.userData.modulo === 'molino' && (c.t.length <= 12 || (c.t.length <= 40 && c.h0 > 0.25 && c.alto < 0.8 && c.largo < 4)) && c.sube < 1.5 && d < 4.95 && muro.hay(c.u, c.lado)) /* el pretil del mapa viene en paños sueltos de metro y medio: eran las dos caras huecas que asomaban por el muro del rally (Alberto, 23-12-2026) */) { c.no = true; if (c.alto > 2 && c.largo < 1.8 && d < 2.6) palos.push(c); } } }
      for (const [o, Q] of mallas) { if (!Q) continue; const fueraT = new Uint8Array(Q.n); let k = 0; for (const c of Q.todas) { if (!c.no && palos.length && c.t.length <= 100 && Math.hypot(c.x1 - c.x0, c.z1 - c.z0) < 5) { const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2; if (palos.some((p) => Math.hypot(x - p.cx, z - p.cz) < 3.6 && c.y0 > p.y0 - 0.5)) c.no = true; } if (REPETIDAS.some(([x, z, q]) => Math.hypot((c.x0 + c.x1) / 2 - x, (c.z0 + c.z1) / 2 - z) < q)) c.no = true; if (!c.no && !c.pared && c.dm < 2.6 && c.t.length <= 6 && c.y1 - c.y0 < 1 && c.cx === undefined && Math.hypot(c.x1 - c.x0, c.z1 - c.z0) < 1.6) c.no = true; /* hojas sobre el eje: al correr cada punta a su lado se estiraban */ if (c.no) for (const t of c.t) { fueraT[t] = 1; k++; } } // un tronco fuera se lleva sus hojas
        if (muro.n === 891 && o.parent.userData.modulo === 'arcos') { const P = o.geometry.attributes.position; for (let t = 0; t < Q.n; t++) if (!fueraT[t]) { let si = true; for (let q = 0; q < 3 && si; q++) { v.fromBufferAttribute(P, t * 3 + q).applyMatrix4(o.matrixWorld); si = enMurete(v.x, v.z) && v.y < muro.h(cerca(v.x, -v.z)[3]) + 1.35; } if (si) { fueraT[t] = 1; k++; } } }
        if (!k) continue; const g = new THREE.BufferGeometry(); for (const [nm, A] of Object.entries(o.geometry.attributes)) { const s = A.itemSize, B = new A.array.constructor((Q.n - k) * 3 * s); let w = 0; for (let t = 0; t < Q.n; t++) if (!fueraT[t]) { B.set(A.array.subarray(t * 3 * s, (t + 1) * 3 * s), w); w += 3 * s; } g.setAttribute(nm, new THREE.BufferAttribute(B, s, A.normalized)); } o.geometry = g; }
      mallas.clear();
    },
  };
}
const REPETIDAS = [[-84.4, 269.9, 2.4]]; // el panel de Boceguillas del molino: en el rally lo pone senales.js, más legible a toda velocidad
// el pretil de Sancho García abajo (arcos.js, PRETIL): en el rally lo levanta plataforma.js, de sillares y a la altura de la calzada
const MURETE = [[42.2, -60.3], [46.4, -63.6], [50, -67.4], [52.4, -72.2], [54.6, -78], [56.8, -85.4], [57.4, -89.4]].map(([x, y]) => [x + 54.362, 6.634 - y]);
function enMurete(x, z) { for (let i = 1; i < MURETE.length; i++) { const [ax, az] = MURETE[i - 1], [bx, bz] = MURETE[i], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < 1.0) return true; } return false; }
