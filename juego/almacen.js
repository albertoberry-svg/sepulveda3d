// Guarda en el navegador los archivos grandes ya descargados (coches, pilotos, pueblo) para no volver a pedirlos otro día (Alberto, 29-12-2026).
// GitHub Pages solo deja reutilizarlos 10 minutos; después el navegador pregunta por cada uno, y si le falta sitio los tira. Aquí se quedan hasta que cambia su ?v=.
// OJO: si se rehace un archivo hay que subirle el ?v=, o quien ya haya jugado seguirá viendo el viejo.
const NOMBRE = 'sep3d-juego-1'; let caja = null;
const abre = () => (caja ||= (async () => { try { return self.caches ? await caches.open(NOMBRE) : null; } catch (e) { return null; } })()); // en ventana privada o sin https no hay: se descarga como siempre
const vale = (u) => /\?v=\d+$/.test(u); // solo lo que lleva versión
const mete = async (c, u, r) => { try { await c.delete(u, { ignoreSearch: true }); await c.put(u, r); } catch (e) { /* sin sitio: no pasa nada */ } };
export const esta = async (u) => { const c = vale(u) && await abre(); try { return !!(c && await c.match(u)); } catch (e) { return false; } };
export const olvida = async (u) => { const c = await abre(); try { await c?.delete(u); } catch (e) { /* nada */ } };
// contenido del archivo: del almacén si está y, si no, de la red (y se guarda)
export async function bytes(u, que = 'archivo') {
  const c = vale(u) && await abre(); if (c) { try { const g = await c.match(u); if (g) return { b: await g.arrayBuffer(), guardado: true }; } catch (e) { /* se pide a la red */ } }
  const r = await fetch(u); if (!r.ok) throw new Error(que + ' ' + r.status + ' ' + u); const b = await r.arrayBuffer(); if (c) mete(c, u, new Response(b, { headers: { 'content-type': 'application/octet-stream' } })); return { b, guardado: false };
}
// baja por adelantado, de uno en uno y sin prisa, mientras sigue() sea cierto; va directo al almacén, sin pasar por la memoria de la página
export async function reserva(lista, sigue) {
  const c = await abre(); if (!c) return 0; let n = 0;
  for (const u of lista) { while (!sigue()) await new Promise((ok) => setTimeout(ok, 1500)); if (await esta(u)) continue; try { const r = await fetch(u, { priority: 'low' }); if (r.ok) { await mete(c, u, r); n++; } } catch (e) { return n; } }
  return n;
}
