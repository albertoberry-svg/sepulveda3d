// Caudal del Duratón en Sepúlveda (estación de aforo EA012). Se pide a SIRCA Duero (CHD) en cada pulsación; no se guarda nada.
const BASE = 'https://sirca.chduero.es/api/gauges/EA012', FICHA = 'https://sirca.chduero.es/fichas/EA012';
const POS = [-3.737698, 41.300674];
const dec = (n, d = 2) => (typeof n === 'number' ? n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const fecha = (t, o) => new Date(t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', ...o });
const TEND = { b: '↘ bajando', s: '↗ subiendo', e: '→ estable' };

const modal = document.createElement('div'); modal.id = 'caumodal'; modal.hidden = true;
modal.innerHTML = '<div class="capwin cauwin" role="dialog" aria-modal="true" aria-labelledby="cautit"><header><b id="cautit">💧 Río Duratón en Sepúlveda</b><button type="button" aria-label="Cerrar">×</button></header><div class="capbody" aria-live="polite"></div></div>';
document.body.appendChild(modal);
const body = modal.querySelector('.capbody');
let turno = 0;
const cerrar = () => { modal.hidden = true; turno++; };
modal.querySelector('header button').onclick = cerrar;
modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });

const pide = async (u) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(u, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: c.signal }); if (!r.ok) throw new Error(`error ${r.status}`); return await r.json(); }
  finally { clearTimeout(t); }
};

function grafica(p) {
  if (!p || p.length < 2) return '';
  const W = 360, H = 90, v = p.map((x) => x.value), min = Math.min(...v), max = Math.max(...v), t0 = p[0].timeStamp, dt = p[p.length - 1].timeStamp - t0 || 1;
  const y = (n) => H - 6 - ((n - min) / (max - min || 1)) * (H - 12);
  const linea = p.map((x) => `${(((x.timeStamp - t0) / dt) * W).toFixed(1)},${y(x.value).toFixed(1)}`).join(' ');
  const dia = (s) => fecha(s * 1000, { day: 'numeric', month: 'short' });
  return `<h6>Caudal de los últimos 7 días</h6><svg class="caugraf" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Entre ${dec(min)} y ${dec(max)} metros cúbicos por segundo"><polygon points="0,${H} ${linea} ${W},${H}"/><polyline points="${linea}"/></svg>
    <div class="caueje"><span>${dia(t0)}</span><span>mín. ${dec(min)} · máx. ${dec(max)} m³/s</span><span>${dia(t0 + dt)}</span></div>`;
}

async function abrir() {
  const yo = ++turno;
  modal.hidden = false; modal.querySelector('header button').focus();
  body.innerHTML = '<p class="caumsg">Consultando la estación en directo…</p>';
  const pie = `<p class="caupie">Fuente: <a href="${FICHA}" target="_blank" rel="noopener">SIRCA Duero · Confederación Hidrográfica del Duero ↗</a>, estación de aforo EA012. Datos automáticos, sin validar. No sirven como aviso de emergencia: en caso de riesgo, 112.</p>`;
  try {
    const [d, h] = await Promise.all([pide(BASE), pide(`${BASE}/historical?period=7days&tagName=EA012_EAQU01`).catch(() => null)]);
    if (yo !== turno) return;
    const de = (l, n) => (l || []).find((x) => x.name === n);
    const q = de(d.realtimeData, 'Caudal'), n = de(d.realtimeData, 'Nivel'), e = de(d.statisticalData, 'Caudal');
    if (!q && !n) throw new Error('sin lecturas');
    const ref = q || n, min = Math.max(0, Math.round((Date.now() - new Date(ref.datetime)) / 60000));
    const nivelAviso = [q, n].reduce((m, x) => {
      const t = x?.thresholds; if (!t) return m;
      return Math.max(m, [t.warning1, t.warning2, t.warning3].filter((u) => u > 0 && x.value >= u).length);
    }, 0);
    const dato = (t, x, u, d2) => `<div><small>${t}</small><b>${dec(x?.value, d2)} <i>${u}</i></b><span>${TEND[x?.trend] || ''}</span></div>`;
    const fila = (k, x) => (typeof x === 'number' ? `<div><span>${k}</span><b>${dec(x)} m³/s</b></div>` : '');
    body.innerHTML = `<div class="cauahora">${dato('Caudal', q, 'm³/s')}${dato('Nivel del agua', n, 'm')}</div>
      <p class="cauestado a${nivelAviso}">${nivelAviso ? `⚠️ Por encima del umbral de aviso ${nivelAviso} de 3` : '✅ Por debajo de los umbrales de aviso'}${q?.thresholds?.warning1 ? ` <small>(el primero: ${dec(q.thresholds.warning1, 0)} m³/s o ${dec(n?.thresholds?.warning1)} m)</small>` : ''}</p>
      <p class="caupie">Última lectura: <b>${fecha(ref.datetime, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b> (hace ${min < 90 ? `${min} min` : `${Math.round(min / 60)} h`})${min > 180 ? ' · <b>la estación lleva un rato sin enviar datos</b>' : ''}</p>
      ${grafica(h?.points?.[0]?.points)}
      ${e ? `<h6>Para comparar (caudal)</h6><div class="avdatos">${fila('Media de ayer', e.avgPrevDay)}${fila('Media de este mes', e.avgCurrMonth)}${fila('Mínimo del año', e.minYear)}${fila('Máximo del año', e.maxYear)}${fila('Media del año anterior', e.avgPrevYear)}</div>` : ''}
      <button type="button" class="outline cauver">📍 Ver la estación en el mapa</button>${pie}`;
    body.querySelector('.cauver').onclick = () => { cerrar(); window.verEstacion(); };
  } catch (err) {
    if (yo !== turno) return;
    body.innerHTML = `<p class="caumsg">Ahora mismo no se puede leer la estación (${err.name === 'AbortError' ? 'tarda demasiado en responder' : 'el servicio no responde'}).</p><button type="button" class="outline cauver">Reintentar</button>${pie}`;
    body.querySelector('.cauver').onclick = abrir;
  }
}

// la gota de la estación está siempre en el mapa; al alejar se aparta un poco para no tapar el balón del campo de fútbol
const el = document.createElement('button'); el.type = 'button'; el.className = 'futmk caumk'; el.textContent = '💧'; el.title = 'Caudal del Duratón (estación de aforo)'; el.setAttribute('aria-label', el.title);
el.addEventListener('click', (ev) => { ev.stopPropagation(); abrir(); });
const marca = new maplibregl.Marker({ element: el }).setLngLat(POS).addTo(window.map);
const apartar = () => marca.setOffset(window.map.getZoom() < 15.2 ? [-24, -14] : [0, 0]);
window.map.on('zoom', apartar); apartar();
window.verEstacion = () => {
  if (!document.getElementById('layers').hidden) document.getElementById('layersbtn').click();
  window.map.flyTo({ center: POS, zoom: 16, pitch: 45, duration: 1600 });
};
document.getElementById('caudalbtn').addEventListener('click', abrir);
