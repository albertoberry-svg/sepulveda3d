// Estación Espacial Internacional en directo: posición y órbita de wheretheiss.at, pedidas desde el navegador del visitante.
const API = 'https://api.wheretheiss.at/v1/satellites/25544';
const SEP = [-3.744, 41.2985], RT = 6371;
const map = window.map, cb = document.getElementById('iss');
const rad = (g) => (g * Math.PI) / 180, gra = (r) => (r * 180) / Math.PI;
const num = (n) => Math.round(n).toLocaleString('es-ES');
const rumbo = (g) => ['norte', 'nordeste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(g / 45) % 8];

// contorno aproximado (unos 20 km) de España: la estación solo se pinta mientras la sobrevuela
const ESPANA = [
  [[-9.3, 43], [-8.4, 43.5], [-7.7, 43.8], [-5.8, 43.65], [-4, 43.45], [-1.8, 43.4], [-1.4, 43.1], [-0.7, 42.9], [0.7, 42.85], [1.7, 42.5], [3.2, 42.45], [3.3, 41.9], [2.2, 41.35], [0.9, 41], [0.2, 40], [-0.3, 39.5], [0.2, 38.75], [-0.5, 38.3], [-0.7, 37.6], [-1.6, 37.4], [-2.2, 36.7], [-4.4, 36.7], [-5.35, 36.1], [-6, 36.2], [-6.4, 36.8], [-7.4, 37.2], [-7.45, 37.6], [-7, 38], [-7.35, 38.45], [-7, 39], [-7.5, 39.65], [-6.9, 39.65], [-6.85, 40.3], [-6.9, 41], [-6.2, 41.6], [-6.6, 41.95], [-8.2, 41.9], [-8.9, 41.87]],
  [[1.1, 38.6], [4.4, 39.6], [4.4, 40.15], [3, 40], [1.1, 39.15]], // Baleares
  [[-18.2, 27.6], [-13.3, 28.7], [-13.3, 29.3], [-14.3, 29.3], [-18.2, 29]], // Canarias
];
const dentroDe = (anillo, x, y) => anillo.reduce((d, [xa, ya], i) => { const [xb, yb] = anillo[(i + anillo.length - 1) % anillo.length]; return (ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa ? !d : d; }, false);
const sobreEspana = (p) => ESPANA.some((a) => dentroDe(a, p.longitude, p.latitude));

function desdeSepulveda(p) {
  const f1 = rad(SEP[1]), f2 = rad(p.latitude), dl = rad(p.longitude - SEP[0]);
  const c = Math.acos(Math.min(1, Math.max(-1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl))));
  const altura = gra(Math.atan2(Math.cos(c) - RT / (RT + p.altitude), Math.sin(c)));
  const az = (gra(Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl))) + 360) % 360;
  const sol = gra(Math.asin(Math.sin(f1) * Math.sin(rad(p.solar_lat)) + Math.cos(f1) * Math.cos(rad(p.solar_lat)) * Math.cos(rad(SEP[0] - p.solar_lon))));
  return { km: c * RT, altura, az, sol };
}
function cielo(p, o) {
  if (o.altura < 0) return 'Ahora mismo está <b>por debajo del horizonte</b>: desde Sepúlveda no se ve.';
  const donde = `hacia el <b>${rumbo(o.az)}</b>, a ${num(o.altura)}° sobre el horizonte`;
  if (o.sol > -6) return `Está pasando sobre nosotros (${donde}), pero <b>hay demasiada luz</b> para verla a simple vista.`;
  if (p.visibility === 'eclipsed') return `Está pasando (${donde}), pero va <b>por la sombra de la Tierra</b> y no brilla.`;
  return `🔭 <b>¡Mira al cielo!</b> Está ${donde}${o.altura < 10 ? ' (muy baja: cerros y casas pueden taparla)' : ''}. Parece una estrella muy brillante que se mueve y no parpadea.`;
}

let chips = document.getElementById('vivochips');
if (!chips) { chips = document.createElement('div'); chips.id = 'vivochips'; document.body.appendChild(chips); }
const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'isschip'; chip.className = 'vchip'; chip.hidden = true; chips.appendChild(chip);
const caja = document.createElement('div'); caja.id = 'isscaja'; caja.className = 'vcaja'; caja.hidden = true; document.body.appendChild(caja);
caja.innerHTML = `<header><div><b>🛰️ Estación Espacial Internacional</b><small>ISS · posición en directo</small></div><button type="button" aria-label="Cerrar">×</button></header>
  <p class="isscielo"></p><div class="avdatos issdatos"></div>
  <button type="button" class="outline issver">Ver dónde está ahora</button>
  <h6>Qué es</h6><p class="isstxt">Un laboratorio habitado desde el año 2000, del tamaño de un campo de fútbol, de Estados Unidos, Rusia, Europa, Japón y Canadá. Da una vuelta a la Tierra cada hora y media, unas 16 al día. La línea del mapa es su recorrido: continua, lo ya recorrido; a trazos, por donde va a pasar en los próximos 45 minutos.</p>
  <p>Horas de los próximos pasos visibles: <a href="https://spotthestation.nasa.gov" target="_blank" rel="noopener">Spot the Station (NASA) ↗</a>. Datos: <a href="https://wheretheiss.at" target="_blank" rel="noopener">wheretheiss.at</a>.</p>`;

const el = document.createElement('button'); el.type = 'button'; el.className = 'issmk'; el.title = 'Estación Espacial Internacional'; el.setAttribute('aria-label', el.title);
el.innerHTML = '<svg viewBox="0 0 48 32" aria-hidden="true"><path class="p" d="M2 3h6v11H2zM10 3h6v11h-6zM32 3h6v11h-6zM40 3h6v11h-6zM2 18h6v11H2zM10 18h6v11h-6zM32 18h6v11h-6zM40 18h6v11h-6z"/><path class="c" d="M4 14.500h40v3H4zM20 9h8v14h-8zM22 5h4v22h-4z"/></svg><span>ISS</span>';
const mk = new maplibregl.Marker({ element: el });
let puesto = false, ultima = null, t = null, orbitaDe = 0, orbita = null;

const cerrar = () => (caja.hidden = true);
caja.querySelector('header button').onclick = cerrar;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
document.addEventListener('cajaviva', (e) => { if (e.detail !== 'iss') cerrar(); });
const abrir = () => { document.dispatchEvent(new CustomEvent('cajaviva', { detail: 'iss' })); caja.hidden = false; pintar(); };
const ir = () => { if (ultima) map.flyTo({ center: [ultima.longitude, ultima.latitude], zoom: sobreEspana(ultima) ? 4.3 : 2.2, pitch: 0, bearing: 0, duration: 2200, offset: [0, innerWidth < 761 && !caja.hidden ? -Math.round(innerHeight * 0.16) : 0] }); };
el.addEventListener('click', (e) => { e.stopPropagation(); abrir(); });
chip.onclick = () => { abrir(); ir(); };
caja.querySelector('.issver').onclick = ir;

function pintar() {
  if (!ultima) return;
  const o = desdeSepulveda(ultima);
  chip.textContent = '🛰️ ¡La Estación Espacial sobrevuela España!';
  if (caja.hidden) return;
  caja.querySelector('.isscielo').innerHTML = cielo(ultima, o);
  const fila = (k, x) => `<div><span>${k}</span><b>${x}</b></div>`;
  caja.querySelector('.issdatos').innerHTML = fila('Distancia (sobre el mapa)', `${num(o.km)} km de la villa`) + fila('Altura', `${num(ultima.altitude)} km`) + fila('Velocidad', `${num(ultima.velocity)} km/h`)
    + fila('Está sobre', `${Math.abs(ultima.latitude).toFixed(1).replace('.', ',')}° ${ultima.latitude >= 0 ? 'N' : 'S'}, ${Math.abs(ultima.longitude).toFixed(1).replace('.', ',')}° ${ultima.longitude >= 0 ? 'E' : 'O'}`)
    + fila('Le da el sol', ultima.visibility === 'eclipsed' ? 'no: es de noche allí' : 'sí');
}

// longitudes seguidas (sin salto en el meridiano 180) tomando como referencia la posición actual
function trazar() {
  if (!orbita || !ultima || !map.getSource('iss-orbita')) return;
  const junto = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360);
  const ahora = ultima.timestamp, antes = orbita.filter((p) => p.timestamp < ahora), luego = orbita.filter((p) => p.timestamp > ahora);
  const seguir = (lista) => { let ref = ultima.longitude; return lista.map((p) => { ref = junto(p.longitude, ref); return [ref, p.latitude]; }); };
  const yo = [ultima.longitude, ultima.latitude];
  const linea = (fut, c) => ({ type: 'Feature', properties: { fut }, geometry: { type: 'LineString', coordinates: c } });
  map.getSource('iss-orbita').setData({ type: 'FeatureCollection', features: [linea(0, [...seguir(antes.reverse()).reverse(), yo]), linea(1, [yo, ...seguir(luego)])] });
}
function capas() {
  if (map.getSource('iss-orbita')) return;
  map.addSource('iss-orbita', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  const color = '#7b2ff7';
  map.addLayer({ id: 'iss-pasado', type: 'line', source: 'iss-orbita', filter: ['==', ['get', 'fut'], 0], paint: { 'line-color': color, 'line-width': 2, 'line-opacity': 0.45 } });
  map.addLayer({ id: 'iss-futuro', type: 'line', source: 'iss-orbita', filter: ['==', ['get', 'fut'], 1], paint: { 'line-color': color, 'line-width': 2.5, 'line-dasharray': [2, 2] } });
}
async function pideOrbita() {
  orbitaDe = Date.now();
  const ahora = Math.floor(Date.now() / 1000), ts = Array.from({ length: 40 }, (_, i) => ahora - 2700 + i * 150);
  try {
    const trozos = await Promise.all([0, 10, 20, 30].map(async (i) => { const r = await fetch(`${API}/positions?timestamps=${ts.slice(i, i + 10).join(',')}`, { referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(`error ${r.status}`); return r.json(); }));
    orbita = trozos.flat(); trazar();
  } catch (e) { orbitaDe = Date.now() - 840000; console.warn('órbita no disponible', e.message); }
}
function quitar() { mk.remove(); puesto = false; chip.hidden = true; for (const id of ['iss-pasado', 'iss-futuro']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); }
async function consultar() {
  clearTimeout(t); if (!cb.checked || document.hidden) return;
  let espera = 5000;
  try {
    const r = await fetch(API, { referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(`error ${r.status}`);
    const d = await r.json(); if (!cb.checked) return;
    ultima = d; mk.setLngLat([d.longitude, d.latitude]);
    if (sobreEspana(d)) {
      if (!puesto) { mk.addTo(map); puesto = true; }
      chip.hidden = false;
      try { capas(); for (const id of ['iss-pasado', 'iss-futuro']) map.setLayoutProperty(id, 'visibility', 'visible'); } catch { /* el mapa aún no está listo: se reintenta en la próxima consulta */ }
      if (Date.now() - orbitaDe > 900000) pideOrbita();
      trazar();
    } else {
      if (puesto) quitar();
      if (caja.hidden && desdeSepulveda(d).km > 3000) espera = 30000; // lejos: basta con mirar de vez en cuando
    }
    pintar();
  } catch (e) { espera = 60000; console.warn('estación espacial no disponible', e.message); if (!ultima || Date.now() / 1000 - ultima.timestamp > 120) quitar(); }
  clearTimeout(t); t = setTimeout(consultar, espera);
}
cb.addEventListener('change', () => { if (cb.checked) consultar(); else { clearTimeout(t); quitar(); cerrar(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) consultar(); });
cb.checked = true; consultar();
