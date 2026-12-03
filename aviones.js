// Aviones en directo sobre el término de Sepúlveda (adsb.lol, ODbL) a través de un intermediario (sepulveda3d/aviones/).
// Entre consulta y consulta cada avión avanza según su rumbo y velocidad: la posición dibujada es estimada.
const API = 'https://sepulveda-aviones.alberto-617.workers.dev/'; // intermediario en Cloudflare (aviones/worker.js)
const SEP = [-3.744, 41.2985];
const map = window.map, cb = document.getElementById('aviones');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n) => Math.round(n).toLocaleString('es-ES');
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.32 * Math.cos(41.3 * Math.PI / 180), (a[1] - b[1]) * 110.9);
// solo se pintan los aviones que están dentro del término municipal (pipeline/termino.py)
const dentroDe = (anillo, [x, y]) => anillo.reduce((d, [xa, ya], i) => { const [xb, yb] = anillo[(i + anillo.length - 1) % anillo.length]; return (ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa ? !d : d; }, false);
const TERMINO = await fetch('data/termino.json').then((r) => r.json());
const enTermino = (p) => TERMINO.some((a) => dentroDe(a, p));
const rumbo = (g) => ['norte', 'nordeste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round(g / 45) % 8];

arrancar();

function arrancar() {
  const vivos = new Map(); // hex -> { a, mk, base: ms de la posición, abierto }
  let t = null, elegido = null;
  let chips = document.getElementById('vivochips');
  if (!chips) { chips = document.createElement('div'); chips.id = 'vivochips'; document.body.appendChild(chips); }
  const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'avchip'; chip.className = 'vchip'; chip.hidden = true; chips.prepend(chip);
  const caja = document.createElement('div'); caja.id = 'avcaja'; caja.className = 'vcaja'; caja.hidden = true; document.body.appendChild(caja);
  const cerrar = () => { caja.hidden = true; elegido = null; marcar(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  document.addEventListener('cajaviva', (e) => { if (e.detail !== 'avion') cerrar(); });

  const posicion = (v) => { // estimada: como mucho 4 minutos por delante del último dato
    const { a } = v, s = Math.min((Date.now() - v.base) / 1000, 240), m = (a.gs || 0) * 0.5144 * s, r = (a.track || 0) * Math.PI / 180;
    return [a.lon + m * Math.sin(r) / (111320 * Math.cos(a.lat * Math.PI / 180)), a.lat + m * Math.cos(r) / 110900];
  };
  const marcar = () => vivos.forEach((v, h) => v.mk.getElement().classList.toggle('on', h === elegido));
  const quitar = (h) => { vivos.get(h)?.mk.remove(); vivos.delete(h); if (h === elegido) cerrar(); };
  function mover() {
    let n = 0;
    vivos.forEach((v, h) => {
      if (Date.now() - v.base > 420000) { quitar(h); return; }
      const p = posicion(v), aqui = enTermino(p);
      v.mk.setLngLat(p);
      if (aqui !== v.puesto) { if (aqui) v.mk.addTo(map); else v.mk.remove(); v.puesto = aqui; }
      if (aqui) n++;
    });
    chip.hidden = !n || !cb.checked;
    if (n) chip.textContent = `✈️ ${n === 1 ? '1 avión' : `${n} aviones`} sobre Sepúlveda`;
    const v = vivos.get(elegido); if (v && !caja.hidden) caja.querySelector('.avdist').textContent = `a ${num(km(posicion(v), SEP))} km de la villa`;
  }
  function crear(a) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'avmk';
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z"/></svg>';
    const mk = new maplibregl.Marker({ element: el, rotationAlignment: 'map' }).setLngLat([a.lon, a.lat]);
    el.addEventListener('click', (e) => { e.stopPropagation(); ficha(a.hex); });
    return mk; // se añade al mapa cuando entra en el término
  }
  async function ficha(hex) {
    const v = vivos.get(hex); if (!v) return; document.dispatchEvent(new CustomEvent('cajaviva', { detail: 'avion' })); elegido = hex; marcar();
    const a = v.a, nombre = a.flight || a.mat || hex.toUpperCase();
    const fila = (k, x) => (x ? `<div><span>${k}</span><b>${x}</b></div>` : '');
    const sube = a.vs > 250 ? 'subiendo' : a.vs < -250 ? 'bajando' : 'nivelado';
    caja.innerHTML = `<header><div><b>✈️ Vuelo ${esc(nombre)}</b><small class="avdist"></small></div><button type="button" aria-label="Cerrar">×</button></header>
      <div class="avruta"><small>Buscando ruta…</small></div>
      <div class="avdatos">${fila('Avión', `<i class="avtipo">${esc(a.t || 'sin dato')}</i>`)}${fila('Matrícula', esc(a.mat))}${fila('Altitud', typeof a.alt === 'number' ? `${num(a.alt * 0.3048)} m · ${sube}` : '')}${fila('Velocidad', a.gs ? `${num(a.gs * 1.852)} km/h` : '')}${fila('Rumbo', a.track != null ? `${num(a.track)}° (${rumbo(a.track)})` : '')}</div>
      <p>Posición estimada entre actualizaciones. Datos: <a href="https://adsb.lol" target="_blank" rel="noopener">adsb.lol</a> (ODbL); ruta y modelo: <a href="https://www.adsbdb.com" target="_blank" rel="noopener">adsbdb</a>.</p>`;
    caja.querySelector('header button').onclick = cerrar; caja.hidden = false; mover();
    const pide = (u) => fetch(u, { referrerPolicy: 'no-referrer' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [ru, av] = await Promise.all([a.flight ? pide(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(a.flight)}`) : null, pide(`https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(hex)}`)]);
    if (elegido !== hex) return;
    const f = ru?.response?.flightroute, n = av?.response?.aircraft;
    const punto = (p) => `<div><b>${esc(p.iata_code || p.icao_code)}</b><small>${esc(p.municipality || p.name)}</small></div>`;
    caja.querySelector('.avruta').innerHTML = f ? `<small class="avcia">${esc(f.airline?.name || '')}</small><div class="avod">${punto(f.origin)}<span>→</span>${punto(f.destination)}</div><small>Ruta habitual de ese número de vuelo: puede no ser la de hoy.</small>` : '<small>No hay ruta pública para este vuelo.</small>';
    if (n?.type) caja.querySelector('.avtipo').textContent = `${n.manufacturer || ''} ${n.type}`.trim();
  }
  chip.onclick = () => {
    const b = new maplibregl.LngLatBounds(SEP, SEP); TERMINO.flat().forEach((p) => b.extend(p));
    map.fitBounds(b, { padding: 90, pitch: 0, bearing: 0, maxZoom: 12, duration: 1400 });
  };
  async function consultar() {
    clearTimeout(t); if (!cb.checked || document.hidden) return;
    let espera = 180;
    try {
      const d = await (await fetch(API, { referrerPolicy: 'strict-origin-when-cross-origin' })).json();
      espera = Math.max(30, (d.ttl || 180) - (d.edad || 0) + 3);
      if (!d.error) {
        const hay = new Set();
        d.ac.forEach((a) => {
          hay.add(a.hex);
          const base = d.ts - (a.visto || 0) * 1000 + (Date.now() - d.ts - (d.edad || 0) * 1000); // corrige el reloj del visitante
          const v = vivos.get(a.hex);
          if (v) Object.assign(v, { a, base }); else vivos.set(a.hex, { a, base, mk: crear(a) });
          vivos.get(a.hex).mk.setRotation(a.track || 0);
          vivos.get(a.hex).mk.getElement().title = `Vuelo ${a.flight || a.mat || a.hex}`;
        });
        [...vivos.keys()].filter((h) => !hay.has(h)).forEach(quitar);
      }
    } catch (e) { console.warn('aviones no disponibles', e.message); }
    mover(); t = setTimeout(consultar, espera * 1000);
  }
  cb.addEventListener('change', () => { if (cb.checked) consultar(); else { clearTimeout(t); [...vivos.keys()].forEach(quitar); mover(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) consultar(); });
  setInterval(() => { if (!document.hidden && vivos.size) mover(); }, 1000);
  cb.checked = true; consultar();
}
