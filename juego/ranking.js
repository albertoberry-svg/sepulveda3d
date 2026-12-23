// Top 5 general (Firebase Realtime Database, ruta juego/top5) con copia local si no hay conexión o permisos.
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const TIMEOUT = 5000;
const conTiempo = (p, ms = TIMEOUT) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tiempo agotado')), ms))]);
let dbp = null;
const PRUEBAS = ['localhost', '127.0.0.1'].includes(location.hostname); // en local no se toca el ranking general
const db = () => dbp || (dbp = (async () => {
  if (PRUEBAS) throw new Error('pruebas en local');
  const cfg = window.FIREBASE_CONFIG; if (!cfg) throw new Error('sin configuración de Firebase');
  const { initializeApp } = await import(FB + 'firebase-app.js'), m = await import(FB + 'firebase-database.js');
  return { m, d: m.getDatabase(initializeApp(cfg, 'juego')) };
})());
let KEY = 'sep3d_top5_v1', RUTA = 'juego/top5';
const locales = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((r) => r && typeof r.t === 'number').slice(0, 5) : []; } catch (e) { return []; } };
const guardaLocal = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* sin almacenamiento */ } };
const normaliza = (v) => Object.values(v || {}).filter((r) => r && typeof r.n === 'string' && typeof r.t === 'number').map((r) => ({ n: r.n, t: r.t / 100, f: r.f || '' })).sort((a, b) => a.t - b.t).slice(0, 5);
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
  mejor() { return this.lista.length ? this.lista[0].t : 0; },
  califica(t) { return this.lista.length < 5 || t < this.lista[this.lista.length - 1].t; },
  // Guarda el tiempo; devuelve la posición (0-4) en la lista, o -1 si ya no entra.
  async guarda(n, t) {
    const reg = { n, t: Math.round(t * 100), f: hoy() };
    if (this.modo === 'global') {
      try {
        const { m, d } = await db();
        const r = await conTiempo(m.runTransaction(m.ref(d, RUTA), (cur) => {
          const arr = Object.values(cur || {}).filter((x) => x && typeof x.n === 'string' && typeof x.t === 'number'); arr.push(reg); arr.sort((a, b) => a.t - b.t);
          const o = {}; arr.slice(0, 5).forEach((x, i) => { o[i] = { n: x.n, t: x.t, f: x.f || hoy() }; }); return o;
        }), 8000);
        if (!r.committed) throw new Error('rechazado');
        this.lista = normaliza(r.snapshot.val()); return this.lista.findIndex((x) => x.n === n && Math.round(x.t * 100) === reg.t);
      } catch (e) { this.modo = 'local'; this.error = String((e && e.message) || e); this.lista = locales(); }
    }
    const a = locales(), loc = { n, t: +t.toFixed(2), f: reg.f }; a.push(loc); a.sort((x, y) => x.t - y.t); const b = a.slice(0, 5); guardaLocal(b); this.lista = b; return b.indexOf(loc);
  },
};
