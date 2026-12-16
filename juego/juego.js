// Carrera por Sepúlveda — prototipo. Mundo en metros: x este, z sur, origen en la plaza de España.
import * as THREE from 'three';
import { pixText, textW } from './font.js?v=54';
import { buildExtras } from './extras.js?v=70';
import { crearPlataforma } from './plataforma.js?v=73';
import { rank } from './ranking.js?v=70';
import { crearFX } from './fx.js?v=54';
import { crearFuegos } from './fuegos.js?v=54';
import { crearSonido } from './sound.js?v=55';
import { CARS, STAT_NAMES, buildCar } from './cars.js?v=70';
import { REAL, lamb, filtros } from './estilo.js?v=54';
import { buildAmbiente } from './ambiente.js?v=73';
import { crearCalidad, NOMBRE } from './calidad.js?v=2';
document.body.classList.add(REAL ? 'real' : 'pixel');

const $ = (id) => document.getElementById(id);
// ---- modo «vista» (lo usa el editor): cámara libre, sin HUD ni coche; el editor la controla por mensajes
const VISTA = /[?&]vista/.test(location.search), V = { x: 0, z: 0, r: 42, ang: 0.6, alt: 20, y: 0, init: false }, vistaLook = { x: 0, y: 0, z: 0 };
if (VISTA) document.body.classList.add('vista');
const LAPS = 3, pixSize = () => (innerWidth > 1100 ? 2 : innerWidth > 700 ? 2.5 : 3);
const D = await (await fetch('datos.json?v=4')).json();
const HALF = D.half, STEP = D.step, N = D.n;

// ---------------------------------------------------------------- relieve
const raw = Uint8Array.from(atob(D.h), (c) => c.charCodeAt(0));
const HM = new Float32Array(N * N); { const dv = new DataView(raw.buffer); for (let i = 0; i < N * N; i++) HM[i] = dv.getInt16(i * 2, true) / 10; }
if (REAL) for (let pass = 0; pass < 2; pass++) { const T = HM.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { let a = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) a += T[(j + dj) * N + i + di]; HM[j * N + i] = a / 9; } }
function natural(x, z) {
  const u = (x + HALF) / STEP, v = (z + HALF) / STEP;
  const i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))), fx = Math.min(1, u - i), fz = Math.min(1, v - j);
  const a = HM[j * N + i], b = HM[j * N + i + 1], c = HM[(j + 1) * N + i], d = HM[(j + 1) * N + i + 1];
  return a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz;
}
let ground = natural; // hasta leer el circuito; después, el terreno con la carretera a nivel
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// ---------------------------------------------------------------- textura del suelo (calles + circuito)
const TEX = REAL && innerWidth > 900 ? 4096 : 2048, S = TEX / (2 * HALF), MK = 1024, SM = MK / (2 * HALF);
const cv = document.createElement('canvas'); cv.width = cv.height = TEX; const g = cv.getContext('2d');
{ // suelo: hierba/páramo según altura, roca en pendiente, parches de cultivo y ruido, en bloques de 4 px
  for (let by = 0; by < TEX; by += 4) for (let bx = 0; bx < TEX; bx += 4) {
    const x = bx / S - HALF, z = by / S - HALF, h = ground(x, z), n = hash(bx >> 2, by >> 2), patch = hash(bx >> 6, by >> 6), patch2 = hash((bx >> 4) + 99, by >> 4);
    const sl = Math.hypot(ground(x + 9, z) - ground(x - 9, z), ground(x, z + 9) - ground(x, z - 9)) / 18, t = Math.max(0, Math.min(1, (h + 25) / 70));
    let r = 96 + t * 90 + n * 16, gg = 138 + t * 20 + n * 14, b = 62 + t * 20 + n * 10;
    r += (patch - 0.5) * 34; gg += (patch - 0.5) * 22 + (patch2 - 0.5) * 10; b += (patch2 - 0.5) * 12;
    if (patch2 > 0.78 && sl < 0.2) { r += 26; gg += 10; b -= 6; } // rastrojo
    const rock = Math.max(0, Math.min(1, (sl - 0.3) / 0.3)); if (rock > 0) { const m = 118 + n * 36; r += (m + 14 - r) * rock; gg += (m - gg) * rock; b += (m - 8 - b) * rock; }
    g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; g.fillRect(bx, by, 4, 4);
  }
}
if (REAL && 'filter' in g) { const tc = document.createElement('canvas'); tc.width = tc.height = TEX; const tg = tc.getContext('2d'); tg.filter = 'blur(3.5px)'; tg.drawImage(cv, 0, 0); g.drawImage(tc, 0, 0); }
const mk = document.createElement('canvas'); mk.width = mk.height = MK; const m = mk.getContext('2d'); m.fillStyle = '#000'; m.fillRect(0, 0, MK, MK); m.strokeStyle = '#fff'; m.lineCap = m.lineJoin = 'round';
const WID = [8, 6, 4, 2.6, 2.6], COL = ['#4a4a52', '#55555d', '#6a6a70', '#b9a98a', '#9a7b52'];
const stroke = (ctx, pts, w, col, sc) => { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { const px = (pts[i] + HALF) * sc, py = (pts[i + 1] + HALF) * sc; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.strokeStyle = col; ctx.lineWidth = w * sc; ctx.stroke(); };
g.lineCap = g.lineJoin = 'round';
[...D.roads].sort((a, b) => b[0] - a[0]).forEach(([c, pts]) => {
  if (c <= 2) stroke(g, pts, WID[c] + 3.2, '#a39573', S); // arcén de gravilla
  stroke(g, pts, WID[c] + 1.0, '#2c2c30', S); // borde
});
[...D.roads].sort((a, b) => b[0] - a[0]).forEach(([c, pts]) => {
  stroke(g, pts, WID[c], COL[c], S);
  if (c <= 2) stroke(m, pts, WID[c] + 1, '#fff', SM);
});
const CIR = D.c; const NC = CIR.length / 2;
const PL = crearPlataforma(natural, CIR, NC); ground = PL.ground;
stroke(g, CIR, 6.5, '#707078', S);
g.setLineDash([2.2 * S, 2.2 * S]); stroke(g, CIR, 0.35, '#f2e9c9', S); g.setLineDash([]);
{ // línea de salida a cuadros
  const x0 = CIR[0], z0 = CIR[1], dx = CIR[2] - x0, dz = CIR[3] - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  for (let i = -3; i <= 3; i++) for (let k = 0; k < 2; k++) {
    g.fillStyle = (i + k) & 1 ? '#fff' : '#111'; const px = (x0 + nx * i * 1.1 + dx / L * k * 1.1 + HALF) * S, pz = (z0 + nz * i * 1.1 + dz / L * k * 1.1 + HALF) * S;
    g.fillRect(px - 1.1 * S / 2, pz - 1.1 * S / 2, 1.1 * S, 1.1 * S);
  }
}
if (REAL) { // rodadas oscuras a ambos lados del eje y grano de asfalto/tierra
  for (const off of [-1.25, 1.25]) { const q = []; for (let i = 0; i <= NC; i++) { const a = CIR[(i % NC) * 2], b = CIR[(i % NC) * 2 + 1], n2 = (i + 1) % NC, p2 = (i + NC - 1) % NC, tx = CIR[n2 * 2] - CIR[p2 * 2], tz = CIR[n2 * 2 + 1] - CIR[p2 * 2 + 1], l = Math.hypot(tx, tz) || 1; q.push(a - tz / l * off, b + tx / l * off); } stroke(g, q, 0.85, 'rgba(15,15,18,0.28)', S); }
  stroke(g, CIR, 6.9, 'rgba(0,0,0,0)', S);
  const id = g.getImageData(0, 0, TEX, TEX), d = id.data; let sd = 12345; for (let i = 0; i < d.length; i += 4) { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; const n = ((sd & 255) - 128) * 0.11; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0);
}
const mask = m.getImageData(0, 0, MK, MK).data;
const onRoad = (x, z) => { const i = Math.floor((x + HALF) * SM), j = Math.floor((z + HALF) * SM); return i >= 0 && j >= 0 && i < MK && j < MK && mask[(j * MK + i) * 4] > 100; };

// ---------------------------------------------------------------- escena
const canvas = $('c');
const CAL = crearCalidad(); // nivel gráfico según el equipo (solo afecta al estilo realista)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: REAL && (CAL.nivel === 'alta' || CAL.nivel === 'media'), powerPreference: 'high-performance' });
if (REAL) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; canvas.style.imageRendering = 'auto'; }
renderer.setPixelRatio(REAL ? Math.min(devicePixelRatio || 1, 2) : 1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); const SKY = REAL ? 0xc4d9e8 : 0xd3e4ee; scene.background = new THREE.Color(0x8fbfe6); scene.fog = REAL ? new THREE.FogExp2(SKY, 0.00115) : new THREE.Fog(SKY, 170, 900);
const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 1500);
scene.add(new THREE.HemisphereLight(REAL ? 0xcfe4ff : 0xffffff, 0x7a6c50, REAL ? 1.05 : 0.85));
const sun = new THREE.DirectionalLight(0xfff1d6, REAL ? 2.7 : 1.4), SUNDIR = new THREE.Vector3(-300, 420, -200).normalize(); sun.castShadow = true; scene.add(sun, sun.target);
sun.shadow.mapSize.set(REAL ? 4096 : 2048, REAL ? 4096 : 2048); const SH = REAL ? 95 : 70; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 20, far: 900 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = REAL ? 0.25 : 0.35; sun.shadow.radius = REAL ? 3 : 1;
{ // cielo: cúpula con degradado, sol cuadrado y nubes de cajas
  const sg = new THREE.SphereGeometry(1300, 24, 12), cp = sg.attributes.position, cc = [], c0 = new THREE.Color(0xdcebf0), c1 = new THREE.Color(0x9ccaf0), c2 = new THREE.Color(0x4f93dc), t = new THREE.Color();
  for (let i = 0; i < cp.count; i++) { const h = Math.max(0, cp.getY(i) / 1300); if (h < 0.25) t.copy(c0).lerp(c1, h / 0.25); else t.copy(c1).lerp(c2, Math.min(1, (h - 0.25) / 0.6)); cc.push(t.r, t.g, t.b); }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  var skyDome = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); skyDome.renderOrder = -2; scene.add(skyDome);
  if (REAL) { var sunGlow = (() => { const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gg = gc.getContext('2d'), gr = gg.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.2, 'rgba(255,236,170,0.55)'); gr.addColorStop(0.55, 'rgba(255,210,130,0.14)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); sp.scale.set(900, 900, 1); sp.renderOrder = -1; scene.add(sp); return sp; })(); }
  var sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), new THREE.MeshBasicMaterial({ color: 0xfff4c8, fog: false, depthWrite: false })); sunDisc.renderOrder = -1; scene.add(sunDisc);
  var clouds = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true, transparent: true, opacity: 0.93 });
  for (let i = 0; i < 16; i++) { const cl = new THREE.Group(), n = 3 + Math.floor(hash(i, 1) * 4); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(60 + hash(i, k) * 70, 14 + hash(k, i) * 12, 40 + hash(i + k, 3) * 40), cm); b.position.set(k * 55 - n * 25, hash(i, k + 9) * 14, (hash(k, i + 4) - 0.5) * 40); cl.add(b); } cl.position.set((hash(i, 21) - 0.5) * 3200, 280 + hash(i, 22) * 120, (hash(i, 23) - 0.5) * 3200); clouds.add(cl); }
  if (REAL) { // nubes suaves: planos con degradado radial
    clouds.clear(); const cc2 = document.createElement('canvas'); cc2.width = cc2.height = 128; const cg = cc2.getContext('2d'), gr = cg.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = gr; cg.fillRect(0, 0, 128, 128);
    const ct = new THREE.CanvasTexture(cc2); ct.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, fog: false });
    for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(sm); const w = 320 + hash(i, 2) * 380; sp.scale.set(w, w * (0.28 + hash(i, 3) * 0.14), 1); sp.position.set((hash(i, 21) - 0.5) * 3600, 300 + hash(i, 22) * 160, (hash(i, 23) - 0.5) * 3600); clouds.add(sp); }
  }
  scene.add(clouds); var cloudsRef = clouds;
}

if (REAL) { // mapa de entorno para los reflejos del coche
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(skyDome.clone()); const gp = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6f6a55 })); gp.position.y = -40; es.add(gp);
  const et = pm.fromScene(es, 0.02).texture; scene.environment = et; scene.environmentIntensity = 0.75; pm.dispose();
}
// material del suelo realista: la textura de 1,7 px/m se enriquece con ruido procedural a tres escalas (hierba, tierra, grano) para que de cerca no se vea borroso
function terrenoMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vWP;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ float dd = 0.5 * vn(vWP * 0.7) + 0.3 * vn(vWP * 2.9) + 0.2 * vn(vWP * 11.0) + 0.12 * vn(vWP * 37.0); diffuseColor.rgb *= 0.66 + 0.62 * dd; }`);
  };
  return m;
}
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; filtros(tex, renderer.capabilities.getMaxAnisotropy()); tex.flipY = false;
{ // terreno (estilo realista: malla más fina y normales suaves)
  const geo = PL.malla(HALF, REAL ? 5 : STEP, 4, (x, z) => [(x + HALF) / (2 * HALF), (z + HALF) / (2 * HALF)]);
  const mat = REAL ? terrenoMat(tex) : new THREE.MeshLambertMaterial({ map: tex, flatShading: true });
  // el terreno se parte en cuadros de 250 m: la gráfica solo dibuja los que están a la vista (se ve igual)
  if (!geo.attributes.normal) geo.computeVertexNormals();
  var suelos = []; const P = geo.attributes.position.array, ix = geo.index.array, L = 250, cuadros = new Map();
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, k = Math.floor(P[a] / L) * 4096 + Math.floor(P[a + 2] / L); (cuadros.get(k) || cuadros.set(k, []).get(k)).push(ix[t], ix[t + 1], ix[t + 2]); }
  cuadros.forEach((ids) => {
    const g = new THREE.BufferGeometry(); Object.entries(geo.attributes).forEach(([n, a]) => g.setAttribute(n, a)); g.setIndex(ids);
    const caja = new THREE.Box3(), v = new THREE.Vector3(); ids.forEach((i) => caja.expandByPoint(v.fromArray(P, i * 3))); g.boundingBox = caja; g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); suelos.push(m);
  });
}
if (REAL) { // asfalto del circuito: malla en cinta con textura propia (nítida a cualquier distancia)
  const ac = document.createElement('canvas'); ac.width = 256; ac.height = 512; const ag = ac.getContext('2d');
  ag.fillStyle = '#4a4b50'; ag.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 5200; i++) { const v = 55 + hash(i, 1) * 70; ag.fillStyle = `rgba(${v},${v},${v + 4},${0.18 + hash(i, 2) * 0.3})`; ag.fillRect(hash(i, 3) * 256, hash(i, 4) * 512, 1 + hash(i, 5) * 2.4, 1 + hash(i, 6) * 2.4); }
  for (let k = 0; k < 14; k++) { ag.strokeStyle = `rgba(20,20,22,${0.25 + hash(k, 8) * 0.25})`; ag.lineWidth = 1; ag.beginPath(); let x = hash(k, 9) * 256, y = hash(k, 10) * 512; ag.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (hash(k, q + 20) - 0.5) * 40; y += 14 + hash(k, q + 30) * 26; ag.lineTo(x, y); } ag.stroke(); }
  for (const cx of [84, 172]) { const gr = ag.createLinearGradient(cx - 22, 0, cx + 22, 0); gr.addColorStop(0, 'rgba(10,10,12,0)'); gr.addColorStop(0.5, 'rgba(10,10,12,0.38)'); gr.addColorStop(1, 'rgba(10,10,12,0)'); ag.fillStyle = gr; ag.fillRect(cx - 22, 0, 44, 512); } // rodadas
  ag.fillStyle = 'rgba(235,232,215,0.9)'; ag.fillRect(8, 0, 5, 512); ag.fillRect(243, 0, 5, 512); for (let y = 0; y < 512; y += 128) ag.fillRect(126, y, 4, 64);
  const at = new THREE.CanvasTexture(ac); at.wrapS = at.wrapT = THREE.RepeatWrapping; at.colorSpace = THREE.SRGBColorSpace; filtros(at, renderer.capabilities.getMaxAnisotropy());
  const RW = 3.7, pos = [], uv = [], ix = []; let acc = 0;
  for (let i = 0; i <= NC; i++) { const k = i % NC, a = (i + NC - 1) % NC, b = (i + 1) % NC, tx = CIR[b * 2] - CIR[a * 2], tz = CIR[b * 2 + 1] - CIR[a * 2 + 1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, x = CIR[k * 2], z = CIR[k * 2 + 1];
    if (i) acc += Math.hypot(x - CIR[((i - 1) % NC) * 2], z - CIR[((i - 1) % NC) * 2 + 1]);
    for (const sd of [-1, 1]) { const px = x + nx * RW * sd, pz = z + nz * RW * sd; pos.push(px, PL.H[k] + 0.07, pz); uv.push(sd < 0 ? 0 : 1, acc / 7); }
    if (i < NC) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(ix); rg.computeVertexNormals();
  const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: at, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); rm.receiveShadow = true; scene.add(rm);
}
PL.arcen(scene);
// los edificios de la web se cargan si el nivel gráfico los usa; si fallan, quedan las cajas de siempre
let PUEBLO = null;
if (REAL && CAL.ajustes.pueblo && !/sinpueblo/.test(location.search)) { try { const t0 = performance.now(); PUEBLO = await (await import('./pueblo.js?v=6')).crearPueblo({ scene, ground, CIR, NC, casas: D.b }); window.__pueblo = { ...PUEBLO.stats, ms: Math.round(performance.now() - t0) }; } catch (e) { console.error('pueblo', e); } }
const RESERVA = []; // cajas sencillas de las casas que dibuja PUEBLO: se ven si hay que quitarlo
// edificios (una sola malla con colores por vértice) + segmentos para colisiones
const SEG = new Map(), CELL = 16, ck = (i, j) => i * 4096 + j;
function addSeg(s) {
  const [ax, az, bx, bz] = s, i0 = Math.floor((Math.min(ax, bx) + HALF) / CELL), i1 = Math.floor((Math.max(ax, bx) + HALF) / CELL), j0 = Math.floor((Math.min(az, bz) + HALF) / CELL), j1 = Math.floor((Math.max(az, bz) + HALF) / CELL);
  for (let ii = i0; ii <= i1; ii++) for (let jj = j0; jj <= j1; jj++) { const k = ck(ii, jj); (SEG.get(k) || SEG.set(k, []).get(k)).push(s); }
}
{
  const WALL = ['#e0cfa8', '#cdb88a', '#e8dcc0', '#bfa57c', '#d6c49c', '#c7b290'], ROOF = ['#b5532f', '#a24527', '#c3643b', '#9c4a2d'];
  let P = [], Nn = [], Cc = [], Uv = []; const col = new THREE.Color();
  let RP = [], RN = [], RC = [], RU = []; // tejados (estilo realista): malla aparte con textura de teja
  const tc = document.createElement('canvas'); tc.width = tc.height = 64; const tg = tc.getContext('2d'); tg.fillStyle = '#ddd'; tg.fillRect(0, 0, 64, 64);
  for (let row = 0; row < 8; row++) for (let c2 = 0; c2 < 8; c2++) { const x = c2 * 8 + (row % 2) * 4, y = row * 8, v = 190 + hash(row * 8 + c2, 77) * 60; tg.fillStyle = `rgb(${v},${v - 6},${v - 14})`; tg.fillRect(x, y, 8, 8); tg.fillStyle = 'rgba(40,20,10,0.38)'; tg.fillRect(x, y + 6, 8, 2); tg.fillStyle = 'rgba(40,20,10,0.22)'; tg.fillRect(x + 7, y, 1, 8); tg.fillStyle = 'rgba(255,255,255,0.18)'; tg.fillRect(x + 1, y, 5, 1); tg.fillStyle = 'rgba(40,20,10,0.12)'; tg.fillRect(x + 2, y + 2, 1, 4); tg.fillRect(x + 5, y + 2, 1, 4); }
  const tileTex = new THREE.CanvasTexture(tc); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; filtros(tileTex, renderer.capabilities.getMaxAnisotropy()); tileTex.colorSpace = THREE.SRGBColorSpace;
  const FS = REAL ? 64 : 16, fc = document.createElement('canvas'); fc.width = fc.height = FS; const fg = fc.getContext('2d'), u = FS / 16;
  fg.fillStyle = '#fff'; fg.fillRect(0, 0, FS, FS);
  if (REAL) { for (let i = 0; i < 260; i++) { fg.fillStyle = `rgba(${hash(i, 1) > 0.5 ? '255,255,255' : '90,80,60'},${0.05 + hash(i, 2) * 0.07})`; fg.fillRect(hash(i, 3) * FS, hash(i, 4) * FS, 1 + hash(i, 5) * 3, 1 + hash(i, 6) * 3); }
    fg.fillStyle = 'rgba(70,55,40,0.18)'; fg.fillRect(15, 14, 34, 34); fg.fillStyle = '#f1ece2'; fg.fillRect(17, 13, 30, 33); const gl = fg.createLinearGradient(0, 16, 0, 44); gl.addColorStop(0, '#26384a'); gl.addColorStop(1, '#4b6178'); fg.fillStyle = gl; fg.fillRect(20, 16, 24, 27); fg.fillStyle = '#f1ece2'; fg.fillRect(31, 16, 2, 27); fg.fillRect(20, 28, 24, 2); fg.fillStyle = '#9d9486'; fg.fillRect(15, 46, 34, 3); fg.fillStyle = 'rgba(255,255,255,0.16)'; fg.fillRect(21, 17, 5, 10); }
  else { fg.fillStyle = '#d9d9d9'; fg.fillRect(4, 3, 8, 9); fg.fillStyle = '#2f4254'; fg.fillRect(5, 4, 6, 7); fg.fillStyle = '#c4c4c4'; fg.fillRect(5, 7, 6, 1); fg.fillStyle = '#9a9a9a'; fg.fillRect(4, 12, 8, 1); }
  const facade = new THREE.CanvasTexture(fc); facade.wrapS = facade.wrapT = THREE.RepeatWrapping; filtros(facade, renderer.capabilities.getMaxAnisotropy()); facade.colorSpace = THREE.SRGBColorSpace;
  let otra = [[], [], [], [], [], [], [], []], enReserva = false;
  D.b.forEach((b, bi) => {
    const h = b[0], pts = []; for (let i = 1; i < b.length; i += 2) pts.push([b[i], b[i + 1]]);
    const deReserva = !!PUEBLO?.sustituidos.has(bi); // ya está dibujada: su caja va aparte
    if (deReserva !== enReserva) { [P, Nn, Cc, Uv, RP, RN, RC, RU, ...otra] = [...otra, P, Nn, Cc, Uv, RP, RN, RC, RU]; enReserva = deReserva; }
    let lo = 1e9, hi = -1e9; pts.forEach(([x, z]) => { const y = ground(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); });
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const eg = new THREE.ExtrudeGeometry(shape, { depth: hi - lo + h + 1.5, bevelEnabled: false }); eg.rotateX(-Math.PI / 2); eg.translate(0, lo - 1.5, 0);
    const p = eg.getAttribute('position').array, nn = eg.getAttribute('normal').array, uu = eg.getAttribute('uv').array;
    const w = new THREE.Color(WALL[(hash(bi, 3) * WALL.length) | 0]).multiplyScalar(0.9 + hash(bi, 11) * 0.2), r = new THREE.Color(ROOF[(hash(bi, 7) * ROOF.length) | 0]).multiplyScalar(0.9 + hash(bi, 13) * 0.2);
    for (let i = 0; i < p.length; i += 3) {
      const top = nn[i + 1] > 0.5;
      if (REAL && top) { RP.push(p[i], p[i + 1], p[i + 2]); RN.push(nn[i], nn[i + 1], nn[i + 2]); RC.push(r.r, r.g, r.b); RU.push(p[i] * 0.36, p[i + 2] * 0.36); continue; }
      P.push(p[i], p[i + 1], p[i + 2]); Nn.push(nn[i], nn[i + 1], nn[i + 2]); col.copy(top ? r : w); Cc.push(col.r, col.g, col.b);
      const q = (i / 3) * 2; if (top) Uv.push(0.03, 0.03); else Uv.push(uu[q] / 4, uu[q + 1] / 3);
    }
    eg.dispose();
    const ins = D.bi && D.bi[bi];
    if (ins) { // segundo nivel de cubierta (más oscuro) y chimenea
      const ip = []; for (let i = 0; i < ins.length; i += 2) ip.push(new THREE.Vector2(ins[i], -ins[i + 1]));
      const rg = new THREE.ExtrudeGeometry(new THREE.Shape(ip), { depth: 1.5, bevelEnabled: false }); rg.rotateX(-Math.PI / 2); rg.translate(0, hi + h, 0);
      const rp = rg.getAttribute('position').array, rn = rg.getAttribute('normal').array, rc = r.clone().multiplyScalar(0.82);
      for (let i = 0; i < rp.length; i += 3) { if (REAL) { RP.push(rp[i], rp[i + 1], rp[i + 2]); RN.push(rn[i], rn[i + 1], rn[i + 2]); RC.push(rc.r, rc.g, rc.b); RU.push(rp[i] * 0.36 + rp[i + 1] * 0.2, rp[i + 2] * 0.36 + rp[i + 1] * 0.2); } else { P.push(rp[i], rp[i + 1], rp[i + 2]); Nn.push(rn[i], rn[i + 1], rn[i + 2]); Cc.push(rc.r, rc.g, rc.b); Uv.push(0.03, 0.03); } }
      rg.dispose();
      if (hash(bi, 17) < 0.4) { let cx = 0, cz = 0; for (let i = 0; i < ins.length; i += 2) { cx += ins[i]; cz += ins[i + 1]; } cx /= ins.length / 2; cz /= ins.length / 2;
        const bg = new THREE.BoxGeometry(0.8, 1.9, 0.8).toNonIndexed(); bg.translate(cx + (hash(bi, 19) - 0.5) * 2, hi + h + 1.5 + 0.8, cz + (hash(bi, 23) - 0.5) * 2);
        const bp = bg.getAttribute('position').array, bn = bg.getAttribute('normal').array, sc = new THREE.Color(0x8a7a6a);
        for (let i = 0; i < bp.length; i += 3) { P.push(bp[i], bp[i + 1], bp[i + 2]); Nn.push(bn[i], bn[i + 1], bn[i + 2]); Cc.push(sc.r, sc.g, sc.b); Uv.push(0.03, 0.03); } bg.dispose(); }
    }
    for (let i = 0; i < pts.length; i++) { // segmentos del perímetro
      const a = pts[i], c = pts[(i + 1) % pts.length]; addSeg([a[0], a[1], c[0], c[1]]);
    }
  });
  if (enReserva) [P, Nn, Cc, Uv, RP, RN, RC, RU, ...otra] = [...otra, P, Nn, Cc, Uv, RP, RN, RC, RU];
  const monta = ([P, Nn, Cc, Uv, RP, RN, RC, RU], reserva) => {
    if (!P.length) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2));
  const bm = new THREE.Mesh(geo, REAL ? new THREE.MeshStandardMaterial({ vertexColors: true, map: facade, roughness: 0.92, metalness: 0 }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, map: facade })); bm.castShadow = bm.receiveShadow = true; scene.add(bm); if (reserva) RESERVA.push(bm);
  if (REAL && RP.length) { const rg2 = new THREE.BufferGeometry(); rg2.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg2.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3)); rg2.setAttribute('color', new THREE.Float32BufferAttribute(RC, 3)); rg2.setAttribute('uv', new THREE.Float32BufferAttribute(RU, 2));
    const rm2 = new THREE.Mesh(rg2, new THREE.MeshStandardMaterial({ vertexColors: true, map: tileTex, roughness: 0.85, metalness: 0 })); rm2.castShadow = rm2.receiveShadow = true; scene.add(rm2); if (reserva) RESERVA.push(rm2); }
  };
  monta([P, Nn, Cc, Uv, RP, RN, RC, RU], false); monta(otra, true);
}
const cercaDeCalle = (() => { // cualquier calle o camino dibujado (también pistas y senderos): margen = medio ancho + 1,8 m
  const segs = []; D.roads.forEach(([c, pts]) => { const hw = WID[c] / 2 + 1.8; for (let i = 0; i + 3 < pts.length; i += 2) segs.push([pts[i], pts[i + 1], pts[i + 2], pts[i + 3], hw]); });
  return (x, z) => { for (const [ax, az, bx, bz, hw] of segs) { if (x < Math.min(ax, bx) - hw || x > Math.max(ax, bx) + hw || z < Math.min(az, bz) - hw || z > Math.max(az, bz) + hw) continue; const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < hw) return true; } return false; };
})();
{ // árboles (no en calzada ni a menos de 7 m del eje del circuito)
  const keep = []; for (let i = 0; i < D.t.length; i += 2) {
    const x = D.t[i], z = D.t[i + 1]; if (cercaDeCalle(x, z)) continue;
    let near = false; for (let k = 0; k < NC && !near; k++) { const dx = CIR[k * 2] - x, dz = CIR[k * 2 + 1] - z; if (dx * dx + dz * dz < 49) near = true; } if (!near) keep.push(x, z);
  }
  const n = keep.length / 2, mt = new THREE.Matrix4(), col = new THREE.Color();
  const mk3 = (geo, color, cast) => { const m = new THREE.InstancedMesh(geo, lamb(color), n); m.castShadow = cast; m.instanceMatrix.setUsage(THREE.StaticDrawUsage); scene.add(m); return m; };
  const trunk = mk3(new THREE.CylinderGeometry(0.28, 0.36, 1.8, REAL ? 8 : 5).translate(0, 0.9, 0), 0x5a4129, true), c1 = mk3(new THREE.ConeGeometry(2.4, 4.2, REAL ? 12 : 6).translate(0, 3.6, 0), 0xffffff, true), c2 = mk3(new THREE.ConeGeometry(1.7, 3.6, REAL ? 12 : 6).translate(0, 6.0, 0), 0xffffff, true);
  for (let i = 0; i < n; i++) { const x = keep[i * 2], z = keep[i * 2 + 1], sc = 0.8 + hash(i, 5) * 0.7; mt.makeScale(sc, sc, sc).setPosition(x, ground(x, z), z); trunk.setMatrixAt(i, mt); c1.setMatrixAt(i, mt); c2.setMatrixAt(i, mt);
    const gl = 0.85 + hash(i, 8) * 0.3; col.setRGB(0.20 * gl, 0.44 * gl, 0.2 * gl); c1.setColorAt(i, col); col.setRGB(0.24 * gl, 0.5 * gl, 0.22 * gl); c2.setColorAt(i, col); }
  console.log('árboles', D.t.length / 2, '->', n);

}
{ // postes del arco de salida
  const x0 = CIR[0], z0 = CIR[1], dx = CIR[2] - x0, dz = CIR[3] - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, y = ground(x0, z0);
  const mat = lamb(0xffffff);
  [-4.5, 4.5].forEach((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 0.6), mat); p.position.set(x0 + nx * s, y + 3.5, z0 + nz * s); scene.add(p); });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 9.6), lamb(0xc0261a)); bar.position.set(x0, y + 6.8, z0); bar.rotation.y = Math.atan2(nx, nz); scene.add(bar);
}
// coche
const car = new THREE.Group(); let carObj = null, CFG = CARS.find((c) => c.id === (() => { try { return localStorage.getItem('sep3d_juego_coche'); } catch (e) { return null; } })()) || CARS[0];
function ponCoche(cfg) {
  CFG = cfg; try { localStorage.setItem('sep3d_juego_coche', cfg.id); } catch (e) { /* sin almacenamiento */ }
  if (carObj) { car.remove(carObj.group); carObj.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  carObj = buildCar(cfg); car.add(carObj.group); miniPonCoche();
}
// mini visor del coche (fondo del cuadro de selección): segundo renderer pequeño con el coche girando
const MINI = { r: null, sc: null, cam: null, obj: null, w: 0, h: 0 };
function miniPonCoche() {
  if (!MINI.sc) return;
  if (MINI.obj) { MINI.sc.remove(MINI.obj.group); MINI.obj.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  MINI.obj = buildCar(CFG); MINI.sc.add(MINI.obj.group);
}
function miniRender(now) {
  const cv = $('lcv'); if (!cv || $('listo').hidden) return;
  if (!MINI.r) {
    try { MINI.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { MINI.r = null; cv.style.display = 'none'; MINI.fallo = true; return; }
    MINI.r.setClearColor(0x000000, 0); MINI.r.outputColorSpace = THREE.SRGBColorSpace; MINI.r.toneMapping = THREE.ACESFilmicToneMapping; MINI.r.toneMappingExposure = 1.1;
    MINI.sc = new THREE.Scene(); MINI.sc.add(new THREE.HemisphereLight(0xdfeaff, 0x6a5c44, 2.2)); const d = new THREE.DirectionalLight(0xfff1d6, 3.4); d.position.set(-4, 7, 5); MINI.sc.add(d); const d2 = new THREE.DirectionalLight(0x9ab8ff, 1.2); d2.position.set(5, 3, -6); MINI.sc.add(d2);
    MINI.cam = new THREE.PerspectiveCamera(28, 2, 0.1, 60); miniPonCoche();
  }
  if (MINI.fallo) return;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (w !== MINI.w || h !== MINI.h) { MINI.w = w; MINI.h = h; MINI.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); MINI.r.setSize(w, h, false); MINI.cam.aspect = w / h; MINI.cam.updateProjectionMatrix(); }
  const a = now * 0.0005, R = 7.4 * Math.max(1, 2.1 / MINI.cam.aspect);
  MINI.obj.group.rotation.y = a; MINI.cam.position.set(0, 2.2, R); MINI.cam.lookAt(0, 0.55, 0); MINI.r.render(MINI.sc, MINI.cam);
}
ponCoche(CFG);
scene.add(car);
const fx = crearFX(scene, ground), snd = crearSonido(), fuegos = crearFuegos(scene, ground);
let USER = null; try { if (/[?&]previa/.test(location.search) && localStorage.getItem('sep3d_editor')) USER = JSON.parse(localStorage.getItem('sep3d_editor')); else { const r = await fetch('elementos.json?v=' + Date.now()); if (r.ok) USER = await r.json(); } } catch (e) { /* sin elementos del editor */ }
const EXTRAS = buildExtras({ scene, CIR, NC, ground, hash, SEG, CELL, ck, addSeg, user: USER, PL }); console.log('extras', EXTRAS.apex, EXTRAS.fences);
const AMB = buildAmbiente({ scene, CIR, NC, ground, hash, addSeg, X: EXTRAS, onRoad, user: USER }); console.log('ambiente', JSON.stringify(AMB.info));
if (/[?&]layout/.test(location.search)) { const Lr = {}; for (const k in AMB.layout) { const seen = new Set(); Lr[k] = AMB.layout[k].map((q) => [Math.round(q[0]), Math.round(q[1])]).filter((q) => { const key = q.join(','); if (seen.has(key)) return false; seen.add(key); return true; }); } fetch('http://127.0.0.1:8001/guardar-layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Lr) }).then(() => console.log('layout guardado')).catch(() => {}); }
try { const Lr = {}; for (const k in AMB.layout) Lr[k] = AMB.layout[k].map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]); localStorage.setItem('sep3d_layout', JSON.stringify(Lr)); } catch (e) { /* sin almacenamiento */ }

const MUROS = PL.muros(scene, addSeg, (x, z) => EXTRAS.dSeg(x, z) > 0.4); console.log('muros', MUROS.length);

// ---------------------------------------------------------------- estado de carrera
const st = { x: 0, z: 0, th: 0, vx: 0, vz: 0, steer: 0, pitchUp: new THREE.Vector3(0, 1, 0), phase: 'load', t0: 0, time: 0, prog: 0, idx: 0, lap: 1, laps: [], wrong: 0, count: 0, camInit: false };
const keys = {}, touch = { l: false, r: false, g: false, b: false };
function gearInfo(sp, vf, thr) {
  const seg = CFG.vmax / 5, g = Math.min(4, Math.floor(sp / seg)), fr = Math.max(0, Math.min(1, (sp - g * seg) / seg)), rpm = g === 0 ? 0.2 + 0.8 * fr : 0.45 + 0.55 * fr;
  return { gear: vf < -0.5 ? 'R' : sp < 0.6 && !thr ? 'N' : String(g + 1), rpm: sp < 0.6 ? (thr ? 0.35 : 0.18) : rpm };
}
function rescue() { // volver a la pista en el punto más cercano del circuito, mirando hacia delante
  const k = st.idx, nx = (k + 2) % NC; st.x = CIR[k * 2]; st.z = CIR[k * 2 + 1]; st.th = Math.atan2(CIR[nx * 2 + 1] - st.z, CIR[nx * 2] - st.x);
  st.vx = st.vz = 0; st.steer = 0; st.stuck = 0; st.wrong = 0; st.camInit = false; st.salto = null; st.vfly = st.fly = false; st.air = 0; st.gyp = undefined;
}
function penaliza(k) { // fuera por un desnivel de más de 5 m: a la carretera y 10 segundos
  st.prog -= ((st.idx - k + NC * 1.5) % NC) - NC / 2; st.idx = k; rescue(); st.t0 -= 10000; snd.thump(6); flash('¡Te has salido! +10 s');
}
function reset() {
  const k = NC - 3, nxt = (k + 1) % NC; st.x = CIR[k * 2]; st.z = CIR[k * 2 + 1]; st.th = Math.atan2(CIR[nxt * 2 + 1] - st.z, CIR[nxt * 2] - st.x);
  st.vx = st.vz = 0; st.steer = 0; st.idx = k; st.prog = -3; st.lap = 1; st.laps = []; st.time = 0; st.wrong = 0; st.phase = 'ready'; st.count = 0; st.odo = 0; st.camInit = false; st.done = false; st.stuck = 0; st.salto = null; st.paused = false; $('nombre').hidden = true; $('otra').hidden = true; st.preguntar = false; st.luz = 0; $('semaforo').style.display = 'none';
  $('msg').textContent = ''; $('sub').textContent = ''; $('listo').hidden = false; $('semaforo').style.display = 'none'; pintaListo();
}
function pintaListo() {
  const i = CARS.indexOf(CFG); $('lcar').textContent = CFG.nombre; $('ldesc').textContent = CFG.desc; $('lnum').textContent = `${i + 1}/${CARS.length}`;
  $('lstats').innerHTML = STAT_NAMES.map((n, k) => `<div><span>${n}</span><b>${'■'.repeat(CFG.stats[k])}<i>${'■'.repeat(5 - CFG.stats[k])}</i></b></div>`).join('');
  const r = rank.lista[0]; $('lrec').innerHTML = r ? `Récord con este coche: <b>${fmt(r.t)}</b> · ${esc(r.n)}` : 'Aún no hay récord con este coche: ¡sé el primero!'; $('lmodo').textContent = rank.modo === 'global' ? '🌍 ranking general' : '💾 ranking en este navegador';
}
async function cambiaCoche(d) { ponCoche(CARS[(CARS.indexOf(CFG) + d + CARS.length) % CARS.length]); pintaListo(); await rank.usa(CFG.id); pintaListo(); }
function empezar() { if (st.phase !== 'ready') return; $('listo').hidden = true; st.phase = 'count'; cd0 = 0; st.luz = 0; snd.start(); }
const best = () => rank.mejor();
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function setPause(on) { if (on && st.phase === 'race' && !st.paused) { st.paused = true; st.pausedAt = performance.now(); } else if (!on && st.paused) { st.paused = false; st.t0 += performance.now() - st.pausedAt; } }
function pintaTop(hl) {
  const a = rank.lista; let h = '';
  for (let i = 0; i < 5; i++) { const r = a[i]; h += r ? `<tr class="${i === hl ? 'hl' : ''}"><td>${i + 1}</td><td>${esc(r.n)}</td><td>${fmt(r.t)}</td><td class="fe">${esc((r.f || '').split('-').reverse().join('/'))}</td></tr>` : `<tr class="vacio"><td>${i + 1}</td><td>---</td><td>-:--.--</td><td></td></tr>`; }
  $('top5t').innerHTML = h;
  $('top5h').textContent = (rank.modo === 'global' ? '🌍 ' : '🏆 ') + CFG.nombre;
  $('top5n').textContent = rank.modo === 'global' ? '3 vueltas · compartido con todos los jugadores' : '3 vueltas · sin conexión con el ranking general: se guarda solo en este navegador';
}
async function mostrarTop(hl = -1) { pintaTop(hl); $('top5').hidden = false; setPause(true); await rank.cargar(); if (!$('top5').hidden) pintaTop(hl); }
const cerrarTop = () => { $('top5').hidden = true; setPause(false); if (st.phase === 'done' && st.preguntar) preguntaOtra(); };
function preguntaOtra() { if (st.phase !== 'done' || !$('nombre').hidden) return; st.preguntar = false; $('otra').hidden = false; }
function otraSi() { $('otra').hidden = true; cd0 = 0; reset(); }
function otraNo() { $('otra').hidden = true; salir(); }
async function guardarNombre() {
  if ($('nombre').hidden || st.guardando) return; st.guardando = true; $('nok').disabled = true;
  const n = $('ninp').value.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().toUpperCase().slice(0, 10) || 'ANÓNIMO';
  const i = await rank.guarda(n, st.finTime); st.guardando = false; $('nok').disabled = false; $('nombre').hidden = true; mostrarTop(i);
}
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };

// saltos en los cambios de rasante: si el terreno cae más deprisa que una trayectoria balística, el coche despega.
// st.vfly = trayectoria balística en curso; st.fly = en el aire de verdad (>25 cm): solo entonces pierde control y cabecea.
const GSALTO = 18;
const GOLPE_SALTO = 14, ALTO_MURO = 1.0, CAIDA_MAX = 5; // m/s contra el muro para saltarlo; m
function vert(dt, gy) {
  if (!(dt > 0) || st.phase !== 'race' || st.paused || st.gyp === undefined || (Math.abs(gy - st.gyp) > 3 && !st.salto)) { st.gyp = gy; st.ya = gy; st.vfly = false; st.fly = false; st.vy = 0; st.gvs = 0; st.air = 0; return; }
  const gv = (gy - st.gyp) / dt; st.gyp = gy;
  if (st.vfly) {
    const air = st.ya - gy; st.vy -= GSALTO * (air > 1.6 ? 2.2 : 1) * dt; st.ya += st.vy * dt; st.peak = Math.max(st.peak || 0, st.ya - gy);
    if (st.ya <= gy) { const imp = Math.max(0, gv - st.vy), big = st.peak > 0.4; st.vfly = false; st.ya = gy; st.gvs = gv; if (big && imp > 2.5) { if (st.fx) st.fx.hit = Math.max(st.fx.hit || 0, imp * 0.5); snd.thump(Math.min(8, imp * 0.5)); fx.puff(st.x, gy, st.z); st.vx *= 0.97; st.vz *= 0.97; st.saltos = (st.saltos || 0) + 1; } }
  } else {
    const yb = st.ya + st.gvs * dt - 0.5 * GSALTO * dt * dt;
    if (Math.hypot(st.vx, st.vz) > 13 && gy < yb - 0.004) { st.vfly = true; st.vy = Math.min(st.gvs, 8); st.ya = yb; st.peak = 0; } else { st.ya = gy; st.gvs += (gv - st.gvs) * Math.min(1, 25 * dt); }
  }
  st.air = st.vfly ? Math.max(0, st.ya - gy) : 0; st.fly = st.air > 0.25;
}
function sueloCoche() { // sobre la carretera, las pendientes se miden solo con la rasante (sin lo que hay tras el muro)
  const p = PL.proj(st.x, st.z); if (!p || p.d > PL.PLANO) return ground;
  return (x, z) => { const q = PL.proj(x, z); return q ? q.h : ground(x, z); };
}
function step(dt) {
  const f = [Math.cos(st.th), Math.sin(st.th)];
  let thr = (keys.ArrowUp || keys.w || touch.g) ? 1 : 0, brk = (keys.ArrowDown || keys.s || touch.b) ? 1 : 0;
  const str = (((keys.ArrowRight || keys.d || touch.r) ? 1 : 0) - ((keys.ArrowLeft || keys.a || touch.l) ? 1 : 0)) * (st.fly ? 0.25 : 1);
  if (st.phase !== 'race' || st.fly) { thr = brk = 0; }
  st.steer += (str - st.steer) * Math.min(1, 7 * dt);
  const road = onRoad(st.x, st.z), vf = st.vx * f[0] + st.vz * f[1];
  const vmax = road ? CFG.vmax : CFG.vmaxOff;
  let a = 0;
  if (thr) a += vf < vmax ? CFG.acc : 0; if (brk) a += vf > 0.5 ? -46 : (vf > -9 ? -13 : 0);
  const e = 3; // pendiente: cuesta arriba frena, abajo empuja
  const suelo = sueloCoche(), dh = (suelo(st.x + f[0] * e, st.z + f[1] * e) - suelo(st.x - f[0] * e, st.z - f[1] * e)) / (2 * e);
  a += -9.8 * dh * 0.55;
  a -= vf * (road ? 0.16 : CFG.dragOff) + Math.sign(vf) * 0.6;
  const dvf = a * dt;
  // velocidad: componente longitudinal + lateral con agarre
  let lx = st.vx - f[0] * vf, lz = st.vz - f[1] * vf; const slip0 = Math.hypot(lx, lz);
  const grip = (keys[' '] ? 1.4 : road ? CFG.grip : CFG.gripOff); const kk = Math.exp(-grip * dt); lx *= kk; lz *= kk;
  const nvf = vf + dvf; st.vx = f[0] * nvf + lx; st.vz = f[1] * nvf + lz;
  const sp = Math.hypot(st.vx, st.vz);
  st.th += st.steer * Math.min(1.5, Math.abs(nvf) / 7) * (nvf >= 0 ? 1 : -1) * (1.7 * CFG.giro / (1 + sp / 30)) * dt * (keys[' '] ? 1.5 : 1);
  st.x += st.vx * dt; st.z += st.vz * dt;
  // colisiones con edificios (dos círculos, delantero y trasero)
  const R = 1.25; let hit = 0;
  for (const off of [1.1, -1.1]) {
    for (let it = 0; it < 2; it++) {
      const cx = st.x + Math.cos(st.th) * off, cz = st.z + Math.sin(st.th) * off, i = Math.floor((cx + HALF) / CELL), j = Math.floor((cz + HALF) / CELL);
      for (let ii = i - 1; ii <= i + 1; ii++) for (let jj = j - 1; jj <= j + 1; jj++) {
        const ss = SEG.get(ck(ii, jj)); if (!ss) continue;
        for (const [ax, az, bx, bz, muro] of ss) {
          if (muro && (st.salto || (st.air || 0) > ALTO_MURO)) continue;
          const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((cx - ax) * ex + (cz - az) * ez) / l2)), px = ax + ex * t, pz = az + ez * t;
          let nx = cx - px, nz = cz - pz, d = Math.hypot(nx, nz); if (d >= R || d < 1e-4) continue;
          nx /= d; nz /= d; st.x += nx * (R - d); st.z += nz * (R - d);
          const vn = st.vx * nx + st.vz * nz;
          if (muro && muro.baja && st.phase === 'race' && vn < -GOLPE_SALTO) { st.salto = { t: 0, k: st.idx, h: muro.h }; st.vfly = true; st.vy = 4; st.ya = muro.h + 1.1; st.peak = 1; st.gyp = ground(st.x, st.z); snd.thump(6); st.x -= nx * (R - d); st.z -= nz * (R - d); continue; }
          if (vn < 0) { st.vx -= 1.25 * vn * nx; st.vz -= 1.25 * vn * nz; hit = Math.max(hit, -vn); }
        }
      }
    }
  }
  if (st.phase === 'race') st.odo += Math.hypot(st.vx, st.vz) * dt;
  st.fx = { road, thr, brk, slip: slip0, vf: nvf, sp: Math.hypot(st.vx, st.vz), hit: Math.max(hit, (st.fx && st.fx.hit) || 0) }; st.slide = !!keys[' '] && st.fx.sp > 6; if (hit > 2.5) snd.thump(hit);
  if (hit > 0) { const k2 = Math.max(0.55, 1 - hit * 0.035); st.vx *= k2; st.vz *= k2; } // el golpe frena según su fuerza, rozar apenas frena
  const lim = HALF - 25; st.x = Math.max(-lim, Math.min(lim, st.x)); st.z = Math.max(-lim, Math.min(lim, st.z));
  if (st.salto) { // ha saltado el muro
    st.salto.t += dt; const caida = st.salto.h - ground(st.x, st.z);
    if (caida > CAIDA_MAX && (!st.vfly || st.salto.t > 1.2)) penaliza(st.salto.k);
    else if (!st.vfly && st.salto.t > 0.6) st.salto = null;
  } else if (st.phase === 'race') { const p = PL.proj(st.x, st.z); if ((!p || p.d > PL.PLANO) && PL.H[st.idx] - ground(st.x, st.z) > CAIDA_MAX) penaliza(st.idx); }
  // progreso sobre el circuito (ventana alrededor del índice actual)
  let bi = st.idx, bd = 1e18;
  for (let o = -6; o <= 45; o++) { const k = (st.idx + o + NC) % NC, d = (CIR[k * 2] - st.x) ** 2 + (CIR[k * 2 + 1] - st.z) ** 2; if (d < bd) { bd = d; bi = k; } }
  if (bd < 40 * 40) {
    let dlt = bi - st.idx; if (dlt > NC / 2) dlt -= NC; if (dlt < -NC / 2) dlt += NC;
    st.prog += dlt; st.idx = bi; st.wrong = dlt < 0 ? st.wrong + dt : Math.max(0, st.wrong - dt * 2);
  }
  if (st.phase === 'race') { st.stuck = sp < 1.5 && (thr || brk) ? st.stuck + dt : 0; $('sub').textContent = st.stuck > 2.5 ? 'Atascado: pulsa T para volver a la pista' : $('sub').textContent === 'Atascado: pulsa T para volver a la pista' ? '' : $('sub').textContent; }
  $('wrong').style.display = st.wrong > 0.8 && st.phase === 'race' ? 'block' : 'none';
  if (st.phase === 'race') {
    st.time = (performance.now() - st.t0) / 1000;
    const lapNow = Math.min(LAPS, Math.floor(Math.max(0, st.prog) / NC) + 1);
    if (lapNow > st.lap) { st.laps.push(st.time - (st.laps.reduce((s, v) => s + v, 0))); st.lap = lapNow; flash(`Vuelta ${st.laps.length}: ${fmt(st.laps[st.laps.length - 1])}`); { const tl = Math.hypot(CIR[2] - CIR[0], CIR[3] - CIR[1]) || 1; fuegos.lanzar(CIR[0], CIR[1], (CIR[2] - CIR[0]) / tl, (CIR[3] - CIR[1]) / tl, false); } }
    if (st.prog >= LAPS * NC) finish();
  }
}
let flashT = 0; function flash(t) { $('sub').textContent = t; flashT = 2.5; }
function drawDash(sp) {
  const c = $('dash'), g = c.getContext('2d'), vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), gi = gearInfo(sp, vf, st.fx && st.fx.thr);
  g.clearRect(0, 0, 150, 60); g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 150, 60); g.fillStyle = '#a98a5b'; g.fillRect(0, 0, 150, 2); g.fillRect(0, 58, 150, 2); g.fillRect(0, 0, 2, 60); g.fillRect(148, 0, 2, 60);
  const kmh = String(Math.round(sp * 3.6)).padStart(3, ' '); pixText(g, kmh, 8, 6, 4, '#efeae2'); pixText(g, 'KM/H', 8, 37, 1, '#8d8a82');
  g.fillStyle = '#1b2230'; g.fillRect(90, 5, 28, 32); pixText(g, gi.gear, 94, 9, 4, '#ffd23f'); pixText(g, 'MARCHA', 82, 41, 1, '#8d8a82');
  pixText(g, 'RPM', 121, 5, 1, '#8d8a82'); const segs = 10, lit = Math.round(gi.rpm * segs);
  for (let i = 0; i < segs; i++) { g.fillStyle = i < lit ? (i < 6 ? '#3ddc6a' : i < 8 ? '#ffd23f' : '#ff3b2a') : '#222a38'; g.fillRect(122, 40 - i * 3, 22, 2); }
  pixText(g, (st.odo / 1000).toFixed(3) + ' KM', 8, 48, 1, '#a98a5b'); st.rpm = gi.rpm;
}
// ---- estilo realista: cuentavueltas redondo, reloj y notas de ritmo
function drawGauge(sp) {
  const c = $('gauge'), g = c.getContext('2d'), vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), gi = gearInfo(sp, vf, st.fx && st.fx.thr); st.rpm = gi.rpm;
  const W = c.width, cx = W / 2, cy = W / 2, r = W * 0.40, a0 = Math.PI * 0.75, sw = Math.PI * 1.5;
  g.clearRect(0, 0, W, W);
  const bg = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.25); bg.addColorStop(0, 'rgba(20,24,30,0.92)'); bg.addColorStop(1, 'rgba(8,10,14,0.92)'); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, r * 1.17, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * 1.17, 0, 7); g.stroke();
  g.lineCap = 'round'; g.lineWidth = W * 0.045; g.strokeStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.arc(cx, cy, r, a0, a0 + sw); g.stroke();
  const fr = Math.max(0.01, Math.min(1, gi.rpm)), grd = g.createConicGradient(a0, cx, cy); grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.5, '#ffb347'); grd.addColorStop(0.72, '#ff7a1a'); grd.addColorStop(0.75, '#ff2a1a'); grd.addColorStop(1, '#ff2a1a');
  g.strokeStyle = grd; g.beginPath(); g.arc(cx, cy, r, a0, a0 + sw * fr); g.stroke();
  g.lineCap = 'butt'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = a0 + sw * i / 10; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); g.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); g.stroke(); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `italic 900 ${W * 0.27}px 'Arial Black', Impact, system-ui, sans-serif`; g.fillText(String(Math.round(sp * 3.6)), cx, cy + W * 0.06);
  g.fillStyle = '#ff8a1f'; g.font = `italic 900 ${W * 0.13}px 'Arial Black', Impact, system-ui, sans-serif`; g.fillText(gi.gear, cx, cy + W * 0.2);
  g.fillStyle = '#b9b9b9'; g.font = `700 ${W * 0.05}px system-ui, sans-serif`; g.fillText('KM/H', cx, cy + W * 0.27);
  const tag = (txt, x, on) => { g.font = `800 ${W * 0.04}px system-ui, sans-serif`; const w = g.measureText(txt).width + 14; g.fillStyle = on ? '#ff8a1f' : 'rgba(255,255,255,0.12)'; g.fillRect(x - w / 2, W * 0.865, w, W * 0.07); g.fillStyle = on ? '#111' : '#9a9a9a'; g.fillText(txt, x, W * 0.915); };
  tag('FRENO DE MANO', cx - W * 0.13, !!keys[' ']); tag('AUTO', cx + W * 0.19, true);
}
const NOTA_ANG = { 1: 170, 2: 140, 3: 110, 4: 85, 5: 60, 6: 35 };
function dibujaNota(cv2, dir, sev, color) {
  const g = cv2.getContext('2d'), W = cv2.width; g.clearRect(0, 0, W, W); const A = NOTA_ANG[sev] * Math.PI / 180, sx = W * 0.5, sy = W * 0.92, kx = sx, ky = W * 0.5;
  const ex = kx + Math.sin(A) * dir * W * 0.42, ey = ky - Math.cos(A) * W * 0.42;
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = W * 0.14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(kx, ky); g.lineTo(ex, ey); g.stroke();
  const ah = Math.atan2(ey - ky, ex - kx), l = W * 0.2; g.beginPath(); g.moveTo(ex + Math.cos(ah) * l * 0.6, ey + Math.sin(ah) * l * 0.6); g.lineTo(ex + Math.cos(ah + 2.4) * l, ey + Math.sin(ah + 2.4) * l); g.lineTo(ex + Math.cos(ah - 2.4) * l, ey + Math.sin(ah - 2.4) * l); g.closePath(); g.fill();
}
let paceKey = '';
function updatePace() {
  const notes = EXTRAS.notes || []; if (!notes.length) return;
  const idx0 = st.idx, list = notes.map((n) => ({ n, d: (((n.i - idx0) % NC + NC) % NC) * 4 })).filter((o) => o.d > 6).sort((a, b) => a.d - b.d).slice(0, 3);
  list.forEach((o, i) => {
    const el = $('pn' + i); if (!el) return; const key = o.n.i + ':' + i; const nm = o.n.sev === 1 ? (o.n.dir > 0 ? 'HORQUILLA DER.' : 'HORQUILLA IZQ.') : `${o.n.dir > 0 ? 'DERECHA' : 'IZQUIERDA'} ${o.n.sev}`;
    if (el.dataset.k !== key) { el.dataset.k = key; dibujaNota(el.querySelector('canvas'), o.n.dir, o.n.sev, i === 0 ? '#ff8a1f' : '#cfcfcf'); el.querySelector('b').textContent = nm; }
    el.querySelector('small').textContent = `${Math.round(o.d / 10) * 10} M`; if (i === 0) el.querySelector('.bar i').style.width = Math.max(2, Math.min(100, 100 - o.d / 3)) + '%';
  });
}
function drawSemaforo(luces, verde) {
  const c = $('semaforo'), g = c.getContext('2d'); g.clearRect(0, 0, 22, 48);
  g.fillStyle = '#777'; g.fillRect(9, 40, 4, 8); // poste
  g.fillStyle = '#000'; g.fillRect(1, 0, 20, 41); g.fillStyle = '#2b2b30'; g.fillRect(2, 1, 18, 39); g.fillStyle = '#111'; g.fillRect(3, 2, 16, 37);
  for (let i = 0; i < 3; i++) {
    const cy = 8 + i * 12, on = verde || i < luces, col = verde ? '#33ff55' : '#ff2a1a', off = verde ? '#0f3a18' : '#3d0c0c';
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) { g.fillStyle = on ? col : off; g.fillRect(11 + x, cy + y, 1, 1); }
    if (on) { g.fillStyle = verde ? '#b8ffc6' : '#ffb0a8'; g.fillRect(9, cy - 2, 2, 1); g.fillRect(9, cy - 1, 1, 1); }
  }
}
function drawClock() {
  const c = $('clock'), g = c.getContext('2d'), t = Math.max(0, st.time), m = Math.floor(t / 60), sec = Math.floor(t % 60), cs = Math.floor((t * 100) % 100);
  const txt = `${m}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  g.clearRect(0, 0, 140, 46);
  g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 140, 46); g.fillStyle = '#a98a5b'; g.fillRect(0, 0, 140, 2); g.fillRect(0, 44, 140, 2); g.fillRect(0, 0, 2, 46); g.fillRect(138, 0, 2, 46); g.fillRect(2, 29, 136, 1);
  const w = textW(txt, 3); pixText(g, txt, Math.round((140 - w) / 2) + 1, 5, 3, '#3a1c00'); pixText(g, txt, Math.round((140 - w) / 2), 4, 3, st.phase === 'done' ? '#ffd23f' : '#ff8a1f');
  const lt = `VUELTA ${Math.min(st.lap, LAPS)}/${LAPS}`; pixText(g, lt, Math.round((140 - textW(lt, 2)) / 2), 32, 2, '#efeae2');
}
function finish() {
  { const tl = Math.hypot(CIR[2] - CIR[0], CIR[3] - CIR[1]) || 1; fuegos.lanzar(CIR[0], CIR[1], (CIR[2] - CIR[0]) / tl, (CIR[3] - CIR[1]) / tl, true); }
  st.phase = 'done'; st.laps.push(st.time - st.laps.reduce((q, v) => q + v, 0)); const tf = st.time; st.finTime = tf;
  const lapsTxt = st.laps.map((l, i) => `V${i + 1} ${fmt(l)}`).join(' · ');
  $('msg').style.fontSize = ''; $('msg').textContent = '¡META!';
  $('sub').innerHTML = `Tiempo total <b>${fmt(tf)}</b><br>${lapsTxt}<br><br>Comprobando el ranking…`; flashT = 0; st.preguntar = true;
  rank.cargar().then(() => {
    if (st.phase !== 'done' || st.finTime !== tf) return;
    const b = rank.mejor(), nuevo = !b || tf < b, entra = rank.califica(tf);
    $('sub').innerHTML = `Tiempo total <b>${fmt(tf)}</b>${nuevo ? ' · ¡NUEVO RÉCORD!' : entra ? ' · ¡Top 5!' : ` · récord ${fmt(b)}`}<br>${lapsTxt}<br><br>${entra ? '' : '🏆 ver Top 5'}`;
    if (!entra) setTimeout(preguntaOtra, 900);
    if (entra) { $('ntiempo').textContent = fmt(tf); $('ninp').value = ''; $('nombre').hidden = false; setTimeout(() => $('ninp').focus(), 50); }
  });
}
// ---------------------------------------------------------------- bucle
const upV = new THREE.Vector3(0, 1, 0), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), mat4 = new THREE.Matrix4(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function resize() { const PIX = REAL ? 1 : pixSize(), w = Math.max(160, Math.floor(innerWidth / PIX)), h = Math.max(120, Math.floor(innerHeight / PIX)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const mini = $('mini').getContext('2d'); let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
for (let i = 0; i < NC; i++) { bx0 = Math.min(bx0, CIR[i * 2]); bx1 = Math.max(bx1, CIR[i * 2]); bz0 = Math.min(bz0, CIR[i * 2 + 1]); bz1 = Math.max(bz1, CIR[i * 2 + 1]); }
const msc = Math.min(130 / (bx1 - bx0), 130 / (bz1 - bz0)), mx = (x) => 10 + (x - bx0) * msc, mz = (z) => 10 + (z - bz0) * msc;
function drawMini() {
  mini.clearRect(0, 0, 150, 150); mini.lineWidth = 3; mini.strokeStyle = '#e8e8e8'; mini.beginPath();
  for (let i = 0; i <= NC; i++) { const k = i % NC; i ? mini.lineTo(mx(CIR[k * 2]), mz(CIR[k * 2 + 1])) : mini.moveTo(mx(CIR[0]), mz(CIR[1])); } mini.stroke();
  mini.fillStyle = '#111'; mini.fillRect(mx(CIR[0]) - 3, mz(CIR[1]) - 3, 6, 6);
  mini.fillStyle = '#ff3b2a'; mini.beginPath(); mini.arc(mx(st.x), mz(st.z), 4, 0, 7); mini.fill();
}
let last = performance.now(), cd0 = 0;
let alza = 0; // la cámara se levanta hacia el cielo mientras hay fuegos artificiales
let antes = 0; // hora del cuadro anterior, para medir la fluidez
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  if (st.phase === 'ready') miniRender(now);
  if (st.phase === 'count') {
    if (!cd0) cd0 = now; const c = 3 - Math.floor((now - cd0) / 900); $('semaforo').style.display = 'block';
    if (c > 0) { $('msg').textContent = ''; drawSemaforo(4 - c, false); if (st.luz !== c) { st.luz = c; snd.beep(440, 0.18); } }
    else { drawSemaforo(3, true); snd.beep(880, 0.45); $('msg').textContent = '¡YA!'; st.phase = 'race'; st.t0 = performance.now(); st.luz = 0; setTimeout(() => { if (st.phase === 'race') { $('msg').textContent = ''; $('semaforo').style.display = 'none'; } }, 800); cd0 = 0; }
  }
  if (!st.paused && (st.phase === 'race' || st.phase === 'count' || st.phase === 'done')) step(dt);
  if (flashT > 0) { flashT -= dt; if (flashT <= 0 && st.phase === 'race') $('sub').textContent = ''; }
  // coche: posición y orientación sobre el terreno
  const gy = ground(st.x, st.z), e = 2.2, suelo = sueloCoche(); vert(dt, gy); const y = st.vfly ? Math.max(gy, st.ya) : gy;
  tmpA.set(-(suelo(st.x + e, st.z) - suelo(st.x - e, st.z)) / (2 * e), 1, -(suelo(st.x, st.z + e) - suelo(st.x, st.z - e)) / (2 * e)).normalize();
  if (st.fly) { const hs = Math.max(8, Math.hypot(st.vx, st.vz)), m = st.vy / hs; tmpA.set(-Math.cos(st.th) * m, 1, -Math.sin(st.th) * m).normalize(); } // en el aire cabecea según la trayectoria
  st.pitchUp.lerp(tmpA, Math.min(1, (st.fly ? 5 : 10) * dt)).normalize();
  const fw = tmpB.set(Math.cos(st.th), 0, Math.sin(st.th)); fw.addScaledVector(st.pitchUp, -fw.dot(st.pitchUp)).normalize();
  const rt = new THREE.Vector3().crossVectors(fw, st.pitchUp).normalize();
  mat4.makeBasis(fw, st.pitchUp, rt); car.quaternion.setFromRotationMatrix(mat4); car.position.set(st.x, y + 0.1, st.z);
  // cámara
  const sp = Math.hypot(st.vx, st.vz), back = 7.5 + sp * 0.07, hgt = 3.4 + sp * 0.02;
  const cx = st.x - Math.cos(st.th) * back, cz = st.z - Math.sin(st.th) * back, cy = Math.max(ground(cx, cz) + 1.6, y + hgt);
  if (!st.camInit) { camPos.set(cx, cy, cz); st.camInit = true; } else camPos.lerp(tmpB.set(cx, cy, cz), 1 - Math.exp(-7 * dt));
  // ruedas, luces de freno
  if (carObj) { const vfw = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th); carObj.wheels.forEach((w) => { w.spin.rotation.z -= vfw * dt / w.R; if (w.front) w.piv.rotation.y = -st.steer * 0.45; });
    const bk = st.fx && st.fx.brk; carObj.parts.tailL.material.color.set(bk ? 0xff2a1a : 0x7a1010); carObj.parts.tailR.material.color.set(bk ? 0xff2a1a : 0x7a1010); }
  const fr = fx.update(st.paused ? 0 : dt, st, cam, renderer.domElement.height); snd.update(Math.hypot(st.vx, st.vz), st.fx && st.fx.thr ? 1 : 0, st.fx ? st.fx.slip : 0, st.fx ? st.fx.road === false : false, st.phase === 'race' && !st.paused, st.rpm || 0.2);
  if (VISTA) {
    if (!V.init) { V.x = CIR[0]; V.z = CIR[1]; V.init = true; }
    const sp2 = 40 * dt * (1 + V.r / 60), fw = [-Math.cos(V.ang), -Math.sin(V.ang)], rt = [-fw[1], fw[0]];
    if (keys.w || keys.ArrowUp) { V.x += fw[0] * sp2; V.z += fw[1] * sp2; } if (keys.s || keys.ArrowDown) { V.x -= fw[0] * sp2; V.z -= fw[1] * sp2; }
    if (keys.d || keys.ArrowRight) { V.x -= rt[0] * sp2; V.z -= rt[1] * sp2; } if (keys.a || keys.ArrowLeft) { V.x += rt[0] * sp2; V.z += rt[1] * sp2; }
    V.y = ground(V.x, V.z); const cxp = V.x + Math.cos(V.ang) * V.r, czp = V.z + Math.sin(V.ang) * V.r;
    camPos.set(cxp, Math.max(ground(cxp, czp) + 1.8, V.y + V.alt), czp); vistaLook.x = V.x; vistaLook.y = V.y + 1.5; vistaLook.z = V.z; st.camInit = true; car.visible = false;
  } else if (st.phase === 'ready') { const a = (window.__orbit !== undefined ? window.__orbit : now * 0.00035 + 0.6), rr = REAL ? 11.5 : 9.2; camPos.set(st.x + Math.cos(a) * rr, y + 2.4 + Math.sin(now * 0.0007) * 0.3, st.z + Math.sin(a) * rr); st.camInit = true; }
  cam.position.copy(camPos); if (fr.shake > 0) cam.position.add(tmpA.set((Math.random() - 0.5) * fr.shake, (Math.random() - 0.5) * fr.shake, (Math.random() - 0.5) * fr.shake)); if (VISTA) camLook.set(vistaLook.x, vistaLook.y, vistaLook.z); else if (st.phase === 'ready') { const rx = -(st.z - camPos.z), rz = st.x - camPos.x, rl = Math.hypot(rx, rz) || 1; camLook.set(st.x + (rx / rl) * (innerWidth > 700 ? 2.6 : 0), y + (innerWidth > 700 ? 0.8 : 1.9), st.z + (rz / rl) * (innerWidth > 700 ? 2.6 : 0)); } else camLook.set(st.x + Math.cos(st.th) * 7, y + 1.4, st.z + Math.sin(st.th) * 7); if (!VISTA && st.phase !== 'ready') { alza += ((fuegos.activo ? 1 : 0) - alza) * Math.min(1, 2.2 * dt); camLook.y += alza * 6.5; const pc = $('pace'); if (pc) pc.style.opacity = (1 - 0.75 * alza).toFixed(2); } cam.lookAt(camLook);
  cam.fov = st.phase === 'ready' ? 42 : 62 + Math.min(14, sp * 0.35); cam.updateProjectionMatrix();
  { const sx = Math.round(st.x), sz = Math.round(st.z); sun.target.position.set(sx, y, sz); sun.position.set(sx + SUNDIR.x * 450, y + SUNDIR.y * 450, sz + SUNDIR.z * 450); }
  if (typeof sunGlow !== 'undefined') sunGlow.position.copy(cam.position).addScaledVector(SUNDIR, 1150);
  skyDome.position.copy(cam.position); sunDisc.position.copy(cam.position).addScaledVector(SUNDIR, 1180); sunDisc.lookAt(cam.position);
  cloudsRef.children.forEach((c, i) => { c.position.x += (1.2 + (i % 3) * 0.5) * dt; if (c.position.x > 1700) c.position.x = -1700; });
  if (REAL && !VISTA) { if (antes) CAL.mide(now - antes); antes = now; }
  AMB.update(now / 1000);
  if (st.phase === 'race' && !st.paused) { const hits = AMB.golpea(st.x, st.z, st.vx, st.vz, Math.hypot(st.vx, st.vz)); if (hits.length) { st.golpes = (st.golpes || 0) + hits.length; hits.forEach(([hx, hz]) => fx.puff(hx, ground(hx, hz), hz)); snd.thump(1.4); st.vx *= 0.94; st.vz *= 0.94; } }
  { const nb = fuegos.update(st.paused ? 0 : dt, cam, renderer.domElement.height); if (nb) snd.boom(Math.min(0.4, 0.14 + nb * 0.08)); const ds = fuegos.destello, fl = $('flash'); if (fl) { fl.style.opacity = Math.min(0.55, ds.v * 0.6).toFixed(3); if (ds.v > 0.02) fl.style.background = 'radial-gradient(ellipse at 50% 30%, #' + ds.c.toString(16).padStart(6, '0') + ' 0%, transparent 70%)'; } }
  if (REAL && st.phase !== 'ready') cam.rotateZ(-st.steer * Math.min(1, sp / 30) * 0.075); // inclina la cámara en las curvas
  { const spd = $('speed'), sg = spd.getContext('2d'); sg.clearRect(0, 0, spd.width, spd.height); if (st.phase === 'race' && sp > 22) { const W = spd.width, H = spd.height, n = Math.min(40, Math.floor((sp - 22) * 2.4)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r0 = 0.55 + Math.random() * 0.25, l = 0.06 + Math.random() * 0.14 * Math.min(1, (sp - 22) / 14); sg.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.16})`; sg.lineWidth = 1 + Math.random() * 1.6; sg.beginPath(); sg.moveTo(W / 2 + Math.cos(a) * r0 * W * 0.62, H / 2 + Math.sin(a) * r0 * H * 0.62); sg.lineTo(W / 2 + Math.cos(a) * (r0 + l) * W * 0.62, H / 2 + Math.sin(a) * (r0 + l) * H * 0.62); sg.stroke(); } } }
  renderer.render(scene, cam);
  const b = best();
  $('tl').innerHTML = `Récord ${b ? fmt(b) : '—'}`; drawClock();
  if (REAL) { drawGauge(sp); updatePace(); $('rlap').textContent = `VUELTA ${Math.min(st.lap, LAPS)}/${LAPS}`; const t = Math.max(0, st.time); $('rtime').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${String(Math.floor((t * 100) % 100)).padStart(2, '0')}`; $('pace').style.visibility = st.phase === 'ready' ? 'hidden' : 'visible'; $('gauge').style.visibility = st.phase === 'ready' ? 'hidden' : 'visible'; } else drawDash(sp); { const mv = st.phase === 'ready' ? 'hidden' : 'visible'; if ($('mini').style.visibility !== mv) $('mini').style.visibility = mv; }
  drawMini();
}

// ---------------------------------------------------------------- entradas
const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);
addEventListener('keydown', (ev) => {
  const k = norm(ev.key); snd.start();
  if (ev.target && ev.target.tagName === 'INPUT') { if (k === 'Enter') guardarNombre(); return; }
  if (st.phase === 'ready' && !$('listo').hidden) { if (k === 'ArrowLeft' || k === 'a') cambiaCoche(-1); else if (k === 'ArrowRight' || k === 'd') cambiaCoche(1); else if (k === 'Enter' || k === ' ') empezar(); else if (k === 'Escape') salir(); ev.preventDefault(); return; }
  if (!$('otra').hidden) { if (k === 's' || k === 'Enter') otraSi(); else if (k === 'n' || k === 'Escape') otraNo(); return; }
  if (k === 'Escape' && !$('top5').hidden) { cerrarTop(); return; }
  keys[k] = true;
  if (k === 'r') { if ($('nombre').hidden) { cd0 = 0; reset(); } }
  if (k === 't' && st.phase === 'race') rescue();
  if (k === 'm') { snd.toggle(); pintaSnd(); }
  if (k === 'Escape') salir();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) ev.preventDefault();
});
addEventListener('keyup', (ev) => { keys[norm(ev.key)] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
if ('ontouchstart' in window || matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
[['tl2', 'l'], ['tr2', 'r'], ['tg', 'g'], ['tbk', 'b']].forEach(([id, k]) => { const el = $(id); el.addEventListener('pointerdown', (ev) => { touch[k] = true; el.setPointerCapture(ev.pointerId); }); ['pointerup', 'pointercancel'].forEach((t) => el.addEventListener(t, () => { touch[k] = false; })); });
$('rescue').addEventListener('click', () => { if (st.phase === 'race') rescue(); });
$('msg').addEventListener('click', () => { if (st.phase === 'done') { cd0 = 0; reset(); } });
function salir() { if (parent !== window) parent.postMessage({ juego: 'cerrar' }, '*'); else history.back(); }
$('x').onclick = salir;
$('top5btn').onclick = () => { if ($('top5').hidden) mostrarTop(); else cerrarTop(); };
const pintaSnd = () => { $('snd').textContent = snd.muted ? '🔇 SIN SONIDO' : '🔊 SONIDO'; }; pintaSnd(); $('snd').onclick = () => { snd.toggle(); pintaSnd(); };
$('otras').onclick = otraSi; $('otran').onclick = otraNo; $('lprev').onclick = () => cambiaCoche(-1); $('lnext').onclick = () => cambiaCoche(1); $('lgo').onclick = empezar; $('lout').onclick = salir; $('lestilo').textContent = 'GRÁFICOS: ' + (REAL ? 'REALISTA' : 'PIXEL'); $('lestilo').onclick = () => { try { localStorage.setItem('sep3d_juego_estilo', REAL ? 'pixel' : 'real'); } catch (e) { /* sin almacenamiento */ } location.reload(); };
addEventListener('pointerdown', () => snd.start());
$('top5x').onclick = cerrarTop; $('nok').onclick = guardarNombre;

rank.usa(CFG.id).then(pintaListo);
if (VISTA) { // controles de la vista libre + mensajes del editor
  const cvs = $('c'); let dr = null; cvs.addEventListener('pointerdown', (e) => { dr = { x: e.clientX, y: e.clientY }; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener('pointermove', (e) => { if (!dr) return; V.ang -= (e.clientX - dr.x) * 0.008; V.alt = Math.max(2, Math.min(600, V.alt + (e.clientY - dr.y) * 0.25)); dr = { x: e.clientX, y: e.clientY }; });
  cvs.addEventListener('pointerup', () => { dr = null; }); cvs.addEventListener('wheel', (e) => { e.preventDefault(); V.r = Math.max(4, Math.min(700, V.r * (e.deltaY < 0 ? 0.88 : 1.14))); }, { passive: false });
  addEventListener('message', (ev) => { const m = ev.data; if (!m || m.sep3d !== 'vista') return; if (m.recargar) { location.reload(); return; } if (m.x !== undefined) { V.x = m.x; V.z = m.z; V.init = true; } if (m.ang !== undefined) V.ang = m.ang; if (m.r !== undefined) V.r = m.r; if (m.alt !== undefined) V.alt = m.alt; });
  setTimeout(() => { try { parent.postMessage({ sep3d: 'vista-lista' }, '*'); } catch (e) { /* sin padre */ } }, 500);
}
// ---- calidad según el equipo: qué se ve en cada nivel
const sueloSimple = new THREE.MeshLambertMaterial({ map: tex }), sueloFino = suelos[0].material, entorno = scene.environment;
function aplicaCalidad(q) {
  if (!REAL) return;
  const conPueblo = q.pueblo && !!PUEBLO;
  PUEBLO?.objetos.forEach((m) => { m.visible = conPueblo; m.castShadow = q.sombraPueblo; });
  RESERVA.forEach((m) => { m.visible = !conPueblo; });
  AMB.deco.hierba.forEach((m) => { m.visible = q.hierba; }); AMB.deco.rocas.forEach((m) => { m.visible = q.rocas; });
  suelos.forEach((m) => { m.material = q.suelo ? sueloFino : sueloSimple; });
  AMB.deco.gente.forEach(([m, simple, fina]) => { m.geometry = q.extras ? fina : simple; m.castShadow = q.sombraPueblo; });
  scene.environment = q.extras ? entorno : null; cloudsRef.visible = q.extras;
  sun.castShadow = q.sombra > 0;
  if (q.sombra && sun.shadow.mapSize.x !== q.sombra) { sun.shadow.mapSize.set(q.sombra, q.sombra); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pixel)); resize();
  const b = $('calidad'); if (b) b.textContent = `Calidad: ${NOMBRE[CAL.nivel]}${CAL.manual ? '' : ' (automática)'}`;
  renderer.compile(scene, cam); // los sombreadores, de una vez y no al llegar a cada zona
}
if (REAL && !VISTA) {
  const b = document.createElement('button'); b.id = 'calidad'; b.type = 'button';
  b.style.cssText = 'display:block;margin:8px 0 0;padding:6px 10px;font:600 12px ui-monospace,Menlo,monospace;color:#e9ddc2;background:transparent;border:1px solid #a58758;cursor:pointer';
  b.onclick = (e) => { e.stopPropagation(); CAL.siguiente(); b.blur(); if (CAL.ajustes.pueblo && !PUEBLO && !/sinpueblo/.test(location.search)) location.reload(); }; // los edificios reales se cargan al entrar
  $('listo').firstElementChild.appendChild(b);
}
CAL.alCambiar(aplicaCalidad);
// las texturas se suben a la gráfica antes de salir, para que no haya tirones la primera vez que se ve cada zona
scene.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.map) renderer.initTexture(m.map); });
$('load').remove(); reset(); if (VISTA) $('listo').hidden = true; requestAnimationFrame(frame);
window.__juego = { renderer, cam, CAL, PL, MUROS, natural, THREE, scene, car, fuegos, AMB, SEG, CELL, ck, layout: AMB.layout, st, step, onRoad, ground, NC, CIR, rescue, finish, CARS, ponCoche, reset, empezar };
