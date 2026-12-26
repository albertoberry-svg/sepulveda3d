// Top 5 general (Firebase Realtime Database, ruta juego/top5) con copia local si no hay conexión o permisos.
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const TIMEOUT = 5000;
export const conTiempo = (p, ms = TIMEOUT) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tiempo agotado')), ms))]);
let dbp = null;
export const PRUEBAS = ['localhost', '127.0.0.1'].includes(location.hostname); // en local no se toca el ranking general
export const db = () => dbp || (dbp = (async () => {
  if (PRUEBAS) { if (window.__basementira) return window.__basementira; throw new Error('pruebas en local'); }
  const cfg = window.FIREBASE_CONFIG; if (!cfg) throw new Error('sin configuración de Firebase');
  const { initializeApp } = await import(FB + 'firebase-app.js'), m = await import(FB + 'firebase-database.js');
  return { m, d: m.getDatabase(initializeApp(cfg, 'juego')) };
})());
let KEY = 'sep3d_top5_v1', RUTA = 'juego/top5';
const locales = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((r) => r && typeof r.t === 'number') : []; } catch (e) { return []; } };
const guardaLocal = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* sin almacenamiento */ } };
// El quad tiene una sola tabla para todos sus terrenos. El terreno (c: 0 tramo, 1 arena, 2 dunas, 3 pedregal) viaja en el decimal de las centésimas: 21034.2 = 3:30.34 en dunas.
// Así caben en Firebase con las reglas de siempre (n, t y f) y los récords antiguos, sin decimal, son del tramo.
// Los daños (d) van en el decimal siguiente: 21034.21 = dunas CON daños. Los récords de antes no lo llevan, así que salen SIN DAÑOS sin tocarlos (Alberto, 25-12-2026); la versión anterior del juego los sigue leyendo bien.
const sinC = (t) => Math.floor(t + 1e-3), deC = (t) => Math.round((t - sinC(t)) * 100), conC = (t) => Math.floor(deC(t) / 10), conD = (t) => (deC(t) % 10 ? 1 : 0);
const normaliza = (v) => Object.values(v || {}).filter((r) => r && typeof r.n === 'string' && typeof r.t === 'number').map((r) => ({ n: r.n, t: sinC(r.t) / 100, f: r.f || '', c: conC(r.t), d: conD(r.t) })).sort((a, b) => a.t - b.t);
const hoy = () => new Date().toISOString().slice(0, 10);

// Dos tablas por coche (Alberto, 26-12-2026): SIN DAÑOS en la ruta de siempre y CON DAÑOS en la misma acabada en _d, con cinco puestos cada una.
// Los tiempos con daños que ya estaban en la compartida se siguen viendo y se pasan a la suya antes de que otro los empuje fuera. Si las reglas aún no dejan escribir en _d, todo sigue en la compartida.
const igual = (a, b) => a.n === b.n && Math.abs(a.t - b.t) < 0.004 && (a.d || 0) === (b.d || 0) && (a.c || 0) === (b.c || 0), junta = (...L) => { const o = []; for (const r of L.flat()) if (!o.some((q) => igual(q, r))) o.push(r); return o.sort((a, b) => a.t - b.t); };
const crudos = (v) => Object.values(v || {}).filter((x) => x && typeof x.n === 'string' && typeof x.t === 'number'), cinco = (a) => { const o = {}, v = new Set(); let i = 0; for (const x of a.sort((p, q) => p.t - q.t)) { const k = x.n + '|' + x.t; if (i > 4 || v.has(k)) continue; v.add(k); o[i++] = { n: x.n, t: x.t, f: x.f || hoy() }; } return o; };
const mete = async (m, d, ruta, cambia) => { const r = await conTiempo(m.runTransaction(m.ref(d, ruta), (cur) => cinco(cambia(crudos(cur)))), 8000); if (!r.committed) throw new Error('rechazado'); return normaliza(r.snapshot.val()); };
export const rank = {
  modo: 'local', lista: locales(), error: '',
  tabla(d) { return this.lista.filter((r) => (r.d || 0) === (d ? 1 : 0)).slice(0, 5); }, // los cinco primeros con (1) o sin (0) daños
  async cargar() {
    const ru = RUTA; try { const { m, d } = await db(), [s, q] = await Promise.all([conTiempo(m.get(m.ref(d, ru))), conTiempo(m.get(m.ref(d, ru + '_d'))).catch(() => null)]); if (ru !== RUTA) return this.lista; this.lista = junta(normaliza(s.val()), q ? normaliza(q.val()) : []); this.modo = 'global'; this.error = ''; }
    catch (e) { if (ru !== RUTA) return this.lista; this.lista = junta(locales()); this.modo = 'local'; this.error = String((e && e.message) || e); }
    return this.lista;
  },
  // Cada coche tiene su propio ranking: el Rally conserva la ruta original; los demás usan juego/top5_<id>.
  async usa(id, var_ = '') { if (var_) { RUTA = 'juego/top5_' + id + var_; KEY = 'sep3d_top5_v1_' + id + var_; } else { RUTA = id === 'rally' ? 'juego/top5' : 'juego/top5_' + id; KEY = id === 'rally' ? 'sep3d_top5_v1' : 'sep3d_top5_v1_' + id; } this.id = id; this.lista = junta(locales()); this.modo = 'local'; return this.cargar(); },
  primero(d, c) { return this.lista.find((r) => (d === undefined || (r.d || 0) === d) && (c === undefined || (r.c || 0) === c)); }, // d: 1 con daños, 0 sin daños; c: terreno; sin ellos, el mejor de todos
  mejor(d, c) { const r = this.primero(d, c); return r ? r.t : 0; },
  califica(t, d = 0) { const L = this.tabla(d); return L.length < 5 || t < L[4].t; },
  // Guarda el tiempo; devuelve la posición (0-4) en su tabla, o -1 si ya no entra.
  async guarda(n, t, c = 0, dn = 0) {
    const cs = Math.round(t * 100), reg = { n, t: +(cs + c / 10 + dn / 100).toFixed(2), f: hoy() }, puesto = () => this.tabla(dn).findIndex((x) => x.n === n && Math.round(x.t * 100) === cs && (x.c || 0) === c);
    if (this.modo === 'global') {
      try {
        const { m, d } = await db(), suya = RUTA + '_d'; let A = [], B = [], aparte = true;
        if (dn) { try { B = await mete(m, d, suya, (a) => [...a, reg]); } catch (e) { console.warn('tabla con daños', e); aparte = false; A = await mete(m, d, RUTA, (a) => [...a, reg]); } if (aparte) A = normaliza((await conTiempo(m.get(m.ref(d, RUTA)))).val()); }
        else { const viejos = crudos((await conTiempo(m.get(m.ref(d, RUTA)))).val()).filter((x) => conD(x.t)); try { B = viejos.length ? await mete(m, d, suya, (a) => [...a, ...viejos]) : normaliza((await conTiempo(m.get(m.ref(d, suya)))).val()); } catch (e) { aparte = false; } A = await mete(m, d, RUTA, (a) => [...(aparte ? a.filter((x) => !conD(x.t) || !viejos.some((v) => v.n === x.n && v.t === x.t)) : a), reg]); }
        this.lista = junta(A, B); return puesto();
      } catch (e) { this.modo = 'local'; this.error = String((e && e.message) || e); }
    }
    this.lista = junta(locales(), [{ n, t: +t.toFixed(2), f: reg.f, c, d: dn }]); this.lista = junta(this.tabla(0), this.tabla(1)); guardaLocal(this.lista); return puesto();
  },
};
