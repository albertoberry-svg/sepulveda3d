// Cuántos están jugando ahora mismo. Misma lista anónima que el contador del mapa (Firebase, /online): true = mirando el mapa, false = jugando.
// La marca no lleva ningún dato y se borra sola al cerrar la página. Dentro del mapa la marca la cambia el propio mapa (app.js), para no contar doble.
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
export async function cuentaJugadores(pinta) {
  const cfg = window.FIREBASE_CONFIG; if (!cfg) return;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !/[?&]contar\b/.test(location.search); // las pruebas no cuentan
  let dentro = false; try { dentro = parent !== window && !!parent.document.getElementById('gamewrap'); } catch (e) { /* metido en otra web: cuenta por sí mismo */ }
  const { initializeApp } = await import(FB + 'firebase-app.js'), { getDatabase, ref, push, set, onValue, onDisconnect } = await import(FB + 'firebase-database.js');
  const d = getDatabase(initializeApp(cfg, 'juego')); // la misma conexión que el ranking
  if (!local && !dentro) { const yo = push(ref(d, 'online')); onValue(ref(d, '.info/connected'), (s) => { if (s.val()) { onDisconnect(yo).remove(); set(yo, false).catch(() => {}); } }); }
  onValue(ref(d, 'online'), (s) => { let n = 0; s.forEach((q) => { if (q.val() === false) n++; }); pinta(Math.max(1, local ? n + 1 : n)); }); // tú siempre cuentas; en pruebas solo en tu pantalla, sin apuntarte en la lista
}
