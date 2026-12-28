// Fotogramas por segundo reales, a la vista: en carrera, arriba junto a los botones de pausa y Menú; en el menú, junto al contador de jugadores. Nunca sobre la carretera. (Alberto, 28-12-2026: antes era tan pequeño que no lo veía)
export function crearFps() {
  const e = document.createElement('div'), nu = document.createElement('b'), un = document.createElement('span'); e.id = 'fps'; e.setAttribute('aria-hidden', 'true'); un.textContent = 'FPS'; e.append(nu, un); let n = 0, t0 = 0, antes = -1, sitio = '';
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `#fps{position:fixed;z-index:6;display:flex;align-items:baseline;gap:4px;font:800 21px/1 'Avenir Next Condensed','Arial Narrow',system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:4px 8px 3px;border-radius:5px;background:rgba(8,11,14,.72);pointer-events:none;text-shadow:0 1px 3px #000;visibility:hidden}#fps span{font-size:.62em;color:#fff;letter-spacing:.04em}body.touch #fps{font-size:17px;padding:3px 6px 2px;background:rgba(8,11,14,.5)}body.vista #fps{display:none}` }));
  document.body.append(e); const pon = (o) => { const k = JSON.stringify(o); if (k === sitio) return; sitio = k; Object.assign(e.style, { position: 'fixed', left: 'auto', right: 'auto', top: 'auto', bottom: 'auto' }, o); };
  const caja = (id) => { const b = document.getElementById(id)?.getBoundingClientRect(); return b && b.width ? b : null; };
  return { get valor() { return Math.max(0, antes); },
    paso(ahora, corre) { // una vez por imagen pintada
      if (document.hidden) { n = 0; t0 = 0; return; } if (!t0) { t0 = ahora; n = 0; return; } n++; const d = ahora - t0; if (d < 500) return;
      const v = Math.round(n * 1000 / d); n = 0; t0 = ahora; if (v !== antes) { antes = v; nu.textContent = v; nu.style.color = v >= 45 ? '#8ff0a8' : v >= 28 ? '#ffd36b' : '#ff8d7d'; }
      let b, ver = true; // en carrera, a la izquierda del botón de pausa (o del micrófono, si se juega en línea); si ahí no cabe (móvil en vertical), justo debajo
      if (corre && (b = caja('pausab') && (caja('onlm') || caja('pausab')))) { const w = e.offsetWidth, h = e.offsetHeight, x = b.left - 8 - w, libre = innerWidth > 700 && ![...document.querySelectorAll('#hud .cur, #hud .cur *, #hud .tie')].some((q) => { const c = q.getBoundingClientRect(); return c.width && c.height && c.right > x - 4 && c.left < b.left && c.top < b.bottom && c.bottom > b.top; });
        if (libre) pon({ left: Math.round(x) + 'px', top: Math.round(b.top + (b.height - h) / 2) + 'px' }); else pon({ left: Math.round(b.right - w) + 'px', top: Math.round(b.bottom + 5) + 'px' }); }
      else if (!corre && (b = caja('jugando'))) pon({ left: Math.round(b.right + 8) + 'px', top: Math.round(b.top + (b.height - e.offsetHeight) / 2) + 'px' });
      else ver = false;
      const q = ver ? 'visible' : 'hidden'; if (e.style.visibility !== q) e.style.visibility = q; } };
}
