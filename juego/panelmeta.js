// Pantalla de meta: el resumen (tiempos y factura del taller) arriba y el cuadro del récord, o el de volver a jugar, justo debajo. Nunca uno encima del otro (Alberto, 26-12-2026).
// Prueba de más grande a más pequeño hasta que cabe: normal, apretado y, en el móvil tumbado, los dos lado a lado.
export function crearPanelMeta({ $, activa }) {
  const msg = $('msg'), sub = $('sub'), cajas = [$('nombre'), $('otra')], B = document.body, MODOS = ['mnormal', 'mprieta', 'mlado']; let puesto = false;
  const pon = (e, k, v) => e.style.setProperty(k, v, 'important'), quita = (e, ...ks) => ks.forEach((k) => e.style.removeProperty(k));
  function limpia() { if (!puesto) return; puesto = false; B.classList.remove('enmeta', ...MODOS); for (const e of [msg, sub, ...cajas]) quita(e, 'top', 'transform', 'left', 'right', 'margin'); cajas[0].style.top = '60%'; cajas[1].style.top = '62%'; }
  function coloca() {
    if (!activa()) return limpia(); puesto = true; B.classList.add('enmeta'); const caja = cajas.find((c) => !c.hidden), W = innerWidth, H = innerHeight, aire = 10;
    for (const m of MODOS) {
      if (m === 'mlado' && W < H) break; B.classList.remove(...MODOS); B.classList.add(m); for (const e of [sub, ...cajas]) quita(e, 'left', 'right', 'margin', 'transform');
      const hm = msg.offsetHeight, hs = sub.offsetHeight, hc = caja ? caja.offsetHeight : 0, lado = m === 'mlado' && caja, alto = hm + aire + (lado ? Math.max(hs, hc) : hs + (caja ? aire + hc : 0));
      const y0 = Math.max(m === 'mnormal' && W < 700 ? 188 : 8, Math.min(H * 0.12, (H - alto) / 2)); /* en el móvil de pie, por debajo del crono y del mapa */ pon(msg, 'top', y0 + 'px'); pon(sub, 'top', y0 + hm + aire + 'px');
      if (caja) { pon(caja, 'top', y0 + hm + aire + (lado ? 0 : hs + aire) + 'px'); if (lado) { const ws = sub.offsetWidth, wc = caja.offsetWidth, x0 = Math.max(8, (W - ws - wc - aire) / 2); pon(sub, 'left', x0 + 'px'); pon(sub, 'right', 'auto'); pon(sub, 'margin', '0'); pon(caja, 'left', x0 + ws + aire + 'px'); pon(caja, 'transform', 'none'); } else pon(caja, 'transform', 'translateX(-50%)'); }
      if (y0 + alto <= H - 8) break;
    }
  }
  const o = new MutationObserver(coloca); for (const c of cajas) o.observe(c, { attributes: true, attributeFilter: ['hidden'] }); for (const e of [msg, sub]) o.observe(e, { childList: true, subtree: true, characterData: true }); addEventListener('resize', coloca);
  return { coloca, limpia };
}
