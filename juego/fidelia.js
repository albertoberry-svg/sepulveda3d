// Bar Fidelia (Alberto, 26-12-2026): las puertas abiertas con el bar encendido dentro, dos mesas altas contra la pared, terraza y gente tomando algo. La fachada es de plazuela.js.
// El local no es geometría: el hueco de la puerta calcula la habitación que se vería detrás, así que cuesta lo que ocupa en pantalla.
import * as THREE from 'three';
import { LIGERO } from './ligero.js?v=2';
import { cuadrilla } from './fiesta.js?v=16';
import { puerta, muebles } from './sala-bar.js?v=15';
import { FACHADAS, punto, mirada } from './plazuela.js?v=5';
const F = FACHADAS.fidelia, P = (s, o = 0) => punto(F, s, o), MIRA = mirada(F), S0 = 1.35, S1 = 2.45, Y0 = -0.29, Y1 = 1.87, PI2 = Math.PI / 2;
const GENTE = [['apoya', 0.42, 0.98, PI2, 0.8, 'caña'], ['brinda', 1.12, 0.92, -PI2 + 0.3, 1.1, 'vino'], ['camarera', 2.02, 0.62, 0.15, 0.9, 'bandeja'], ['bebe1', 2.95, 0.88, 0.7, 0.7, 'caña'], ['charla', 3.78, 0.86, -0.75, 1.5, 'vino'], ['anima1', 4.55, 0.62, 0.1, 5.6, 'caña'], ['anima2', 5.25, 0.70, -0.25, 4.9, 'vino', 1], ['bebe2', 5.95, 0.60, -0.8, 0.62, 'caña', 1]];
export async function crearFidelia({ scene, ground, dSeg, onRoad, mesas }) {
  const G = new THREE.Group(); G.name = 'fidelia'; const acera = (x, z) => { const dx = x - F[0][0], dz = z - F[0][1], l = Math.hypot(F[1][0] - F[0][0], F[1][1] - F[0][1]), a = (F[1][0] - F[0][0]) / l, b = (F[1][1] - F[0][1]) / l, s = dx * a + dz * b, o = -dx * b + dz * a; return s > 0.7 && s < 6.3 && o < 1.05 ? -0.335 : Math.max(ground(x, z) + 0.13, s > -0.2 && s < 6.6 && o < 1.7 ? -0.36 : -9); };
  const [ox, oz] = P(0), [ax, az] = P(1), TX = ax - ox, TZ = az - oz, [nx1, nz1] = P(0, 1), NX = nx1 - ox, NZ = nz1 - oz;
  puerta(G, F, { S0, S1, Y0, Y1, suelo: -0.335, largo: 1.03, nombre: 'fidelia' });
  // --- mesas, sillas, sombrillas recogidas y lo que hay encima
  const { S, junta, caja, cil, cosas, silla, mesa, parasol, malla, negro, blanco } = muebles(G, F, { acera });
  for (const s of [0.40, 3.42]) { const [x, z] = P(s, 0.33), y = acera(x, z), a = MIRA, m = S.pieza(x, y, z, () => { junta(caja(0.42, 0.015, 0.42, 0, 0.008), negro, x, y, z, a); junta(caja(0.075, 1.04, 0.075, 0, 0.53), negro, x, y, z, a); junta(caja(0.78, 0.03, 0.60, 0, 1.065), blanco, x, y, z, a); }); cosas(x, y + 1.08, z, [[0.16, 0.10, 'caña'], [-0.14, 0.14, 'vino'], [0.02, -0.08, 'caña']], m); S.pieza(x - 0.22, y + 1.08, z - 0.05, () => { const g = cil(0.075, 0.012, 16, 0.09); junta(g, '#f3f1ea', x - 0.22, y + 1.08, z - 0.05); for (let i = 0; i < 5; i++) junta(new THREE.SphereGeometry(0.017, 6, 4), ['#8a9a3a', '#c8732d', '#b5402a'][i % 3], x - 0.22 + 0.035 * Math.cos(i * 1.3), y + 1.105, z - 0.05 + 0.035 * Math.sin(i * 1.3)); }, { base: m, peso: 0, barro: 3 }); }
  mesa(7.55, 0.95, 0.06, [[0.12, 0.1, 'caña'], [-0.15, -0.05, 'vino']]); mesa(9.05, 0.95, -0.05, [[0.1, -0.1, 'caña']]);
  { const [x, z] = P(4.32, 0.27), y = acera(x, z); for (let i = 0, b; i < 4; i++) b = silla(x + NX * 0.03 * i, y + 0.105 * i, z + NZ * 0.03 * i, MIRA, b); } // sillas apiladas
  for (const [s, o] of [[-0.42, 0.62], [-0.72, 0.98]]) { const [x, z] = P(s, o); parasol(s, o, Math.max(-0.47, ground(x, z) + 0.15)); }
  malla(); S.crea({ scene, ground, dSeg, onRoad, mesas }, 'fidelia', acera, true);
  const gente = await cuadrilla(G, GENTE.map(([k, s, o, r, v, l, c]) => [k, ...P(s, o), MIRA + r, v, l, c]), acera, [NX, NZ, ox * NX + oz * NZ]); scene.add(G); const [cx0, cz0] = P(3.3, 0.8);
  return { G, mira(cx, cz) { const d = Math.hypot(cx - cx0, cz - cz0); G.visible = d < (LIGERO ? 90 : 150); gente.castShadow = d < 45; } };
}
