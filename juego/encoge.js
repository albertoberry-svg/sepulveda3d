// Texturas ya cargadas que en una pantalla de móvil sobran: se reducen antes de subirlas a la gráfica y se sueltan sus copias (Alberto, 26-12-2026: su iPhone se quedaba en el 91 % de la carga).
// La pantalla del móvil se pinta a unos 1300 × 600. Un lienzo solo se toca si quien lo hizo le puso userData.tope (píxeles como mucho): los que se redibujan en marcha no lo llevan.
const TOPES = [[/arboles3/, 1.5e6], [/publico\./, 1.05e6], [/(arcadas|reloj|plazuela|queda)_ac/, 1.05e6], [/asfalto|cielo|hierba|pintadas/, 9e6], [/_an\.|_n\./, 0.3e6], [/_bc\./, 0.3e6]];
export function encoge(T) {
  const hechas = [], quita = [];
  for (const [t, clase] of T) { const s = t.source, i = s && s.data, lienzo = i instanceof HTMLCanvasElement, foto = i instanceof HTMLImageElement; if (!i || s.__ya || !(lienzo || foto || (window.ImageBitmap && i instanceof ImageBitmap)) || (lienzo && !t.userData.tope && clase !== 'cartel' && clase !== 'mata')) continue; s.__ya = true;
    const w = i.width, h = i.height, src = foto ? i.src : ''; if (!w || !h) continue;
    const m = Math.max(w, h), tope = clase === 'cartel' ? w * h * Math.min(1, (320 / m) ** 2) : clase === 'mata' ? w * h * Math.min(1, (512 / m) ** 2) : lienzo ? t.userData.tope : clase === 'coche' ? 0.8e6 : (TOPES.find(([r]) => r.test(src)) || [0, 0.6e6])[1], e = Math.sqrt(tope / (w * h)); if (clase === 'fija' || e >= 0.95) { if (foto || lienzo) quita.push(s); continue; }
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); if (i.close) i.close(); else if (lienzo) i.width = i.height = 1; t.dispose(); s.data = c; t.needsUpdate = true; hechas.push(s); quita.push(s); }
  return { n: hechas.length, suelta() { for (const s of quita) { const i = s.data; if (i instanceof HTMLImageElement) { const c = document.createElement('canvas'); c.width = c.height = 1; s.data = c; i.src = ''; } else if (i instanceof HTMLCanvasElement) i.width = i.height = 1; } quita.length = 0; } };
}
