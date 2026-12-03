// Capas de afecciones del suelo (datos: pipeline/afecciones.py). El fichero solo se pide al marcar una casilla.
const map = window.map;
const GRUPOS = { // casilla: [claves del fichero, color]
  'af-cau': [['cz', 'c'], '#2b7bbb'], 'af-rn': [['zec', 'zepa'], '#2e8b57'], 'af-mup': [['m'], '#7a5c1e'], 'af-vp': [['v'], '#c2185b'],
};
let datos = null;
const cargar = () => datos || (datos = fetch('data/afecciones.geojson?v=20261203s').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { datos = null; throw e; }));
async function ver(id, on) {
  const [claves, color] = GRUPOS[id], capas = [`${id}-f`, `${id}-l`];
  if (map.getSource(id)) { capas.forEach((c) => map.setLayoutProperty(c, 'visibility', on ? 'visible' : 'none')); return; }
  if (!on) return;
  const d = await cargar();
  if (map.getSource(id)) return ver(id, document.getElementById(id).checked);
  map.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: d.features.filter((f) => claves.includes(f.properties.k)) }, attribution: 'Afecciones © Junta de Castilla y León' });
  const poligono = ['==', ['geometry-type'], 'Polygon'];
  map.addLayer({ id: capas[0], type: 'fill', source: id, filter: poligono, paint: { 'fill-color': color, 'fill-opacity': id === 'af-vp' ? 0.5 : id === 'af-cau' ? 0.18 : 0.25 } });
  map.addLayer({ id: capas[1], type: 'line', source: id, filter: id === 'af-cau' ? ['==', ['get', 'k'], 'c'] : poligono, paint: { 'line-color': color, 'line-width': id === 'af-cau' ? 2 : 1.4 } });
  ver(id, document.getElementById(id).checked);
}
Object.keys(GRUPOS).forEach((id) => {
  const cb = document.getElementById(id);
  cb.checked = false;
  cb.addEventListener('change', () => {
    const ya = () => ver(id, cb.checked).catch((e) => { console.error(e); cb.checked = false; });
    if (map.isStyleLoaded() || map.getSource(id)) ya(); else map.once('idle', ya);
  });
});
