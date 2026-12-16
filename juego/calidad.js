// Calidad gráfica del rally según el equipo: nivel de salida por diagnóstico y bajada automática si va a tirones.
// Solo cambia lo que se ve (nunca choques ni circuito), así los récords valen igual en todos los niveles.
import { diagnostica, nivelActual } from '../detalle.js?v=2';

export const ORDEN = ['alta', 'media', 'baja', 'minima'];
export const NOMBRE = { alta: 'Alta', media: 'Media', baja: 'Baja', minima: 'Mínima' };
export const AJUSTES = {
  //        edificios reales  sombras  resolución  hierba  rocas  suelo con detalle  reflejos y nubes
  alta:   { pueblo: true,  sombraPueblo: true,  sombra: 4096, pixel: 2,    hierba: true,  rocas: true,  suelo: true,  extras: true },
  media:  { pueblo: true,  sombraPueblo: false, sombra: 1024, pixel: 1.25, hierba: true,  rocas: true,  suelo: true,  extras: true },
  baja:   { pueblo: false, sombraPueblo: false, sombra: 0,    pixel: 1,    hierba: false, rocas: true,  suelo: false, extras: false },
  minima: { pueblo: false, sombraPueblo: false, sombra: 0,    pixel: 0.7,  hierba: false, rocas: false, suelo: false, extras: false },
};
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guarda = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sin permiso */ } };

export function crearCalidad() {
  const d = diagnostica(), mapa = nivelActual();
  let deSalida = mapa === 'basico' ? 'minima' : mapa === 'liso' ? 'baja' : 'alta';
  if (deSalida === 'alta' && (d.movil || /intel.*(u?hd graphics)/i.test(d.gpu))) deSalida = 'media';
  const url = new URLSearchParams(location.search).get('calidad');
  const fija = AJUSTES[url] ? url : AJUSTES[lee('sep3d_juego_calidad')] ? lee('sep3d_juego_calidad') : null; // elegida a mano
  const aprendida = lee('sep3d_juego_calidad_auto'); // hasta donde hubo que bajar la última vez
  let nivel = fija || (AJUSTES[aprendida] && ORDEN.indexOf(aprendida) > ORDEN.indexOf(deSalida) ? aprendida : deSalida);
  let manual = !!fija, aplicar = null, cuadros = [], espera = 4000, malas = 0;
  const api = {
    get nivel() { return nivel; }, get manual() { return manual; }, get ajustes() { return AJUSTES[nivel]; },
    alCambiar(f) { aplicar = f; f(AJUSTES[nivel]); },
    // el botón: Automática -> Alta -> Media -> Baja -> Mínima -> Automática
    siguiente() {
      const i = manual ? ORDEN.indexOf(nivel) + 1 : 0;
      if (i >= ORDEN.length) { manual = false; nivel = deSalida; guarda('sep3d_juego_calidad', null); guarda('sep3d_juego_calidad_auto', null); } else { manual = true; nivel = ORDEN[i]; guarda('sep3d_juego_calidad', nivel); }
      cuadros = []; espera = 2500; aplicar?.(AJUSTES[nivel]);
    },
    // cada cuadro, con su duración en ms: si en unos segundos va a tirones, se baja un escalón (nunca se sube solo)
    mide(ms) {
      if (manual || nivel === 'minima' || document.hidden || ms > 1000) return;
      if (espera > 0) { espera -= ms; return; } // al empezar o tras un cambio se deja asentar
      cuadros.push(ms);
      const total = cuadros.reduce((a, b) => a + b, 0);
      if (total < 2500) return;
      const orden = cuadros.slice().sort((a, b) => a - b), media = total / cuadros.length, mediana = orden[orden.length >> 1];
      const lentos = cuadros.filter((c) => c > 50).length / cuadros.length;
      const topado = Math.abs(mediana - 33.3) < 1.5 && orden[Math.floor(orden.length * 0.9)] < 37; // 30 fps fijos del ahorro de batería
      cuadros = [];
      if (topado || (media < 26 && lentos < 0.04)) { malas = 0; return; } // más de 38 fps y sin parones
      if (++malas < 2) return; // un mal momento suelto no cuenta: tienen que ser dos tandas seguidas
      malas = 0;
      nivel = ORDEN[ORDEN.indexOf(nivel) + 1]; guarda('sep3d_juego_calidad_auto', nivel); espera = 2500; aplicar?.(AJUSTES[nivel]);
    },
  };
  return api;
}
