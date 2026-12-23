// PRUEBA (solo local): tejados reales de las casas de la villa de Sepúlveda (LiDAR PNOA 2025 © IGN, CC BY 4.0).
import * as THREE from './vendor/three.module.js';

// con el rally abierto encima, el mapa no repasa nada: daba un tirón cada 8 s
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
const CENTRO = [-3.74853, 41.29729];
// avisa al círculo de carga y deja un respiro para que se repinte antes del siguiente paso
const carga = (p, sig) => { window.__carga?.(p, sig); return new Promise((ok) => setTimeout(ok, 60)); };
await carga(8, 20);
const D = await (await fetch('data/tejados.json?v=6')).json();
await carga(22, 34);
// La Panadería (Bajada San Esteban, 2): un solo faldón desde el alero de la calle, en vez de las dos piezas del LiDAR,
// que al subir el terreno asomaban como una torre
function panaderiaTejado() {
  const M = [-3.749689, 41.297151], m = maplibregl.MercatorCoordinate.fromLngLat(M, 0), k = m.meterInMercatorCoordinateUnits();
  const loc = (ll) => { const q = maplibregl.MercatorCoordinate.fromLngLat(ll, 0); return [(q.x - m.x) / k, -(q.y - m.y) / k]; };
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
// el lateral de la plaza del Trigo (trigo.js) y la casa de los Fueros (fueros.js) y el aparcamiento (aparcamiento.js)
D.casas.forEach((c, i) => { if ((/^(732270[123]|7322102|7221401|7222102|7121903|7321308)VL3772S/.test(c.id) || c.id === '7222103VL3772S|part1' || c.id === '7121814VL3772S|part3' || c.id === '7421401VL3772S|part2')) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
// trozo del nº 25 de la plaza sin cubierta en el LiDAR: sin apuntarlo aquí, su caja asomaba como una torre
D.casas.push({ id: '7422101VL3772S|part1', lo: -3.7489618, la: 41.2971514, t: [], c: [], m: [] });
// y las dos casas bajas de los Fueros (entrada.js), que tampoco tienen cubierta en el LiDAR
for (const [id, x, y] of [['7121204VL3772S|part1', -294.9, -76.2], ['7121205VL3772S|part1', -289.6, -71.9]]) D.casas.push({ id, lo: -3.7489 + x / 83640, la: 41.2971 + y / 111319, t: [], c: [], m: [] });
// y lo mismo la Virgen de la Peña (pena.js)
D.casas.forEach((c, i) => { if (c.id.startsWith('7227501VL3772N')) D.casas[i] = { ...c, t: [], c: [], m: [] }; });
const listo = () => new Promise((ok) => { const t = () => (window.map && window.map.getLayer && window.map.getLayer('bld') ? ok(window.map) : setTimeout(t, 300)); t(); });
const map = await listo();
await carga(36, 48);

const origen = maplibregl.MercatorCoordinate.fromLngLat(CENTRO, 0), s = origen.meterInMercatorCoordinateUnits();
const modelo = new THREE.Matrix4().makeTranslation(origen.x, origen.y, 0).scale(new THREE.Vector3(s, -s, s));
const escena = new THREE.Scene(), camara = new THREE.Camera();
const cielo = new THREE.HemisphereLight(0xffffff, 0xa89880, 2.4); cielo.position.set(0, 0, 1); escena.add(cielo);
const sol = new THREE.DirectionalLight(0xfff2dc, 1.5); sol.position.set(-0.5, -0.6, 0.62); escena.add(sol);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
// teja segoviana: solo canales, boca arriba y una al lado de otra (sin cobijas encima)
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
mat.map = texturaTeja();
const hayTeja = { value: 1 };
// las paredes van en la misma malla: se marcan con u = -1000 y no llevan teja
mat.onBeforeCompile = (sh) => {
  sh.uniforms.hayTeja = hayTeja;
  sh.fragmentShader = 'uniform float hayTeja;\n' + sh.fragmentShader.replace('#include <map_fragment>',
    'if (vMapUv.x > -500.0) diffuseColor.rgb *= mix(vec3(1.0), texture2D(map, vMapUv).rgb * 1.45, hayTeja);');
};
const col = new THREE.Color(), PIEDRA = ['#cfb894', '#c3a883', '#d8c4a2', '#bfa581'];

function malla(pos, colores) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  return new THREE.Mesh(g, mat);
}
// todas las casas van en una sola malla (una llamada de dibujo); cada una recuerda su tramo para asentarla en el terreno
const pos = [], colores = [], uvs = [], casas = [];
D.casas.forEach((c, n) => {
  const q = maplibregl.MercatorCoordinate.fromLngLat([c.lo, c.la], 0);
  const dx = (q.x - origen.x) / s, dy = -(q.y - origen.y) / s, ini = pos.length / 3;
  const punto = (x, y, z, u = -1000, v = 0) => { pos.push(x + dx, y + dy, z); colores.push(col.r, col.g, col.b); uvs.push(u, v); };
  for (let i = 0; i < c.t.length; i += 9) {
    // el color del vuelo sale apagado: se sube la luz (x1,35) y la saturación (x1,25), sin cambiar el tono
    const rgb = c.c.slice(i / 3, i / 3 + 3), g0 = (rgb[0] + rgb[1] + rgb[2]) / 3;
    const [cr, cg, cb] = rgb.map((v) => Math.min(1, Math.max(0, (g0 + (v - g0) * 1.25) * 1.35 / 255)));
    col.setRGB(cr, cg, cb, THREE.SRGBColorSpace);
    // las canales bajan por la línea de máxima pendiente de cada faldón
    const t = c.t.slice(i, i + 9), e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], f = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0];
    const signo = nz < 0 ? -1 : 1, largo = Math.hypot(nx, ny, nz) || 1; nx *= signo / largo; ny *= signo / largo; nz *= signo / largo;
    const h = Math.hypot(nx, ny), bx = h > 0.02 ? nx / h : 0, by = h > 0.02 ? ny / h : -1;
    for (let k = 0; k < 9; k += 3) {
      const x = t[k] + dx, y = t[k + 1] + dy;
      if (nz < 0.35) punto(t[k], t[k + 1], t[k + 2]); // casi vertical: no es faldón
      else punto(t[k], t[k + 1], t[k + 2], (x * -by + y * bx) / (4 * TEJA_ANCHO), (x * bx + y * by) / nz / (4 * TEJA_LARGO));
    }
  }
  col.set(PIEDRA[n % PIEDRA.length]);
  for (let i = 0; i < c.m.length; i += 6) {
    const [ax, ay, az, bx, by, bz] = c.m.slice(i, i + 6);
    punto(ax, ay, -2.5); punto(bx, by, -2.5); punto(bx, by, bz); punto(ax, ay, -2.5); punto(bx, by, bz); punto(ax, ay, az);
  }
  casas.push({ c, ini, fin: pos.length / 3, z: 0, rc: c.id.split('|')[0], pid: c.id.split('|')[1] });
});
const obra = malla(pos, colores); obra.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); obra.frustumCulled = false; escena.add(obra);
function asentar() {
  const P = obra.geometry.attributes.position; let cambia = false;
  for (const h of casas) {
    // en las pedanías lejanas el relieve aún no ha bajado (devuelve null): se deja la altura que tenía
    const q = map.getTerrain() ? map.queryTerrainElevation([h.c.lo, h.c.la]) : 0, z = q == null ? h.z : q;
    if (Math.abs(z - h.z) < 0.05) continue;
    for (let i = h.ini; i < h.fin; i++) P.array[i * 3 + 2] += z - h.z;
    h.z = z; cambia = true;
  }
  if (cambia) { P.needsUpdate = true; obra.geometry.boundingSphere = null; map.triggerRepaint(); }
}
// el árbol de Navidad repinta sin parar y 'idle' casi no salta: se repasa también cada 2 s
map.on('idle', asentar); map.on('terrain', asentar); setInterval(() => { if (!map.isMoving() && !jugando()) asentar(); }, 8000);

await carga(50, 60);

// fachadas pintadas de la plaza
const { crearFachadas } = await import('./fachadas.js?v=42');
const aLocal = (ll) => { const q = maplibregl.MercatorCoordinate.fromLngLat(ll, 0); return [(q.x - origen.x) / s, -(q.y - origen.y) / s]; };
const fachadas = await (await fetch('data/fachadas.json?v=13')).json();
// paredes reales de las casas con fachada pintada, para recortar la pintura a ellas
const muros = new Map(fachadas.map((f) => [f.rc, []])), conTejado = new Set(D.casas.map((c) => c.id));
for (const c of D.casas) {
  const lista = muros.get(c.id.split('|')[0]); if (!lista) continue;
  const o = aLocal([c.lo, c.la]);
  for (let i = 0; i < c.m.length; i += 6) lista.push({ a: [c.m[i] + o[0], c.m[i + 1] + o[1]], b: [c.m[i + 3] + o[0], c.m[i + 4] + o[1]], za: c.m[i + 2], zb: c.m[i + 5], ref: [c.lo, c.la] });
}
for (const p of (await (await fetch('data/parts.geojson')).json()).features) {
  const q = p.properties, lista = muros.get(q.rc); if (!lista || conTejado.has(q.rc + '|' + q.pid)) continue;
  const g = p.geometry.coordinates[0], ref = [g.reduce((t, v) => t + v[0], 0) / g.length, g.reduce((t, v) => t + v[1], 0) / g.length];
  for (let i = 1; i < g.length; i++) lista.push({ a: aLocal(g[i - 1]), b: aLocal(g[i]), za: q.hp, zb: q.hp, ref });
}
await carga(62, 70);
const plaza = crearFachadas(THREE, fachadas, aLocal, () => map.triggerRepaint(), muros);
escena.add(plaza.grupo); window.__plaza = plaza;
const suelo = (ll) => (map.getTerrain() ? map.queryTerrainElevation(ll) || 0 : 0);
// ya están pintadas: se llega al 100 cuando además ha bajado el relieve (o a los 4 s, si tarda)
const remata = () => { const t0 = Date.now(), mira = () => (map.areTilesLoaded() || Date.now() - t0 > 4000 ? window.__carga?.(100) : setTimeout(mira, 200)); setTimeout(mira, 600); };
// la altura de las fachadas se ajusta al terreno a ratos, nunca mientras se mueve el mapa
let repasando = false, pintadas = false; // la primera vuelta no espera: si no, la entrada se ve sin fachadas
function repasaPlaza() {
  if (repasando) return; repasando = true;
  const paso = () => {
    if (pintadas && map.isMoving()) return setTimeout(paso, 300);
    const r = plaza.asentar(suelo, 8);
    if (r.cambia) map.triggerRepaint();
    if (r.fin) { if (!pintadas) remata(); repasando = false; pintadas = true; } else setTimeout(paso, 16);
  };
  paso();
}
// muro de 1 m y 40 cm de grueso junto a la calzada, y escalinata entre la panadería y la casa amarilla.
// Puntos en metros locales, sacados de las marcas de Alberto sobre su captura.
const calle = new THREE.Group(); escena.add(calle);
const piedraMuro = new THREE.MeshLambertMaterial({ color: new THREE.Color('#bfa985'), side: THREE.DoubleSide });
const piedraAlta = new THREE.MeshLambertMaterial({ color: new THREE.Color('#d8c7a4'), side: THREE.DoubleSide });
const gradoDe = (p) => { const q = new maplibregl.MercatorCoordinate(origen.x + p[0] * s, origen.y - p[1] * s).toLngLat(); return [q.lng, q.lat]; };
// prisma de base cuadrangular, de z0 a z1 (cada uno, una cota o las cuatro de sus esquinas)
function prisma(q, z0, z1, material) {
  const en = (z, i) => (Array.isArray(z) ? z[i] : z);
  const v = [...q.map((p, i) => [p[0], p[1], en(z0, i)]), ...q.map((p, i) => [p[0], p[1], en(z1, i)])];
  const caras = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(caras.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flatMap((i) => v[i])), 3));
  g.computeVertexNormals(); calle.add(new THREE.Mesh(g, material));
}
let cotas = '';
function ponCalle() {
  const alto = (p) => (map.getTerrain() ? map.queryTerrainElevation(gradoDe(p)) || 0 : 0);
  const mezcla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const W0 = [-108.7, -22.8], W1 = [-88.5, -13.6], PI = [-87.0, -11.7], PD = [-82.7, -11.6], AI = [-87.15, -8.5], AD = [-83.6, -7.7];
  const nuevas = [W0, mezcla(W0, W1, 0.5), W1, PI, AD].map((p) => alto(p).toFixed(1)).join();
  if (nuevas === cotas) return; cotas = nuevas;
  for (const m of calle.children) m.geometry.dispose(); calle.clear();
  const L = Math.hypot(W1[0] - W0[0], W1[1] - W0[1]), n = [(W1[1] - W0[1]) / L * 0.2, -(W1[0] - W0[0]) / L * 0.2], tramos = 30;
  for (let i = 0; i < tramos; i++) {
    const a = mezcla(W0, W1, i / tramos), b = mezcla(W0, W1, (i + 1) / tramos), za = alto(a), zb = alto(b);
    const sube = (d) => [za + d, zb + d, zb + d, za + d];
    const q = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
    prisma(q, sube(-0.8), sube(0.9), piedraMuro); prisma(q, sube(0.9), sube(1.0), piedraAlta);
  }
  const zb = alto(mezcla(PI, PD, 0.5)), za = alto(mezcla(AI, AD, 0.5)), peldanos = 8;
  for (let i = 0; i < peldanos; i++) {
    const k0 = i / peldanos, k1 = (i + 1) / peldanos;
    const q = [mezcla(PI, AI, k0), mezcla(PD, AD, k0), mezcla(PD, AD, k1), mezcla(PI, AI, k1)];
    const top = Math.max(zb + (za - zb) * k1, alto(mezcla(q[0], q[2], 0.5))) + 0.12;
    prisma(q, zb - 0.8, top - 0.05, piedraMuro); prisma(q, top - 0.05, top, piedraAlta);
  }
  map.triggerRepaint();
}
map.on('idle', ponCalle); map.on('terrain', ponCalle); setTimeout(ponCalle, 1500); setInterval(() => { if (!map.isMoving() && !jugando()) ponCalle(); }, 8000);
asentar();

await carga(70, 78);
// las casas dibujadas a mano: se piden todas a la vez y economia.js decide cuándo y con qué calidad se construye cada una
const [mIglesia, mBart, mManzana, mPena, mTrigo, mFueros, mAparcamiento, mEntrada, mSancho, mHilera, mArcos, mMolino, mGorrinos, mPlaza, mTrasera, mSenorio, economia] = await Promise.all([
  import('./iglesia.js?v=5'),
  import('./bart.js?v=5'),
  import('./manzana.js?v=18'),
  import('./pena.js?v=4'),
  import('./trigo.js?v=3'),
  import('./fueros.js?v=3'),
  import('./aparcamiento.js?v=6'),
  import('./entrada.js?v=4'),
  import('./sancho.js?v=7'),
  import('./hilera.js?v=2'),
  import('./arcos.js?v=3'),
  import('./molino.js?v=4'),
  import('./gorrinos.js?v=4'),
  import('./plaza.js?v=4'),
  import('./trasera.js?v=2'),
  import('./senorio.js?v=4'),
  import('./economia.js?v=1')]);
await carga(78, 88);
const teja = () => mat.map.clone();
const iglesia = mIglesia.crearIglesia(escena, aLocal, map, teja());
const bart = mBart.crearBart(escena, aLocal, map, teja());
const manzana = mManzana.crearManzana(escena, aLocal, map, teja());
const pena = mPena.crearPena(escena, aLocal, map, teja());
const trigo = mTrigo.crearTrigo(escena, aLocal, map, teja());
const fueros = mFueros.crearFueros(escena, aLocal, map, teja());
const aparcamiento = mAparcamiento.crearAparcamiento(escena, aLocal, map, teja());
const entrada = mEntrada.crearEntrada(escena, aLocal, map, teja());
const sancho = mSancho.crearSancho(escena, aLocal, map, teja());
const hilera = mHilera.crearHilera(escena, aLocal, map, teja());
const arcos = mArcos.crearArcos(escena, aLocal, map, teja());
const molino = mMolino.crearMolino(escena, aLocal, map, teja());
const gorrinos = mGorrinos.crearGorrinos(escena, aLocal, map, teja());
const solado = mPlaza.crearPlaza(escena, aLocal, map, teja());
const trasera = mTrasera.crearTrasera(escena, aLocal, map, teja());
const senorio = mSenorio.crearSenorio(escena, aLocal, map, teja());
await carga(93, 99);

let renderer, activo = true;
const capa = {
  id: 'tejados-reales', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) { renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); renderer.autoClear = false; },
  render(gl, args) {
    if (!activo || map.getZoom() < 14 || jugando()) return; // tapado por el juego: no se dibuja
    camara.projectionMatrix = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix).multiply(modelo);
    renderer.resetState(); renderer.render(escena, camara);
  },
};
map.addLayer(capa, map.getLayer('arbol') ? 'arbol' : undefined);

// las cajas originales de estas casas se aplanan mientras se ven las reales
const ids = D.casas.map((c) => c.id);
const altura = (dz) => ['match', ['concat', ['get', 'rc'], '|', ['get', 'pid']], ids, 0.05, dz ? ['+', ['get', 'hp'], dz] : ['get', 'hp']];
const caja = (dz) => (dz ? ['+', ['get', 'hp'], dz] : ['get', 'hp']);
// las modeladas a mano no dejan ni la caja aplanada: en ladera asomaba por dentro de los arcos
const aMano = ['7223701VL3772S|', '7227501VL3772N|', '7521304VL3772S|', '7521301VL3772S|', '7521302VL3772S|', '7521303VL3772S|part1', '7522101VL3772S|', '7522102VL3772S|', '7522103VL3772S|', '7522812VL3772S|part1', '7522812VL3772S|part4', '7522812VL3772S|part5', '7422801VL3772S|', '7422802VL3772S|', '7422803VL3772S|', '7422804VL3772S|', '7421501VL3772S|', ...[1, 2, 3, 4, 5, 6, 7].map((i) => '742210' + i + 'VL3772S|'), '7422108VL3772S|part1', '7422108VL3772S|part2', ...[1, 2, 3, 4].map((i) => '742270' + i + 'VL3772S|'), ...[2, 3, 4, 5, 6].map((i) => '742290' + i + 'VL3772S|'), '7322604VL3772S|', '7322701VL3772S|', '7322702VL3772S|', '7322703VL3772S|', '7322102VL3772S|', '7221401VL3772S|', '7222102VL3772S|', '7121903VL3772S|', '7222103VL3772S|part1', '7121814VL3772S|part3', '7121204VL3772S|part1', '7121205VL3772S|part1', '7321308VL3772S|', '7421401VL3772S|part2'];
const sinCajas = ['!', ['in', ['concat', ['get', 'rc'], '|', ['get', 'pid']], ['literal', D.casas.map((c) => c.id).filter((id) => aMano.some((a) => id.startsWith(a))).concat('7321316VL3772S|part1', '7321317VL3772S|part1', '7319601VL3771N|part1', '7319601VL3771N|part2', '7319601VL3771N|part3')]]]; // la caseta de la torre y la nave de la curva no tienen volumen de LiDAR, solo caja
// resaltado: se tiñen las casas reales que coinciden con el filtro de las capas de selección y de paso del ratón
const C = obra.geometry.attributes.color, original = C.array.slice(), tintadas = new Map();
// sin texturas: todas las casas de un solo color (el del mapa de siempre) y sin fachadas
const liso = new Float32Array(original.length), tono = new THREE.Color(map.getPaintProperty('bld', 'fill-extrusion-color'));
for (let i = 0; i < liso.length; i += 3) { liso[i] = tono.r; liso[i + 1] = tono.g; liso[i + 2] = tono.b; }
// niveles: 'completo', 'liso' (sin fachadas ni casas dibujadas) y 'basico' (los cubos de siempre)
let nivel = window.__detalle?.() || 'completo', fondo = original;
// sin texturas, las casas modeladas a mano vuelven a ser su caja
const sinModelo = D.casas.map((c) => c.id).filter((id) => !aMano.some((a) => id.startsWith(a)));
const rcDe = (capaId) => (map.getLayer(capaId) && map.getFilter(capaId) ? map.getFilter(capaId)[2] : '');
function tintar() {
  const sel = rcDe('bld-sel'), paso = rcDe('bld-hover'); let cambia = false;
  for (const h of casas) {
    const t = h.rc === sel ? '#2f5fb8' : h.rc === paso ? '#f2b705' : '';
    if ((tintadas.get(h) || '') === t) continue;
    if (t) { col.set(t); tintadas.set(h, t); } else tintadas.delete(h);
    for (let i = h.ini; i < h.fin; i++) {
      if (t) C.setXYZ(i, col.r, col.g, col.b); else C.array.set(fondo.subarray(i * 3, i * 3 + 3), i * 3);
    }
    cambia = true;
  }
  if (cambia) { C.needsUpdate = true; map.triggerRepaint(); }
}

// con un mapa de colores (uso, antigüedad, ruina, elecciones…) se vuelve a las cajas, que son las que se colorean
const colorBase = JSON.stringify(map.getPaintProperty('bld', 'fill-extrusion-color'));
const pintando = () => JSON.stringify(map.getPaintProperty('bld', 'fill-extrusion-color')) !== colorBase
  || ['bld-reh', 'bld-elec'].some((l) => map.getLayer(l) && map.getLayoutProperty(l, 'visibility') !== 'none');
let estado = null;
function revisar() {
  const v = !pintando() && nivel !== 'basico', clave = v + nivel;
  if (clave !== estado) {
    estado = clave; activo = v;
    const planas = nivel === 'liso' ? sinModelo : ids;
    const alto = (dz) => ['match', ['concat', ['get', 'rc'], '|', ['get', 'pid']], planas, 0.05, dz ? ['+', ['get', 'hp'], dz] : ['get', 'hp']];
    map.setPaintProperty('bld', 'fill-extrusion-height', v ? alto(0) : caja(0));
    map.setFilter('bld', v && nivel === 'completo' ? sinCajas : null);
    map.setPaintProperty('bld-hover', 'fill-extrusion-height', v ? alto(0.15) : caja(0.15));
    map.setPaintProperty('bld-sel', 'fill-extrusion-height', v ? alto(0.3) : caja(0.3));
    map.triggerRepaint();
  }
  tintar();
}
const pon = (n) => {
  nivel = n; const v = n === 'completo';
  fondo = v ? original : liso;
  hayTeja.value = v ? 1 : 0;
  C.array.set(fondo); C.needsUpdate = true; tintadas.clear();
  for (const g of [plaza.grupo, iglesia, bart, manzana, pena, trigo, fueros, aparcamiento, entrada, sancho, hilera, arcos, molino, gorrinos, solado, trasera, senorio, calle]) g.visible = v;
  economia.enciende(v); // fuera de 'completo' se suelta toda su memoria
  revisar(); map.triggerRepaint();
};
map.on('styledata', revisar);
revisar();

// pinchar sobre la casa dibujada (no sobre su huella en el suelo): rayo desde la cámara contra la malla
const rayo = new THREE.Raycaster();
function casaEn(punto) {
  if (!activo || map.getZoom() < 14) return null;
  const lienzo = map.getCanvas(), x = (punto.x / lienzo.clientWidth) * 2 - 1, y = 1 - (punto.y / lienzo.clientHeight) * 2;
  const inv = camara.projectionMatrix.clone().invert();
  const cerca = new THREE.Vector3(x, y, -1).applyMatrix4(inv), lejos = new THREE.Vector3(x, y, 1).applyMatrix4(inv);
  rayo.set(cerca, lejos.sub(cerca).normalize());
  const enIglesia = iglesia.visible && rayo.intersectObject(iglesia, true)[0], toque = rayo.intersectObject(obra)[0];
  if (enIglesia && (!toque || enIglesia.distance < toque.distance)) return { rc: '7223701VL3772S', pid: 'part1' };
  const enPena = pena.visible && rayo.intersectObject(pena, true)[0];
  if (enPena && (!toque || enPena.distance < toque.distance)) return { rc: '7227501VL3772N', pid: 'part2' };
  const enManz = manzana.visible && rayo.intersectObject(manzana, true)[0];
  if (enManz && (!toque || enManz.distance < toque.distance)) return { rc: enManz.object.userData.rc, pid: 'part1' };
  for (const g of [trigo, fueros, aparcamiento, entrada, sancho, hilera, arcos, molino, gorrinos, solado, trasera, senorio]) {
    const en = g.visible && rayo.intersectObject(g, true).find((h) => h.object.userData.rc);
    if (en && (!toque || en.distance < toque.distance)) return { rc: en.object.userData.rc, pid: 'part1' };
  }
  const enBart = bart.visible && rayo.intersectObject(bart, true)[0];
  if (enBart && (!toque || enBart.distance < toque.distance)) return { rc: '7521304VL3772S', pid: 'part1' };
  return toque ? casas.find((h) => toque.face.a >= h.ini && toque.face.a < h.fin) : null;
}
let eligiendo = false;
map.on('mousedown', () => { eligiendo = !!window.__urbPick; });
map.on('touchstart', () => { eligiendo = !!window.__urbPick; });
map.on('click', (e) => {
  const h = casaEn(e.point);
  if (!h || (map.getLayer('ads') && map.queryRenderedFeatures(e.point, { layers: ['ads'] }).length)) return;
  if (window.__urbPick) window.__urbPick(h.rc); else if (!eligiendo && window.__select) window.__select(h.rc, false, h.pid);
});
// para el editor local de fachadas: el rayo del ratón en metros locales, la escena y el paso de grados a local
function rayoEn(punto) {
  const l = map.getCanvas(), x = (punto.x / l.clientWidth) * 2 - 1, y = 1 - (punto.y / l.clientHeight) * 2, inv = camara.projectionMatrix.clone().invert();
  const cerca = new THREE.Vector3(x, y, -1).applyMatrix4(inv), lejos = new THREE.Vector3(x, y, 1).applyMatrix4(inv);
  return new THREE.Ray(cerca, lejos.sub(cerca).normalize());
}
let espera = 0;
map.on('moveend', () => { clearTimeout(espera); espera = setTimeout(repasaPlaza, 600); });
map.on('terrain', repasaPlaza); setInterval(() => { if (!jugando()) repasaPlaza(); }, 8000); setTimeout(repasaPlaza, 500);
window.__tejados = { casas, pon, casaEn, visible: () => activo, rayoEn, escena, aLocal };
// el nivel elegido se aplica al final, cuando ya existe todo lo que toca
pon(window.__detalle?.() || nivel);
