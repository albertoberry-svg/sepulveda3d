// Patrocinador: carga el logotipo y prepara sus dos texturas, sponsor_logo_albedo (color) y sponsor_logo_alpha (recorte).
// Orden de búsqueda en rally2/patrocinador/: sponsor_logo.svg y, si no existe, sponsor_logo.png
import * as THREE from 'three';
import { LIGERO } from '../ligero.js?v=2';
const lee = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// en el ordenador cada logotipo se prepara una sola vez y lo comparten los coches; en el móvil no, porque allí se borra al cambiar de coche
const HECHOS = {};
export function cargaLogo(base = new URL('patrocinador/', import.meta.url).href, nombre = 'sponsor_logo') { if (LIGERO) return prepara(base, nombre); const k = base + nombre; return (HECHOS[k] ||= prepara(base, nombre).then((q) => { if (!q) delete HECHOS[k]; return q; })); }
async function prepara(base, nombre) {
  let im = null; for (const n of [nombre + '.svg', nombre + '.png']) { try { const r = await fetch(base + n, { cache: 'no-cache' }); if (!r.ok) continue; const b = await r.blob(), u = URL.createObjectURL(n.endsWith('svg') ? new Blob([await b.text()], { type: 'image/svg+xml' }) : b); im = await lee(u); URL.revokeObjectURL(u); break; } catch (e) { console.warn('logotipo', n, e); } }
  if (!im) return null;
  const a0 = (im.naturalWidth || 600) / (im.naturalHeight || 150), TM = LIGERO ? 1024 : 2048, W = a0 >= 1 ? TM : Math.round(TM * a0), H = Math.round(W / a0), t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const D = g.getImageData(0, 0, W, H), d = D.data;
  // si viene con fondo liso (sin transparencia), se le quita
  const esq = [0, W - 1, (H - 1) * W, H * W - 1].map((i) => i * 4); if (esq.every((i) => d[i + 3] > 250 && Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) < 24)) { const [r, v, z] = d; for (let i = 0; i < d.length; i += 4) d[i + 3] = Math.max(0, Math.min(255, (Math.hypot(d[i] - r, d[i + 1] - v, d[i + 2] - z) - 14) * 6)); }
  // se recorta el aire sobrante para que el logotipo aproveche la zona
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) return null; g.putImageData(D, 0, 0);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, m = Math.round(h * 0.03) + 2, lz = () => { const c = document.createElement('canvas'); c.width = w + 2 * m; c.height = h + 2 * m; return c; }, ca = lz(), cb = lz(), ga = ca.getContext('2d'), gb = cb.getContext('2d'); 
  ga.drawImage(t, x0, y0, w, h, m, m, w, h); const p = ga.getImageData(0, 0, ca.width, ca.height), q = gb.createImageData(ca.width, ca.height); let sr = 0, sg = 0, sb = 0, n = 0; for (let i = 0; i < p.data.length; i += 4) if (p.data[i + 3] > 200) { sr += p.data[i]; sg += p.data[i + 1]; sb += p.data[i + 2]; n++; } sr /= n; sg /= n; sb /= n;
  for (let i = 0; i < p.data.length; i += 4) { const al = p.data[i + 3]; q.data[i] = q.data[i + 1] = q.data[i + 2] = al; q.data[i + 3] = 255; if (al < 8) { p.data[i] = sr; p.data[i + 1] = sg; p.data[i + 2] = sb; } p.data[i + 3] = 255; } ga.putImageData(p, 0, 0); gb.putImageData(q, 0, 0);
  const tx = (c, n, srgb) => { const o = new THREE.CanvasTexture(c); o.name = n; o.flipY = false; if (srgb) o.colorSpace = THREE.SRGBColorSpace; o.anisotropy = 8; o.wrapS = o.wrapT = THREE.ClampToEdgeWrapping; return o; }; return { albedo: tx(ca, nombre + '_albedo', true), alpha: tx(cb, nombre + '_alpha', false), aspecto: ca.width / ca.height };
}
// encaja el logotipo entero y centrado en una zona de proporción "zona" (ancho/alto) sin deformarlo
export const encaja = (geo, zona, logo) => { const u = geo.attributes.uv, kx = Math.max(1, zona / logo), ky = Math.max(1, logo / zona); for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + (u.getX(i) - 0.5) * kx, 0.5 + (u.getY(i) - 0.5) * ky); u.needsUpdate = true; };
