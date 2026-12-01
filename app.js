import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { unzipSync } from './vendor/fflate.js';

const $ = (s) => document.querySelector(s);
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmt = (n) => n.toLocaleString('es-ES');

// ---------------------------------------------------------------- descargas empaquetadas (ZIP por formato)
const zips = {};
async function getFile(rc, ext) {
  if (!zips[ext]) zips[ext] = fetch(`data/dl_${ext}.zip`).then(async (r) => unzipSync(new Uint8Array(await r.arrayBuffer())));
  return (await zips[ext])[`${rc}.${ext}`];
}
const MIME = { ifc: 'application/x-step', glb: 'model/gltf-binary', json: 'application/json' };
async function download(rc, ext) {
  const u = URL.createObjectURL(new Blob([await getFile(rc, ext)], { type: MIME[ext] }));
  const a = document.createElement('a'); a.href = u; a.download = `${rc}.${ext}`; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}

// ---------------------------------------------------------------- colores
const BASE = '#c98a5e';
const MODES = {
  uniforme: { label: 'Uniforme' },
  uso: { label: 'Uso', prop: 'uso', cats: [['Residencial', '#d9915f'], ['Agrícola / ganadero', '#8fb86a'], ['Industrial', '#8a8aa8'],
    ['Oficinas', '#5f9bd1'], ['Comercial', '#e8c040'], ['Servicios públicos', '#b8689a'], ['Sin dato', '#bbbbbb']] },
  plantas: { label: 'Plantas', steps: [['1 planta', '#ffe3a8'], ['2 plantas', '#f5b366'], ['3 plantas', '#e0743c'], ['4 plantas', '#b8421f'], ['5 o más', '#6e1f12']] },
  anyo: { label: 'Año', steps: [['Sin dato', '#bbbbbb'], ['Antes de 1900', '#6b3a2a'], ['1900 – 1949', '#b25a38'], ['1950 – 1979', '#e39a5c'], ['1980 – 1999', '#8ac0a8'], ['2000 o después', '#3f8fb8']] },
  estado: { label: 'Estado', prop: 'estado', cats: [['Funcional', '#7fbf7a'], ['Deteriorado', '#e8b04a'], ['Ruina', '#c9473a'], ['Sin dato', '#bbbbbb']] },
};
const SEL = '#2f5fb8', HOVER = '#f2b705';
function colorExpr(k) {
  const m = MODES[k];
  if (k === 'uniforme') return BASE;
  if (m.cats) { const e = ['match', ['get', m.prop]]; m.cats.slice(0, -1).forEach(([n, c]) => e.push(n, c)); e.push(m.cats.at(-1)[1]); return e; }
  const c = m.steps.map((s) => s[1]);
  if (k === 'plantas') return ['step', ['get', 'plantas'], c[0], 2, c[1], 3, c[2], 4, c[3], 5, c[4]];
  return ['step', ['get', 'anyo'], c[0], 1, c[1], 1900, c[2], 1950, c[3], 1980, c[4], 2000, c[5]];
}

// ---------------------------------------------------------------- mapa
const map = new maplibregl.Map({
  container: 'map',
  style: { version: 8, sources: {
      base: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
              attribution: 'Edificios y direcciones © D. G. del Catastro · Mapa base © colaboradores de OpenStreetMap' },
      pnoa: { type: 'raster', tileSize: 256, maxzoom: 19, attribution: 'Ortofoto PNOA © IGN',
              tiles: ['https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}&format=image/jpeg'] } },
    layers: [{ id: 'base', type: 'raster', source: 'base', paint: { 'raster-saturation': -0.55, 'raster-contrast': -0.15, 'raster-brightness-min': 0.12, 'raster-brightness-max': 1 } }, { id: 'pnoa', type: 'raster', source: 'pnoa', layout: { visibility: 'none' } }] },
  center: [-3.7487, 41.2973], zoom: 15.4, pitch: 58, bearing: -20, maxPitch: 80,
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
window.map = map;
let mode = 'uniforme', selectedRc = null, selectedPid = null, index = [];

map.on('load', async () => {
  index = await (await fetch('data/index.json')).json();
  map.addSource('parts', { type: 'geojson', data: 'data/parts.geojson' });
  map.addSource('pts', { type: 'geojson', data: { type: 'FeatureCollection', features: index.map((i) => ({ type: 'Feature', properties: { rc: i.rc }, geometry: { type: 'Point', coordinates: [i.lo, i.la] } })) } });
  map.addLayer({ id: 'pts', type: 'circle', source: 'pts', maxzoom: 14,
    paint: { 'circle-color': BASE, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.6, 13.9, 3.2], 'circle-opacity': 0.9, 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.4 } });
  map.addLayer({ id: 'bld', type: 'fill-extrusion', source: 'parts', minzoom: 14,
    paint: { 'fill-extrusion-color': BASE, 'fill-extrusion-height': ['get', 'hp'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } });
  for (const [id, col, dz] of [['bld-hover', HOVER, 0.15], ['bld-sel', SEL, 0.3]]) {
    map.addLayer({ id, type: 'fill-extrusion', source: 'parts', minzoom: 14, filter: ['==', ['get', 'rc'], ''],
      paint: { 'fill-extrusion-color': col, 'fill-extrusion-height': ['+', ['get', 'hp'], dz], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 1 } });
  }
  map.on('click', 'bld', (e) => { const p = e.features[0].properties; select(p.rc, false, p.pid); });
  map.on('click', 'pts', (e) => select(e.features[0].properties.rc, true));
  map.on('mousemove', 'bld', (e) => { map.getCanvas().style.cursor = 'pointer'; map.setFilter('bld-hover', ['==', ['get', 'rc'], e.features[0].properties.rc]); });
  map.on('mouseleave', 'bld', () => { map.getCanvas().style.cursor = ''; map.setFilter('bld-hover', ['==', ['get', 'rc'], '']); });
  map.on('mouseenter', 'pts', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'pts', () => (map.getCanvas().style.cursor = ''));
  buildCoverage();
  setMode(mode);
  const h = location.hash.slice(1); if (h) select(h, true);
});

// ---------------------------------------------------------------- cobertura
function buildCoverage() {
  const counts = {}; index.forEach((i) => (counts[i.n] = (counts[i.n] || 0) + 1));
  const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  $('#covsum').innerHTML = `<b>Sepúlveda</b> · ${fmt(index.length)} edificios · ${names.length - 1} pedanías + villa`;
  $('#nuclei').innerHTML = '';
  names.forEach((n) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${n === 'Sepúlveda' ? 'Sepúlveda (villa)' : n}</span><em>${fmt(counts[n])}</em><button>Ir</button>`;
    li.querySelector('button').onclick = () => fly((i) => i.n === n);
    $('#nuclei').appendChild(li);
  });
}
function fly(pred, maxZoom = 17) {
  const pts = index.filter(pred); if (!pts.length) return;
  const b = new maplibregl.LngLatBounds(); pts.forEach((p) => b.extend([p.lo, p.la]));
  map.fitBounds(b, { padding: { top: 90, left: 240, right: $('#ficha').classList.contains('open') ? 420 : 90, bottom: 90 }, pitch: 58, maxZoom, duration: 1300 });
}

// ---------------------------------------------------------------- capas
$('#layersbtn').onclick = () => ($('#layers').hidden = !$('#layers').hidden);
$('#ortho').onchange = (e) => map.setLayoutProperty('pnoa', 'visibility', e.target.checked ? 'visible' : 'none');
Object.entries(MODES).forEach(([k, m]) => {
  const b = document.createElement('button'); b.textContent = m.label; b.dataset.k = k; b.onclick = () => setMode(k); $('#modes').appendChild(b);
});
function setMode(k) {
  mode = k;
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  const m = MODES[k];
  const items = k === 'uniforme' ? [['Edificio catastral', BASE]] : m.cats || m.steps;
  const all = [...items.map((x) => [x[0], x[1]]), ['Seleccionado', SEL], ['Bajo el cursor', HOVER]];
  $('#legend').innerHTML = all.map(([n, c]) => `<div><i style="background:${c}"></i>${n}</div>`).join('');
  if (map.getLayer('bld')) map.setPaintProperty('bld', 'fill-extrusion-color', colorExpr(k));
  if (map.getLayer('pts')) map.setPaintProperty('pts', 'circle-color', colorExpr(k));
}
setMode('uniforme');

// ---------------------------------------------------------------- botones
$('#orient').onclick = () => map.easeTo({ bearing: 0, duration: 600 });
$('#flat').onclick = () => map.easeTo({ pitch: map.getPitch() > 5 ? 0 : 58, duration: 600 });
map.on('pitchend', () => ($('#flat').textContent = map.getPitch() > 5 ? '2D' : '3D'));

// ---------------------------------------------------------------- búsqueda
const q = $('#q'), results = $('#results');
let hits = [], cursor = -1;
q.addEventListener('input', () => {
  const words = norm(q.value.trim()).split(/\s+/).filter(Boolean);
  if (words.join('').length < 2) { results.hidden = true; return; }
  const out = [], cnt = {}, cb = {};
  index.forEach((i) => { cnt[i.n] = (cnt[i.n] || 0) + 1; if (i.b) cb[i.b] = (cb[i.b] || 0) + 1; });
  Object.keys(cnt).filter((n) => words.every((w) => norm(n).includes(w))).forEach((n) =>
    out.push({ t: 'n', n, title: n, sub: `${n === 'Sepúlveda' ? 'Villa' : 'Pedanía'} · ${fmt(cnt[n])} edificios` }));
  Object.keys(cb).filter((b) => words.every((w) => norm(b).includes(w))).forEach((b) =>
    out.push({ t: 'b', b, title: b, sub: `Barrio · Sepúlveda · ${fmt(cb[b])} edificios` }));
  for (const i of index) {
    if (words.every((w) => norm(i.d + ' ' + i.rc + ' ' + i.n + ' ' + i.b).includes(w))) {
      out.push({ t: 'e', rc: i.rc, title: (i.x ? 'Diseminado ' : '') + (i.d || 'Sin dirección'), sub: `${i.n} · ${i.rc}` });
      if (out.length >= 40) break;
    }
  }
  hits = out; cursor = -1;
  results.innerHTML = out.map((o, k) => `<li data-k="${k}"><b>${o.title}</b><small>${o.sub}</small></li>`).join('') || '<li><small>Sin resultados</small></li>';
  results.hidden = false;
});
results.addEventListener('click', (e) => { const li = e.target.closest('li[data-k]'); if (li) choose(hits[+li.dataset.k]); });
q.addEventListener('keydown', (e) => {
  if (results.hidden) return;
  if (e.key === 'ArrowDown') cursor = Math.min(cursor + 1, hits.length - 1);
  else if (e.key === 'ArrowUp') cursor = Math.max(cursor - 1, 0);
  else if (e.key === 'Enter') { choose(hits[Math.max(cursor, 0)]); return; }
  else if (e.key === 'Escape') { results.hidden = true; return; }
  else return;
  [...results.children].forEach((li, k) => li.classList.toggle('on', k === cursor)); e.preventDefault();
});
function choose(o) {
  if (!o) return; results.hidden = true; q.value = o.title;
  if (o.t === 'n') fly((i) => i.n === o.n, 16.5); else if (o.t === 'b') fly((i) => i.b === o.b, 17.5); else select(o.rc, true);
}
document.addEventListener('click', (e) => { if (!e.target.closest('#searchbox')) results.hidden = true; });

// ---------------------------------------------------------------- visor Three.js reutilizable
function makeViewer(host, { rotate }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x998877, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(40, 90, 30); scene.add(sun);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.autoRotate = rotate; controls.autoRotateSpeed = 1.4;
  const v = { renderer, scene, camera, controls, group: null, size: new THREE.Vector3() };
  const resize = () => { if (!host.clientWidth) return; renderer.setSize(host.clientWidth, host.clientHeight, false); camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(host);
  (function loop() { requestAnimationFrame(loop); if (host.offsetParent !== null) { controls.update(); renderer.render(scene, camera); } })();
  v.resize = resize;
  v.setModel = (obj, color) => {
    if (v.group) scene.remove(v.group);
    v.group = obj; scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()); box.getSize(v.size);
    obj.position.set(-c.x, -box.min.y, -c.z);
    if (color) obj.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }); });
    v.fit('persp');
  };
  v.fit = (view) => {
    const s = v.size, r = Math.max(s.x, s.z, s.y) * 1.25 + 5;
    controls.target.set(0, s.y / 2, 0);
    if (view === 'top') camera.position.set(0.001, r * 1.7, 0.001); else camera.position.set(r, r * 0.75, r);
    controls.update();
  };
  resize();
  return v;
}
async function loadGlb(rc) {
  const b = await getFile(rc, 'glb');
  return new Promise((res) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', (g) => res(g.scene)));
}

// ---------------------------------------------------------------- ficha
let preview, info = null;
async function select(rc, fly_, pid) {
  selectedRc = rc; selectedPid = pid || null;
  location.hash = rc;
  if (map.getLayer('bld-sel')) map.setFilter('bld-sel', ['==', ['get', 'rc'], rc]);
  const inf = JSON.parse(new TextDecoder().decode(await getFile(rc, 'json')));
  if (selectedRc !== rc) return;
  info = inf;
  const part = info.partes_detalle.find((p) => pid && p.id.endsWith(pid)) || info.partes_detalle.reduce((a, b) => (b.altura_m > a.altura_m ? b : a));
  if (fly_) map.flyTo({ center: [info.lon, info.lat], zoom: 18.4, pitch: 62, padding: { right: 390 }, duration: 1500 });
  else map.easeTo({ padding: { right: 390 }, duration: 250 });
  $('#fcrumb').textContent = [info.barrio, info.diseminado ? 'Diseminado' : null, info.nucleo].filter(Boolean).join(' · ');
  $('#ftitle').textContent = info.direccion || 'Edificio sin dirección';
  $('#frc').innerHTML = `Referencia catastral <code>${rc}</code>`;
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#fgeo').innerHTML = row('Representación', 'Volumen catastral') + row('Altura superior estimada', `${info.altura} m`) + row('Base de la parte', '0 m') +
    row('Plantas de la parte', part.plantas ?? info.plantas) + row('Volúmenes (partes)', info.partes_detalle.length);
  $('#fdata').innerHTML = row('Uso principal', info.uso) + row('Año de construcción', info.anyo || 'Sin dato') + row('Viviendas', info.viviendas) +
    row('Superficie construida', info.superficie ? `${fmt(info.superficie)} m²` : 'Sin dato') + row('Estado', info.estado);
  $('#fsede').href = info.sede;
  $('#ficha').classList.add('open'); document.body.classList.add('fopen');
  if (!preview) preview = makeViewer($('#fpreview'), { rotate: true });
  preview.resize();
  const g = await loadGlb(rc); if (selectedRc === rc) preview.setModel(g, 0xc98a5e);
}
function closeFicha() {
  $('#ficha').classList.remove('open'); document.body.classList.remove('fopen'); selectedRc = null;
  history.replaceState(null, '', location.pathname); map.setFilter('bld-sel', ['==', ['get', 'rc'], '']); map.easeTo({ padding: { right: 0 }, duration: 250 });
}
$('#fclose').onclick = closeFicha;
$('#fcenter').onclick = () => info && map.flyTo({ center: [info.lon, info.lat], zoom: 18.4, pitch: 62, duration: 1200 });

// ---------------------------------------------------------------- modal: modelo individual
let mv, parts = null, envGroup = null, envOn = false;
$('#fmodel').onclick = async () => {
  if (!info) return;
  const cur = info;
  $('#modal').hidden = false;
  $('#mtitle').textContent = `Modelo individual · ${info.rc}`;
  $('#maddr').textContent = info.direccion || 'Edificio sin dirección';
  $('#msub').textContent = [info.barrio, info.nucleo === 'Sepúlveda' ? null : info.nucleo, 'Sepúlveda (Segovia)', 'volumen estimado'].filter(Boolean).join(' · ');
  const st = (k, v, big) => `<div class="${big ? 'big' : ''}"><span>${k}</span><b>${v}</b></div>`;
  $('#mstats').innerHTML = st('Construcción', info.anyo || 'Sin dato', 1) + st('Superficie construida', info.superficie ? `${fmt(info.superficie)} m²` : 'Sin dato', 1) +
    st('Altura de referencia', `≈ ${info.altura} m`, 1) + st('Plantas', info.plantas, 1);
  const [ox, oy] = info.origen_local_epsg25830;
  const dr = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#mdata').innerHTML = dr('Referencia catastral', info.rc) + dr('Uso', info.uso) + dr('Viviendas', info.viviendas) + dr('Estado', info.estado) +
    dr('X (ETRS89 UTM 30N)', ox.toFixed(2)) + dr('Y (ETRS89 UTM 30N)', oy.toFixed(2)) + dr('Latitud', info.lat) + dr('Longitud', info.lon);
  for (const f of ['ifc', 'glb', 'json']) { $('#dl-' + f).onclick = (e) => { e.preventDefault(); download(cur.rc, f); }; }
  if (!mv) mv = makeViewer($('#mview'), { rotate: false });
  mv.resize();
  setView('persp'); envOn = false; if (envGroup) { mv.scene.remove(envGroup); envGroup = null; }
  document.querySelector('[data-v=env]').classList.remove('on');
  const g = await loadGlb(cur.rc); mv.setModel(g, 0x2f5fb8);
};
$('#mback').onclick = () => ($('#modal').hidden = true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#modal').hidden = true; });
function setView(v) { document.querySelectorAll('#mtools [data-v=top],#mtools [data-v=persp]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
$('#mtools').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-v]'); if (!b || !mv) return; const v = b.dataset.v;
  if (v === 'center') mv.fit('persp'); else if (v === 'top') { mv.fit('top'); setView('top'); } else if (v === 'persp') { mv.fit('persp'); setView('persp'); }
  else if (v === 'env') { envOn = !envOn; b.classList.toggle('on', envOn); await toggleEnv(); }
});
async function toggleEnv() {
  if (envGroup) { mv.scene.remove(envGroup); envGroup = null; }
  if (!envOn) return;
  if (!parts) parts = (await (await fetch('data/parts.geojson')).json()).features;
  const lat0 = info.lat * Math.PI / 180, kx = 111320 * Math.cos(lat0), ky = 110574;
  const proj = ([lo, la]) => new THREE.Vector2((lo - info.lon) * kx, (la - info.lat) * ky);
  const grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xd4cdc6, roughness: 0.9, flatShading: true });
  for (const f of parts) {
    if (f.properties.rc === info.rc || f.geometry.type !== 'Polygon') continue;
    const ring = f.geometry.coordinates[0];
    if (Math.hypot(...proj(ring[0]).toArray()) > 110) continue;
    const shape = new THREE.Shape(ring.map(proj));
    f.geometry.coordinates.slice(1).forEach((h) => shape.holes.push(new THREE.Path(h.map(proj))));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: f.properties.hp, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    grp.add(new THREE.Mesh(geo, mat));
  }
  const p = mv.group.position; grp.position.set(p.x, p.y, p.z); // mismo desplazamiento que el modelo
  envGroup = grp; mv.scene.add(grp);
}
