// Top 5 general (Firebase Realtime Database, ruta juego/top5) con copia local si no hay conexión o permisos.
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const TIMEOUT = 5000;
export const conTiempo = (p, ms = TIMEOUT) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tiempo agotado')), ms))]);
let dbp = null;
export const PRUEBAS = ['localhost', '127.0.0.1'].includes(location.hostname); // en local no se toca el ranking general
export const db = () => dbp || (dbp = (async () => {
  if (PRUEBAS) throw new Error('pruebas en local');
  const cfg = window.FIREBASE_CONFIG; if (!cfg) throw new Error('sin configuración de Firebase');
  const { initializeApp } = await import(FB + 'firebase-app.js'), m = await import(FB + 'firebase-database.js');
  return { m, d: m.getDatabase(initializeApp(cfg, 'juego')) };
})());
let KEY = 'sep3d_top5_v1', RUTA = 'juego/top5';
const locales = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((r) => r && typeof r.t === 'number').slice(0, 5) : []; } catch (e) { return []; } };
const guardaLocal = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* sin almacenamiento */ } };
// El quad tiene una sola tabla para todos sus terrenos. El terreno (c: 0 tramo, 1 arena, 2 dunas, 3 pedregal) viaja en el decimal de las centésimas: 21034.2 = 3:30.34 en dunas.
// Así caben en Firebase con las reglas de siempre (n, t y f) y los récords antiguos, sin decimal, son del tramo.
// Los daños (d) van en el decimal siguiente: 21034.21 = dunas CON daños. Los récords de antes no lo llevan, así que salen SIN DAÑOS sin tocarlos (Alberto, 25-12-2026); la versión anterior del juego los sigue leyendo bien.
const sinC = (t) => Math.floor(t + 1e-3), deC = (t) => Math.round((t - sinC(t)) * 100), conC = (t) => Math.floor(deC(t) / 10), conD = (t) => (deC(t) % 10 ? 1 : 0);
const normaliza = (v) => Object.values(v || {}).filter((r) => r && typeof r.n === 'string' && typeof r.t === 'number').map((r) => ({ n: r.n, t: sinC(r.t) / 100, f: r.f || '', c: conC(r.t), d: conD(r.t) })).sort((a, b) => a.t - b.t).slice(0, 5);
const hoy = () => new Date().toISOString().slice(0, 10);

export const rank = {
  modo: 'local', lista: locales(), error: '',
  async cargar() {
    try { const { m, d } = await db(); const s = await conTiempo(m.get(m.ref(d, RUTA))); this.lista = normaliza(s.val()); this.modo = 'global'; this.error = ''; }
    catch (e) { this.lista = locales(); this.modo = 'local'; this.error = String((e && e.message) || e); }
    return this.lista;
  },
  // Cada coche tiene su propio ranking: el Rally conserva la ruta original; los demás usan juego/top5_<id>.
  async usa(id, var_ = '') { if (var_) { RUTA = 'juego/top5_' + id + var_; KEY = 'sep3d_top5_v1_' + id + var_; this.id = id; this.lista = locales(); this.modo = 'local'; return this.cargar(); } RUTA = id === 'rally' ? 'juego/top5' : 'juego/top5_' + id; KEY = id === 'rally' ? 'sep3d_top5_v1' : 'sep3d_top5_v1_' + id; this.id = id; this.lista = locales(); this.modo = 'local'; return this.cargar(); },
  primero(d, c) { return this.lista.find((r) => (d === undefined || (r.d || 0) === d) && (c === undefined || (r.c || 0) === c)); }, // d: 1 con daños, 0 sin daños; c: terreno; sin ellos, el mejor de todos
  mejor(d, c) { const r = this.primero(d, c); return r ? r.t : 0; },
  califica(t) { return this.lista.length < 5 || t < this.lista[this.lista.length - 1].t; },
  // Guarda el tiempo; devuelve la posición (0-4) en la lista, o -1 si ya no entra.
  async guarda(n, t, c = 0, dn = 0) {
    const cs = Math.round(t * 100), reg = { n, t: +(cs + c / 10 + dn / 100).toFixed(2), f: hoy() };
    if (this.modo === 'global') {
      try {
        const { m, d } = await db();
        const r = await conTiempo(m.runTransaction(m.ref(d, RUTA), (cur) => {
          const arr = Object.values(cur || {}).filter((x) => x && typeof x.n === 'string' && typeof x.t === 'number'); arr.push(reg); arr.sort((a, b) => a.t - b.t);
          const o = {}; arr.slice(0, 5).forEach((x, i) => { o[i] = { n: x.n, t: x.t, f: x.f || hoy() }; }); return o;
        }), 8000);
        if (!r.committed) throw new Error('rechazado');
        this.lista = normaliza(r.snapshot.val()); return this.lista.findIndex((x) => x.n === n && Math.round(x.t * 100) === cs && x.c === c && x.d === dn);
      } catch (e) { this.modo = 'local'; this.error = String((e && e.message) || e); this.lista = locales(); }
    }
    const a = locales(), loc = { n, t: +t.toFixed(2), f: reg.f, c, d: dn }; a.push(loc); a.sort((x, y) => x.t - y.t); const b = a.slice(0, 5); guardaLocal(b); this.lista = b; return b.indexOf(loc);
  },
};
