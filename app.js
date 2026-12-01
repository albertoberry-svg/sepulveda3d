import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { unzipSync } from './vendor/fflate.js';

// Descargas por edificio empaquetadas en ZIP (una por formato), cargadas bajo demanda
const zips = {};
async function getFile(rc, ext) {
  if (!zips[ext]) zips[ext] = fetch(`data/dl_${ext}.zip`).then(async (r) => unzipSync(new Uint8Array(await r.arrayBuffer())));
  const z = await zips[ext];
  return z[`${rc}.${ext}`];
}
const MIME = { ifc: 'application/x-step', glb: 'model/gltf-binary', json: 'application/json' };

const $ = (s) => document.querySelector(s);
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------------------------------------------------------------- colores
const MODES = {
  uso: {
    label: 'Uso', prop: 'uso',
    cats: [['Residencial', '#e0a070'], ['Agrícola / ganadero', '#8fbf6a'], ['Industrial', '#8a8aa8'],
           ['Oficinas', '#5f9bd1'], ['Comercial', '#e8c040'], ['Servicios públicos', '#b8689a'], ['Sin dato', '#bbbbbb']],
  },
  plantas: {
    label: 'Plantas', prop: 'plantas',
    steps: [[1, '1 planta', '#ffe9b0'], [2, '2 plantas', '#f5b366'], [3, '3 plantas', '#e0743c'], [4, '4 plantas', '#b8421f'], [5, '5 o más', '#6e1f12']],
  },
  anyo: {
    label: 'Año', prop: 'anyo',
    steps: [[0, 'Sin dato', '#bbbbbb'], [1, 'Antes de 1900', '#6b3a2a'], [1900, '1900 – 1949', '#b25a38'], [1950, '1950 – 1979', '#e39a5c'],
            [1980, '1980 – 1999', '#8ac0a8'], [2000, '2000 o después', '#3f8fb8']],
  },
  estado: {
    label: 'Estado', prop: 'estado',
    cats: [['Funcional', '#7fbf7a'], ['Deteriorado', '#e8b04a'], ['Ruina', '#c9473a'], ['Sin dato', '#bbbbbb']],
  },
};

function colorExpr(key) {
  const m = MODES[key];
  if (m.cats) {
    const e = ['match', ['get', m.prop]];
    m.cats.slice(0, -1).forEach(([k, c]) => e.push(k, c));
    e.push(m.cats[m.cats.length - 1][1]);
    return e;
  }
  if (key === 'plantas') {
    return ['step', ['get', 'plantas'], m.steps[0][2], 2, m.steps[1][2], 3, m.steps[2][2], 4, m.steps[3][2], 5, m.steps[4][2]];
  }
  // año
  return ['step', ['get', 'anyo'], m.steps[0][2], 1, m.steps[1][2], 1900, m.steps[2][2], 1950, m.steps[3][2], 1980, m.steps[4][2], 2000, m.steps[5][2]];
}

// ---------------------------------------------------------------- mapa
const map = new maplibregl.Map({
  container: 'map',
  style: {
    version: 8,
    sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
                      attribution: '© OpenStreetMap contributors' } },
    layers: [{ id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.35, 'raster-brightness-max': 0.95 } }],
  },
  center: [-3.7487, 41.2973], zoom: 15.6, pitch: 58, bearing: -20, maxPitch: 80,
  attributionControl: { compact: true },
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

window.map = map;
let mode = 'uso';
let selected = null;
let index = [];

map.on('load', async () => {
  map.addSource('parts', { type: 'geojson', data: 'data/parts.geojson', promoteId: undefined });
  map.addSource('nuclei', { type: 'geojson', data: 'data/nucleos.geojson' });
  map.addLayer({ id: 'nuclei-line', type: 'line', source: 'nuclei', filter: ['!=', ['get', 'nombre'], 'Diseminado'],
                 paint: { 'line-color': '#b5532a', 'line-width': 1.2, 'line-dasharray': [3, 2], 'line-opacity': 0.55 } });
  map.addLayer({
    id: 'bld', type: 'fill-extrusion', source: 'parts',
    paint: { 'fill-extrusion-color': colorExpr(mode), 'fill-extrusion-height': ['get', 'hp'], 'fill-extrusion-base': 0,
             'fill-extrusion-opacity': 0.95, 'fill-extrusion-vertical-gradient': true },
  });
  map.addLayer({
    id: 'bld-sel', type: 'fill-extrusion', source: 'parts', filter: ['==', ['get', 'rc'], ''],
    paint: { 'fill-extrusion-color': '#ff2d55', 'fill-extrusion-height': ['+', ['get', 'hp'], 0.6], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 1 },
  });
  map.on('click', 'bld', (e) => select(e.features[0].properties.rc, false));
  map.on('mouseenter', 'bld', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'bld', () => (map.getCanvas().style.cursor = ''));
  index = await (await fetch('data/index.json')).json();
  buildNuclei();
  const hash = location.hash.slice(1);
  if (hash) select(hash, true);
});

// ---------------------------------------------------------------- modos y leyenda
function buildModes() {
  const el = $('#modes');
  Object.entries(MODES).forEach(([k, m]) => {
    const b = document.createElement('button');
    b.textContent = m.label; b.dataset.k = k;
    b.onclick = () => setMode(k);
    el.appendChild(b);
  });
  setMode('uso');
}
function setMode(k) {
  mode = k;
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  const m = MODES[k];
  const items = m.cats ? m.cats.map(([n, c]) => [n, c]) : m.steps.map(([, n, c]) => [n, c]);
  $('#legend').innerHTML = items.map(([n, c]) => `<div><i style="background:${c}"></i>${n}</div>`).join('');
  if (map.getLayer('bld')) map.setPaintProperty('bld', 'fill-extrusion-color', colorExpr(k));
}

// ---------------------------------------------------------------- núcleos
function buildNuclei() {
  const counts = {};
  index.forEach((i) => (counts[i.n] = (counts[i.n] || 0) + 1));
  const ul = $('#nuclei');
  Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([n, c]) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${n}</span><small>${c}</small>`;
    li.onclick = () => flyNucleus(n);
    ul.appendChild(li);
  });
}
function flyNucleus(n) {
  const pts = index.filter((i) => i.n === n);
  if (!pts.length) return;
  const b = new maplibregl.LngLatBounds();
  pts.forEach((p) => b.extend([p.lo, p.la]));
  map.fitBounds(b, { padding: 120, pitch: 58, maxZoom: 17.5, duration: 1400 });
}

// ---------------------------------------------------------------- búsqueda
const q = $('#q'), results = $('#results');
let hits = [], cursor = -1;
q.addEventListener('input', () => {
  const t = norm(q.value.trim());
  if (t.length < 2) { results.hidden = true; return; }
  const words = t.split(/\s+/);
  const out = [];
  const nuc = [...new Set(index.map((i) => i.n))].filter((n) => words.every((w) => norm(n).includes(w)));
  nuc.slice(0, 4).forEach((n) => out.push({ type: 'n', n, label: n, sub: 'núcleo' }));
  for (const i of index) {
    const hay = norm(i.d + ' ' + i.rc + ' ' + i.n);
    if (words.every((w) => hay.includes(w))) {
      out.push({ type: 'b', rc: i.rc, label: i.d || 'Sin dirección', sub: `${i.n} · ${i.rc}` });
      if (out.length >= 30) break;
    }
  }
  hits = out; cursor = -1;
  results.innerHTML = out.map((o, k) => `<li data-k="${k}"><span>${o.label}</span><small>${o.sub}</small></li>`).join('') || '<li><small>Sin resultados</small></li>';
  results.hidden = false;
});
results.addEventListener('click', (e) => { const li = e.target.closest('li[data-k]'); if (li) choose(hits[+li.dataset.k]); });
q.addEventListener('keydown', (e) => {
  if (results.hidden) return;
  if (e.key === 'ArrowDown') cursor = Math.min(cursor + 1, hits.length - 1);
  else if (e.key === 'ArrowUp') cursor = Math.max(cursor - 1, 0);
  else if (e.key === 'Enter') { choose(hits[Math.max(cursor, 0)]); return; }
  else return;
  [...results.children].forEach((li, k) => li.classList.toggle('on', k === cursor));
  e.preventDefault();
});
function choose(o) {
  if (!o) return;
  results.hidden = true;
  if (o.type === 'n') { q.value = o.n; flyNucleus(o.n); } else { q.value = o.label; select(o.rc, true); }
}
document.addEventListener('click', (e) => { if (!e.target.closest('#searchwrap')) results.hidden = true; });

// ---------------------------------------------------------------- ficha
async function select(rc, fly) {
  selected = rc;
  location.hash = rc;
  map.setFilter('bld-sel', ['==', ['get', 'rc'], rc]);
  const info = JSON.parse(new TextDecoder().decode(await getFile(rc, 'json')));
  if (selected !== rc) return;
  if (fly) map.flyTo({ center: [info.lon, info.lat], zoom: 18.6, pitch: 62, duration: 1600 });
  $('#rc').textContent = 'Ref. catastral ' + rc;
  $('#dir').textContent = info.direccion || 'Sin dirección en el Catastro';
  $('#nuc').textContent = info.nucleo;
  const rows = [
    ['Plantas sobre rasante', info.plantas + (info.plantas_estimadas ? ' (estimada)' : '')],
    ['Altura estimada', info.altura + ' m'],
    ['Uso', info.uso], ['Año de construcción', info.anyo || 'Sin dato'],
    ['Viviendas', info.viviendas], ['Superficie construida', info.superficie ? info.superficie.toLocaleString('es-ES') + ' m²' : 'Sin dato'],
    ['Estado', info.estado],
  ];
  if (info.direcciones.length > 1) rows.push(['Otros accesos', info.direcciones.slice(1).join('; ')]);
  $('#ficha').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  for (const f of ['ifc', 'glb', 'json']) {
    const a = $('#dl-' + f); a.href = '#'; a.onclick = async (e) => {
      e.preventDefault();
      const bytes = await getFile(rc, f);
      const u = URL.createObjectURL(new Blob([bytes], { type: MIME[f] }));
      const t = document.createElement('a'); t.href = u; t.download = `${rc}.${f}`; t.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
    };
  }
  $('#sede').href = info.sede;
  $('#panel').hidden = false;
  showModel(rc);
}
$('#close').onclick = () => { $('#panel').hidden = true; selected = null; history.replaceState(null, '', location.pathname); map.setFilter('bld-sel', ['==', ['get', 'rc'], '']); };

// ---------------------------------------------------------------- visor Three.js
let renderer, scene, camera, controls, current;
function initThree() {
  const host = $('#three');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x886644, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(30, 60, 20); scene.add(sun);
  const grid = new THREE.GridHelper(200, 40, 0xb0a090, 0xd8cfc4); grid.material.opacity = 0.5; grid.material.transparent = true; scene.add(grid);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
  new ResizeObserver(resize).observe(host);
  (function loop() { requestAnimationFrame(loop); if (!$('#panel').hidden) { controls.update(); renderer.render(scene, camera); } })();
}
function resize() {
  const h = $('#three'); if (!renderer || !h.clientWidth) return;
  renderer.setSize(h.clientWidth, h.clientHeight, false);
  camera.aspect = h.clientWidth / h.clientHeight; camera.updateProjectionMatrix();
}
async function showModel(rc) {
  if (!renderer) initThree();
  resize();
  const glb = await getFile(rc, 'glb');
  new GLTFLoader().parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', (g) => {
    if (selected !== rc) return;
    if (current) scene.remove(current);
    current = g.scene;
    scene.add(current);
    const box = new THREE.Box3().setFromObject(current);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    current.position.set(-c.x, -box.min.y, -c.z);
    const r = Math.max(s.x, s.z, s.y) * 1.3 + 4;
    camera.position.set(r, r * 0.8, r);
    controls.target.set(0, s.y / 2, 0); controls.update();
  });
}

buildModes();
