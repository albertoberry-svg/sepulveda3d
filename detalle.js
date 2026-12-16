// Nivel de detalle del mapa: diagnóstico del equipo, recomendación y selector.
//   completo  tejados, fachadas pintadas y casas modeladas a mano
//   liso      los volúmenes con su cubierta, de un solo color, sin fachadas ni ventanas ni puertas
//   basico    los cubos del principio; no se descarga ni se dibuja nada más
export const NIVELES = { completo: 'Completo', liso: 'Sin texturas', basico: 'Básico' };
const AYUDA = { completo: 'Fachadas, tejados y casas dibujadas', liso: 'Formas y cubiertas, de un solo color', basico: 'Cubos sencillos, lo más ligero' };
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin permiso para guardar */ } };

let cacheDiag = null;
export function diagnostica() {
  if (cacheDiag) return cacheDiag;
  const nucleos = navigator.hardwareConcurrency || 0, memoria = navigator.deviceMemory || 0; // la memoria solo la dice Chrome
  const movil = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
  let gpu = '', webgl2 = false, textura = 0;
  try {
    const g = document.createElement('canvas').getContext('webgl2'); webgl2 = !!g;
    if (g) {
      const info = g.getExtension('WEBGL_debug_renderer_info');
      gpu = String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); textura = g.getParameter(g.MAX_TEXTURE_SIZE);
      g.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch (e) { /* sin WebGL */ }
  // prueba rápida de cálculo: un equipo actual la hace en pocas decenas de milisegundos
  const t0 = performance.now(); let x = 0; for (let i = 1; i < 3e6; i++) x += Math.sqrt(i) % 7; const ms = performance.now() - t0 + (x < 0 ? 1 : 0);
  const porPrograma = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  const graficaVieja = /mali-(4\d\d|t\d\d\d)|adreno \(tm\) [34]\d\d|powervr sgx|gma |hd graphics [234]000\b/i.test(gpu);
  const motivos = [];
  let nivel = 'completo';
  if (!webgl2) motivos.push('el navegador no tiene gráficos 3D actuales');
  if (porPrograma) motivos.push('dibuja sin tarjeta gráfica');
  if (memoria && memoria <= 2) motivos.push(`tiene poca memoria (${memoria} GB)`);
  if (nucleos && nucleos <= 2) motivos.push('su procesador es muy sencillo');
  if (ms > 120) motivos.push('calcula despacio');
  if (motivos.length) nivel = 'basico';
  else {
    if (graficaVieja) motivos.push('su tarjeta gráfica es antigua');
    if (textura && textura < 8192) motivos.push('su gráfica es limitada');
    if (movil && ((memoria && memoria <= 4) || (nucleos && nucleos <= 4))) motivos.push('es un móvil de potencia media');
    if (ms > 55) motivos.push('calcula algo despacio');
    if (motivos.length) nivel = 'liso';
  }
  // para enseñar o probar el aviso desde un equipo potente: ?equipo=flojo o ?equipo=medio
  const finge = { flojo: ['basico', 'tiene poca memoria (2 GB)'], medio: ['liso', 'es un móvil de potencia media'] }[new URLSearchParams(location.search).get('equipo')];
  if (finge) { nivel = finge[0]; motivos.length = 0; motivos.push(finge[1]); }
  return (cacheDiag = { nivel, motivos, movil, nucleos, memoria, gpu, ms: Math.round(ms) });
}

// lo elegido por la persona manda; si no ha elegido, lo que aconseja el diagnóstico
export function nivelActual() {
  const forzado = new URLSearchParams(location.search).get('detalle');
  if (NIVELES[forzado]) return forzado;
  const g = lee('detalle');
  if (NIVELES[g] && !new URLSearchParams(location.search).has('equipo')) return g;
  return lee('texturas') === '0' && diagnostica().nivel === 'completo' ? 'liso' : diagnostica().nivel;
}

export function inicia() {
  let nivel = nivelActual(), cargando = null;
  window.__detalle = () => nivel;
  const estilo = document.createElement('style');
  estilo.textContent = `#tejadosbtn,#detmenu button,#detaviso button{font:600 13px system-ui;cursor:pointer;border:1px solid #7b2d1d;background:#fff;color:#7b2d1d;border-radius:99px;padding:8px 13px}
#tejadosbtn{position:fixed;left:12px;top:100px;z-index:6;box-shadow:0 2px 10px rgba(0,0,0,.2)}
#detmenu,#detaviso{position:fixed;z-index:31;background:#fff;border-radius:16px;box-shadow:0 10px 34px rgba(0,0,0,.28);font:13px system-ui;color:#3a2a22}
#detmenu{left:12px;padding:8px;display:grid;gap:6px;width:250px}#detmenu button{text-align:left;border-radius:12px}#detmenu small{display:block;font-weight:400;opacity:.8}
#detmenu button[aria-pressed=true],#detaviso button.si{background:#7b2d1d;color:#fff}
#detaviso{left:50%;transform:translateX(-50%);bottom:84px;width:min(360px,calc(100vw - 24px));padding:16px;box-sizing:border-box}
#detaviso p{margin:0 0 12px;line-height:1.45}#detaviso div{display:flex;gap:8px;flex-wrap:wrap}`;
  document.head.appendChild(estilo);
  const boton = document.createElement('button'); boton.type = 'button'; boton.id = 'tejadosbtn';
  const menu = document.createElement('div'); menu.id = 'detmenu'; menu.hidden = true; menu.style.display = 'none';
  document.body.append(boton, menu);
  const colocar = () => {
    const q = document.querySelector('input[placeholder^="Buscar"]'); if (q) boton.style.top = Math.round(q.getBoundingClientRect().bottom + 16) + 'px';
    menu.style.top = boton.offsetTop + boton.offsetHeight + 6 + 'px';
  };
  const abre = (si) => { menu.hidden = !si; menu.style.display = si ? 'grid' : 'none'; colocar(); };
  const rotulo = () => { boton.textContent = 'Detalle: ' + NIVELES[nivel]; };
  function pinta() {
    menu.replaceChildren(...Object.keys(NIVELES).map((k) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', k === nivel);
      b.innerHTML = `${NIVELES[k]}${k === diagnostica().nivel ? ' · recomendado' : ''}<small>${AYUDA[k]}</small>`;
      b.onclick = () => { elige(k); abre(false); };
      return b;
    }));
  }
  async function carga() {
    if (!cargando) cargando = import('./tejados.js?v=61').catch((e) => { console.error(e); cargando = null; });
    await cargando;
  }
  async function aplica() {
    rotulo();
    if (nivel === 'basico') { document.getElementById('carga')?.remove(); window.__tejados?.pon(nivel); return; }
    if (window.__tejados) { window.__tejados.pon(nivel); return; }
    boton.textContent = 'Cargando…'; await carga(); rotulo(); window.__tejados?.pon(nivel);
  }
  function elige(k) { nivel = k; guarda('detalle', k); document.getElementById('detaviso')?.remove(); aplica(); }
  boton.onclick = () => { pinta(); abre(menu.hidden); };
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== boton) abre(false); });
  addEventListener('resize', colocar); colocar(); setTimeout(colocar, 2000);
  aplica();

  // primera visita en un equipo justo: se le pone lo aconsejado y se le explica, con opción de cambiarlo
  const d = diagnostica();
  if (d.nivel !== 'completo' && (!lee('detalle') || new URLSearchParams(location.search).has('equipo'))) {
    const a = document.createElement('div'); a.id = 'detaviso'; a.setAttribute('role', 'dialog'); a.setAttribute('aria-label', 'Nivel de detalle recomendado');
    a.innerHTML = `<p><b>Hemos mirado tu ${d.movil ? 'móvil' : 'equipo'}:</b> ${d.motivos.join(' y ')}. Para que vaya fluido te recomendamos <b>${NIVELES[d.nivel]}</b> (${AYUDA[d.nivel].toLowerCase()}).</p><div></div>`;
    const si = document.createElement('button'), otro = document.createElement('button');
    si.type = otro.type = 'button'; si.className = 'si'; si.textContent = 'Vale'; otro.textContent = 'Ver otras opciones';
    si.onclick = () => elige(d.nivel);
    otro.onclick = () => { a.remove(); pinta(); abre(true); };
    a.lastChild.append(si, otro); document.body.appendChild(a);
  }
}
