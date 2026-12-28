// Conexión entre los jugadores de una partida (Alberto, 26-12-2026). Una sala es un árbol pequeño de datos que todos leen y escriben.
// En la web va por Firebase (juego/salas/CÓDIGO); en localhost, entre ventanas del mismo navegador, sin tocar internet. Las dos ofrecen lo mismo.
import { db, PRUEBAS, conTiempo } from './ranking.js?v=75';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin las que se confunden: I, O, 0 y 1
export const codigoNuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => LETRAS[n % LETRAS.length]).join('');
export const codigoBueno = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{6}$/.test(c) ? c : ''; };
const trozos = (r) => r.split('/').filter(Boolean);
const lee = (T, r) => { let q = T; for (const k of trozos(r)) { if (q === null || typeof q !== 'object') return null; q = q[k] ?? null; } return q; };
const mete = (T, r, v) => { const K = trozos(r); let q = T; const pila = []; for (const k of K.slice(0, -1)) { if (q[k] === null || typeof q[k] !== 'object') { if (v === null) return; q[k] = {}; } pila.push([q, k]); q = q[k]; } const u = K[K.length - 1]; if (v === null || v === undefined) delete q[u]; else q[u] = v; for (const [o, k] of pila.reverse()) if (!Object.keys(o[k]).length) delete o[k]; }; // como Firebase: lo vacío no existe

function ventanas(K) { // entre ventanas del mismo navegador
  const ch = new BroadcastChannel(K), O = new Set(), mias = new Set(), carga = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } }; let T = carga();
  const avisa = (r) => { for (const o of O) if (!o.r || o.r === r || r.startsWith(o.r + '/') || o.r.startsWith(r + '/')) o.f(lee(T, o.r)); };
  const aplica = (r, v) => { mete(T, r, v); avisa(r); }; ch.onmessage = ({ data: [r, v] }) => aplica(r, v);
  const guarda = (r, v) => navigator.locks.request(K, () => { const G = carga(); mete(G, r, v); if (Object.keys(G).length) localStorage.setItem(K, JSON.stringify(G)); else localStorage.removeItem(K); });
  const R = { local: true, async ajusta() { return 0; }, hora: () => Date.now(), pon(r, v) { aplica(r, v); ch.postMessage([r, v]); return guarda(r, v); }, vivo(r, v) { mete(T, r, v); ch.postMessage([r, v]); },
    reclama: (r, v) => navigator.locks.request(K, () => { const G = carga(); if (lee(G, r) !== null) return false; mete(G, r, v); localStorage.setItem(K, JSON.stringify(G)); aplica(r, v); ch.postMessage([r, v]); return true; }),
    borra() { T = {}; localStorage.removeItem(K); }, async trae(r) { return lee(T, r); }, oye(r, f) { const o = { r, f }; O.add(o); queueMicrotask(() => O.has(o) && f(lee(T, r))); return () => O.delete(o); },
    alIrse(r) { mias.add(r); }, cancela(r) { mias.delete(r); }, conexion(f) { queueMicrotask(() => f(true)); return () => {}; },
    cierra() { O.clear(); removeEventListener('pagehide', adios); setTimeout(() => ch.close(), 300); } };
  const adios = () => { const G = carga(); for (const r of mias) { mete(G, r, null); ch.postMessage([r, null]); } if (Object.keys(G).some((k) => k !== 'c')) localStorage.setItem(K, JSON.stringify(G)); else localStorage.removeItem(K); }; addEventListener('pagehide', adios); return R;
}
async function internet(B) {
  const { m, d } = await conTiempo(db(), 12000), ref = (r) => m.ref(d, r ? B + r : B.slice(0, -1)), Q = [], mias = new Set(); let dif = 0, fino = 0; Q.push(m.onValue(m.ref(d, '.info/serverTimeOffset'), (s) => { if (!fino) dif = s.val() || 0; }));
  const mal = (e) => { console.warn('sala', e?.message || e); };
  // Hora común (Alberto, 28-12-2026). La que da Firebase al conectar sale atrasada si el equipo está ocupado cargando el juego (hasta 2 s medidos), y entonces los demás no veían su coche.
  // Aquí se mide con varias idas y vueltas y vale la más rápida. r: un sitio de la sala que admite { g, t }. Devuelve el margen de error en ms.
  async function ajusta(r, n = 7) { let M = null; for (let i = 0; i < n; i++) { try { const a = Date.now(); await conTiempo(m.set(ref(r), { g: 0, t: m.serverTimestamp() }), 4000); const b = Date.now(), v = (await conTiempo(m.get(ref(r)), 4000)).val()?.t; if (typeof v === 'number' && (!M || b - a < M.rt)) M = { rt: b - a, dif: v - (a + b) / 2 }; } catch (e) { mal(e); break; } await new Promise((ok) => setTimeout(ok, 90)); } m.set(ref(r), null).catch(mal); if (M && (!fino || M.rt < fino * 1.5 || Math.abs(M.dif - dif) > 400)) { dif = M.dif; fino = M.rt; } return M ? M.rt / 2 : null; }
  return { local: false, ajusta, get fino() { return fino; }, hora: () => Date.now() + dif, pon: (r, v) => m.set(ref(r), v), vivo(r, v) { m.set(ref(r), v).catch(mal); }, async reclama(r, v) { const t = await m.runTransaction(ref(r), (a) => (a === null ? v : undefined)); return t.committed; }, borra: () => m.remove(m.ref(d, B.slice(0, -1))).catch(mal),
    async trae(r) { return (await conTiempo(m.get(ref(r)), 9000)).val(); }, oye(r, f, no) { const q = m.onValue(ref(r), (s) => f(s.val()), (e) => { mal(e); no?.(e); }); Q.push(q); return q; },
    alIrse(r) { mias.add(r); m.onDisconnect(ref(r)).remove().catch(mal); }, cancela(r) { mias.delete(r); m.onDisconnect(ref(r)).cancel().catch(mal); }, conexion(f) { const q = m.onValue(m.ref(d, '.info/connected'), (s) => f(!!s.val())); Q.push(q); return q; }, cierra() { Q.forEach((q) => q()); Q.length = 0; for (const r of [...mias]) this.cancela(r); /* si no, al cerrar el navegador borraría a quien ocupe luego su sitio */ } };
}
export const abreRed = (cod) => (PRUEBAS ? Promise.resolve(ventanas('sep3d_sala_' + cod)) : internet('juego/salas/' + cod + '/'));
// La lista de partidas públicas (juego/publicas/CÓDIGO): la escribe quien organiza cada una y la lee quien abre «Jugar en línea».
let lista = null; export const abreLista = () => lista || (lista = (PRUEBAS ? Promise.resolve(ventanas('sep3d_publicas')) : internet('juego/publicas/')).catch((e) => { lista = null; throw e; }));
