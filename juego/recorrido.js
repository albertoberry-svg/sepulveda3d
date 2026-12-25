// El recorrido del récord publicado, para que la liebre sea la del récord en las mismas condiciones, la haya corrido quien la haya corrido (Alberto, 26-12-2026).
// Firebase, juego/liebres/<condiciones>: m = { n, t (centésimas), f } y s = recorrido comprimido. Las condiciones son las de condic() en juego.js: coche, terreno y «_d» si es con daños.
// Las reglas solo dejan escribir si el tiempo mejora el que hay. En local no se toca la base: para probar, window.__liebres = {} hace de base de datos.
import { db, conTiempo, PRUEBAS } from './ranking.js?v=74';
const RUTA = 'juego/liebres/', CADA = 60000, M = new Map(), PIDE = new Map();
const puede = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
const pasa = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
// por columnas y en diferencias, enteros de largo variable y deflate: una carrera de seis minutos ocupa unas decenas de kB
export async function empaqueta(f, p) {
  const o = [], v = (n) => { let z = n < 0 ? -2 * n - 1 : 2 * n; while (z > 127) { o.push(z % 128 + 128); z = Math.floor(z / 128); } o.push(z); }; v(f.length / 7); v(p.length);
  for (let c = 0; c < 7; c++) { let a = 0, d = 0; for (let i = c; i < f.length; i += 7) { const e = f[i] - a; v(e - d); d = e; a = f[i]; } }
  let a = 0; for (const x of p) { v(x - a); a = x; }
  const b = await pasa(new Uint8Array(o), new CompressionStream('deflate')); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s);
}
export async function desempaqueta(s) {
  const b = await pasa(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), new DecompressionStream('deflate')); let i = 0;
  const v = () => { let z = 0, k = 1, c; do { if (i >= b.length) throw new Error('recorrido cortado'); c = b[i++]; z += (c & 127) * k; k *= 128; } while (c > 127); return z % 2 ? -(z + 1) / 2 : z / 2; };
  const n = v(), m = v(); if (!(n > 2 && n < 7000 && m >= 0 && m < 4000)) throw new Error('recorrido raro'); const f = new Array(n * 7), p = new Array(m);
  for (let c = 0; c < 7; c++) { let a = 0, d = 0; for (let j = 0; j < n; j++) { d += v(); a += d; f[j * 7 + c] = a; } }
  let a = 0; for (let j = 0; j < m; j++) p[j] = a += v(); if (![...f, ...p].every((x) => Math.abs(x) < 1e6)) throw new Error('recorrido raro'); return { f, p };
}
const lee = async (k, h) => { if (PRUEBAS) return window.__liebres?.[k]?.[h] ?? null; const { m, d } = await db(); return (await conTiempo(m.get(m.ref(d, RUTA + k + '/' + h)), 9000)).val(); };
const casa = (d, t) => Math.abs(d.f.length / 7 - t * 10) < 40; // una muestra por décima: si no cuadra con el tiempo, no vale
export const RECO = {
  vale: false, // la base deja leer los recorridos (si faltan las reglas nuevas, no se promete guardar nada)
  // lo que se sabe ya de esas condiciones: { n, t, f, p } o nada
  sabe: (k) => M.get(k) || null,
  // pregunta por el récord de esas condiciones (como mucho una vez por minuto); true si trae algo nuevo
  async trae(k, ya = false) {
    if ((PRUEBAS && !window.__liebres) || !puede() || (!ya && Date.now() - (PIDE.get(k) || 0) < CADA)) return false; PIDE.set(k, Date.now());
    try { const c = await lee(k, 'm'); RECO.vale = true; if (!c || typeof c.t !== 'number' || typeof c.n !== 'string') return M.delete(k); const t = c.t / 100; if (M.get(k)?.t === t) return false;
      const d = await desempaqueta(await lee(k, 's')); if (!casa(d, t)) throw new Error('recorrido que no cuadra'); M.set(k, { n: c.n, t, dia: c.f || '', f: d.f, p: d.p }); return true; }
    catch (e) { console.warn('liebre del récord', k, e.message || e); return false; }
  },
  // guarda el recorrido de un récord; d = { t, f, p }
  async sube(k, n, d) {
    if (!puede() || !d || !casa(d, d.t) || (M.get(k) && M.get(k).t <= d.t)) return false; const r = { m: { n, t: Math.round(d.t * 100), f: new Date().toISOString().slice(0, 10) } };
    try { r.s = await empaqueta(d.f, d.p); if (PRUEBAS) { if (!window.__liebres) return false; const v = window.__liebres[k]; if (v && v.m.t <= r.m.t) throw new Error('no mejora'); window.__liebres[k] = r; } else { const { m, d: base } = await db(); await conTiempo(m.set(m.ref(base, RUTA + k), r), 15000); }
      M.set(k, { n, t: r.m.t / 100, dia: r.m.f, f: d.f, p: d.p }); return true; }
    catch (e) { console.warn('liebre sin publicar', k, e.message || e); PIDE.delete(k); return false; }
  },
};
