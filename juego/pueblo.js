// Los edificios de la web (tejados del LiDAR, fachadas pintadas y casas modeladas a mano) metidos en el rally,
// solo alrededor del circuito. GENERADO a partir de tejados.js: si allí cambia el filtro de casas, repetirlo aquí.
import * as THREE from '../vendor/three.module.js';
import { LIGERO, CAIDA, Lista } from './ligero.js?v=2';
import { DIBUJADA, SIN_CAJA, preparaEconomia, construyeYa, crearRedibujado, cuadra, despejo, asientaPlacita, olvida } from './redibujado.js?v=5';

const LON0 = -3.74955, LAT0 = 41.29716; // mismo centro que pipeline/juego.py
const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
const aLocal = (ll) => [(ll[0] - LON0) * KX, (ll[1] - LAT0) * KZ]; // x este, y norte
const RADIO = LIGERO ? (CAIDA ? 45 : 60) : 110;   // metros a cada lado del circuito
const LIBRE = 3.3;   // nada a menos de esto del eje de la calzada
const TROZO = 80;    // lado de los trozos en que se funde la geometría, para no dibujar lo que no se ve

export async function crearPueblo({ scene, ground, pl, pintada = ground, CIR, NC, casas: simples, fino = 28, sin = [] }) {
  const json = async (u) => (await fetch(new URL(u, import.meta.url))).json();
  const [D, partes, todasFachadas] = await Promise.all([json('../data/tejados.json?v=6'), json('../data/parts.geojson'), json('../data/fachadas.json?v=13')]);
  D.casas.forEach((c, i) => { if (sin.some((rc) => c.id.startsWith(rc))) D.casas[i] = { ...c, t: [], c: [], m: [] }; }); // las que llegan modeladas aparte (violeta.js)
  for (let i = todasFachadas.length - 1; i >= 0; i--) if (sin.includes(todasFachadas[i].rc)) todasFachadas.splice(i, 1);
// La Panadería (Bajada San Esteban, 2): un solo faldón desde el alero de la calle, en vez de las dos piezas del LiDAR,
// que al subir el terreno asomaban como una torre
function panaderiaTejado() {
  const M = [-3.749689, 41.297151];
  const loc = (ll) => { const p = aLocal(ll), o = aLocal(M); return [p[0] - o[0], p[1] - o[1]]; };
  const F = [[-3.7497741, 41.2971243], M, [-3.749573, 41.297205]].map(loc);
  const B = [[-3.74981, 41.2972], [-3.7497, 41.297213], [-3.749594, 41.297221]].map(loc);
  const A = 7.8, C = 9.6, punto = (p, z) => [p[0], p[1], z];
  const vuelo = F.map((p) => [p[0] + 0.35, p[1] - 0.7]); // el alero asoma sobre la fachada
  const t = [[0, 1], [1, 2]].flatMap(([i, j]) => [punto(vuelo[i], A), punto(vuelo[j], A), punto(B[j], C), punto(vuelo[i], A), punto(B[j], C), punto(B[i], C)]).flat();
  const muro = (a, za, b, zb) => [...punto(a, za), ...punto(b, zb)];
  const paredes = [muro(F[0], A, F[1], A), muro(F[1], A, F[2], A), muro(F[2], A, B[2], C), muro(B[2], C, B[1], C), muro(B[1], C, B[0], C), muro(B[0], C, F[0], A)].flat();
  D.casas.forEach((c, i) => {
    if (c.id === '7322104VL3772S|part1') D.casas[i] = { id: c.id, lo: M[0], la: M[1], t, c: Array(t.length / 9).fill([96, 82, 80]).flat(), m: paredes };
    if (c.id === '7322104VL3772S|part2') D.casas[i] = { ...c, t: [], c: [], m: [] };
  });
}
panaderiaTejado();
// la iglesia de El Salvador va modelada aparte (iglesia.js): fuera sus cajas del LiDAR
D.casas.forEach((c, i) => { if (c.id.startsWith('7223701VL3772S')) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
D.casas.forEach((c, i) => { if (c.id.startsWith('7521304VL3772S')) D.casas[i] = { ...c, t: [], c: [], m: [] }; }); // San Bartolomé (bart.js)
// las casas junto a la escalinata (manzana.js)
D.casas.forEach((c, i) => { if (/^(752130[12]|752210[123]|742280[1-4]|7421501|742210[1-7]|742270[1-4]|742290[2-6]|7322604)VL3772S/.test(c.id) || /^7422108VL3772S\|part[12]$/.test(c.id) || c.id === '7521303VL3772S|part1' || /^7522812VL3772S\|part[145]$/.test(c.id)) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
// y lo mismo la Virgen de la Peña (pena.js)
D.casas.forEach((c, i) => { if (c.id.startsWith('7227501VL3772N')) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
// y las calles redibujadas (redibujado.js); las que no tienen cubierta en el LiDAR se apuntan vacías, en el centro de su planta
D.casas.forEach((c, i) => { if (DIBUJADA(c.id)) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
for (const id of SIN_CAJA) { const g = partes.features.find((p) => p.properties.rc + '|' + p.properties.pid === id)?.geometry.coordinates[0]; if (g) D.casas.push({ id, lo: g.reduce((t, v) => t + v[0], 0) / g.length, la: g.reduce((t, v) => t + v[1], 0) / g.length, t: [], c: [], m: [] }); }
const TEJA_ANCHO = 0.22, TEJA_LARGO = 0.36; // metros que se ven de cada pieza
function texturaTeja() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d');
  let n = 5; const azar = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 32, y = j * 32, k = Math.round(azar() * 34 - 17); // cada teja, con su tono
    const gris = (v) => 'rgb(' + [v + k, v + k, v + k].map((q) => Math.max(0, Math.min(255, q))).join() + ')';
    const hondo = g.createLinearGradient(x, 0, x + 32, 0); // canal: bordes altos y claros, fondo en sombra
    [[0, 120], [0.09, 255], [0.3, 215], [0.55, 172], [0.8, 212], [0.92, 250], [1, 120]].forEach(([t, v]) => hondo.addColorStop(t, gris(v)));
    g.fillStyle = hondo; g.fillRect(x, y, 32, 32);
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x + 2, y, 28, 5); // sombra de la teja de arriba
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 28, 28, 3); // canto de esta teja
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

  // distancia al eje del circuito (x este, y norte) y punto del eje más cercano
  const eje = []; for (let i = 0; i < NC; i++) eje.push([CIR[i * 2], -CIR[i * 2 + 1]]);
  const todos = eje.map((_, i) => i), casillas = new Map(), cerca = (x, y) => {
    const kc = Math.floor(x / 16) * 8192 + Math.floor(y / 16); let L = casillas.get(kc);
    if (!L) { const cx = (Math.floor(x / 16) + 0.5) * 16, cy = (Math.floor(y / 16) + 0.5) * 16; L = todos.filter((i) => { const a = eje[i], b = eje[(i + 1) % NC], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((cx - a[0]) * ex + (cy - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(cx - a[0] - ex * t, cy - a[1] - ey * t) < 40; }); casillas.set(kc, L); } // los tramos a menos de 28 m de cualquier punto de la casilla
    let r = busca(L, x, y); if (r[0] > 28) r = busca(todos, x, y); return r;
  };
  const busca = (L, x, y) => {
    let d = 1e9, px = 0, py = 0, u = 0, la = 1;
    for (const i of L) {
      const a = eje[i], b = eje[(i + 1) % NC], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / l)), qx = a[0] + ex * t, qy = a[1] + ey * t, q = Math.hypot(x - qx, y - qy);
      if (q < d) { d = q; px = qx; py = qy; u = i + t; la = ex * (y - a[1]) - ey * (x - a[0]) > 0 ? 0 : 1; }
    }
    return [d, px, py, u, la]; // también en qué punto del recorrido y a qué lado
  };
  const alLado = (ll) => cerca(...aLocal(ll))[0] < RADIO;
  const suelo = (ll) => { const p = aLocal(ll); return ground(p[0], -p[1]); };
  // los módulos esperan el mapa de la web: se les da uno de mentira con el relieve del juego
  const map = { getTerrain: () => true, queryTerrainElevation: suelo, on() {}, triggerRepaint() {}, isMoving: () => false, getCanvas: () => ({ addEventListener() {} }) };
  preparaEconomia(fino, LIGERO, CAIDA);

  const raiz = new THREE.Group();
  const teja = texturaTeja();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, map: teja });
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'if (vMapUv.x > -500.0) diffuseColor.rgb *= texture2D(map, vMapUv).rgb * 1.45;'); };
  const col = new THREE.Color(), PIEDRA = ['#cfb894', '#c3a883', '#d8c4a2', '#bfa581'];

  // ---- qué cajas sencillas del juego sobran: las que caen dentro de una casa que ya está dibujada
  const hechas = new Set(D.casas.filter((c) => alLado([c.lo, c.la])).map((c) => c.id));
  const huellas = partes.features.filter((p) => hechas.has(p.properties.rc + '|' + p.properties.pid)).map((p) => p.geometry.coordinates[0].map(aLocal));
  const dentro = (x, y, g) => { let si = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > y) !== (g[j][1] > y) && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) si = !si; return si; };
  const sustituidos = new Set();
  simples.forEach((b, bi) => {
    let x = 0, y = 0, n = 0; for (let i = 1; i < b.length; i += 2) { x += b[i]; y -= b[i + 1]; n++; }
    x /= n; y /= n;
    let si = huellas.some((g) => dentro(x, y, g));
    for (let i = 1; !si && i < b.length; i += 2) { const px = b[i] + (x - b[i]) * 0.3, py = -b[i + 1] + (y + b[i + 1]) * 0.3; si = huellas.some((g) => dentro(px, py, g)); }
    if (si) sustituidos.add(bi);
  });
  // las cajas del borde del circuito que nadie más dibuja (sin dato del LiDAR) pasan a casas con cubierta a dos aguas sobre su planta real
  const sueltas = []; simples.forEach((b, bi) => {
    if (sustituidos.has(bi)) return; const P = []; for (let i = 1; i < b.length; i += 2) P.push([b[i], -b[i + 1]]); if (P.length > 1 && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 0.05) P.pop(); if (P.length < 3) return;
    const cx = P.reduce((t, p) => t + p[0], 0) / P.length, cy = P.reduce((t, p) => t + p[1], 0) / P.length; if (cerca(cx, cy)[0] > RADIO) return;
    let hi = -1e9, L = 0, ax = 1, ay = 0; P.forEach((p, i) => { hi = Math.max(hi, ground(p[0], -p[1])); const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L) { L = l; ax = (q[0] - p[0]) / l; ay = (q[1] - p[1]) / l; } });
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of P) { const a = p[0] * ax + p[1] * ay, q = -p[0] * ay + p[1] * ax; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, q); b1 = Math.max(b1, q); } if (a1 - a0 < b1 - b0) { [ax, ay] = [-ay, ax]; [b0, b1] = [-a1, -a0]; }
    const m = (b0 + b1) / 2, semi = (b1 - b0) / 2, inc = Math.min(0.34, 3.2 / semi), z0 = ground(cx, -cy), lado = (p) => -p[0] * ay + p[1] * ax - m, sube = (p) => [p[0] - cx, p[1] - cy, hi + b[0] - z0 + (semi - Math.abs(lado(p))) * inc], t = [], mu = [];
    for (const k of [1, -1]) { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = lado(p) * k, v = lado(q) * k; if (u >= 0) Q.push(p); if (u * v < 0) { const f = u / (u - v); Q.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } }); if (Q.length < 3) continue; const v2 = Q.map((q) => new THREE.Vector2(...q)); for (const f of THREE.ShapeUtils.triangulateShape(v2, [])) t.push(...f.flatMap((n) => sube(Q[n]))); }
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = lado(p), v = lado(q), pts = [p]; if (u * v < 0) { const f = u / (u - v); pts.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } pts.push(q); for (let n = 1; n < pts.length; n++) mu.push(...sube(pts[n - 1]), ...sube(pts[n])); });
    const rc = partes.features.find((f) => dentro(cx, cy, f.geometry.coordinates[0].map(aLocal)))?.properties.rc || 'suelta' + bi; sueltas.push({ id: rc + '|s' + bi, lo: LON0 + cx / KX, la: LAT0 + cy / KZ, t, m: mu, c: Array(t.length / 3).fill(108) }); sustituidos.add(bi);
  }); console.log('cajas hechas casa', sueltas.length);

  // ---- tejados y paredes: casas.js levanta aleros, huecos y remates sobre las cubiertas del LiDAR
  const conLidar = new Set(D.casas.map((c) => c.id.split('|')[0])), soloCaja = new Set(sueltas.map((c) => c.id.split('|')[0]).filter((q) => !conLidar.has(q))), vale = (f) => alLado(f.A) && !soloCaja.has(f.rc); // sin LiDAR, la fachada dibujada queda enterrada en la pared: esas llevan huecos propios
  const { crearCasas } = await import('./casas.js?v=4');
  const lista = [...D.casas.filter((c) => alLado([c.lo, c.la])), ...sueltas], obra = crearCasas({ casas: lista, suelo, ground, cerca, fachadas: todasFachadas.filter(vale), partes: partes.features, aLocal, fino });
  obra.grupo.userData.fino = true; Object.assign(raiz.userData, { templa: obra.templa, trama: obra.trama }); raiz.add(obra.grupo); console.log('casas del trazado', JSON.stringify(obra.cifras));

  // ---- fachadas pintadas
  const { crearFachadas } = await import('../fachadas.js?v=42');
  const fachadas = todasFachadas.filter(vale);
  const muros = new Map(fachadas.map((f) => [f.rc, []])), conTejado = new Set(D.casas.map((c) => c.id));
  for (const c of sueltas) { const q = muros.get(c.id.split('|')[0]), o = aLocal([c.lo, c.la]); if (q) for (let i = 0; i < c.m.length; i += 6) q.push({ a: [c.m[i] + o[0], c.m[i + 1] + o[1]], b: [c.m[i + 3] + o[0], c.m[i + 4] + o[1]], za: c.m[i + 2] - 0.34, zb: c.m[i + 5] - 0.34, ref: [c.lo, c.la] }); }
  for (const c of D.casas) {
    const lista = muros.get(c.id.split('|')[0]); if (!lista) continue;
    const o = aLocal([c.lo, c.la]);
    for (let i = 0; i < c.m.length; i += 6) lista.push({ a: [c.m[i] + o[0], c.m[i + 1] + o[1]], b: [c.m[i + 3] + o[0], c.m[i + 4] + o[1]], za: c.m[i + 2] - 0.34, zb: c.m[i + 5] - 0.34, ref: [c.lo, c.la] }); // la fachada acaba bajo el alero
  }
  for (const p of partes.features) {
    const q = p.properties, lista = muros.get(q.rc); if (!lista || conTejado.has(q.rc + '|' + q.pid)) continue;
    const g = p.geometry.coordinates[0], ref = [g.reduce((t, v) => t + v[0], 0) / g.length, g.reduce((t, v) => t + v[1], 0) / g.length];
    for (let i = 1; i < g.length; i++) lista.push({ a: aLocal(g[i - 1]), b: aLocal(g[i]), za: q.hp, zb: q.hp, ref });
  }
  const plaza = crearFachadas(THREE, fachadas, aLocal, () => {}, muros);
  plaza.asentar(suelo);
  plaza.grupo.userData.fino = true; raiz.add(plaza.grupo);

  // ---- casas modeladas a mano
  const { crearIglesia } = await import('../iglesia.js?v=5'); crearIglesia(raiz, aLocal, map, teja.clone());
  const { crearBart } = await import('../bart.js?v=5'); crearBart(raiz, aLocal, map, teja.clone());
  const { crearManzana } = await import('../manzana.js?v=18'); crearManzana(raiz, aLocal, map, teja.clone()); construyeYa(); cuadra(raiz.children[raiz.children.length - 1], aLocal);
  const { crearPena } = await import('../pena.js?v=4'); crearPena(raiz, aLocal, map, teja.clone());

  const nuevas = await crearRedibujado({ raiz, aLocal, map, teja, ground, pintada, cerca, fino, ligero: LIGERO, villa: pl.villa, sin }); console.log('calles redibujadas', JSON.stringify(nuevas.cifras));

  const muro = { n: NC, h: (u) => { const i = Math.floor(u) % NC, t = u - Math.floor(u); return pl.H[i] + (pl.H[(i + 1) % NC] - pl.H[i]) * t; }, hay: (u, la) => pl.muro(Math.floor(u) % NC, la ? 1 : -1) };
  const stats = fundir(raiz, scene, cerca, NC, eje, muro, pl.enGrava); for (const m of nuevas.suelos) { scene.add(m); stats.objetos.push(m); }
  const pav = new Set(), CP = 0.5; for (const m of nuevas.suelos) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map((k) => [P.getX(i + k), P.getZ(i + k)]), n = Math.ceil(Math.max(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1])) / 0.4) || 1; for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) pav.add(Math.floor((q[0][0] + (q[1][0] - q[0][0]) * a / n + (q[2][0] - q[0][0]) * b / n) / CP) * 100003 + Math.floor((q[0][1] + (q[1][1] - q[0][1]) * a / n + (q[2][1] - q[0][1]) * b / n) / CP)); } }
  const pavimento = (x, z, mar = 0) => { for (const [a, b] of mar ? [[0, 0], [mar, 0], [-mar, 0], [0, mar], [0, -mar]] : [[0, 0]]) if (pav.has(Math.floor((x + a) / CP) * 100003 + Math.floor((z + b) / CP))) return true; return false; };
  { const sobra = [], nada = new THREE.BufferGeometry(); raiz.traverse((o) => sobra.push(o)); for (const o of sobra) { if (o.isMesh) { o.geometry.dispose(); o.geometry = nada; } o.children.length = 0; } olvida(); nuevas.grupos.length = 0; D.casas = partes.features = null; todasFachadas.length = 0; } // las piezas sueltas ya están fundidas: que no sigan ocupando memoria

  const { objetos, ...cifras } = stats;
  return { sustituidos, objetos, pavimento, stats: cifras };
}

// Junta todo en pocas mallas (una por material y trozo) y aparta de la calzada lo que se meta en ella
function fundir(raiz, scene, cerca, NC, eje, muro, quita = () => false) {
  raiz.rotation.x = -Math.PI / 2; // (x este, y norte, z arriba) -> (x, altura, sur)
  raiz.updateMatrixWorld(true);
  const lotes = new Map(), v = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), memo = new Map();
  const hueca = new THREE.BufferGeometry(); let movidos = 0, triangulos = 0; const objetos = [];
  const clave = (m) => [m.name, m.type, m.color?.getHex(), m.map?.uuid, m.side, m.transparent, m.opacity, m.alphaTest, m.vertexColors, m.flatShading, m.emissive?.getHex(), m.onBeforeCompile.toString().length].join('|');
  // los colores lisos van todos con un mismo material (el color, en los vértices): muchas menos llamadas de dibujo
  const liso = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const lisoF = liso.clone(); lisoF.flatShading = false; lisoF.name = 'casa-liso'; // carpintería, piedra labrada y hierro de casas y fachadas: sin foto de piedra encima
  const muroF = {}, esLiso = (m) => m.isMeshLambertMaterial && !m.map && !m.transparent && !m.alphaTest && !m.vertexColors && !m.emissive.getHex();
  // Lo que se mete en la calzada se aparta en bloque: primero se mide cuánto invade cada tramo y lado; luego la fachada entera, con sus
  // balcones y puertas, se corre esa distancia (y menos cuanto más atrás). Vértice a vértice se aplastaban contra la pared.
  const FONDO = 9, SUB = 4, NB = NC * SUB, cel = new Map(), lejos = (x, y) => { const a = Math.floor(x / 6), b = Math.floor(y / 6), k = a + ',' + b; let v = cel.get(k); if (v === undefined) cel.set(k, (v = cerca(a * 6 + 3, b * 6 + 3)[0] > LIBRE + FONDO + 4.4)); return v; };
  const dato = (x, z) => { const k = Math.round(x * 10) + ',' + Math.round(z * 10); let c = memo.get(k); if (!c) memo.set(k, (c = lejos(x, -z) ? [99, 0, 0, 0, 0] : cerca(x, -z))); return c; };
  let inv = [new Float32Array(NB), new Float32Array(NB)]; const mide = (x, z) => { const [d, , , u, la] = dato(x, z); if (d < LIBRE) { const b = Math.floor(u * SUB) % NB; inv[la][b] = Math.max(inv[la][b], LIBRE - d); } };
  if (NC === 891) asientaPlacita(raiz, cerca, eje, aLocal, muro.h, (u, s) => { const b = Math.floor(u * SUB) % NB; inv[0][b] = Math.max(inv[0][b], LIBRE - s); });
  const N = despejo(raiz, cerca, muro);
  raiz.traverse((o) => {
    if (N.empuja(o, mide)) return; if (!o.isMesh || !o.visible || Array.isArray(o.material) || /^casa-(liso|teja)/.test(o.material.name) || (o.parent?.userData.fino && !/^(casa|muro)-/.test(o.material.name))) return; // aleros, rejas y balcones sí pueden volar
    const g = o.geometry, P = g.attributes.position, X = g.index, n = X ? X.count : P.count, t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i += 3) { t.forEach((q, k) => q.fromBufferAttribute(P, X ? X.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); if (Math.min(...t.map((q) => dato(q.x, q.z)[0])) > LIBRE + 12) continue; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], m = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.2)); for (let q = 0; q < m; q++) mide(a.x + (b.x - a.x) * q / m, a.z + (b.z - a.z) * q / m); } }
  });
  let largo = 0; eje.forEach((p, i) => { const q = eje[(i + 1) % NC]; largo += Math.hypot(q[0] - p[0], q[1] - p[1]); }); const ven = Math.ceil(6 / (largo / NB));
  inv = inv.map((A) => { const M = A.map((_, i) => { let m = 0; for (let k = -ven; k <= ven; k++) m = Math.max(m, A[(i + k + NB) % NB]); return m; }); return M.map((_, i) => { let t = 0; for (let k = -ven; k <= ven; k++) t += M[(i + k + NB) % NB]; return t / (2 * ven + 1); }); });
  const emp = (la, u) => { const f = u * SUB, a = Math.floor(f); return inv[la][a % NB] * (1 - f + a) + inv[la][(a + 1) % NB] * (f - a); };
  // un balcón que pasa del eje de la calle sigue siendo de su fachada: se corre con ella, no hacia la acera de enfrente
  const ajeno = (d, I, J) => d < LIBRE && J > 0.01 && Math.abs(LIBRE - J + d) < Math.abs(d - LIBRE + I);
  const corre = (x, z) => { const [d, , , u, la] = dato(x, z); if (d > LIBRE + FONDO) return d; const I = emp(la, u), J = emp(1 - la, u); if (ajeno(d, I, J)) return J - d; return d + I * (1 - Math.max(0, Math.min(1, (d - LIBRE - 1.5) / (FONDO - 1.5)))); };
  // línea de fachada de verdad (distancia con signo al eje) en el casco: nada de lo que cuelga pasa de 0,4 m por delante (Alberto, 23-12-2026)
  const caraD = NC === 891 ? N.fachadas(NB, SUB) : null, VUELO = 0.4; let hoja = false; // las plantas no se tocan
  const firmeD = caraD && caraD.map((L) => L.map((_, i) => { let q = 5; for (let k = 0; k < 5; k++) if (L[(i + k) % NB] > 9 || L[(i - k + NB) % NB] > 9) { q = k; break; } return Math.min(1, q / 4); })); // y donde acaba la pared, el límite entra poco a poco
  N.quita(corre);
  const aparta = (p) => {
    const cu = dato(p.x, p.z); if (cu[0] > LIBRE + FONDO + 0.2) return; let d = 1e9, qx = 0, qy = 0, u = 0; const la = cu[4], X = p.x, Y = -p.z, n0 = Math.floor(cu[3] - 1e-6); // el tramo sale de la tabla; la distancia se afina aquí, que una reja no admite saltos de centímetros
    for (let n = n0 - 1; n <= n0 + 1; n++) { const i = (n + NC) % NC, a = eje[i], b = eje[(i + 1) % NC], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((X - a[0]) * ex + (Y - a[1]) * ey) / (ex * ex + ey * ey || 1))), x = a[0] + ex * t, y = a[1] + ey * t, q = Math.hypot(X - x, Y - y); if (q < d) { d = q; qx = x; qy = y; u = i + t; } }
    if (d > LIBRE + FONDO) return; const I0 = emp(la, u), J0 = emp(1 - la, u), otro = ajeno(d, I0, J0), casa = otro ? 1 - la : la, I = otro ? J0 : I0; let s = otro ? -d : d;
    if (caraD && !hoja && u > 600 && u < 790 && p.y - muro.h(u) > 1.9) { const W = caraD[casa][Math.floor(u * SUB) % NB], sale = W - s; if (W < 9 && sale > 0.3 && sale < 2.5) s += (W - 0.3 - (VUELO - 0.3) * (1 - Math.exp((0.3 - sale) / 0.4)) - s) * firmeD[casa][Math.floor(u * SUB) % NB]; }
    const e = Math.max(0, Math.min(1, (s - LIBRE - 1.5) / (FONDO - 1.5))), m = s + I * (1 - e); if (Math.abs(m - (otro ? -d : d)) < 0.01) return;
    let dx = p.x - qx, dz = p.z + qy, l = otro || d < 0.3 ? 0 : d; if (!l) { const i = Math.floor(u) % NC, a = eje[i], b = eje[(i + 1) % NC], g = casa ? 1 : -1; dx = (b[1] - a[1]) * g; dz = (b[0] - a[0]) * g; l = Math.hypot(dx, dz) || 1; } // sobre el eje no hay dirección que valga: la de la normal
    p.x = qx + dx / l * m; p.z = -qy + dz / l * m; movidos++;
  };
  const PASO = 1.3, empujada = (T) => { for (let a = 0; a < 3; a++) for (const f of [0, 0.25, 0.5, 0.75]) { const p = T[a], q = T[(a + 1) % 3], [d, , , u, la] = dato(p.x + (q.x - p.x) * f, p.z + (q.z - p.z) * f); if (d < LIBRE + FONDO && u > 600 && u < 790 && (emp(la, u) > 0.04 || (d < LIBRE && emp(1 - la, u) > 0.04))) return true; } return false; };
  raiz.traverse((o) => {
    if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = src.attributes.position, U = src.attributes.uv, C = src.attributes.color, plano = esLiso(o.material), tono = o.material.color, fin = o.parent?.userData.fino, mu = fin && /^muro-(\w+)(#[0-9a-f]{6})$/i.exec(o.material.name), nm = mu ? 'casa-' + (/siller|mampost/.test(mu[1]) ? 'piedra' : 'revoco') : '', cm = mu && new THREE.Color(raiz.userData.templa(mu[2])), suel = fin && !plano && !o.material.map && o.material.vertexColors && !/^casa-/.test(o.material.name), material = suel ? lisoF : mu ? muroF[nm] || (muroF[nm] = raiz.userData.trama(lisoF.clone(), nm.slice(5))) : plano ? (fin ? lisoF : liso) : o.material, mk = suel ? 'casa-liso' : mu ? nm : plano ? (fin ? 'casa-liso' : 'liso') : /^casa-/.test(o.material.name) ? o.material.name : clave(o.material);
    for (let i = 0; i < P.count; i += 3) {
      const tri = [0, 1, 2].map((k) => v.fromBufferAttribute(P, i + k).applyMatrix4(o.matrixWorld).clone());
      // tiras de menos de 7 cm (cantos de marcos, junquillos, barrotes): van aparte para no dibujarlas de lejos, donde no llegan a un punto de pantalla
      const e1 = v1.subVectors(tri[1], tri[0]), e2 = v2.subVectors(tri[2], tri[0]), lm = Math.max(e1.length(), e2.length(), tri[1].distanceTo(tri[2])), fina = mk === 'casa-liso', mini = !fina || e1.cross(e2).length() / (lm || 1) >= 0.07 ? 0 : lm < 0.15 ? 40 : 85; if (LIGERO && (mini === 40 || (o.parent?.userData.modulo && fina && ((mini && lm < 0.6) || lm < 0.22 || (lm < 1 && dato(tri[0].x, tri[0].z)[0] > 24))))) continue; const tz = fina ? TROZO / 2 : TROZO; // mini: metros hasta los que se dibuja (0: siempre)
      const k = mk + (mini ? '#' + mini + '#' : '#') + Math.floor(tri[0].x / tz) + ',' + Math.floor(tri[0].z / tz);
      let l = lotes.get(k); if (!l) lotes.set(k, (l = { m: material, p: new Lista(), u: new Lista(), c: new Lista(), mini }));
      if (caraD) { const q = plano ? tono : null, cr = q ? q.r : C ? C.getX(i) : 1, cg = q ? q.g : C ? C.getY(i) : 1; hoja = cg > cr * 1.08; }
      if (quita((tri[0].x + tri[1].x + tri[2].x) / 3, (tri[0].z + tri[1].z + tri[2].z) / 3)) continue; // el aparcamiento de grava, despejado
      const trozos = [tri.map((p, j) => [p.x, p.y, p.z, U ? U.getX(i + j) : 0, U ? U.getY(i + j) : 0, C ? C.getX(i + j) : 1, C ? C.getY(i + j) : 1, C ? C.getZ(i + j) : 1])];
      // donde la casa se corre, los paños largos se parten: así la pared se mueve igual que sus balcones y sus huecos, que si no quedaban enterrados
      const parte = caraD && lm > PASO && empujada(tri);
      while (trozos.length) {
        const T = trozos.pop();
        if (parte) { let k = 0, m = 0; for (let q = 0; q < 3; q++) { const a = T[q], b = T[(q + 1) % 3], h = Math.hypot(a[0] - b[0], a[2] - b[2]); if (h > m) { m = h; k = q; } } if (m > PASO) { const a = T[k], b = T[(k + 1) % 3], c = T[(k + 2) % 3], w = a.map((x, q) => (x + b[q]) / 2); trozos.push([a, w, c], [w, b, c]); continue; } }
        for (const q of T) {
          v.set(q[0], q[1], q[2]); if (!o.userData.fijo) aparta(v); l.p.push(v.x, v.y, v.z);
          if (mu) { l.u.push(4, q[4] * 4 - 2); l.c.push(cm.r, cm.g, cm.b); continue; }
          l.u.push(q[3], q[4]); if (plano) l.c.push(tono.r, tono.g, tono.b); else if (o.material.vertexColors) l.c.push(q[5], q[6], q[7]);
        }
        triangulos++;
      }
    }
    if (o.parent?.userData.modulo) { o.geometry.dispose(); o.geometry = hueca; } // ya copiada: se va soltando para que el pico de memoria sea menor
  });
  for (const l of lotes.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(l.p.sale(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(l.u.sale(), 2));
    if (l.c.length) g.setAttribute('color', new THREE.BufferAttribute(l.c.sale(), 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, l.m); m.castShadow = !l.mini; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); objetos.push(m); if (l.mini) { g.computeBoundingSphere(); m.userData.mini = g.boundingSphere; m.userData.hasta = l.mini; }
  }
  return { mallas: lotes.size, triangulos, movidos, objetos };
}
