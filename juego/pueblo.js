// Los edificios de la web (tejados del LiDAR, fachadas pintadas y casas modeladas a mano) metidos en el rally,
// solo alrededor del circuito. GENERADO a partir de tejados.js: si allí cambia el filtro de casas, repetirlo aquí.
import * as THREE from '../vendor/three.module.js';

const LON0 = -3.74955, LAT0 = 41.29716; // mismo centro que pipeline/juego.py
const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
const aLocal = (ll) => [(ll[0] - LON0) * KX, (ll[1] - LAT0) * KZ]; // x este, y norte
const RADIO = 110;   // metros a cada lado del circuito
const LIBRE = 3.3;   // nada a menos de esto del eje de la calzada
const TROZO = 80;    // lado de los trozos en que se funde la geometría, para no dibujar lo que no se ve

export async function crearPueblo({ scene, ground, CIR, NC, casas: simples }) {
  const json = async (u) => (await fetch(new URL(u, import.meta.url))).json();
  const [D, partes, todasFachadas] = await Promise.all([json('../data/tejados.json?v=6'), json('../data/parts.geojson'), json('../data/fachadas.json?v=13')]);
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
  const cerca = (x, y) => {
    let d = 1e9, px = 0, py = 0;
    for (let i = 0; i < NC; i++) {
      const a = eje[i], b = eje[(i + 1) % NC], ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / l)), qx = a[0] + ex * t, qy = a[1] + ey * t, q = Math.hypot(x - qx, y - qy);
      if (q < d) { d = q; px = qx; py = qy; }
    }
    return [d, px, py];
  };
  const alLado = (ll) => cerca(...aLocal(ll))[0] < RADIO;
  const suelo = (ll) => { const p = aLocal(ll); return ground(p[0], -p[1]); };
  // los módulos esperan el mapa de la web: se les da uno de mentira con el relieve del juego
  const map = { getTerrain: () => true, queryTerrainElevation: suelo, on() {}, triggerRepaint() {}, isMoving: () => false };

  const raiz = new THREE.Group();
  const teja = texturaTeja();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, map: teja });
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'if (vMapUv.x > -500.0) diffuseColor.rgb *= texture2D(map, vMapUv).rgb * 1.45;'); };
  const col = new THREE.Color(), PIEDRA = ['#cfb894', '#c3a883', '#d8c4a2', '#bfa581'];

  // ---- tejados y paredes
  const pos = [], colores = [], uvs = [], vp = [], vc = [], vu = [];
  D.casas.forEach((c, n) => {
    if (!alLado([c.lo, c.la])) return;
    const [dx, dy] = aLocal([c.lo, c.la]), z0 = suelo([c.lo, c.la]);
    const punto = (x, y, z, u = -1000, v = 0) => { pos.push(x + dx, y + dy, z + z0); colores.push(col.r, col.g, col.b); uvs.push(u, v); };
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
    const [ax, ay, az, bx, by, bz] = c.m.slice(i, i + 6), largo = Math.hypot(bx - ax, by - ay);
    const pie = Math.min(-2.5, ground(ax + dx, -(ay + dy)) - z0 - 1, ground(bx + dx, -(by + dy)) - z0 - 1);
    if (largo < 2.2) { punto(ax, ay, pie); punto(bx, by, pie); punto(bx, by, bz); punto(ax, ay, pie); punto(bx, by, bz); punto(ax, ay, az); continue; }
    const nu = Math.max(1, Math.round(largo / 3.4)), P = [[ax, ay, pie, 0], [bx, by, pie, nu], [bx, by, bz, nu], [ax, ay, pie, 0], [bx, by, bz, nu], [ax, ay, az, 0]];
    for (const [x, y, z, u] of P) { vp.push(x + dx, y + dy, z + z0); vc.push(col.r, col.g, col.b); vu.push(u, z / 3); }
  }
  });
  const obra = new THREE.BufferGeometry();
  obra.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); obra.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3)); obra.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  raiz.add(new THREE.Mesh(obra, mat));
  const hueco = document.createElement('canvas'); hueco.width = hueco.height = 64;
  { const g = hueco.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#efe9dc'; g.fillRect(20, 15, 24, 32); g.fillStyle = '#2c3a48'; g.fillRect(23, 18, 18, 27); g.fillStyle = '#6b4a30'; g.fillRect(31, 18, 2, 27); g.fillRect(23, 30, 18, 2); g.fillStyle = '#9d9486'; g.fillRect(18, 47, 28, 3); }
  const tv = new THREE.CanvasTexture(hueco); tv.colorSpace = THREE.SRGBColorSpace; tv.wrapS = tv.wrapT = THREE.RepeatWrapping; tv.anisotropy = 4;
  const vg = new THREE.BufferGeometry();
  vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2));
  raiz.add(new THREE.Mesh(vg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tv })));

  // ---- fachadas pintadas
  const { crearFachadas } = await import('../fachadas.js?v=30');
  const fachadas = todasFachadas.filter((f) => alLado(f.A));
  const muros = new Map(fachadas.map((f) => [f.rc, []])), conTejado = new Set(D.casas.map((c) => c.id));
  for (const c of D.casas) {
    const lista = muros.get(c.id.split('|')[0]); if (!lista) continue;
    const o = aLocal([c.lo, c.la]);
    for (let i = 0; i < c.m.length; i += 6) lista.push({ a: [c.m[i] + o[0], c.m[i + 1] + o[1]], b: [c.m[i + 3] + o[0], c.m[i + 4] + o[1]], za: c.m[i + 2], zb: c.m[i + 5], ref: [c.lo, c.la] });
  }
  for (const p of partes.features) {
    const q = p.properties, lista = muros.get(q.rc); if (!lista || conTejado.has(q.rc + '|' + q.pid)) continue;
    const g = p.geometry.coordinates[0], ref = [g.reduce((t, v) => t + v[0], 0) / g.length, g.reduce((t, v) => t + v[1], 0) / g.length];
    for (let i = 1; i < g.length; i++) lista.push({ a: aLocal(g[i - 1]), b: aLocal(g[i]), za: q.hp, zb: q.hp, ref });
  }
  const plaza = crearFachadas(THREE, fachadas, aLocal, () => {}, muros);
  plaza.asentar(suelo);
  raiz.add(plaza.grupo);

  // ---- casas modeladas a mano
  const { crearIglesia } = await import('../iglesia.js?v=4'); crearIglesia(raiz, aLocal, map, teja.clone());
  const { crearBart } = await import('../bart.js?v=4'); crearBart(raiz, aLocal, map, teja.clone());
  const { crearManzana } = await import('../manzana.js?v=15'); crearManzana(raiz, aLocal, map, teja.clone());
  const { crearPena } = await import('../pena.js?v=3'); crearPena(raiz, aLocal, map, teja.clone());

  const stats = fundir(raiz, scene, cerca);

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
  const { objetos, ...cifras } = stats;
  return { sustituidos, objetos, stats: cifras };
}

// Junta todo en pocas mallas (una por material y trozo) y aparta de la calzada lo que se meta en ella
function fundir(raiz, scene, cerca) {
  raiz.rotation.x = -Math.PI / 2; // (x este, y norte, z arriba) -> (x, altura, sur)
  raiz.updateMatrixWorld(true);
  const lotes = new Map(), v = new THREE.Vector3(), memo = new Map();
  let movidos = 0, triangulos = 0; const objetos = [];
  const clave = (m) => [m.type, m.color?.getHex(), m.map?.uuid, m.side, m.transparent, m.opacity, m.alphaTest, m.vertexColors, m.flatShading, m.emissive?.getHex(), m.onBeforeCompile.toString().length].join('|');
  // los colores lisos van todos con un mismo material (el color, en los vértices): muchas menos llamadas de dibujo
  const liso = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const esLiso = (m) => m.isMeshLambertMaterial && !m.map && !m.transparent && !m.alphaTest && !m.vertexColors && !m.emissive.getHex();
  const aparta = (p) => {
    const k = Math.round(p.x * 10) + ',' + Math.round(p.z * 10);
    let c = memo.get(k); if (!c) memo.set(k, (c = cerca(p.x, -p.z)));
    const [d, qx, qy] = c; // a cualquier altura: así las paredes siguen a plomo
    if (d >= LIBRE || d < 0.01) return;
    p.x = qx + (p.x - qx) * LIBRE / d; p.z = -qy + (p.z + qy) * LIBRE / d; movidos++;
  };
  raiz.traverse((o) => {
    if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = src.attributes.position, U = src.attributes.uv, C = src.attributes.color, plano = esLiso(o.material), tono = o.material.color, material = plano ? liso : o.material, mk = plano ? 'liso' : clave(o.material);
    for (let i = 0; i < P.count; i += 3) {
      const tri = [0, 1, 2].map((k) => v.fromBufferAttribute(P, i + k).applyMatrix4(o.matrixWorld).clone());
      const k = mk + '#' + Math.floor(tri[0].x / TROZO) + ',' + Math.floor(tri[0].z / TROZO);
      let l = lotes.get(k); if (!l) lotes.set(k, (l = { m: material, p: [], u: [], c: [] }));
      tri.forEach((p, j) => {
        aparta(p); l.p.push(p.x, p.y, p.z);
        l.u.push(U ? U.getX(i + j) : 0, U ? U.getY(i + j) : 0);
        if (plano) l.c.push(tono.r, tono.g, tono.b);
        else if (o.material.vertexColors) l.c.push(C ? C.getX(i + j) : 1, C ? C.getY(i + j) : 1, C ? C.getZ(i + j) : 1);
      });
      triangulos++;
    }
  });
  for (const l of lotes.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2));
    if (l.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(l.c, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, l.m); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); objetos.push(m);
  }
  return { mallas: lotes.size, triangulos, movidos, objetos };
}
