// Texturas ya cargadas que en una pantalla de móvil sobran: se reducen antes de subirlas a la gráfica y se sueltan sus copias (Alberto, 26-12-2026: su iPhone se quedaba en el 91 % de la carga).
// La pantalla del móvil se pinta a unos 1300 × 600. Los lienzos que se redibujan en marcha llevan userData.vivo y no se tocan; los que esperan una imagen, userData.espera hasta que llega.
// 29-12-2026: topes más bajos, los lienzos fijos también se reducen y se sueltan, y lo que piloto y copiloto tienen igual se comparte (la página pasaba de 1.250 MB en el iPhone simulado).
const TOPES = [[/arboles3/, 0.9e6], [/publico\./, 0.6e6], [/(arcadas|reloj|plazuela|queda)_ac/, 0.45e6], [/asfalto|cielo|hierba|pintadas/, 9e6], [/_an\.|_n\./, 0.17e6], [/_bc\./, 0.2e6]];
const GENTE = /^(young_|eyebrow|brown_eye|shoes|int_mono)/, LIENZO = 0.36e6, LAMINA = 0.55e6; // LAMINA: carteles altos, que se leen de cerca
const esLienzo = (i) => i instanceof HTMLCanvasElement, esFoto = (i) => i instanceof HTMLImageElement, esMapa = (i) => !!window.ImageBitmap && i instanceof ImageBitmap;
const nada = () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; };
// normales en 4 bytes en vez de 12: en el móvil no se distingue, y ahorra en la gráfica y en la página. No toca lo que se deforma en marcha (fuera), ni mallas con formas
export function compacta(scene, THREE, fuera = []) {
  const no = new Set(), YA = new Map(); let mb = 0; for (const o of fuera) o?.traverse((q) => q.geometry && no.add(q.geometry));
  scene.traverse((o) => { const g = o.geometry, a = g?.attributes?.normal; if (!a || no.has(g) || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.itemSize !== 3 || !(a.array instanceof Float32Array) || a.usage !== THREE.StaticDrawUsage || Object.keys(g.morphAttributes).length) return;
    let b = YA.get(a); if (!b) { const A = a.array, B = new Int8Array(a.count * 4); for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) B[i * 4 + k] = Math.max(-127, Math.min(127, Math.round(A[i * 3 + k] * 127))); b = new THREE.BufferAttribute(B, 4, true); b.onUploadCallback = a.onUploadCallback; YA.set(a, b); mb += a.count * 8 / 1048576; } g.setAttribute('normal', b); });
  return Math.round(mb);
}
// huella de una imagen: para saber si dos con el mismo nombre son la misma
const huella = (i) => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 24, 24); return g.getImageData(0, 0, 24, 24).data.join(); };
export function encoge(T) {
  const quita = new Set(), iguales = new Map(), nuevos = new Map(); let n = 0, juntas = 0;
  for (const [t] of T) { const s = t.source, i = s && s.data; if (!esMapa(i) || !t.name || s.__ya || !i.width) continue; const k = t.name + '|' + i.width + 'x' + i.height, L = iguales.get(k); if (!L) { iguales.set(k, [s]); continue; } if (L.includes(s)) continue; s.__h ||= huella(i); const q = L.find((o) => (o.__h ||= huella(o.data)) === s.__h); if (q) { t.source = q; juntas++; } else L.push(s); }
  for (const [t, clase] of T) { const s = t.source, i = s && s.data, lienzo = esLienzo(i), foto = esFoto(i), mapa = esMapa(i); if (!i || s.__ya || !(lienzo || foto || mapa) || t.userData.vivo || t.userData.espera) continue;
    if (nuevos.has(i)) { s.data = nuevos.get(i); s.__ya = true; t.dispose(); t.needsUpdate = true; quita.add(s); continue; } // dos texturas con el mismo lienzo
    const w = i.width, h = i.height, src = foto ? i.src : ''; if (!w || !h) continue; s.__ya = true;
    const m = Math.max(w, h), tope = clase === 'cartel' ? w * h * Math.min(1, (320 / m) ** 2) : clase === 'mata' ? w * h * Math.min(1, (512 / m) ** 2) : lienzo ? Math.min(t.userData.tope || 9e6, h > w * 1.6 ? LAMINA : LIENZO) : GENTE.test(t.name) ? 0.07e6 : clase === 'coche' ? 0.5e6 : (TOPES.find(([r]) => r.test(src)) || [0, 0.3e6])[1], e = Math.sqrt(tope / (w * h)); if (clase === 'fija' || e >= 0.95) { quita.add(s); continue; }
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); nuevos.set(i, c); t.dispose(); s.data = c; t.needsUpdate = true; n++; quita.add(s); }
  for (const i of nuevos.keys()) { if (i.close) i.close(); else if (esLienzo(i)) i.width = i.height = 1; }
  return { n, juntas, suelta() { const D = new Set(); for (const s of quita) { const i = s.data; if (esFoto(i)) { s.data = nada(); i.src = ''; } else if (esMapa(i)) { s.data = nada(); D.add(i); } else if (esLienzo(i)) D.add(i); } for (const i of D) { if (i.close) i.close(); else i.width = i.height = 1; } quita.clear(); } };
}
