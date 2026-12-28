// Todo lo del kart, en un solo sitio para el juego. Se carga solo si kart/modo.js lo permite.
import { crearKart as crea } from './fisica.js?v=5';
import { VIVO } from './estado.js?v=2';
export { crearTelemetria } from './telemetria.js?v=5';
export { crearArbitro } from './arbitro.js?v=2';
export { crearIA, NIVELES } from './ia.js?v=8';
export { crearVuelta } from './vuelta.js?v=1';
export { crearHumos } from './humos.js?v=3';
export { VIVO };
export const crearKart = (f) => { const X = crea(f); VIVO.X = X; return X; };
export const FICHA = { id: 'kart', nombre: 'KART KZ2 (CIK-FIA)', desc: '125 cc de dos tiempos, 49 CV a 14.200 vueltas y 175 kg con piloto. Seis marchas. Tecla 3: cambio manual (E sube, Q baja) o automático. Espacio: embrague. 1 y 2: reparto de frenada. Solo asfalto.', color: 0x061124, acento: 0xd90429, vmax: 40, vmaxOff: 10, acc: 26, grip: 14, gripOff: 3, dragOff: 3, giro: 1.4, stats: [4, 5, 5, 0], tipo: 'hatch', num: '21' };
export const SOLO_ASFALTO = 'El KART KZ2 solo corre en asfalto: ni tierra, ni arena, ni dunas, ni pedregal';
