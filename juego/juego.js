// Carrera por Sepúlveda — prototipo. Mundo en metros: x este, z sur, origen en la plaza de España.
import { rebaja, allana } from './suelo-plaza.js?v=2';
import { crearPanelMeta } from './panelmeta.js?v=4';
import * as THREE from 'three';
import { pixText, textW } from './font.js?v=54';
import { buildExtras } from './extras.js?v=97';
import { crearPlataforma } from './plataforma.js?v=85';
import { rank } from './ranking.js?v=75';
import { RECO } from './recorrido.js?v=4';
import { crearFX } from './fx.js?v=86';
import { crearFuegos } from './fuegos.js?v=54';
import { crearSonido } from './sound.js?v=56';
import { CARS, STAT_NAMES, buildCar } from './cars.js?v=78';
import { REAL, lamb, filtros } from './estilo.js?v=54';
import { buildAmbiente } from './ambiente.js?v=126';
import { cajaDe, mueve } from './choque.js?v=3';
import { LIGERO, CAIDA, apunta, sueltaMallas } from './ligero.js?v=2';
import { encoge, compacta } from './encoge.js?v=3';
import { crearCalidad, NOMBRE, ORDEN, AJUSTES, QUITA, PERDIDA, apuntaPerdida } from './calidad.js?v=16';
import * as CI from './cine.js?v=27';
import { crearReflejo, VIVO } from './reflejo.js?v=7';
import { crearAligera, matricesQuietas } from './aligera.js?v=1';
import { crearFps } from './fps.js?v=5';
import { crearCabeza } from './cabeza.js?v=1';
import * as MA from './materiales.js?v=51';
import * as BO from './bosque.js?v=26';
import { crearMando } from './mando.js?v=8';
import { crearFisica } from './fisica.js?v=106';
import { crearSonidoCine } from './sonido.js?v=52';
import { crearPublico, FLASH } from './publico.js?v=29';
import { crearSalpica, HUELLA } from './salpica.js?v=55';
import { crearCosas } from './cosas.js?v=2';
import { crearVuelco, PENA } from './vuelco.js?v=21';
import { crearDanos, AJUSTE as AJ } from './danos.js?v=10';
import { crearDestrozo } from './destrozo.js?v=8';
import { crearPanel } from './panel-danos.js?v=14';
import { crearAverias } from './averias.js?v=14';
import { crearRestos } from './restos.js?v=5';
import { crearHud } from './hud.js?v=18';
import { crearTiempos, MORADO, VERDE } from './tiempos.js?v=4';
import { crearRally2 } from './rally2/fisica.js?v=108';
import { crearTelemetria } from './rally2/telemetria.js?v=7';
import { crearSierra } from './sierra/fisica.js?v=108';
import { crearTelemetria as telemetriaSierra } from './sierra/telemetria.js?v=7';
import { crearMini } from './mini/fisica.js?v=108';
import { crearC15 } from './c15/fisica.js?v=676540';
import { crearTelemetria as telemetriaC15 } from './c15/telemetria.js?v=676540';
import { crearTelemetria as telemetriaMini } from './mini/telemetria.js?v=7';
import { crearRaid } from './raid/fisica.js?v=108';
import { crearTelemetria as telemetriaRaid } from './raid/telemetria.js?v=7';
import { crearRaptor } from './raptor/fisica.js?v=106';
import { crearTelemetria as telemetriaRaptor } from './raptor/telemetria.js?v=8';
import { KART_VISIBLE } from './kart/modo.js?v=3';
import { crearSustos } from './sustos.js?v=3';
import { crearNotas } from './notas.js?v=3';
import { ponPintadas } from './pintadas.js?v=12';
import { crearRally1 } from './yaris/fisica.js?v=108';
import { crearTelemetria as telemetriaYaris } from './yaris/telemetria.js?v=7';
import { crearFirme, altoManto, altoMonton, MANTO, RELIEVE, MONTONES, posaPintura } from './firme.js?v=7';
import { crearManto } from './manto.js?v=4';
import { crearLiebre } from './liebre.js?v=5';
import { crearRocas } from './rocas.js?v=5';
import { adelanta } from './adelanta.js?v=7';
import { CADA as COCHES_CADA, LIVIANO, MONTADO, cargaCoche, crearAparcados, archivoCoche, archivosCoche } from './coche3d.js?v=126';
document.body.classList.add(REAL ? 'real' : 'pixel');

const $ = (id) => document.getElementById(id);
// ---- modo «vista» (lo usa el editor): cámara libre, sin HUD ni coche; el editor la controla por mensajes
const VISTA = /[?&]vista/.test(location.search), V = { x: 0, z: 0, r: 42, ang: 0.6, alt: 20, y: 0, init: false }, vistaLook = { x: 0, y: 0, z: 0 };
if (VISTA) document.body.classList.add('vista');
let LAPS = 3; /* en línea, la clasificación es de una */ const pixSize = () => (innerWidth > 1100 ? 2 : innerWidth > 700 ? 2.5 : 3);
if (LIGERO && window.__carga) { const c0 = window.__carga; window.__carga = (n, t) => { apunta(Math.round(n) + ' % · ' + t); return c0(n, CAIDA && n < 100 ? t + ' (la otra vez se cerró en el ' + CAIDA + ')' : t); }; }
await window.__carga?.(6, 'Leyendo el trazado');
const D = await (await fetch('datos.json?v=4')).json();
await window.__carga?.(10, 'Levantando el relieve');

const HALF = D.half, STEP = D.step, N = D.n;

// ---------------------------------------------------------------- relieve
const raw = Uint8Array.from(atob(D.h), (c) => c.charCodeAt(0));
const HM = new Float32Array(N * N); { const dv = new DataView(raw.buffer); for (let i = 0; i < N * N; i++) HM[i] = dv.getInt16(i * 2, true) / 10; }
if (REAL) for (let pass = 0; pass < 2; pass++) { const T = HM.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { let a = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) a += T[(j + dj) * N + i + di]; HM[j * N + i] = a / 9; } }
function relieve(x, z) {
  const u = (x + HALF) / STEP, v = (z + HALF) / STEP;
  const i = Math.max(0, Math.min(N - 2, Math.floor(u))), j = Math.max(0, Math.min(N - 2, Math.floor(v))), fx = Math.min(1, u - i), fz = Math.min(1, v - j);
  const a = HM[j * N + i], b = HM[j * N + i + 1], c = HM[(j + 1) * N + i], d = HM[(j + 1) * N + i + 1];
  return a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz;
}
const natural = REAL ? (x, z) => { const h = relieve(x, z); return h - rebaja(x, z, h); } : relieve;
let ground = natural; // hasta leer el circuito; después, el terreno con la carretera a nivel
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// ---------------------------------------------------------------- textura del suelo (calles + circuito)
const SINTEC = matchMedia('(pointer:coarse)').matches, ATASCO = `Atascado: pulsa ${SINTEC ? '↺' : 'T'} para volver a la pista`; if (SINTEC) document.body.classList.add('sintec'); // móvil o tableta: sin indicaciones de teclado
const TEX = REAL && innerWidth > 900 && !LIGERO ? 4096 : 2048, S = TEX / (2 * HALF), MK = 1024, SM = MK / (2 * HALF);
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
const PL = crearPlataforma(natural, CIR, NC); ground = (x, z) => MANTO.t === 'duna' ? PL.ground(x, z) + altoMonton(PL.proj(x, z)) : PL.ground(x, z); // en dunas, los montones de arena levantan el suelo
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
{ const P = PL.boxPoly(); if (P.length) { m.fillStyle = '#fff'; m.beginPath(); P.forEach(([x, z], i) => (i ? m.lineTo((x + HALF) * SM, (z + HALF) * SM) : m.moveTo((x + HALF) * SM, (z + HALF) * SM))); m.fill(); } } // el BOX también es asfalto
const mask = m.getImageData(0, 0, MK, MK).data;
const onRoad = (x, z) => { const i = Math.floor((x + HALF) * SM), j = Math.floor((z + HALF) * SM); return i >= 0 && j >= 0 && i < MK && j < MK && mask[(j * MK + i) * 4] > 100; };

// ---------------------------------------------------------------- escena
const canvas = $('c');
const CAL = crearCalidad(), CINE = REAL && !VISTA, Q = CAL.ajustes; // nivel gráfico según el equipo (solo afecta al estilo realista)
const PUEBLO_ARCHIVO = LIGERO ? 'm/pueblo.bin.gz?v=1' : 'pueblo_' + (Q.fino >= 40 ? 'cine' : Q.fino >= 26 ? 'alta' : 'baja') + '.bin.gz?v=1', PUEBLO_FOTOS = LIGERO ? null : 'pueblo_fotos' + (Q.fino >= 26 ? '' : '_baja') + '.bin?v=1';
LIVIANO.si = ['media', 'baja', 'minima'].includes(CAL.nivel) || /[?&]liviano\b/.test(location.search);
if (CINE && !/sinpueblo|pueblovivo|hornea/.test(location.search)) adelanta(['mat/' + PUEBLO_ARCHIVO, ...(PUEBLO_FOTOS ? ['mat/' + PUEBLO_FOTOS] : [])], archivoCoche((() => { try { return localStorage.getItem('sep3d_juego_coche'); } catch (e) { return ''; } })()), LIVIANO.si); // los archivos grandes se piden ya, a la vez que se levanta el relieve
const renderer = new THREE.WebGLRenderer({ canvas, antialias: REAL && !CINE, powerPreference: 'high-performance' });
if (REAL) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; canvas.style.imageRendering = 'auto'; }
if (CINE) { document.body.classList.add('cine'); renderer.toneMapping = THREE.NoToneMapping; }
renderer.setPixelRatio(REAL ? Math.min(devicePixelRatio || 1, 2) : 1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); const SKY = REAL ? 0xc4d9e8 : 0xd3e4ee; scene.background = new THREE.Color(0x8fbfe6); scene.fog = REAL ? new THREE.FogExp2(SKY, 0.00115) : new THREE.Fog(SKY, 170, 900);
const cam = new THREE.PerspectiveCamera(62, 1, CINE ? 0.06 : 0.5, 1500);
scene.add(new THREE.HemisphereLight(REAL ? 0xcfe4ff : 0xffffff, 0x7a6c50, REAL ? 1.05 : 0.85));
const sun = new THREE.DirectionalLight(0xfff1d6, REAL ? 2.7 : 1.4), SUNDIR = CINE ? CI.SOL.clone() : new THREE.Vector3(-300, 420, -200).normalize(); if (CINE) { sun.color.set(1, 0.79, 0.52); sun.intensity = 4.5; scene.fog = null; } sun.castShadow = true; scene.add(sun, sun.target);
sun.shadow.mapSize.set(CINE ? Q.sombra || 512 : REAL ? 4096 : 2048, CINE ? Q.sombra || 512 : REAL ? 4096 : 2048); const SH = CINE ? Q.lejos : REAL ? 95 : 70; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 20, far: 900 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = REAL ? 0.25 : 0.35; sun.shadow.radius = REAL ? 3 : 1; if (CINE) { sun.shadow.normalBias = 0.10; sun.shadow.bias = -0.0003; }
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

await window.__carga?.(16, 'Cielo y texturas');
if (CINE) { scene.remove(skyDome, sunGlow, sunDisc, clouds); skyDome = await CI.crearCielo(renderer, scene); await MA.cargaMateriales(Math.min(renderer.capabilities.getMaxAnisotropy(), [4, 8, 16][Q.detalle]), Q.detalle); var LLUVIA = CI.crearLluvia(scene, Q.lluvia); scene.children.filter((o) => o.isHemisphereLight).forEach((o) => { o.intensity = 0.10; }); }
if (REAL && !CINE) { // mapa de entorno para los reflejos del coche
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
const tex = new THREE.CanvasTexture(cv); tex.userData.tope = 5e6; tex.colorSpace = THREE.SRGBColorSpace; filtros(tex, renderer.capabilities.getMaxAnisotropy()); tex.flipY = false;
{ // terreno (estilo realista: malla más fina y normales suaves)
  const geo = PL.malla(HALF, REAL ? 5 : STEP, 4, (x, z) => [(x + HALF) / (2 * HALF), (z + HALF) / (2 * HALF)]);
  const mascTex = CINE ? new THREE.CanvasTexture(mk) : null; if (mascTex) mascTex.flipY = false;
  const mat = CINE ? MA.matCampo(tex, mascTex) : REAL ? terrenoMat(tex) : new THREE.MeshLambertMaterial({ map: tex, flatShading: true });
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
let CAPA = null; // arena, dunas o pedregal sobre la carretera (solo con el quad)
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
  const rm = new THREE.Mesh(rg, CINE ? MA.matCalzada() : new THREE.MeshStandardMaterial({ map: at, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); rm.receiveShadow = true; scene.add(rm); if (CINE) CAPA = crearManto(scene, rm, CIR, NC, PL.H, RW, LIGERO || Q.detalle === 0);
}
PL.arcen(scene, CINE ? MA.matArcen() : undefined); PL.acera(scene, CINE ? MA.matSolado : undefined);
await window.__carga?.(34, 'Construyendo Sepúlveda');
// los edificios de la web se cargan si el nivel gráfico los usa; si fallan, quedan las cajas de siempre
let PUEBLO = null, VIOLETA = null; const viol = REAL && NC === 891 ? await import('./violeta.js?v=3') : null; if (viol) try { VIOLETA = await viol.cargaVioleta(); } catch (e) { console.error('violeta', e); } // si no llega, queda la fachada de siempre
const firmaCir = () => { let a = 0; for (let i = 0; i < CIR.length; i++) a = (a * 31 + Math.round(CIR[i] * 10)) | 0; return a; };
if (CINE && VIOLETA && !/sinpueblo|pueblovivo|hornea/.test(location.search)) try { const t0 = performance.now(); PUEBLO = await (await import('./pueblo-hecho.js?v=5')).traePueblo({ archivo: PUEBLO_ARCHIVO, fotos: PUEBLO_FOTOS, scene, firma: firmaCir(), casas: D.b.length, avanza: (f) => window.__carga?.(34 + 17 * f, 'Construyendo Sepúlveda') }); window.__pueblo = { ...PUEBLO.stats, ms: Math.round(performance.now() - t0) }; } catch (e) { console.error('pueblo hecho', e); PUEBLO = null; } // ya construido (en el móvil y en el ordenador); si algo falla, se construye aquí
if (!PUEBLO && REAL && !/sinpueblo/.test(location.search)) { try { const t0 = performance.now(); PUEBLO = await (await import('./pueblo.js?v=21')).crearPueblo({ scene, ground, pl: PL, pintada: PL.pintada(HALF, 5, 4), CIR, NC, casas: D.b, fino: CINE ? Q.fino : 26, sin: VIOLETA ? [viol.RC] : [] }); window.__pueblo = { ...PUEBLO.stats, ms: Math.round(performance.now() - t0) }; if (/hornea/.test(location.search)) { window.__crudo = PUEBLO; window.__firma = firmaCir(); window.__nb = D.b.length; await new Promise(() => {}); } } catch (e) { console.error('pueblo', e); } }
if (CINE && PUEBLO) PUEBLO.objetos.forEach((o) => { if (o.material.isMeshLambertMaterial) o.material = /^casa-/.test(o.material.name) ? MA.matCasa(o.material.name.slice(5)) : o.material.name === 'solado' ? MA.matSolado(o.material) : MA.matEdificio(o.material); });
if (CINE && PUEBLO) PUEBLO.objetos = MA.fundeEdificios(scene, PUEBLO.objetos);
const OCULTAS = CINE && PUEBLO && NC === 891 && !/todo=1/.test(location.search) ? (await import('./ocultas.js?v=3')).crearOcultas(PUEBLO.objetos, CIR, NC, ground) : null;
if (CINE && PUEBLO && NC === 891) console.log('plaza llana', allana(PUEBLO.objetos, relieve));
let ESQ = null; if (CINE && PUEBLO && NC === 891) try { ESQ = await import('./esquinas.js?v=3'); console.log('esquinas', ESQ.redondea(PUEBLO.objetos), 'seto', ESQ.apartaSeto(PUEBLO.objetos, CIR, ground)); } catch (e) { console.error('esquinas', e); } // la punta de una casa, redondeada
let ARCADAS = null; if (CINE && PUEBLO && NC === 891) try { const A = await import('./arcadas.js?v=4'); await A.crearArcadas(scene, Q.fino); console.log('arcadas', A.despeja(PUEBLO.objetos)); ARCADAS = A; } catch (e) { console.error('arcadas', e); } // la esquina de los soportales, a la línea del vecino
let PLAZUELA = null; if (CINE && PUEBLO && NC === 891) try { const Z = await import('./plazuela.js?v=5'); await Z.crearPlazuela(scene, Q.fino); console.log('plazuela', Z.despeja(PUEBLO.objetos)); PLAZUELA = Z; } catch (e) { console.error('plazuela', e); } // la fuente y las casas que la rodean
let QUEDA = null; if (PLAZUELA) try { QUEDA = await import('./queda.js?v=15'); console.log('queda', QUEDA.despeja(PUEBLO.objetos)); } catch (e) { console.error('queda', e); } // La Queda y El Castillo: la fachada de la plaza
let RELOJ = null; if (CINE && PUEBLO && NC === 891) try { const R = await import('./reloj.js?v=4'); await R.crearReloj(scene, Q.fino); console.log('reloj', R.despeja(PUEBLO.objetos)); RELOJ = R; } catch (e) { console.error('reloj', e); } // el edificio del reloj de la plaza, modelado aparte: si no carga, se queda el dibujado
let PERI = null, BAR = null, JUAN = null; if (CINE && PUEBLO && NC === 891) try { const B = await import('./bar.js?v=16'); console.log('bar', B.quitaSombrillas(PUEBLO.objetos, ground)); BAR = B; } catch (e) { console.error('bar', e); } // Bar DeCanto
const MINIS = CINE && PUEBLO ? PUEBLO.objetos.filter((m) => m.userData.mini) : []; // carpintería menuda: solo se dibuja de cerca
const RESERVA = []; // cajas sencillas de las casas que dibuja PUEBLO: se ven si hay que quitarlo
// edificios (una sola malla con colores por vértice) + segmentos para colisiones
const CATASTRO = new Map(), SEG = new Map(), CELL = 16, ck = (i, j) => i * 4096 + j;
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
      const a = pts[i], c = pts[(i + 1) % pts.length], s = [a[0], a[1], c[0], c[1]]; addSeg(s); if (deReserva) CATASTRO.set(bi + ',' + i, s);
    }
  });
  if (enReserva) [P, Nn, Cc, Uv, RP, RN, RC, RU, ...otra] = [...otra, P, Nn, Cc, Uv, RP, RN, RC, RU];
  const monta = ([P, Nn, Cc, Uv, RP, RN, RC, RU], reserva) => {
    if (!P.length) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2));
  const bm = new THREE.Mesh(geo, REAL ? new THREE.MeshStandardMaterial({ vertexColors: true, map: facade, roughness: 0.92, metalness: 0 }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, map: facade })); bm.castShadow = bm.receiveShadow = true; if (CINE) bm.material = MA.matEdificio(bm.material); scene.add(bm); if (reserva) RESERVA.push(bm);
  if (REAL && RP.length) { const rg2 = new THREE.BufferGeometry(); rg2.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg2.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3)); rg2.setAttribute('color', new THREE.Float32BufferAttribute(RC, 3)); rg2.setAttribute('uv', new THREE.Float32BufferAttribute(RU, 2));
    const rm2 = new THREE.Mesh(rg2, new THREE.MeshStandardMaterial({ vertexColors: true, map: tileTex, roughness: 0.85, metalness: 0 })); rm2.castShadow = rm2.receiveShadow = true; if (CINE) rm2.material = MA.matEdificio(rm2.material); scene.add(rm2); if (reserva) RESERVA.push(rm2); }
  };
  monta([P, Nn, Cc, Uv, RP, RN, RC, RU], false); monta(otra, true);
}
let CINE_PX = Q.px, CINE_ARB = null, MATAS = null, LUZ = null;
const cercaDeCalle = (() => { // cualquier calle o camino dibujado (también pistas y senderos): margen = medio ancho + 1,8 m
  const segs = []; D.roads.forEach(([c, pts]) => { const hw = WID[c] / 2 + 1.8; for (let i = 0; i + 3 < pts.length; i += 2) segs.push([pts[i], pts[i + 1], pts[i + 2], pts[i + 3], hw]); });
  return (x, z) => { for (const [ax, az, bx, bz, hw] of segs) { if (x < Math.min(ax, bx) - hw || x > Math.max(ax, bx) + hw || z < Math.min(az, bz) - hw || z > Math.max(az, bz) + hw) continue; const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - ax - ex * t, z - az - ez * t) < hw) return true; } return false; };
})();
{ // árboles (no en calzada ni a menos de 7 m del eje del circuito)
  const keep = []; for (let i = 0; i < D.t.length; i += 2) {
    const x = D.t[i], z = D.t[i + 1]; if (cercaDeCalle(x, z)) continue;
    let near = false; for (let k = 0; k < NC && !near; k++) { const dx = CIR[k * 2] - x, dz = CIR[k * 2 + 1] - z; if (dx * dx + dz * dz < 49) near = true; } if (!near) keep.push(x, z);
  }
  if (CINE) { // encinas, fresnos y arbustos; además, orla de arbolado y matorral a lo largo de la carretera
    const L = []; for (let i = 0; i < keep.length; i += 2) { const x = keep[i], z = keep[i + 1], a = hash(i, 5), tp = a < 0.5 ? 0 : 1; L.push([x, ground(x, z), z, (tp ? 10 : 7.5) * (0.8 + hash(i, 8) * 0.6), tp, hash(i, 9) * 6.28]); }
    CINE_ARB = L; keep.length = 0; }
  const n = keep.length / 2, mt = new THREE.Matrix4(), col = new THREE.Color();
  const mk3 = (geo, color, cast) => { const m = new THREE.InstancedMesh(geo, lamb(color), n); m.castShadow = cast; m.instanceMatrix.setUsage(THREE.StaticDrawUsage); scene.add(m); return m; };
  const trunk = mk3(new THREE.CylinderGeometry(0.28, 0.36, 1.8, REAL ? 8 : 5).translate(0, 0.9, 0), 0x5a4129, true), c1 = mk3(new THREE.ConeGeometry(2.4, 4.2, REAL ? 12 : 6).translate(0, 3.6, 0), 0xffffff, true), c2 = mk3(new THREE.ConeGeometry(1.7, 3.6, REAL ? 12 : 6).translate(0, 6.0, 0), 0xffffff, true);
  for (let i = 0; i < n; i++) { const x = keep[i * 2], z = keep[i * 2 + 1], sc = 0.8 + hash(i, 5) * 0.7; mt.makeScale(sc, sc, sc).setPosition(x, ground(x, z), z); trunk.setMatrixAt(i, mt); c1.setMatrixAt(i, mt); c2.setMatrixAt(i, mt);
    const gl = 0.85 + hash(i, 8) * 0.3; col.setRGB(0.20 * gl, 0.44 * gl, 0.2 * gl); c1.setColorAt(i, col); col.setRGB(0.24 * gl, 0.5 * gl, 0.22 * gl); c2.setColorAt(i, col); }
  console.log('árboles', D.t.length / 2, '->', n);

}
if (!(CINE && NC === 891)) { // arco de salida sencillo; en Sepúlveda, el de meta.js
  const x0 = CIR[0], z0 = CIR[1], dx = CIR[2] - x0, dz = CIR[3] - z0, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, y = ground(x0, z0);
  const mat = lamb(0xffffff);
  [-4.5, 4.5].forEach((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 0.6), mat); p.position.set(x0 + nx * s, y + 3.5, z0 + nz * s); scene.add(p); });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 9.6), lamb(0xc0261a)); bar.position.set(x0, y + 6.8, z0); bar.rotation.y = Math.atan2(nx, nz); scene.add(bar);
}
// coche
await window.__carga?.(52, 'Preparando el coche');
const TIEMPOS = crearTiempos(NC);
const KZ = CINE && KART_VISIBLE ? await import('./kart/index.js?v=11') : null; if (KZ) CARS.push(KZ.FICHA); // kart KZ2: solo donde lo permite kart/modo.js; en la web pública no existe
const FIRME = CINE ? crearFirme(CIR, NC, PL.proj) : null; const HUD = CINE ? crearHud(LAPS, NC, CIR) : null, LIEBRE = crearLiebre(scene, CINE, RECO.sabe), RESTOS = CINE ? crearRestos(scene, ground, (x, z) => onRoad(x, z), (x, z) => (MANTO.t ? altoManto(PL.proj(x, z)) : 0)) : null, SALPICA = CINE ? crearSalpica(scene, PL.proj, 3.7, (q) => { if (q > 0.45) COCHE3D.salpica(q); }, (x, z) => onRoad(x, z), RESTOS) : null, COCHE3D = CINE ? await cargaCoche((() => { try { return localStorage.getItem('sep3d_juego_coche'); } catch (e) { return null; } })() || 'utilitario') : null, FIS = CINE ? crearFisica() : null, SIMS = CINE ? { utilitario: crearRally2(FIS), sierra: crearSierra(FIS), yaris: crearRally1(FIS), mini: crearMini(FIS), c15: crearC15(FIS), raid: crearRaid(FIS), raptor: crearRaptor(FIS), ...(KZ ? { kart: KZ.crearKart(FIS) } : {}) } : {}, TELES = CINE ? { utilitario: crearTelemetria(SIMS.utilitario), sierra: telemetriaSierra(SIMS.sierra), yaris: telemetriaYaris(SIMS.yaris), mini: telemetriaMini(SIMS.mini, FIS), c15: telemetriaC15(SIMS.c15, FIS), raid: telemetriaRaid(SIMS.raid), raptor: telemetriaRaptor(SIMS.raptor), ...(KZ ? { kart: KZ.crearTelemetria(SIMS.kart) } : {}) } : {}; let R2 = null, TELEM = null, oido = null; // física y telemetría del coche elegido
const esR2 = () => !!R2; // cada coche de Cine lleva su propia física: carpetas rally2/ (i20 N) y sierra/
if (CINE) { const ri = FIS.reinicia; FIS.reinicia = () => { ri(); Object.values(SIMS).forEach((s) => s.reinicia()); }; window.__rally2 = SIMS.utilitario; window.__sierra = SIMS.sierra; window.__yaris = SIMS.yaris; window.__mini = SIMS.mini; window.__c15 = SIMS.c15; try { SIMS.c15.modo(localStorage.getItem('sep3d_juego_firme_c15')); } catch (e) { /* sin almacenamiento */ } window.__raid = SIMS.raid; window.__raptor = SIMS.raptor; window.__kart = SIMS.kart; Object.assign(CARS.find((q) => q.id === 'raptor'), { desc: 'Monocilíndrico de 62 CV, tracción trasera y 28 cm de suspensión. El piloto mueve su peso para no volcar. Tecla F: telemetría.' }); try { SIMS.raptor.combustible(localStorage.getItem('sep3d_juego_combustible') ?? undefined); } catch (e) { /* sin almacenamiento */ } Object.assign(CARS.find((q) => q.id === 'raid'), { desc: '1.8 turbo de 390 CV, 4x4 35/65 y 32 cm de suspensión. Pesa más cuanto más combustible lleva. Tecla F: telemetría.' }); try { SIMS.raid.modo(localStorage.getItem('sep3d_juego_firme_raid')); SIMS.raid.combustible(localStorage.getItem('sep3d_juego_combustible') ?? undefined); } catch (e) { /* sin almacenamiento */ } Object.assign(CARS.find((q) => q.id === 'mini'), { desc: '95 CV, 650 kg y tracción delantera. Gas y freno a la vez en la curva: frenada con el pie izquierdo, la zaga gira sola. Tecla F: telemetría.' }); try { SIMS.mini.modo(localStorage.getItem('sep3d_juego_firme_mini')); } catch (e) { /* sin almacenamiento */ } { const c = CARS.find((q) => q.id === 'yaris'), Y = SIMS.yaris; Object.assign(c, { desc: '1.6 turbo de 380 CV con anti-lag, 4x4 sin diferencial central y hasta 540 kg de carga. En las horquillas, freno de mano. Tecla F: telemetría.' }); try { Y.modo(localStorage.getItem('sep3d_juego_firme')); } catch (e) { /* sin almacenamiento */ } } Object.assign(CARS.find((c) => c.id === 'sierra'), { desc: SIMS.sierra.cfg.isSapphire4x4Version ? 'Evolución 4x4 de 1990. 315 CV y 66 % del par atrás. Tecla F: telemetría.' : 'Grupo A de 1987: 315 CV al eje trasero, turbo y 1.120 kg. Dosifica el gas. Tecla F: telemetría.' }); Object.assign(CARS.find((c) => c.id === 'utilitario'), { nombre: 'HYUNDAI i20 N', desc: '290 CV, tracción total y cinco marchas. Tecla F: telemetría.', stats: [5, 5, 4, 3] }); }
if (!CINE) CARS.splice(CARS.findIndex((q) => q.id === 'raptor'), 1); // con gráficos clásicos no hay modelo de quad
const car = new THREE.Group(); car.userData.sinBulto = true; let carObj = null, CFG = CARS.find((c) => c.id === (() => { try { return localStorage.getItem('sep3d_juego_coche'); } catch (e) { return null; } })()) || CARS[0];
// tierra o asfalto (coches que lo admiten): altura, recorrido, discos, ruedas y agarre; cada preajuste guarda sus propios récords
function ponFirme() { if (CINE && R2 && R2.modo) return COCHE3D.firme(R2.modo() !== 'TARMAC', R2.ajuste.altura, R2.modo() === 'SNOW_ICE_STUDS').catch((e) => console.error('firme', e)); }
async function cambiaFirme() { if (!R2 || !R2.modo || st.phase !== 'ready') return; { const l = R2.modos || ['TARMAC', 'GRAVEL']; R2.modo(l[(l.indexOf(R2.modo()) + 1) % l.length]); } try { localStorage.setItem('sep3d_juego_firme' + ({ mini: '_mini', raid: '_raid', c15: '_c15' }[CFG.id] || ''), R2.modo()); } catch (e) { /* sin almacenamiento */ } ponFirme(); pintaListo(); await rank.usa(CFG.id, clasR()); pintaListo(); }
// Grand Raid: carga de combustible (B) y terreno de prueba (T). Con un terreno forzado el tiempo va a una clasificación aparte
const ETIQ = [['TRAMO', '#4b545b', '#fff'], ['ARENA', '#d9b26a', '#221a0c'], ['DUNAS', '#e07b1f', '#fff'], ['PEDREGAL', '#a39c90', '#1b1916']]; // etiqueta de cada terreno en la tabla de récords del quad
const ETIQD = [['SIN DAÑOS', '#2f7d4f', '#fff'], ['CON DAÑOS', '#b3261e', '#fff']], pinE = (e) => `<span class="etq" style="background:${e[1]};color:${e[2]}">${e[0]}</span>`, hayDanos = () => ((st.phase === 'ready' || st.phase === 'load' ? quiereDanos && DES && R2 : DANO.activo) ? 1 : 0); // hayDanos: cómo se corre (o se va a correr) la carrera
const etiq = (r) => { const q = pinE(ETIQD[r.d ? 1 : 0]); if (!conTerr()) return q; const e = ETIQ[r.c || 0] || ETIQ[0]; return pinE(e) + q; }, clasR = () => base() + (INV ? '_inv' : ''); // cada coche reúne todos los terrenos en una tabla; la liebre y los parciales siguen siendo de cada terreno
const TERR = [['', 'EL DEL TRAMO'], ['arena', 'ARENA BLANDA'], ['duna', 'DUNAS'], ['pedregal', 'PEDREGAL']];
function cambiaComb() { if (esKart()) { cambiaIA(); return; } if (!R2 || !R2.combustible || st.phase !== 'ready') return; const p = R2.combustible(), n = p > 75 ? 75 : p > 50 ? 50 : p > 25 ? 25 : p > 0 ? 0 : 100; R2.combustible(n); try { localStorage.setItem('sep3d_juego_combustible', n); } catch (e) { /* sin almacenamiento */ } pintaListo(); }
const HUNDE = { arena: 0.050, duna: 0.062, pedregal: 0.030 }; // lo que se clavan las ruedas en cada suelo
const conTerr = () => !!(CINE && R2 && (R2.montaje || R2.cfg.terrenos)); // coches que eligen arena, dunas o pedregal: quad, 205, Yaris y Mini
const posaTodo = () => { (SALIDAS || [SALIDA]).forEach((s) => posaPintura(s?.grupo, PL.proj)); posaPintura(BOX?.grupo, PL.proj); }; // la pintura, siempre encima del terreno elegido
function ponManto() { if (!CAPA) return; const t = conTerr() ? R2.cfg.superficiePrueba : ''; COCHE3D.seca?.(!!t); CAPA.pon(t); posaTodo(); RESTOS.tono(t); LLUVIA.visible = !t; } // la carretera se cubre y deja de llover: con polvo no pega
let gomaTramo = null; // el neumático que llevaba el jugador antes de elegir terreno
function ponTerreno(tn) { if (!conTerr()) return; if (R2.terreno) { COCHE3D.calza?.(R2.terreno(tn)); } else { if (R2.cfg.superficiePrueba === '') gomaTramo = R2.modo(); R2.cfg.superficiePrueba = tn; const g = tn ? R2.cfg.terrenos[tn].goma : gomaTramo; if (g && g !== R2.modo()) { R2.modo(g); ponFirme(); } } ponManto(); }
async function cambiaTerreno() { if (esKart() && st.phase === 'ready') { const L = ['ARENA BLANDA', 'DUNAS', 'PEDREGAL'], i = L.findIndex((q) => avisoKart.startsWith(q)); avisoKart = `${L[(i + 1) % 3]}: no se puede elegir con el kart. Los slicks no agarran y el chasis va a 2 cm del suelo.`; pintaListo(); return; } if (!conTerr() || st.phase !== 'ready') return; const i = TERR.findIndex((q) => q[0] === R2.cfg.superficiePrueba); ponTerreno(TERR[(i + 1) % TERR.length][0]); pintaListo(); if (CFG.id === 'raptor') return; await rank.usa(CFG.id, clasR()); pintaListo(); }
// ---- kart: comisario de atajos, mejor vuelta con diferencia en vivo y karts de la máquina
const esKart = () => !!KZ && CFG.id === 'kart', ARB = KZ ? KZ.crearArbitro(NC, (p) => { const v = Math.floor(p / NC); return v * RITMO.largo + RITMO.falta(0, p - v * NC); }) : null, VTA = KZ ? KZ.crearVuelta(NC) : null; if (KZ) SIMS.kart.arbitro = ARB; let IA = null, RVK = null, nivelIA = '', avisoKart = '', tResK = 0; try { nivelIA = localStorage.getItem('sep3d_juego_kart_ia') || ''; } catch (e) { /* sin almacenamiento */ }
// cambio del kart: lo que se elige en el menú (o con el 3) es lo que vale en cada salida; tocar E o Q lo pone en manual solo hasta el final de esa carrera (Alberto, 29-12-2026). En táctil sin teclado la fila solo sale si se quedó en manual, para poder quitarlo
let cajaManual = false; try { cajaManual = localStorage.getItem('sep3d_juego_kart_cambio') === 'manual'; } catch (e) { /* sin almacenamiento */ }
function cambiaCaja(si = !cajaManual) { if (!esKart()) return; cajaManual = !!si; try { localStorage.setItem('sep3d_juego_kart_cambio', cajaManual ? 'manual' : 'auto'); } catch (e) { /* sin almacenamiento */ } R2.manual(cajaManual); if (st.phase === 'ready') pintaListo(); else flash(cajaManual ? 'Cambio manual: E sube, Q baja y 3 vuelve a automático' : 'Cambio automático'); }
function cambiaIA() { if (st.phase !== 'ready') return; const L = KZ.NIVELES; nivelIA = L[(L.findIndex((q) => q[0] === nivelIA) + 1) % L.length][0]; try { localStorage.setItem('sep3d_juego_kart_ia', nivelIA); } catch (e) { /* sin almacenamiento */ } pintaListo(); }
async function traeRVK() { RVK ||= (await import('./rivales.js?v=7')).crearRivales({ scene, ground, LIGERO, humo: null, renderer, cam }); }
function huecos() { const L = 6, corta = (x, z, dx, dz) => { let m = L; const i0 = Math.floor((Math.min(x, x + dx * L) + HALF) / CELL), i1 = Math.floor((Math.max(x, x + dx * L) + HALF) / CELL), j0 = Math.floor((Math.min(z, z + dz * L) + HALF) / CELL), j1 = Math.floor((Math.max(z, z + dz * L) + HALF) / CELL); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of SEG.get(ck(i, j)) || []) { const ex = s[2] - s[0], ez = s[3] - s[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const a = ((s[0] - x) * ez - (s[1] - z) * ex) / d, b = ((s[0] - x) * dz - (s[1] - z) * dx) / d; if (a > 0 && a < m && b >= 0 && b <= 1) m = a; } return m; };
  const H = Array.from({ length: NC }, (_, i) => { const a = (i + NC - 1) % NC, b = (i + 1) % NC, ex = RC[b * 2] - RC[a * 2], ez = RC[b * 2 + 1] - RC[a * 2 + 1], l = Math.hypot(ex, ez) || 1, nx = -ez / l, nz = ex / l, x = RC[i * 2], z = RC[i * 2 + 1]; return [corta(x, z, -nx, -nz), corta(x, z, nx, nz)]; }); return H.map((h, i) => [0, 1].map((k) => Math.min(...[-2, -1, 0, 1, 2].map((o) => H[(i + o + NC) % NC][k])))); } // metros libres a cada lado de la calzada, para que los karts de la máquina no rocen paredes ni vallas
function quitaIA() { if (!IA) return; IA.quita(); for (let i = 0; i < 4; i++) snd.rival?.(i, null); IA = null; }
function ponIA() { quitaIA(); if (!esKart() || !nivelIA || ONL?.corre || !RVK) return; RVK.maqueta(car, carObj, COCHE3D.E, 'kart'); IA = KZ.crearIA({ RC, NC, nivel: nivelIA, crea: RVK, ground, THREE, LAPS, hueco: huecos(), salta: RITMO.dentro }); RVK.prepara(); }
let HUK = null;
function pasoKart(dt, ahora) { // en cada cuadro, después de mover el kart
  { const V = KZ.VIVO, v = Math.hypot(st.vx, st.vz); V.fase = st.phase; let q = 7 + v * 0.75, k = st.idx; for (let i = 0; i < 12 && q > 0; i++) { const n = (k + 1) % NC; q -= Math.hypot(RC[n * 2] - RC[k * 2], RC[n * 2 + 1] - RC[k * 2 + 1]); k = n; } const dx = RC[k * 2] - st.x, dz = RC[k * 2 + 1] - st.z, c = Math.cos(st.th), s = Math.sin(st.th), al = dx * c + dz * s; V.apice = al > 1 && (st.phase === 'race' || st.phase === 'done') ? Math.atan2(dz * c - dx * s, al) : 0; } // adónde mira el piloto: el punto de la calzada que tiene por delante
  const T = KZ.VIVO.tv, h = st.laps.reduce((q, v) => q + v, 0); T.t = st.phase === 'race' ? st.time - h : 0; T.mejor = VTA.mejor; T.dif = st.phase === 'race' ? VTA.dif : null; if (!IA) return;
  if (st.phase === 'done' && !st.paused) st.tIA = (st.tIA || st.finTime) + dt; IA.paso(st.paused ? 0 : dt, ahora, st, st.phase === 'race' || st.phase === 'done', st.phase === 'done' ? st.tIA : st.time); RVK.paso(st.paused ? 0 : dt, ahora, false, ahora);
  for (const r of RVK.L.values()) snd.rival?.(r.s, r.ok && !st.paused && r.d < 130 && st.phase !== 'ready' ? { id: 'kart', d: r.d, rpm: r.rpm, gas: r.gas, pan: tmpA.copy(r.pos).applyMatrix4(cam.matrixWorldInverse).x / Math.max(6, r.d) } : null); }
function ponCoche(cfg) {
  if (KZ) { if (cfg.id === 'kart' && CFG.id !== 'kart' && conTerr() && R2.cfg.superficiePrueba) avisoKart = `${TERR.find((t) => t[0] === R2.cfg.superficiePrueba)[1]}: ese terreno no vale para el kart. Se ha puesto el asfalto del tramo.`; else if (cfg.id !== 'kart') avisoKart = ''; quitaIA(); } CFG = cfg;  document.querySelectorAll('[data-k=" "] span').forEach((q) => { q.textContent = CFG.id === 'raptor' ? 'Freno trasero' : CFG.id === 'kart' ? 'Embrague' : 'Freno de mano'; }); if (CINE) { const v = !!TELEM && TELEM.visible; if (TELEM) { TELEM.alterna(false); TELEM.pon?.(false); } R2 = SIMS[cfg.id] || null; TELEM = TELES[cfg.id] || null; TELEM?.pon?.(true); if (cfg.id === 'kart') traeRVK().catch((e) => console.error('karts', e)); if (TELEM && v) TELEM.alterna(true); if (oido) oido.caracter(cfg.id); } try { localStorage.setItem('sep3d_juego_coche', cfg.id); } catch (e) { /* sin almacenamiento */ }
  if (CINE) { if (carObj) car.remove(carObj.group); carObj = COCHE3D.pon(cfg); car.add(carObj.group); HUELLA.splice(0, 5, ...(COCHE3D.E.huella || [1.22, -1.26, 0.82, 1.3, 0.95])); ponFirme(); if (R2 && R2.montaje) COCHE3D.calza?.(R2.montaje.ruedas); ponManto(); return; }
  if (carObj) { car.remove(carObj.group); carObj.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  carObj = buildCar(cfg); car.add(carObj.group); if (CINE) MA.marcaCoche(carObj.group); miniPonCoche();
}
// mini visor del coche (fondo del cuadro de selección): segundo renderer pequeño con el coche girando
const MINI = { r: null, sc: null, cam: null, obj: null, w: 0, h: 0 };
function miniPonCoche() {
  if (!MINI.sc) return;
  if (MINI.obj) { MINI.sc.remove(MINI.obj.group); MINI.obj.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  MINI.obj = buildCar(CFG); MINI.sc.add(MINI.obj.group);
}
function miniRender(now) {
  const cv = $('lcv'); if (!cv || CINE || $('listo').hidden) return;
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
if (CINE) { LUZ = new THREE.SpotLight(0xfff0d8, 260, 60, 0.50, 0.8, 1.7); LUZ.position.set(2.2, 0.9, 0); LUZ.target.position.set(16, -0.9, 0); car.add(LUZ, LUZ.target); }
const fx = crearFX(scene, ground, CINE), snd = CINE ? crearSonidoCine() : crearSonido(), fuegos = crearFuegos(scene, ground); if (CINE) { oido = snd; snd.caracter(CFG.id); }
await window.__carga?.(66, 'Colocando al público');
let USER = null; try { if (/[?&]previa/.test(location.search) && localStorage.getItem('sep3d_editor')) USER = JSON.parse(localStorage.getItem('sep3d_editor')); else { const r = await fetch('elementos.json?v=' + Date.now()); if (r.ok) USER = await r.json(); } } catch (e) { /* sin elementos del editor */ }
const mudaSentido = [], alSentido = (f) => mudaSentido.push(f); // lo que cambia de sitio o de cara según el sentido de la carrera (señales, pórtico del taller, carteles…)
const EXTRAS = buildExtras({ alSentido, scene, CIR, NC, ground, hash, SEG, CELL, ck, addSeg, user: USER, PL, cine: CINE }); console.log('extras', EXTRAS.apex, EXTRAS.fences); if (CINE) { const ac = new Float32Array(NC + 1); for (let i = 0; i < NC; i++) { const b = (i + 1) % NC; ac[i + 1] = ac[i] + Math.hypot(CIR[b * 2] - CIR[i * 2], CIR[b * 2 + 1] - CIR[i * 2 + 1]); } window.__pintadas = ponPintadas(EXTRAS.notes || [], ac, NC, renderer.capabilities.getMaxAnisotropy()); console.log('pintadas', window.__pintadas.length); }
// Sentido de la carrera (Alberto, 26-12-2026): el mismo trazado se puede correr al revés. El decorado sigue siempre en CIR; la carrera (st.idx, st.prog, notas, liebre…) va en RC,
// que es CIR o CIR al revés, con el punto 0 en la meta en los dos casos. kE pasa de punto de carrera a punto del decorado.
let INV = false; const CRI = CIR.map((_, i) => CIR[((NC - (i >> 1)) % NC) * 2 + (i & 1)]), RITMOS = [crearNotas(CIR, NC), crearNotas(CRI, NC, true)]; let RC = CIR, RITMO = RITMOS[0]; const kE = (k) => (INV ? (NC - k) % NC : k);
EXTRAS.notes = RITMO.notas; console.log('notas', RITMOS.map((r) => r.notas.length).join(), 'espolones', JSON.stringify(RITMO.espolones)); // las de extras.js contaban curvas por calles laterales donde nadie conduce
const AMB = buildAmbiente({ alSentido, scene, CIR, NC, ground, hash, addSeg, X: EXTRAS, onRoad, user: USER, cine: CINE, enBox: PL.enBox, boxXZ: PL.boxXZ });
const PUBLICO = CINE && AMB.PEOPLE.length ? await crearPublico(scene, CI.poda(AMB.PEOPLE, Q.publico, 1), ground, PL.proj) : null; console.log('ambiente', JSON.stringify(AMB.info));
if (/[?&]layout/.test(location.search)) { const Lr = {}; for (const k in AMB.layout) { const seen = new Set(); Lr[k] = AMB.layout[k].map((q) => [Math.round(q[0]), Math.round(q[1])]).filter((q) => { const key = q.join(','); if (seen.has(key)) return false; seen.add(key); return true; }); } fetch('http://127.0.0.1:8001/guardar-layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Lr) }).then(() => console.log('layout guardado')).catch(() => {}); }
try { const Lr = {}; for (const k in AMB.layout) Lr[k] = AMB.layout[k].map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]); localStorage.setItem('sep3d_layout', JSON.stringify(Lr)); } catch (e) { /* sin almacenamiento */ }

const MUROS_MAT = PL.MAT_MURO;
let FLORA = []; if (REAL && NC === 891) try { const cl = await import('./calles.js?v=10'); cl.crearCalles({ scene, CIR, ground, addSeg, cine: CINE }); FLORA = cl.FLORA; } catch (e) { console.error('calles', e); }
var MURO_SEG = null; if (REAL && NC === 891) try { MURO_SEG = (await import('./muro-segovia.js?v=7')).crearMuroSegovia({ scene, CIR, ground, addSeg, cine: CINE, LIGERO }); } catch (e) { console.error('muro segovia', e); }
if (VIOLETA) viol.ponVioleta(VIOLETA, { scene, addSeg, cine: CINE });
const MUROS = PL.muros(scene, addSeg, (x, z) => EXTRAS.dSeg(x, z) > 0.4); console.log('muros', MUROS.length); if (MUROS.sancho) try { (await import('./muro-sancho.js?v=2')).crearMuroSancho({ scene, S: MUROS.sancho, cine: CINE, LIGERO }); } catch (e) { console.error('muro sancho', e); }

const enPlaza = (x, z) => NC === 891 && x > 47.4 && x < 152 && z > -60 && z < 25.4, LIMPIO = (x, z, m = 0) => !!PUEBLO?.pavimento?.(x, z, m) || (enPlaza(x, z) && PL.proj(x, z)?.d < 16) || ((v) => !!v && (!v.box || v.d < v.f + 0.7 + m))(PL.villa(x, z));
const COSAS = CINE ? (() => { // conos del casco antiguo, latas y papeles de la plaza
  const L = []; if (NC === 891) for (let i = 0; i < 400 && L.length < 72; i++) { const k = 637 + Math.floor(hash(i, 901) * 38), a = [CIR[k * 2], CIR[k * 2 + 1]], tx = CIR[k * 2 + 2] - a[0], tz = CIR[k * 2 + 3] - a[1], l = Math.hypot(tx, tz) || 1, d = (hash(i, 902) < 0.5 && k > 648 ? -1 : 1) * (1.5 + Math.pow(hash(i, 903), 0.7) * 6.5), j = hash(i, 904), x = a[0] + tx * j - tz / l * d, z = a[1] + tz * j + tx / l * d; if (LIMPIO(x, z) && EXTRAS.dSeg(x, z) > 0.4) L.push([x, z]); }
  for (let i = 0, n = 0; i < 500 && n < 120; i++) { const k = Math.floor(hash(i, 911) * (NC - 1)); if (NC === 891 && k > 634 && k < 676) continue; const a = [CIR[k * 2], CIR[k * 2 + 1]], tx = CIR[k * 2 + 2] - a[0], tz = CIR[k * 2 + 3] - a[1], l = Math.hypot(tx, tz) || 1, d = (hash(i, 912) < 0.5 ? -1 : 1) * (0.8 + hash(i, 913) * 3.4), j = hash(i, 914), x = a[0] + tx * j - tz / l * d, z = a[1] + tz * j + tx / l * d; if (EXTRAS.dSeg(x, z) > 0.4) { L.push([x, z, true]); n++; } } // y algún papel por el resto del circuito
  return crearCosas(scene, { conos: PLAZUELA ? [...EXTRAS.conos, ...PLAZUELA.conos()] : EXTRAS.conos, suelos: L, ground: (x, z) => ground(x, z), dSeg: EXTRAS.dSeg, pavimento: (x, z) => LIMPIO(x, z) || (PL.proj(x, z)?.d ?? 99) < 5, sombra: !LIGERO });
})() : null; if (COSAS) console.log('cosas', COSAS.conos.length, 'conos', COSAS.latas.length, 'latas', COSAS.papeles.length, 'papeles');

// arboledas: cada zona de unos 70 m tiene su mezcla de especies (0 encina, 1 fresno, 2-3 arbustos, 4 chopo, 5 piñonero, 6 silvestre, 7 sabina, 8 almendro sin hoja, 9 retama, 10 zarza, 11 espliego)
const ALTURA = [7, 10.5, 3.2, 2.4, 15, 9.5, 13, 5.2, 6.5, 2.1, 2.2, 0.9], ZONAS = [[0, 0, 7, 3, 9], [7, 7, 0, 9, 2], [5, 5, 6, 3, 9], [6, 6, 5, 2, 10], [4, 4, 1, 10, 3], [8, 0, 8, 10, 9], [1, 0, 4, 2, 10]];
function especie(x, z, a) { const X = x + 22 * Math.sin(z * 0.031), Z = z + 22 * Math.sin(x * 0.027), g = ZONAS[Math.floor(hash(Math.floor(X / 70) + 500, Math.floor(Z / 70) + 500) * ZONAS.length) % ZONAS.length]; return a < 0.16 ? [0, 1, 7, 8, 5][Math.floor(a / 0.032) % 5] : g[Math.floor((a - 0.16) / 0.84 * 5) % 5]; }
if (CINE) {
  scene.traverse((o) => { if (o.isMesh && o.material?.map && MUROS_MAT.includes(o.material)) o.material = MA.matMuro(o.material.map); });
  CINE_ARB.push(...AMB.arbolesUsr); // en lo pavimentado no crece nada (plaza, aceras y delante del Ayuntamiento)
  const limpio = LIMPIO;
  var SOS = await (await import('./emergencias.js?v=3')).crearEmergencias(scene, AMB.sos3d, true).catch((e) => { console.error('emergencias', e); return null; });
  var CASTILLO = null; if (CINE && NC === 891) try { CASTILLO = await (await import('./castillo.js?v=14')).crearCastillo({ scene, ground, CIR, addSeg, fino: Q.fino }); } catch (e) { console.error('castillo', e); } // el castillo hinchable de las fiestas
  if (PUEBLO && NC === 891) try { (await import('./correos.js?v=2')).crearRampa({ scene, PL, ground }); } catch (e) { console.error('rampa', e); }
var MESAS = []; // las terrazas de los bares: mesas, sillas y vasos sueltos
if (CINE && PUEBLO && NC === 891) PERI = await import('./peri.js?v=16').then((m) => m.crearPeri({ scene, ground, addSeg, dSeg: EXTRAS.dSeg, onRoad, mesas: MESAS })).catch((e) => { console.error('peri', e); return null; }); // la Taberna del Peri, de fiesta
if (PUEBLO && NC === 891) JUAN = await import('./juan.js?v=14').then((m) => m.crearJuan(scene)).catch((e) => { console.error('juan', e); return null; }); // Juan, grabando el rally
if (BAR) BAR = await BAR.crearBar({ scene, ground, addSeg, dSeg: EXTRAS.dSeg, onRoad, mesas: MESAS }).catch((e) => { console.error('bar', e); return null; }); // cartel, sombrilla, mesa alta y gente
var RINCON = []; if (CINE && PUEBLO && NC === 891) for (const [f, crea] of [['aficionados.js?v=14', 'crearAficionados'], ['lona.js?v=13', 'crearLona'], ...(PLAZUELA ? [['fidelia.js?v=15', 'crearFidelia']] : []), ...(QUEDA ? [['queda.js?v=15', 'crearQueda']] : []), ...(RELOJ ? [['sanza.js?v=4', 'crearSanza']] : [])]) try { RINCON.push(await (await import('./' + f))[crea]({ scene, ground, addSeg, dSeg: EXTRAS.dSeg, onRoad, mesas: MESAS, PUEBLO, fino: Q.fino })); } catch (e) { console.error(f, e); } // rincones con su gente
var ENSERES = null; if (PLAZUELA && ARCADAS) try { ENSERES = await (await import('./enseres.js?v=5')).crearEnseres({ scene, ground: (x, z) => ground(x, z), dSeg: EXTRAS.dSeg }); RINCON.push(ENSERES); } catch (e) { console.error('enseres', e); } // las dos tiendas de barro, con el género en la calle
  var ACC = AMB.accidente && await (await import('./accidente.js?v=15')).crearAccidente(scene, AMB.accidente, ground).catch((e) => { console.error('accidente', e); return null; });
  if (AMB.quiosco) await (await import('./quiosco.js?v=3')).crearQuiosco(scene, AMB.quiosco, ground).catch((e) => console.error('quiosco', e));
  var NAVI = null; if (NC === 891) try { const nv = await import('./navidad.js?v=4'); if (nv.ES_NAVIDAD) NAVI = nv.crearNavidad({ alSentido, scene, CIR, NC, ground, addSeg }); } catch (e) { console.error('navidad', e); } // luces de la plaza, solo en Navidad
  var CRUCES = null; if (CINE && NC === 891) try { CRUCES = (await import('./cruces.js?v=7')).crearCruces({ scene, ground, CIR, NC, alSentido }); } catch (e) { console.error('cruces', e); } // barreras que cierran las dos calles por las que no va la carrera
  var BARR = null; if (CINE && NC === 891) try { const curva = []; for (let k = 768; k <= 797; k++) { const x = CIR[k * 2 + 2] - CIR[k * 2 - 2], z = CIR[k * 2 + 3] - CIR[k * 2 - 1], l = Math.hypot(x, z); curva.push([CIR[k * 2] - z / l * 4.14, CIR[k * 2 + 1] + x / l * 4.14]); } BARR = (await import('./barreras.js?v=6')).crearBarreras({ scene, ground, addSeg, SEG, HALF, CELL, ck, filas: [...(CRUCES?.filas || []), { pts: curva, via: null }] }); alSentido((v) => BARR.sentido(v)); BARR.sentido(INV); } catch (e) { console.error('barreras', e); } // de agua, rojas y blancas: las de los cruces y todo el exterior de la curva que sube del Caslilla
  var META = null, libreArco = () => true; if (NC === 891) try { const mt = await import('./meta.js?v=5'); META = await mt.crearMeta({ scene, CIR, H: PL.H, addSeg }); libreArco = mt.libreMeta; } catch (e) { console.error('meta', e); } // arco de salida y meta
  var BOX = null; if (CINE && NC === 891) try { BOX = await (await import('./box.js?v=22')).crearBox({ alSentido, scene, PL, ground: PL.ground, addSeg }); } catch (e) { console.error('box', e); } // zona de asistencia antes de la meta
  var SEMF = null; if (CINE && !VISTA) try { SEMF = (await import('./semaforo.js?v=2')).crearSemaforo(); } catch (e) { console.error('semáforo', e); } // el de cinco focos, arriba, en la salida
  var SALIDA = null, SALIDAS = null, COMI = null; if (NC === 891) try { const { crearSalida: crearS } = await import('./salida.js?v=5'); SALIDA = crearS({ scene, CIR, NC, ground: PL.ground }); SALIDAS = [SALIDA, crearS({ scene, CIR: CRI, NC, ground: PL.ground })]; SALIDAS[1].grupo.visible = false; } catch (e) { console.error('salida', e); } // línea de salida: el piloto se coloca y pide la cuenta atrás
  if (SALIDA && CINE) COMI = await import('./comisario.js?v=2').then((m) => m.crearComisario({ scene, ground: PL.ground })).catch((e) => { console.error('comisario', e); return null; }); // el comisario de la bandera
  posaTodo(); var ONL = null; // juego en línea: se crea al final de la carga
  var TELE = null, MEGA = null, libreTele = () => true; if (NC === 891) try { const tl = await import('./pantalla.js?v=17'); TELE = await tl.crearPantalla({ scene, ground, renderer, CIR, NC, H: PL.H, addSeg }); libreTele = tl.librePantalla; if (CINE) MEGA = (await import('./megafonia.js?v=6')).crearMegafonia({ snd, centro: TELE.centro }); } catch (e) { console.error('pantalla', e); } // pantalla gigante de la horquilla
  var APARC = await crearAparcados(scene, AMB.aparcados3d); var ROCAS = null; const M2 = [], libre = (x, z, d) => !onRoad(x, z) && EXTRAS.dSeg(x, z) > d;
  for (let i = 0; i < NC; i++) { const k2 = (i + 1) % NC, tx = CIR[k2 * 2] - CIR[i * 2], tz = CIR[k2 * 2 + 1] - CIR[i * 2 + 1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
    for (const s of [-1, 1]) {
      for (let q = 0; q < 5; q++) { const d = 4.75 + Math.pow(hash(i * 5 + q, 201 + s), 1.6) * 9, j = hash(i * 5 + q, 211 + s) * l, x = CIR[i * 2] + nx * d * s + tx / l * j, z = CIR[i * 2 + 1] + nz * d * s + tz / l * j; const p = PL.proj(x, z); if ((p && p.d < 4.6) || !libre(x, z, 0.7)) continue; const br = hash(i * 5 + q, 221 + s) < 0.16 ? 1 : 0; M2.push([x, ground(x, z) - 0.03, z, br ? 1.1 + hash(i, 231 + q) * 1.1 : 1.7 + hash(i + q, 241) * 1.3, hash(i, 251 + q) * 6.28, br, Math.floor(i / 12)]); }
      for (let q = 0; q < 3; q++) { if (hash(i * 7 + q, 501 + s) > 0.42) continue; const d = 5.3 + hash(i * 7 + q, 511 + s) * 13, j = hash(i * 7 + q, 521 + s) * l, x = CIR[i * 2] + nx * d * s + tx / l * j, z = CIR[i * 2 + 1] + nz * d * s + tz / l * j, p = PL.proj(x, z), a = hash(i * 7 + q, 531 + s), tp = a < 0.38 ? 11 : a < 0.66 ? 9 : a < 0.9 ? 10 : 7; if ((p && p.d < 5.4) || !libre(x, z, 1.3) || cercaDeCalle(x, z)) continue; CINE_ARB.push([x, ground(x, z), z, [1.9, 1.7, 1.5, 0, 0.85][tp === 7 ? 0 : tp - 8] * (0.65 + hash(i + q, 541 + s) * 0.7), tp, hash(i, 551 + q) * 6.28]); }
      for (let q = 0; q < 2; q++) { if (hash(i * 3 + q, 301 + s) > 0.40) continue; const d = 8.5 + hash(i * 3 + q, 311 + s) * 42, x = CIR[i * 2] + nx * d * s, z = CIR[i * 2 + 1] + nz * d * s, p = PL.proj(x, z), a = hash(i * 3 + q, 321 + s), tp = especie(x, z, a), alta = ALTURA[tp] > 4; if ((p && p.d < (alta ? 7.5 : 6)) || !libre(x, z, alta ? 4 : 2) || cercaDeCalle(x, z)) continue; CINE_ARB.push([x, ground(x, z), z, ALTURA[tp] * (0.75 + hash(i + q, 331 + s) * 0.7), tp, hash(i, 341 + q) * 6.28]); }
    } }
  CINE_ARB = CINE_ARB.filter((q) => !limpio(q[0], q[2], 0.8) && libreTele(q[0], q[2], q[3] > 3 ? 3 : 0.5) && libreArco(q[0], q[2], q[3] > 3 ? 2 : 0.5)); M2.splice(0, M2.length, ...M2.filter((q) => !limpio(q[0], q[2], 0.6)));
  { // hierbas de cuneta: brotan en el borde del asfalto, a rachas
    const H = [], casa = []; for (let i = 0; i < NC; i++) { const k2 = (i + 1) % NC, tx = CIR[k2 * 2] - CIR[i * 2], tz = CIR[k2 * 2 + 1] - CIR[i * 2 + 1], l = Math.hypot(tx, tz) || 1; let c = 0; for (const s of [-1, 1]) for (const d of [7.5, 10]) if (EXTRAS.dSeg(CIR[i * 2] - tz / l * d * s, CIR[i * 2 + 1] + tx / l * d * s) < 2.5) c++; casa.push(c / 4); }
    const pueblo = casa.map((_, i) => { let c = 0; for (let q = -10; q <= 10; q++) c += casa[(i + q + NC) % NC]; return c / 21 > 0.3; }); FIRME.pueblo(pueblo); console.log('tramo de pueblo', pueblo.filter(Boolean).length); // entre casas: poca hierba y baja
    for (let i = 0; i < NC; i++) { const k2 = (i + 1) % NC, tx = CIR[k2 * 2] - CIR[i * 2], tz = CIR[k2 * 2 + 1] - CIR[i * 2 + 1], l = Math.hypot(tx, tz) || 1; for (const s of [-1, 1]) { const racha = (0.35 + 0.65 * hash(Math.floor(i / 3), 601 + s)) * (pueblo[i] ? 0.4 : 1); for (let q = 0; q < 15; q++) { if (hash(i * 17 + q, 611 + s) > racha) continue; const h1 = hash(i * 17 + q, 621 + s), d = 3.42 + Math.pow(h1, 1.25) * 1.25, j = hash(i * 17 + q, 631 + s) * l, x = CIR[i * 2] - tz / l * d * s + tx / l * j, z = CIR[i * 2 + 1] + tx / l * d * s + tz / l * j, p = PL.proj(x, z); if (!p || p.d < 3.36 || EXTRAS.dSeg(x, z) < 0.12) continue; const a = hash(i * 17 + q, 641 + s), tp = pueblo[i] ? (a < 0.4 ? 12 : a < 0.6 ? 13 : 15) : a < 0.30 ? 12 : a < 0.66 ? 13 : a < (d > 3.9 ? 0.80 : 0.68) ? 14 : 15, e = [0.30, 0.52, 0.66, 0.26][tp - 12] * (pueblo[i] ? 0.6 : 1) * (0.6 + 0.75 * hash(i + q, 651 + s)) * (d < 3.7 ? 0.7 : 1); H.push([x, d < 3.75 ? p.h + 0.055 : Math.max(p.h + 0.03, ground(x, z)) - 0.01, z, e, tp, hash(i, 661 + q) * 6.28]); } } }
    await BO.crearBosque(scene, CI.poda(H.filter((q) => !limpio(q[0], q[2], 0.4)), Q.plantas, 2), false); console.log('hierbas de cuneta', H.length); }
  ROCAS = crearRocas(scene, AMB.rocas, ground, (x, z) => !onRoad(x, z) && !(PL.proj(x, z)?.d < 5) && EXTRAS.dSeg(x, z) > 0.8 && !limpio(x, z, 0.8), Q.piedras);
  const O2 = []; for (let i = 0; i < NC; i++) { const k2 = (i + 1) % NC, tx = CIR[k2 * 2] - CIR[i * 2], tz = CIR[k2 * 2 + 1] - CIR[i * 2 + 1], l = Math.hypot(tx, tz) || 1; for (const s of [-1, 1]) for (let q = 0; q < 34; q++) { const h1 = hash(i * 31 + q, 401 + s), d = 4.5 + h1 * h1 * 24, j = hash(i * 31 + q, 411 + s) * l, x = CIR[i * 2] - tz / l * d * s + tx / l * j, z = CIR[i * 2 + 1] + tx / l * d * s + tz / l * j; if (hash(Math.floor(x / 5), Math.floor(z / 5)) < 0.12 * (d > 7)) continue; const p = PL.proj(x, z), e = 0.45 + hash(i + q, 421) * 0.35 + Math.min(0.35, (d - 4.5) * 0.05); if ((p && p.d < 4.35 + e * 0.5) || !(p && p.d < 6.5 ? EXTRAS.dSeg(x, z) > 0.25 : libre(x, z, 0.9))) continue; const sl = Math.hypot(ground(x + 0.8, z) - ground(x - 0.8, z), ground(x, z + 0.8) - ground(x, z - 0.8)) / 1.6; if (sl > 0.95) continue; O2.push([x, ground(x, z) - sl * e * 0.75, z, e, hash(i, 431 + q) * 6.28, hash(i * 7 + q, 441) < 0.14 ? 3 : Math.floor(hash(i + q * 3, 451) * 3), Math.floor(i / 16)]); } }
  await window.__carga?.(78, 'Plantando árboles y matas');
  CINE_ARB.forEach((q) => { if (q[3] < 4) q[1] -= Math.min(0.5, Math.hypot(ground(q[0] + 0.8, q[2]) - ground(q[0] - 0.8, q[2]), ground(q[0], q[2] + 0.8) - ground(q[0], q[2] - 0.8)) / 1.6 * q[3] * 0.22); }); // arbustos asentados en la ladera
  const altos = CINE_ARB.filter((q) => q[3] >= 4), bajos = CINE_ARB.filter((q) => q[3] < 4); CINE_ARB = [...CI.poda(altos, 0.55 + 0.45 * Q.plantas, 3), ...CI.poda(bajos, Q.plantas, 4)]; const orla = await BO.crearOrla(scene, CI.poda(O2.filter((q) => !limpio(q[0], q[2], 0.8)), Q.plantas, 5), Q.alcance); await BO.crearBosque(scene, CINE_ARB, Q.sombra > 0); if (FLORA.length) await BO.crearBosque(scene, FLORA, Q.sombra > 0); const mat3 = await BO.crearMatas(scene, CI.poda(M2, Q.plantas, 6), Q.alcance); MATAS = { mira(x, z) { mat3.mira(x, z); orla.mira(x, z); } }; console.log('orla', O2.length); console.log('cine', CINE_ARB.length, 'árboles', M2.length, 'matas');
}
const POST = CINE ? CI.crearPost(renderer, Q) : null, REFLEJO = CINE && VIVO && !VISTA && !/vivo=0/.test(location.search) ? crearReflejo(renderer) : null; let vivoCada = 1, tR = 0, tipR = 16, cedeR = 0; const ALIGERA = CINE && !/aligera=0/.test(location.search) ? crearAligera({ scene, renderer, fuera: [car] }) : null; if (ALIGERA || (REAL === false && !/aligera=0/.test(location.search))) matricesQuietas();
// los sombreadores se preparan para el lienzo donde de verdad se pinta: hechos para la pantalla no servían y había que compilarlos todos dos veces (321 en vez de 160; en el iPhone la carga se atascaba en el 91 %)
if (POST) for (const k of ['compile', 'compileAsync']) { const f = renderer[k].bind(renderer); renderer[k] = (...a) => { const r = renderer.getRenderTarget(); if (r) return f(...a); renderer.setRenderTarget(POST.objetivo); try { return f(...a); } finally { renderer.setRenderTarget(null); } }; }
// ---------------------------------------------------------------- estado de carrera
const st = { x: 0, z: 0, th: 0, vx: 0, vz: 0, steer: 0, pitchUp: new THREE.Vector3(0, 1, 0), phase: 'load', t0: 0, time: 0, prog: 0, idx: 0, lap: 1, laps: [], wrong: 0, count: 0, camInit: false };
let VUELCO = null; // accidentes: se crea al final de la carga
let EFC15 = null; const traeEF = () => { if (traeEF.p || VISTA) return; traeEF.p = import('./c15/efectos.js?v=676541').then((m) => m.crearEfectos({ scene, suelo: (x, z) => { const p = PL.proj(x, z); return p && p.d < 3.95 ? p.h + 0.080 + (MANTO.t ? altoManto(p) : 0) : ground(x, z) + 0.035; }, humo: fx.humo, chispa: fx.chispa, suena: (q, p) => snd.graba?.('medio', 0.30 * q * Math.exp(-Math.hypot(p.x - st.x, p.z - st.z) / 25), 0.62), cuanta: LIGERO ? 0.4 : 0.4 + 0.6 * Q.plantas })).then((e) => { EFC15 = e; }).catch((e) => console.error('efectos C15', e)); }; // humo, llamas y cartas de la C15
let ARCEN = null; // hojas y polvo al pisar el arcén: también al final
// ---- daños (danos.js decide, destrozo.js los enseña, panel-danos.js es la radiografía del coche)
let quiereDanos = CINE; try { quiereDanos = CINE && localStorage.getItem('sep3d_juego_danos') !== 'no'; } catch (e) { /* sin almacenamiento */ }
const VOZ_DANO = { calor: '¡Se calienta! Afloja un poco.' }; // lo demás lo cuenta la ficha de averías (averias.js)
const DANO = crearDanos({ avisa: (t) => flash(t), dice: (c) => { if (CINE && VOZ_DANO[c]) snd.di(VOZ_DANO[c], true); if (c === 'pinchazo') { snd.graba?.('rueda', 0.7, 0.8); snd.soplo?.(2600, 700, 0.9, 0.10, 0.8, 'bandpass', snd.salida); } },
  rompe(p, a, b, g) { DES?.pieza(p, b, g && g.x !== undefined ? g : null, velDano()); AVERIA?.apunta(p, a, b); } });
const vDano = { x: 0, y: 0, z: 0 }, velDano = () => { const v = VUELCO?.activo && VUELCO.mv; if (v) return v; vDano.x = st.vx; vDano.y = st.vfly ? st.vy : 0; vDano.z = st.vz; return vDano; };
const DES = CINE && !VISTA ? crearDestrozo({ scene, ground, humo: fx.humo, cuanta: LIGERO ? 0.4 : 0.4 + 0.6 * Q.plantas, trozo: (...q) => VUELCO?.trozo(...q), suena: (q, f, p) => { if (!snd.graba) return; const l = p ? Math.exp(-Math.hypot(p.x - st.x, p.z - st.z) / 25) : 1; if (q === 'cristal') snd.graba('cristal', 0.55 * f); else if (q === 'pieza') { snd.graba('trozos', 0.55 * f); snd.graba('medio', 0.35 * f, 1.2); } else snd.graba('trozos', 0.34 * f * l, 1.1); } }) : null;
const PANEL = CINE && !VISTA ? crearPanel(DANO) : null;
const AVERIA = CINE && !VISTA ? crearAverias(DANO, { di: (t) => snd.di(t, true), habla: () => snd.habla(), suena: (f) => { if (f.m && f.g > 1) snd.beep?.(f.g > 2 ? 620 : 880, 0.09); } }) : null;
const conDanos = () => DANO.activo && DES, RIESGO = 0.022, CHOCA = 'trozos'; // riesgo de pinchazo por cada cacharro que pisa una rueda
function armaDanos() { DES?.repara(); DANO.reinicia(); AVERIA?.limpia(); st.tRoto = 0; DANO.activo = !!(quiereDanos && DES && R2); document.body.classList.toggle('condanos', DANO.activo); if (SIMS.kart) SIMS.kart.motor.conDanos = false; if (!DANO.activo) { PANEL?.cierra(); return; } DANO.pon({ L: COCHE3D.E.L, W: COCHE3D.E.W, XF: COCHE3D.E.XF, XR: COCHE3D.E.XR }, CFG.id); DANO.engancha(R2); if (R2.esKart) R2.motor.conDanos = true; DES.monta(COCHE3D, CFG.id); const id = CFG.id; DES.vano(COCHE3D, id).then((v) => { if (v) { v.visible = true; renderer.compileAsync(v, cam, scene).catch(() => {}); v.visible = false; } }); PANEL.abre(id); }
// golpe contra un edificio, un muro o una valla: se busca el punto del coche que ha tocado
function golpeaDano([ax, az, bx, bz], nx, nz, vn) { if (!conDanos() || st.phase !== 'race') return; const ahora = performance.now(); if (vn < AJ.minimo || ahora - (st.tDano || 0) < 350) return; st.tDano = ahora; const [u0, u1, w] = cajaDe(CFG.id), c = Math.cos(st.th), s = Math.sin(st.th), lx = nx * c + nz * s, lz = -nx * s + nz * c, li = (x, a, b) => Math.max(a, Math.min(b, x)), px = -li(lx * 3, -1, 1), pz = -li(lz * 3, -1, 1), hx = st.x + c * (px > 0 ? px * u1 : -px * u0) - s * pz * w, hz = st.z + s * (px > 0 ? px * u1 : -px * u0) + c * pz * w, ex = bx - ax, ez = bz - az, t = li(((hx - ax) * ex + (hz - az) * ez) / (ex * ex + ez * ez || 1), 0, 1), qx = ax + ex * t - st.x, qz = az + ez * t - st.z, g = { x: li(qx * c + qz * s, u0, u1), z: li(-qx * s + qz * c, -w, w), y: 0.52, v: vn, tipo: 'muro' }; if (DANO.golpe(g) > 0) DES.golpe(g); }
// contactos de un vuelco: se agrupan por zona para que rodar no cuente cien veces el mismo golpe
const zonaT = {}; const pD = new THREE.Vector3(), mD = new THREE.Matrix4();
function tocaDano(E, vx, vy, vz, i) { if (!conDanos()) return; if (!DANO.accidente) { DANO.entraAccidente(); for (const k in zonaT) delete zonaT[k]; } mD.copy(COCHE3D.cuerpo.matrixWorld).invert(); for (const e of E) { if (!(e.f > (e.tipo === 'r' ? 0.9 : 0.5))) continue; pD.set(e.x, e.y, e.z).applyMatrix4(mD); const L2 = COCHE3D.E.L / 2, W2 = COCHE3D.E.W / 2, zona = (pD.y > 1 ? 't' : '') + (pD.x > L2 * 0.5 ? 'f' : pD.x < -L2 * 0.5 ? 'r' : 'm') + (pD.z < 0 ? 'i' : 'd') + (e.tipo === 'r' ? 'w' : ''), v = e.tipo === 'r' ? 2.2 + e.f * (e.duro ? 1.7 : 1.3) : 4.9 + e.f * (e.duro ? 2.7 : 2.3), z = zonaT[zona]; if (z && i - z.i < 20 && v < z.v * 1.35) continue; zonaT[zona] = { i, v }; const g = { x: Math.max(-L2, Math.min(L2, pD.x)), z: Math.max(-W2, Math.min(W2, pD.z)), y: Math.max(0.3, Math.min(1.35, pD.y)), v, tipo: e.tipo === 'r' ? 'rueda' : 'chapa', rueda: (pD.x > 0 ? 0 : 2) + (pD.z < 0 ? 0 : 1) }; if (DANO.golpe(g) > 0) DES.golpe(g); } }
// ---- BOX (box.js): se aparca en la marca amarilla y sale el coche como nuevo por 20 s. La parada dura unos 5 s de verdad y el reloj corre los 20
const T_BOX = 5.2, finBox = () => { if (st.box) { st.box = null; snd.taller?.(null); BOX?.acaba(); st.camInit = false; st.camCorte = (st.camCorte || 0) + 1; } st.boxHecho = false; st.boxT = 0; };
// aviso en pantalla con los metros que faltan hasta la entrada: siempre que haya algo que reparar, y más llamativo si conviene entrar
const convieneBox = () => conDanos() && DANO.peor() > (INV || st.lap < LAPS ? 0.4 : 0.7); let boxTx = '';
const rBox = () => { const k = st.idx, f = INV ? (k > NC / 2 ? NC - k : -k) + 2 : 867 - k; /* puntos de 4 m que faltan hasta la entrada; al revés, el taller queda nada más pasar la meta */ if (INV) return f > 41 || f < -5 || st.prog > LAPS * NC - NC / 2 ? null : f; return k >= 826 && k < 872 ? f : null; };
function rotuloBox() { let tx = ''; if (BOX && conDanos() && st.phase === 'race' && !st.paused && !st.box && !DANO.abandono && !VUELCO?.activo && rBox() !== null && DANO.peor() > 0.08) { const m = Math.round(rBox() * 4 / 10) * 10; tx = (convieneBox() ? '!' : '.') + (m > 5 ? m + ' m' : '¡ENTRA!'); } if (tx === boxTx) return; boxTx = tx; const e = $('boxn'); e.hidden = !tx; if (tx) { e.className = (tx[0] === '!' ? 'ya' : '') + (INV ? ' der' : ''); e.querySelector('i').textContent = INV ? '→' : '←'; /* en el sentido contrario el taller queda a la derecha */ $('boxm').textContent = tx.slice(1); } }
function vigilaBox(dt) { if (!BOX || !conDanos() || st.phase !== 'race' || st.paused || DANO.abandono || VUELCO?.activo) return; const w = BOX.donde(st.x, st.z, st.th), v = Math.hypot(st.vx, st.vz), turno = !ONL?.corre || ONL.box(w.cerca && v < 14 && DANO.total() >= 0.15); /* en línea solo cabe uno: el siguiente espera */ if (w.cerca) snd.traeTaller?.(); else { st.boxHecho = false; st.boxT = 0; st.boxDice = false; return; } if (st.boxHecho || st.fly) return;
  if (!w.dentro) { st.boxT = 0; if (!st.boxDice && v < 14 && DANO.total() > 0.15) { st.boxDice = true; flash(`Para dentro de la marca amarilla: reparar cuesta ${AJ.box} s`); } if (v < 0.8 && DANO.total() >= 0.15) { if ((st.boxF = (st.boxF || 0) + dt) > 1.2) { st.boxF = -1.8; const m = BOX.marca, dx = m[0] - st.x, dz = m[1] - st.z, ad = dx * Math.cos(st.th) + dz * Math.sin(st.th), la = -dx * Math.sin(st.th) + dz * Math.cos(st.th); flash(`Te falta un poco: ${Math.abs(ad) > Math.abs(la) ? (ad > 0 ? 'más adelante' : 'más atrás') : la > 0 ? 'más a la derecha' : 'más a la izquierda'}`); } } else st.boxF = 0; return; }
  if (v > 2.2) { st.boxT = 0; return; } if (w.g > 0.88) { if ((st.boxT += dt) > 0.8) { st.boxT = -1.5; flash('Pon el coche derecho dentro de la marca'); } return; } if ((st.boxT = Math.max(0, st.boxT) + dt) < 0.2) return;
  if (!turno && DANO.total() >= 0.15) return; st.boxHecho = true; if (DANO.total() < 0.15) { flash('El coche está bien: no necesita reparación'); return; }
  const E = COCHE3D.E; st.box = { t: 0, t1: st.time, foto: DANO.parte(), hecho: false }; AVERIA.limpia(); const c = st.box.va = BOX.coloca(st.x, st.z, st.th); st.box.de = { x: st.x, z: st.z, th: st.th }; BOX.empieza({ x: c.x, z: c.z, th: c.th, L: E.L, W: E.W, XF: E.XF, XR: E.XR }); st.camCorte = (st.camCorte || 0) + 1; snd.di('¡Al parque de asistencia! ¡Repara, repara!', true); flash(`Reparando… +${AJ.box} s`); }
function pasoBox(dt) { const b = st.box; b.t += dt; snd.taller?.(b.t); const p = Math.min(1, b.t / T_BOX); if (b.va) { const q = Math.min(1, b.t / 0.7), k = q * q * (3 - 2 * q); st.x = b.de.x + (b.va.x - b.de.x) * k; st.z = b.de.z + (b.va.z - b.de.z) * k; st.th = b.de.th + (b.va.th - b.de.th) * k; if (q >= 1) b.va = null; } /* lo empujan a su sitio */ st.vx = st.vz = 0; st.steer = 0; st.stuck = 0; st.wrong = 0; st.hitT = 0; st.fx = { road: true, thr: 0, brk: 0, slip: 0, vf: 0, sp: 0, hit: 0 };
  st.time = b.t1 + AJ.box * p; st.t0 = performance.now() - st.time * 1000; TIEMPOS.paso(st.time - st.laps.reduce((q, v) => q + v, 0), st.prog - (st.lap - 1) * NC); b.alza = 0.13 * Math.min(1, Math.max(0, (p - 0.14) / 0.10)) * Math.min(1, Math.max(0, (0.86 - p) / 0.06));
  DANO.repone(b.foto, (p - 0.26) / 0.52); if (!b.hecho && p > 0.55) { b.hecho = true; DES.repara(); DES.monta(COCHE3D, CFG.id); DES.aplica(DANO); }
  if (p >= 1) { DANO.repone(b.foto, 1); DES.repara(); DES.monta(COCHE3D, CFG.id); DES.aplica(DANO); AVERIA.limpia(); if (FIS) FIS.reinicia(); finBox(); st.boxHecho = true; st.paradas = (st.paradas || 0) + 1; snd.di('¡Coche reparado! ¡A fondo, a fondo!', true); flash(`Coche como nuevo: +${AJ.box} s`); } }
const facturaTxt = () => { if (!conDanos()) return ''; const F = DANO.factura(); if (!F.total) return '<br><small style="font-size:.72em;color:#7dffa0">Factura del taller: 0 €. ¡Ni un rasguño!</small>'; return `<br><small style="font-size:.72em;opacity:.95">Factura del taller: <b>${F.total.toLocaleString('es-ES')} €</b> · ${F.lineas.slice(0, 3).map(([n, c]) => `${n} ${c.toLocaleString('es-ES')} €`).join(' · ')}${F.lineas.length > 3 ? ` · y ${F.lineas.length - 3} más` : ''}</small>`; };
function abandona() { st.phase = 'done'; if (ONL?.corre) { $('msg').style.fontSize = ''; $('msg').textContent = 'MOTOR ROTO'; flashT = 0; ONL.abandona(); return; } st.laps.length = 0; st.finTime = -1; st.lieFin = true; $('msg').style.fontSize = ''; $('msg').textContent = 'MOTOR ROTO'; $('sub').style.color = ''; $('sub').innerHTML = `Fin de la carrera: hay que abandonar${facturaTxt()}`; flashT = 0; st.preguntar = true; setTimeout(() => { if (st.phase === 'done' && st.finTime === -1) preguntaOtra(); }, 5200); }
let tCojea = 0;
function pasoDanos(dt, acc, AC) { if (!DES) return; const corre = st.phase === 'race' && !st.paused, d = st.paused ? 0 : AC ? AC.dt : dt, sp = Math.hypot(st.vx, st.vz);
  if (conDanos()) { if (!acc) DANO.paso(corre ? dt : 0, { gas: !!(st.fx && st.fx.thr), v: sp, marcha: corre, motor: R2?.esKart ? R2.motor : null }); DES.paso(d, { v: AC ? 0 : sp, ay: FIS.ay || 0, ax: FIS.ax || 0, vel: velDano(), D: DANO, cerca: car.position }); DES.lejos(cam.position);
    if (corre && !acc) { if (DANO.falla === 1) { DANO.falla = 0.9; FIS.peta = true; } if (DANO.rasca) { DANO.rasca = 0; snd.graba?.('roce', 0.30, 1.7); } const pin = [0, 1, 2, 3].some((i) => DANO.d['rueda' + i] > 0.7); if (pin && sp > 4) { st.tiembla = Math.max(st.tiembla || 0, 0.018 + 0.012 * Math.min(1, sp / 25)); tCojea += sp * dt; if (tCojea > 2.1) { tCojea = 0; snd.golpe?.(58, 0.16, 0.07 + 0.05 * Math.min(1, sp / 20)); } if ([0, 1, 2, 3].some((i) => DANO.d['rueda' + i] > 0.95) && sp > 7 && st.fx.road && Math.random() < dt * 40) { const i = [0, 1, 2, 3].find((q) => DANO.d['rueda' + q] > 0.95), w = COCHE3D.wheels[i].piv; w.getWorldPosition(pD); fx.chispa(pD.x, ground(pD.x, pD.z) + 0.06, pD.z, st.vx * 0.5 + (Math.random() - 0.5) * 3, 0.8 + Math.random() * 2, st.vz * 0.5 + (Math.random() - 0.5) * 3); } }
      if (DANO.abandono) { st.tRoto = (st.tRoto || 0) + dt; if (st.tRoto < dt * 1.5) { AVERIA.roto(); snd.graba?.('gordo', 0.7, 0.8); } if (sp < 1.2 || st.tRoto > 7) abandona(); } }
    AVERIA.paso(dt, !corre || acc); }
  PANEL?.pinta(performance.now()); }
function cambiaDanos() { if (st.phase !== 'ready' || !DES) return; quiereDanos = !quiereDanos; try { localStorage.setItem('sep3d_juego_danos', quiereDanos ? 'si' : 'no'); } catch (e) { /* sin almacenamiento */ } pintaListo(); }
const SENTIDO = ['EL DE SIEMPRE', 'CONTRARIO']; 
function ponSentido(inv, fuerza) { if (NC !== 891) inv = false; if (inv === INV && !fuerza) return; INV = !!inv; const n = INV ? 1 : 0; RC = n ? CRI : CIR; RITMO = RITMOS[n]; [RASANTES, LRAS] = RAS[n]; EXTRAS.notes = RITMO.notas; if (SALIDAS) { SALIDA = SALIDAS[n]; SALIDAS.forEach((s, i) => { s.grupo.visible = i === n; }); } HUD?.sentido(RC); mudaSentido.forEach((f) => f(INV)); if (st.phase === 'ready') aParrilla(); }
async function cambiaSentido() { if (st.phase !== 'ready' || NC !== 891) return; ponSentido(!INV); try { localStorage.setItem('sep3d_juego_sentido', INV ? 'inv' : ''); } catch (e) { /* sin almacenamiento */ } pintaListo(); await rank.usa(CFG.id, clasR()); pintaListo(); }
const condic = () => CFG.id + clas() + (INV ? '_inv' : '') + (hayDanos() ? '_d' : ''); // la liebre y los parciales se comparan solo con lo corrido igual: mismo coche, mismo terreno y con o sin daños (Alberto, 25-12-2026); lo grabado antes cuenta como sin daños
const dicho = new Set(), RK = CINE ? '_cine' : '', base = () => ({ utilitario: '_rally2', sierra: '_grupoa', yaris: SIMS.yaris && SIMS.yaris.modo() === 'GRAVEL' ? '_rally1t' : '_rally1', raid: SIMS.raid && (SIMS.raid.modo() === 'DUNAS' ? '_dakard' : '_dakar'), raptor: '_quad', kart: '_kz2', c15: { TARMAC: '_correos', GRAVEL: '_correost', SNOW_ICE_STUDS: '_correosn' }[SIMS.c15 && SIMS.c15.modo()], mini: { TARMAC: '_monte', GRAVEL: '_montet', SNOW_ICE_STUDS: '_monten' }[SIMS.mini && SIMS.mini.modo()] }[CINE ? CFG.id : ''] || RK), clas = () => { const t = conTerr() ? R2.cfg.superficiePrueba : ''; return base() + (t ? '_' + t + (t === 'duna' ? 3 : 2) : ''); }; // la física nueva lleva su propia clasificación
const keys = {}, touch = { g: false, b: false, x: 0, y: 0 }; const MANDO = crearMando({ fase: () => (!$('otra').hidden ? 'otra' : !$('top5').hidden ? 'top' : !$('nombre').hidden ? 'nombre' : st.phase === 'ready' && $('listo').hidden ? 'load' : st.phase), tecla: (k) => ['keydown', 'keyup'].forEach((t) => dispatchEvent(new KeyboardEvent(t, { key: k }))), pulsa: (k, si) => { keys[k] = si; }, mira: (x, y) => { raton.ty = x; raton.tp = y; raton.quieto = 0; }, avisa: (t) => flash(t) }); // x: joystick de dirección, de -1 (izquierda) a 1 (derecha)
function gearInfo(sp, vf, thr) {
  if (CINE && DANO.abandono) return { gear: 'N', rpm: -850 / 6900 }; // motor muerto: la aguja se cae a cero
  if (CINE) return { gear: esKart() ? (FIS.marcha ? String(FIS.marcha) : 'N') : vf < -0.5 ? 'R' : sp < 0.6 && !thr ? 'N' : String(FIS.marcha), rpm: Math.min(1, FIS.rpm) };
  const seg = CFG.vmax / 5, g = Math.min(4, Math.floor(sp / seg)), fr = Math.max(0, Math.min(1, (sp - g * seg) / seg)), rpm = g === 0 ? 0.2 + 0.8 * fr : 0.45 + 0.55 * fr;
  return { gear: vf < -0.5 ? 'R' : sp < 0.6 && !thr ? 'N' : String(g + 1), rpm: sp < 0.6 ? (thr ? 0.35 : 0.18) : rpm };
}
let AVISO = null, VIDEO = null; const ANTES = 6 /* puntos de 4 m que se recorren hasta la línea de salida */, PENA_VUELTA = 5; // segundos por volver a la calzada con la tecla T o con el botón
function vuelve() { if (st.phase === 'sale' && !st.paused) { aLaSalida(); return; } if (st.phase !== 'race' || st.paused || VUELCO?.activo || st.box) return; rescue(); st.t0 -= PENA_VUELTA * 1000; flash(`De vuelta a la calzada: +${PENA_VUELTA} s`); }
function rescue() { // volver a la pista en el punto más cercano del circuito, mirando hacia delante
  const k = RITMO.sale(st.idx), n0 = (k + 2) % NC, nx = RITMO.dentro[n0] >= 0 ? (RITMO.dentro[n0] + 1) % NC : n0; st.x = RC[k * 2]; st.z = RC[k * 2 + 1]; st.th = Math.atan2(RC[nx * 2 + 1] - st.z, RC[nx * 2] - st.x);
  st.tResc = performance.now(); st.vx = st.vz = 0; st.steer = 0; st.stuck = 0; st.wrong = 0; st.camInit = false; st.salto = null; st.vfly = st.fly = false; st.air = 0; st.gyp = undefined; if (FIS) FIS.reinicia();
}
function penaliza(k) { // fuera por un desnivel de más de 5 m: a la carretera y 10 segundos; en Cine es un accidente, con su vídeo
  if (VUELCO) { st.idx = k; if (VUELCO.fuerza(st, car, FIS, st.salto && !st.salto.usado ? { w: st.salto.w } : {})) return; }
  st.prog -= ((st.idx - k + NC * 1.5) % NC) - NC / 2; st.idx = k; rescue(); st.t0 -= 10000; snd.thump(6); flash('¡Te has salido! +10 s');
}
function aParrilla() { const k = NC - 3, nxt = (k + 1) % NC; st.x = RC[k * 2]; st.z = RC[k * 2 + 1]; st.th = Math.atan2(RC[nxt * 2 + 1] - st.z, RC[nxt * 2] - st.x); st.idx = k; st.camInit = false; }
function reset() { quitaIA(); if (!$('pausa').hidden) { $('pausa').hidden = true; snd.duerme?.(false); } $('sale').hidden = true; VUELCO?.cancela(); finBox(); st.paradas = 0; if (DES) { DES.repara(); DANO.activo = false; DANO.reinicia(); PANEL.cierra(); AVERIA.limpia(); } if (CINE) { COSAS.limpia(); ENSERES?.limpia(); MESAS.forEach((m) => m.limpia()); BARR?.limpia(); RESTOS.limpia(); fx.limpia(); ARCEN?.limpia(); EFC15?.limpia(); }
  aParrilla();
  if (FIS) FIS.reinicia(); if (CINE) { dicho.clear(); snd.calla(); } st.vx = st.vz = 0; st.steer = 0; st.prog = -3; st.lap = 1; st.laps = []; st.time = 0; st.wrong = 0; st.phase = 'ready'; st.count = 0; st.odo = 0; st.golpes = 0; st.sigueT = 0; st.camInit = false; st.done = false; st.stuck = 0; st.salto = null; st.paused = false; $('nombre').hidden = true; $('otra').hidden = true; st.preguntar = false; st.luz = 0; $('semaforo').style.display = 'none';
  $('msg').textContent = ''; $('sub').textContent = ''; $('listo').hidden = false; $('semaforo').style.display = 'none'; pintaListo();
}
// pantalla estrecha (móvil en vertical): el cuadro de elegir tapa el coche, así que se enseña dentro, copiado de la imagen del juego
const VENTANA = () => CINE && !VISTA && st.phase === 'ready' && innerWidth <= 700 && !$('listo').hidden; let vtn = 0, vtnR = 2;
function pintaVentana() { if (++vtn % 2) return; const c = $('lcv'), r = c.clientWidth / (c.clientHeight || 1), o = renderer.domElement; if (r > 0.5) vtnR = r; if (!c.clientWidth || !o.width) return; const aw = Math.min(o.width, o.height * r), ah = aw / r, w = Math.min(Math.round(aw), Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.round(w / r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d').drawImage(o, (o.width - aw) / 2, (o.height - ah) / 2, aw, ah, 0, 0, w, h); }
function pintaListo() {
  const i = CARS.indexOf(CFG); $('lcar').textContent = CFG.nombre; $('ldesc').textContent = SINTEC ? CFG.desc.replace(/ (En las horquillas, freno de mano|Tecla F: telemetría)\./g, '') : CFG.desc; $('lnum').textContent = CARS.length > 1 ? `${i + 1}/${CARS.length}` : ''; $('lprev').hidden = $('lnext').hidden = CARS.length < 2;
  $('lstats').innerHTML = STAT_NAMES.map((n, k) => `<div><span>${n}</span><b>${'■'.repeat(CFG.stats[k])}<i>${'■'.repeat(5 - CFG.stats[k])}</i></b></div>`).join('');
  $('lsent').hidden = NC !== 891; $('lsent').innerHTML = `<span>SENTIDO</span><b>${INV ? 'Contrario' : 'El de siempre'}</b><small>${SINTEC ? 'toca' : 'V'} para cambiar</small>`; $('ldano').hidden = !DES; $('ldano').innerHTML = `<span>DAÑOS</span><b>${quiereDanos ? 'Sí' : 'No'}</b><small>${SINTEC ? 'toca' : 'N'} para cambiar</small>`; $('ldano').title = quiereDanos ? 'Los golpes estropean el coche' : 'Hay accidentes, pero el coche no se estropea';
  $('lcaja').hidden = !esKart() || (SINTEC && !cajaManual); $('lcaja').innerHTML = `<span>CAMBIO</span><b>${cajaManual ? 'Manual (E sube, Q baja)' : 'Automático'}</b><small>${SINTEC ? 'toca' : '3'} para cambiar</small>`;
  const dm = hayDanos(), r = recordCond(); $('lrec').innerHTML = r ? `Récord en estas condiciones: <b>${fmt(r.t)}</b> · ${etiq(r)}${esc(r.n)}` : `Aún no hay récord ${pinE(ETIQD[dm])}con este coche: ¡sé el primero!`; LIEBRE.carga(condic()); traeLiebre(); $('llie').innerHTML = LIEBRE.de ? `La liebre es ${r && LIEBRE.t <= r.t + 0.004 ? 'el récord' : 'la mejor carrera guardada'}: <b>${esc(LIEBRE.de)}</b> ${fmt(LIEBRE.t)}` : LIEBRE.t ? `${r ? 'El récord aún no tiene recorrido guardado. ' : ''}La liebre es tu mejor carrera: ${fmt(LIEBRE.t)}${LIEBRE.v < 3 ? ` (${LIEBRE.v} ${LIEBRE.v === 1 ? 'vuelta' : 'vueltas'})` : ''}` : `${r ? 'El récord aún no tiene recorrido guardado. ' : ''}La liebre saldrá en cuanto completes una vuelta`; $('kF').hidden = !esR2(); { const m = CINE && R2 && R2.modo ? R2.ajuste : null; $('lfirme').hidden = !m; if (m) $('lfirme').innerHTML = `<span>PREPARADO PARA</span><b>${m.nombre}</b><small>${SINTEC ? 'toca' : 'G'} para cambiar</small>`; const q = !!(CINE && R2 && R2.combustible); $('lcomb').hidden = !q; $('lterr').hidden = !conTerr(); if (q) { const D = R2.deposito; $('lcomb').innerHTML = `<span>COMBUSTIBLE</span><b>${Math.round(D.litros)} l · ${Math.round(R2.cfg.chasis.masa)} kg</b><small>${SINTEC ? 'toca' : 'B'} para cambiar</small>`; } if (conTerr()) { $('lterr').innerHTML = `<span>TERRENO</span><b>${TERR.find((t) => t[0] === R2.cfg.superficiePrueba)?.[1] || ''}</b><small>${SINTEC ? 'toca' : 'T'} para cambiar</small>`; } const mo = q && R2.montaje, te = !mo && conTerr() && R2.cfg.terrenos[R2.cfg.superficiePrueba], DIF = (n) => `<div class="d d${n}"><i>${'●'.repeat(n)}<u>${'●'.repeat(4 - n)}</u></i> ${['', 'Fácil', 'Media', 'Difícil', 'Muy difícil'][n]}</div>`; $('lmont').hidden = !mo && !te; if (te) $('lmont').innerHTML = `${DIF(te.dif[R2.modo()])}${R2.modo() === te.goma ? '' : `<div><b>Ojo:</b> va mejor con ${R2.cfg.modos[te.goma].nombre} (${SINTEC ? 'toca PREPARADO PARA' : 'tecla G'})</div>`}<div><b>Se nota:</b> ${te.nota}</div><div><b>Truco:</b> ${te.truco}</div><div class="o">El tiempo entra en la tabla de este coche con la etiqueta de este terreno.</div>`; if (esKart()) { $('lterr').hidden = $('lcomb').hidden = $('lmont').hidden = false; $('lterr').innerHTML = '<span>TERRENO</span><b>Solo asfalto</b><small>ni tierra, ni arena</small>'; $('lcomb').innerHTML = `<span>KARTS RIVALES</span><b>${KZ.NIVELES.find((q) => q[0] === nivelIA)[1]}</b><small>${SINTEC ? 'toca' : 'B'} para cambiar</small>`; $('lmont').innerHTML = `${avisoKart ? `<div style="color:#ffd23a"><b>No compatible.</b> ${avisoKart}</div>` : ''}<div><b>Solo asfalto:</b> fuera de la calzada pasa de 45 km/h a duras penas.</div><div><b>Truco:</b> frena recto y reduce antes de girar. Si no bajas marchas, se bloquea el eje trasero.</div><div class="o">Récords aparte, por circuito y sentido.</div>`; } if (mo) $('lmont').innerHTML = `${DIF(mo.dif)}<div><b>Ruedas:</b> ${mo.goma} (${String(mo.presion.toFixed(2)).replace('.', ',')} bar)</div><div><b>Se nota:</b> ${mo.nota}</div><div><b>Truco:</b> ${mo.truco}</div>${R2.cfg.superficiePrueba ? '<div class="o">El tiempo entra en la tabla del quad con la etiqueta de este terreno.</div>' : ''}`; } $('lmodo').textContent = rank.modo === 'global' ? '🌍 ranking general' : '💾 ranking en este navegador';
}
let trayendo = false; async function cambiaCoche(d) { if (trayendo) return; const nuevo = CARS[(CARS.indexOf(CFG) + d + CARS.length) % CARS.length]; if (CINE) { trayendo = true; $('lcar').textContent = 'PREPARANDO…'; try { await COCHE3D.trae(nuevo.id); } catch (e) { console.error('coche', e); trayendo = false; pintaListo(); return; } trayendo = false; if (st.phase !== 'ready') return; } ponCoche(nuevo); pintaListo(); await rank.usa(CFG.id, clasR()); pintaListo(); }
let txLie = ''; function pintaLiebre() { const d = LIEBRE.dif, ver = d !== null && (st.phase === 'race' || st.phase === 'done') && LIEBRE.t > 0 && !st.lieFin, tx = ver ? `Liebre ${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)} s` : ''; if (tx === txLie) return; txLie = tx; const e = $('dlie'); e.hidden = !ver; e.textContent = tx; e.className = d < 0 ? 'gana' : 'pierde'; }
function empezar(directo) { if (st.phase !== 'ready' || trayendo) return; armaDanos(); LIEBRE.carga(condic()); LIEBRE.viste(carObj.group); LIEBRE.empieza(); TIEMPOS.carga(condic()); TIEMPOS.empieza(); st.tLie = 0; st.lieFin = false; empiezaKart(); ponIA(); if (CINE) { COCHE3D.lava(); st.vibra = 0; COCHE3D.bajos?.().then(() => { if (COCHE3D.panza) renderer.compileAsync(COCHE3D.panza, cam, scene).catch(() => {}); }); } $('listo').hidden = true; cd0 = 0; st.luz = 0; snd.start(); if (SALIDA && directo !== true) aLaSalida(); else st.phase = 'count'; }
function empiezaKart() { if (!esKart()) return; R2.manual(cajaManual); st.posFin = null; ARB.empieza(-3); VTA.carga(condic()); tResK = st.tResc; st.tIA = 0; }
// ---- en línea: todos salen a la vez desde la parrilla, a la hora que marca la partida (online.js)
function atrasDeMeta(D) { let k = 0, q = 0; for (;;) { const p = (k - 1 + NC) % NC, dx = RC[k * 2] - RC[p * 2], dz = RC[k * 2 + 1] - RC[p * 2 + 1], l = Math.hypot(dx, dz); if (q + l >= D || !l) { const u = l ? (D - q) / l : 0; return { x: RC[k * 2] - dx * u, z: RC[k * 2 + 1] - dz * u, th: Math.atan2(dz, dx), idx: u > 0.5 ? p : k }; } q += l; k = p; } }
function arrancaOnline({ vueltas, puesto, tYa }) { reset(); ONL.reset(); LAPS = vueltas; HUD.vueltas(vueltas); armaDanos(); LIEBRE.carga('_onl'); TIEMPOS.carga(condic() + '_onl'); TIEMPOS.empieza(); empiezaKart(); st.tLie = 0; st.lieFin = true; COCHE3D.lava(); st.vibra = 0; COCHE3D.bajos?.().then(() => { if (COCHE3D.panza) renderer.compileAsync(COCHE3D.panza, cam, scene).catch(() => {}); }); $('listo').hidden = true; snd.start();
  const p0 = atrasDeMeta(12), p = atrasDeMeta(Math.max(0.5, 13 - (SALIDA ? SALIDA.donde(p0.x, p0.z, p0.th, LARGO()).falta : 4) + 8 * Math.max(0, puesto))), l = puesto < 0 ? 0 : puesto % 2 ? 1.75 : -1.75; Object.assign(st, { x: p.x - Math.sin(p.th) * l, z: p.z + Math.cos(p.th) * l, th: p.th, idx: p.idx, prog: p.idx > NC / 2 ? p.idx - NC : p.idx, phase: 'count', luz: 0, camInit: false, tResc: -1e9 }); cd0 = tYa - 2700; }
const kartOnline = () => (esKart() ? { marcha: R2.motor.marcha, manguetas: R2.manguetas } : null);
const condOnline = () => ({ coche: CFG.id, terr: conTerr() ? R2.cfg.superficiePrueba : '', modo: R2?.modo ? R2.modo() : '', comb: R2?.combustible ? Math.round(R2.combustible()) : -1, dano: !!(quiereDanos && DES), sen: INV ? 'inv' : '' });
async function ponCondOnline(c) { const n = CARS.find((q) => q.id === c.coche); if (!n) throw new Error('coche'); if (n !== CFG) { await COCHE3D.trae(n.id); ponCoche(n); } if (conTerr() && TERR.some((t) => t[0] === c.terr) && c.terr !== R2.cfg.superficiePrueba) ponTerreno(c.terr); if (R2.modo && c.modo && c.modo !== R2.modo()) R2.modo(c.modo); await ponFirme(); if (R2.combustible && c.comb >= 0) R2.combustible(c.comb); quiereDanos = !!c.dano; ponSentido(c.sen === 'inv'); pintaListo(); rank.usa(CFG.id, clasR()).then(() => { if (st.phase === 'ready') pintaListo(); }); }
function otraCondOnline(c, q) { const o = { ...c }; if (q === 'danos') o.dano = !c.dano; else if (q === 'sentido') o.sen = c.sen === 'inv' ? '' : 'inv'; else if (q === 'terreno') o.terr = SIMS[c.coche]?.soloAsfalto ? '' : TERR[(TERR.findIndex((t) => t[0] === c.terr) + 1) % TERR.length][0]; else { const n = CARS[(CARS.findIndex((t) => t.id === c.coche) + 1) % CARS.length], S2 = SIMS[n.id], tt = !!(S2.montaje || S2.cfg.terrenos); o.coche = n.id; if (!tt) o.terr = ''; o.modo = S2.modo ? S2.modo() : ''; o.comb = S2.combustible ? Math.round(S2.combustible()) : -1; } if (q !== 'danos' && q !== 'sentido' && o.terr) { const g = SIMS[o.coche].cfg.terrenos?.[o.terr]?.goma; if (g) o.modo = g; } return o; }
const textoCondOnline = (c) => { const n = CARS.find((q) => q.id === c.coche); return `<span>Coche: <b>${esc(n ? n.nombre : c.coche)}</b></span><span>Terreno: <b>${SIMS[c.coche]?.soloAsfalto ? 'solo asfalto' : esc((TERR.find((t) => t[0] === c.terr) || TERR[0])[1].toLowerCase())}</b></span><span>Sentido: <b>${SENTIDO[c.sen === 'inv' ? 1 : 0].toLowerCase()}</b></span><span>Daños: <b>${c.dano ? 'sí' : 'no'}</b></span>`; };
// ---- salida: aproximación, colocarse en la línea y pedir la cuenta atrás (salida.js)
const LARGO = () => (CINE ? COCHE3D.E.L : (carObj && carObj.L) || 4);
function aLaSalida() { st.idx = NC - 3 - ANTES; rescue(); st.prog = -3 - ANTES; st.phase = 'sale'; st.saleOk = false; st.saleTx = ''; $('msg').textContent = ''; COMI?.centro(); }
function pasoSalida(dt) { if (st.phase !== 'sale') { if (!$('sale').hidden) $('sale').hidden = true; return; } const v = Math.hypot(st.vx, st.vz), w = SALIDA.donde(st.x, st.z, st.th, LARGO(), v); if (w.perdido) { aLaSalida(); flash('Colócate en la línea de salida'); return; }
  st.saleOk = w.listo; const tx = w.listo ? 'ok' : w.falta < -0.6 ? 'Te has pasado: da marcha atrás hasta la línea' : w.cerca && v < 0.45 ? 'Pon el coche derecho y centrado en la línea' : 'Avanza despacio y para en la línea de salida'; if (tx !== st.saleTx) { st.saleTx = tx; const e = $('sale'); e.className = w.listo ? 'ok' : ''; $('saletx').textContent = w.listo ? '' : tx; } $('sale').hidden = st.paused; }
function pideCuenta() { if (st.phase !== 'sale' || st.paused || !st.saleOk) return; st.vx = st.vz = 0; st.prog = st.idx > NC / 2 ? st.idx - NC : st.idx; st.phase = 'count'; cd0 = 0; $('sale').hidden = true; }
// récord en las condiciones elegidas (coche, terreno, con o sin daños): el del Top 5 o el que tiene recorrido guardado, el mejor de los dos (con cinco tiempos SIN DAÑOS mejores, uno CON DAÑOS no cabe en el Top 5)
const nTerr = () => (conTerr() ? Math.max(0, TERR.findIndex((q) => q[0] === R2.cfg.superficiePrueba)) : 0);
function recordCond() { const a = rank.primero(hayDanos(), nTerr()), b = RECO.sabe(condic()); return b && (!a || b.t < a.t - 0.004) ? { n: b.n, t: b.t, f: b.dia, c: nTerr(), d: hayDanos() } : a; }
const best = () => { const r = recordCond(); return r ? r.t : 0; };
// trae el recorrido del récord; y si el récord es de este equipo y se corrió antes de que se guardaran los recorridos, lo publica ahora
async function traeLiebre() { const k = condic(), nuevo = await RECO.trae(k); if (condic() !== k) return; const a = rank.primero(hayDanos(), nTerr()), m = LIEBRE.mio, s = RECO.sabe(k);
  if (st.phase === 'ready' && enRed() && a && m && m.v === 3 && Math.abs(m.t - a.t) < 0.006 && (!s || a.t < s.t - 0.004) && !subidas.has(k)) { subidas.add(k); if (await RECO.sube(k, a.n, m) && condic() === k && st.phase === 'ready') pintaListo(); return; }
  if (nuevo && !ONL?.corre) { if (st.phase === 'ready') pintaListo(); else if (st.phase === 'sale' || st.phase === 'count') LIEBRE.carga(k); } }
const subidas = new Set(), enRed = () => rank.modo === 'global' || !!window.__liebres; // __liebres: base de mentira para probar en local
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function setPause(on) { if (ONL?.corre) return; /* en línea la carrera no se para */ if (on && (st.phase === 'race' || st.phase === 'sale' || st.phase === 'count') && !st.paused) { st.paused = true; st.pausedAt = performance.now(); snd.taller?.(null); } else if (!on && st.paused) { st.paused = false; const d = performance.now() - st.pausedAt; st.t0 += d; if (cd0) cd0 += d; } }
function pausa(si = $('pausa').hidden) { if (si) { if (st.paused || !['race', 'sale', 'count'].includes(st.phase)) return; setPause(true); { const o = !!ONL?.corre, e = $('pausa'); e.querySelector('b').textContent = o ? 'MENÚ' : 'PAUSA'; e.querySelector('p').textContent = o ? 'En línea la carrera no se para' : 'El reloj está parado'; $('pausam').textContent = o ? 'Salir de la partida' : 'Volver al menú'; } $('pausa').hidden = false; for (const k in keys) keys[k] = false; if (ONL?.corre) return; snd.duerme?.(true); } else if (!$('pausa').hidden) { $('pausa').hidden = true; snd.duerme?.(false); setPause(false); } } // tecla P, botón ❚❚ o MENÚ del mando
let topD = 0, topHl = -1, topMio = 0; // la tabla que se enseña: 1 con daños, 0 sin daños
function pintaTop() {
  const a = rank.tabla(topD), hl = topD === topMio ? topHl : -1; let h = ''; for (const b of $('top5s').children) { const si = +b.dataset.d === topD; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; }
  for (let i = 0; i < 5; i++) { const r = a[i]; h += r ? `<tr class="${i === hl ? 'hl' : ''}"><td>${i + 1}</td><td>${conTerr() ? pinE(ETIQ[r.c || 0] || ETIQ[0]) : ''}${esc(r.n)}</td><td>${fmt(r.t)}</td><td class="fe">${esc((r.f || '').split('-').reverse().join('/'))}</td></tr>` : `<tr class="vacio"><td>${i + 1}</td><td>---</td><td>-:--.--</td><td></td></tr>`; }
  $('top5t').innerHTML = h;
  $('top5h').textContent = (rank.modo === 'global' ? '🌍 ' : '🏆 ') + CFG.nombre + (INV ? ' · sentido contrario' : '');
  $('top5n').textContent = rank.modo === 'global' ? '3 vueltas · compartido con todos los jugadores' : '3 vueltas · sin conexión con el ranking general: se guarda solo en este navegador';
}
const eligeTop = (d) => { topD = d ? 1 : 0; pintaTop(); };
async function mostrarTop(hl = -1) { topD = topMio = hayDanos(); topHl = hl; pintaTop(); $('top5').hidden = false; setPause(true); await rank.cargar(); if (!$('top5').hidden) pintaTop(); } // se abre en la que se corre (o se va a correr)
const cerrarTop = () => { $('top5').hidden = true; if ($('pausa').hidden) setPause(false); if (st.phase === 'done' && st.preguntar) preguntaOtra(); };
function preguntaOtra() { if (st.phase !== 'done' || !$('nombre').hidden) return; st.preguntar = false; $('otra').hidden = false; }
function otraSi() { $('otra').hidden = true; cd0 = 0; reset(); }
function otraNo() { $('otra').hidden = true; salir(); }
async function guardarNombre() {
  if ($('nombre').hidden || st.guardando) return; st.guardando = true; $('nok').disabled = true;
  const n = $('ninp').value.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().toUpperCase().slice(0, 10) || 'ANÓNIMO';
  const u = LIEBRE.ultima, rec = best(), i = rank.califica(st.finTime, hayDanos()) ? await rank.guarda(n, st.finTime, nTerr(), hayDanos()) : -1; if (u && u.k === condic() && (!rec || u.t < rec) && enRed()) RECO.sube(u.k, n, u); // si es récord, su recorrido pasa a ser la liebre de todos
  st.guardando = false; $('nok').disabled = false; $('nombre').hidden = true; mostrarTop(i);
}
const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };

// saltos en los cambios de rasante: si el terreno cae más deprisa que una trayectoria balística, el coche despega.
// st.vfly = trayectoria balística en curso; st.fly = en el aire de verdad (>25 cm): solo entonces pierde control y cabecea.
const GSALTO = 18;
const GOLPE_SALTO = 14, ALTO_MURO = 1.0, CAIDA_MAX = 5; // m/s contra el muro para saltarlo; m
// nivel cine: rasantes del recorrido donde se despega (curvatura vertical), salvo que justo detrás haya una curva cerrada
const rasantes = (CIR) => { const RASANTES = new Map(), LRAS = []; if (CINE) { const w = (a) => Math.atan2(Math.sin(a), Math.cos(a)), C = (i) => ((i % NC) + NC) % NC, H = (i) => ground(CIR[C(i) * 2], CIR[C(i) * 2 + 1]), an = (i) => Math.atan2(CIR[C(i + 1) * 2 + 1] - CIR[C(i) * 2 + 1], CIR[C(i + 1) * 2] - CIR[C(i) * 2]), K = Array.from({ length: NC }, (_, i) => (H(i + 3) - 2 * H(i) + H(i - 3)) / 142);
  for (let i = 0; i < NC; i++) { if (K[i] > -0.0036) continue; let cima = true; for (let q = -6; q <= 6; q++) if (K[C(i + q)] < K[i] || (q < 0 && K[C(i + q)] === K[i])) cima = false; if (!cima || Math.abs(w(an(i + 11) - an(i))) > 1.15) continue; LRAS.push(i); for (let q = 0; q <= 2; q++) RASANTES.set(C(i + q), -K[i]); } console.log('rasantes', LRAS.join()); } return [RASANTES, LRAS]; }, RAS = [rasantes(CIR), rasantes(CRI)]; let [RASANTES, LRAS] = RAS[0];
const golpeCam = { y: 0, v: 0, r: 0, g: 0, a: 0 }; // la cámara acusa la caída: baja de golpe, rebota y se ladea un poco
function mueveGolpe(dt) { st.tHuella = Math.max(0, (st.tHuella || 0) - dt); const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let i = 0; i < n; i++) { golpeCam.v += (-golpeCam.y * 190 - golpeCam.v * 13) * h; golpeCam.y += golpeCam.v * h; golpeCam.g += (-golpeCam.r * 170 - golpeCam.g * 11) * h; golpeCam.r += golpeCam.g * h * 4; } golpeCam.a += ((st.vfly && st.air > 0.10 ? 1 : 0) - golpeCam.a) * Math.min(1, dt * (st.vfly ? 5 : 9)); if (SALPICA.pend && (SALPICA.pend.t -= dt) <= 0) { if (!st.fly) SALPICA.cae(st, st.gyp ?? 0, SALPICA.pend.f); SALPICA.pend = null; } }
// campo: baches según lo que se recorre, con golpe de cámara, sonido y barro que se pega al coche
const campo = { dist: 0, sig: 1.5, antes: 0 };
function pisaCampo(dt) {
  if (dt <= 0) return; const c = SALPICA.campo, v = Math.hypot(st.vx, st.vz), q = Math.min(1, v / 20); COCHE3D.ensucia(dt, c, v, SALPICA.agua);
  if (c > 0.12 && campo.antes <= 0.12 && v > 5) { snd.entraCampo(q); golpeCam.v -= 0.5 + 1.1 * q; golpeCam.g += (Math.random() - 0.5) * 0.12 * q; } campo.antes = c;
  if (c < 0.1 && v > 2 && FIRME.ok && !st.fly && R2) { // firme de pueblo: golpe de cámara y sonido cuando una rueda cae en un bache o salta una junta
    const W = R2.ruedas, G = W.golpe; let m = 0, w = 0; if (G) { for (let i = 0; i < 4; i++) { const a = Math.abs(G[i]); if (a > 0.008 && !W.dentro[i]) { W.dentro[i] = 1; if (a > Math.abs(m)) { m = G[i]; w = i; } } else if (a < 0.004) W.dentro[i] = 0; G[i] = 0; } st.tBache = (st.tBache || 0) - dt;
      if (m && st.tBache <= 0) { const f = Math.min(1, Math.abs(m) / 0.065) * (0.30 + 0.70 * Math.min(1, v / 25)); st.tBache = 0.11; golpeCam.v += (m < 0 ? -1 : 0.8) * (0.08 + 1.0 * f); golpeCam.g += (w & 1 ? 1 : -1) * 0.10 * f; snd.bache(0.46 * f); st.baches = (st.baches || 0) + 1; if ((touch.g || touch.y > 0) && navigator.vibrate) navigator.vibrate(Math.round(6 + 24 * f)); } }
    st.vibra = q * (0.10 + 0.20 * FIRME.en(FIRME.S, FIRME.L).mal); return; }
  if (c < 0.1 || v < 1.5) { st.vibra = 0; return; } st.vibra = c * q; campo.dist += v * dt;
  if (campo.dist > campo.sig) { campo.dist = 0; campo.sig = 1.6 + Math.random() * 5.5; const f = c * (0.25 + 0.75 * q) * (0.35 + Math.random() * 0.65); golpeCam.v += (Math.random() < 0.7 ? -1 : 0.7) * (0.35 + 1.5 * f); golpeCam.g += (Math.random() - 0.5) * 0.16 * f; snd.bache(f); if ((touch.g || touch.y > 0) && navigator.vibrate) navigator.vibrate(Math.round(12 + 30 * f)); }
}
function vertCine(dt, gy) {
  const gv = (gy - st.gyp) / dt, v = Math.hypot(st.vx, st.vz); st.gyp = gy; st.tSuelo = (st.tSuelo || 0) + dt;
  if (st.vfly) {
    const air = st.ya - gy; st.vy -= 9.81 * (air > 0.9 ? 1.9 : 1) * dt; st.ya += st.vy * dt; st.peak = Math.max(st.peak || 0, st.ya - gy); st.tAire = (st.tAire || 0) + dt;
    if (st.ya <= gy) { const imp = Math.max(0, gv - st.vy); st.vfly = false; st.ya = gy; st.gvs = gv; st.tSuelo = 0; if (st.peak > 0.10) { const f = Math.min(1, 0.25 + imp / 6.5); COCHE3D.cae(imp); if (esR2()) R2.cae(imp); if (imp > 6.4 && conDanos()) { const g = { x: 0, z: 0, y: 0.3, v: imp - 2.4, tipo: 'caida' }; if (DANO.golpe(g) > 0) DES.golpe(g); } snd.aterriza(f, MANTO.t); SALPICA.cae(st, gy, f); SALPICA.pend = { t: 0.10, f: f * 0.55 }; st.tiembla = 0.12 + 0.34 * f; golpeCam.v -= 1.1 + 2.6 * f; golpeCam.g += (Math.random() < 0.5 ? -1 : 1) * 0.10 * f; if (st.peak > 0.35 && (!MANTO.t || MANTO.t === 'pedregal')) fx.chispas(st, f); st.tHuella = 0.10 + 0.14 * f; st.vx *= 1 - 0.02 * f; st.vz *= 1 - 0.02 * f; const lar = Math.hypot(st.x - st.sx0, st.z - st.sz0); if (st.peak > 0.3 && lar > 7 && MANTO.t !== 'duna') flash(`¡Salto! ${lar.toFixed(0)} m`); st.saltos = (st.saltos || 0) + 1; } }
  } else {
    const yb = st.ya + st.gvs * dt - 0.5 * 9.81 * dt * dt, k = RASANTES.get(st.idx) || 0, e = v * v * k, a = st.tSuelo > 0.9 && st.fx && st.fx.vf > 13 && st.fx.road && !st.wrong && e > 2.1;
    if (a || (v > 13 && gy < yb - 0.004)) { st.vfly = true; st.vy = Math.min(st.gvs + (a ? Math.min(4.3, 2.8 + 0.40 * (e - 2.1)) * Math.min(1, (v - 8) / 14) : 0), 8); st.ya = Math.max(yb, gy); st.peak = 0; st.tAire = 0; st.sx0 = st.x; st.sz0 = st.z; if (a) { snd.despega(); } } else { st.ya = gy; st.gvs += (gv - st.gvs) * Math.min(1, 25 * dt); }
  }
  st.air = st.vfly ? Math.max(0, st.ya - gy) : 0; st.fly = st.air > 0.12;
}
function vert(dt, gy) {
  if (!(dt > 0) || st.phase !== 'race' || st.paused || st.gyp === undefined || (Math.abs(gy - st.gyp) > 3 && !st.salto)) { st.gyp = gy; st.ya = gy; st.vfly = false; st.fly = false; st.vy = 0; st.gvs = 0; st.air = 0; return; }
  if (CINE && !st.salto) return vertCine(dt, gy);
  const gv = (gy - st.gyp) / dt; st.gyp = gy;
  if (st.vfly) {
    const air = st.ya - gy; st.vy -= GSALTO * (air > 1.6 ? 2.2 : 1) * dt; st.ya += st.vy * dt; st.peak = Math.max(st.peak || 0, st.ya - gy);
    if (st.ya <= gy) { const imp = Math.max(0, gv - st.vy), big = st.peak > 0.4; st.vfly = false; st.ya = gy; st.gvs = gv; if (big && imp > 2.5) { MANDO.vibra(imp / 9, 260); if (st.fx) st.fx.hit = Math.max(st.fx.hit || 0, imp * 0.5); snd.thump(Math.min(8, imp * 0.5)); fx.puff(st.x, gy, st.z); st.vx *= 0.97; st.vz *= 0.97; st.saltos = (st.saltos || 0) + 1; } }
  } else {
    const yb = st.ya + st.gvs * dt - 0.5 * GSALTO * dt * dt;
    if (Math.hypot(st.vx, st.vz) > 13 && gy < yb - 0.004) { st.vfly = true; st.vy = Math.min(st.gvs, 8); st.ya = yb; st.peak = 0; } else { st.ya = gy; st.gvs += (gv - st.gvs) * Math.min(1, 25 * dt); }
  }
  st.air = st.vfly ? Math.max(0, st.ya - gy) : 0; st.fly = st.air > 0.25;
}
function sueloCoche() { // sobre la carretera, las pendientes se miden solo con la rasante (sin lo que hay tras el muro)
  const p = PL.proj(st.x, st.z); if (!p || p.d > PL.PLANO) return ground;
  return (x, z) => { const q = PL.proj(x, z); return q ? q.h + altoMonton(q) : ground(x, z); };
}
const gasV = () => ((keys.ArrowUp || keys.w || touch.g) ? 1 : Math.max(MANDO.g, touch.b ? 0 : touch.y)); // teclado y botones, todo o nada; el mando y el joystick de la pantalla, progresivos
const frenoV = () => ((keys.ArrowDown || keys.s || touch.b) ? 1 : Math.max(MANDO.b, touch.g ? 0 : -touch.y)); // con un botón pisado, el joystick no le lleva la contraria
const PARED_KART = 9.5; // m/s contra la pared (34 km/h de frente) a partir de los cuales el kart vuelca
function step(dt) {
  const f = [Math.cos(st.th), Math.sin(st.th)], antes = [st.x, st.z];
  let thr = gasV(), brk = frenoV();
  let str = Math.max(-1, Math.min(1, ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0) + touch.x + MANDO.x)) * (st.fly ? 0.25 : 1);
  if ((st.phase !== 'race' && st.phase !== 'sale') || st.fly) { thr = brk = 0; }
  if (st.phase === 'sale') { const v = st.vx * f[0] + st.vz * f[1], w = SALIDA.donde(st.x, st.z, st.th, LARGO()); if (v > 8.5 || (w.falta < 0.25 && w.g < 1.2)) thr = 0; if (v > 0.5 && w.g < 1.2 && w.falta < 0.9 + v * v / 7) { thr = 0; brk = Math.max(brk, 1); } if (v > 0 && w.g < 1.2 && w.falta < 0.15 && w.falta > -1.5) { const q = Math.exp(-14 * dt); st.vx *= q; st.vz *= q; } } // despacio, y si no frenas a tiempo lo para el comisario
  if (st.phase === 'done' && !st.fly) { const v = Math.hypot(st.vx, st.vz), k = (st.idx + 2 + Math.round(v * 0.16)) % NC, e = Math.atan2(RC[k * 2 + 1] - st.z, RC[k * 2] - st.x) - st.th; str = Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.2)); brk = st.vx * f[0] + st.vz * f[1] > 1 ? 0.6 : 0; } // pasada la meta frena solo y sigue la calzada hasta pararse
  st.steer += (str - st.steer) * Math.min(1, (MANDO.on ? 15 : 7) * dt);
  const road = onRoad(st.x, st.z), vf = st.vx * f[0] + st.vz * f[1];
  let nvf, slip0;
  const parrilla = st.phase === 'count' || (st.phase === 'done' && !st.fly && Math.hypot(st.vx, st.vz) < 1.1) ? [st.x, st.z, st.th] : null;
  if (CINE && R2?.esKart) R2.motor.parrilla = st.phase === 'sale' || st.phase === 'count';
  if (CINE) { // física de rally propia; los choques, saltos y el recorrido son los de siempre
    const e = 3, suelo = sueloCoche(), dh = (suelo(st.x + f[0] * e, st.z + f[1] * e) - suelo(st.x - f[0] * e, st.z - f[1] * e)) / (2 * e);
    if (st.fly) { st.x += st.vx * dt; st.z += st.vz * dt; st.th += FIS.r * dt * 0.6; nvf = vf; const gas = gasV(); if (esR2()) R2.aire(dt, gas, st.air || 0); else FIS.rpm += ((gas ? 1.04 : 0.35) - FIS.rpm) * Math.min(1, dt * (gas ? 9 : 3)); } else { const r = (esR2() ? R2 : FIS).paso(dt, st, { dist: road ? 0 : (PL.proj(st.x, st.z) || { d: 99 }).d, thr, brk, str: st.steer, mano: !!keys[' '] && st.phase !== 'done', asfalto: road, firme: road ? FIRME.situa(st.x, st.z) : null, pend: dh, agua: road && SALPICA ? SALPICA.agua : 0 }, CFG); nvf = r.vf; slip0 = r.desl; }
    if (st.phase === 'count' && esR2()) R2.salida(dt, gasV(), !!keys[' ']); else if (st.phase === 'count' && gasV()) FIS.rpm += (0.62 + Math.sin(performance.now() * 0.02) * 0.05 - FIS.rpm) * Math.min(1, dt * 9);
  } else {
  const vmax = road ? CFG.vmax : CFG.vmaxOff;
  let a = 0;
  if (thr) a += vf < vmax ? CFG.acc : 0; if (brk) a += vf > 0.5 ? -46 : (vf > -9 ? -13 : 0);
  const e = 3; // pendiente: cuesta arriba frena, abajo empuja
  const suelo = sueloCoche(), dh = (suelo(st.x + f[0] * e, st.z + f[1] * e) - suelo(st.x - f[0] * e, st.z - f[1] * e)) / (2 * e);
  a += -9.8 * dh * 0.55;
  a -= vf * (road ? 0.16 : CFG.dragOff) + Math.sign(vf) * 0.6;
  const dvf = a * dt;
  // velocidad: componente longitudinal + lateral con agarre
  let lx = st.vx - f[0] * vf, lz = st.vz - f[1] * vf; slip0 = Math.hypot(lx, lz);
  const grip = (keys[' '] ? 1.4 : road ? CFG.grip : CFG.gripOff); const kk = Math.exp(-grip * dt); lx *= kk; lz *= kk;
  nvf = vf + dvf; st.vx = f[0] * nvf + lx; st.vz = f[1] * nvf + lz;
  const sp0 = Math.hypot(st.vx, st.vz);
  st.th += st.steer * Math.min(1.5, Math.abs(nvf) / 7) * (nvf >= 0 ? 1 : -1) * (1.7 * CFG.giro / (1 + sp0 / 30)) * dt * (keys[' '] ? 1.5 : 1);
  st.x += st.vx * dt; st.z += st.vz * dt;
  }
  if (parrilla) { // hasta el ¡YA! no se mueve nadie: con el gas pisado el motor sube de vueltas, pero el embrague ya empujaba el coche
    [st.x, st.z, st.th] = parrilla; st.vx = st.vz = nvf = slip0 = 0; if (FIS) FIS.r = FIS.ax = FIS.ay = 0; if (R2) R2.ruedas.forEach((q) => { q.w = 0; });
  }
  const sp = Math.hypot(st.vx, st.vz);
  // colisiones con edificios, muros y vallas: con el contorno real de cada vehículo (choque.js)
  let hit = 0;
  { const i = Math.floor((st.x + HALF) / CELL), j = Math.floor((st.z + HALF) / CELL), cerca = []; for (let ii = i - 1; ii <= i + 1; ii++) for (let jj = j - 1; jj <= j + 1; jj++) { const ss = SEG.get(ck(ii, jj)); if (ss) for (const s of ss) if (!(s[4] && (st.salto || (st.air || 0) > ALTO_MURO))) cerca.push(s); }
    const p = mueve(cajaDe(CFG.id), antes[0], antes[1], st.x, st.z, st.th, cerca, (sg, nx, nz) => {
      const muro = sg[4], vn = st.vx * nx + st.vz * nz;
      const cruzado = VUELCO && Math.abs(Math.cos(st.th) * nx + Math.sin(st.th) * nz) < 0.60; // de lado contra un muro bajo: tropieza con él y vuelca por encima
      if (muro && muro.baja && st.phase === 'race' && vn < (cruzado ? -8.5 : -GOLPE_SALTO)) { st.salto = { t: 0, k: st.idx, h: muro.h, w: cruzado ? new THREE.Vector3(-nz, 0, nx).multiplyScalar(Math.min(4.2, -vn * 0.30)) : null }; st.vfly = true; st.vy = 4; st.ya = muro.h + 1.1; st.peak = 1; st.gyp = ground(st.x, st.z); snd.thump(6); return 'pasa'; }
      if (st.salto && muro) return 'pasa';
      if (vn < 0 && sg.bar && BARR) { const q = BARR.golpe(sg, nx, nz, -vn, st.x, st.z, CFG.id); if (q) { if (q.v) { golpeaDano(sg, nx, nz, q.v); st.vx -= q.quita * vn * nx; st.vz -= q.quita * vn * nz; hit = Math.max(hit, q.v); if (q.v > 3) st.hitT = 0.35; } return; } } // de agua: cede
      if (esKart() && VUELCO && st.phase === 'race' && (VUELCO.activo || (vn < -PARED_KART && VUELCO.choca(st, car, FIS, nx, nz)))) { if (vn < 0) golpeaDano(sg, nx, nz, -vn); hit = Math.max(hit, -vn); return; } // un kart no aguanta un golpe así sobre las ruedas
      if (vn < 0) { golpeaDano(sg, nx, nz, -vn); st.vx -= 1.25 * vn * nx; st.vz -= 1.25 * vn * nz; hit = Math.max(hit, -vn); if (vn < -3) st.hitT = 0.35; }
    }); st.x = p.x; st.z = p.z; }
  if (st.phase === 'race') st.odo += Math.hypot(st.vx, st.vz) * dt;
  st.fx = { road, thr, brk, slip: slip0, vf: nvf, sp: Math.hypot(st.vx, st.vz), hit: Math.max(hit, (st.fx && st.fx.hit) || 0) }; st.slide = !!keys[' '] && !esKart() && st.fx.sp > 6; if (MANDO.on) { if (hit > 0.6) MANDO.vibra(hit / 7, 220); else if (!road && st.fx.sp > 5 && performance.now() - (st.tVib || 0) > 150) { st.tVib = performance.now(); MANDO.vibra(0.12 + Math.min(0.22, st.fx.sp * 0.008), 170); } } if (CINE) { if (hit > 0.6) snd.choque(hit); if (hit > 2 && performance.now() - (st.tResto || 0) > 250) { st.tResto = performance.now(); const l = Math.hypot(st.vx, st.vz) || 1; RESTOS.golpe(st.x + st.vx / l * cajaDe(CFG.id)[1] * 0.8, st.z + st.vz / l * cajaDe(CFG.id)[1] * 0.8, st.vx, st.vz, Math.min(10, hit), CFG.id === 'sierra' ? 0xf1f0ea : CFG.id === 'raid' ? 0xf0aa14 : CFG.id === 'raptor' ? 0x123a9c : CFG.id === 'kart' ? 0x0b1a33 : CFG.id === 'mini' ? 0x9b1218 : 0x8d9094); } } else if (hit > 2.5) snd.thump(hit);
  if (ONL?.corre) { const g = ONL.toca(); if (g > 0.5) { snd.choque(g); st.tiembla = Math.max(st.tiembla || 0, Math.min(0.12, g * 0.012)); if (MANDO.on) MANDO.vibra(g / 7, 220); if (g > 2 && performance.now() - (st.tResto || 0) > 250) { st.tResto = performance.now(); RESTOS.golpe(st.x, st.z, st.vx, st.vz, Math.min(10, g), 0x8d9094); } } } // toques con los demás coches
  if (IA && st.phase === 'race' && !st.fly) { const g = IA.choca(st); if (g > 0.5) { snd.choque(g); st.tiembla = Math.max(st.tiembla || 0, Math.min(0.10, g * 0.012)); } }
  if (hit > 0) { const k2 = Math.max(0.55, 1 - hit * 0.035); st.vx *= k2; st.vz *= k2; if (FIS) FIS.r *= 0.6; } // el golpe frena según su fuerza, rozar apenas frena
  const lim = HALF - 25; st.x = Math.max(-lim, Math.min(lim, st.x)); st.z = Math.max(-lim, Math.min(lim, st.z));
  if (st.salto) { // ha saltado el muro
    st.salto.t += dt; const caida = st.salto.h - ground(st.x, st.z);
    if (caida > CAIDA_MAX && (!st.vfly || st.salto.t > 1.2)) penaliza(st.salto.k);
    else if (!st.vfly && st.salto.t > 0.6) st.salto = null;
  } else if (st.phase === 'race') { const p = PL.proj(st.x, st.z); if ((!p || p.d > PL.PLANO) && PL.H[kE(st.idx)] - ground(st.x, st.z) > CAIDA_MAX) penaliza(st.idx); }
  // progreso sobre el circuito (ventana alrededor del índice actual)
  let bi = st.idx, bd = 1e18;
  for (let o = -6; o <= 45; o++) { const k = (st.idx + o + NC) % NC, d = (RC[k * 2] - st.x) ** 2 + (RC[k * 2 + 1] - st.z) ** 2; if (d < bd) { bd = d; bi = k; } }
  if (bd < 40 * 40) {
    let dlt = bi - st.idx; if (dlt > NC / 2) dlt -= NC; if (dlt < -NC / 2) dlt += NC;
    st.prog += dlt; st.idx = bi; st.wrong = dlt < 0 ? st.wrong + dt : Math.max(0, st.wrong - dt * 2);
  }
  if (st.phase === 'race') { st.stuck = sp < 1.5 && (thr || brk) ? st.stuck + dt : 0; $('sub').textContent = st.stuck > 2.5 ? ATASCO : $('sub').textContent === ATASCO ? '' : $('sub').textContent; }
  $('wrong').style.display = st.wrong > 0.8 && st.phase === 'race' ? 'block' : 'none';
  if (st.phase === 'race' && esKart()) { const re = st.tResc !== tResK; tResK = st.tResc; const c = ARB.paso(st.prog, st.x, st.z, road || !!st.box || st.fly, re || !!st.box); if (re) VTA.mancha(); if (c) { VTA.mancha(); st.t0 -= c.segundos * 1000; flash(`Has recortado ${c.metros} m: +${c.segundos} s`); } }
  if (st.phase === 'race') {
    st.time = (performance.now() - st.t0) / 1000;
    const lapNow = Math.min(LAPS, Math.floor(Math.max(0, st.prog) / NC) + 1);
    if (lapNow > st.lap) { st.laps.push(st.time - (st.laps.reduce((s, v) => s + v, 0))); st.lap = lapNow; if (esKart()) VTA.cierra(st.laps[st.laps.length - 1]); { const tv = st.laps[st.laps.length - 1], col = TIEMPOS.cierra(tv); flash(`Vuelta ${st.laps.length}: ${fmt(tv)}${col === MORADO ? ' · ¡Récord de vuelta!' : col === VERDE ? ' · ¡Mejoras tu tiempo!' : ''}${IA ? ` · vas ${IA.puesto(st)}.º` : ''}`); $('sub').style.color = col; } cantaVuelta(); if (!ONL?.corre) LIEBRE.parcial(st.time, st.laps.length); }
    TIEMPOS.paso(st.time - st.laps.reduce((q, v) => q + v, 0), st.prog - (st.lap - 1) * NC); if (esKart()) VTA.paso(st.prog, st.time - st.laps.reduce((q, v) => q + v, 0)); { const N = TIEMPOS.nuevo; if (N && N.id !== st.trId) { st.trId = N.id; if (!CINE && N.n < 3) { flash(`Tramo ${N.n}: ${fmt(N.t)}${N.dif === null ? '' : ` (${N.dif < 0 ? '−' : '+'}${Math.abs(N.dif).toFixed(2)})`}`); $('sub').style.color = N.col; } } }
    if (st.prog >= LAPS * NC) finish();
  }
}
let flashT = 0, flashX = ''; function flash(t) { $('sub').style.color = ''; $('sub').textContent = flashX = t; flashT = 2.5; }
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
const CARD = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
function tiempoVoz(t) { const d = Math.floor(t), m = Math.floor(d / 60), s = d % 60; return [m ? `${m} ${m === 1 ? 'minuto' : 'minutos'}` : '', s ? `${s} ${s === 1 ? 'segundo' : 'segundos'}` : ''].filter(Boolean).join('. '); } // a gritos y por la radio, sin décimas: están en pantalla
function cantaVuelta(total) { if (!CINE) return; const n = st.laps.length, t = st.laps[n - 1], mejor = n > 1 && t < Math.min(...st.laps.slice(0, -1)); snd.di(`${['', 'Primera', 'Segunda', 'Tercera'][n] || CARD[n] || n} vuelta. ${tiempoVoz(t)}.${mejor ? ' ¡La más rápida!' : ''}${total ? ` Meta. Tiempo total. ${tiempoVoz(total)}.` : ''}`, true); } // el copiloto canta cada paso por meta
const NUM = ['', 'horquilla', 'dos', 'tres', 'cuatro', 'cinco', 'seis'], LADO = (n) => (n.dir > 0 ? 'derecha' : 'izquierda');
function copiloto() { // canta la curva con unos cuatro segundos de margen y enlaza la siguiente si va pegada
  const N = EXTRAS.notes || []; if (st.phase !== 'race' || st.paused || !N.length) return; const v = Math.hypot(st.vx, st.vz); if (v < 3) return;
  if (BOX && conDanos() && (INV ? (st.idx > NC - 65 && st.prog < LAPS * NC - NC / 2) || st.idx < 1 : st.idx > 800 && st.idx < 862)) { const id = st.lap + ':box'; if (!dicho.has(id) && !snd.habla()) { const p = DANO.peor(); if (p > (INV || st.lap < LAPS ? 0.4 : 0.7)) { dicho.add(id); snd.di(`¡Parque de asistencia a la ${INV ? 'derecha' : 'izquierda'}! ¡Entra a reparar!`, true); flash(`Parque de asistencia a la ${INV ? 'derecha' : 'izquierda'}: reparar cuesta ${AJ.box} s`); } } } // solo si hay algo serio que arreglar
  for (let q = 0; q < N.length; q++) { const n = N[q], d = RITMO.falta(st.idx, n.i), id = st.lap + ':' + n.i; if (d < 8 || d > 22 + v * 3.6 || dicho.has(id)) continue; dicho.add(id); const di = (m) => (m.sev === 1 ? `horquilla ${LADO(m)}` : `${LADO(m)} ${NUM[m.sev]}`); let t = di(n); const m = N[(q + 1) % N.length], e = RITMO.falta(n.i, m.i); if (e < 60) { t += ', y ' + di(m); dicho.add(st.lap + ':' + m.i); } else if (e < 400) t += `, ${Math.round(e / 50) * 50}`; snd.di(t); return; }
  if (JUAN && st.lap === 1 && !dicho.has('juan') && !snd.habla()) { const f = INV ? NC - st.idx - 698 : 698 - st.idx, d = f * 4; if (d > -14 && d < 12 + v * 2.6) { dicho.add('juan'); snd.di('¡Sonríe, que nos está grabando Juan!', true); return; } }
  if (MANTO.t !== 'duna') for (const i of LRAS) { if (RITMO.dentro[i] >= 0) continue; const d = RITMO.falta(st.idx, i), id = st.lap + ':s' + i; if (d < 14 || d > v * 2.6 || dicho.has(id) || snd.habla()) continue; dicho.add(id); if (v * v * RASANTES.get(i) > 2.1) snd.di('¡salto!'); break; }
  // en dunas hay un salto cada poco: ni voz ni letrero de «¡salto!» (Alberto, 23-12-2026)
}
function updatePace() {
  const notes = EXTRAS.notes || []; if (!notes.length) return;
  const idx0 = st.idx, list = notes.map((n) => ({ n, d: RITMO.falta(idx0, n.i) })).filter((o) => o.d > 6).sort((a, b) => a.d - b.d).slice(0, 3);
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
crearPanelMeta({ $, activa: () => st.phase === 'done' && !ONL?.corre });
function finish() {
  if (ONL?.corre) { st.phase = 'done'; st.laps.push(st.time - st.laps.reduce((q, v) => q + v, 0)); st.finTime = st.time; TIEMPOS.cierra(st.laps[st.laps.length - 1]); $('msg').style.fontSize = ''; $('msg').textContent = '¡META!'; $('sub').style.color = ''; flashT = 0; ONL.meta(st.time); return; }
 
  st.phase = 'done'; st.laps.push(st.time - st.laps.reduce((q, v) => q + v, 0)); const tf = st.time, malo = esKart() && !ARB.valida(LAPS), pue = IA ? IA.puesto({ prog: 1e6 - tf }) : 0; st.posFin = IA ? [pue, IA.R.length + 1] : null; if (esKart()) VTA.cierra(st.laps[st.laps.length - 1]); st.finTime = tf; st.lieFin = true; if (!malo) LIEBRE.fin(tf); cantaVuelta(tf); TIEMPOS.cierra(st.laps[st.laps.length - 1]); $('sub').style.color = '';
  const lapsTxt = st.laps.map((l, i) => `<b style="color:${TIEMPOS.cols[i] || '#fff'}">V${i + 1} ${fmt(l)}</b>`).join(' · ') + (TIEMPOS.todos.length ? `<br><small style="font-size:.72em;opacity:.95">${TIEMPOS.todos.map((L, i) => `V${i + 1}: ` + L.map((x) => `<b style="color:${x.col}">${x.t >= 60 ? fmt(x.t) : x.t.toFixed(2)}</b>`).join(' / ')).join(' &nbsp;·&nbsp; ')}</small>` : '') + (pue ? `<br>Has quedado <b>${pue}.º</b> de ${IA.R.length + 1}` : '') + (malo ? `<br><b style="color:#ffb52e">Tiempo no válido para el récord:</b> ${ARB.cortes ? `${ARB.cortes} ${ARB.cortes === 1 ? 'recorte' : 'recortes'} de pista (+${ARB.castigo} s)` : 'te has saltado algún control'}` : '') + facturaTxt();
  $('msg').style.fontSize = ''; $('msg').textContent = '¡META!';
  $('sub').innerHTML = `Tiempo total <b>${fmt(tf)}</b><br>${lapsTxt}<br>Comprobando el ranking…`; flashT = 0; st.preguntar = true;
  Promise.all([rank.cargar(), RECO.trae(condic(), true)]).then(() => {
    if (st.phase !== 'done' || st.finTime !== tf) return;
    const dm = hayDanos(), b = best(), nuevo = !malo && (!b || Math.round(tf * 100) < Math.round(b * 100)), entra = !malo && (rank.califica(tf, dm) || (nuevo && RECO.vale)), /* un récord de sus condiciones pide nombre aunque no quepa en el Top 5 */ ct = TIEMPOS.total(tf, nuevo);
    $('sub').innerHTML = `Tiempo total <b style="color:${ct}">${fmt(tf)}</b>${nuevo ? ` · ¡NUEVO RÉCORD ${ETIQD[dm][0]}!` : ct === VERDE ? ' · ¡Mejoras tu tiempo!' : entra ? ' · ¡Top 5!' : b ? ` · récord ${ETIQD[dm][0].toLowerCase()} ${fmt(b)}` : ''}<br>${lapsTxt}${entra ? '' : '<br>🏆 ver Top 5'}`;
    if (!entra) setTimeout(preguntaOtra, 900);
    if (entra) { $('ntiempo').textContent = fmt(tf); $('ninp').value = ''; $('nombre').hidden = false; setTimeout(() => $('ninp').focus(), 50); }
  });
}
// ---------------------------------------------------------------- bucle
let CAMARA = (() => { try { return localStorage.getItem('sep3d_juego_camara') || 'cabina'; } catch (e) { return 'cabina'; } })(); const CAMS = ['cabina', 'capo', 'fuera', 'alta'], NCAM = { cabina: 'CABINA', capo: 'CAPÓ', fuera: 'PERSECUCIÓN', alta: 'PERSECUCIÓN ALTA' };
// cámara alta: metros libres detrás del coche antes de tocar la fachada de un edificio (con tres rayos en abanico)
function libreAtras(x, z, dx, dz, L, aire = 1.0, min = 1.6) {
  let m = L; const i0 = Math.floor((Math.min(x, x + dx * L) - 2 + HALF) / CELL), i1 = Math.floor((Math.max(x, x + dx * L) + 2 + HALF) / CELL), j0 = Math.floor((Math.min(z, z + dz * L) - 2 + HALF) / CELL), j1 = Math.floor((Math.max(z, z + dz * L) + 2 + HALF) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of SEG.get(ck(i, j)) || []) { if (s.length > 4) continue; const ex = s[2] - s[0], ez = s[3] - s[1];
    for (const o of [-0.13, 0, 0.13]) { const ux = dx - dz * o, uz = dz + dx * o, D = ux * ez - uz * ex; if (Math.abs(D) < 1e-6) continue; const px = s[0] - x, pz = s[1] - z, t = (px * ez - pz * ex) / D, q = (px * uz - pz * ux) / D; if (t > 0 && t < m && q > -0.02 && q < 1.02) m = t; } }
  return m < L ? Math.max(min, m - aire) : L;
}
// vista con el ratón: arrastrar para mirar; en marcha vuelve sola al frente y con doble clic, al momento
const raton = { yaw: 0, pit: 0, ty: 0, tp: 0, on: false, x: 0, y: 0, quieto: 9 };
{ const cv = $('c'); cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || VISTA || st.phase === 'ready') return; raton.on = true; raton.x = e.clientX; raton.y = e.clientY; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', (e) => { if (!raton.on) return; raton.ty = Math.max(-3.1, Math.min(3.1, raton.ty - (e.clientX - raton.x) * 0.0052)); raton.tp = Math.max(-0.75, Math.min(0.55, raton.tp - (e.clientY - raton.y) * 0.0036)); raton.x = e.clientX; raton.y = e.clientY; });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { raton.on = false; raton.quieto = 0; cv.style.cursor = ''; }); cv.addEventListener('dblclick', () => { raton.ty = raton.tp = 0; }); cv.addEventListener('contextmenu', (e) => e.preventDefault()); }
function miraRaton(dt, sp) { if (!raton.on) { raton.quieto += dt; if (raton.quieto > 1.2 && sp > 3 && !st.paused) { const f = Math.exp(-2.6 * dt); raton.ty *= f; raton.tp *= f; } } const k = 1 - Math.exp(-14 * dt); raton.yaw += (raton.ty - raton.yaw) * k; raton.pit += (raton.tp - raton.pit) * k; return Math.abs(raton.yaw) > 0.002 || Math.abs(raton.pit) > 0.002; }
function cambiaCamara() { raton.ty = raton.tp = 0; CAMARA = CAMS[(CAMS.indexOf(CAMARA) + 1) % CAMS.length]; try { localStorage.setItem('sep3d_juego_camara', CAMARA); } catch (e) { /* sin almacenamiento */ } st.camCorte = (st.camCorte || 0) + 1; st.camInit = false; flash('Cámara: ' + NCAM[CAMARA]); }
const CABEZA = crearCabeza(), cabeza = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mira: 0 }, qCam = new THREE.Quaternion(), mCam = new THREE.Matrix4(), aCam = new THREE.Vector3(), bCam = new THREE.Vector3(), uCam = new THREE.Vector3();
function camaraDentro(dt, sp) { // va montada en el coche; la cabeza se mueve con las inercias y mira un poco hacia la curva
  const c = carObj.cuerpo, dentro = CAMARA === 'cabina'; const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { const tx = -FIS.ax * 0.0035, tz = -FIS.ay * 0.0040; cabeza.vx += ((tx - cabeza.x) * 120 - cabeza.vx * 15) * h; cabeza.x += cabeza.vx * h; cabeza.vz += ((tz - cabeza.z) * 120 - cabeza.vz * 15) * h; cabeza.z += cabeza.vz * h; }
  cabeza.mira += ((st.fx && st.fx.vf > 2 ? st.steer * 0.13 + FIS.beta * 0.35 : 0) - cabeza.mira) * Math.min(1, dt * 5); const t = performance.now() * 0.001, vib = Math.min(1, sp / 32) * 0.0022;
  const ojo = COCHE3D.ojo, ca = COCHE3D.E.caida; if (dentro && ojo) aCam.set(ojo.x + cabeza.x * 0.5, ojo.y + vib * Math.sin(t * 43), ojo.z + cabeza.z * 0.5); else if (dentro) aCam.set(-0.60 + cabeza.x, 1.165 + (COCHE3D.E.alto || 0) + vib * Math.sin(t * 43), 0.06 + (COCHE3D.E.ojo || 0) + cabeza.z); else aCam.set(...(COCHE3D.E.capo || [0.72, 1.13]), 0), aCam.y += vib * Math.sin(t * 43);
  const a = cabeza.mira; bCam.set(aCam.x + Math.cos(a) * 5, aCam.y - (dentro ? ca || 0.50 : 0.42), aCam.z + Math.sin(a) * 5 - (dentro && !ca ? 0.10 : 0)); c.localToWorld(aCam); c.localToWorld(bCam); uCam.set(0, 1, 0).transformDirection(c.matrixWorld).lerp(upV, 0.35).normalize(); mCam.lookAt(aCam, bCam, uCam); cam.quaternion.setFromRotationMatrix(mCam);
  { const H = CABEZA.paso(st.paused ? 0 : dt, aCam.y, FIS.ax, FIS.ay, sp, st.fx && st.fx.road === false ? 1 : st.fx?.vf > 2 ? 0.25 : 0), q = dentro ? 1 : 0.35; cam.rotateX(H.pit * q); cam.rotateZ(H.rol * q); if (dentro) { bCam.set(aCam.x, aCam.y, aCam.z); c.worldToLocal(bCam); bCam.x += H.x * 0.6; bCam.y += H.y; bCam.z += H.z * 0.6; c.localToWorld(bCam); aCam.copy(bCam); } }
  cam.position.copy(aCam); camPos.copy(aCam);
}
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
  if (LIEBRE.grupo.visible) { mini.fillStyle = '#9fdcff'; mini.beginPath(); mini.arc(mx(LIEBRE.grupo.position.x), mz(LIEBRE.grupo.position.z), 3.5, 0, 7); mini.fill(); }
  mini.fillStyle = '#ff3b2a'; mini.beginPath(); mini.arc(mx(st.x), mz(st.z), 4, 0, 7); mini.fill();
}
let last = performance.now(), cd0 = 0;
let alza = 0; // la cámara se levanta hacia el cielo mientras hay fuegos artificiales
// fluidez: se compara con el refresco real de la pantalla (50, 60, 120 Hz...) y, si no llega, primero baja puntos, luego espacia las sombras y por último pasa a los ajustes del nivel siguiente
let esperaCine = 4000, escalon = 0, sombraCada = Q.cada, vivo = CAL.nivel; const msC = [];
// lo aprendido la última vez con este nivel: se empieza cerca de ahí (un poco por encima, por si el equipo va hoy más libre)
let fPuntos = 1; try { const a = JSON.parse(localStorage.getItem('sep3d_juego_puntos') || 'null'); if (CINE && a && a.n === CAL.nivel && a.f > 0.5 && a.f < 1) fPuntos = Math.min(1, a.f * 1.12); } catch (e) { /* sin almacenamiento */ }
function ponPuntos() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(CINE_PX / (innerWidth * innerHeight)))); resize(); }
// Si el equipo se ahoga en carrera se va bajando poco a poco (puntos, sombras, nivel) hasta que vaya estable, sea cual sea el nivel elegido; si después
// aguanta un buen rato, se recupera por el mismo camino hasta ese nivel. Cada recuperación que sale mal alarga la espera de la siguiente. (Alberto, 23-12-2026)
const FLU = { calma: 0, espera: 15000, subio: -1e9, tocado: false };
const apuntaPuntos = () => { try { localStorage.setItem('sep3d_juego_puntos', JSON.stringify({ n: vivo, f: CINE_PX / AJUSTES[vivo].px })); } catch (e) { /* sin almacenamiento */ } };
const pxPantalla = () => innerWidth * innerHeight * Math.min(devicePixelRatio || 1, 2) ** 2;
function cambiaVivo(n, f) { vivo = n; escalon = 0; fPuntos = f; aplicaVivo(AJUSTES[n]); pintaNiveles(); }
let flojas = 0; // medidas seguidas con algún tirón
function ajustaCine(ms) { if (document.hidden || ms > 250 || (!LIGERO && !document.hasFocus())) return; msC.push(ms); if (msC.length > 150) msC.shift(); esperaCine -= ms; if (esperaCine > 0 || msC.length < (ms > 40 ? 60 : 150)) return;
  const o = [...msC].sort((a, b) => a - b), pant = Math.max(8, o[Math.min(7, o.length >> 4)]), lentos = msC.filter((x) => x > Math.max(pant, 11) * 1.45).length / msC.length, media = msC.reduce((a, b) => a + b, 0) / msC.length, q = AJUSTES[vivo], tope = Math.min(q.px, pxPantalla()), ahora = performance.now();
  flojas = lentos > 0.05 && media > 11 ? flojas + 1 : 0;
  if (!(media > 22 || (lentos > 0.10 && media > 11) || flojas > 1)) { // va bien: ¿se puede recuperar algo?
    FLU.calma += msC.reduce((a, b) => a + b, 0); msC.length = 0; if (FLU.calma < FLU.espera || lentos > 0.02) return; FLU.calma = 0;
    if (CINE_PX < tope * 0.98) { CINE_PX = Math.min(tope, CINE_PX * 1.2); ponPuntos(); sombraCada = q.cada; apuntaPuntos(); if (CINE_PX >= tope * 0.98 && vivo === CAL.nivel && FLU.tocado) { FLU.tocado = false; flash(`Recuperada la calidad ${NOMBRE[vivo]}`); } }
    else if (ORDEN.indexOf(vivo) > ORDEN.indexOf(CAL.nivel)) { const n = ORDEN[ORDEN.indexOf(vivo) - 1]; cambiaVivo(n, 0.7); if (n === CAL.nivel && CINE_PX >= Math.min(AJUSTES[n].px, pxPantalla())) FLU.tocado = false; flash(`Va estable: subo a calidad ${NOMBRE[n]}`); } else return;
    FLU.subio = ahora; esperaCine = 1500; console.log('fluidez: sube', vivo, Math.round(CINE_PX)); return; }
  FLU.calma = 0; if (ahora - FLU.subio < 20000) { FLU.espera = Math.min(180000, FLU.espera * 2.5); FLU.subio = -1e9; }
  const suelo = q.px * 0.6, n = ORDEN[ORDEN.indexOf(vivo) + 1], mal = media > 40; escalon++;
  if (n && ((CINE_PX <= suelo * 1.01 && media > 22) || (mal && escalon > 1))) { CAL.justo(); cambiaVivo(n, 1); FLU.tocado = true; flash(`El equipo va forzado: bajo a calidad ${NOMBRE[n]}`); }
  else if (escalon === 3 && q.sombra) sombraCada = Math.max(2, sombraCada + 1);
  else if (CINE_PX > suelo * 1.01) { CINE_PX = Math.max(suelo, Math.min(CINE_PX, pxPantalla()) * (mal ? 0.7 : 0.85)); ponPuntos(); apuntaPuntos(); if (!FLU.tocado) { FLU.tocado = true; flash('El equipo va forzado: bajo un poco la imagen'); } } else return;
  msC.length = 0; esperaCine = 2000; console.log('fluidez: baja', vivo, 'escalón', escalon, 'media', media.toFixed(1)); }
// La gráfica se saturó y el navegador le quitó la imagen al juego: volver a pintar encima deja el pueblo a medias, así que se guarda la carrera, se recarga
// con menos calidad y se sigue desde el mismo punto, con el reloj parado mientras tanto.
let sinImagen = false; const T_CARGA = performance.now();
function avisoGrafica(t, boton) { let e = $('grafica'); if (!e) { e = document.createElement('div'); e.id = 'grafica'; e.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;text-align:center;padding:24px;background:#12171cf2;color:#f6f8f8;font:500 clamp(17px,2.4vw,24px)/1.45 system-ui,sans-serif'; document.body.append(e); } e.innerHTML = `<div style="max-width:30em">${t}</div>`; if (boton) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Reintentar'; b.style.cssText = 'font:600 18px system-ui;padding:12px 26px;border:0;border-radius:10px;background:#ff7a1a;color:#111;cursor:pointer'; b.onclick = () => location.reload(); e.append(b); } }
if (CINE) canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); if (sinImagen) return; sinImagen = true; try { snd.calla(); } catch (e) { /* sin sonido */ }
  const corre = !ONL?.corre && (st.phase === 'race' || (st.phase === 'count' && st.sigueT > 0)), t = st.phase === 'race' ? (st.paused ? st.time : (performance.now() - st.t0) / 1000) : st.sigueT || 0;
  const n = (PERDIDA && performance.now() - T_CARGA < 300000 ? PERDIDA.n : 0) + 1; // seguidas: menos de cinco minutos desde la anterior
  const ok = apuntaPerdida({ n, nivel: CAL.nivel, carrera: corre ? { coche: CFG.id, inv: INV, t, idx: st.idx, prog: st.prog, lap: st.lap, laps: st.laps, odo: st.odo, golpes: st.golpes || 0, tiempos: TIEMPOS.estado(), liebre: LIEBRE.estado(), danos: conDanos() ? DANO.estado() : null } : null });
  if (n > 4) { avisoGrafica('La tarjeta gráfica no da abasto. Cierra otras pestañas o programas con 3D y vuelve a intentarlo.' + (corre && ok ? ' Tu carrera está guardada.' : ''), true); return; }
  avisoGrafica(`La gráfica se ha saturado. Bajo la calidad${corre && ok ? ' y sigues la carrera donde estabas, con el tiempo parado' : ''}…`); setTimeout(() => location.reload(), 1800); });
async function sigueCarrera(g) { // tras recargar: mismo coche, sitio, vuelta y tiempo, con su cuenta atrás
  const c = CARS.find((q) => q.id === g.coche); if (!c) return; if (!!g.inv !== INV) { ponSentido(!!g.inv); await rank.usa(CFG.id, clasR()); } if (c !== CFG) { await COCHE3D.trae(c.id); ponCoche(c); reset(); await rank.usa(CFG.id, clasR()); }
  empezar(true); TIEMPOS.retoma(g.tiempos); if (g.liebre) LIEBRE.retoma(g.liebre); if (g.danos && conDanos()) { DANO.retoma(g.danos); DES.aplica(DANO); } Object.assign(st, { idx: g.idx, prog: g.prog, lap: g.lap, laps: g.laps, odo: g.odo, golpes: g.golpes, time: g.t, sigueT: g.t }); rescue();
}
let corte0 = 0; let antes = 0; // hora del cuadro anterior, para medir la fluidez
function frame(now) {
  if (sinImagen) return;
  if (!frame.solo) requestAnimationFrame(frame);
  if (VIDEO?.abierta && !frame.solo) { last = now; if (!VISTA) MANDO.lee(0.016); return; } // con el vídeo delante no se dibuja el 3D: toda la potencia, para el vídeo
  const dt = Math.max(0.0005, Math.min(0.04, (now - last) / 1000)); // nunca cero ni negativo: la física divide por él
  last = now; if (!frame.solo && !VISTA) MANDO.lee(dt);
  if (st.phase === 'ready') miniRender(now);
  rotuloBox(); if (SALIDA) { pasoSalida(dt); SALIDA.paso(now / 1000, st.phase === 'sale', st.saleOk); }
  if (st.phase === 'count' && !st.paused) {
    if (!cd0) cd0 = now; const c = 3 - Math.floor((now - cd0) / 900); $('semaforo').style.display = CINE ? 'none' : 'block'; if (CINE) $('msg').textContent = c > 0 && c < 4 ? c : '';
    if (c > 3) st.luz = 0; else if (c > 0) { if (!CINE) $('msg').textContent = ''; drawSemaforo(4 - c, false); if (st.luz !== c) { st.luz = c; snd.beep(440, 0.18); if (CINE) snd.di(['', 'uno', 'dos', 'tres'][c]); } }
    else { drawSemaforo(3, true); snd.beep(880, 0.45); if (CINE) snd.di('¡Pisa a fondo!'); $('msg').textContent = '¡YA!'; st.phase = 'race'; st.t0 = ONL?.corre ? cd0 + 2700 : performance.now() - (st.sigueT || 0) * 1000; st.sigueT = 0; st.luz = 0; setTimeout(() => { if (st.phase === 'race') { $('msg').textContent = ''; $('semaforo').style.display = 'none'; } }, 800); cd0 = 0; }
  }
  if (SEMF) { if (st.phase === 'count' && !st.paused && cd0) SEMF.pon(Math.max(0, Math.min(5, 1 + Math.floor((now - cd0) / 450)))); else if (st.phase === 'sale') SEMF.pon(st.saleOk && !st.paused ? 5 : ''); else if (st.phase === 'race' && SEMF.estado && SEMF.estado !== 'verde') { SEMF.pon('verde'); st.tSemf = now; } else if (st.phase !== 'count' && !(st.phase === 'race' && now - st.tSemf < 1500)) SEMF.pon(''); }
  if (VUELCO?.activo && st.phase !== 'race') VUELCO.cancela();
  if (VUELCO?.activo) { if (!st.paused) { if (VUELCO.remata()) st.fx = { road: true, thr: 0, brk: 0, slip: 0, vf: 0, sp: 0, hit: 0 }; else { st.time = (performance.now() - st.t0) / 1000; TIEMPOS.paso(st.time - st.laps.reduce((q, v) => q + v, 0), st.prog - (st.lap - 1) * NC); VUELCO.pinta(fmt(st.time)); } } }
  else if (st.box) { if (st.phase !== 'race') finBox(); else if (!st.paused) pasoBox(dt); }
  else if (!st.paused && (st.phase === 'race' || st.phase === 'sale' || st.phase === 'count' || st.phase === 'done')) { step(dt); vigilaBox(dt); st.hitT = Math.max(0, (st.hitT || 0) - dt); if (VUELCO && st.phase === 'race') VUELCO.vigila(dt, st, car, FIS, PL.proj(st.x, st.z)); }
  const acc = VUELCO?.activo ? VUELCO : null; let AC = null;
  if (flashT > 0) { flashT -= dt; if (flashT <= 0 && $('sub').textContent === flashX) $('sub').textContent = ''; } // también en el menú y en la salida: si no, el aviso se quedaba toda la carrera
  // coche: posición y orientación sobre el terreno
  const gy = ground(st.x, st.z), e = 2.2, suelo = sueloCoche(); if (acc) { st.vfly = st.fly = false; st.air = 0; st.gyp = undefined; st.salto = null; $('wrong').style.display = 'none'; } else vert(dt, gy); let y = st.vfly ? Math.max(gy, st.ya) : gy;
  tmpA.set(-(suelo(st.x + e, st.z) - suelo(st.x - e, st.z)) / (2 * e), 1, -(suelo(st.x, st.z + e) - suelo(st.x, st.z - e)) / (2 * e)).normalize();
  if (st.fly) { const hs = Math.max(8, Math.hypot(st.vx, st.vz)), m = st.vy / hs + (CINE ? 0.055 - Math.min(0.10, (st.tAire || 0) * 0.13) : 0); tmpA.set(-Math.cos(st.th) * m, 1, -Math.sin(st.th) * m).normalize(); } // en el aire cabecea según la trayectoria
  st.pitchUp.lerp(tmpA, Math.min(1, (st.fly ? 5 : 10) * dt)).normalize();
  const fw = tmpB.set(Math.cos(st.th), 0, Math.sin(st.th)); fw.addScaledVector(st.pitchUp, -fw.dot(st.pitchUp)).normalize();
  const rt = new THREE.Vector3().crossVectors(fw, st.pitchUp).normalize();
  mat4.makeBasis(fw, st.pitchUp, rt); car.quaternion.setFromRotationMatrix(mat4); car.position.set(st.x, y + 0.1 + (st.box ? st.box.alza || 0 : 0) - (MANTO.t && !st.vfly ? HUNDE[MANTO.t] : 0), st.z);
  if (acc) { AC = acc.coche(st.paused ? 0 : dt, st, car); y = car.position.y - 0.1; }
  if (ONL) ONL.paso(dt, now); if (KZ && esKart()) pasoKart(dt, now); // los demás coches
  // cámara
  { const da = st.phase === 'race' && !st.paused && st.fx && st.fx.thr && !st.fly ? 0.30 + 0.70 * Math.max(0, Math.min(1, (FIS ? FIS.ax : 0) / 4.5)) : 0, a = st.alzaCam || 0; st.alzaCam = a + (da - a) * Math.min(1, dt * (da > a ? 2.6 : 1.7)); } // persecución: al acelerar la cámara se levanta y al soltar vuelve a bajar
  const sp = Math.hypot(st.vx, st.vz), ALTA = CINE && CAMARA === 'alta', back = ALTA ? 8.0 + sp * 0.075 : CINE ? (COCHE3D.E.atras3 || 4.9) + sp * 0.035 : 7.5 + sp * 0.07, tir = CINE ? COCHE3D.tiron || 0 : 0, atras = tir + (ALTA ? (st.libre = Math.min(back, (st.camInit ? st.libre || back : back) + 6 * dt, libreAtras(st.x, st.z, -Math.cos(st.th), -Math.sin(st.th), back))) : back), hgt = ALTA ? 5.7 + sp * 0.026 : CINE ? (COCHE3D.E.altoFuera || 1.75) + sp * 0.006 + 0.62 * st.alzaCam + 0.65 * (st.subeSal = (st.subeSal || 0) + ((COMI && st.phase === 'sale' ? 1 : 0) - (st.subeSal || 0)) * Math.min(1, dt * 1.6)) : 3.4 + sp * 0.02; // al colocarse en la salida, la cámara sube un poco para ver al comisario por encima del techo
  const cx = st.x - Math.cos(st.th) * atras, cz = st.z - Math.sin(st.th) * atras, cy = Math.max(ground(cx, cz) + (CINE ? 0.9 : 1.6), y + hgt);
  if (!st.camInit) { camPos.set(cx, cy, cz); st.camInit = true; st.camCorte = (st.camCorte || 0) + 1; } else { const y0 = camPos.y; camPos.lerp(tmpB.set(cx, cy, cz), 1 - Math.exp(-(ALTA ? 7 : CINE ? 11 : 7) * dt)); if (CINE) { st.camY = (st.camY || 11) + ((st.vfly ? 3.2 : 11) - (st.camY || 11)) * Math.min(1, dt * (st.vfly ? 20 : 3)); camPos.y = Math.max(ground(camPos.x, camPos.z) + 0.7, y0 + (cy - y0) * (1 - Math.exp(-st.camY * dt))); } }
  // ruedas, luces de freno
  if (carObj) { const vfw = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th); carObj.wheels.forEach((w) => { w.spin.rotation.z -= (AC ? AC.ruedas * AC.dt : vfw * dt) / w.R; if (w.front) w.piv.rotation.y = CINE ? -FIS.d : -st.steer * 0.45; });
    const bk = st.fx && st.fx.brk; if (CINE) { const gi = gearInfo(sp, vfw, st.fx && st.fx.thr); st.rpm = gi.rpm; const peta = FIS.peta; FIS.peta = false; st.peta = peta; COCHE3D.mueve(AC ? AC.dt : dt, AC ? { peta: false, campo: 0, susp: null, firme: null, aire: 0.5, volante: Math.sin(AC.tiempo * 7) * 0.4, ax: AC.acel.x * 0.15, ay: 0, v: AC.ruedas, freno: AC.tiempo < 0.8, marcha: gi.gear, metros: st.odo || 0, rpm: AC.rpm, bar: 0, giro: FIS.d, beta: 0, rumbo: st.th, piloto: null, caido: true } : { peta, campo: st.phase === 'race' && !st.paused && !st.fly ? SALPICA.campo : 0, susp: esR2() ? R2.ruedas.cuerpo : null, firme: esR2() && !st.fly ? (R2.ruedas.aire && R2.ruedas.fb ? R2.ruedas.fb.map((h, i) => h + R2.ruedas.aire[i]) : R2.ruedas.fb) : null, aire: st.vfly ? st.air : 0, volante: st.fly ? st.steer : Math.max(-1, Math.min(1, FIS.d / 0.42)), ax: FIS.ax, ay: FIS.ay, v: sp, freno: (!!keys[' '] && !esKart()) || (gi.gear === 'R' ? !!(st.fx && st.fx.thr) : bk), marcha: gi.gear, metros: st.odo || 0, rpm: gi.rpm, bar: R2 && R2.motor ? R2.motor.bar || 0 : 0, giro: FIS.d, beta: FIS.beta, rumbo: st.th, piloto: R2 && !st.fly ? R2.piloto : null }); COCHE3D.situa(car); if (AC) { VUELCO.sombra(car); COCHE3D.zarandea?.(AC.dt, AC.acel); COCHE3D.jinetea?.(AC.tiempo); st.rpm = AC.rpm; } } else ['tailL', 'tailR'].forEach((q) => { const c = carObj.parts[q].material.color; if (CINE) c.setRGB(bk ? 14 : 2.6, bk ? 0.7 : 0.10, bk ? 0.3 : 0.05); else c.set(bk ? 0xff2a1a : 0x7a1010); }); }
  if (st.phase === 'race' || st.phase === 'done') { if (ONL?.corre || IA) LIEBRE.oculta(); else if (!st.paused && !frame.solo) { if (st.phase === 'done') st.tLie = (st.tLie || st.finTime) + dt; LIEBRE.paso(st.phase === 'race' ? st.time : st.tLie, st.prog, car, st.phase === 'race'); } } else LIEBRE.oculta();
  pintaLiebre();
  if (SALPICA) { SALPICA.terreno = st.terreno = MANTO.t; SALPICA.gas = st.fx && st.fx.thr ? 1 : 0; } const sx = AC ? { ...st, vx: 0, vz: 0, fx: null, slide: false, tHuella: 0 } : st; if (SALPICA) SALPICA.update(st.paused || st.phase !== 'race' ? 0 : AC ? AC.dt : dt, sx, car.position.y, CAMARA === 'cabina'); if (ARCEN) ARCEN.update(st.paused ? 0 : AC ? AC.dt : dt, sx, car.position.y, MANTO.t, st.fx && st.fx.thr ? 1 : 0); if (SALPICA && !acc) pisaCampo(st.paused || st.phase !== 'race' ? 0 : dt); if (AC) COCHE3D.ensucia(AC.parado ? 0 : AC.dt, 0.8, 12, 0); if (KZ && VUELCO && esKart() && !VISTA) { HUK ||= KZ.crearHumos({ TI: VUELCO.TI, fx, ground, LIGERO }); if (!AC && !st.paused) { HUK.paso(Math.min(dt, 0.05), { car, st, X: KZ.VIVO.X, golpe: COCHE3D.golpe }); COCHE3D.golpe = 0; if (IA) HUK.rivales(dt, RVK.L); } } if (VUELCO) VUELCO.polvo(st.paused ? 0 : AC ? AC.dt : dt, cam, renderer.domElement.height);
  if (CFG.id === 'c15' && !EFC15) traeEF(); if (EFC15) EFC15.paso(st.paused ? 0 : AC ? AC.dt : dt, { es: CFG.id === 'c15', cuerpo: COCHE3D.cuerpo, zaga: conDanos() ? DANO.d.zaga : 0, fuego: st.phase === 'race' ? SIMS.c15.fuego : 0, peta: st.peta, accidente: !!AC });
  pasoDanos(dt, acc, AC); const fr = fx.update(st.paused ? 0 : AC ? AC.dt : dt, sx, cam, renderer.domElement.height); if (CINE && SALPICA.campo > 0.02) fr.shake *= 0.25; if (st.tiembla > 0) { fr.shake = Math.max(fr.shake, st.tiembla); st.tiembla = Math.max(0, st.tiembla - dt * 0.9); } snd.menu(st.phase === 'ready' || st.phase === 'load', !VISTA, !!ONL?.voz && [0, 1, 2, 3].some((s) => ONL.voz.de(s) === 1)); snd.update(AC ? 0 : Math.hypot(st.vx, st.vz), !AC && st.fx && st.fx.thr ? 1 : 0, st.fx ? st.fx.slip : 0, st.fx ? st.fx.road === false : false, (st.phase === 'race' || (CINE && (st.phase === 'count' || st.phase === 'sale'))) && !st.paused, st.rpm || 0.2, CINE ? { fis: FIS, campo: SALPICA.campo, vel: Math.hypot(st.vx, st.vz), goma: SALPICA.goma, muerto: DANO.abandono, terreno: st.terreno, peta: st.peta, aire: AC ? true : st.fly, camara: st.phase === 'ready' || (AC && !acc.libre && !acc.dentro) ? 'fuera' : AC && acc.dentro ? 'cabina' : CAMARA, limpia: COCHE3D.vuelta } : undefined); if (CINE && !acc) copiloto();
  if (VISTA) {
    if (!V.init) { V.x = CIR[0]; V.z = CIR[1]; V.init = true; }
    const sp2 = 40 * dt * (1 + V.r / 60), fw = [-Math.cos(V.ang), -Math.sin(V.ang)], rt = [-fw[1], fw[0]];
    if (keys.w || keys.ArrowUp) { V.x += fw[0] * sp2; V.z += fw[1] * sp2; } if (keys.s || keys.ArrowDown) { V.x -= fw[0] * sp2; V.z -= fw[1] * sp2; }
    if (keys.d || keys.ArrowRight) { V.x -= rt[0] * sp2; V.z -= rt[1] * sp2; } if (keys.a || keys.ArrowLeft) { V.x += rt[0] * sp2; V.z += rt[1] * sp2; }
    V.y = ground(V.x, V.z); const cxp = V.x + Math.cos(V.ang) * V.r, czp = V.z + Math.sin(V.ang) * V.r;
    camPos.set(cxp, Math.max(ground(cxp, czp) + 1.8, V.y + V.alt), czp); vistaLook.x = V.x; vistaLook.y = V.y + 1.5; vistaLook.z = V.z; st.camInit = true; car.visible = false;
  } else if (st.phase === 'ready') { const a = (window.__orbit !== undefined ? window.__orbit : now * 0.00035 + 0.6), rr = CINE ? COCHE3D.E.selector || 5.6 : REAL ? 11.5 : 9.2; camPos.set(st.x + Math.cos(a) * rr, y + (CINE ? 1.35 : 2.4) + Math.sin(now * 0.0007) * 0.3, st.z + Math.sin(a) * rr); st.camInit = true; }
  cam.position.copy(camPos);
  if (CINE && !VISTA && st.phase !== 'ready' && (CAMARA === 'fuera' || ALTA)) { // persecución: si entre el coche y la cámara hay una casa o un muro alto, se acerca por encima del techo en vez de meterse dentro
    const ox = camPos.x - st.x, oz = camPos.z - st.z, l = Math.hypot(ox, oz) || 1, m = libreAtras(st.x, st.z, ox / l, oz / l, l, 0.9, 0.6); st.topeCam = Math.min(l, m, (st.topeCam || l) + 5 * dt);
    if (st.topeCam < l - 0.01) { const q = st.topeCam / l, x = st.x + ox * q, z = st.z + oz * q; cam.position.set(x, Math.max(ground(x, z) + 0.9, camPos.y + (ALTA ? 0 : (1 - q) * 1.1)), z); }
  }
  if (fr.shake > 0) cam.position.add(tmpA.set((Math.random() - 0.5) * fr.shake, (Math.random() - 0.5) * fr.shake, (Math.random() - 0.5) * fr.shake)); if (VISTA) camLook.set(vistaLook.x, vistaLook.y, vistaLook.z); else if (VENTANA()) camLook.set(st.x, y + (CFG.id === 'raptor' ? 0.86 : CFG.id === 'kart' ? 0.42 : 0.62), st.z); else if (st.phase === 'ready') { const rx = -(st.z - camPos.z), rz = st.x - camPos.x, rl = Math.hypot(rx, rz) || 1; camLook.set(st.x + (rx / rl) * (innerWidth > 700 ? (CINE ? 1.1 : 2.6) : 0), y + (innerWidth > 700 ? 0.8 : 1.9), st.z + (rz / rl) * (innerWidth > 700 ? (CINE ? 1.1 : 2.6) : 0)); } else camLook.set(st.x + Math.cos(st.th) * 7, y + (ALTA ? 0.4 : 1.4), st.z + Math.sin(st.th) * 7); if (!VISTA && st.phase !== 'ready') { alza += ((fuegos.activo ? 1 : 0) - alza) * Math.min(1, 2.2 * dt); camLook.y += alza * 6.5; const pc = $('pace'); if (pc) pc.style.opacity = (1 - 0.75 * alza).toFixed(2); } cam.lookAt(camLook);
  const DENTRO = CINE && !st.box && CAMARA !== 'fuera' && CAMARA !== 'alta' && (st.phase === 'race' || st.phase === 'sale' || st.phase === 'count' || st.phase === 'done'); if (CINE) { COCHE3D.camara(DENTRO && CAMARA === 'cabina', DENTRO); LLUVIA.material.uniforms.cerca.value = DENTRO && CAMARA === 'cabina' ? 2.7 : 0.6; LLUVIA.material.uniforms.vc.value.set(st.vx, 0, st.vz).multiplyScalar(st.paused || st.phase === 'ready' ? 0 : 1); if (DENTRO) { camaraDentro(dt, sp); if (fr.shake > 0) cam.position.y += (Math.random() - 0.5) * fr.shake * 0.12; if (alza > 0.01) cam.rotateX(alza * 0.12); } }
  if (CINE && st.phase !== 'ready' && !VISTA) { mueveGolpe(st.paused ? 0 : dt); if (st.vibra > 0.01 && !st.paused && st.phase === 'race') { const w = now * 0.001, a = st.vibra * (DENTRO ? 0.0062 : 0.016); cam.position.y += a * (Math.sin(w * 83) + 0.7 * Math.sin(w * 131 + 1)); cam.rotateZ(a * 0.30 * Math.sin(w * 71 + 2)); cam.rotateX(a * 0.28 * Math.sin(w * 97)); } cam.position.y += golpeCam.y * (DENTRO ? 0.35 : 1); cam.rotateZ(golpeCam.r * (DENTRO ? 0.6 : 1)); cam.rotateX(golpeCam.y * (DENTRO ? 0.35 : 0.10)); }
  if (!VISTA && st.phase !== 'ready' && miraRaton(dt, sp)) { // vista con el ratón: dentro se gira la cabeza; fuera, la cámara da la vuelta al coche
    if (DENTRO) { cam.rotateY(raton.yaw); cam.rotateX(raton.pit); } else { const ox = cam.position.x - st.x, oz = cam.position.z - st.z, c = Math.cos(raton.yaw), s = Math.sin(raton.yaw), l = Math.hypot(ox, oz) || 1, dx = (ox * c + oz * s) / l, dz = (oz * c - ox * s) / l, L = Math.max(2.6, libreAtras(st.x, st.z, dx, dz, l)), k = Math.min(1, Math.abs(raton.yaw) * 1.5 + Math.abs(raton.pit) * 2), px = st.x + dx * L, pz = st.z + dz * L; cam.position.set(px, Math.max(ground(px, pz) + 0.5, cam.position.y - raton.pit * l * 1.1), pz); camLook.lerp(tmpA.set(st.x, y + 1.0, st.z), k); cam.lookAt(camLook); }
  }
  cam.fov = (CINE ? golpeCam.a * 5 : 0) + (DENTRO ? (CAMARA === 'cabina' ? COCHE3D.E.fov || 60 : 62 + Math.min(8, sp * 0.2)) : CINE && st.phase !== 'ready' ? 58 + Math.min(12, sp * 0.3) : VENTANA() ? Math.atan(Math.max(0.52, vtnR * (CFG.id === 'raptor' ? 0.33 : CFG.id === 'kart' ? 0.25 : 0.27)) / Math.min(cam.aspect, vtnR)) * 114.6 : st.phase === 'ready' ? 42 : 62 + Math.min(14, sp * 0.35)); cam.updateProjectionMatrix();
  { const sx = Math.round(st.x), sz = Math.round(st.z); sun.target.position.set(sx, y, sz); sun.position.set(sx + SUNDIR.x * 450, y + SUNDIR.y * 450, sz + SUNDIR.z * 450); }
  if (acc && !VISTA) { if (acc.libre) acc.camara(dt, cam, st, car); else { if (acc.camara(st.paused ? 0 : dt, cam, st, car)) st.camCorte = (st.camCorte || 0) + 1; COCHE3D.camara(acc.dentro, acc.dentro); LLUVIA.material.uniforms.cerca.value = acc.dentro ? 2.7 : 0.6; } }
  if (st.box && !VISTA) { const pl = BOX.camara(cam, { x: st.x, z: st.z, th: st.th, L: COCHE3D.E.L }, st.box.t / T_BOX); if (pl !== st.box.plano) { st.box.plano = pl; st.camCorte = (st.camCorte || 0) + 1; } cam.updateProjectionMatrix(); }
  if (OCULTAS) OCULTAS.mira(cam.position.x, cam.position.y, cam.position.z, kE(st.idx), VISTA || st.phase === 'load' || !!document.getElementById('load'));
  if (CINE) { CI.T.value = now / 1000; MATAS.mira(cam.position.x, cam.position.z); MINIS.forEach((m) => { const b = m.userData.mini, d = Math.hypot(b.center.x - cam.position.x, b.center.z - cam.position.z) - b.radius; m.visible = !m.userData.tapada && d < m.userData.hasta * (0.5 + 0.5 * Q.alcance); m.castShadow = Q.sombraTodo && d < 8; }); MA.SECO.value += ((DENTRO ? 0 : 1) - MA.SECO.value) * Math.min(1, dt * 5); ROCAS.mira(cam.position.x, cam.position.z); FLASH.coche.value.set(st.x, 0, st.z); FLASH.alto.value = renderer.domElement.height; }
  if (typeof sunGlow !== 'undefined') sunGlow.position.copy(cam.position).addScaledVector(SUNDIR, 1150);
  skyDome.position.copy(cam.position); sunDisc.position.copy(cam.position).addScaledVector(SUNDIR, 1180); sunDisc.lookAt(cam.position);
  cloudsRef.children.forEach((c, i) => { c.position.x += (1.2 + (i % 3) * 0.5) * dt; if (c.position.x > 1700) c.position.x = -1700; });
  if (REAL && !VISTA) { if (antes) { if (CINE) ajustaCine(now - antes); }; antes = now; }
  if (APARC && (frame.nA = (frame.nA || 0) + 1) % 6 === 1) { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; APARC.mira(cam.position.x, cam.position.z, -e[8] / l, -e[10] / l); }
  if (ENSERES && !st.paused && st.phase !== 'load') { const en = st.phase === 'race', g = ENSERES.paso(dt, st.x, st.z, st.th, en ? st.vx : 0, en ? st.vz : 0, (f, n) => snd.graba?.('cristal', 0.22 + 0.55 * f, n ? 0.62 + 0.16 * Math.random() : 0.80)); if (g > 0) snd.thump(g * 1.5); for (const t of ENSERES.L) { for (const [a, b, v] of t.pisa) if (conDanos() && DANO.pisa((a > 0 ? 0 : 2) + (b > 0 ? 1 : 0), Math.random() < RIESGO * Math.min(1.3, 0.5 + v / 22))) break; t.pisa.length = 0; } } // cacharros por los aires, y riesgo de pinchazo al pisarlos
  if (!st.paused && st.phase !== 'load') for (const m of MESAS || []) { m.mira(cam.position.x, cam.position.z); const en = st.phase === 'race', g = m.paso(dt, st.x, st.z, st.th, en ? st.vx : 0, en ? st.vz : 0, (f, n) => { if (n) snd.graba?.('cristal', 0.25 + 0.5 * f, 0.95 + 0.2 * Math.random()); }); m.pisa.length = 0; if (g > 0 && performance.now() - (st.tMesa || 0) > 220) { st.tMesa = performance.now(); const v = Math.hypot(st.vx, st.vz), c = Math.cos(st.th), s = Math.sin(st.th); snd.thump(0.8 + g); snd.graba?.(CHOCA, 0.25 + 0.4 * g, 1.15 + 0.2 * Math.random()); st.vx *= 1 - 0.05 * g; st.vz *= 1 - 0.05 * g; if (conDanos()) { const z = m.lado || 0, q = { x: (st.vx * c + st.vz * s > 0 ? 1 : -1) * cajaDe(CFG.id)[1] * 0.95, z: z * 0.7, y: 0.55, v: v * 0.35, tipo: 'chapa' }; if (DANO.golpe(q) > 0) DES.golpe(q); } } } // las mesas de los bares salen volando
  if (COSAS && !st.paused && st.phase !== 'load') { const g = COSAS.paso(dt, st.x, st.z, st.th, st.phase === 'race' ? st.vx : 0, st.phase === 'race' ? st.vz : 0); if (g > 0) { snd.thump(g); if (g > 0.2) { st.vx *= 0.99; st.vz *= 0.99; } } }
  AMB.update(now / 1000); if (NAVI) NAVI.paso(now / 1000); if (ACC) ACC.mira(cam.position.x, cam.position.z); if (SOS) { const d = SOS.mira(st.x, st.z); if (CINE && snd.sirena) snd.sirena(st.paused || st.phase === 'load' || st.phase === 'ready' ? 0 : 0.045 * Math.max(0, 1 - d / 95) ** 2); } if (PUBLICO && !st.paused) PUBLICO.aparta(st.x, st.z, st.vx, st.vz, dt);
  if (st.phase === 'race' && !st.paused) { const hits = AMB.golpea(st.x, st.z, st.vx, st.vz, Math.hypot(st.vx, st.vz)); if (hits.length) { st.golpes = (st.golpes || 0) + hits.length; hits.forEach(([hx, hz]) => fx.puff(hx, ground(hx, hz), hz)); snd.thump(1.4); st.vx *= 0.94; st.vz *= 0.94; } }
  { const nb = fuegos.update(st.paused ? 0 : dt, cam, renderer.domElement.height); if (nb) snd.boom(Math.min(0.4, 0.14 + nb * 0.08)); const ds = fuegos.destello, fl = $('flash'); if (fl) { fl.style.opacity = Math.min(0.55, ds.v * 0.6).toFixed(3); if (ds.v > 0.02) fl.style.background = 'radial-gradient(ellipse at 50% 30%, #' + ds.c.toString(16).padStart(6, '0') + ' 0%, transparent 70%)'; } }
  if (REAL && !DENTRO && !acc && st.phase !== 'ready') cam.rotateZ(-st.steer * Math.min(1, sp / 30) * 0.075); // inclina la cámara en las curvas
  { const spd = $('speed'), sg = spd.getContext('2d'); if (frame.rayas) { sg.clearRect(0, 0, spd.width, spd.height); frame.rayas = false; } if (st.phase === 'race' && !acc && sp > 22) { frame.rayas = true; const W = spd.width, H = spd.height, n = Math.min(40, Math.floor((sp - 22) * 2.4)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r0 = 0.55 + Math.random() * 0.25, l = 0.06 + Math.random() * 0.14 * Math.min(1, (sp - 22) / 14); sg.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.16})`; sg.lineWidth = 1 + Math.random() * 1.6; sg.beginPath(); sg.moveTo(W / 2 + Math.cos(a) * r0 * W * 0.62, H / 2 + Math.sin(a) * r0 * H * 0.62); sg.lineTo(W / 2 + Math.cos(a) * (r0 + l) * W * 0.62, H / 2 + Math.sin(a) * (r0 + l) * H * 0.62); sg.stroke(); } } }
  if (CINE) COCHE3D.retro(renderer, scene, DENTRO && CAMARA === 'cabina', [LLUVIA]);
  if (CRUCES) CRUCES.paso(now / 1000); if (BARR && !st.paused) BARR.paso(dt); if (META) META.paso(st.paused ? 0 : dt, cam); if (LUZ) LUZ.intensity = esKart() ? 0 : st.box ? 30 : 260; if (BOX) BOX.paso({ dt: st.paused ? 0 : dt, t: now / 1000, activo: !!quiereDanos, conviene: convieneBox(), p: st.box ? st.box.t / T_BOX : ONL?.pBox ?? null }, cam);
  if (JUAN) JUAN.mira(cam.position, st.x, st.z, dt); if (COMI && SALIDA) COMI.update(st.paused ? 0 : dt, { salida: SALIDA, w: SALIDA.donde(st.x, st.z, st.th, LARGO()), st, cam }); if (BAR) BAR.mira(cam.position.x, cam.position.z); if (PERI) PERI.mira(cam.position.x, cam.position.z); for (const q of RINCON || []) q.mira(cam.position.x, cam.position.z, dt);
  if (CASTILLO) CASTILLO.paso({ snd, cam, dentro: DENTRO && CAMARA === 'cabina', corre: !VISTA && st.phase === 'race' && !st.paused, dt });
  if (PERI?.paso) PERI.paso({ snd, cam, dentro: DENTRO && CAMARA === 'cabina', corre: !VISTA && st.phase === 'race' && !st.paused, dt }); // el rock de la taberna
  if (MEGA && !VISTA) MEGA.paso({ dt, cam, dentro: DENTRO && CAMARA === 'cabina', corre: st.phase === 'race' && !st.paused, carrera: st.phase === 'race', k: INV ? 676 - kE(st.idx) : st.idx, v: sp, lap: st.lap, id: CFG.id, difer: LIEBRE.dif !== null ? LIEBRE.dif : TIEMPOS.dif, modo: TELE.M.modo, parado: TELE.M.para });
  if (TELE && !VISTA && st.phase !== 'ready' && st.phase !== 'load') { const cb = DENTRO && CAMARA === 'cabina', gi = gearInfo(sp, st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), st.fx && st.fx.thr); // la tele: tu coche visto desde fuera
    TELE.paso({ dt: st.paused ? 0 : dt, ahora: now / 1000, cam, car, cuerpo: COCHE3D.cuerpo, k: kE(st.idx), kl: INV ? 676 - kE(st.idx) : st.idx, v: sp, nivel: vivo, corre: st.phase === 'race' && !st.paused, di: snd.di, largo: (carObj && carObj.L) || 4, fuera: [LLUVIA],
      D: { lista: rank.tabla(hayDanos()), dif: LIEBRE.dif !== null ? LIEBRE.dif : TIEMPOS.dif, lap: Math.min(st.lap, LAPS), t: Math.max(0, st.time - st.laps.reduce((q, v) => q + v, 0)), col: TIEMPOS.enVivo, mejor: TIEMPOS.mejor, coche: CFG.nombre.toUpperCase(), v: sp, rpm: st.rpm || 0, marcha: gi.gear, x: st.x, z: st.z },
      visto(c, h) { COCHE3D.camara(false, false); COCHE3D.situa(car); skyDome.position.copy(c.position); skyDome.scale.setScalar(0.3); FLASH.alto.value = h; },
      repon() { COCHE3D.camara(cb, DENTRO); COCHE3D.situa(car); VUELCO?.sombra(car); skyDome.position.copy(cam.position); skyDome.scale.setScalar(1); FLASH.alto.value = renderer.domElement.height; } }); }
  if (CINE && sombraCada <= 1) renderer.shadowMap.autoUpdate = true; else if (CINE) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (frame.nS = (frame.nS || 0) + 1) % sombraCada === 0 || corte0 !== st.camCorte; }
  if (ALIGERA && !VISTA) ALIGERA.mira(cam, vivo, DENTRO && CAMARA === 'cabina');
  if (POST) POST.render(scene, cam, dt, corte0 !== st.camCorte || st.phase === 'ready'); else renderer.render(scene, cam); if (REFLEJO && st.phase !== 'load') { const k = vivoCada && vivoCada * (DENTRO && CAMARA === 'cabina' ? 4 : 1); const dR = tR ? performance.now() - tR : 16; tR = performance.now(); tipR += (dR < tipR ? 0.1 : 0.01) * (Math.min(dR, 60) - tipR); const justo = dR > tipR * 1.35 && ++cedeR < 6; /* imagen que va tarde: el reflejo cede el turno, como mucho cinco veces seguidas */ if (!justo) cedeR = 0; if (!k || (!justo && (frame.nR = (frame.nR || 0) + 1) % k === 0) || REFLEJO.hechas < 6) REFLEJO.paso(scene, tmpA.set(car.position.x, car.position.y + 0.9, car.position.z), [car, LLUVIA], skyDome, dt, k ? 1 : 0, Math.cos(st.th) * (DENTRO ? 1 : -1), Math.sin(st.th) * (DENTRO ? 1 : -1)); } corte0 = st.camCorte; if (VENTANA()) pintaVentana();
  const b = best();
  { const s = `Récord ${b ? fmt(b) : '—'}`; if (frame.tl !== s) $('tl').textContent = frame.tl = s; } drawClock();
  if (TELEM) { if (!esR2() && TELEM.visible) TELEM.alterna(false); TELEM.pinta(now, sp, st.phase !== 'ready' && st.phase !== 'load' && !VISTA); }
  if (CINE) hudCine(sp, dt); else if (REAL) { drawGauge(sp); updatePace(); $('rlap').textContent = `VUELTA ${Math.min(st.lap, LAPS)}/${LAPS}`; const t = Math.max(0, st.time); $('rtime').style.color = TIEMPOS.enVivo; $('rtime').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${String(Math.floor((t * 100) % 100)).padStart(2, '0')}`; $('pace').style.visibility = st.phase === 'ready' ? 'hidden' : 'visible'; $('gauge').style.visibility = st.phase === 'ready' ? 'hidden' : 'visible'; } else drawDash(sp); { const mv = st.phase === 'ready' ? 'hidden' : 'visible'; if ($('mini').style.visibility !== mv) $('mini').style.visibility = mv; }
  if (!CINE) drawMini(); if (FPS && st.phase !== 'load') FPS.paso(now, st.phase !== 'ready');
}
const FPS = VISTA ? null : crearFps();
let hudK = '';
function hudCine(sp, dt) { const gi = gearInfo(sp, st.fx ? st.fx.vf : 0, st.fx && st.fx.thr); HUD.pinta({ cuenta: CFG.id === 'c15' ? [6, 5.1, 4.7] : null, tope: CFG.id === 'yaris' || CFG.id === 'raid' ? 220 : 180, ver: st.phase !== 'ready' && st.phase !== 'load', t: st.time, lap: Math.min(st.lap, LAPS), pos: IA ? (st.phase === 'done' ? st.posFin : [IA.puesto(st), IA.R.length + 1]) : null, prog: st.prog, laps: st.laps, mejor: best(), tv: TIEMPOS, dif: LIEBRE.t > 0 && !st.lieFin ? LIEBRE.dif : null, v: sp, marcha: gi.gear, rpm: gi.rpm, mano: !!keys[' '] && (CFG.id === 'raptor' ? 'PEDAL TRASERO' : esKart() ? 'EMBRAGUE' : true), notas: EXTRAS.notes || [], falta: RITMO.falta, idx: st.idx, x: st.x, z: st.z, th: st.th, liebre: LIEBRE.grupo.visible ? LIEBRE.grupo.position : null, rivales: IA ? IA.R.filter((r) => !r.fuera).map((r) => ({ x: r.x, z: r.z, c: '#ffc400' })) : ONL?.puntosMapa(), box: BOX && conDanos() ? { x: BOX.marca[0], z: BOX.marca[1], avisa: DANO.peor() > 0.4 } : null }, Math.min(0.1, dt)); document.body.classList.toggle('corriendo', st.phase !== 'ready'); document.body.classList.toggle('encabina', CAMARA === 'cabina'); }

// ---------------------------------------------------------------- entradas
const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);
addEventListener('keydown', (ev) => {
  const k = norm(ev.key); if (VIDEO?.abierta) { const q = ev.repeat || ev.metaKey || ev.ctrlKey ? 'deja' : VIDEO.tecla(k); if (q !== 'deja') ev.preventDefault(); return; } if (ONL?.abierto && ONL.tecla(k, ev)) { if (ev.target.tagName !== 'INPUT' && ev.target.tagName !== 'BUTTON') ev.preventDefault(); return; } if (!$('pausa').hidden && $('top5').hidden) { if (ev.repeat || ev.metaKey || ev.ctrlKey) return; if (k === 'p' || k === 'Enter' || k === ' ') pausa(false); else if (k === 'r') alMenu(); else if (k === 'Escape') salir(); if (k.length === 1 || k === 'Enter' || k.startsWith('Arrow')) ev.preventDefault(); return; } snd.start(); if (k === 'Escape' && MANDO.deja()) return; if (AVISO) { const q = AVISO.tecla(k); if (q) { if (q !== 'deja') ev.preventDefault(); return; } } if (k === 'j' && MANDO.calibra()) return;
  if (ev.target && ev.target.tagName === 'INPUT') { if (k === 'Enter') guardarNombre(); return; }
  if (!$('top5').hidden && (k === 'ArrowLeft' || k === 'ArrowRight')) { eligeTop(!topD); ev.preventDefault(); return; }
  if (st.phase === 'ready' && !$('listo').hidden) { if (k === 'ArrowLeft' || k === 'a') cambiaCoche(-1); else if (k === 'ArrowRight' || k === 'd') cambiaCoche(1); else if (k === 'g') cambiaFirme(); else if (k === 'b') cambiaComb(); else if (k === 'n') cambiaDanos(); else if (k === 'v') cambiaSentido(); else if (k === 't') cambiaTerreno(); else if (k === '3') cambiaCaja(); else if (k === 'Enter' || k === ' ') empezar(); else if (k === 'Escape') salir(); ev.preventDefault(); return; }
  if (!$('otra').hidden) { if (k === 's' || k === 'Enter') otraSi(); else if (k === 'n' || k === 'Escape') otraNo(); return; }
  if (k === 'Escape' && !$('top5').hidden) { cerrarTop(); return; }
  keys[k] = true;
  if (k === 'r') alMenu();
  if (k === 't' && !ev.repeat) vuelve(); if (k === 'p' && !ev.repeat) pausa(true); if (k === 'x' && !ev.repeat) pideCuenta();
  if (k === 'c' && CINE && st.phase !== 'ready') cambiaCamara();
  if (k === 'f' && esR2() && !ev.repeat) TELEM.alterna(); if (esR2() && !R2.cfg.transmision.automatica && !ev.repeat && (k === 'e' || k === 'q')) R2.motor.pide(k === 'e' ? 1 : -1); if (esKart() && !ev.repeat) { if (k === 'e' || k === 'q') R2.palanca(k === 'e' ? 1 : -1); else if (k === '1' || k === '2') flash(`Freno delantero ${Math.round(R2.reparteFreno(k === '2' ? 1 : -1) * 100)} %`); else if (k === '3') cambiaCaja(!R2.manual()); }
  if (k === 'v' && !ev.repeat && ONL?.dentro) ONL.voz_(); if (k === 'm') { snd.toggle(); pintaSnd(); }
  if (k === 'Escape') { if (ONL?.corre) pausa(true); else salir(); }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) ev.preventDefault();
});
{ const T = new Map([...document.querySelectorAll('#teclas .k')].map((e) => [e.dataset.k, e])); addEventListener('keydown', (ev) => T.get(norm(ev.key))?.classList.add('pul')); addEventListener('keyup', (ev) => T.get(norm(ev.key))?.classList.remove('pul')); addEventListener('blur', () => T.forEach((e) => e.classList.remove('pul'))); }
addEventListener('keyup', (ev) => { keys[norm(ev.key)] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
if ('ontouchstart' in window || matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
// Mandos táctiles. El iPhone no siempre avisa de que se ha levantado el dedo (gesto del borde, aviso del sistema, giro de la pantalla): el joystick se quedaba
// a la izquierda del todo y había que reiniciar (Alberto, 24-12-2026). Además de los avisos normales, con cada toque se repasa qué dedos siguen de verdad en cada mando.
const MANDOS = []; // { el, suelta }: suelta() si ya no hay ningún dedo que empezara en el
{ const repasa = (e) => { for (const m of MANDOS) { let hay = false; for (const t of e.touches) if (m.el.contains(t.target)) { hay = true; break; } if (!hay) m.suelta(); } }, todo = () => MANDOS.forEach((m) => m.suelta());
  for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, repasa, { capture: true, passive: true });
  for (const t of ['blur', 'pagehide', 'orientationchange']) addEventListener(t, todo); document.addEventListener('visibilitychange', todo); }
const agarra = (el, id) => { try { el.setPointerCapture(id); } catch (e) { /* el dedo ya no está */ } }, sinGesto = (el) => el.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // que el navegador no se quede el toque (volver atrás desde el borde, lupa…)
{ // gas, freno y freno de mano: el pulgar derecho puede pasar de uno a otro deslizándose, sin levantarlo; el freno de mano no suelta el gas (el coche ya corta la tracción solo)
  const B = [[$('tg'), 'g'], [$('tbk'), 'b'], [$('tfm'), ' ']], D = new Map(); // dedo → [botón, dónde empezó]
  const pinta = () => { const V = new Set([...D.values()].map((q) => q[0])); touch.g = V.has('g'); touch.b = V.has('b'); const m = V.has(' '); if (m !== !!touch.m) { touch.m = m; keys[' '] = m; if (m) navigator.vibrate?.(18); } B.forEach(([el, k]) => el.classList.toggle('on', V.has(k))); };
  const cual = (e) => { let r = null, d0 = 1e9; for (const [el, k] of B) { const q = el.getBoundingClientRect(), d = Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2) - q.width / 2; if (d < d0) { d0 = d; r = k; } } return d0 < 26 ? r : null; };
  for (const [el, k] of B) { sinGesto(el); el.addEventListener('pointerdown', (e) => { D.set(e.pointerId, [k, el]); pinta(); agarra(el, e.pointerId); }); el.addEventListener('pointermove', (e) => { const a = D.get(e.pointerId), q = a && cual(e); if (q && q !== a[0]) { a[0] = q; pinta(); } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => { if (D.delete(e.pointerId)) pinta(); });
    MANDOS.push({ el, suelta() { let c = false; for (const [id, q] of D) if (q[1] === el) { D.delete(id); c = true; } if (c) pinta(); } }); } }
{ // joystick: a los lados gira, adelante acelera y atrás frena (Alberto, 24-12-2026: así el pulgar derecho queda para el freno de mano). Todo proporcional a lo que se desplaza el dedo.
  // Los dos ejes van por separado: en diagonal se gira y se acelera a tope. Atrás hay más zona muerta que adelante, y crece con el giro (k): al llevar el pulgar a un lado tiende a caer y frenaría sin querer.
  const z = $('joy'), base = $('joyb'), pomo = $('joyp'); let id = null; sinGesto(z);
  const pon = (dx, dy, R) => { const l = Math.hypot(dx, dy), k = l > R ? R / l : 1; pomo.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`; };
  const mueve = (e) => { const r = base.getBoundingClientRect(), R = r.width * 0.31, dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, a = Math.max(0, Math.min(1, (Math.abs(dx) / R - 0.06) / 0.94)); touch.x = Math.sign(dx) * a ** 1.2; const y = -dy / R, t = (u, v) => Math.max(0, Math.min(1, (Math.abs(y) - u) / (v - u))), k = 0.25 * Math.min(1, Math.abs(dx) / R); touch.y = y > 0 ? t(0.2, 0.7) : -t(0.4 + k, 0.95 + k * 0.4); z.classList.toggle('gas', touch.y > 0); z.classList.toggle('fre', touch.y < 0); pon(dx, dy, R); };
  const suelta = (e) => { if (id === null || (e && e.pointerId !== id)) return; id = null; touch.x = touch.y = 0; z.classList.remove('on', 'gas', 'fre'); pomo.style.transform = ''; };
  z.addEventListener('pointerdown', (e) => { id = e.pointerId; z.classList.add('on'); mueve(e); agarra(z, id); }); // manda siempre el último dedo: si se perdió la despedida del anterior, no bloquea
  z.addEventListener('pointermove', (e) => { if (e.pointerId === id) mueve(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(t, suelta);
  MANDOS.push({ el: z, suelta: () => suelta() }); }
$('rescue').addEventListener('click', vuelve); $('tcam').addEventListener('click', () => { if (CINE && st.phase !== 'ready' && st.phase !== 'load') cambiaCamara(); }); // en el móvil no hay tecla C
$('sale').addEventListener('click', pideCuenta); $('pausab').addEventListener('click', () => { $('pausab').blur(); pausa(); }); $('pausas').addEventListener('click', () => pausa(false)); $('pausam').addEventListener('click', alMenu);
$('msg').addEventListener('click', () => { if (st.phase === 'done' && !ONL?.corre) { cd0 = 0; reset(); } });
function salir() { if (parent !== window) parent.postMessage({ juego: 'cerrar' }, '*'); else location.replace('../index.html'); } // sin ventana del mapa alrededor (móvil o enlace directo) va siempre a la página del mapa
$('x').onclick = salir;
function alMenu() { if (ONL?.corre) { if ($('pausa').hidden) pausa(true); else { $('pausa').hidden = true; ONL.deja(); } return; } if (st.phase === 'load' || st.guardando || !$('nombre').hidden) return; if (!$('top5').hidden) { $('top5').hidden = true; setPause(false); } cd0 = 0; reset(); $('amenu').blur(); } // vuelve a la pantalla de elegir coche; con el nombre del récord a medio escribir no hace nada, para no perderlo
$('amenu').onclick = alMenu; { const ve = () => { const h = !$('listo').hidden || !$('nombre').hidden; if ($('amenu').hidden !== h) $('amenu').hidden = h; }, o = new MutationObserver(ve); o.observe($('listo'), { attributes: true, attributeFilter: ['hidden'] }); o.observe($('nombre'), { attributes: true, attributeFilter: ['hidden'] }); } // solo se ve cuando no está ya el menú
$('top5btn').onclick = () => { if ($('top5').hidden) mostrarTop(); else cerrarTop(); };
const pintaSnd = () => { $('snd').textContent = snd.muted ? '🔇 SIN SONIDO' : '🔊 SONIDO'; }; pintaSnd(); $('snd').onclick = () => { snd.toggle(); pintaSnd(); };
$('otras').onclick = otraSi; $('otran').onclick = otraNo; $('lprev').onclick = () => cambiaCoche(-1); $('lnext').onclick = () => cambiaCoche(1); $('lgo').onclick = empezar; $('lfirme').onclick = cambiaFirme; $('lcomb').onclick = cambiaComb; $('lcaja').onclick = () => cambiaCaja(); $('ldano').onclick = cambiaDanos; $('lsent').onclick = cambiaSentido; $('lterr').onclick = cambiaTerreno; $('lout').onclick = salir; $('lestilo').textContent = 'GRÁFICOS: ' + (REAL ? 'REALISTA' : 'PIXEL'); $('lestilo').onclick = () => { try { localStorage.setItem('sep3d_juego_estilo', REAL ? 'pixel' : 'real'); } catch (e) { /* sin almacenamiento */ } location.reload(); };
addEventListener('pointerdown', () => snd.start());
// al cargar se intenta encender el sonido; si el navegador exige antes un gesto, se avisa y basta el primer clic, toque o tecla
if (CINE) { const av = $('avson'), mira = () => { av.hidden = snd.muted || snd.listo; }; setTimeout(() => { snd.start(); setTimeout(mira, 400); setInterval(() => { if (!av.hidden || !snd.listo) mira(); }, 500); }, 300); ['pointerup', 'touchend', 'click'].forEach((e) => addEventListener(e, () => { if (!snd.listo) snd.start(); }, { passive: true })); }
$('top5x').onclick = cerrarTop; $('top5s').onclick = (e) => { const b = e.target.closest('button'); if (b) eligeTop(+b.dataset.d); }; $('nok').onclick = guardarNombre;

{ let s = ''; try { s = localStorage.getItem('sep3d_juego_sentido'); } catch (e) { /* sin almacenamiento */ } if (/[?&]sentido=/.test(location.search)) s = /[?&]sentido=(inv|contrario)/.test(location.search) ? 'inv' : ''; if (s === 'inv' && !VISTA) ponSentido(true); }
rank.usa(CFG.id, clasR()).then(pintaListo);
if (VISTA) { // controles de la vista libre + mensajes del editor
  const cvs = $('c'); let dr = null; cvs.addEventListener('pointerdown', (e) => { dr = { x: e.clientX, y: e.clientY }; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener('pointermove', (e) => { if (!dr) return; V.ang -= (e.clientX - dr.x) * 0.008; V.alt = Math.max(2, Math.min(600, V.alt + (e.clientY - dr.y) * 0.25)); dr = { x: e.clientX, y: e.clientY }; });
  cvs.addEventListener('pointerup', () => { dr = null; }); cvs.addEventListener('wheel', (e) => { e.preventDefault(); V.r = Math.max(4, Math.min(700, V.r * (e.deltaY < 0 ? 0.88 : 1.14))); }, { passive: false });
  addEventListener('message', (ev) => { const m = ev.data; if (!m || m.sep3d !== 'vista') return; if (m.recargar) { location.reload(); return; } if (m.x !== undefined) { V.x = m.x; V.z = m.z; V.init = true; } if (m.ang !== undefined) V.ang = m.ang; if (m.r !== undefined) V.r = m.r; if (m.alt !== undefined) V.alt = m.alt; });
  setTimeout(() => { try { parent.postMessage({ sep3d: 'vista-lista' }, '*'); } catch (e) { /* sin padre */ } }, 500);
}
// ---- calidad según el equipo: qué se ve en cada nivel
const entorno = scene.environment;
function pintaNiveles() { const e = CAL.equipo, rc = CAL.recomendado, n = CAL.nivel; $('niv').querySelector('.eq').innerHTML = `Calidad recomendada para tu equipo (${esc(e.gpu || 'gráfica desconocida')}): <b>${NOMBRE[rc]}</b>`; $('niv').querySelector('.ns').innerHTML = ORDEN.map((k) => `<button type="button" data-n="${k}" class="${k === n ? 'on' : ''}${k === rc ? ' rec' : ''}" title="${QUITA[k]}">${NOMBRE[k]}</button>`).join(''); $('niv').querySelector('.qu').textContent = `${NOMBRE[n]}: ${QUITA[n]}`; }
// lo que se puede aflojar en marcha, sin recargar (la vegetación, el público y los materiales se fijan al cargar)
function aplicaVivo(q) {
  CINE_PX = q.px * fPuntos; fPuntos = 1; ponPuntos(); Object.assign(POST.V, { ao: Q.ao > 0 && q.ao > 0, reflejos: Math.min(Q.reflejos, q.reflejos), estela: q.estela, rayos: q.rayos }); LLUVIA.geometry.instanceCount = Math.round(11000 * q.lluvia); COCHES_CADA.n = q.espejos; vivoCada = q.vivo; sombraCada = q.cada;
  sun.castShadow = Q.sombra > 0; const ts = q.sombra || 512; if (Q.sombra && sun.shadow.mapSize.x !== ts) { sun.shadow.mapSize.set(ts, ts); sun.shadow.map?.dispose(); sun.shadow.map = null; frame.nS = -1; } // en marcha no se apagan del todo: habría que rehacer todos los materiales y daría un tirón
  PUEBLO?.objetos.forEach((m) => { m.castShadow = q.sombraTodo && !m.userData.mini && !m.userData.suelo; });
}
function aplicaCalidad(q) {
  if (!REAL) return;
  RESERVA.forEach((m) => { m.visible = !PUEBLO; });
  if (CINE) { AMB.deco.hierba.forEach((m) => { m.visible = false; }); scene.environment = entorno; cloudsRef.visible = false; aplicaVivo(q); } else { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); resize(); }
  pintaNiveles();
  if (!POST || st.phase !== 'load') renderer.compile(scene, cam); // los sombreadores, de una vez y no al llegar a cada zona (al cargar se hacen más tarde, en el 86 %)
}
if (REAL && !VISTA) {
  $('niv').hidden = false; $('niv').querySelector('.ns').onclick = (e) => { const n = e.target.closest('button')?.dataset.n; if (!n || n === CAL.nivel) return; CAL.elige(n); const u = new URL(location.href); if (u.searchParams.has('calidad')) { u.searchParams.delete('calidad'); history.replaceState(null, '', u); } location.reload(); }; // cada nivel se prepara al cargar
}
CAL.alCambiar(aplicaCalidad);
// todo lo pesado para la gráfica (texturas, sombreadores y mallas) se prepara por tandas con la barra a la vista: al 100 % el juego ya está listo para pintar
let SOBRAN = null; const respira = (n, t) => window.__carga?.(n, t) ?? new Promise((ok) => setTimeout(ok, 0));
const subeTexturas = async (dentro, a, b, txt) => { const T = new Set(), mete = (v) => { if (v && v.isTexture && v.image && !v.isRenderTargetTexture && !v.isVideoTexture) T.add(v); };
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) { Object.values(m).forEach(mete); if (m.uniforms) Object.values(m.uniforms).forEach((u) => mete(u && u.value)); if (dentro) Object.values(renderer.properties.get(m).uniforms || {}).forEach((u) => mete(u && u.value)); } });
  if (CINE && MA.TX) Object.values(MA.TX).forEach(mete);
  if (LIGERO) { const K = new Map([...T].map((t) => [t, ''])); scene.traverse((o) => { for (const m of [].concat(o.material || [])) { const k = String(m.customProgramCacheKey?.()), c = /^cine-edift/.test(k) ? 'cartel' : k === 'cine-mata' ? 'mata' : /^cine-(campo|calzada|arcen)/.test(k) ? 'fija' : /^coche3d/.test(k) ? 'coche' : ''; if (c) for (const v of Object.values(m)) if (K.has(v)) K.set(v, c); } }); SOBRAN = encoge(K); console.log('texturas reducidas', SOBRAN.n, 'de', T.size, 'compartidas', SOBRAN.juntas); }
  const L = [...T]; let t0 = performance.now(); await respira(a, txt); for (let i = 0; i < L.length; i++) { try { renderer.initTexture(L[i]); } catch (e) { /* textura sin datos todavía */ } if (performance.now() - t0 > 60) { await respira(a + b * i / L.length, txt); t0 = performance.now(); } } SOBRAN?.suelta(); };
if (LIGERO) MONTADO.f = (b) => { const K = new Map(); b.grupo.traverse((o) => { for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v && v.isTexture && v.image && !v.isRenderTargetTexture) K.set(v, 'coche'); }); try { const S = encoge(K); for (const t of K.keys()) renderer.initTexture(t); S.suelta(); } catch (e) { console.warn('coche ligero', e); } }; // los coches que se eligen después, igual que el primero
await subeTexturas(false, 80, 5, 'Subiendo texturas'); // en la gráfica ya hay copia: se sueltan antes de montar el paisaje, que es el momento de más memoria
const SUSTOS = crearSustos((t) => { if (st.phase === 'race' && !st.paused) snd.di(t, true); }, () => !!VUELCO?.activo); // el copiloto chilla al volcar y luego le echa la bronca al piloto
if (CINE && !VISTA) try { ARCEN = await (await import('./arcen.js?v=4')).crearArcen({ scene, CIR, NC, proj: PL.proj, ground, pista: onRoad, manto: (p) => (MANTO.t ? altoManto(p) : 0), casco: (k) => NC === 891 && k >= 596 && k < 768, libre: (x, z) => !PL.enBox(x, z) && !PL.enGrava(x, z), trozo: (...q) => VUELCO?.TI.trozo(...q), cuanta: LIGERO ? 0.4 : 0.35 + 0.65 * Q.plantas }); } catch (e) { console.error('arcén', e); } // sin hojas también se juega
if (CINE && !VISTA) VUELCO = crearVuelco({ scene, ground, onRoad, SEG, CELL, ck, HALF, COCHE3D, RESTOS, snd, chispa: fx.chispa, MANDO, SOL: SUNDIR, arboles: [...CINE_ARB], rocas: AMB.rocas, gente: AMB.PEOPLE, cuanta: LIGERO ? 0.45 : 0.4 + 0.6 * Q.plantas, id: () => CFG.id, color: () => ({ sierra: '#f1f0ea', raid: '#f0aa14', raptor: '#123a9c', kart: '#0b1a33', mini: '#9b1218', c15: '#f7c600' }[CFG.id] || '#8d9094'),
  toca: (E, vx, vy, vz, dt, i, ax, az) => { if (BARR) for (const e of E) BARR.rueda(e.x, e.z, ax, az, CFG.id); return tocaDano(E, vx, vy, vz, i); },
  empieza() { SUSTOS.vuelca(); },
  fin(v) { SUSTOS.acaba(); DANO.saleAccidente(); st.idx = v.k; rescue(); st.vx = st.vz = 0; st.t0 -= PENA * 1000; st.accidentes = (st.accidentes || 0) + 1; st.camCorte = (st.camCorte || 0) + 1; flash(`Accidente: +${PENA} s`); } });
if (CINE) { try { reset(); } catch (e) { console.warn(e); } }
if (CINE) scene.traverse((o) => { const m = [].concat(o.material || [])[0]; if (m && /^cine-(campo|calzada|arcen|solado)$/.test(String(m.customProgramCacheKey?.()))) o.renderOrder = 2; }); // el suelo, lo más caro, después de lo que lo tapa
if (CINE && PUEBLO) sueltaMallas([...PUEBLO.objetos, ...RESERVA]); // la gráfica ya tendrá su copia
await respira(86, 'Preparando los materiales');
if (LIGERO) try { console.log('normales compactas, MB menos', compacta(scene, THREE, [car])); } catch (e) { console.warn('normales', e); }
try {
  if (LIGERO) { const luz = (o) => { let l = false; o.traverse((q) => { if (q.isLight) l = true; }); return l; }, C = scene.children.filter((o) => !luz(o)), YA = new Set(); let P = []; // en el móvil, por tandas: todos a la vez es un pico que el teléfono puede no aguantar
    for (let i = 0; i < C.length; i++) { let nuevo = false; C[i].traverse((o) => { for (const m of [].concat(o.material || [])) if (!YA.has(m)) { YA.add(m); nuevo = true; } }); if (nuevo) P.push(renderer.compileAsync(C[i], cam, scene)); if (P.length >= 10) { await Promise.all(P); P = []; await respira(86 + 4.9 * i / C.length, 'Preparando los materiales'); } } await Promise.all(P); }
  await renderer.compileAsync(scene, cam); if (LIGERO) await subeTexturas(true, 90.5, 0.4, 'Preparando los materiales'); // las que solo se conocen con los materiales hechos: si no, entraban todas de golpe en el 91 %
} catch (e) { console.warn(e); }
{ // primera pasada por grupos: cada tanda sube sus mallas sin parar la página
  let conLuz = (o) => { let l = false; o.traverse((q) => { if (q.isLight) l = true; }); return l; }; const H = scene.children.filter((o) => o.visible && !o.isLight && !conLuz(o)), F = []; H.forEach((o) => { o.visible = false; }); scene.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; F.push(o); } });
  const pinta = () => { if (POST) { renderer.setRenderTarget(POST.objetivo); renderer.render(scene, cam); renderer.setRenderTarget(null); } else renderer.render(scene, cam); };
  const TANDA = LIGERO ? 4 : 12; try { let t0 = performance.now(); await respira(91, 'Montando el paisaje'); for (let i = 0; i < H.length; i++) { H[i].visible = true; if (i % TANDA === TANDA - 1 || i === H.length - 1) { pinta(); if (performance.now() - t0 > 50) { await respira(91 + 6 * i / H.length, 'Montando el paisaje'); t0 = performance.now(); } H.slice(Math.max(0, i - TANDA + 1), i + 1).forEach((o) => { o.visible = false; }); } } } catch (e) { console.warn(e); }
  H.forEach((o) => { o.visible = true; }); F.forEach((o) => { o.frustumCulled = true; }); }
await respira(97, 'Encendiendo motores');
try { reset(); frame.solo = true; for (let i = 0; i < 3; i++) { frame(performance.now()); await respira(97 + i, 'Encendiendo motores'); } renderer.getContext().finish(); } catch (e) { console.warn(e); } finally { frame.solo = false; }
await respira(100, 'Listo'); setTimeout(() => apunta(null), 8000);
$('load').remove(); reset(); if (VISTA) $('listo').hidden = true;
if (CINE && !VISTA && PERDIDA) { const n = ORDEN[Math.min(ORDEN.length - 1, ORDEN.indexOf(CAL.nivel) + 1)]; if (n !== CAL.nivel) cambiaVivo(n, 1); FLU.tocado = true; FLU.espera = 45000; if (PERDIDA.carrera) try { await sigueCarrera(PERDIDA.carrera); } catch (e) { console.error('seguir carrera', e); reset(); } flash(`Sigues en calidad ${NOMBRE[vivo]}; si va estable, la subo`); }
last = performance.now(); requestAnimationFrame(frame);
window.__ve = (k, v = 0, f = 40) => { st.phase = 'race'; $('listo').hidden = true; st.idx = ((k % NC) + NC) % NC; rescue(); st.t0 = performance.now(); st.vx = Math.cos(st.th) * v; st.vz = Math.sin(st.th) * v; if (esR2()) R2.pon(v); if (FIS) FIS.marcha = [9, 14.4, 20, 26, 33, 99].findIndex((q) => v < q) + 1; let n = last; for (let i = 0; i < f; i++) { n += 16; frame.solo = true; frame(n); } frame.solo = false; st.paused = true; return [st.x | 0, st.z | 0]; };
window.__huecos = huecos; window.__cuadro = (ms = 16) => { frame.solo = true; frame(last + ms); frame.solo = false; }; // avanza un cuadro a mano (pruebas)
window.__piloto = (vm = 24) => { const id = setInterval(() => { if (st.phase !== 'race') return; const v = Math.hypot(st.vx, st.vz), k = (st.idx + 2 + Math.round(v / 6)) % NC, a = Math.atan2(RC[k * 2 + 1] - st.z, RC[k * 2] - st.x); let e = a - st.th; e = Math.atan2(Math.sin(e), Math.cos(e)); keys.ArrowRight = e > 0.03; keys.ArrowLeft = e < -0.03; const lim = Math.abs(e) > 0.35 ? 9 : Math.abs(e) > 0.15 ? 15 : vm; keys.ArrowUp = v < lim; keys.ArrowDown = v > lim + 4; }, 16); return id; };
// lo que choca es lo que se ve: las paredes del Catastro de las casas ya dibujadas se cambian por las de su dibujo (Alberto, 23-12-2026). Va al final para no mover público, piedras ni vallas, que se colocan con las otras
if (CINE && PUEBLO && NC === 891) try { const { PAREDES: Z } = await import('./paredes-datos.js?v=3'); if (Z.casas === D.b.length) { const fuera = new Set(); for (const [b, L] of Object.entries(Z.quita)) for (const i of L) { const s = CATASTRO.get(b + ',' + i); if (s) fuera.add(s); } for (const [k, l] of SEG) SEG.set(k, l.filter((s) => !fuera.has(s))); let n = 0; for (const p of Z.pon) { let x = p[0], z = p[1]; for (let i = 2; i < p.length; i += 2) { const x1 = x + p[i], z1 = z + p[i + 1]; addSeg([x / 100, z / 100, x1 / 100, z1 / 100]); x = x1; z = z1; n++; } } console.log('paredes', fuera.size, '->', n); } } catch (e) { console.error('paredes', e); }
if (ESQ) try { ESQ.redondeaChoque(SEG, addSeg); } catch (e) { console.error('esquinas', e); }
if (ARCADAS) try { ARCADAS.choque(SEG, addSeg); } catch (e) { console.error('arcadas', e); }
if (PLAZUELA) try { PLAZUELA.choque(SEG, addSeg, ground); } catch (e) { console.error('plazuela', e); }
if (RELOJ) try { RELOJ.choque(SEG, addSeg); } catch (e) { console.error('reloj', e); }
if (BOX && DES && !VISTA) try { if (!/[?&]sala=/.test(location.search)) AVISO = (await import('./aviso.js?v=16')).crearAviso({ pena: PENA, vuelta: PENA_VUELTA, tactil: document.body.classList.contains('touch') }); } catch (e) { console.warn('aviso', e); } // ventana que explica los daños y el BOX
if (!VISTA && new Date() < new Date(2027, 0, 7)) /* hasta Reyes incluido (Alberto, 31-12-2026): después, ni ventana ni botón */ try { VIDEO = (await import('./video.js?v=2')).crearVideo({ snd }); $('lvid').hidden = false; $('lvid').onclick = () => { $('lvid').blur(); if (st.phase === 'ready') VIDEO.abre(); }; } catch (e) { console.warn('vídeo', e); }
// el vídeo de felicitación, una vez al día y antes de las instrucciones; no sale a quien entra invitado a una sala ni al recuperar una carrera
if (VIDEO?.toca && !PERDIDA && !/[?&](sala|sinvideo)\b/.test(location.search)) VIDEO.abre().then(() => AVISO?.abre()); else AVISO?.abre();
if (CINE && DES && HUD && NC === 891 && !VISTA) try { ONL = (await import('./online.js?v=22')).crearOnline({ scene, ground, LIGERO, renderer, cam, st, car, carObj: () => carObj, COCHE3D, DES, DANO, AJ, BOX, T_BOX, FIS, snd, keys, cajaDe, flash, fmt, conDanos, VUELCO: () => VUELCO, id: () => CFG.id, humo: (...q) => fx.humo(...q), vueltas(n) { LAPS = n; HUD.vueltas(n); }, reset() { cd0 = 0; reset(); }, arranca: arrancaOnline, cond: condOnline, ponCond: ponCondOnline, otraCond: otraCondOnline, textoCond: textoCondOnline, datosCond: (c) => ({ coche: CARS.find((q) => q.id === c.coche)?.nombre || String(c.coche), terr: (TERR.find((t) => t[0] === c.terr) || TERR[0])[1].toLowerCase() }), conTerreno: conTerr, kart: kartOnline, cuadro: () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))) }); $('lonl').hidden = false; $('lonl').onclick = () => { if (st.phase === 'ready' && !trayendo) { AVISO?.cierra(); ONL.abre(); } }; } catch (e) { console.error('en línea', e); }
// en el ordenador, mientras se está en el menú, se van guardando los demás coches (los de al lado, primero) para que al elegirlos ya estén. Corriendo, no; en el móvil tampoco, por los datos: allí se guarda cada uno al usarlo
if (CINE && !LIGERO && !VISTA && !navigator.connection?.saveData) setTimeout(async () => { try { const n = CARS.length, i0 = CARS.indexOf(CFG), orden = CARS.map((c, i) => [Math.min((i - i0 + n) % n, (i0 - i + n) % n), c.id]).sort((p, q) => p[0] - q[0]); await (await import('./almacen.js?v=1')).reserva([...new Set(orden.flatMap(([, id]) => archivosCoche(id)))], () => st.phase === 'ready' && !document.hidden); } catch (e) { console.warn('reserva', e); } }, 2500);
window.__juego = { get VIDEO() { return VIDEO; }, get EFC15() { return EFC15; }, get ARCEN() { return ARCEN; }, get COMI() { return COMI; }, get IA() { return IA; }, get ALIGERA() { return ALIGERA; }, get PERI() { return PERI; }, get ENSERES() { return ENSERES; }, MESAS, dSeg: EXTRAS.dSeg, get BARR() { return BARR; }, get RC() { return RC; }, get RITMO() { return RITMO; }, get INV() { return INV; }, ponSentido, dicho, kE, get NAVI() { return NAVI; }, get ONL() { return ONL; }, get AVISO() { return AVISO; }, get SALIDA() { return SALIDA; }, get SEMF() { return SEMF; }, pideCuenta, pausa, setPause, DANO, DES, PANEL, AVERIA, armaDanos, pasoDanos, golpeaDano, vigilaBox, pasoBox, get BOX() { return BOX; }, abandona, touch, get VUELCO() { return VUELCO; }, get TELE() { return TELE; }, get MEGA() { return MEGA; }, get CASTILLO() { return CASTILLO; }, get META() { return META; }, snd, cajaDe, mueve, MONTONES, OCULTAS, CAPA, MANTO, RELIEVE, get PUEBLO() { return PUEBLO; }, MANDO, ajustaCine, FLU, get vivo() { return vivo; }, get px() { return CINE_PX; }, COSAS, raton, LIMPIO, FIRME, RESTOS, ground, TIEMPOS, vert, get LRAS() { return LRAS; }, SALPICA, LIEBRE, FIS, COCHE3D, PUBLICO, EXTRAS, cambiaCamara, get camara() { return CAMARA; }, set camara(v) { CAMARA = v; }, keys, gearInfo, snd, POST, CI, sun, LUZ, renderer, cam, CAL, PL, MUROS, natural, THREE, scene, car, fuegos, AMB, SEG, CELL, ck, layout: AMB.layout, st, step, onRoad, ground, NC, CIR, rescue, finish, CARS, ponCoche, reset, empezar };
