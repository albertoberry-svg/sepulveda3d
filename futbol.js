// Balón en el campo de fútbol (parcela 8425901VL3782N): ventana con los widgets oficiales de lapreferente.com
// (se actualizan solos; no se copia ni se guarda ningún dato). Solo se cargan al abrir la ventana.
const RC = '8425901VL3782N', POS = [-3.736441, 41.300156];
const LP = 'https://www.lapreferente.com/', FICHA = LP + 'E19340/cd-polideportivo-sepulveda';
const P = 'comp=28159&colorFondo=FFFFFF&colorFondoCabecera=&colorTextoCabecera=FFFFFF&anchoEscudos=22&fontSize=11&favorito=Sep%C3%BAlveda';
const EQ = `${P}&IDequipo=19340`;
// [clave, pestaña, dirección, ancho mínimo]
const TABS = [
  ['res', 'Jornada', `widgetResultados.php?${P}`, 340],
  ['prox', 'Próxima', `widgetResultados.php?${P}&proximaJornada=1`, 340],
  ['clas', 'Clasificación', `widgetClasificacion.php?${P}&ocultaEvolucion=1&ocultaPosicionAnterior=0`, 430],
  ['cal', 'Calendario', `widgetEquipo.php?tipo=calendario&${EQ}&tipoGEP=general`, 520],
  ['plan', 'Plantilla', `widgetEquipo.php?tipo=plantilla&${EQ}`, 640],
];

const modal = document.createElement('div'); modal.id = 'futmodal'; modal.hidden = true;
modal.innerHTML = `<div class="futwin" role="dialog" aria-modal="true" aria-labelledby="futtit">
  <header><div><b id="futtit">⚽ C.D. Polideportivo Sepúlveda</b><small>Primera Provincial Segovia · temporada 2026/2027</small></div><button type="button" class="futx" aria-label="Cerrar">×</button></header>
  <nav>${TABS.map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('')}</nav>
  <div class="futbody"></div>
  <footer>Datos no oficiales de <a href="${FICHA}" target="_blank" rel="noopener">lapreferente.com ↗</a>, cargados en directo desde su web, que usa sus propias cookies y analítica.</footer></div>`;
document.body.appendChild(modal);
const body = modal.querySelector('.futbody');
function ver(k) {
  const [, n, url, w] = TABS.find((t) => t[0] === k);
  modal.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  const f = document.createElement('iframe'); f.title = `${n} · lapreferente.com`; f.referrerPolicy = 'no-referrer';
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.src = LP + url;
  body.replaceChildren(f); body.scrollLeft = 0;
  // Pantalla estrecha: si falta poco ancho se reduce la tabla; si falta mucho, se desliza de lado
  const e = body.clientWidth / w;
  if (e < 1 && e >= 0.8) Object.assign(f.style, { width: `${w}px`, height: `${100 / e}%`, transform: `scale(${e})`, transformOrigin: '0 0' });
  else f.style.minWidth = `${w}px`;
}
const cerrar = () => { modal.hidden = true; body.replaceChildren(); };
modal.querySelector('.futx').onclick = cerrar;
modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });
modal.querySelectorAll('nav button').forEach((b) => (b.onclick = () => ver(b.dataset.k)));

const balon = document.createElement('button'); balon.type = 'button'; balon.className = 'futmk'; balon.dataset.rc = RC;
balon.textContent = '⚽'; balon.title = 'C.D.P. Sepúlveda: resultados, clasificación y plantilla'; balon.setAttribute('aria-label', balon.title);
balon.addEventListener('click', (e) => { e.stopPropagation(); modal.hidden = false; ver('res'); modal.querySelector('.futx').focus(); });
new maplibregl.Marker({ element: balon, anchor: 'center' }).setLngLat(POS).addTo(window.map);
