import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { unzipSync } from './vendor/fflate.js';

const $ = (s) => document.querySelector(s);
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const FOTO = (rc) => 'https://ovc.catastro.meh.es/OVCServWeb/OVCWcfLibres/OVCFotoFachada.svc/RecuperarFotoFachadaGet?ReferenciaCatastral=' + rc;
const COPYSVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
const OKSVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const COPY = (rc) => `<button class="cp" data-rc="${rc}" title="Copiar referencia catastral" aria-label="Copiar referencia catastral">${COPYSVG}</button>`;
document.addEventListener('click', async (e) => {
  const b = e.target.closest('.cp'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const rc = b.dataset.rc;
  try { await navigator.clipboard.writeText(rc); } catch (err) { const t = document.createElement('textarea'); t.value = rc; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  b.innerHTML = OKSVG; b.classList.add('ok'); b.title = '¡Copiada!';
  setTimeout(() => { b.innerHTML = COPYSVG; b.classList.remove('ok'); b.title = 'Copiar referencia catastral'; }, 1600);
}, true);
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
const SINGCAT = [['ayuntamiento', '#d62828', 'Ayuntamiento'], ['iglesia', '#7b2cbf', 'Iglesias y ermitas'], ['colegio', '#facc15', 'Colegios'], ['seguridad', '#1d4ed8', 'Guardia Civil, policía y bomberos'], ['servicio', '#16a34a', 'Otros servicios públicos'],
  ['alojamiento', '#06b6d4', 'Alojamientos'], ['restaurante', '#ec4899', 'Restaurantes'], ['bar', '#92400e', 'Bares y cafeterías'], ['tienda', '#f97316', 'Tiendas y servicios'], ['', '#dccab8', 'Resto de edificios']];
const SINGLAB = { ayuntamiento: 'Ayuntamiento', iglesia: 'Iglesia o ermita', colegio: 'Colegio', seguridad: 'Guardia Civil, policía o bomberos', servicio: 'Servicio público', alojamiento: 'Alojamiento', restaurante: 'Restaurante', bar: 'Bar o cafetería', tienda: 'Tienda o servicio' };
const SINGCOL = Object.fromEntries(SINGCAT.map(([k, c]) => [k, c]));
const ZG = ['NH', 'CB', 'BS', 'SM', 'VP', 'SS', 'SC', 'BN', 'SE', 'SZ', 'BH', 'AX', 'ped', ''];
const ZCATS = [['Núcleo Histórico', '#b25a38'], ['Carretera de Boceguillas', '#5f9bd1'], ['Borde Sur', '#8ac0a8'], ['San Millán', '#e0743c'], ['Virgen de la Peña', '#b8689a'], ['Somosierra', '#e8c040'], ['Santiago – Las Cuevas', '#8fb86a'], ['Barrio Nuevo', '#3f8fb8'], ['San Esteban', '#a98a5b'], ['Santa Cruz', '#d9915f'], ['Buen Hombre', '#6b3a2a'], ['Áreas exteriores / diseminado', '#8a8aa8'], ['Pedanías (Título 12)', '#7fbf7a'], ['Sin zona deducida', '#bbbbbb']];
let ZONAEXPR = null;
const MODES = {
  uniforme: { label: 'Uniforme' },
  singulares: { label: 'Clasificación edificios', prop: 'sing', cats: SINGCAT },
  uso: { label: 'Uso', prop: 'uso', cats: [['Residencial', '#d9915f'], ['Agrícola / ganadero', '#8fb86a'], ['Industrial', '#8a8aa8'],
    ['Oficinas', '#5f9bd1'], ['Comercial', '#e8c040'], ['Servicios públicos', '#b8689a'], ['Sin dato', '#bbbbbb']] },
  plantas: { label: 'Plantas', steps: [['1 planta', '#ffe3a8'], ['2 plantas', '#f5b366'], ['3 plantas', '#e0743c'], ['4 plantas', '#b8421f'], ['5 o más', '#6e1f12']] },
  anyo: { label: 'Año', steps: [['Sin dato', '#bbbbbb'], ['Antes de 1900', '#6b3a2a'], ['1900 – 1949', '#b25a38'], ['1950 – 1979', '#e39a5c'], ['1980 – 1999', '#8ac0a8'], ['2000 o después', '#3f8fb8']] },
  zona: { label: 'Zonas (NN.SS.)', cats: ZCATS },
  estado: { label: 'Estado', prop: 'estado', cats: [['Funcional', '#7fbf7a'], ['Deteriorado', '#e8b04a'], ['Ruina', '#c9473a'], ['Sin dato', '#bbbbbb']] },
};
const SEL = '#2f5fb8', HOVER = '#f2b705';
function colorExpr(k) {
  const m = MODES[k];
  if (k === 'uniforme') return BASE;
  if (k === 'zona') return ZONAEXPR || BASE;
  if (m.cats) { const e = ['match', ['get', m.prop]]; m.cats.slice(0, -1).forEach(([n, c]) => e.push(n, c)); e.push(m.cats.at(-1)[1]); return e; }
  const c = m.steps.map((s) => s[1]);
  if (k === 'plantas') return ['step', ['get', 'plantas'], c[0], 2, c[1], 3, c[2], 4, c[3], 5, c[4]];
  return ['step', ['get', 'anyo'], c[0], 1, c[1], 1900, c[2], 1950, c[3], 1980, c[4], 2000, c[5]];
}

// ---------------------------------------------------------------- mapa
// Vista «de casa» (la que tenía Alberto en pantalla grande de 2007 px de ancho). En pantallas más pequeñas se aleja el zoom para ver la misma zona.
const HOME = { center: [-3.74947, 41.29806], zoom: 15.137, pitch: 58, bearing: -38.9 };
const homeZoom = () => Math.max(13.1, HOME.zoom + Math.log2(Math.min(innerWidth, 2007) / 2007));
const map = new maplibregl.Map({
  container: 'map',
  style: { version: 8, sources: {
      base: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
              attribution: 'Edificios y direcciones © D. G. del Catastro · Mapa base © colaboradores de OpenStreetMap' },
      pnoa: { type: 'raster', tileSize: 256, maxzoom: 19, attribution: 'Ortofoto PNOA © IGN',
              tiles: ['https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}&format=image/jpeg'] } },
    layers: [{ id: 'base', type: 'raster', source: 'base', paint: { 'raster-saturation': -0.55, 'raster-contrast': -0.15, 'raster-brightness-min': 0.12, 'raster-brightness-max': 1 } }, { id: 'pnoa', type: 'raster', source: 'pnoa', layout: { visibility: 'none' } }] },
  center: HOME.center, zoom: homeZoom(), pitch: HOME.pitch, bearing: HOME.bearing, maxPitch: 80, attributionControl: false,
});
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
// el (i) de las atribuciones arranca cerrado (y se vuelve a cerrar tras cargar)
const cerrarAtrib = () => document.querySelectorAll('.maplibregl-ctrl-attrib').forEach((a) => { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); });
map.on('load', () => { cerrarAtrib(); setTimeout(cerrarAtrib, 400); });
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
  window.__select = select; // lo usan los tejados reales (tejados.js)
  map.on('click', 'bld', (e) => { if (window.__urbPick) { window.__urbPick(e.features[0].properties.rc); return; } if (map.getLayer('ads') && map.queryRenderedFeatures(e.point, { layers: ['ads'] }).length) return; const p = e.features[0].properties; select(p.rc, false, p.pid); });
  map.on('click', 'pts', (e) => select(e.features[0].properties.rc, true));
  map.on('mousemove', 'bld', (e) => { map.getCanvas().style.cursor = 'pointer'; map.setFilter('bld-hover', ['==', ['get', 'rc'], e.features[0].properties.rc]); });
  map.on('mouseleave', 'bld', () => { map.getCanvas().style.cursor = ''; map.setFilter('bld-hover', ['==', ['get', 'rc'], '']); });
  map.on('mouseenter', 'pts', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'pts', () => (map.getCanvas().style.cursor = ''));
  buildCoverage();
  setMode(mode);
  leeComercios(); // para poder buscarlos por su nombre
  initDataLayers();
  const recarga = (performance.getEntriesByType('navigation')[0] || {}).type === 'reload';
  const h = location.hash.slice(1);
  if (recarga && h) history.replaceState(null, '', location.pathname); // refrescar = vista centrada, sin ficha
  else if (h) select(h, true);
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
    li.querySelector('button').onclick = () => { fly((i) => i.n === n); if (innerWidth < 761) togglePanel('cov'); };
    $('#nuclei').appendChild(li);
  });
}
function fly(pred, maxZoom = 17) {
  const pts = index.filter(pred); if (!pts.length) return;
  const b = new maplibregl.LngLatBounds(); pts.forEach((p) => b.extend([p.lo, p.la]));
  map.fitBounds(b, { padding: { top: 90, left: 240, right: $('#ficha').classList.contains('open') ? 420 : 90, bottom: 90 }, pitch: 58, maxZoom, duration: 1300 });
}

// ---------------------------------------------------------------- capas
// paneles desplegables abajo a la izquierda: Cobertura y Capas (se abre uno u otro)
function togglePanel(which) {
  const p = { cov: $('#coverage'), lay: $('#layers') }, b = { cov: $('#covbtn'), lay: $('#layersbtn') };
  const open = p[which].hidden;
  Object.keys(p).forEach((k) => { p[k].hidden = k === which ? !open : true; b[k].classList.toggle('on', !p[k].hidden); });
}
$('#layersbtn').onclick = () => togglePanel('lay');
$('#covbtn').onclick = () => togglePanel('cov');
map.on('click', () => { if (innerWidth < 761) { $('#coverage').hidden = true; $('#layers').hidden = true; $('#covbtn').classList.remove('on'); $('#layersbtn').classList.remove('on'); } });
$('#ortho').onchange = (e) => map.setLayoutProperty('pnoa', 'visibility', e.target.checked ? 'visible' : 'none');
// (resto de capas de datos: ver bloque «capas de datos» al final)
Object.entries(MODES).forEach(([k, m]) => {
  const b = document.createElement('button'); b.textContent = m.label; b.dataset.k = k; b.onclick = () => setMode(k); $('#modes').appendChild(b);
});
function setMode(k) {
  window.__riesgoOff?.(); // elegir un modo de color apaga la capa de riesgo
  mode = k;
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  const m = MODES[k];
  const items = k === 'uniforme' ? [['Edificio catastral', BASE]] : m.cats || m.steps;
  const all = [...items.map((x) => [x[2] || x[0], x[1]]), ['Seleccionado', SEL], ['Bajo el cursor', HOVER]];
  const sl = $('#singleg'); if (sl) { sl.hidden = k !== 'singulares'; sl.innerHTML = '<b>Clasificación edificios</b><h6>Edificios públicos</h6>' + SINGCAT.slice(0, 5).map(([, c, n]) => `<div><i style="background:${c}"></i>${n}</div>`).join('') + '<h6>Comercios</h6>' + SINGCAT.slice(5, 9).map(([, c, n]) => `<div><i style="background:${c}"></i>${n}</div>`).join(''); }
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
  for (const { rc, c } of COMS) if (words.every((w) => norm(c.n + ' ' + SINGLAB[c.c]).includes(w))) out.push({ t: 'e', rc, title: esc(c.n), sub: `${esc(SINGLAB[c.c])}${c.dir ? ' · ' + esc(c.dir) : ''}` }); // por el nombre del comercio
  for (const i of index) {
    if (words.every((w) => norm(i.d + ' ' + i.rc + ' ' + i.n + ' ' + i.b).includes(w))) {
      out.push({ t: 'e', rc: i.rc, title: (i.x ? 'Diseminado ' : '') + (i.d || 'Sin dirección'), sub: `${i.n} · ${i.rc}` });
      if (out.length >= 40) break;
    }
  }
  const ya = new Set(out.map((o) => o.rc)), item = (p) => ({ t: 'p', rc: p.rc, title: p.d || 'Parcela sin dirección', sub: `${p.r ? 'Parcela rústica' : p.e ? 'Parcela urbana' : 'Solar sin edificio'} · ${fmt(p.a)} m² · ${p.n} · ${p.rc}` });
  const exactas = buscarParcela(q.value).filter((p) => !ya.has(p.rc)).map(item);
  if (!exactas.length) { let k = 0; for (const p of PARC.list) { if (p.e || ya.has(p.rc)) continue; if (words.every((w) => norm(p.d + ' ' + p.rc + ' ' + p.n).includes(w))) { out.push(item(p)); if (++k >= 15) break; } } }
  out.unshift(...exactas);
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
  if (o.t === 'n') fly((i) => i.n === o.n, 16.5); else if (o.t === 'b') fly((i) => i.b === o.b, 17.5); else if (o.t === 'p') selectParcel(o.rc, true); else select(o.rc, true);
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
  if (!index.some((i) => i.rc === rc)) return selectParcel(rc, fly_);
  fichaModo(false);
  selectedRc = rc; selectedPid = pid || null;
  location.hash = rc;
  marcarParcela(rc);
  if (map.getLayer('bld-sel')) map.setFilter('bld-sel', ['==', ['get', 'rc'], rc]);
  const inf = JSON.parse(new TextDecoder().decode(await getFile(rc, 'json')));
  if (selectedRc !== rc) return;
  info = inf;
  const part = info.partes_detalle.find((p) => pid && p.id.endsWith(pid)) || info.partes_detalle.reduce((a, b) => (b.altura_m > a.altura_m ? b : a));
  if (fly_) map.flyTo({ center: [info.lon, info.lat], zoom: 18.4, pitch: 62, padding: { right: 390 }, duration: 1500 });
  else map.easeTo({ padding: { right: 390 }, duration: 250 });
  $('#fcrumb').textContent = [info.barrio, info.diseminado ? 'Diseminado' : null, info.nucleo].filter(Boolean).join(' · ');
  $('#ftitle').textContent = info.direccion || 'Edificio sin dirección';
  $('#frc').innerHTML = `Referencia catastral <code>${rc}</code>${COPY(rc)}`;
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#fgeo').innerHTML = row('Representación', 'Volumen catastral') + row('Altura superior estimada', `${info.altura} m`) + row('Base de la parte', '0 m') +
    row('Plantas de la parte', part.plantas ?? info.plantas) + row('Volúmenes (partes)', info.partes_detalle.length);
  $('#fdata').innerHTML = row('Uso principal', info.uso) + row('Año de construcción', info.anyo || 'Sin dato') + row('Viviendas', info.viviendas) +
    row('Superficie construida', info.superficie ? `${fmt(info.superficie)} m²` : 'Sin dato') + row('Estado', info.estado) +
    (info.singular ? row('Edificio destacado', `${SINGLAB[info.singular]}${info.singular_nombre && !/Catastro/.test(info.singular_nombre) ? ' · ' + esc(info.singular_nombre) : ''}`) : '');
  const fp = $('#fphoto'), fi = fp.querySelector('img'); fp.hidden = true; fi.onload = () => (fp.hidden = false); fi.onerror = () => (fp.hidden = true); fi.src = FOTO(rc);
  $('#ficha .fbody').scrollTop = 0; renderComercios(rc, info);
  renderRehab(info);
  $('#fsede').href = info.sede;
  cargarParque().then(() => { if (selectedRc === rc && info === inf) $('#fparque').innerHTML = fichaAfec(rc); });
  $('#fstreet').href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${info.lat},${info.lon}`;
  $('#ficha').classList.add('open'); document.body.classList.add('fopen');
  if (!preview) preview = makeViewer($('#fpreview'), { rotate: true });
  preview.resize();
  const g = await loadGlb(rc); if (selectedRc === rc) preview.setModel(g, 0xc98a5e);
}
function closeFicha() {
  $('#ficha').classList.remove('open'); document.body.classList.remove('fopen'); selectedRc = null; marcarParcela('');
  history.replaceState(null, '', location.pathname); map.setFilter('bld-sel', ['==', ['get', 'rc'], '']); map.easeTo({ padding: { right: 0 }, duration: 250 });
}
$('#fclose').onclick = closeFicha;
$('#fverp').onclick = () => selectedRc && selectParcel(selectedRc, true);
$('#fcenter').onclick = () => info && info.parcela ? encuadrar(info.rc) : info && map.flyTo({ center: [info.lon, info.lat], zoom: 18.4, pitch: 62, duration: 1200 });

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
  $('#mdata').innerHTML = dr('Referencia catastral', `${info.rc}${COPY(info.rc)}`) + dr('Uso', info.uso) + dr('Viviendas', info.viviendas) + dr('Estado', info.estado) +
    dr('X (ETRS89 UTM 30N)', ox.toFixed(2)) + dr('Y (ETRS89 UTM 30N)', oy.toFixed(2)) + dr('Latitud', info.lat) + dr('Longitud', info.lon);
  for (const f of ['ifc', 'glb', 'json']) { $('#dl-' + f).onclick = (e) => { e.preventDefault(); download(cur.rc, f); }; }
  if (!mv) mv = makeViewer($('#mview'), { rotate: false });
  mv.resize();
  setView('persp'); envOn = false; if (envGroup) { mv.scene.remove(envGroup); envGroup = null; }
  document.querySelector('[data-v=env]').classList.remove('on'); document.querySelector('[data-v=photo]').classList.remove('on'); wallOn = false; wall = null;
  const g = await loadGlb(cur.rc); mv.setModel(g, 0x2f5fb8);
};
$('#mback').onclick = () => ($('#modal').hidden = true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#modal').hidden = true; });
function setView(v) { document.querySelectorAll('#mtools [data-v=top],#mtools [data-v=persp]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
$('#mtools').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-v]'); if (!b || !mv) return; const v = b.dataset.v;
  if (v === 'center') mv.fit('persp'); else if (v === 'top') { mv.fit('top'); setView('top'); } else if (v === 'persp') { mv.fit('persp'); setView('persp'); }
  else if (v === 'env') { envOn = !envOn; b.classList.toggle('on', envOn); await toggleEnv(); }
  else if (v === 'photo') { wallOn = !wallOn; b.classList.toggle('on', wallOn); await toggleWall(b); }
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

// ---------------------------------------------------------------- capa de fotos (Wikimedia Commons, licencias libres)
const photoFeats = new Map();
let photosOn = false, photoTimer = null, photoBusy = false;
const WIKI = 'https://commons.wikimedia.org/w/api.php?format=json&origin=*&action=query';
async function loadPhotos() {
  if (!photosOn || photoBusy || map.getZoom() < 11) return;
  photoBusy = true;
  try {
    const c = map.getCenter(), ne = map.getBounds().getNorthEast();
    const dx = (ne.lng - c.lng) * 111320 * Math.cos(c.lat * Math.PI / 180), dy = (ne.lat - c.lat) * 110574;
    const r = Math.min(10000, Math.max(1000, Math.round(Math.hypot(dx, dy))));
    const d = await (await fetch(`${WIKI}&list=geosearch&gscoord=${c.lat}|${c.lng}&gsradius=${r}&gslimit=500&gsnamespace=6`)).json();
    (d.query?.geosearch || []).forEach((g) => {
      if (photoFeats.has(g.pageid)) return;
      photoFeats.set(g.pageid, { type: 'Feature', geometry: { type: 'Point', coordinates: [g.lon, g.lat] }, properties: { pid: g.pageid, t: g.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '') } });
    });
  } catch (e) { console.warn('fotos', e); }
  photoBusy = false;
  map.getSource('photos')?.setData({ type: 'FeatureCollection', features: [...photoFeats.values()] });
}
function ensurePhotoLayer() {
  if (map.getSource('photos')) return;
  map.addSource('photos', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'photos', type: 'circle', source: 'photos', paint: { 'circle-radius': 7, 'circle-color': '#2f5fb8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  map.on('click', 'photos', async (e) => {
    const p = e.features[0].properties, at = e.features[0].geometry.coordinates.slice();
    const pop = new maplibregl.Popup({ offset: 10, maxWidth: '260px' }).setLngLat(at).setHTML(`<div class="pc"><b>${p.t}</b><small>Cargando foto…</small></div>`).addTo(map);
    try {
      const d = await (await fetch(`${WIKI}&pageids=${p.pid}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=420`)).json();
      const ii = Object.values(d.query.pages)[0].imageinfo[0], em = ii.extmetadata || {}, strip = (x) => (x || '').replace(/<[^>]*>/g, '').trim();
      pop.setHTML(`<a href="${ii.descriptionurl}" target="_blank" rel="noopener"><img src="${ii.thumburl}" alt=""></a><div class="pc"><b>${p.t}</b><small>${strip(em.Artist?.value).slice(0, 60)} · ${strip(em.LicenseShortName?.value)} · Wikimedia Commons</small></div>`);
    } catch (err) { pop.setHTML(`<div class="pc"><b>${p.t}</b><small>No se pudo cargar la foto</small></div>`); }
  });
  map.on('mouseenter', 'photos', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'photos', () => (map.getCanvas().style.cursor = ''));
}
$('#photos').onchange = (e) => {
  if (!map.getLayer('bld')) { e.target.checked = false; return; } // mapa aún cargando
  photosOn = e.target.checked; ensurePhotoLayer();
  map.setLayoutProperty('photos', 'visibility', photosOn ? 'visible' : 'none');
  if (photosOn) loadPhotos();
};
map.on('moveend', () => { clearTimeout(photoTimer); photoTimer = setTimeout(loadPhotos, 600); });

// ---------------------------------------------------------------- foto del Catastro pegada en la fachada
let wallOn = false, wall = null;
async function toggleWall(btn) {
  if (wall) { wall.parent?.remove(wall); wall = null; }
  if (!wallOn) return;
  if (!parts) parts = (await (await fetch('data/parts.geojson')).json()).features;
  const lat0 = info.lat * Math.PI / 180, kx = 111320 * Math.cos(lat0), ky = 110574;
  const proj = ([lo, la]) => [(lo - info.lon) * kx, (la - info.lat) * ky];
  const mine = parts.filter((f) => f.properties.rc === info.rc && f.geometry.type === 'Polygon');
  if (!mine.length) return;
  const top = mine.reduce((a, b) => (b.properties.hp > a.properties.hp ? b : a));
  const ring = top.geometry.coordinates[0].map(proj), h = top.properties.hp;
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const ent = info.entrada; let best = null;
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[i + 1], len = Math.hypot(bx - ax, by - ay); if (len < 2) continue;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const score = ent ? Math.hypot(mx - ent[0], my - ent[1]) - 0.15 * len : -len;
    if (!best || score < best.score) best = { score, ax, ay, bx, by, len, mx, my };
  }
  if (!best) return;
  let nx = (best.by - best.ay) / best.len, ny = -(best.bx - best.ax) / best.len;
  if (nx * (best.mx - cx) + ny * (best.my - cy) < 0) { nx = -nx; ny = -ny; }
  const o = 0.08, A = [best.ax + nx * o, best.ay + ny * o], B = [best.bx + nx * o, best.by + ny * o];
  // coordenadas three: (E, arriba, -N)
  const pos = new Float32Array([A[0], 0, -A[1], B[0], 0, -B[1], B[0], h, -B[1], A[0], h, -A[1]]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const tex = await new Promise((res, rej) => new THREE.TextureLoader().setCrossOrigin('anonymous').load(FOTO(info.rc), res, undefined, rej)).catch(() => null);
  if (!tex) { btn.classList.remove('on'); btn.textContent = 'Sin foto en el Catastro'; setTimeout(() => (btn.textContent = 'Foto en fachada'), 2500); wallOn = false; return; }
  tex.colorSpace = THREE.SRGBColorSpace;
  const ia = tex.image.width / tex.image.height, wa = best.len / h; // recorte tipo "cover"
  if (wa > ia) { tex.repeat.set(1, ia / wa); tex.offset.set(0, (1 - ia / wa) / 2); } else { tex.repeat.set(wa / ia, 1); tex.offset.set((1 - wa / ia) / 2, 0); }
  wall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  mv.group.add(wall);
}

// ---------------------------------------------------------------- información
$('#infobtn').onclick = () => ($('#info').hidden = false);
$('#iclose').onclick = () => ($('#info').hidden = true);
$('#info').addEventListener('click', (e) => { if (e.target.id === 'info') $('#info').hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#info').hidden = true; });

// ---------------------------------------------------------------- capas de datos
const WMS = (base, layers, v = '1.1.1') => `${base}?service=WMS&version=${v}&request=GetMap&layers=${layers}&styles=&format=image/png&transparent=true&${v === '1.3.0' ? 'crs' : 'srs'}=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}`;
const IDECYL = 'https://idecyl.jcyl.es/geoserver';
const WMSLAYERS = {
  bic: { url: WMS(`${IDECYL}/patrimoniocultural/wms`, 'pacu_cyl_bic_inmu_vw'), op: 0.9, attr: 'BIC © Junta de Castilla y León' },
  bicp: { url: WMS(`${IDECYL}/patrimoniocultural/wms`, 'pacu_cyl_bic_prot_vw'), op: 0.75, attr: 'Áreas de protección BIC © Junta de Castilla y León' },
  yac: { url: WMS(`${IDECYL}/patrimoniocultural/wms`, 'pacu_cyl_yac_arqu_vw'), op: 0.8, attr: 'Yacimientos © Junta de Castilla y León' },
  clas: { url: WMS(`${IDECYL}/wms`, 'urbanismo:plau_cyl_clasificacion'), op: 0.45, attr: 'Planeamiento urbanístico © Junta de Castilla y León' },
  desc: { url: WMS(`${IDECYL}/urbanismo/wms`, 'plau_cyl_sectores_desclasif'), op: 0.95, attr: 'Sectores desclasificados © Junta de Castilla y León' },
  siose: { url: WMS('https://servicios.idee.es/wms-inspire/ocupacion-suelo', 'LC.LandCoverSurfaces'), op: 0.55, attr: 'SIOSE © IGN' },
  sigpac: { url: WMS('https://wms.mapa.gob.es/sigpac/ows', 'AU.Sigpac:recinto', '1.3.0'), op: 0.8, attr: 'SIGPAC © FEGA/MAPA', minzoom: 13 },
};
document.querySelectorAll('[data-wms]').forEach((cb) => (cb.onchange = () => {
  const id = 'wms-' + cb.dataset.wms, cfg = WMSLAYERS[cb.dataset.wms];
  if (!map.getSource(id)) {
    map.addSource(id, { type: 'raster', tiles: [cfg.url], tileSize: 256, maxzoom: 19, attribution: cfg.attr });
    map.addLayer({ id, type: 'raster', source: id, minzoom: cfg.minzoom || 0, paint: { 'raster-opacity': cfg.op, 'raster-fade-duration': 150 } }, map.getLayer('pts') ? 'pts' : undefined);
  }
  map.setLayoutProperty(id, 'visibility', cb.checked ? 'visible' : 'none');
}));

// --- relieve 3D: MDT 5 m del CNIG empaquetado en dem.zip (teselas Terrarium) servido por un protocolo propio
let demZip = null;
maplibregl.addProtocol('dem', async (p) => {
  if (!demZip) demZip = fetch('data/dem.zip').then(async (r) => unzipSync(new Uint8Array(await r.arrayBuffer())));
  const m = p.url.match(/dem:\/\/(\d+)\/(\d+)\/(\d+)/), f = (await demZip)[`${m[1]}/${m[2]}/${m[3]}.png`];
  if (!f) throw new Error('sin tesela');
  return { data: f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) };
});

// --- población (INE, censo 2021, malla de 1 km)
const POBCOL = [[0, '#fff3d6'], [20, '#fbd78b'], [100, '#f4a259'], [300, '#e0603c'], [1000, '#a3261e']];
function popColor() { const e = ['step', ['get', 'total'], POBCOL[0][1]]; POBCOL.slice(1).forEach(([v, c]) => e.push(v, c)); return e; }

// --- árboles: puntos pregenerados (rank 0-99); según el zoom se muestra un % cada vez mayor
let treeData = null, treeTimer = null;
const treeShare = (z) => (z < 13.5 ? 0 : z < 14.5 ? 3 : z < 15.5 ? 10 : z < 16.5 ? 28 : z < 17.5 ? 60 : 100);
async function updateTrees() {
  if (!$('#trees').checked) return;
  if (!treeData) { const d = await (await fetch('data/trees.json')).json(); treeData = { o: d.o, p: d.p }; }
  const z = map.getZoom(), share = treeShare(z), b = map.getBounds(), pad = 0.004;
  const [lo0, la0] = treeData.o, p = treeData.p, pts = [], crowns = [];
  const w = b.getWest() - pad, e = b.getEast() + pad, s = b.getSouth() - pad, n = b.getNorth() + pad;
  for (let i = 0; i < p.length && pts.length < 16000; i += 3) {
    if (p[i + 2] >= share) continue;
    const lon = lo0 + p[i] / 1e5, lat = la0 + p[i + 1] / 1e5;
    if (lon < w || lon > e || lat < s || lat > n) continue;
    if (window.__sinArbol?.(lon, lat)) continue; // donde hay calzada o casa dibujada a mano
    pts.push([lon, lat, p[i + 2]]);
  }
  map.getSource('trees')?.setData({ type: 'FeatureCollection', features: pts.map(([lon, lat]) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [lon, lat] } })) });
  if (z >= 16.2) { // copas en 3D sólo cerca (pocas miles de figuras)
    const kx = 111320 * Math.cos(la0 * Math.PI / 180), ky = 110574, c = map.getCenter();
    pts.filter(([lon, lat]) => Math.abs(lon - c.lng) < 0.0035 && Math.abs(lat - c.lat) < 0.0025).slice(0, 3500).forEach(([lon, lat, r]) => {
      const rad = 2.4 + (r % 7) * 0.35, h = 5 + (r % 5) * 1.3, ring = [];
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ring.push([lon + Math.cos(a) * rad / kx, lat + Math.sin(a) * rad / ky]); }
      ring.push(ring[0]); crowns.push({ type: 'Feature', properties: { h }, geometry: { type: 'Polygon', coordinates: [ring] } });
    });
  }
  map.getSource('trees3d')?.setData({ type: 'FeatureCollection', features: crowns });
}

function initDataLayers() {
  // relieve
  map.addSource('dem', { type: 'raster-dem', tiles: ['dem://{z}/{x}/{y}'], tileSize: 256, minzoom: 8, maxzoom: 13, encoding: 'terrarium', attribution: 'MDT05 © IGN/CNIG (PNOA-LiDAR)' });
  map.addLayer({ id: 'hill', type: 'hillshade', source: 'dem', layout: { visibility: 'none' },
    paint: { 'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#4a3b32', 'hillshade-highlight-color': '#fff7e8', 'hillshade-accent-color': '#8a6f5a' } }, 'pnoa');
  map.setTerrain({ source: 'dem', exaggeration: 1.15 });
  $('#relief').onchange = (e) => map.setTerrain(e.target.checked ? { source: 'dem', exaggeration: 1.15 } : null);
  $('#hill').onchange = (e) => map.setLayoutProperty('hill', 'visibility', e.target.checked ? 'visible' : 'none');
  // población
  map.addSource('pob', { type: 'geojson', data: 'data/poblacion.geojson' });
  map.addLayer({ id: 'pob', type: 'fill', source: 'pob', layout: { visibility: 'none' }, paint: { 'fill-color': popColor(), 'fill-opacity': 0.55, 'fill-outline-color': '#8a2f1d' } }, 'pts');
  $('#pob').onchange = (e) => {
    map.setLayoutProperty('pob', 'visibility', e.target.checked ? 'visible' : 'none');
    if (e.target.checked) map.moveLayer('pob', 'pts'); // por encima de las capas WMS
    const lg = $('#poblegend'); lg.hidden = !e.target.checked;
    lg.innerHTML = POBCOL.map(([v, c]) => `<span style="flex:1;text-align:center"><i style="display:block;background:${c};margin-bottom:2px"></i>${v ? '≥' + v : '<20'}</span>`).join('');
  };
  map.on('click', 'pob', (e) => {
    if (map.queryRenderedFeatures(e.point, { layers: ['bld'] }).length) return;
    const p = e.features[0].properties, pct = (x) => (p.total ? Math.round(100 * x / p.total) + ' %' : '–');
    new maplibregl.Popup({ maxWidth: '240px' }).setLngLat(e.lngLat).setHTML(`<div class="pc"><b>${fmt(p.total)} habitantes</b><small>Celda de 1 km² · Censo 2021 (INE). Valores redondeados.</small><br><small>Hombres ${fmt(p.hombres)} · Mujeres ${fmt(p.mujeres)}<br>Menores de 16: ${pct(p.men16)} · 16–64: ${pct(p.a16_64)} · Mayores de 64: ${pct(p.may64)}<br>Extranjera: ${pct(p.extranjera)}</small></div>`).addTo(map);
  });
  // árboles (bajo los edificios para que no tapen)
  map.addSource('trees', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('trees3d', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'trees', type: 'circle', source: 'trees', minzoom: 13.5, paint: { 'circle-color': '#3f7a3a', 'circle-opacity': ['interpolate', ['linear'], ['zoom'], 16.2, 0.85, 17, 0.25],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.5, 1.2, 15, 2.2, 17, 4.5, 19, 9], 'circle-stroke-color': '#2b5a28', 'circle-stroke-width': 0.4 } }, 'bld');
  map.addLayer({ id: 'trees3d', type: 'fill-extrusion', source: 'trees3d', minzoom: 16.2, paint: { 'fill-extrusion-color': '#4b8a3f', 'fill-extrusion-base': 1.4, 'fill-extrusion-height': ['+', ['get', 'h'], 1.4], 'fill-extrusion-opacity': 0.92 } });
  $('#trees').onchange = (e) => {
    ['trees', 'trees3d'].forEach((id) => map.setLayoutProperty(id, 'visibility', e.target.checked ? 'visible' : 'none'));
    if (e.target.checked) updateTrees();
  };
  map.on('moveend', () => { clearTimeout(treeTimer); treeTimer = setTimeout(updateTrees, 150); });
  updateTrees();
}

// ---------------------------------------------------------------- información al pinchar + leyendas de las capas WMS
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = (t) => { t = String(t || '').trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
const fdate = (d, plus = 0) => { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); if (!m) return d || ''; const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + plus)); return `${String(t.getUTCDate()).padStart(2, '0')}/${String(t.getUTCMonth() + 1).padStart(2, '0')}/${t.getUTCFullYear()}`; };
const ha = (m2) => `${(+m2 / 10000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} ha`;
const rows = (arr) => `<dl class="pdl">${arr.filter((r) => r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '').map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const link = (u, t) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>` : '');
const sec = (cls, title, body) => `<div class="sec ${cls}"><h6>${title}</h6>${body}</div>`;

const BIC_WHY = {
  'CASTILLOS': 'Los castillos españoles están protegidos desde el Decreto de 22 de abril de 1949 y, por la Ley 16/1985 del Patrimonio Histórico Español (disposición adicional segunda), tienen por ministerio de la ley la consideración de Bien de Interés Cultural.',
  'MONUMENTO': 'Se declara Monumento la construcción u obra material de relevante interés histórico, arquitectónico, arqueológico, etnológico, artístico, científico o social.',
  'CONJUNTO HISTÓRICO': 'Se declara Conjunto Histórico una agrupación de inmuebles que forma una unidad cultural y urbana de interés (calles, plazas, trama y edificios), aunque cada edificio no sea singular por sí solo.',
  'ZONA ARQUEOLÓGICA': 'Se declara Zona Arqueológica el lugar donde existen bienes muebles o inmuebles susceptibles de ser estudiados con metodología arqueológica.',
  'JARDÍN HISTÓRICO': 'Se declara Jardín Histórico el espacio delimitado, producto de la ordenación humana de elementos naturales, con valor histórico, estético, sensorial o botánico.',
  'SITIO HISTÓRICO': 'Se declara Sitio Histórico el lugar vinculado a acontecimientos o recuerdos del pasado, tradiciones o creaciones culturales de relevancia.',
  'PAISAJE CULTURAL': 'Se declara Paisaje Cultural el espacio donde la acción humana y la naturaleza han creado un conjunto de valor cultural.',
  'VÍA CULTURAL': 'Se declara Vía Cultural el camino o itinerario de relevancia histórica y cultural.',
};
const renderBic = (f) => { const p = f.properties, cat = (p.d_categ_prot || '').toUpperCase();
  return sec('bic', 'Bien de Interés Cultural', `<b>${esc(cap(p.d_bien_denom))}</b>` + rows([['Categoría', esc(cap(p.d_categ_prot))], ['Protegido desde', fdate(p.f_proteccion, 1)], ['Municipio', esc(p.n_mun)]]) +
    `<p class="why"><b>¿Por qué es BIC?</b> ${esc(BIC_WHY[cat] || 'Es un bien inmueble inscrito como Bien de Interés Cultural, la categoría de protección más alta del patrimonio histórico, por su valor histórico, artístico, arqueológico o etnológico.')} Su protección está regulada por la Ley 16/1985 y la Ley 12/2002 de Patrimonio Cultural de Castilla y León.</p>` + link(p.l_url_pweb, 'Ficha en la Junta de Castilla y León')); };
const renderBicp = (f) => { const p = f.properties;
  return sec('bicp', 'Entorno de protección de un BIC', `<b>${esc(cap(p.d_bien_denom))}</b>` + rows([['Bien protegido', esc(cap(p.d_categ_prot))], ['Expediente', esc(cap(p.d_bien_exped))], ['Estado', esc(cap(p.d_estado))], ['Protegido desde', fdate(p.f_proteccion, 1)], ['Municipio', esc(p.n_mun)]]) +
    '<p class="why"><b>¿Qué es este entorno?</b> Es la zona que rodea al bien declarado y se protege para no alterar su contemplación, su ambiente ni su carácter. Las obras e intervenciones dentro de él suelen necesitar autorización de la administración competente en patrimonio cultural antes de la licencia municipal.</p>' + link(p.l_url_pweb, 'Ficha en la Junta de Castilla y León')); };
const periodo = (k) => k.split('_').map((w, i) => (/^i{1,3}$|^iv$|^v$/.test(w) ? w.toUpperCase() : i ? w : cap(w))).join(' ');
const renderYac = (f) => { const p = f.properties, per = Object.keys(p).filter((k) => p[k] === true).map(periodo);
  return sec('yac', 'Yacimiento arqueológico', `<b>${esc(cap(p.d_bien_denom))}</b>` + rows([['Categoría', esc(cap(p.d_categ_prot))], ['Municipio', esc(p.n_mun)], ['Periodos documentados', per.length ? esc(per.join(', ')) : 'No indicados']]) +
    '<p class="why"><b>¿Por qué está catalogado?</b> Hay constancia de restos arqueológicos en esta zona. Los yacimientos catalogados están protegidos por la Ley 12/2002 de Patrimonio Cultural de Castilla y León: cualquier obra que remueva el terreno puede exigir un estudio o supervisión arqueológica previa.</p>' + link(p.l_url_pweb, 'Ficha en la Junta de Castilla y León')); };
const renderClas = (f) => { const p = f.properties;
  return sec('clas', 'Clasificación del suelo', `<b>${esc(p.n_clase_sue)}</b>` + rows([['Municipio', esc(p.n_mun)], p.c_instrum === 'NS' ? ['Planeamiento', 'Normas Subsidiarias (NS)'] : ['Instrumento de planeamiento (código)', esc(p.c_instrum)], ['Superficie del ámbito', p.m_sup_m ? ha(p.m_sup_m) : '']]) +
    '<p class="why">Clasificación según el planeamiento urbanístico recogido por la Junta de Castilla y León. Es informativa: la vigente es la que publique el Ayuntamiento.</p>'); };
const renderDesc = (f) => { const p = f.properties, nz = (k) => (+p[k] ? p[k] : '');
  return sec('desc', 'Sector de suelo', `<b>${esc(p.n_sector)}</b>` + rows([['Código', esc(p.n_num_sect)], ['Categoría de suelo', esc(p.n_categ_sue)], ['Uso global', esc(p.n_uso_glob)], ['Superficie total', p.m_sup_total ? ha(p.m_sup_total) : ''], ['Grado de ejecución', esc(p.d_grado_ej)], ['Estado (código)', esc(p.d_estado)],
    ['Máx. viviendas/ha', nz('v_dens_max_viv')], ['Mín. viviendas/ha', nz('v_dens_min_viv')], ['Edificabilidad máx.', nz('v_edif_max')], ['Índice de edificabilidad', nz('v_ind_edif')], ['Plazo de ejecución', nz('v_plazo_ej')], ['Municipio', esc(p.n_mun)]]) +
    '<p class="why">Sector delimitado por el planeamiento (suelo urbanizable no ejecutado o suprimido). Datos de la Junta de Castilla y León; los valores 0 se omiten.</p>'); };
const HILUCS = { '1': 'Producción primaria', '1_1': 'Agricultura', '1_2': 'Silvicultura', '1_3': 'Minería y canteras', '1_4': 'Acuicultura y pesca', '1_5': 'Otra producción primaria',
  '2': 'Producción secundaria (industria)', '2_1': 'Industria de materias primas', '2_2': 'Industria manufacturera ligera', '2_3': 'Industria manufacturera pesada',
  '3': 'Producción terciaria (servicios)', '3_1': 'Servicios comerciales', '3_2': 'Servicios financieros, profesionales y de información', '3_3': 'Servicios comunitarios', '3_4': 'Servicios recreativos',
  '4': 'Redes de transporte, logística y servicios públicos', '4_1': 'Redes de transporte', '4_1_1': 'Transporte por carretera', '4_1_2': 'Transporte ferroviario', '4_1_3': 'Transporte aéreo', '4_1_4': 'Transporte por agua', '4_1_5': 'Otras redes de transporte', '4_2': 'Logística y almacenamiento', '4_3': 'Servicios públicos e infraestructuras',
  '5': 'Uso residencial', '5_1': 'Residencial permanente', '5_2': 'Residencial con otros usos compatibles',
  '6': 'Otros usos', '6_1': 'Zonas en transición', '6_2': 'Zonas abandonadas', '6_3': 'Zonas naturales sin otro uso económico', '6_3_1': 'Terrenos sin otro uso económico', '6_3_2': 'Aguas sin otro uso económico', '6_4': 'Zonas de uso desconocido' };
const hilucs = (v) => { const m = /^(\d(?:_\d)*)/.exec(String(v || '').trim().replace(/\s+/, '_')); return m && HILUCS[m[1]] ? HILUCS[m[1]] : String(v || '').replace(/^\d+[_ ]?/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim(); };
const renderSiose = (f) => { const p = f.properties, t = (v) => String(v || '').trim();
  return sec('siose', 'Ocupación del suelo (SIOSE)', `<b>${esc(t(p.codiige_valor))}</b>` + rows([['Cobertura (IGN)', esc(t(p.codiige_valor))], ['Clase general', esc(t(p.iberpix_valor))], ['Uso del suelo (clasificación europea HILUCS)', esc(hilucs(p.hilucs_valor))], ['Superficie del polígono', p.superficie_ha ? `${(+p.superficie_ha).toLocaleString('es-ES')} ha` : ''], ['Fecha de observación', fdate(p.fecha_observacion)]])); };
const SGLAB = { provincia: 'Provincia', municipio: 'Municipio', agregado: 'Agregado', zona: 'Zona', poligono: 'Polígono', parcela: 'Parcela', recinto: 'Recinto', superficie_ha: 'Superficie', pendiente: 'Pendiente media', coef_regadio: 'Coeficiente de regadío', incidencias: 'Incidencias', uso_sigpac: 'Uso SIGPAC', altitud: 'Altitud', region: 'Región', parcela_agri: 'Parcela agrícola', admisibilidad: 'Admisibilidad', subvencionabilidad: 'Subvencionabilidad' };
const renderSigpac = (f) => { const p = f.properties, code = (v) => String(v || '').split(' - ')[0];
  const ref = [code(p.provincia), code(p.municipio), p.agregado, p.zona, p.poligono, p.parcela, p.recinto].join(':');
  const extra = Object.keys(p).filter((k) => !(k in SGLAB) && p[k] !== null && p[k] !== '' && typeof p[k] !== 'object').map((k) => [cap(k.replace(/_/g, ' ')), esc(p[k])]);
  return sec('sigpac', 'Parcela agrícola (SIGPAC)', `<b>${esc(cap((p.uso_sigpac || '').split(' - ').pop()) || 'Recinto')}</b>` + rows([['Referencia SIGPAC', ref], ['Provincia', esc(p.provincia)], ['Municipio', esc(p.municipio)], ['Polígono / parcela / recinto', `${esc(p.poligono)} / ${esc(p.parcela)} / ${esc(p.recinto)}`],
    ['Uso SIGPAC', esc(p.uso_sigpac)], ['Superficie', p.superficie_ha ? `${(+p.superficie_ha).toLocaleString('es-ES')} ha` : ''], ['Pendiente media', p.pendiente !== undefined ? `${(+p.pendiente).toLocaleString('es-ES')} %` : ''], ['Altitud', p.altitud ? `${esc(p.altitud)} m` : ''],
    ['Coeficiente de regadío', esc(p.coef_regadio) + ' %'], ['Incidencias', esc(String(p.incidencias).replace(/[\[\]']/g, '').trim() || 'Ninguna')], ...extra]) +
    '<p class="why">Recinto del Sistema de Información Geográfica de Parcelas Agrícolas (Ministerio de Agricultura). El uso SIGPAC es el declarado para la PAC y no equivale a la calificación urbanística ni a la catastral.</p>'); };

const INFOLAYERS = {
  bic: { base: `${IDECYL}/patrimoniocultural/wms`, layer: 'pacu_cyl_bic_inmu_vw', r: renderBic },
  bicp: { base: `${IDECYL}/patrimoniocultural/wms`, layer: 'pacu_cyl_bic_prot_vw', r: renderBicp },
  yac: { base: `${IDECYL}/patrimoniocultural/wms`, layer: 'pacu_cyl_yac_arqu_vw', r: renderYac },
  clas: { base: `${IDECYL}/wms`, layer: 'urbanismo:plau_cyl_clasificacion', r: renderClas },
  desc: { base: `${IDECYL}/urbanismo/wms`, layer: 'plau_cyl_sectores_desclasif', r: renderDesc },
  siose: { base: 'https://servicios.idee.es/wms-inspire/ocupacion-suelo', layer: 'LC.LandCoverSurfaces', v: '1.3.0', r: renderSiose },
  sigpac: { base: 'https://wms.mapa.gob.es/sigpac/ows', layer: 'AU.Sigpac:recinto', v: '1.3.0', r: renderSigpac },
};
const mercXY = (ll) => ({ x: ll.lng * 20037508.34 / 180, y: Math.log(Math.tan((90 + ll.lat) * Math.PI / 360)) * 20037508.34 / Math.PI });
async function identify(e) {
  const on = Object.keys(INFOLAYERS).filter((k) => document.querySelector(`[data-wms=${k}]`)?.checked && (k !== 'sigpac' || map.getZoom() >= 13));
  if (!on.length) return;
  if (['photos', 'ads'].some((id) => map.getLayer(id) && map.queryRenderedFeatures(e.point, { layers: [id] }).length)) return;
  const m = mercXY(e.lngLat), half = 50 * 40075016.686 / (512 * Math.pow(2, map.getZoom())), bbox = [m.x - half, m.y - half, m.x + half, m.y + half].join(',');
  const pop = new maplibregl.Popup({ maxWidth: '340px', className: 'infopop' }).setLngLat(e.lngLat).setHTML('<div class="sec"><small>Consultando…</small></div>').addTo(map);
  const out = on.map(() => null); let pending = on.length;
  const paint = () => { const html = out.filter(Boolean).join(''); if (html) pop.setHTML(html + (pending ? '<div class="sec"><small>Consultando más capas…</small></div>' : '')); else if (!pending) { pop.setHTML('<div class="sec"><small>No hay información de las capas activas en este punto. Prueba a pinchar sobre una zona dibujada.</small></div>'); setTimeout(() => pop.remove(), 4500); } };
  on.forEach(async (k, i) => {
    const c = INFOLAYERS[k], v = c.v || '1.1.1', w13 = v === '1.3.0';
    const url = `${c.base}?service=WMS&version=${v}&request=GetFeatureInfo&layers=${encodeURIComponent(c.layer)}&query_layers=${encodeURIComponent(c.layer)}&styles=&${w13 ? 'crs' : 'srs'}=EPSG:3857&width=101&height=101&bbox=${bbox}&${w13 ? 'i=50&j=50' : 'x=50&y=50'}&info_format=application/json&feature_count=${k === 'sigpac' || k === 'siose' ? 1 : 4}${w13 ? '' : '&buffer=8'}`;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
    try { const d = await (await fetch(url, { signal: ac.signal })).json(); out[i] = (d.features || []).map((f) => c.r(f)).join(''); }
    catch (err) { out[i] = `<div class="sec"><small>El servicio de «${esc(document.querySelector(`[data-wms=${k}]`).closest('label').textContent.trim())}» no ha respondido a tiempo; vuelve a pinchar en unos segundos.</small></div>`; }
    clearTimeout(t); pending--; paint();
  });
}
map.on('click', identify);

const LEGENDS = {
  bic: `${IDECYL}/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=patrimoniocultural:pacu_cyl_bic_inmu_vw&format=image/png`,
  bicp: `${IDECYL}/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=patrimoniocultural:pacu_cyl_bic_prot_vw&format=image/png`,
  yac: `${IDECYL}/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=patrimoniocultural:pacu_cyl_yac_arqu_vw&format=image/png`,
  clas: `${IDECYL}/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=urbanismo:plau_cyl_clasificacion&format=image/png`,
  desc: `${IDECYL}/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=urbanismo:plau_cyl_sectores_desclasif&format=image/png`,
  siose: 'https://servicios.idee.es/wms-inspire/ocupacion-suelo?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=siose2014&format=image/png',
};
const SIOSE_LEG = [['Casco urbano', '#e65069'], ['Ensanche', '#f06e82'], ['Urbano discontinuo', '#ff8296'], ['Zona verde urbana', '#64b482'], ['Instalaciones agropecuarias', '#f27961'], ['Instalaciones forestales', '#47ccb6'], ['Minería', '#a07878'], ['Industrial', '#b679f2'], ['Servicios públicos', '#f2aace'], ['Poblamiento agrícola y huertos', '#f5a27a'], ['Red viaria y ferroviaria', '#cc3d6d'], ['Puerto', '#e6cccc'], ['Aeropuerto', '#e6cce6'], ['Infraestructuras de distribución', '#a3a3bf'], ['Instalaciones de residuos', '#70694c'], ['Tierras de labor', '#f2e8b6'], ['Invernaderos', '#ffffd2'], ['Cítricos', '#e6aa5a'], ['Frutales no cítricos', '#e6aa5a'], ['Viñedo', '#c8a68c'], ['Olivar', '#f0e678'], ['Cultivos permanentes asociados o en mosaico', '#c8aa50'], ['Mosaico de cultivos', '#e6bd5f'], ['Prados y pastizal cultivado', '#eded5f'], ['Mosaico de cultivos (complejo)', '#edd377'], ['Terreno agrícola con vegetación natural', '#dded8e'], ['Bosque de frondosas', '#50b051'], ['Bosque de coníferas', '#109c69'], ['Bosque mixto', '#38a65d'], ['Pastizal', '#beed5f'], ['Matorral', '#82d957'], ['Combinación de vegetación', '#58bf43'], ['Playas, dunas y arenales', '#f0c864'], ['Roquedo', '#d9d6c7'], ['Desarbolado por fuego', '#3c503c'], ['Suelo desnudo', '#d2f2c2'], ['Marismas', '#a6a6ff'], ['Turberas', '#6464ff'], ['Salinas continentales', '#ccccff'], ['Salinas', '#e6e6ff'], ['Cursos de agua', '#61aaf2'], ['Lagos y lagunas', '#82bef2'], ['Embalses', '#91d2f2'], ['Láminas de agua artificiales', '#4696ff'], ['Mar y océano', '#e6f2ff'], ['Glaciares y nieves permanentes', '#a6e6cc']];
let toastTimer = null;
function toast(msg) {
  let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 7000);
}
document.querySelectorAll('[data-wms]').forEach((cb) => cb.addEventListener('change', () => {
  if (cb.checked && INFOLAYERS[cb.dataset.wms]) toast(`ℹ️ «${cb.closest('label').textContent.trim()}»: pincha en el mapa para ampliar la información de lo que hay en ese punto.`);
}));
const LOPT = '&legend_options=fontAntiAliasing:true;fontSize:13;dpi:160;forceLabels:on', LSCALE = 160 / 96;
function lightbox(src, title) {
  const o = document.createElement('div'); o.id = 'lbox';
  o.innerHTML = `<div class="lwin"><header><b>${title}</b><button aria-label="Cerrar">×</button></header><div class="lbody"><img src="${src}" alt="${title}"></div></div>`;
  o.onclick = (e) => { if (e.target === o || e.target.tagName === 'BUTTON') o.remove(); };
  document.body.appendChild(o);
}
document.querySelectorAll('[data-wms]').forEach((cb) => {
  const k = cb.dataset.wms; if (!LEGENDS[k]) return;
  const box = document.createElement('div'); box.className = 'leg'; box.hidden = true;
  cb.closest('label').after(box);
  cb.addEventListener('change', () => {
    if (cb.checked && !box.firstChild) {
      const src = LEGENDS[k] + LOPT;
      if (k === 'siose') { // leyenda del IGN (en inglés) rehecha en español con sus colores
        box.classList.add('scroll');
        box.innerHTML = SIOSE_LEG.map(([n, c]) => `<div class="lr"><i style="background:${c}"></i>${n}</div>`).join('');
      } else {
        const im = new Image(); im.alt = 'Leyenda'; im.onload = () => (im.style.width = Math.round(im.naturalWidth / LSCALE) + 'px'); im.onerror = () => (box.hidden = true); im.src = src; box.appendChild(im);
      }
    }
    box.hidden = !cb.checked;
  });
});

// ---------------------------------------------------------------- anuncios de vivienda (lista manual, un punto por vivienda)
const eur = (n, t) => `${n.toLocaleString('es-ES')} €${t === 'alquiler' ? '/mes' : ''}`;
function resumenAnuncio(a) {
  const where = [a.calle ? `${a.calle}${a.num && a.num !== 's/n' ? ', ' + a.num : ''}` : null, a.nucleo].filter(Boolean).join(', ');
  const bits = [a.hab ? `${a.hab} habitaciones` : null, a.m2 ? `${a.m2} m² construidos` : null, a.parcela ? `parcela de ${a.parcela} m²` : null, a.extra ? a.extra.toLowerCase() : null].filter(Boolean);
  return `${a.titulo} ${a.tipo === 'venta' ? 'en venta' : 'en alquiler'}${where ? ' en ' + where : ''}${bits.length ? ': ' + bits.join(', ') : ''}.`;
}
const NIVEL = { exacta: 'Ubicación: edificio concreto del Catastro.', calle: 'Ubicación aproximada: solo se conoce la calle; el punto está en el centro de esa calle.', zona: 'Ubicación aproximada: solo se conoce la zona; el punto está en el centro del núcleo.' };
let adsData = null;
async function initAds() {
  if (map.getSource('ads')) return;
  adsData = await (await fetch('data/anuncios.json')).json();
  const feats = adsData.anuncios.map((a) => ({ type: 'Feature', properties: { id: a.id, tipo: a.tipo, nivel: a.nivel }, geometry: { type: 'Point', coordinates: [a.lon, a.lat] } }));
  map.addSource('ads', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
  map.addLayer({ id: 'ads-halo', type: 'circle', source: 'ads', filter: ['!=', ['get', 'nivel'], 'exacta'], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 12, 17, 26], 'circle-color': ['match', ['get', 'tipo'], 'alquiler', '#2f5fb8', '#d9382a'], 'circle-opacity': 0.18, 'circle-stroke-width': 1.5, 'circle-stroke-color': ['match', ['get', 'tipo'], 'alquiler', '#2f5fb8', '#d9382a'], 'circle-stroke-opacity': 0.55 } });
  map.addLayer({ id: 'ads', type: 'circle', source: 'ads', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 6, 17, 10], 'circle-color': ['match', ['get', 'tipo'], 'alquiler', '#2f5fb8', '#d9382a'], 'circle-stroke-width': 2.5, 'circle-stroke-color': '#fff' } });
  map.on('click', 'ads', (e) => {
    const a = adsData.anuncios.find((x) => x.id === e.features[0].properties.id); if (!a) return;
    const foto = a.nivel === 'exacta' && a.rc ? `<img class="adfoto" src="${FOTO(a.rc)}" alt="Foto de fachada del Catastro" referrerpolicy="no-referrer" onerror="this.remove()"><div class="adcap">Foto de fachada · Dirección General del Catastro</div>` : '';
    const html = `${foto}<div class="ad"><div class="adtop"><span class="adbadge ${a.tipo}">${a.tipo === 'venta' ? 'EN VENTA' : 'EN ALQUILER'}</span><span class="adprice">${eur(a.precio, a.tipo)}</span></div>
      <b>${esc(resumenAnuncio(a))}</b>
      <p class="adnivel ${a.nivel}">${esc(NIVEL[a.nivel])}${a.aviso ? ' ' + esc(a.aviso) : ''}</p>
      ${a.tambien.length ? '<p class="adnivel">La misma vivienda tiene otros anuncios; aquí se muestra solo uno.</p>' : ''}
      <a class="adbtn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Ver anuncio en ${esc(a.portal)} ↗</a>
      ${a.nivel === 'exacta' ? `<button class="adficha" data-rc="${esc(a.rc)}">Ver ficha del edificio</button>` : ''}
      <p class="adfoot">Última actualización de los anuncios: ${fdate(adsData.fecha)} (datos de ${esc(a.portal)}). Pueden haber cambiado o el anuncio haber caducado. Resumen propio, no el texto del anuncio.</p></div>`;
    const pop = new maplibregl.Popup({ maxWidth: '320px', className: 'infopop adpop', offset: 12 }).setLngLat(e.features[0].geometry.coordinates).setHTML(html).addTo(map);
    map.easeTo({ center: e.features[0].geometry.coordinates, offset: [60, a.nivel === 'exacta' ? 190 : 110], duration: 450 }); // deja sitio arriba para la ventana
    pop.getElement().querySelector('.adficha')?.addEventListener('click', (ev) => { select(ev.target.dataset.rc, true); pop.remove(); });
  });
  map.on('mouseenter', 'ads', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'ads', () => (map.getCanvas().style.cursor = ''));
}
if ($('#ads')) $('#ads').onchange = async (e) => {
  if (!map.getLayer('bld')) { e.target.checked = false; return; } // mapa aún cargando
  await initAds();
  ['ads', 'ads-halo'].forEach((id) => map.setLayoutProperty(id, 'visibility', e.target.checked ? 'visible' : 'none'));
  $('#adsdate').textContent = '📅 Última actualización: ' + fdate(adsData.fecha) + '. Lista manual; puede haber cambiado.';
  $('#adslegend').hidden = !e.target.checked;
  if (e.target.checked) { toast('🏠 Pincha en un punto para ver el anuncio: precio, resumen, foto del Catastro (si la ubicación es exacta) y enlace al portal.');
    const b = new maplibregl.LngLatBounds(); adsData.anuncios.forEach((a) => b.extend([a.lon, a.lat])); map.fitBounds(b, { padding: { top: 90, left: 260, right: 90, bottom: 90 }, maxZoom: 15.5, duration: 1200 }); }
};

// ---------------------------------------------------------------- nombres de los pueblos (etiquetas fijas)
let pueblos = [];
async function initPueblos() {
  const d = await (await fetch('data/nucleos.geojson')).json();
  d.features.filter((f) => f.properties.nombre !== 'Diseminado').forEach((f) => {
    const p = f.properties, el = document.createElement('div');
    el.className = 'pueblo' + (p.nombre === 'Sepúlveda' ? ' villa' : p.edificios < 40 ? ' menor' : '');
    el.innerHTML = `<span>${esc(p.nombre)}</span>${p.nombre === 'Sepúlveda' ? '<small>villa</small>' : ''}`;
    el.title = `${p.nombre} · ${p.edificios} edificios`;
    el.onclick = () => fly((i) => i.n === p.nombre, 17);
    pueblos.push({ m: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lon, p.lat]).addTo(map), el, v: p.nombre === 'Sepúlveda' });
  });
  mostrarPueblos();
}
function mostrarPueblos() {
  const z = map.getZoom(), on = $('#names').checked;
  pueblos.forEach((p) => { p.el.style.display = on && (z > 10.2 || p.v) && z < 18.3 ? '' : 'none'; p.el.style.opacity = z > 17.2 ? 0.55 : 1; });
}
$('#names').onchange = mostrarPueblos;
map.on('zoom', mostrarPueblos);
map.on('load', initPueblos);


// ---------------------------------------------------------------- ficha del comercio (datos de OpenStreetMap + directorios públicos)
let comerciosP = null, COMS = [];
const leeComercios = () => (comerciosP = comerciosP || fetch('data/comercios.json?v=20261223').then((r) => r.json()).catch(() => ({})).then((d) => { COMS = Object.entries(d).flatMap(([rc, l]) => l.filter((c) => c.n !== '(sin nombre)').map((c) => ({ rc, c }))); return d; }));
const SD = '<span class="sd">Sin datos</span>';
async function renderComercios(rc, inf) {
  const box = $('#fcom'); box.innerHTML = '';
  const lst = (await leeComercios())[rc]; if (!lst || selectedRc !== rc) return;
  box.innerHTML = lst.map((c) => {
    const tel = c.tel ? c.tel.split('/').map((t) => `<a href="tel:${esc(t.replace(/[^\d+]/g, ''))}">${esc(t.trim())}</a>`).join(' · ') : SD;
    const web = c.web ? `<a href="${esc(c.web)}" target="_blank" rel="noopener noreferrer">${esc(c.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))} ↗</a>` : SD;
    const mail = c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : SD;
    const dir = c.dir ? esc(c.dir) : (inf.direccion ? esc(inf.direccion) + ' <small>(Catastro)</small>' : SD);
    return `<div class="com" style="--c:${SINGCOL[c.c]}"><div class="ctag">${esc(SINGLAB[c.c])}${c.tipo && c.tipo.toLowerCase() !== SINGLAB[c.c].toLowerCase() ? ' · ' + esc(c.tipo) : ''}</div><h3>${esc(c.n === '(sin nombre)' ? 'Sin nombre en el mapa' : c.n)}</h3>
      ${rows([['Catalogado como', esc(c.tipo || SINGLAB[c.c])], ['Horario', c.horario ? esc(c.horario) : SD], ['Dirección', dir], ['Teléfono', tel], ['Web', web], ['Email', mail]])}
      ${c.desc ? `<p class="cdesc">${esc(c.desc)}</p>` : ''}
      ${c.nota ? `<p class="cnota">⚠ ${esc(c.nota)}</p>` : ''}
      <p class="cfuente">${c.fuente ? 'Fuente: ' + esc(c.fuente) + '. ' : ''}Datos públicos recopilados el ${esc(c.fecha || '01/12/2026')}; pueden estar desactualizados.</p></div>`;
  }).join('');
}

// ---------------------------------------------------------------- botón «Centrar»: vuelve a la vista inicial
$('#home').onclick = () => {
  document.querySelectorAll('.maplibregl-popup').forEach((p) => p.remove());
  if ($('#ficha').classList.contains('open')) closeFicha();
  map.flyTo({ center: HOME.center, zoom: homeZoom(), pitch: HOME.pitch, bearing: HOME.bearing, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 1500 });
};

// ---------------------------------------------------------------- el aviso (i) no se puede seleccionar ni copiar (es una imagen)
['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart'].forEach((ev) => $('#info').addEventListener(ev, (e) => e.preventDefault()));
$('#info').addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && ['c', 'x', 'a', 'p', 's', 'u'].includes(e.key.toLowerCase())) e.preventDefault(); });

// ---------------------------------------------------------------- compartir en redes
const SHARE_URL = 'https://albertoberry-svg.github.io/sepulveda3d/';
const SHARE_TXT = 'Sepúlveda 3D: mapa 3D de los edificios de Sepúlveda y sus pedanías, con datos abiertos del Catastro. Un proyecto de Sebastián Gil Arquitectos';
const NETS = {
  whatsapp: `https://wa.me/?text=${encodeURIComponent(SHARE_TXT + ' ' + SHARE_URL)}`,
  x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_TXT)}&url=${encodeURIComponent(SHARE_URL)}`,
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`,
  telegram: `https://t.me/share/url?url=${encodeURIComponent(SHARE_URL)}&text=${encodeURIComponent(SHARE_TXT)}`,
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_URL)}`,
};
document.querySelectorAll('#sharemenu a[data-net]').forEach((a) => (a.href = NETS[a.dataset.net]));
if (navigator.share) $('#sharenative').hidden = false;
$('#sharenative').onclick = () => navigator.share({ title: 'Sepúlveda 3D', text: SHARE_TXT, url: SHARE_URL }).catch(() => {});
$('#sharecopy').onclick = async () => {
  try { await navigator.clipboard.writeText(SHARE_URL); } catch (err) { const t = document.createElement('textarea'); t.value = SHARE_URL; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  const sm = $('#sharecopy small'); sm.textContent = '¡Enlace copiado! Pégalo donde quieras'; setTimeout(() => (sm.textContent = 'para Instagram o TikTok'), 2500);
};
$('#sharebtn').onclick = (e) => { e.stopPropagation(); const m = $('#sharemenu'); m.hidden = !m.hidden; $('#sharebtn').classList.toggle('on', !m.hidden); };
document.addEventListener('click', (e) => { if (!e.target.closest('#sharemenu,#sharebtn')) { $('#sharemenu').hidden = true; $('#sharebtn').classList.remove('on'); } });

// ---------------------------------------------------------------- sugerencias: abre la aplicación de correo del usuario (Gmail) con un mensaje preparado
// La dirección no aparece escrita en el HTML: se monta al pulsar. (Sí se verá en el campo «Para» del correo.)
const _m = ['albertoberry', 'gmail.com'];
function abrirCorreo(su, body) {
  const to = _m.join('@');
  const q = `subject=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}`;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), android = /Android/.test(ua);
  if (ios) { // app de Gmail si está instalada; si no, el correo predeterminado
    const t = setTimeout(() => (location.href = `mailto:${to}?${q}`), 1200);
    document.addEventListener('visibilitychange', () => clearTimeout(t), { once: true });
    location.href = `googlegmail:///co?to=${encodeURIComponent(to)}&${q}`;
  } else if (android) location.href = `mailto:${to}?${q}`;
  else window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&${q}`, '_blank', 'noopener');
}
$('#mailbtn').onclick = () => abrirCorreo('Sepúlveda 3D · Sugerencia', 'Hola Alberto:\n\nTipo (idea / algo está mal / dato que falta / otro):\n\nMi mensaje:\n\n');
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#sharemenu').hidden = true; });

// ---------------------------------------------------------------- el bicho: camina por la pantalla; si lo señalas se para y ofrece «Comunicar BUG»
const MOSTRAR_BICHO = false; // ← poner a true para volver a ver el bicho (el código sigue intacto)
(function bicho() {
  if (!MOSTRAR_BICHO || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // sprite pixel-art de 11x13 píxeles (cada píxel = 2 px de pantalla): cuerpo fijo + dos fotogramas de patas (tripode A/B)
  const BODY = ['..o.....o..', '...o...o...', '....ooo....', '...owowo...', '....ooo....', '...obbbo...', '...obhbo...', '...obbbo...', '..obbbbbo..', '..obhbbbo..', '..obbbbbo..', '...obbbo...', '....ooo....'];
  const COL = { o: '#2b1d14', b: '#6b3f26', h: '#a2683f', w: '#ffffff' };
  const rect = (x, y, c) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`;
  const body = BODY.map((row, y) => [...row].map((ch, x) => (ch === '.' ? '' : rect(x, y, COL[ch]))).join('')).join('');
  // patas: [lado, fila base, grupo del trípode]
  const LEGS = [[-1, 5, 0], [1, 5, 1], [-1, 7, 1], [1, 7, 0], [-1, 9, 0], [1, 9, 1]];
  const legFrame = (f) => LEGS.map(([side, r, g]) => {
    const y = r + (g === f ? -1 : 1), bx = side < 0 ? (r === 9 ? 2 : 3) : (r === 9 ? 8 : 7), n = r === 9 ? 2 : 3;
    return Array.from({ length: n }, (_, k) => rect(bx + side * (k + 1), y, '#2b1d14')).join('');
  }).join('');
  const el = document.createElement('div'); el.id = 'bug'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Comunicar BUG');
  el.innerHTML = `<svg viewBox="0 0 11 13" shape-rendering="crispEdges" aria-hidden="true"><g class="f1">${legFrame(0)}</g><g class="f2">${legFrame(1)}</g>${body}</svg>`;
  const tip = document.createElement('div'); tip.id = 'bugtip'; tip.textContent = 'Comunicar BUG'; tip.hidden = true;
  document.body.append(el, tip);
  const W = () => innerWidth, H = () => innerHeight, MAXW = 0.27; // máx. velocidad de giro (rad/s): radio mínimo ≈ 80 px → sin giros cerrados
  const s = { x: W() * 0.72, y: H() * 0.3, th: Math.random() * 6.28, w: 0, v: 20, vt: 20, pause: 0, hover: false };
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
  const rot = (a) => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };
  let last = performance.now();
  function physics(dt) {
      if (s.hover) s.v = Math.max(0, s.v - 400 * dt);
      else {
        if (s.pause > 0) { s.pause -= dt; s.v = Math.max(0, s.v - 40 * dt); if (s.pause <= 0) s.vt = 15 + Math.random() * 13; }
        else {
          if (Math.random() < dt * 0.12) { s.pause = 0.5 + Math.random() * 1.4; } // pausas breves, como un bicho de verdad
          if (Math.random() < dt * 0.4) s.vt = 15 + Math.random() * 13;
          s.v += (s.vt - s.v) * Math.min(1, dt * 2);
        }
        // rumbo errático pero suave: la velocidad de giro es un ruido que tiende a 0
        s.w += (-s.w * 1.4 + gauss() * 0.55) * dt;
        const m = 70, x = s.x, y = s.y, cx = W() / 2, cy = H() / 2;
        if (x < m || x > W() - m || y < m || y > H() - m) { // cerca del borde: gira con suavidad hacia dentro
          const d = rot(Math.atan2(cy - y, cx - x) - s.th); s.w += Math.sign(d) * Math.min(Math.abs(d), 1) * 0.8 * dt * 3;
        }
        s.w = Math.max(-MAXW, Math.min(MAXW, s.w));
        s.th += s.w * dt * (s.v > 8 ? 1 : 0);
        s.x += Math.cos(s.th) * s.v * dt; s.y += Math.sin(s.th) * s.v * dt;
        s.x = Math.max(12, Math.min(W() - 12, s.x)); s.y = Math.max(12, Math.min(H() - 12, s.y));
      }
  }
  function frame(t) {
    // la velocidad no depende de los fotogramas por segundo: se integra en pasos de ≤ 50 ms
    const total = Math.min(0.5, (t - last) / 1000); last = t;
    if (!document.hidden) {
      const n = Math.max(1, Math.ceil(total / 0.05)); for (let k = 0; k < n; k++) physics(total / n);
      const q = Math.PI / 12, ang = Math.round((s.th + Math.PI / 2) / q) * q;
      el.style.transform = `translate(${s.x - 11}px, ${s.y - 13}px) rotate(${ang}rad)`;
      el.classList.toggle('stop', s.v < 4);
      el.style.setProperty('--step', `${Math.max(0.22, 0.62 - s.v / 55)}s`);
      if (s.hover) { tip.style.left = `${s.x}px`; tip.style.top = `${s.y - 44}px`; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const touch = matchMedia('(hover: none)').matches;
  let armed = false, armT = null;
  el.addEventListener('pointerenter', () => { if (touch) return; s.hover = true; tip.hidden = false; });
  el.addEventListener('pointerleave', () => { if (touch) return; s.hover = false; tip.hidden = true; });
  const informar = () => abrirCorreo('Sepúlveda 3D · BUG', 'Hola Alberto:\n\nHe encontrado un fallo:\n\n¿Qué estaba haciendo?\n\n¿Qué ha pasado?\n\n(Navegador / móvil: )\n\n');
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (touch && !armed) { armed = true; s.hover = true; tip.hidden = false; clearTimeout(armT); armT = setTimeout(() => { armed = false; s.hover = false; tip.hidden = true; }, 3500); return; }
    armed = false; informar();
  });
  window.__bug = s;
})();

// ---------------------------------------------------------------- capa «Elecciones municipales»: popup con animación de noche electoral (hemiciclo que se llena, cifras que suben)
let elecData = null, elecPin = null, elecYear = '2023', elecRaf = null;
const fx = (n, d = 2) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
function hemiciclo(e, partidos, total) {
  // dos filas de escaños en semicírculo; se ordenan de izquierda a derecha y se reparten por partidos (PSOE · PP · VOX)
  const inner = Math.floor(total * 0.44), outer = total - inner, seats = [];
  [[inner, 62], [outer, 98]].forEach(([n, r]) => { for (let k = 0; k < n; k++) { const a = Math.PI - (Math.PI * (k + 0.5)) / n; seats.push({ x: 130 + r * Math.cos(a), y: 128 - r * Math.sin(a), a }); } });
  seats.sort((p, q) => q.a - p.a);
  const orden = e.resultados.flatMap((r) => Array.from({ length: r.concejales }, () => r.p));
  return `<svg viewBox="0 0 260 142" class="hemi" role="img" aria-label="Composición del pleno">
    <line x1="130" y1="14" x2="130" y2="128" stroke="#8a7f76" stroke-width="1" stroke-dasharray="3 4"/><text x="130" y="9" text-anchor="middle" font-size="8" fill="#7b7068">mayoría: ${Math.floor(total / 2) + 1}</text>
    ${seats.map((s, k) => `<circle class="seat" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="12.5" fill="${partidos[orden[k]].color}" style="animation-delay:${(0.35 + k * 0.17).toFixed(2)}s"/>`).join('')}
    <text x="130" y="112" text-anchor="middle" font-size="30" font-weight="800" fill="#2b1f1a" class="hnum" data-to="${total}">0</text><text x="130" y="126" text-anchor="middle" font-size="9" fill="#7b7068">concejales</text></svg>`;
}
function abrirElec(year) {
  elecYear = year || elecYear;
  const D = elecData, e = D.ediciones[elecYear], tot = D.concejales_total, p = e.participacion, prev = elecYear === '2023' ? D.ediciones['2019'] : null;
  const maxV = Math.max(...e.resultados.map((r) => r.votos)), ganador = [...e.resultados].sort((a, b) => b.concejales - a.concejales || b.votos - a.votos)[0];
  const sinMayoria = ganador.concejales <= tot / 2;
  const delta = (pp) => { if (!prev) return ''; const o = prev.resultados.find((r) => r.p === pp.p), d = pp.concejales - (o ? o.concejales : 0); return `<em class="dl ${d > 0 ? 'up' : d < 0 ? 'down' : 'eq'}">${d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + d : '='} vs 2019</em>`; };
  $('#elecbody').innerHTML = `<h4>${esc(e.fuente)}</h4><h2>${esc(e.titulo)}</h2><div class="etabs">${D.orden.map((y) => `<button data-y="${y}" class="${y === elecYear ? 'on' : ''}">${y}</button>`).join('')}</div>
    <p class="esub">${esc(D.municipio)} · ${tot} concejales</p>${hemiciclo(e, D.partidos, tot)}
    <p class="emay ${sinMayoria ? 'no' : 'si'}">${sinMayoria ? `Sin mayoría absoluta: ${ganador.p} y los demás necesitan pactar (hacen falta ${Math.floor(tot / 2) + 1} de ${tot})` : `${ganador.p} gana la mayoría absoluta`}</p>
    <div class="eparts">${e.resultados.map((r, k) => `<div class="epart" style="--c:${D.partidos[r.p].color};animation-delay:${0.9 + k * 0.25}s"><div class="enom"><b>${esc(r.p)}</b><span>${esc(D.partidos[r.p].nombre)}</span></div>
      <div class="ebar"><i style="--w:${(100 * r.votos / maxV).toFixed(0)}%;animation-delay:${1 + k * 0.25}s"></i></div>
      <div class="enum"><strong class="cnt" data-to="${r.concejales}">0</strong><small>concejal${r.concejales === 1 ? '' : 'es'}</small>${delta(r)}</div>
      <div class="evot"><b class="cnt" data-to="${r.votos}">0</b> votos · <b class="cnt" data-to="${r.pct}" data-d="2">0</b> %</div></div>`).join('')}</div>
    <div class="egrid">${[['Censo electoral', fmt(p.censo)], ['Votantes', `${fmt(p.votantes.n)} (${fx(p.votantes.pct)} %)`], ['Abstención', `${fmt(p.abstencion.n)} (${fx(p.abstencion.pct)} %)`],
      p.votos_validos ? ['Votos válidos', `${fmt(p.votos_validos.n)} (${fx(p.votos_validos.pct)} %)`] : null, ['Votos en blanco', `${fmt(p.votos_blanco.n)} (${fx(p.votos_blanco.pct)} %)`], ['Votos nulos', `${fmt(p.votos_nulos.n)} (${fx(p.votos_nulos.pct)} %)`]]
      .filter(Boolean).map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    <p class="enota">Datos del municipio completo (villa y pedanías): hay una sola mesa electoral, así que no hay resultados por pedanía. Porcentajes de votos sobre votos válidos. La alcaldía la decide el pleno de constitución y no figura en estos datos. Fuente: <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.fuente)}</a>, consultado el ${fdate(e.consulta)}. Próximas municipales: mayo de 2027.</p>`;
  $('#elecmodal').hidden = false;
  document.querySelectorAll('#elecbody .etabs button').forEach((b) => (b.onclick = () => abrirElec(b.dataset.y)));
  // cifras que suben, como en televisión
  cancelAnimationFrame(elecRaf); const t0 = performance.now(), els = [...document.querySelectorAll('#elecbody .cnt, #elecbody .hnum')];
  const tick = (t) => { const k = Math.min(1, (t - t0) / 1600), ease = 1 - Math.pow(1 - k, 3); els.forEach((el) => { const to = +el.dataset.to, d = +(el.dataset.d || 0); el.textContent = d ? fx(to * ease, d) : fmt(Math.round(to * ease)); }); if (k < 1) elecRaf = requestAnimationFrame(tick); };
  elecRaf = requestAnimationFrame(tick);
}
const cerrarElec = () => { $('#elecmodal').hidden = true; cancelAnimationFrame(elecRaf); };
$('#elecmodal .eclose2').onclick = cerrarElec;
$('#elecmodal').addEventListener('click', (ev) => { if (ev.target.id === 'elecmodal') cerrarElec(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarElec(); });
$('#elec').onchange = async (ev) => {
  if (!map.getLayer('bld')) { ev.target.checked = false; return; }
  if (!elecData) elecData = await (await fetch('data/elecciones.json')).json();
  if (ev.target.checked) {
    if (!map.getLayer('bld-elec')) {
      map.addLayer({ id: 'bld-elec', type: 'fill-extrusion', source: 'parts', minzoom: 14, filter: ['==', ['get', 'rc'], elecData.ayuntamiento_rc],
        paint: { 'fill-extrusion-color': '#7b2cbf', 'fill-extrusion-height': ['+', ['get', 'hp'], 0.4], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 1 } });
      const sg = await (await fetch('data/singulares.json')).json(), a = sg.find((x) => x.rc === elecData.ayuntamiento_rc);
      if (a) {
        const el = document.createElement('div'); el.className = 'elecpin'; el.innerHTML = '🗳️ <span>Ayuntamiento · resultados municipales</span>';
        el.onclick = () => abrirElec(); elecPin = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -6] }).setLngLat([a.lo, a.la]).addTo(map);
      }
    }
    map.setLayoutProperty('bld-elec', 'visibility', 'visible'); if (elecPin) elecPin.getElement().style.display = '';
    document.getElementById('layers').hidden = true; document.getElementById('layersbtn').classList.remove('on');
    abrirElec('2023');
  } else {
    if (map.getLayer('bld-elec')) map.setLayoutProperty('bld-elec', 'visibility', 'none');
    if (elecPin) elecPin.getElement().style.display = 'none';
    cerrarElec();
  }
};

// ---------------------------------------------------------------- publicidad del estudio (Sebastián Gil Arquitectos): ficha y capa de rehabilitación
const ESTUDIO = 'https://sebastiangilarquitectos.com/contacto.html';
const utm = (medio, camp, extra = '') => `?utm_source=sepulveda3d&utm_medium=${medio}&utm_campaign=${camp}${extra}`;
function renderRehab(inf) {
  const b = $('#freh'); if (!b) return;
  if (inf.estado !== 'Deteriorado' && inf.estado !== 'Ruina') { b.hidden = true; b.innerHTML = ''; return; }
  const t = inf.estado === 'Ruina' ? 'El Catastro lo recoge como «Ruina». Antes de decidir nada, un estudio de viabilidad dice qué se puede recuperar.' : 'El Catastro lo recoge como «Deteriorado». Una rehabilitación bien pensada puede devolverle el uso.';
  b.innerHTML = `<small class="pub">Publicidad</small><h4>¿Rehabilitar este edificio?</h4><p>${t}</p><p>Sebastián Gil Arquitectos hace reformas y rehabilitación de edificios, con respeto por lo que ya existe.</p><a class="rehbtn" href="${ESTUDIO}${utm('ficha', 'rehabilitacion', '&ref=' + encodeURIComponent(inf.rc))}" target="_blank" rel="noopener sponsored">Consultar al estudio →</a>`;
  b.hidden = false;
}
function pintarReh() {
  const c = {}; let d = 0, r = 0;
  index.forEach((i) => { if (i.e) { c[i.n] = c[i.n] || { d: 0, r: 0 }; if (i.e === 1) { c[i.n].d++; d++; } else { c[i.n].r++; r++; } } });
  const rows = Object.entries(c).sort((a, b) => b[1].d + b[1].r - (a[1].d + a[1].r));
  $('#rehcard').innerHTML = `<button class="eclose" aria-label="Cerrar">×</button><small class="pub">Publicidad · Sebastián Gil Arquitectos</small><h3>Potencial de rehabilitación</h3>
    <p class="sub">${d + r} edificios que el Catastro recoge como deteriorados o en ruina.</p>
    <div class="rleg"><span><i style="background:#A98A5B"></i>Deteriorado · ${d}</span><span><i style="background:#14130F"></i>Ruina · ${r}</span></div>
    <ul class="rlist">${rows.map(([n, v]) => `<li data-n="${esc(n)}"><span>${esc(n)}</span><em>${v.d + v.r}</em><button>Ir</button></li>`).join('')}</ul>
    <a class="rehbtn" href="${ESTUDIO}${utm('capa', 'rehabilitacion')}" target="_blank" rel="noopener sponsored">Cuéntanos tu proyecto →</a>
    <p class="enota">El estado es el que figura en el Catastro: no es un informe técnico ni una valoración del edificio. Pincha en un edificio para ver su ficha.</p>`;
  $('#rehcard .eclose').onclick = () => { $('#rehcard').hidden = true; };
  $('#rehcard').querySelectorAll('li').forEach((li) => (li.querySelector('button').onclick = () => { fly((i) => i.n === li.dataset.n && i.e, 17); if (innerWidth < 761) $('#rehcard').hidden = true; }));
}
$('#reh').onchange = (e) => {
  if (!map.getLayer('bld')) { e.target.checked = false; return; }
  if (!map.getLayer('bld-reh')) map.addLayer({ id: 'bld-reh', type: 'fill-extrusion', source: 'parts', minzoom: 14, filter: ['in', ['get', 'estado'], ['literal', ['Deteriorado', 'Ruina']]],
    paint: { 'fill-extrusion-color': ['match', ['get', 'estado'], 'Ruina', '#14130F', '#A98A5B'], 'fill-extrusion-height': ['+', ['get', 'hp'], 0.3], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 1 } });
  map.setLayoutProperty('bld-reh', 'visibility', e.target.checked ? 'visible' : 'none');
  $('#rehcard').hidden = !e.target.checked; if (e.target.checked) { pintarReh(); $('#layers').hidden = innerWidth < 761 ? true : $('#layers').hidden; }
};

// ---------------------------------------------------------------- cookies / analítica (Microsoft Clarity, solo con consentimiento)
const CLARITY_ID = 'zmf06o5hpz';
function cargarClarity() {
  if (window.clarity) return;
  (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', CLARITY_ID);
}
function elegirCookies(v) {
  try { localStorage.setItem('cookies3d', v); } catch (e) {}
  $('#cookies').hidden = true;
  if (v === 'si') cargarClarity();
  else if (window.clarity) { window.clarity('consent', false); document.cookie.split(';').forEach((c) => { const n = c.split('=')[0].trim(); if (/^(_clck|_clsk|CLID|MUID|ANONCHK|SM|SRM_B)$/.test(n)) document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'; }); }
}
(function () {
  let v = null; try { v = localStorage.getItem('cookies3d'); } catch (e) {}
  if (v === 'si') cargarClarity(); else if (v !== 'no') $('#cookies').hidden = false;
  $('#cook-si').onclick = () => elegirCookies('si');
  $('#cook-no').onclick = () => elegirCookies('no');
  document.addEventListener('click', (e) => { if (e.target.id === 'cookreset') { e.preventDefault(); try { localStorage.removeItem('cookies3d'); } catch (x) {} if (window.clarity) window.clarity('consent', false); $('#cookies').hidden = false; } });
})();

/* Fila inferior: --rowb = distancia del borde inferior a la fila de botones Centrar/Cobertura/Capas (para alinear Orientar, 2D, zoom y Compartir) */
(function () {
  const home = document.getElementById('home'); if (!home) return;
  const set = () => { const r = home.getBoundingClientRect(); if (r.height) document.documentElement.style.setProperty('--rowb', Math.round(document.documentElement.clientHeight - r.bottom) + 'px'); };
  set(); addEventListener('resize', set); addEventListener('load', set); addEventListener('orientationchange', () => setTimeout(set, 250));
  const f = document.getElementById('firma');
  if (f) { const im = f.querySelector('img'); if (im) im.addEventListener('load', set); if (window.ResizeObserver) new ResizeObserver(set).observe(f); }
})();

// ---------------------------------------------------------------- capa «Vecinos» (padrón, edad, extranjeros, renta, paro, PIB, densidad)
let vecData = null, vecNuc = 'Sepúlveda', vecGraf = 'nuc';
const pct1 = (a, b) => (b ? fx(100 * a / b, 1) + ' %' : '–');
function vecChart(pts, { unit = '', color = '#a83a22', corte = null, dec = 0 } = {}) {
  if (!pts.length) return '';
  const W = 400, H = 170, L = 40, R = 12, T = 12, B = 24, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = 0, y1 = Math.max(...ys) * 1.12 || 1;
  const X = (x) => L + (W - L - R) * (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)), Y = (y) => T + (H - T - B) * (1 - (y - y0) / (y1 - y0));
  const ticks = [0, 0.5, 1].map((k) => y1 / 1.12 * k), step = x1 - x0 > 14 ? 5 : 2;
  const xt = xs.filter((x) => (x - x0) % step === 0 || x === x1);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  return `<svg class="vchart" viewBox="0 0 ${W} ${H}" role="img">
    ${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="#e6dfd6"/><text x="${L - 5}" y="${(Y(t) + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#7b7068">${fx(t, dec)}</text>`).join('')}
    ${xt.map((x) => `<text x="${X(x).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="9" fill="#7b7068">${x}</text>`).join('')}
    ${corte && corte > x0 && corte <= x1 ? `<line x1="${X(corte - 0.5).toFixed(1)}" x2="${X(corte - 0.5).toFixed(1)}" y1="${T}" y2="${H - B}" stroke="#8a7f76" stroke-dasharray="3 3"/><text x="${(X(corte - 0.5) - 3).toFixed(1)}" y="${T + 8}" text-anchor="end" font-size="8" fill="#7b7068">cambio de método INE</text>` : ''}
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
    ${pts.map((p) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${pts.length > 16 ? 2.6 : 3.4}" fill="${color}"><title>${p[0]}: ${fx(p[1], dec)}${unit}</title></circle>`).join('')}
    <text x="${(X(x1) - 2).toFixed(1)}" y="${(Y(ys[ys.length - 1]) - 7).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="${color}">${fx(ys[ys.length - 1], dec)}${unit}</text></svg>`;
}
function abrirVec(nuc, graf) {
  const D = vecData; if (!D) return;
  vecNuc = nuc || vecNuc; vecGraf = graf || vecGraf;
  const n = D.nucleos[vecNuc], M = D.municipio, P = D.provincia, ult = D.ultimo, s = n.serie;
  const ini = s[0], fin = s[s.length - 1], cambio = ini[1] ? (100 * (fin[1] - ini[1]) / ini[1]) : null;
  const e24 = n.edad2024, x25 = n.ext2025, hm = n.sexo;
  const ped = vecNuc !== 'Sepúlveda';
  const graficos = {
    nuc: ['Población ' + vecNuc, s, { corte: 2024 }],
    mun: ['Población del municipio', M.serie, { corte: 2024 }],
    ren: ['Renta neta media por persona (€)', M.renta_persona, { unit: ' €', color: '#2e7d5b' }],
    paro: ['Paro registrado (media anual de parados)', M.paro_medio, { color: '#b8741a', dec: 1 }],
    pib: ['PIB per cápita de la provincia (€)', P.pib_pc, { unit: ' €', color: '#2f5fb8' }],
  };
  const g = graficos[vecGraf];
  const pobMun = M.serie[M.serie.length - 1][1], parosUlt = M.paro_ultimo, p1664 = M.edad2024.r15_64;
  const tasaParo = 100 * parosUlt.n / (p1664 || 1);
  const ren = M.renta_persona, renF = ren[ren.length - 1], renI = ren[0];
  const meses = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  $('#vecbody').innerHTML = `<h4>Vecinos · padrón y economía</h4>
    <h2><select id="vecsel" aria-label="Pueblo">${Object.keys(D.nucleos).map((k) => `<option ${k === vecNuc ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></h2>
    <div class="vbig"><b>${fmt(fin[1])}</b><span>habitantes en ${fin[0]}${cambio === null ? '' : ` · <em class="${cambio < 0 ? 'down' : 'up'}">${cambio < 0 ? '▼' : '▲'} ${fx(Math.abs(cambio), 0)} % desde ${ini[0]} (${fmt(ini[1])})</em>`}</span></div>
    ${n.compartido ? `<p class="enota" style="margin:2px 0 6px">El INE no separa ${esc(vecNuc)} de <b>Duratón</b>: estas cifras son las de esa unidad poblacional.</p>` : ''}
    <div class="vtabs">${[['nuc', 'Este pueblo'], ['mun', 'Municipio'], ['ren', 'Renta'], ['paro', 'Paro'], ['pib', 'PIB']].map(([k, t]) => `<button data-g="${k}" class="${k === vecGraf ? 'on' : ''}">${t}</button>`).join('')}</div>
    <p class="vgt">${esc(g[0])} · ${g[1][0][0]}–${g[1][g[1].length - 1][0]}</p>${vecChart(g[1], g[2])}
    <div class="egrid vgrid">
      ${e24 ? `<div><b>${fmt(e24.m14)} <small>(${pct1(e24.m14, e24.tot)})</small></b><span>Menores de 15 años (2024)</span></div>
      <div><b>${fmt(e24.m65)} <small>(${pct1(e24.m65, e24.tot)})</small></b><span>Mayores de 64 años (2024)</span></div>` : ''}
      ${x25 ? `<div><b>${fmt(x25.ext)} <small>(${pct1(x25.ext, x25.tot)})</small></b><span>Extranjeros (2025)</span></div>` : ''}
      ${hm ? `<div><b>${fmt(hm.h)} / ${fmt(hm.m)}</b><span>Hombres / mujeres (${ult})</span></div>` : ''}
    </div>
    <h3 class="vh">Datos del municipio de Sepúlveda <small>(no existen por pueblo)</small></h3>
    <div class="egrid vgrid">
      <div><b>${fx(M.edad_media[M.edad_media.length - 1][1], 1)} años</b><span>Edad media (${M.edad_media[M.edad_media.length - 1][0]})</span></div>
      <div><b>${fmt(renF[1])} €</b><span>Renta neta media por persona (${renF[0]}) · ${renI[0]}: ${fmt(renI[1])} €</span></div>
      <div><b>${fmt(M.renta_hogar[M.renta_hogar.length - 1][1])} €</b><span>Renta neta media por hogar (${M.renta_hogar[M.renta_hogar.length - 1][0]})</span></div>
      <div><b>${parosUlt.n} parados</b><span>Paro registrado, ${meses[parosUlt.mes]} ${parosUlt.anio} · ≈ ${fx(tasaParo, 1)} % de la población de 15–64</span></div>
      <div><b>${fx(M.densidad, 1)} hab/km²</b><span>Densidad (${fmt(pobMun)} hab. en ${fx(M.km2, 0)} km²) · España ≈ 97</span></div>
      <div><b>${fmt(P.pib_pc[P.pib_pc.length - 1][1])} €</b><span>PIB por habitante de la provincia de Segovia (${P.pib_pc[P.pib_pc.length - 1][0]}) <i>no hay PIB municipal</i></span></div>
      <div><b>${fx(M.ext2025.ext / M.ext2025.tot * 100, 1)} %</b><span>Extranjeros en el municipio (${fmt(M.ext2025.ext)} de ${fmt(M.ext2025.tot)}, 2025)</span></div>
      <div><b>${fx(M.pct_65[M.pct_65.length - 1][1], 1)} % · ${fx(M.pct_m18[M.pct_m18.length - 1][1], 1)} %</b><span>Mayores de 64 · menores de 18 (${M.pct_65[M.pct_65.length - 1][0]})</span></div>
    </div>
    <p class="enota">${ped ? 'En los pueblos con pocos vecinos, un nacimiento o una baja cambia mucho los porcentajes. ' : ''}Población: INE, Nomenclátor del Padrón (a 1 de enero; desde 2024 el INE usa el Censo anual y hay un salto de método). Edad media, renta y Gini: INE, Atlas de renta de los hogares (solo municipal). Paro: SEPE, paro registrado (no es la tasa de paro de la EPA). PIB: INE, Contabilidad Regional, solo provincial. El INE agrupa por 0–14 años en 2024.</p>`;
  $('#vecmodal').hidden = false;
  $('#vecsel').onchange = (ev) => abrirVec(ev.target.value);
  document.querySelectorAll('#vecbody .vtabs button').forEach((b) => (b.onclick = () => abrirVec(null, b.dataset.g)));
}
const cerrarVec = () => { $('#vecmodal').hidden = true; };
$('#vecclose').onclick = cerrarVec;
$('#vecmodal').addEventListener('click', (ev) => { if (ev.target.id === 'vecmodal') cerrarVec(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarVec(); });
function vecEtiquetas(on) {
  document.body.classList.toggle('vecon', on);
  document.querySelectorAll('.pueblo').forEach((el) => {
    const nombre = el.querySelector('span') && el.querySelector('span').textContent, n = vecData && vecData.nucleos[nombre];
    if (n) el.dataset.pop = n.serie[n.serie.length - 1][1]; else delete el.dataset.pop;
  });
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest && ev.target.closest('.pueblo');
  if (!el || !$('#vec').checked || !vecData) return;
  const nombre = el.querySelector('span').textContent;
  if (vecData.nucleos[nombre]) { ev.stopPropagation(); ev.preventDefault(); abrirVec(nombre); }
}, true);
$('#vec').onchange = async (ev) => {
  if (ev.target.checked) {
    if (!vecData) vecData = await (await fetch('data/vecinos.json')).json();
    $('#names').checked = true; mostrarPueblos(); vecEtiquetas(true);
    document.getElementById('layers').hidden = true; document.getElementById('layersbtn').classList.remove('on');
    abrirVec('Sepúlveda', 'nuc');
  } else { vecEtiquetas(false); cerrarVec(); }
};

// ---------------------------------------------------------------- contador «sepulvedanos conectados» (Firebase Realtime Database, presencia anónima)
(async () => {
  const pill = $('#online'); if (!pill) return;
  const show = (n, j = 0) => { pill.hidden = !n; $('#onn').textContent = n; $('#onl').textContent = (n === 1 ? 'sepulvedano' : 'sepulvedanos') + (j ? ` · 🏁 ${j} en el rally` : ''); pill.title = j ? `${n} con la página abierta ahora; ${j} de ellos, jugando al rally` : ''; };
  if (new URLSearchParams(location.search).get('online') === 'demo') { show(3); return; }
  const cfg = window.FIREBASE_CONFIG; if (!cfg || !cfg.databaseURL) return;
  try {
    const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
    const { initializeApp } = await import(B + 'firebase-app.js');
    const { getDatabase, ref, push, set, onValue, onDisconnect } = await import(B + 'firebase-database.js');
    const db = getDatabase(initializeApp(cfg)), me = push(ref(db, 'online')), juego = $('#gamewrap'), local = ['localhost', '127.0.0.1'].includes(location.hostname) && !/[?&]contar\b/.test(location.search); // las pruebas en local no cuentan
    let unido = false; const marca = () => { if (unido) set(me, !juego || juego.hidden).catch(() => {}); }; // true: en el mapa; false: jugando al rally (juego/presencia.js)
    if (!local) { onValue(ref(db, '.info/connected'), (s) => { unido = !!s.val(); if (unido) { onDisconnect(me).remove(); marca(); } }); if (juego) new MutationObserver(marca).observe(juego, { attributes: true, attributeFilter: ['hidden'] }); }
    onValue(ref(db, 'online'), (s) => { let n = 0, j = 0; s.forEach((q) => { n++; if (q.val() === false) j++; }); show(local ? n : Math.max(1, n), j); });
  } catch (e) { console.warn('contador de conectados no disponible', e); }
})();

// ---------------------------------------------------------------- parcelas catastrales (Catastro INSPIRE CadastralParcels; pipeline/parcelas.py)
const PARC = { by: new Map(), list: [], ready: null, rus: null, park: null, afec: null, pech: null, pk: null };
const cargarParque = () => PARC.pk || (PARC.pk = Promise.all(['data/parque.json?v=20261203k', 'data/afecciones.json?v=20261204d', 'data/pech.json?v=20261204c']
  .map((u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then(([d, a, pe]) => { if (!d || !a || !pe) PARC.pk = null; PARC.afec = a; PARC.pech = pe; return (PARC.park = d); }));
const anillo = (f) => { // anillo exterior mayor de la parcela
  const g = f.geometry, rs = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((c) => c[0]);
  const A = (r) => Math.abs(r.reduce((t, a, i) => { const b = r[(i + 1) % r.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0));
  return rs.reduce((a, b) => (A(b) > A(a) ? b : a));
};
const cargarParcelas = () => PARC.ready || (PARC.ready = Promise.all([
  fetch('data/parcelas.geojson?v=20261203k').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
  fetch('data/rustico.json?v=20261203k').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  cargarParque(),
]).then(([d, rus]) => {
  PARC.rus = rus;
  d.features.forEach((f) => PARC.by.set(f.properties.rc, f)); PARC.list = d.features.map((f) => f.properties); return d;
}).catch((e) => { PARC.ready = null; throw e; }));

// ---- suelo rústico: qué admite según la categoría oficial (pipeline/rustico.py + NN.SS. 1998 y Plan Especial / Mod. 2014-01)
const RMIN = { banda50: 900, banda100: 1500, rural: 60000 };
const bandaDe = (du) => (du <= 50 ? 'banda50' : du <= 100 ? 'banda100' : 'rural');
const CATR = {
  n: { nom: 'protección natural', art: 'NN.SS. art. 5.3.2 (protección ecológica) y Reglamento de Urbanismo art. 64', si: 'Cultivos de huerta y arbóreos; usos científicos, culturales y recreativos para estudiar y disfrutar la naturaleza (campamentos y refugios solo en zonas adecuadas). Siempre con informe previo favorable de Naturaleza y Patrimonio.', no: 'La vivienda aislada no está admitida; el Reglamento de Castilla y León también la prohíbe.' },
  p: { nom: 'protección cultural', art: 'Plan Especial arts. 145-150, Modificación 2014-01 (anexo B.8) y Reglamento art. 64 bis', si: 'Con autorización: casetas, miradores o mesas interpretativas de uso cultural público (máx. 25 m²), rehabilitar construcciones tradicionales para su uso anterior o público, restaurar la muralla y adecuar sendas.', no: 'La ordenanza prohíbe todos los demás usos, incluida la vivienda nueva.' },
  i: { nom: 'protección de infraestructuras', art: 'NN.SS. art. 5.3.3.B (protección de carreteras) y Reglamento art. 63', si: 'En la franja de carreteras: solo arbolado y plantaciones. Otras infraestructuras tienen sus propias servidumbres.', no: 'No se permite edificar.' },
  b: { nom: 'entorno de un Bien de Interés Cultural', art: 'Ley 5/1999, disposición transitoria 3ª.1.g, y Reglamento art. 64 bis', si: 'Se aplica el régimen de protección cultural (entorno delimitado o, si no lo hay, franja de 50 m): usos sin construir y, con autorización e informe de Patrimonio, explotación agraria, rehabilitación y otros muy tasados. Confirma el alcance con Patrimonio.', no: 'La vivienda aislada está prohibida.' },
  e: { nom: 'protección especial (cementerio)', art: 'Plan Especial arts. 151-152', si: 'Enterramientos, restauración y obras en el cementerio.', no: 'No se permiten otros usos.' },
};
const COMUN_SI = 'Sin construir: usos agrícolas, ganaderos, forestales, culturales, deportivos, recreativos o turísticos. Construcciones de la explotación agraria o ganadera: licencia y permisos sectoriales. Con autorización de la Comunidad: rehabilitar o ampliar lo existente, usos de interés público, minería y vivienda solo si es necesaria para otro de estos usos.';
// devuelve el veredicto de una parcela rústica: tipo = no | vinc | urb | sin. En rústico nunca cabe una vivienda aislada «suelta» (Ley 5/1999 art. 23.2.e).
function analizaRustico(p, banda = bandaDe(p.du)) {
  const v = PARC.rus?.[p.rc], min = RMIN[banda];
  if (!v || v.slice(0, 6).reduce((t, x) => t + x, 0) + (v[7] || 0) < 50) return { tipo: 'sin', cats: [], c: 0, min, titulo: 'Rústico: categoría sin confirmar', txt: 'No tengo la categoría oficial de esta parcela. En rústico no cabe una vivienda aislada que no sea necesaria para otro uso; pide consulta urbanística.' };
  const [c, n, pc, inf, es, u, ch, bic = 0] = v, cats = [['n', n], ['p', pc], ['b', bic], ['i', inf], ['e', es]].filter((x) => x[1] >= 3).sort((a, b) => b[1] - a[1]);
  const nombres = cats.map(([k, x]) => `${Math.min(x, 100)} % ${CATR[k].nom}`).join(', '), r = { cats, c: Math.min(c, 100), ch, u, min, areaC: Math.round(p.a * Math.min(c, 100) / 100) };
  if (u >= 50) return { ...r, tipo: 'urb', titulo: 'Catastro y planeamiento no coinciden', txt: `El Catastro la da como rústica, pero la Junta sitúa el ${u} % en suelo urbano o urbanizable. No des nada por hecho sin consulta en el Ayuntamiento.` };
  if (c < 5) return { ...r, tipo: 'no', titulo: 'No se puede construir una vivienda nueva', txt: `Es suelo rústico y está protegido (${nombres || 'sin parte de rústico común'}). Solo caben los usos que se indican, nunca como derecho.` };
  return { ...r, tipo: 'vinc', titulo: 'No cabe una vivienda aislada «suelta»', txt: `En rústico solo puede autorizarse una vivienda que sea necesaria para otro uso admitido (por ejemplo, una explotación ganadera), y la autoriza la Comunidad, no el Ayuntamiento. Tener mucha superficie no basta.${c < 95 ? ` Además, eso solo valdría en el ${r.c} % (≈ ${fmt(r.areaC)} m²) de rústico común${nombres ? `; el resto: ${nombres}` : ''}.` : ''}` };
}
const veredictoHtml = (a) => `<div class="pver ${a.tipo === 'no' || a.tipo === 'vinc' ? 'no' : ''}"><b>${a.titulo}</b><span>${a.txt}</span></div>`;
const categoriasHtml = (a) => {
  const li = a.cats.map(([k, x]) => `<li><b>${Math.min(x, 100)} % ${CATR[k].nom}.</b> ${CATR[k].si} <b>${CATR[k].no}</b> <small>${CATR[k].art}${k === 'p' && a.ch < 3 ? ' · Está fuera del Conjunto Histórico: confirma en el Ayuntamiento qué ordenanza cultural le toca.' : ''}</small></li>`);
  if (a.c >= 5) li.push(`<li><b>${a.c} % rústico común.</b> ${COMUN_SI} <small>Ley 5/1999 art. 23 y Reglamento de Urbanismo arts. 56, 57 y 59</small></li>`);
  return li.length ? `<h5>Qué admite cada parte de la parcela</h5><ul class="rcats">${li.join('')}</ul>${a.cats.reduce((t, x) => t + x[1], a.c) > 102 ? '<p class="enota">Las protecciones se solapan, por eso suman más del 100 %. Donde se solapan manda la más restrictiva.</p>' : ''}` : '';
};
// ---- Plan Especial del Conjunto Histórico (2016): ordenanza de cada parcela (pipeline/pech.py: plano PO-04 y catálogo de la Normativa)
const PEORD = {
  I: { nom: 'Protección integral', art: 'arts. 107-115', t: 'Edificio o elemento de máximo valor. <b>No se admite la demolición</b> (salvo añadidos perturbadores) ni <b>añadir volúmenes</b>. Solo consolidación, restauración, liberación de añadidos, rehabilitación y mantenimiento. Excepción tasada para edificios en ruina.' },
  E: { nom: 'Protección estructural', art: 'arts. 116-117', t: 'Mismas reglas que la protección integral, con matices: <b>volúmenes nuevos solo con carácter excepcional</b> y justificado. Si el edificio no llega a la altura media de su tramo de calle, puede admitirse una planta más.' },
  A: { nom: 'Protección ambiental', art: 'arts. 118-119', t: 'Hay que <b>conservar los elementos que motivaron su catalogación</b> y el aspecto exterior (fachadas, cubiertas de teja curva, carpintería de madera). El interior puede renovarse si se justifica. Si no llega a la altura media de su tramo de calle, puede admitirse una planta más.' },
  R1: { nom: 'Renovación, grado 1', art: 'arts. 128-138', pl: 1, alt: 3, plt: '1', t: '<b>1 planta y 3 m a cornisa</b> como máximo (junto a El Salvador, no más que la altura existente). No se permite construir bajo rasante, salvo la bodega. Solo en la huella dibujada en el plano.' },
  R2: { nom: 'Renovación, grado 2', art: 'arts. 128-138 y 31', pl: 2, alt: 7, plt: '2 + bajo cubierta', t: '<b>7 m a cornisa: 2 plantas más bajo cubierta</b> vinculado a la planta inferior. Fondo máximo 12 m desde la alineación de la calle. Solo en la huella dibujada en el plano. Se permite construir bajo la rasante de la calle de acceso.' },
  LP: { nom: 'Espacio libre privado', art: 'arts. 139-140', t: '<b>No se puede edificar.</b> Se mantiene libre, vinculado a la edificación a la que sirve.' },
  LPP: { nom: 'Espacio libre privado protegido', art: 'arts. 141-142', t: '<b>No se puede edificar.</b> Hay que mantener la vegetación, los elementos de ornato y los cerramientos.' },
  LPU: { nom: 'Espacio libre público', art: 'art. 143', t: '<b>No se puede edificar.</b> Se ordena con proyecto específico; si hoy es privado, el Plan prevé obtenerlo por expropiación.' },
  MU: { nom: 'Muralla (protección integral)', art: 'arts. 107-115', t: 'Parte de la muralla: <b>no se admite la demolición ni añadir volúmenes</b>.' },
};
// resto de determinaciones (pipeline/pech_extra.py): fuera de ordenación, entornos BIC, muralla, arqueología (PO-06), alineaciones y fichas
const PEARQ = {
  AR: ['Reserva arqueológica', 'zona que se preserva intacta para el futuro: <b>no se puede intervenir</b>.', 'art. 158'],
  AI: ['Protección arqueológica integral', 'solo usos tradicionales del suelo y <b>sin movimientos de tierra</b>. Obras solo por fuerza mayor o interés general, con excavación en área abierta, estudio de incidencia y autorización.', 'art. 161'],
  B1: ['Protección arqueológica preventiva, nivel 1', 'toda obra que remueva el subsuelo exige <b>antes un estudio arqueológico</b> con sondeos (mínimo 2 × 2 m), el más intensivo; según lo que aparezca se puede obligar a conservar los restos, cambiar el proyecto o impedirlo.', 'arts. 159 y 162'],
  B2: ['Protección arqueológica preventiva, nivel 2', 'toda obra que remueva el subsuelo exige <b>antes un estudio arqueológico</b> con sondeos (mínimo 2 × 2 m), menos intensivo que en el nivel 1; según lo que aparezca se puede condicionar el proyecto.', 'arts. 159 y 162'],
  C: ['Sin cautelas arqueológicas', 'no se exige estudio previo; si aparece un resto casualmente hay que comunicarlo.', 'art. 60 Ley 12/2002'],
};
const PEENT = { SJ: 'las iglesias de los Santos Justo y Pastor y de El Salvador', VP: 'la iglesia de la Virgen de la Peña' };
const peFuera = (v) => v?.fo === 1 || v?.fo === 2;
const pechExtra = (v) => {
  const li = [];
  if (peFuera(v)) li.push(`<li class="grave"><b>⛔ Fuera de ordenación expresa${v.fo === 2 ? ' (pasa a espacio libre público: expropiación)' : ''}.</b> No puede autorizarse ninguna obra, salvo las que ejecuten el Plan y, mientras tanto, las reparaciones imprescindibles de seguridad y salubridad (excepcionalmente, consolidación parcial). <small>Art. 27, definición 20 de la Normativa y lista de la Memoria</small></li>`);
  if (v.fo === 3) li.push('<li class="grave"><b>⚠️ Rayada como «fuera de ordenación» en el plano PO-03, pero no figura en la lista de la Memoria.</b> Confírmalo en el Ayuntamiento antes de nada. <small>Art. 27</small></li>');
  v.ent?.forEach((e) => li.push(`<li><b>Entorno de protección de un Bien de Interés Cultural:</b> ${PEENT[e]}. El volumen, la tipología, la forma y el color de la obra no pueden alterar el carácter de la zona ni perturbar la contemplación del monumento, y la <b>Comisión Territorial de Patrimonio debe autorizarla antes de la licencia</b>. <small>Arts. 126-127 · plano PO-05</small></li>`));
  if (v.mur) li.push('<li><b>Zona de protección de la muralla</b> (toda la parcela o parte). Hay que tener en cuenta el Plan Director de la muralla y no producir empujes ni vertidos de agua sobre ella. <small>Plano PO-05</small></li>');
  v.arq?.forEach((a, n) => li.push(`<li><b>${PEARQ[a][0]}${v.arq.length > 1 ? (n ? ' (otra parte)' : ' (la mayor parte)') : ''}:</b> ${PEARQ[a][1]} <small>${PEARQ[a][2]} · plano PO-06</small></li>`));
  if (v.al?.includes('azul')) li.push('<li><b>Alineación con altura máxima de 3 m</b> sobre la rasante de la calle en algún frente de la parcela. <small>Plano PO-03</small></li>');
  if (v.al?.includes('cian')) li.push('<li><b>Edificio protegido en el que el plano modifica la altura</b> en algún frente. Consulta el alcance en el Ayuntamiento. <small>Plano PO-03</small></li>');
  return li.length ? `<p class="enota"><b>Además, en esta parcela:</b></p><ul class="rcats">${li.join('')}</ul>` : '';
};
// usos en el casco: capítulo V de la Normativa del Plan Especial y cláusula de uso de cada nivel de protección
const peUsosHtml = (pe) => {
  const k = pe.partes.map(([c]) => c), li = [];
  if (!k.some((c) => ['I', 'E', 'A', 'R1', 'R2'].includes(c))) return '';
  if (k.includes('I')) li.push('<li><b>En lo protegido integralmente:</b> el uso será en lo posible el original o uno próximo, compatible con los espacios existentes; se procurará que sea público y no se permite privatizar lo que hoy es público. <small>art. 113</small></li>');
  if (k.includes('E')) li.push('<li><b>En lo protegido estructuralmente:</b> se procurará que el uso coincida en carácter con el original; en todo caso, compatible con los espacios existentes. <small>art. 117</small></li>');
  if (k.includes('A')) li.push('<li><b>En lo protegido ambientalmente:</b> el uso es el que corresponda a la estructura urbana, aunque no sea el original. <small>art. 119</small></li>');
  li.push('<li><b>Usos que contempla el Plan en suelo urbano:</b> residencial, garaje-aparcamiento, equipamiento (administrativo, asistencial, comercial en planta baja, cultural, deportivo, escolar, hotelero, religioso, espectáculos y salas de reunión), hostelería, industria compatible con la vivienda (hasta 350 m², 15 CV y 25 dB, o artesanal) y almacén. <small>arts. 64, 83-100 y 138</small></li>');
  li.push('<li><b>En un edificio de vivienda solo se toleran además</b> (sin pasar de 30 dB en las viviendas): garaje; trasteros bajo cubierta o en sótano; hotel o pensión de hasta 6 habitaciones o 12 camas; comercio y oficinas en plantas baja y primera, con acceso propio; despachos profesionales en cualquier planta; pequeña industria en planta baja y almacén en planta baja o sótano, con acceso propio; academias (15 alumnos) o bibliotecas en planta baja; y usos asistenciales o sanitarios en planta baja (en pisos, solo consultas particulares). <small>art. 68</small></li>');
  li.push('<li><b>Condiciones:</b> sótanos y semisótanos no pueden ser vivienda, y todo edificio de viviendas debe prever una plaza de aparcamiento por vivienda, salvo que se justifique que el edificio o la calle no lo permiten. <small>arts. 67 y 82</small></li>');
  return `<h5>Usos en el casco (Plan Especial)</h5><ul class="rcats">${li.join('')}</ul><p class="enota">El Plan remite la calificación de usos de cada parcela a sus planos (art. 65), pero entre los seis planos de ordenación publicados no hay ninguno de usos: confírmalo en el Ayuntamiento.</p>`;
};
// lo que anota cada ficha de edificio del catálogo (Anexo 4)
const peFichaHtml = (fi) => !fi.d?.length ? `<p class="enota">Tiene <b>ficha de edificio</b> en el catálogo (Anexo 4, pág. ${fi.p} del PDF).</p>` : fi.d.map((d, n) => {
  const li = [];
  if (d.ob) li.push(`<li><b>Observaciones: ${esc(d.ob)}</b></li>`);
  if (d.vpa) li.push(`<li><b>Añadidos que la ficha señala como perturbadores:</b> ${esc(d.vpa.toLowerCase())}.</li>`);
  const datos = [d.gi && `grado de interés: ${d.gi === 'BIC' ? 'BIC' : d.gi.toLowerCase()}`, d.al && `${d.al} ${d.al > 1 ? 'alturas' : 'altura'}`, d.ep, d.us && `uso anotado: ${d.us}`, d.el && `elemento singular: ${d.el.toLowerCase()}`].filter(Boolean);
  if (datos.length) li.push(`<li>${esc(datos.join(' · '))}.</li>`);
  if (!d.ob && !d.vpa) li.push('<li>No anota condiciones particulares.</li>');
  return `<p class="enota"><b>Ficha del catálogo${fi.d.length > 1 ? ` (${n + 1} de ${fi.d.length})` : ''}</b> · Anexo 4, pág. ${d.p} del PDF</p><ul class="rcats">${li.join('')}</ul>`;
}).join('');
const pechInfo = (rc) => {
  const v = PARC.pech?.[rc]; if (!v) return null;
  const partes = Object.entries(v.f).filter(([k, x]) => x >= 8 && PEORD[k]);
  if (v.l && !partes.some(([k]) => k === v.l)) partes.unshift([v.l, v.f[v.l] || 0]);
  if (!partes.length) return null;
  partes.sort((a, b) => b[1] - a[1]);
  const main = v.l || (partes.find(([k, x]) => x >= 20 && !k.startsWith('LP')) || partes[0])[0];
  partes.sort((a, b) => (b[0] === main) - (a[0] === main));
  const ficha = v.fi?.c && v.fi.c !== main && !((v.f[v.fi.c] || 0) >= 15) ? v.fi.c : null;
  return { v, partes, main, ficha, dudosa: !!v.d || !!ficha || v.fo === 3 || partes.filter(([k, x]) => x >= 20 && !k.startsWith('LP')).length > 1 };
};
const pechHtml = (rc) => {
  const v = PARC.pech?.[rc]; if (!v) return '';
  const i = pechInfo(rc), extra = pechExtra(v); if (!i && !extra) return '';
  const li = i ? i.partes.map(([k, x]) => `<li><b>${PEORD[k].nom}${x >= 8 ? ` · ≈ ${Math.min(x, 100)} % de la parcela` : ''}.</b> ${PEORD[k].t}${v.a?.[k] ? ` <b>Huella en el plano: ≈ ${fmt(v.a[k])} m².</b>` : ''} <small>${PEORD[k].art}</small></li>`) : [];
  const lista = v.l ? `<p class="enota">${v.d ? `⚠️ El <b>catálogo escrito</b> de la Normativa la incluye en ${PEORD[v.l].nom.toLowerCase()}, pero el plano la colorea de otra forma. En caso de contradicción manda la Normativa (art. 3): <b>confírmalo en el Ayuntamiento</b>.` : `Figura además en el catálogo escrito como ${PEORD[v.l].nom.toLowerCase()}.`}</p>` : '';
  const ficha = v.fi ? `${peFichaHtml(v.fi)}<p class="enota">${i?.ficha ? `⚠️ La ficha la marca como ${PEORD[i.ficha].nom.toLowerCase()}, distinto de lo anterior: <b>confírmalo</b>. ` : ''}Las fichas vienen de una revisión previa (emitidas en 2014); si contradicen a la Normativa, manda esta.</p>` : '';
  return `<div class="pver pech"><b>Plan Especial del Conjunto Histórico (2016)</b>${li.length ? `<ul class="rcats">${li.join('')}</ul>` : '<p class="enota">No he leído en el plano una ordenanza para esta parcela.</p>'}${lista}${ficha}${extra}<p class="enota">En el casco, además: demoler requiere autorización de la Comisión Territorial de Patrimonio (art. 28), se mantiene el parcelario (art. 18) y las obras pueden exigir estudio detallado (art. 106)${v.arq ? '' : ' e intervención arqueológica (Título 6)'}.</p><p class="enota">Lectura automática de los planos del Plan (PO-03 a PO-06), encajados sobre el Catastro: porcentajes, huellas y límites son aproximados. Orientativo.</p></div>`;
};
const fichaAfec = (rc) => (window.__riesgoHtml?.(rc) || '') + pechHtml(rc) + parqueHtml(rc);
// aviso del Parque Natural de las Hoces del Río Duratón (Ley 5/1989); datos: pipeline/parque.py -> [% en el Parque, % en la franja de 400 m]
const parqueHtml = (rc) => soloParqueHtml(rc) + afecHtml(rc);
const soloParqueHtml = (rc) => {
  const v = PARC.park?.[rc]; if (!v) return '';
  const [pq, fr] = v, p = PARC.by.get(rc), urb = p ? !p.properties.r : !/^40227A/.test(rc);
  const li = ['<li><b>Casi todo necesita autorización.</b> Salvo los usos agrícolas y ganaderos tradicionales compatibles, cualquier actuación requiere permiso de la Consejería de Medio Ambiente, con informe previo de la Junta Rectora; puede exigir estudio de impacto ambiental. En todo el Parque se prohíben el fuego fuera de los lugares señalados, la acampada libre y los vertidos. <small>Art. 3.2 y 3.3</small></li>'];
  if (fr >= 3) li.push(`<li><b>${fr >= 95 ? 'Está' : `Un ${fr} % está`} en la franja de 400 m del río (especial protección).</b> Se prohíben los movimientos de tierras o extracciones que modifiquen el terreno, los anuncios y vallas publicitarias, la caza y los barcos a motor. También los tendidos aéreos, los caminos nuevos y lo que rompa el paisaje, salvo que sean necesarios para gestionar el Parque y se aprueben. <small>Arts. 2.2, 3.1 y 3.4 · Franja calculada desde el eje del cauce: es aproximada</small></li>`);
  li.push('<li><b>Si se vende, la Junta tiene preferencia.</b> Tanteo (3 meses) y retracto (1 año) en las transmisiones onerosas de terrenos del interior del Parque. Hay que notificárselo: sin eso no se inscribe en el Registro de la Propiedad. <small>Art. 7.3</small></li>');
  return `<div class="pver parq"><b>${pq >= 95 ? 'Dentro del' : `Un ${pq} % está dentro del`} Parque Natural de las Hoces del Río Duratón</b><ul class="rcats">${li.join('')}</ul>${urb || pq < 95 ? `<p class="enota">${urb ? 'El Catastro la da como urbana. ' : ''}Confirma con la Junta o el Ayuntamiento por dónde pasa exactamente el límite y si estas reglas afectan a tu parcela.</p>` : ''}<p class="enota"><a target="_blank" rel="noopener" href="https://www.boe.es/buscar/act.php?id=BOE-A-1989-17980">Ley 5/1989 (BOE) ↗</a> · Límite según la Junta. El nuevo plan de ordenación del Parque (PORN) no está aprobado.</p></div>`;
};
// otras afecciones del suelo (pipeline/afecciones.py): vías pecuarias, montes de utilidad pública, Red Natura 2000 y cauces
// la capa de vías pecuarias se enciende sola cuando sale su aviso, y se apaga en la siguiente parcela sin él si la encendimos nosotros
let viasAuto = false;
const capaVias = (hay) => setTimeout(() => {
  const cb = document.getElementById('af-vp'); if (!cb) return;
  if (hay ? cb.checked : !(viasAuto && cb.checked)) { if (!hay) viasAuto = false; return; }
  viasAuto = hay; cb.checked = hay; cb.dispatchEvent(new Event('change'));
}, 0);
const afecHtml = (rc) => {
  const a = PARC.afec?.[rc]; capaVias(!!a?.v); if (!a) return '';
  const p = PARC.by.get(rc), urb = p ? !p.properties.r : !/^\d{5}[A-Z]\d/.test(rc), caja = (cl, tit, li) => `<div class="pver ${cl}"><b>${tit}</b><ul class="rcats">${li}</ul></div>`;
  const boe = (id, t) => `<a target="_blank" rel="noopener" href="https://www.boe.es/buscar/act.php?id=${id}">${t} ↗</a>`;
  let h = '';
  if (a.m) h += caja('afm', 'Monte de utilidad pública', a.m.map(([n, nom, tit, pc]) => `<li><b>${pc >= 95 ? 'Está dentro del' : `Un ${pc} % está en el`} monte n.º ${esc(n)} «${esc(nom)}»</b> (${esc(tit)}).</li>`).join('') +
    `<li>Es dominio público forestal: no se puede apropiar ni prescribe, y cualquier ocupación o uso privativo necesita concesión o autorización. Si una parcela privada aparece aquí, comprueba los límites en el deslinde. <small>${boe('BOE-A-2003-21339', 'Ley 43/2003 de Montes')} y Ley 3/2009 de Montes de Castilla y León</small></li>`);
  if (a.v) h += caja('afv', a.v.some((x) => x[3]) ? 'La cruza o la toca una vía pecuaria' : 'Tiene una vía pecuaria muy cerca', a.v.map(([n, cat, w, d, m]) => `<li><b>${esc(n)}</b> (${esc(cat.toLowerCase())}, ${String(w).replace('.', ',')} m de ancho): ${d ? 'su franja pisa la parcela' : `a unos ${m} m`}.</li>`).join('') +
    (a.v.some((x) => x[3] || !x[4]) ? '' : '<li><b>Según el mapa, la parcela no la pisa: este aviso, por sí solo, no impide construir en ella.</b> Conviene confirmar el límite antes de proyectar junto a ese lado.</li>') +
    `<li>El terreno de la propia vía es dominio público: sobre él no se puede edificar, cerrar ni ocupar sin autorización. La franja dibujada es orientativa; el límite real lo fija el deslinde.${urb ? ' En suelo urbano hay tramos desafectados o desviados que pueden seguir apareciendo.' : ''} <small>${boe('BOE-A-1995-7241', 'Ley 3/1995 de Vías Pecuarias')}</small></li>`);
  if (a.n) {
    const g = new Map(); a.n.forEach(([t, n, c, pc]) => { const x = g.get(n) || { t: [], pc: 0 }; x.t.push(`${t} ${c}`); x.pc = Math.max(x.pc, pc); g.set(n, x); });
    h += caja('afn', 'Red Natura 2000', [...g].map(([n, x]) => `<li><b>${x.pc >= 95 ? 'Está dentro de' : `Un ${x.pc} % está en`} «${esc(n)}»</b> (${esc(x.t.join(' · '))}).</li>`).join('') +
      `<li>Un plan o proyecto que pueda afectar apreciablemente al espacio necesita antes una evaluación de sus repercusiones. No prohíbe construir por sí sola, pero puede condicionarlo o impedirlo. <small>${boe('BOE-A-2007-21490', 'Ley 42/2007')}, art. 46</small></li>`);
  }
  if (a.c) { const [n, d] = a.c; h += caja('afc', 'Cerca de un cauce', `<li><b>${esc(n)}</b>: ${d < 1 ? 'su eje toca la parcela' : `su eje pasa a unos ${d} m`}.</li><li>En los 100 m desde cada orilla (zona de policía), construir o mover tierras requiere autorización de la Confederación Hidrográfica del Duero; los 5 m junto a la orilla son zona de servidumbre y deben quedar libres. La distancia está medida al eje: confirma dónde está la orilla. <small>${boe('BOE-A-2001-14276', 'Ley de Aguas')}, art. 6</small></li><li>No hay zonas inundables en el mapa oficial de esta zona, pero <b>eso no significa que no haya riesgo</b>.</li>`); }
  if (a.r) { // distancias al EJE: 22 m ≈ línea de edificación (18 m desde la calzada); hasta 40 m puede haber zona de afección
    const cerca = a.r[0][2] <= 22, quien = { 'Comunidad Autónoma': 'Junta de Castilla y León', 'Diputación Provincial': 'Diputación de Segovia', 'Administración General del Estado': 'Estado' };
    const li = a.r.map(([n, t, d]) => `<li><b>${esc(n)}</b> (${esc(quien[t] || t)}): ${d < 1 ? 'en el mapa, su eje toca la parcela' : `su eje pasa a unos ${d} m`}.</li>`);
    li.push(cerca ? '<li><b>Parte de la parcela puede quedar dentro de la línea límite de edificación</b> (18 m desde el borde de la calzada): entre esa línea y la carretera no se puede construir, reconstruir ni ampliar, salvo lo imprescindible para conservar lo existente. <small>art. 26</small></li>'
      : '<li>Queda probablemente fuera de la línea límite de edificación (18 m desde el borde de la calzada), pero cerca de ella. <small>art. 26</small></li>');
    li.push(urb ? '<li><b>En travesías y tramos urbanos cambia:</b> el planeamiento puede fijar una línea de edificación menor, y fuera del dominio público las licencias las da el Ayuntamiento. En el pueblo, pregúntalo allí antes de dar nada por prohibido. <small>arts. 26.4 y 36</small></li>'
      : '<li>Fuera de poblado, hasta 30 m desde el borde de la explanación (zona de afección) cualquier obra, cambio de uso, plantación o tala necesita autorización del titular de la carretera, y en los primeros 8 m (servidumbre) no se permiten obras. <small>arts. 24 y 25</small></li>');
    li.push(`<li>Distancia aproximada, medida al eje en un mapa 1:25.000; la ley mide desde el borde. <small>${boe('BOE-A-2009-809', 'Ley 10/2008 de Carreteras de Castilla y León')}</small></li>`);
    h += caja('afr', cerca ? 'Pegada a una carretera' : 'Cerca de una carretera', li.join(''));
  }
  return `${h}<p class="enota">Cruce automático con capas de la Junta de Castilla y León (descargadas el 03 y el 04/12/2026). Orientativo: no sustituye una consulta al organismo competente.</p>`;
};
const buscarParcela = (q) => { // por referencia catastral o «polígono N parcela M»
  const t = norm(q.trim()), rc = t.replace(/\s/g, '').toUpperCase();
  if (rc.length >= 14 && PARC.by.has(rc.slice(0, 14))) return [PARC.by.get(rc.slice(0, 14)).properties];
  const m = /^(?:pol(?:igono|\.)?\s*)(\d+)\D+?(\d+)$/.exec(t);
  return m ? PARC.list.filter((p) => p.r && p.pg === +m[1] && p.pc === +m[2]) : [];
};

// ---------------------------------------------------------------- simulador urbanístico (NN.SS. de Sepúlveda, 1998)
(() => {
  let U = null, existente = null, parc = {}, dirty = {}, st = null, side = -1, last = null, curSim = null;
  const load = async () => U || (U = await (await fetch('data/urbanismo.json?v=20261204f')).json());
  const m2 = (n) => `${fmt(Math.round(n))} m²`;
  const cell = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const zonaPorCalle = (e) => {
    if (U.sector_parcelas?.[e.rc]) return null;
    if (U.parcelas?.[e.rc]) return [U.parcelas[e.rc], 'p']; // leída en los planos de las Normas
    const c = norm(e.c || '');
    for (const [k, z, cf] of U.calles) if (c.includes(k)) return [z, cf];
    if (U.barrios[e.b]) return U.barrios[e.b];
    return null;
  };
  const buscar = (q) => {
    q = q.trim(); if (!q) return null;
    const rc = index.find((x) => x.rc.toLowerCase() === q.toLowerCase().slice(0, 14));
    if (rc && q.length >= 14) return rc;
    const pa = buscarParcela(q)[0]; if (pa) return index.find((x) => x.rc === pa.rc) || pa;
    const nq = norm(q), hit = index.filter((x) => norm(x.c).includes(nq) || norm(x.d).includes(nq));
    if (!hit.length) return null;
    const cnt = {}; hit.forEach((x) => (cnt[x.c] = (cnt[x.c] || 0) + 1));
    const calle = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    return hit.find((x) => x.c === calle);
  };
  const opciones = () => `<option value="auto">Detectar automáticamente</option>
    <optgroup label="Casco urbano de Sepúlveda">${Object.values(U.zonas).map((z) => `<option value="z:${z.id}">${esc(z.id)} · ${esc(z.nombre)}</option>`).join('')}</optgroup>
    <optgroup label="Pedanías (Título 12)"><option value="ped">Núcleo urbano de pedanía</option></optgroup>
    <optgroup label="Suelo rústico (no urbanizable)">${Object.entries(U.rustico).map(([k, r]) => `<option value="r:${k}">${esc(r.nombre.replace('Suelo no urbanizable: ', ''))}</option>`).join('')}</optgroup>`;
  // parcela catastral en directo (WFS INSPIRE del Catastro): superficie y geometría; fachada estimada = lado corto del rectángulo mínimo
  const medir = (pts) => {
    const la0 = pts[0][0], lo0 = pts[0][1], kx = 111320 * Math.cos(la0 * Math.PI / 180), ky = 110540;
    const R = pts.map(([la, lo]) => [(lo - lo0) * kx, (la - la0) * ky]), P = [...R].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...P].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const H = lo.slice(0, -1).concat(up.slice(0, -1)); let best = null;
    for (let i = 0; i < H.length; i++) {
      const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      for (const p of H) { const x = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy, y = -(p[0] - a[0]) * uy + (p[1] - a[1]) * ux; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
      const w = mxx - mnx, h = mxy - mny;
      if (!best || w * h < best.a) best = { a: w * h, w: Math.min(w, h), h: Math.max(w, h), fr: { la0, lo0, kx, ky, u: [ux, uy], v: [-uy, ux], O: [a[0] + mnx * ux - mny * uy, a[1] + mnx * uy + mny * ux], w1: w, w2: h }, ring: R };
    }
    return best;
  };
  // marco de la parcela: X a lo largo de la fachada, Y hacia el fondo (k = lado de fachada 0..3)
  const toF = (p, fr, k) => { const dx = p[0] - fr.O[0], dy = p[1] - fr.O[1], a = dx * fr.u[0] + dy * fr.u[1], b = dx * fr.v[0] + dy * fr.v[1]; let [X, Y] = k < 2 ? [a, b] : [b, a]; if (k % 2) Y = (k < 2 ? fr.w2 : fr.w1) - Y; return [X, Y]; };
  const fromF = ([X, Y], fr, k) => { if (k % 2) Y = (k < 2 ? fr.w2 : fr.w1) - Y; const [a, b] = k < 2 ? [X, Y] : [Y, X]; return [fr.lo0 + (fr.O[0] + a * fr.u[0] + b * fr.v[0]) / fr.kx, fr.la0 + (fr.O[1] + a * fr.u[1] + b * fr.v[1]) / fr.ky]; };
  const clip = (poly, x0, x1, y0, y1) => {
    const run = (pl, ins, cut) => { const o = []; for (let i = 0; i < pl.length; i++) { const A = pl[i], B = pl[(i + 1) % pl.length], ia = ins(A), ib = ins(B); if (ia && ib) o.push(B); else if (ia) o.push(cut(A, B)); else if (ib) { o.push(cut(A, B)); o.push(B); } } return o; };
    const vx = (c) => (A, B) => [c, A[1] + (B[1] - A[1]) * (c - A[0]) / (B[0] - A[0])], hy = (c) => (A, B) => [A[0] + (B[0] - A[0]) * (c - A[1]) / (B[1] - A[1]), c];
    let p = poly; if (p.length) p = run(p, (q) => q[0] >= x0, vx(x0)); if (p.length) p = run(p, (q) => q[0] <= x1, vx(x1)); if (p.length) p = run(p, (q) => q[1] >= y0, hy(y0)); if (p.length) p = run(p, (q) => q[1] <= y1, hy(y1)); return p;
  };
  const areaP = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  async function parcela(rc) {
    if (parc[rc] !== undefined) return parc[rc];
    const loc = PARC.by.get(rc);
    if (loc) { const m = medir(anillo(loc).map(([lo, la]) => [la, lo])); if (m) return (parc[rc] = { area: loc.properties.a, frente: m.w, fondo: m.h, fr: m.fr, ring: m.ring }); }
    try {
      const r = await fetch(`https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx?service=wfs&version=2&request=getfeature&STOREDQUERY_ID=GetParcel&refcat=${rc}&srsname=EPSG::4258`);
      const x = new DOMParser().parseFromString(await r.text(), 'text/xml');
      const area = parseFloat(x.getElementsByTagNameNS('*', 'areaValue')[0]?.textContent), pl = x.getElementsByTagNameNS('*', 'posList')[0]?.textContent.trim().split(/\s+/).map(Number);
      if (!area || !pl || pl.length < 6) return (parc[rc] = null);
      const pts = []; for (let i = 0; i + 1 < pl.length; i += 2) pts.push([pl[i], pl[i + 1]]);
      const m = medir(pts); return (parc[rc] = { area, frente: m ? m.w : 0, fondo: m ? m.h : 0, fr: m?.fr, ring: m?.ring });
    } catch (e) { return (parc[rc] = null); }
  }
  async function autoParcela() {
    const q = $('#urbq')?.value.trim(); if (!q) return;
    const e = buscar(q); if (!e || !(q.length >= 14 || buscarParcela(q).length)) return;
    if ($('#urbpar') && parc[e.rc] === undefined) { $('#urbpar').className = 'n load'; $('#urbpar').innerHTML = '<span class="uspin"></span><span>Descargando los datos de la parcela del <b>Catastro</b>…<i class="ubar"></i></span>'; }
    const p = await parcela(e.rc), nota = $('#urbpar'); if (!nota || $('#urbq').value.trim() !== q) return;
    if (!p) { nota.className = 'n'; nota.textContent = 'No he podido leer la parcela del Catastro: escribe tú la superficie y la fachada.'; return; }
    if (!dirty.s) $('#urbs').value = Math.round(p.area);
    if (!dirty.f && p.frente) $('#urbf').value = Math.round(p.frente * 10) / 10;
    nota.className = ''; nota.textContent = `📐 Catastro: parcela de ${fmt(Math.round(p.area))} m²${p.frente ? ` · fachada estimada ≈ ${String(Math.round(p.frente * 10) / 10).replace('.', ',')} m (ancho de la parcela; corrígela si no es la que da a la calle)` : ''}.`;
    calc();
  }
  const zonaCercana = (e) => { // parcela sin edificio: zona del edificio con zona más cercano (hasta 90 m)
    let b = null, bd = 90; index.forEach((o) => { const r = ZR[o.rc]; if (!r || r.z === 'ped') return; const d = Math.hypot((o.lo - e.lo) * 83000, (o.la - e.la) * 111000); if (d < bd) { bd = d; b = r; } });
    return b ? b.z : null;
  };
  // modo «Zonas (NN.SS.)»: colorea los edificios por la zona deducida y permite elegir una pinchando
  const ZR = {}; // rc -> { z: id de zona | 'ped', c: 'd' directa | 'v' por vecindad }
  const grupoDe = (e) => { const r = ZR[e.rc]; return r ? (r.z === 'ped' ? 'ped' : r.z.split('-')[0]) : ''; };
  const aclarar = (hex, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * t).toString(16).padStart(2, '0')).join('');
  async function zonasListas() {
    await load(); if (ZONAEXPR) return;
    index.forEach((e) => { if (e.n !== 'Sepúlveda') ZR[e.rc] = { z: 'ped', c: 'd' }; else { const r = zonaPorCalle(e); if (r) ZR[e.rc] = { z: r[0], c: 'd' }; } });
    // las que no tienen zona por calle heredan la del edificio con zona más cercano (hasta 90 m)
    const con = index.filter((e) => ZR[e.rc] && ZR[e.rc].z !== 'ped'), kx = 83000, ky = 111000;
    index.filter((e) => e.n === 'Sepúlveda' && !ZR[e.rc] && !U.sector_parcelas?.[e.rc]).forEach((e) => {
      let b = null, bd = 90; con.forEach((o) => { const d = Math.hypot((o.lo - e.lo) * kx, (o.la - e.la) * ky); if (d < bd) { bd = d; b = o; } });
      if (b) ZR[e.rc] = { z: ZR[b.rc].z, c: 'v' };
    });
    const col = Object.fromEntries(ZCATS.map(([, c], i) => [ZG[i], c])), por = {};
    index.forEach((e) => { const r = ZR[e.rc]; if (!r) return; const g = grupoDe(e), c = r.c === 'v' ? aclarar(col[g], 0.55) : col[g]; (por[c] = por[c] || []).push(e.rc); });
    const ex = ['match', ['get', 'rc']];
    Object.entries(por).forEach(([c, l]) => ex.push([...new Set(l)], c));
    ex.push('#bbbbbb'); ZONAEXPR = ex;
  }
  const bar = document.createElement('div'); bar.id = 'pickbar'; bar.hidden = true;
  bar.innerHTML = '<span>Pincha un edificio <b>coloreado</b> para copiar su zona</span><button id="pickno">Cancelar</button>';
  document.body.appendChild(bar);
  let modoPrevio = null; // modo de colores que había antes de activar «Zonas» desde el simulador
  const restaurarModo = () => { if (modoPrevio !== null) { const m = modoPrevio; modoPrevio = null; setMode(m); } };
  const finPick = () => { window.__urbPick = null; bar.hidden = true; restaurarModo(); if (map.getLayer('bld-sel')) map.setFilter('bld-sel', ['==', ['get', 'rc'], selectedRc || '']); };
  window.__urbPick = null;
  $('#pickno').onclick = () => { finPick(); volver(null); };
  const guardar = () => { st = { q: $('#urbq').value, s: $('#urbs').value, f: $('#urbf').value, d: { ...dirty }, par: $('#urbpar').textContent, ex: existente, side, z: $('#urbz').value }; };
  async function elegirEnMapa() {
    guardar();
    await zonasListas(); $('#urbmodal').hidden = true; if (mode !== 'zona') { modoPrevio = mode; setMode('zona'); } bar.hidden = false;
    const e0 = buscar(st.q), zp = e0 && ZR[e0.rc];
    bar.querySelector('span').innerHTML = (e0 ? `Vuelve a <b>pinchar en tu inmueble</b> (resaltado en azul) o en un vecino para fijar la zona.${zp && zp.z !== 'ped' ? ` Por mi cuenta, la zona probable es <b>${esc(zp.z)}</b>.` : ' No he podido deducir la zona por mi cuenta.'}` : 'Pincha un edificio <b>coloreado</b> para copiar su zona') + ' <small style="opacity:.7">(tono claro = por vecindad; gris = sin zona)</small>';
    if (e0) { if (map.getLayer('bld-sel')) map.setFilter('bld-sel', ['==', ['get', 'rc'], e0.rc]); map.flyTo({ center: [e0.lo, e0.la], zoom: 17.2, pitch: 50, duration: 1200 }); }
    window.__urbPick = (rc) => {
      const r = ZR[rc];
      if (!r) { bar.querySelector('span').innerHTML = 'Ese edificio no tiene zona deducida (<b>gris</b>). Prueba con uno coloreado'; return; }
      finPick(); volver(r.z === 'ped' ? 'ped' : 'z:' + r.z);
    };
  }
  async function volver(zona) {
    await abrir(null, st?.ex, true);
    if (zona) { $('#urbz').value = zona; } else if (st?.z) $('#urbz').value = st.z;
    calc();
  }
  // ---- capa «Riesgo construcción»: índice orientativo propio (1 = más fácil … 4 = muy difícil; 'no' = no se puede)
  const RNIV = [['f', 'Más fácil', '#1a9850'], ['c', 'Fácil, con condiciones', '#91cf60'], ['m', 'Condicionada', '#fee08b'], ['d', 'Difícil', '#fdae61'], ['md', 'Muy difícil', '#f4693a'], ['no', 'No se puede construir', '#b5001f'], ['sd', 'Sin datos suficientes', '#bdbdbd']];
  const RZONA = { 'AX-1': 4, 'SM-1': 4, 'AE-1': 3.2, 'CB-4': 3.2, 'CB-3': 2.6, 'CB-6': 2.4, 'CB-5': 2.2, 'BS-3': 1.7, 'BH': 1.3 };
  function riesgo(p) {
    const rc = p.rc, m = []; let base = null, extra = 0, no = false;
    const veto = (t) => { no = true; m.unshift(t); }, suma = (n, t) => { extra += n; m.push(t); };
    if (p.r) {
      const x = analizaRustico(p);
      if (x.tipo === 'no') veto('Suelo rústico protegido: no cabe una vivienda nueva');
      else if (x.tipo === 'vinc') { base = 4; m.push('Suelo rústico: vivienda solo si es necesaria para otro uso, con autorización de la Comunidad'); }
      else return { k: 'sd', m: [x.titulo] };
    } else {
      const v = PARC.pech?.[rc], pe = v ? pechInfo(rc) : null, a0 = v?.arq?.[0];
      if (v) {
        if (peFuera(v)) veto('Fuera de ordenación expresa (Plan Especial)');
        if (a0 === 'AR' || a0 === 'AI') veto(`${PEARQ[a0][0]}: sin obra nueva`);
        if (a0 === 'B1') suma(0.7, 'Estudio arqueológico previo (nivel 1)');
        if (a0 === 'B2') suma(0.4, 'Estudio arqueológico previo (nivel 2)');
        if (v.fo === 3) suma(1.5, 'Rayada como fuera de ordenación en el plano (a confirmar)');
        if (v.ent?.length) suma(0.6, 'Entorno de un Bien de Interés Cultural: autoriza Patrimonio');
        if (v.mur) suma(0.4, 'Zona de protección de la muralla');
        if (v.al?.includes('azul')) suma(0.3, 'Alineación con altura máxima de 3 m');
      }
      if (pe) {
        const nueva = pe.partes.some(([k, x]) => (k === 'R1' || k === 'R2') && x >= 15), nom = PEORD[pe.main].nom;
        if (['I', 'MU', 'LP', 'LPP', 'LPU'].includes(pe.main)) { if (nueva) { base = 3; m.push(`${nom} en la mayor parte; el resto admite obra`); } else veto(`${nom} (Plan Especial): no admite obra nueva`); }
        else { base = { E: 3.5, A: 3, R1: 2.4, R2: 1.8 }[pe.main] ?? 2; m.push(`${nom} (Plan Especial)`); }
        if (pe.dudosa) suma(0.2, 'Ordenanza a confirmar');
      } else if (U.sector_parcelas?.[rc]) { base = 4; m.push(`Sector urbanizable ${U.sector_parcelas[rc]}: sin Plan Parcial no hay licencia`); }
      else if (p.n !== 'Sepúlveda') {
        if (/^ds /i.test(p.c || '')) { base = 4; m.push('Diseminado: probablemente suelo rústico'); } else { base = 1; m.push('Núcleo urbano de pedanía'); }
      } else {
        let z = zonaPorCalle(p)?.[0], vec = false;
        if (!z) { z = ZR[rc]?.z || zonaCercana(p); vec = true; }
        if (!z || z === 'ped') return no ? { k: 'no', m } : { k: 'sd', m: ['No he podido deducir su zona de las Normas', ...m] };
        if (z === 'ELUP') veto('Espacio libre de uso público: prácticamente no edificable');
        else {
          base = RZONA[z] ?? 1.2; m.push(`Zona ${z} de las Normas${/^(CB-[56])$/.test(z) ? ' (uso industrial)' : z === 'AX-1' ? ' (sin ampliaciones)' : ''}`);
          if (vec) suma(0.2, 'Zona deducida por vecindad');
          if (U.zonas[z]?.ch) suma(0.4, 'En el casco histórico o junto a él');
        }
      }
      if (!p.e && p.nd > 150) suma(1, 'Solar lejos de los edificios del núcleo');
    }
    const q = PARC.park?.[rc], a = PARC.afec?.[rc];
    if (q) { if (q[1] >= 50) suma(1.5, 'Parque Natural: franja de 400 m del río'); else if (q[0] >= 20) suma(0.8, 'Parque Natural: casi todo necesita autorización'); }
    if (a?.m) { const t = Math.max(...a.m.map((x) => x[3])); if (t >= 50) veto('Monte de utilidad pública'); else if (t >= 5) suma(1, 'Parte en monte de utilidad pública'); }
    if (a?.v) { if (a.v.some((x) => x[3])) suma(1.5, 'La pisa una vía pecuaria'); else suma(0.15, 'Vía pecuaria muy cerca'); }
    if (a?.n?.some((x) => x[3] >= 20)) suma(0.5, 'Red Natura 2000');
    if (a?.c) { if (a.c[1] <= 5) suma(1, 'Cauce en la parcela o a menos de 5 m'); else if (a.c[1] <= 100) suma(0.4, 'Cauce a menos de 100 m: autoriza la Confederación'); }
    if (a?.r) { if (a.r[0][2] <= 22) suma(0.6, 'Pegada a una carretera'); else suma(0.25, 'Cerca de una carretera'); }
    if (no) return { k: 'no', m };
    const n = Math.min(4, (base ?? 2) + extra);
    return { k: n < 1.5 ? 'f' : n < 2.25 ? 'c' : n < 3 ? 'm' : n < 3.6 ? 'd' : 'md', m, n };
  }
  let RSG = null, rsgOn = false;
  const leyenda = document.createElement('div'); leyenda.id = 'rsgleg'; leyenda.hidden = true;
  leyenda.innerHTML = `<header><b>Riesgo construcción</b><span><button type="button" class="ribtn" aria-label="Qué es el riesgo construcción">i</button><button id="rsgx" aria-label="Quitar la capa">✕</button></span></header>${RNIV.map(([, n, c]) => `<div><i style="background:${c}"></i>${n}</div>`).join('')}<small>Índice orientativo según las restricciones leídas. Pincha una parcela para ver los motivos.</small>`;
  document.body.appendChild(leyenda);
  const apagar = () => {
    if (!rsgOn) return false;
    rsgOn = false; leyenda.hidden = true; $('#riesgo').checked = false;
    if (map.getLayer('par-riesgo')) map.setLayoutProperty('par-riesgo', 'visibility', 'none');
    return true;
  };
  window.__riesgoOff = apagar;
  window.__riesgoHtml = (rc) => {
    if (!rsgOn) return '';
    const p = PARC.by.get(rc)?.properties; if (!p) return '';
    const r = riesgo(p), [, n, c] = RNIV.find(([k]) => k === r.k);
    return `<div class="pver" style="border-left-color:${c}"><b><i class="ldot" style="background:${c}"></i> Riesgo construcción: ${n}</b><ul class="rcats">${r.m.map((t) => `<li>${esc(t)}</li>`).join('') || '<li>Sin restricciones leídas.</li>'}</ul><span>Índice orientativo propio: no sustituye la consulta urbanística.</span></div>`;
  };
  async function encender() {
    toast('Calculando el riesgo de cada parcela…');
    try { await load(); await cargarParcelas(); await zonasListas(); } catch (e) { $('#riesgo').checked = false; toast('No se ha podido calcular la capa. Recarga la página.'); return; }
    if (!PARC.afec || !PARC.pech || !PARC.park) { $('#riesgo').checked = false; toast('Faltan datos de afecciones. Recarga la página.'); return; }
    for (let i = 0; i < 100 && !map.getLayer('par-line'); i++) await new Promise((r) => setTimeout(r, 200));
    if (!$('#riesgo').checked || !map.getLayer('par-line')) return;
    if (!RSG) {
      const por = {}; new Map(PARC.list.map((p) => [p.rc, p])).forEach((p, rc) => { const k = riesgo(p).k; (por[k] = por[k] || []).push(rc); }); // el Catastro repite alguna referencia
      RSG = ['match', ['get', 'rc']]; RNIV.forEach(([k, , c]) => { if (por[k]) RSG.push(por[k], c); }); RSG.push('#bdbdbd');
    }
    if (!map.getLayer('par-riesgo')) map.addLayer({ id: 'par-riesgo', type: 'fill', source: 'parcelas', paint: { 'fill-color': RSG, 'fill-opacity': 0.72 } }, 'par-line');
    map.setLayoutProperty('par-riesgo', 'visibility', 'visible');
    if (map.getLayer('bld')) map.setPaintProperty('bld', 'fill-extrusion-color', RSG);
    if (map.getLayer('pts')) map.setPaintProperty('pts', 'circle-color', RSG);
    rsgOn = true; leyenda.hidden = false;
    if (selectedRc && $('#ficha').classList.contains('open')) (info?.parcela ? selectParcel : select)(selectedRc, false);
  }
  $('#riesgo').addEventListener('change', (ev) => { if (ev.target.checked) encender(); else if (apagar()) setMode(mode); });
  $('#rsgx').onclick = () => { if (apagar()) setMode(mode); };
  document.querySelectorAll('.ribtn').forEach((b) => (b.onclick = () => ($('#rinfo').hidden = false)));
  $('#rclose').onclick = () => ($('#rinfo').hidden = true);
  $('#rinfo').addEventListener('click', (ev) => { if (ev.target.id === 'rinfo') $('#rinfo').hidden = true; });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') $('#rinfo').hidden = true; });
  // ---- volumen máximo edificable sobre la parcela (indicativo)
  const fr0 = (p) => (p.fr.w1 <= p.fr.w2 ? 0 : 2);
  function simular() {
    const L = last, p = L && L.p; if (!p || !p.fr || !p.ring) return null;
    const fr = p.fr;
    // Plan Especial sin lado elegido: se supone la fachada que deja más huella del plano dentro de los 12 m de fondo
    const dentro = (kk) => Object.entries(L.pe.v.g || {}).reduce((t, [, rs]) => t + rs.reduce((u, r) => u + areaP(clip(r.slice(0, -1).map(([lo, la]) => toF([(lo - fr.lo0) * fr.kx, (la - fr.la0) * fr.ky], fr, kk)), -1e4, 1e4, -2, 12)), 0), 0);
    const k = side >= 0 ? side : L.modo === 'pe' ? [fr0(p), 0, 1, 2, 3].reduce((a, b) => (dentro(b) > dentro(a) + 0.5 ? b : a)) : fr0(p), Lf = k < 2 ? fr.w1 : fr.w2, Dt = k < 2 ? fr.w2 : fr.w1, poly = p.ring.map((q) => toF(q, fr, k));
    const par = { plantas: 0, alt: 0, fondo: 0, ocup: 0, lind: 0, supuesto: '', nota: '' };
    if (L.modo === 'pe') { // huella dibujada en el plano PO-04 para las ordenanzas de renovación
      const envs = [];
      Object.entries(L.pe.v.g || {}).forEach(([c, rs]) => rs.forEach((r) => {
        let pts = r.slice(0, -1).map(([lo, la]) => toF([(lo - fr.lo0) * fr.kx, (la - fr.la0) * fr.ky], fr, k));
        if (c === 'R2') pts = clip(pts, -1e4, 1e4, -2, 12);
        const baja = L.pe.v.al?.includes('azul'); // alineación azul del PO-03: 3 m como máximo (se aplica a toda la huella, por prudencia)
        if (!peFuera(L.pe.v) && pts.length > 2 && areaP(pts) > 4) envs.push({ pts, plantas: baja ? 1 : PEORD[c].pl, alt: baja ? 3 : PEORD[c].alt });
      }));
      const A = envs.reduce((t, x) => t + areaP(x.pts), 0);
      return { poly, par, k, Lf, Dt, envs, env: envs[0]?.pts || null, A, tot: envs.reduce((t, x) => t + areaP(x.pts) * x.plantas, 0) };
    }
    if (L.modo === 'z') {
      const z = U.zonas[L.id]; par.plantas = z.maxp || 0; par.alt = z.alt || par.plantas * 3; par.fondo = z.fondo || 0;
      if (z.ocup_aislada) { par.ocup = z.ocup_aislada; par.nota = `Ocupación ${z.ocup_aislada} % (vivienda aislada); en adosada llegaría al ${z.ocup_adosada} %.`; }
      else if (par.plantas && !par.fondo) { par.fondo = 12; par.supuesto = 'En esta zona el fondo lo marca el plano de alineaciones: se supone 12 m (valor habitual en el casco).'; }
    } else if (L.modo === 'ped') { par.plantas = U.pedania.plantas; par.alt = U.pedania.alt; par.fondo = U.pedania.fondo; }
    else return null; // en rústico no se dibuja volumen: no hay vivienda aislada que no dependa de otro uso
    if (!par.plantas || par.noEdif) return { poly, par, k, Lf, Dt, env: null, A: 0 };
    let xa = 0, xb = Lf; if (L.F && L.F < Lf - 0.05) { xa = (Lf - L.F) / 2; xb = xa + L.F; }
    let env;
    if (par.fondo) env = clip(poly, xa, xb, 0, par.fondo);
    else {
      env = clip(poly, xa + par.lind, xb - par.lind, par.lind, Dt - par.lind); const A0 = areaP(env), T = par.ocup / 100 * p.area;
      if (A0 > T && A0 > 0) { const c = env.reduce((s, q) => [s[0] + q[0] / env.length, s[1] + q[1] / env.length], [0, 0]), s = Math.sqrt(T / A0); env = env.map((q) => [c[0] + (q[0] - c[0]) * s, c[1] + (q[1] - c[1]) * s]); }
    }
    return { poly, par, k, Lf, Dt, env: env.length > 2 ? env : null, A: env.length > 2 ? areaP(env) : 0 };
  }
  const volHtml = (s) => {
    const p = last.p, par = s.par;
    if (last.modo === 'pe') {
      if (!s.env) return `<div class="uwarn">${peFuera(last.pe.v) ? 'Fuera de ordenación expresa: no represento volumen nuevo.' : 'El Plan Especial no dibuja aquí ninguna huella de obra nueva: no represento volumen.'}</div>`;
      const n = [...new Set(s.envs.map((x) => x.plantas))].join(' y '), al = [...new Set(s.envs.map((x) => x.alt))].join(' y ');
      return `<h5>Volumen según el plano del Plan Especial</h5><div class="egrid">${cell('Parcela (Catastro)', m2(p.area))}${cell('Huella en el plano', '≈ ' + m2(Object.values(last.pe.v.a || {}).reduce((t, x) => t + x, 0)))}${cell('Máx. por planta', '≈ ' + m2(s.A))}${cell('Plantas', n)}${cell('Total sobre rasante', '≈ ' + m2(s.tot))}${cell('Altura a cornisa', al + ' m')}${cell('Ocupación del solar', Math.round(Math.min(100, s.A / p.area * 100)) + ' %')}</div>
      <div id="urbview"></div><p class="enota" style="margin:4px 0 0"><i class="ldot" style="background:#d9382a"></i> Parcela · <i class="ldot" style="background:#A98A5B"></i> Volumen (una tonalidad por planta) · <i class="ldot" style="background:#1a56db"></i> Fachada supuesta. Arrastra para girar.</p>
      <div class="urow"><button id="urbtop" class="outline" style="margin:6px 0">Vista en planta</button><button id="urb3dv" class="outline" style="margin:6px 0">Vista 3D</button></div>
      <button id="urbside" class="outline" style="margin:0 0 6px;width:100%">↻ Cambiar el lado de la fachada</button>
      <p class="enota">Dibujo indicativo: huella leída del plano; en grado 2 se recorta además a 12 m de fondo desde el lado de fachada supuesto. No incluye bajo cubierta, sótanos ni patios.</p>`;
    }
    if (!s.env) return `<div class="uwarn">En esta zona la norma no fija un volumen que pueda dibujarse (se conserva lo existente o se regula por plano).</div>`;
    const tot = s.A * par.plantas, oc = p.area ? s.A / p.area * 100 : 0, f = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
    return `<h5>Volumen máximo sobre tu parcela</h5><div class="egrid">${cell('Parcela (Catastro)', m2(p.area))}${cell('Máx. por planta', m2(s.A))}${cell('Plantas', par.plantas)}${cell('Total construible', '≈ ' + m2(tot))}${cell('Altura total', f(par.alt) + ' m')}${cell('Ocupación del solar', f(oc) + ' %')}</div>
      ${par.supuesto ? `<p class="enota">⚠️ ${esc(par.supuesto)}</p>` : ''}${par.nota ? `<p class="enota">${esc(par.nota)}</p>` : ''}
      <div id="urbview"></div><p class="enota" style="margin:4px 0 0"><i class="ldot" style="background:#d9382a"></i> Parcela · <i class="ldot" style="background:#A98A5B"></i> Volumen máximo (una tonalidad por planta) · <i class="ldot" style="background:#1a56db"></i> Fachada (lado de la calle). Arrastra para girar.</p>
      <div class="urow"><button id="urbtop" class="outline" style="margin:6px 0">Vista en planta</button><button id="urb3dv" class="outline" style="margin:6px 0">Vista 3D</button></div>
      <button id="urbside" class="outline" style="margin:0 0 6px;width:100%">↻ Cambiar el lado de la fachada</button>
      <p class="enota">Dibujo indicativo: recorta la parcela por el fondo máximo (o la ocupación) de la zona. No incluye retranqueos de la alineación oficial, patios, sótanos ni el aprovechamiento bajo cubierta.</p>`;
  };
  // visor 3D dentro de la ventana del simulador: parcela (rojo), volumen máximo por plantas (marrón) y fachada (azul)
  let vhost = null, urbV = null;
  function vista(s) {
    if (!vhost) { vhost = document.createElement('div'); vhost.className = 'urbhost'; urbV = makeViewer(vhost, { rotate: false }); }
    const g = new THREE.Group(), shp = (pts) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); return sh; };
    const par = new THREE.Mesh(new THREE.ShapeGeometry(shp(s.poly)), new THREE.MeshBasicMaterial({ color: 0xd9382a, transparent: true, opacity: 0.3, side: THREE.DoubleSide })); par.rotation.x = -Math.PI / 2; par.position.y = 0.02; g.add(par);
    const bord = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.poly.map(([x, y]) => new THREE.Vector3(x, 0.06, -y))), new THREE.LineBasicMaterial({ color: 0xd9382a })); g.add(bord);
    const xa = s.Lf > 0 ? 0 : 0, fa = new THREE.Mesh(new THREE.BoxGeometry(s.Lf, 0.25, 0.5), new THREE.MeshBasicMaterial({ color: 0x1a56db })); fa.position.set(s.Lf / 2 + xa, 0.1, 0); g.add(fa);
    (s.envs || (s.env ? [{ pts: s.env, plantas: s.par.plantas, alt: s.par.alt }] : [])).forEach((v) => {
      const h1 = v.alt / v.plantas;
      for (let n = 0; n < v.plantas; n++) {
        const geo = new THREE.ExtrudeGeometry(shp(v.pts), { depth: h1 * 0.98, bevelEnabled: false });
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: n % 2 ? 0xd9bf91 : 0xA98A5B, roughness: 0.8, transparent: true, opacity: 0.93 }));
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x3a2f22 }));
        [m, ed].forEach((o) => { o.rotation.x = -Math.PI / 2; o.position.y = n * h1; g.add(o); });
      }
    });
    urbV.setModel(g); urbV.camera.position.multiplyScalar(0.72); urbV.controls.update();
    return vhost;
  }
  const calc = () => {
    const q = $('#urbq').value, S = parseFloat($('#urbs').value) || 0, F = parseFloat($('#urbf').value) || 0, sel = $('#urbz').value;
    const out = $('#urbout');
    let e = buscar(q), modo = null, id = null, conf = null, donde = '';
    if (e) donde = `${esc(e.d)}${e.b ? ' · ' + esc(e.b) : ''} · ${esc(e.n)}`;
    if (sel !== 'auto') { [modo, id] = sel === 'ped' ? ['ped', ''] : sel.split(':'); conf = 'u'; }
    else if (e && e.r) { modo = 'r'; id = e.du <= 50 ? 'banda50' : e.du <= 100 ? 'banda100' : 'rural'; conf = 'd'; }
    else if (e && U.sector_parcelas?.[e.rc]) { modo = 'sec'; id = U.sector_parcelas[e.rc]; conf = 'p'; }
    else if (e) {
      if (e.n !== 'Sepúlveda') { modo = 'ped'; conf = 'a'; }
      else { const r = zonaPorCalle(e); if (r) { modo = 'z'; id = r[0]; conf = r[1]; } else { const z = ZR[e.rc] ? ZR[e.rc].z : zonaCercana(e); if (z && z !== 'ped') { modo = 'z'; id = z; conf = 'v'; } } }
    }
    const esRef = !!e && (q.trim().length >= 14 || buscarParcela(q).length > 0), pe = esRef && !e.r && modo !== 'r' ? pechInfo(e.rc) : null;
    if (pe) { modo = 'pe'; id = pe.main; conf = 'pe'; }
    if (!modo) { out.innerHTML = e ? `<p class="uzone"><b>${donde}</b><small>No he podido deducir su zona con seguridad. Elígela arriba (la zona de cada parcela figura en los planos de las Normas).</small></p>${/r[uú]stico/i.test(e.clas || '') ? `<div class="uwarn">⚠️ La Junta clasifica el centro de esta parcela como <b>${esc(e.clas)}</b>. Si es así, elige arriba una de las opciones de «Suelo rústico».</div>` : ''}${q.trim().length >= 14 || buscarParcela(q).length ? parqueHtml(e.rc) : ''}` : '<p class="enota">Escribe una referencia catastral o una calle, o elige directamente una zona.</p>'; return; }
    const esRc = !!e && (q.trim().length >= 14 || buscarParcela(q).length > 0); const rus = modo === 'r' && e && e.r ? analizaRustico(e, id) : null; last = { modo, id, S, F, e, rus, pe, p: esRc ? parc[e.rc] : null };
    const confTxt = { a: ['', 'Zona deducida por la calle (fiabilidad alta)'], m: ['m', 'Zona deducida por la calle (fiabilidad media: confírmala)'], u: ['', 'Zona elegida por ti'], v: ['n', 'Zona deducida por vecindad (fiabilidad baja: confírmala pinchando en el mapa)'], d: ['n', e && e.r ? `Banda estimada: el centro de la parcela está a ${fmt(e.du)} m del suelo urbano (fiabilidad baja)` : ''] , p: ['', 'Leída en los planos de las Normas'], pe: [pe?.dudosa ? 'm' : '', pe?.dudosa ? 'Varias ordenanzas o dato a confirmar' : 'Leída en el plano del Plan Especial'] }[conf] || ['', ''];
    const chip = `<span class="uconf ${confTxt[0]}">${conf === 'pe' ? (pe.dudosa ? 'Confirmar' : 'Plano') : conf === 'm' ? 'Media' : conf === 'p' ? 'Plano' : conf === 'u' ? 'Elegida' : conf === 'v' || conf === 'd' ? 'Baja' : 'Alta'}</span>`;
    let h = donde ? `<p class="usub" style="margin:10px 0 0">📍 ${donde}</p>` : '';
    let usos = [], grid = '', est = '', avisos = [], notas = [], titulo = '', art = '';
    const ex = existente ? `<p class="enota">Edificio actual: ${existente.plantas ?? '—'} plantas${existente.sup ? ` · ${fmt(existente.sup)} m² construidos` : ''} (Catastro).</p>` : '';
    if (modo === 'pe') {
      const o = PEORD[id]; titulo = o.nom; art = `Plan Especial del Conjunto Histórico · ${o.art} · prevalece sobre las Normas de 1998`;
      if (peFuera(pe.v)) avisos.push('Parcela <b>fuera de ordenación expresa</b>: no dibujo volumen nuevo porque el Plan no permite obras salvo reparaciones imprescindibles.');
      else if (pe.v.al?.includes('azul') && pe.partes.some(([k]) => k === 'R2')) avisos.push('El plano marca en esta parcela una <b>alineación de 3 m de altura</b>: he limitado el volumen a 1 planta, por prudencia. Confirma a qué parte afecta.');
      if (o.pl && !peFuera(pe.v)) grid = cell('Plantas', o.plt) + cell('Altura máx. a cornisa', pe.v.al?.includes('azul') && o.alt > 3 ? `3 m en el frente marcado (${o.alt} m en general)` : `${o.alt} m`) + (id === 'R2' ? cell('Fondo máx.', '12 m') : '') + cell('Cubierta', 'Teja árabe, 30-40 %');
      if (pe.partes.some(([k]) => PEORD[k].pl)) notas = ['Cumbrera como máximo 4 m sobre el alero; buhardillas prohibidas salvo excepciones y lucernarios solo de hasta 0,7 m² (art. 135).', 'Fachadas planas: solo vuelan balcones (máx. 50 cm) y miradores; predomina el macizo sobre el hueco (art. 136).', 'Piedra caliza o arenisca del lugar, o revoco de cal y arena; prohibidos los monocapa (art. 137).'];
    } else if (modo === 'z') {
      const z = U.zonas[id]; titulo = `${z.id} · ${z.nombre}`; art = `Zona «${z.zona}» · art. ${z.art} de las NN.SS.`; usos = z.usos; if (z.nota) notas.push(z.nota);
      grid = cell('Plantas', esc(z.plantas_txt)) + (z.alt ? cell('Altura máx.', `${z.alt} m`) : '') + (z.fondo ? cell('Fondo máx. edificable', `${z.fondo} m`) : '') + (z.ocup_aislada ? cell('Ocupación máx.', `${z.ocup_aislada} % aislada · ${z.ocup_adosada} % adosada`) : '') + cell('Parcela mínima', `Fachada > ${U.comun.parcela_min_fachada} m`);
      if (z.maxp) {
        if (z.ocup_aislada && S) est = `Hasta ≈ <b>${m2(S * z.ocup_aislada / 100 * z.maxp)}</b> construidos en vivienda aislada (${z.ocup_aislada} % × ${z.maxp} plantas) o ≈ <b>${m2(S * z.ocup_adosada / 100 * z.maxp)}</b> en adosada.`;
        else if (z.fondo && F) { const base = S ? Math.min(F * z.fondo, S) : F * z.fondo; est = `Huella máxima ≈ <b>${m2(base)}</b> (fachada ${F} m × fondo ${z.fondo} m${S && base === S ? ', limitada por la parcela' : ''}) y hasta ≈ <b>${m2(base * z.maxp)}</b> construidos en ${z.maxp} plantas.`; }
        else if (z.fondo) est = 'Indica la <b>fachada</b> de la parcela para estimar la superficie máxima construible.';
        else est = 'En esta zona la profundidad edificable es la existente o la que marca el plano de alineaciones: no se puede calcular sin el plano.';
      }
      if (F && F <= U.comun.parcela_min_fachada) avisos.push(`Con una fachada de ${F} m no cumples la parcela mínima (fachada > ${U.comun.parcela_min_fachada} m).`);
      if (z.ch) avisos.push(esRef ? 'En nuestra lectura del plano, esta parcela <b>no tiene ordenanza del Plan Especial del Conjunto Histórico</b>. Al estar en el casco o muy cerca, compruébalo en el Ayuntamiento.' : 'En el casco histórico manda el <b>Plan Especial del Conjunto Histórico (2016)</b>: pon la <b>referencia catastral</b> para ver la ordenanza de tu parcela.');
    } else if (modo === 'sec') {
      const x = U.sectores[id]; titulo = `Suelo urbanizable · sector ${id} ${x.nombre}`; art = `NN.SS. art. ${x.art}`; usos = x.usos;
      grid = cell('Plantas', x.plantas_txt) + cell('Edificabilidad del sector', x.edif) + cell('Fondo máx.', x.fondo);
      avisos.push('<b>Hoy no se puede pedir licencia sin un Plan Parcial aprobado</b>: mientras no exista, rige como suelo no urbanizable (art. 6.1.2). Las cifras son las que las Normas fijan para ese futuro Plan. No he comprobado en el Ayuntamiento si se ha tramitado.');
    } else if (modo === 'ped') {
      const p = U.pedania; titulo = 'Núcleo urbano de pedanía'; art = `Título 12 de las NN.SS. (art. ${p.art})`; usos = p.usos;
      grid = cell('Plantas', esc(p.plantas_txt)) + cell('Altura máx.', `${p.alt} m`) + cell('Fondo máx. edificable', `${p.fondo} m`) + cell('Ocupación (no vivienda)', `${p.ocup_otros} % del solar`) + cell('Retranqueos', 'No (salvo costumbre en la calle)');
      if (F) { const base = S ? Math.min(F * p.fondo, S) : F * p.fondo; est = `Huella máxima de vivienda ≈ <b>${m2(base)}</b> y hasta ≈ <b>${m2(base * p.plantas)}</b> construidos en ${p.plantas} plantas (sin contar el aprovechamiento bajo cubierta).`; }
      else est = 'Indica la <b>fachada</b> de la parcela para estimar la superficie máxima construible.';
      if (e && /^ds /i.test(e.c) && sel === 'auto') avisos.push('Esta dirección figura como «diseminado»: probablemente está fuera del núcleo urbano, es decir, en <b>suelo rústico</b>. Prueba con la zona «Suelo rústico».');
      notas.push(p.vuelos, 'Estética: ' + p.estetica, p.existentes);
    } else {
      const r = U.rustico[id], cabe = !rus || rus.tipo === 'vinc';
      titulo = 'Suelo rústico (no urbanizable)'; art = 'NN.SS. art. 5.1.1 · Ley 5/1999 art. 23 · Reglamento de Urbanismo arts. 56-65';
      if (cabe) {
        notas = [...U.rustico_comun, `Las Normas de 1998 pedían además, para vivienda a esta distancia del pueblo, parcela mínima de ${fmt(r.parcela_min)} m², ${r.linderos} m a linderos, ocupación ≤ ${String(r.ocup).replace('.', ',')} % y ${r.plantas} planta(s) (art. ${r.art}). Pueden seguir exigiéndose a una vivienda vinculada: confírmalo.${S && S < r.parcela_min ? ` Con ${fmt(S)} m² no llegas.` : ''}`];
        if (!rus) usos = ['Sin construir: agrícola, ganadero, forestal, cultural, deportivo, recreativo, turístico', 'Con licencia: construcciones de la explotación agraria o ganadera', 'Con autorización de la Comunidad: rehabilitación, usos de interés público y vivienda necesaria para otro uso'];
      } else notas = ['En rústico solo se admiten parcelaciones rústicas; está prohibida la parcelación urbanística.', 'Lo ya construido no da derecho a una vivienda nueva: cualquier obra necesita licencia y respetar la protección.'];
    }
    if (e && e.r !== undefined) {
      if (e.r) { const x = rus || analizaRustico(e); if (!rus) avisos.push(`Esta parcela es <b>rústica</b>: ${x.titulo.toLowerCase()}. ${x.txt}`); avisos.push(`Antes de comprar, pide <b>consulta urbanística</b> al Ayuntamiento y mira en la ficha si hay yacimiento (exige estudio arqueológico previo).${x.tipo === 'vinc' && e.dm <= 100 && e.du > 100 ? ` Parte de la parcela llega a ${fmt(e.dm)} m del suelo urbano: esa franja podría tener condiciones distintas.` : ''}`); }
      else if (!e.e) avisos.push('Solar sin edificio en el Catastro, en suelo de naturaleza urbana. Que sea <b>solar edificable</b> (acceso, agua, saneamiento, alineaciones) lo tiene que confirmar el Ayuntamiento.');
      if (!e.r && e.nd > 150) avisos.push(`Está a ${fmt(e.nd)} m de los edificios del núcleo: puede quedar fuera del suelo urbano de las Normas.`);
    }
    h += `<div class="uzone"><span class="ulabel ${conf === 'u' ? 'e' : ''}">${conf === 'pe' ? 'Ordenanza principal' : conf === 'u' ? 'Zona elegida' : 'Zona detectada'}</span><b>${esc(titulo)}${chip}</b><small>${art}${confTxt[1] ? ' · ' + confTxt[1] : ''}</small></div>${ex}`;
    const pk = esRc ? parqueHtml(e.rc) : '';
    // determinaciones del Plan Especial aunque la parcela no tenga ordenanza leída (fuera de ordenación, entornos, arqueología…)
    const pv = esRef && !e.r ? PARC.pech?.[e.rc] : null, vetada = peFuera(pv);
    if (pv) h += pechHtml(e.rc);
    if (vetada) { grid = ''; est = ''; usos = []; if (!pe) avisos.push('Parcela <b>fuera de ordenación expresa</b>: no dibujo volumen nuevo porque el Plan no permite obras salvo reparaciones imprescindibles.'); }
    if (rus) h += veredictoHtml(rus) + pk + categoriasHtml(rus);
    else if (modo === 'r') h += veredictoHtml({ tipo: 'vinc', titulo: 'En rústico no cabe una vivienda aislada «suelta»', txt: 'Solo puede autorizarse la que sea necesaria para otro uso admitido, y nunca en suelo protegido. Pon la referencia catastral para saber qué protección tiene.' });
    if (!rus) h += pk;
    if (grid) h += `<div class="egrid">${grid}</div>`;
    curSim = vetada && !pe ? null : simular(); if (curSim) { h += volHtml(curSim); est = ''; } else if (!vetada && modo !== 'x' && modo !== 'r' && !(last.p)) h += '<p class="enota">💡 Con la <b>referencia catastral</b> (o desde la ficha de un edificio) dibujo tu parcela y el volumen máximo en 3D, aquí mismo.</p>';
    if (est) h += `<div class="uest">${est} <span style="color:var(--mut)">Cálculo teórico máximo.</span></div>`;
    if (modo === 'r') h += '<p class="enota">No dibujo volumen: en rústico no hay una superficie que puedas construir como vivienda.</p>';
    if (pe && !vetada) h += peUsosHtml(pe);
    if (usos.length) h += `<h5>Usos permitidos</h5><ul>${usos.map((u) => `<li>${esc(u)}</li>`).join('')}</ul><p class="enota">Prohibidos todos los demás.</p>`;
    avisos.forEach((a) => (h += `<div class="uwarn">⚠️ ${a}</div>`));
    if (notas.length) h += `<h5>Otras condiciones</h5><ul>${notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;
    h += `<p class="enota"><b>Orientativo.</b> ${esc(U.aviso.replace(/^Orientativo\.\s*/, ''))}</p>`;
    out.innerHTML = h;
    if ($('#urbview') && curSim) { $('#urbview').appendChild(vista(curSim)); urbV.resize(); }
    $('#urbtop')?.addEventListener('click', () => urbV.fit('top')); $('#urb3dv')?.addEventListener('click', () => urbV.fit('persp'));
    $('#urbside')?.addEventListener('click', () => { side = ((side < 0 ? curSim?.k ?? fr0(last.p) : side) + 1) % 4; if (!dirty.f && last.p?.fr) $('#urbf').value = Math.round((side < 2 ? last.p.fr.w1 : last.p.fr.w2) * 10) / 10; calc(); });
  };
  async function abrir(rc, ex, restore) {
    await load(); await zonasListas(); await cargarParcelas().catch(() => {});
    existente = ex || null;
    $('#urbbody').innerHTML = `<a class="ufirma ufull" title="Abre la web del estudio en una pestaña nueva" href="https://sebastiangilarquitectos.com/${utm('simulador', 'firma')}" target="_blank" rel="noopener sponsored"><small>Un proyecto de</small><img src="img/marca/logo-horizontal-oscuro.svg" alt="Sebastián Gil Arquitectos" width="230"><em>Ir a la web del estudio ↗</em></a>
      <h4>Simulador urbanístico · ¿qué puedo construir?</h4>
      <p class="usub">Según las Normas Subsidiarias de Sepúlveda (1998), en el casco el Plan Especial del Conjunto Histórico (2016) y, en rústico, la ley de Castilla y León. Pon la referencia catastral o la calle y la superficie de tu parcela.</p>
      <label for="urbq">Referencia catastral o calle</label><input id="urbq" type="search" placeholder="Ej.: Calle San Millán, polígono 5 parcela 12, o referencia" autocomplete="off">
      <div class="urow"><div><label for="urbs">Superficie de la parcela (m²)</label><input id="urbs" type="number" min="0" inputmode="decimal" placeholder="Ej.: 250"></div>
      <div><label for="urbf">Fachada a la calle (m)</label><input id="urbf" type="number" min="0" inputmode="decimal" placeholder="Ej.: 8"></div></div>
      <div id="urbpar" class="n">Con la referencia catastral (o desde la ficha de un edificio) saco la superficie y la fachada del Catastro.</div>
      <label for="urbz">Zona de las Normas</label><select id="urbz">${opciones()}</select>
      <button id="urbpick" class="outline" style="width:100%;margin:6px 0 0">🗺️ Elegir la zona pinchando en el mapa</button>
      <div id="urbout"></div>`;
    dirty = {};
    $('#urbs').addEventListener('input', () => (dirty.s = true)); $('#urbf').addEventListener('input', () => (dirty.f = true)); $('#urbq').addEventListener('input', () => { dirty = {}; side = -1; $('#urbs').value = ''; $('#urbf').value = ''; autoParcela(); });
    $('#urbpick').onclick = elegirEnMapa;
    ['urbq', 'urbs', 'urbf'].forEach((i) => $('#' + i).addEventListener('input', calc)); $('#urbz').addEventListener('change', calc);
    if (restore && st) { $('#urbq').value = st.q; $('#urbs').value = st.s; $('#urbf').value = st.f; dirty = st.d; $('#urbpar').textContent = st.par; side = st.side ?? -1; }
    if (rc) { $('#urbq').value = rc; if (ex?.sup && false) $('#urbs').value = ex.sup; }
    $('#urbmodal').hidden = false; calc(); autoParcela();
    if (!rc) setTimeout(() => $('#urbq').focus(), 50);
  }
  const cerrar = () => { $('#urbmodal').hidden = true; restaurarModo(); };
  $('#urbclose').onclick = cerrar;
  $('#urbmodal').addEventListener('click', (ev) => { if (ev.target.id === 'urbmodal') cerrar(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('#urbmodal').hidden) cerrar(); });
  document.querySelector('#modes button[data-k="zona"]')?.addEventListener('click', async () => { await zonasListas(); setMode('zona'); });
  $('#urbbtn').onclick = () => { $('#layers').hidden = true; abrir(); };
  $('#furb').onclick = () => { side = -1; abrir(info?.rc || selectedRc, info && !info.parcela ? { plantas: info.plantas, sup: info.superficie } : null); };
})();

// ---------------------------------------------------------------- Capas: quitar todos los filtros
$('#layreset').onclick = () => {
  document.querySelectorAll('#layers input[type=checkbox]').forEach((cb) => { if (cb.checked !== cb.defaultChecked) { cb.checked = cb.defaultChecked; cb.dispatchEvent(new Event('change', { bubbles: true })); } });
  if (mode !== 'uniforme') setMode('uniforme');
  ['#vecmodal', '#elecmodal'].forEach((s) => { const m = $(s); if (m) m.hidden = true; });
  toast('Capas y filtros restablecidos');
};

// ---------------------------------------------------------------- parcelas en el mapa y ficha de parcela
const PSEL = '#e8a317';
function marcarParcela(rc) { ['par-sel-fill', 'par-sel'].forEach((l) => { if (map.getLayer(l)) map.setFilter(l, ['==', ['get', 'rc'], rc || '']); }); }
function fichaModo(parcela) {
  $('#fparque').innerHTML = '';
  $('#ficha').classList.toggle('parc', parcela);
  $('#ficha header span').textContent = parcela ? 'Ficha de parcela' : 'Ficha de edificio';
  $('#furb small').textContent = parcela ? 'Abre el simulador urbanístico con esta parcela' : 'Abre el simulador urbanístico con este edificio';
}
const limites = (f) => { const b = new maplibregl.LngLatBounds(); anillo(f).forEach((c) => b.extend(c)); return b; };
function encuadrar(rc) {
  const f = PARC.by.get(rc); if (!f) return;
  const movil = innerWidth < 761, b = limites(f), cam = map.cameraForBounds(b, { padding: movil ? { top: 90, left: 30, right: 30, bottom: 90 } : { top: 110, left: 120, right: 480, bottom: 120 } });
  map.flyTo({ center: b.getCenter(), zoom: Math.min(18.4, Math.max(13.5, (cam?.zoom || 17) - 0.2)), pitch: 45, padding: { right: movil ? 0 : 390 }, duration: 1500 });
}
// croquis de la parcela (norte arriba) con la longitud de sus lados principales
function croquis(f) {
  const r = anillo(f), la0 = r[0][1], kx = 111320 * Math.cos(la0 * Math.PI / 180), P = r.slice(0, -1).map(([lo, la]) => [(lo - r[0][0]) * kx, -(la - la0) * 110540]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = Math.min(280 / (w || 1), 180 / (h || 1));
  const Q = P.map(([x, y]) => [40 + (x - x0) * k + (280 - w * k) / 2, 24 + (y - y0) * k]), H = h * k + 48;
  const lados = Q.map((a, i) => { const b = Q[(i + 1) % Q.length], A = P[i], B = P[(i + 1) % P.length]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, L: Math.hypot(B[0] - A[0], B[1] - A[1]), px: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
  const txt = lados.filter((l) => l.px > 30).sort((a, b) => b.L - a.L).slice(0, 6).map((l) => `<text x="${l.x.toFixed(1)}" y="${(l.y + 4).toFixed(1)}">${fmt(Math.round(l.L))} m</text>`).join('');
  const per = lados.reduce((t, l) => t + l.L, 0);
  return { per, svg: `<svg viewBox="0 0 360 ${H.toFixed(0)}" role="img" aria-label="Croquis de la parcela"><polygon points="${Q.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/>${txt}<text class="norte" x="344" y="18">N ↑</text></svg>` };
}
// consulta en directo, en el punto de referencia de la parcela
async function consultaPunto(k, p) {
  const c = INFOLAYERS[k], v = c.v || '1.1.1', w13 = v === '1.3.0', m = mercXY({ lng: p.lo, lat: p.la }), half = 3, bbox = [m.x - half, m.y - half, m.x + half, m.y + half].join(',');
  const url = `${c.base}?service=WMS&version=${v}&request=GetFeatureInfo&layers=${encodeURIComponent(c.layer)}&query_layers=${encodeURIComponent(c.layer)}&styles=&${w13 ? 'crs' : 'srs'}=EPSG:3857&width=101&height=101&bbox=${bbox}&${w13 ? 'i=50&j=50' : 'x=50&y=50'}&info_format=application/json&feature_count=${k === 'sigpac' ? 1 : 3}`;
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
  try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status); return (await r.json()).features || []; } finally { clearTimeout(t); }
}
async function informes(p) {
  const box = $('#pinf'); if (!box) return;
  const caps = [['clas', 'Clasificación del suelo'], ['bic', 'Bien de Interés Cultural'], ['bicp', 'Entorno de protección de un BIC'], ['yac', 'Yacimiento arqueológico'], ...(p.r ? [['sigpac', 'Parcela agrícola (SIGPAC)']] : [])];
  box.innerHTML = caps.map(([k, n]) => `<div class="pres" data-k="${k}"><small><span class="uspin"></span> ${n}: consultando…</small></div>`).join('');
  caps.forEach(async ([k, n]) => {
    let h;
    try { const fs = await consultaPunto(k, p); h = fs.length ? fs.map((f) => INFOLAYERS[k].r(f)).join('') : `<small><b>${n}:</b> no aparece nada en el punto consultado.</small>`;
      if (k === 'clas') { p.clas = [...new Set(fs.map((f) => f.properties.n_clase_sue).filter(Boolean))].join(' / '); if (!p.r && /r[uú]stico/i.test(p.clas) && selectedRc === p.rc && $('#pcontra')) $('#pcontra').hidden = false; } }
    catch (e) { h = `<small><b>${n}:</b> el servicio no ha respondido; vuelve a abrir la ficha para reintentarlo.</small>`; }
    const el = box.querySelector(`[data-k="${k}"]`); if (el && box.isConnected && selectedRc === p.rc) el.innerHTML = h;
  });
}
async function selectParcel(rc, fly_) {
  try { await cargarParcelas(); } catch (e) { toast('No se han podido cargar las parcelas. Recarga la página.'); return; }
  const f = PARC.by.get(rc); if (!f) return;
  const p = f.properties, tipo = p.r ? 'Rústica' : 'Urbana';
  selectedRc = rc; info = { parcela: true, rc, lat: p.la, lon: p.lo }; location.hash = rc;
  if (map.getLayer('bld-sel')) map.setFilter('bld-sel', ['==', ['get', 'rc'], '']);
  marcarParcela(rc); fichaModo(true);
  $('#fcrumb').textContent = [p.b, p.n].filter(Boolean).join(' · ');
  $('#ftitle').textContent = p.d || 'Parcela sin dirección';
  $('#frc').innerHTML = `Referencia catastral <code>${rc}</code>${COPY(rc)}`;
  $('#fsede').href = `https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx?rc1=${rc.slice(0, 7)}&rc2=${rc.slice(7)}`;
  $('#fstreet').href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.la},${p.lo}`;
  const c = croquis(f), row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, edif = index.find((i) => i.rc === rc);
  let veredicto = '';
  if (p.r) {
    const x = analizaRustico(p);
    veredicto = veredictoHtml(x) + fichaAfec(rc) + categoriasHtml(x) + `<p class="enota">Categoría calculada sobre toda la parcela con las capas de la Junta (planeamiento y patrimonio). Orientativo.</p>`;
  } else if (!p.e) veredicto = '<div class="pver"><b>Solar sin edificio en el Catastro</b><span>Abre el simulador para ver plantas, fondo y volumen máximo según su zona.</span></div>';
  if (!p.r) veredicto += fichaAfec(rc) + '<div class="pver no" id="pcontra" hidden><b>Ojo: la Junta lo clasifica como suelo rústico</b><span>El Catastro la considera urbana, pero en el punto central el planeamiento recogido por la Junta dice rústico. Confírmalo en el Ayuntamiento antes de dar nada por edificable.</span></div>';
  await cargarSubastas();
  if (selectedRc !== rc) return;
  $('#fparc').innerHTML = `${bloqueSubasta(rc)}${veredicto}
    <div class="pcro">${c.svg}</div><div class="cap">Croquis catastral · longitudes aproximadas</div>
    <h5>Datos de la parcela</h5><dl>${row('Naturaleza (Catastro)', tipo)}${row('Superficie', `${fmt(p.a)} m²${p.a >= 10000 ? ` (${ha(p.a)})` : ''}`)}${p.r ? row('Polígono / parcela', `${p.pg} / ${p.pc}`) : ''}${row('Perímetro', `≈ ${fmt(Math.round(c.per))} m`)}${row('Edificio registrado', p.e ? 'Sí' : 'No consta')}${row('Núcleo más cercano', `${esc(p.n)}${p.nd > 30 ? ` · a ${fmt(p.nd)} m del edificio más próximo` : ''}`)}${p.r ? row('Distancia al suelo urbano', `≈ ${fmt(p.du)} m desde el centro`) : ''}</dl>
    ${edif ? '<button class="outline pbtn" id="pedif">Ver la ficha del edificio de esta parcela →</button>' : ''}
    <h5>Protecciones y uso del suelo</h5><div id="pinf"></div>
    <p class="note">Consulta en directo a la Junta de Castilla y León${p.r ? ' y al SIGPAC' : ''} en el punto central de la parcela: una protección que solo toque un borde puede no salir.</p>
    <button class="outline pbtn" id="plink">Copiar enlace de esta parcela</button>
    <a class="plnk" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}">Cómo llegar (Google Maps) ↗</a>
    <p class="prov">Dirección General del Catastro – INSPIRE Cadastral Parcels (municipio 40227). No incluye titular ni valor catastral (datos protegidos).</p>`;
  if (edif) $('#pedif').onclick = () => select(rc, false);
  $('#plink').onclick = async () => { const u = `${location.origin}${location.pathname}#${rc}`; try { await navigator.clipboard.writeText(u); toast('Enlace copiado'); } catch (e) { toast(u); } };
  $('#ficha').classList.add('open'); document.body.classList.add('fopen'); $('#ficha .fbody').scrollTop = 0;
  if (fly_) {
    encuadrar(rc);
    // con relieve 3D, al abrir un enlace directo la cámara puede quedarse a cota 0 (pantalla en blanco): se reajusta cuando ya hay terreno
    [3500, 8000].forEach((t) => setTimeout(() => { if (selectedRc === rc && map.getTerrain() && !map.isMoving() && !map.transform.elevation) map.jumpTo({ zoom: map.getZoom() - 0.01 }); }, t));
  } else map.easeTo({ padding: { right: innerWidth < 761 ? 0 : 390 }, duration: 250 });
  informes(p);
}
function pintarParcelas() {
  const orto = $('#ortho').checked, col = ['case', ['==', ['get', 'r'], 1], orto ? '#fff27a' : '#5f7032', orto ? '#ffffff' : '#8a4b1f'];
  if (map.getLayer('par-line')) map.setPaintProperty('par-line', 'line-color', col);
}
async function initParcelas() {
  let d; try { d = await cargarParcelas(); } catch (e) { toast('No se han podido cargar las parcelas del Catastro.'); return; }
  const antes = map.getLayer('pts') ? 'pts' : undefined, vis = { visibility: $('#parcels').checked ? 'visible' : 'none' };
  map.addSource('parcelas', { type: 'geojson', data: d, tolerance: 0.2 });
  map.addLayer({ id: 'par-fill', type: 'fill', source: 'parcelas', minzoom: 13, layout: vis, paint: { 'fill-color': '#000', 'fill-opacity': 0 } }, antes);
  map.addLayer({ id: 'par-line', type: 'line', source: 'parcelas', minzoom: 13, layout: vis, paint: { 'line-color': '#8a4b1f', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.4, 16, 1, 19, 2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.35, 15.5, 0.85] } }, antes);
  map.addLayer({ id: 'par-sel-fill', type: 'fill', source: 'parcelas', filter: ['==', ['get', 'rc'], ''], paint: { 'fill-color': PSEL, 'fill-opacity': 0.35 } }, antes);
  map.addLayer({ id: 'par-sel', type: 'line', source: 'parcelas', filter: ['==', ['get', 'rc'], ''], paint: { 'line-color': PSEL, 'line-width': 3.5 } }, antes);
  pintarParcelas(); if (selectedRc) marcarParcela(selectedRc);
  $('#parcels').addEventListener('change', (e) => ['par-fill', 'par-line'].forEach((l) => map.setLayoutProperty(l, 'visibility', e.target.checked ? 'visible' : 'none')));
  $('#ortho').addEventListener('change', pintarParcelas);
  const por = {}; PARC.list.forEach((p) => { const c = (por[p.n] = por[p.n] || [0, 0]); c[p.r]++; });
  document.querySelectorAll('#nuclei li').forEach((li) => { const n = li.querySelector('span').textContent.replace(' (villa)', ''), c = por[n]; if (c) li.querySelector('span').insertAdjacentHTML('beforeend', `<small style="display:block;color:var(--mut)">${fmt(c[0])} parcelas urbanas · ${fmt(c[1])} rústicas</small>`); });
  const urb = PARC.list.filter((p) => !p.r).length;
  $('#covsum').insertAdjacentHTML('beforeend', `<br><small>${fmt(PARC.list.length)} parcelas del Catastro: ${fmt(urb)} urbanas y ${fmt(PARC.list.length - urb)} rústicas</small>`);
  map.on('mouseenter', 'par-fill', () => { if (!map.getCanvas().style.cursor) map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'par-fill', () => (map.getCanvas().style.cursor = ''));
  map.on('click', (e) => {
    if (window.__urbPick || e.originalEvent.target !== map.getCanvas() || !map.getLayer('par-fill')) return;
    const otras = ['bld', 'pts', 'ads', 'ads-halo', 'photos', 'bld-reh', 'bld-elec'].filter((l) => map.getLayer(l));
    if (map.queryRenderedFeatures(e.point, { layers: otras }).length) return;
    if (document.querySelector('[data-wms]:checked') || $('#pob').checked) return; // con capas de información activas manda su ventana
    const hit = map.queryRenderedFeatures(e.point, { layers: ['par-fill'] })[0];
    if (hit) selectParcel(hit.properties.rc, false);
  });
}
map.on('load', () => { if (map.getLayer('pts')) initParcelas(); else map.once('idle', initParcelas); });

// ---------------------------------------------------------------- subastas municipales (data/subastas.json, lista manual)
let SUBASTAS = [], subastasListas = null;
const cargarSubastas = () => subastasListas || (subastasListas = fetch('data/subastas.json?v=20261215a').then((r) => (r.ok ? r.json() : [])).then((d) => (SUBASTAS = d)).catch(() => []));
const diasPlazo = (s) => { const h = new Date(); return Math.round((new Date(`${s.hasta}T00:00:00`) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 86400000); };
// Avisos del Ayuntamiento (subastas, licitaciones, urbanismo): se ocultan solos al vencer el plazo; si tienen `resultado` siguen 90 días en gris con el resultado.
const TIPOAV = { subasta: ['🔨', 'Subasta municipal', 'En subasta'], licitacion: ['📄', 'Licitación municipal', 'En licitación'], urbanismo: ['🏗️', 'Aviso de urbanismo', 'Urbanismo'] };
const tipoAv = (s) => TIPOAV[s.tipo] || TIPOAV.subasta;
const vigente = (s) => { const d = diasPlazo(s); return d >= 0 || (!!s.resultado && -d <= 90); };
const textoPlazo = (d) => (d < 0 ? 'Plazo cerrado' : d === 0 ? 'Último día' : d === 1 ? 'Queda 1 día' : `Quedan ${d} días`);
function bloqueSubasta(rc) {
  const s = SUBASTAS.find((x) => x.rc === rc && vigente(x)); if (!s) return '';
  const d = diasPlazo(s), dl = (a) => `<dl>${a.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`, ul = (a) => `<ul>${a.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<section class="subasta${d < 0 ? ' cerrada' : ''}"><span class="subtag">${tipoAv(s)[0]} ${s.resultado ? 'Cerrada' : tipoAv(s)[2]} · ${textoPlazo(d)}</span><h4>${esc(s.titulo)}</h4><p>${esc(s.resumen)}</p>${s.resultado ? `<p class="sres"><b>Resultado:</b> ${esc(s.resultado.texto)}${s.resultado.fecha ? ` (${esc(s.resultado.fecha)})` : ''}</p>` : ''}${dl(s.claves || [])}
    ${s.bien ? `<details><summary>El bien</summary>${dl(s.bien)}</details>` : ''}
    ${s.pasos ? `<details><summary>Cómo presentar una oferta</summary>${ul(s.pasos)}</details>` : ''}
    ${s.despues ? `<details><summary>Si te la adjudican</summary>${ul(s.despues)}</details>` : ''}
    ${(s.enlaces || []).map(([t, u]) => `<a class="plnk" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}
    <p class="note">Resumen no oficial de la información del Ayuntamiento y del pliego (expte. 386/2026), consultada el ${esc(s.consultado)}. Mandan el pliego y el anuncio del BOP: confirma el plazo en la Secretaría municipal antes de ofertar.</p></section>`;
}
async function initSubastas() {
  await cargarSubastas(); if (!SUBASTAS.some(vigente)) return;
  try { await cargarParcelas(); } catch (e) { return; }
  SUBASTAS.filter(vigente).forEach((s) => {
    const f = PARC.by.get(s.rc); if (!f) return;
    const d = diasPlazo(s), el = document.createElement('button');
    el.className = `submk${d < 0 ? ' cerrada' : ''}`; el.type = 'button';
    el.setAttribute('aria-label', `${s.titulo}: ver ficha`);
    el.innerHTML = `<span><b>${tipoAv(s)[0]} ${tipoAv(s)[1]}</b><small>${s.resultado ? esc(s.resultado.corto || 'Cerrada') : d < 0 ? 'Plazo cerrado' : `${s.precio ? `${esc(s.precio)} · ` : ''}${textoPlazo(d).toLowerCase()}`}</small></span><i></i>`;
    el.onclick = (ev) => { ev.stopPropagation(); selectParcel(s.rc, true); };
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([f.properties.lo, f.properties.la]).addTo(map);
    map.addSource(`sub-${s.rc}`, { type: 'geojson', data: f });
    const antes = map.getLayer('pts') ? 'pts' : undefined, c = d < 0 ? '#777777' : '#c0261a';
    map.addLayer({ id: `sub-fill-${s.rc}`, type: 'fill', source: `sub-${s.rc}`, paint: { 'fill-color': c, 'fill-opacity': 0.35 } }, antes);
    map.addLayer({ id: `sub-line-${s.rc}`, type: 'line', source: `sub-${s.rc}`, paint: { 'line-color': c, 'line-width': 3 } }, antes);
  });
}
map.on('load', () => { if (map.getLayer('pts')) initSubastas(); else map.once('idle', initSubastas); });

// ---- puntos de recarga de vehículos eléctricos (REVE) ----
(async () => {
  let D;
  try { D = await (await fetch('data/recarga.json?v=20261205a')).json(); } catch (e) { return; }
  let pop = null;
  const reve = (id) => `https://www.mapareve.es/mapa-puntos-recarga/emplazamiento/${encodeURIComponent(id)}`;
  const ficha = (p) => `<div class="rec"><small class="rk">⚡ Punto de recarga eléctrica</small><b>${esc(p.nombre)}</b><div class="rdir">${esc(p.direccion)}</div>
    <ul>${p.tomas.map((t) => `<li><strong>${esc(t.kw)} · ${esc(t.tipo)}</strong><span class="${t.ok ? 'ok' : 'ko'}">${esc(t.estado)}</span></li>`).join('')}</ul>
    <dl><dt>Precio</dt><dd>${esc(p.tarifa)}</dd><dt>Horario</dt><dd>${esc(p.horario)}</dd><dt>Pago</dt><dd>${esc(p.pago)}</dd>
    <dt>Red</dt><dd>${esc(p.red)} · <a href="tel:+34${p.telefono.replace(/\s/g, '')}">${esc(p.telefono)}</a></dd>${p.titular ? `<dt>Titular</dt><dd>${esc(p.titular)}</dd>` : ''}</dl>
    <p class="rlinks"><a href="${reve(p.id)}" target="_blank" rel="noopener">Estado en directo</a><a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Cómo llegar</a></p>
    <small>Estado y precios consultados el ${esc(D.consultado)} en ${esc(D.fuente)}. Pueden haber cambiado.</small></div>`;
  const marcas = D.puntos.map((p) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'recmk';
    el.title = `Recarga eléctrica: ${p.nombre}`; el.setAttribute('aria-label', el.title);
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 5 13.5h5.2L9.5 22 19 9.8h-5.6z"/></svg>';
    el.onclick = (ev) => { ev.stopPropagation(); pop?.remove(); pop = new maplibregl.Popup({ anchor: 'top', offset: 16, maxWidth: '300px', className: 'infopop recpop' }).setLngLat([p.lon, p.lat]).setHTML(ficha(p)).addTo(map);
      map.easeTo({ center: [p.lon, p.lat], offset: [0, -map.getContainer().clientHeight * 0.3], duration: 600 }); };
    return new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lon, p.lat]).addTo(map);
  });
  // de lejos los puntos se pisan: un solo icono con el número, que al pulsarlo acerca el mapa
  const medio = [D.puntos.reduce((s, p) => s + p.lon, 0) / D.puntos.length, D.puntos.reduce((s, p) => s + p.lat, 0) / D.puntos.length];
  const ge = document.createElement('button'); ge.type = 'button'; ge.className = 'recmk';
  ge.title = `${D.puntos.length} puntos de recarga eléctrica: pulsa para acercarte`; ge.setAttribute('aria-label', ge.title);
  ge.innerHTML = `${marcas[0].getElement().innerHTML}<em>${D.puntos.length}</em>`;
  ge.onclick = (ev) => { ev.stopPropagation(); map.easeTo({ center: medio, zoom: 17, duration: 900 }); };
  const grupo = new maplibregl.Marker({ element: ge, anchor: 'center' }).setLngLat(medio).addTo(map);
  const ver = () => {
    const on = $('#recarga').checked, a = marcas[0].getLngLat(), b = marcas[marcas.length - 1].getLngLat(), pa = map.project(a), pb = map.project(b);
    const juntos = Math.hypot(pa.x - pb.x, pa.y - pb.y) < 26;
    marcas.forEach((m) => { m.getElement().style.display = on && !juntos ? '' : 'none'; });
    grupo.getElement().style.display = on && juntos ? '' : 'none';
    if (!on) pop?.remove();
  };
  $('#recarga').addEventListener('change', ver); map.on('move', ver); ver();
})();
