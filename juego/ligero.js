// Versión ligera para móviles y tabletas: el sistema cierra la página si pasa de cierta memoria. Mismo juego, con texturas y coches más pequeños (mat/m/, los hace taller_blender/movil.py) y el pueblo detallado solo junto a la carretera.
// Para probarla en un ordenador: ?ligero   Para saltársela en un móvil: ?completo
const s = location.search, lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, pon = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sin permiso */ } };
export const LIGERO = /[?&]ligero\b/.test(s) || (!/[?&]completo\b/.test(s) && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1100);
export const MAT = LIGERO ? 'mat/m/' : 'mat/';
// si la vez anterior la página se cerró sola mientras cargaba, se sabe en qué punto (al salir o recargar a propósito se borra la marca)
const K = 'sep3d_juego_cargando'; export const CAIDA = LIGERO ? lee(K) : null; pon(K, null);
export const apunta = (t) => { if (LIGERO) pon(K, t); };
addEventListener('pagehide', () => pon(K, null));
// lista de números que crece sin gastar de más (una lista normal ocupa el doble o el triple)
export class Lista { constructor() { this.a = new Float32Array(192); this.length = 0; } push(...v) { const n = this.length + v.length; if (n > this.a.length) { const b = new Float32Array(Math.max(n, Math.ceil(this.a.length * 1.6))); b.set(this.a); this.a = b; } this.a.set(v, this.length); this.length = n; } sale() { const r = this.a.slice(0, this.length); this.a = null; return r; } }
// una vez en la gráfica, la copia de las mallas fijas sobra
export function sueltaMallas(objs) { for (const o of objs) { const g = o.geometry; if (!g || o.isInstancedMesh) continue; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); const f = function () { this.array = null; }; for (const a of Object.values(g.attributes)) if (a.onUpload) a.onUpload(f); if (g.index) g.index.onUpload(f); } }
// texturas ya cargadas que en una pantalla de móvil sobran: se reducen antes de subirlas. Devuelve cómo soltar las copias cuando ya estén en la gráfica
export function encoge(T) {
  const hechas = [], quita = [];
  for (const [t, clase] of T) { const s = t.source, i = s && s.data; if (!i || s.__ya || !(i instanceof HTMLCanvasElement || i instanceof HTMLImageElement || (window.ImageBitmap && i instanceof ImageBitmap))) continue; s.__ya = true;
    const w = i.width, h = i.height, max = clase === 'cartel' ? 320 : clase === 'mata' ? 512 : 2048, e = max / Math.max(w, h); if (clase === 'fija' || e >= 1) { if (i instanceof HTMLImageElement) quita.push(s); continue; }
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); if (i.close) i.close(); else if (i instanceof HTMLCanvasElement) i.width = i.height = 1; t.dispose(); s.data = c; t.needsUpdate = true; hechas.push(s); quita.push(s); }
  return { n: hechas.length, suelta() { for (const s of quita) { const i = s.data; if (i instanceof HTMLImageElement) { const c = document.createElement('canvas'); c.width = c.height = 1; s.data = c; i.src = ''; } else if (i instanceof HTMLCanvasElement) i.width = i.height = 1; } } };
}
