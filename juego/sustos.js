// Lo que suelta el copiloto en un accidente (Alberto, 25-12-2026): terror mientras vuelca y, al acabar, la bronca al piloto. Grabadas en mat/copiloto.m4a (taller_blender/copiloto/).
export const GRITA = ['¡Que volcamos, que volcamos!', '¡Nos matamos, nos matamos!', '¡Socorro, sácame de aquí!', '¡Ay, madre mía, madre mía!', '¡Agárrate, que nos la pegamos!', '¡Para, para, por favor!'];
export const BRONCA = ['¿Pero a ti quién te ha dado el carné?', '¡Eres un peligro al volante!', '¡Te dije que frenaras!', '¡Mi abuela conduce mejor que tú!', '¡Menudo piloto me ha tocado!', '¡La próxima vez conduzco yo!', '¡Casi nos matas, animal!', '¡Yo contigo no me vuelvo a montar!'];
// reparte sin repetir hasta que se acaban
const baraja = (L) => { let q = [], ult = ''; return () => { if (!q.length) { q = [...L].sort(() => Math.random() - 0.5); if (q[0] === ult) q.push(q.shift()); } return (ult = q.shift()); }; };
export function crearSustos(di, activo) {
  const grita = baraja(GRITA), bronca = baraja(BRONCA); let n = 0;
  return { vuelca() { const k = ++n; setTimeout(() => { if (k === n && activo()) di(grita(), true); }, 150); setTimeout(() => { if (k === n && activo()) di(grita(), true); }, 2900); }, // el segundo, solo si sigue dando vueltas
    // la bronca sale en el acto: así el aviso de avería espera a que termine y no se pisan
    acaba() { n++; di(bronca(), true); }, calla() { n++; } };
}
