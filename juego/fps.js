// Fotogramas por segundo reales, en pequeño y semitransparente: dentro del mapa (realista) o justo debajo de él (pixel), donde no tapa la carretera. (Alberto, 28-12-2026)
export function crearFps() {
  const e = document.createElement('div'); e.id = 'fps'; e.setAttribute('aria-hidden', 'true'); let n = 0, t0 = 0, antes = '', suelto = true;
  e.style.cssText = 'position:fixed;z-index:6;font:700 11px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.3px;opacity:.8;padding:2px 4px;border-radius:3px;background:rgba(8,11,14,.42);pointer-events:none;text-shadow:0 1px 3px #000;visibility:hidden'; document.body.append(e);
  return { get valor() { return parseInt(antes) || 0; },
    paso(ahora, ver) { // una vez por imagen pintada
      if (document.hidden) { n = 0; t0 = 0; return; } if (!t0) { t0 = ahora; n = 0; return; } n++; const d = ahora - t0; if (d < 500) return;
      const v = Math.round(n * 1000 / d), s = v + ' FPS'; n = 0; t0 = ahora; if (s !== antes) { antes = e.textContent = s; e.style.color = v >= 45 ? '#8ff0a8' : v >= 28 ? '#ffd36b' : '#ff8d7d'; }
      const m = document.querySelector('.map.placa'); if (m && suelto) { m.append(e); suelto = false; Object.assign(e.style, { position: 'absolute', left: '7px', bottom: '6px' }); }
      if (suelto) { const b = document.getElementById('mini')?.getBoundingClientRect(); if (b && b.width) { e.style.right = Math.round(innerWidth - b.right) + 'px'; e.style.top = Math.round(b.bottom + 6) + 'px'; } }
      const q = ver ? 'visible' : 'hidden'; if (e.style.visibility !== q) e.style.visibility = q; } };
}
