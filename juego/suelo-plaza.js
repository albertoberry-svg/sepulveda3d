// El relieve oficial dejaba un lomo de medio metro entre el edificio del reloj y La Queda (Alberto, 26-12-2026: «parece que hay un montículo»): en la plaza va llano y por el callejón baja seguido.
const li = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a))), suave = (t) => t * t * (3 - 2 * t);
const fuera = (x, z) => x < 46 || x > 74 || z < -36 || z > -18;
// La plazuela de la fuente es casi llana y el relieve la hundía hacia la casa del escudo (más de un metro): se sube. Devuelve negativo lo que hay que subir.
const lejosFuente = (x, z) => x < 108 || x > 137.2 || z < 9 || z > 24.6;
export const llanoFuente = (x, z) => -0.61 - 0.045 * Math.max(0, 133 - x) * li(13, 22, z) - 0.05 * li(17, 22, z);
function sube(x, z, h) { const T = llanoFuente(x, z); return Math.max(0, T - h) * suave(li(108, 116, x)) * suave(li(9, 11, z)); }
export function rebaja(x, z, h) { // cuánto hay que bajar un terreno que está a la altura h
  if (!lejosFuente(x, z)) return -sube(x, z, h);
  if (fuera(x, z)) return 0; const llano = -0.06 - 0.02 * Math.max(0, x - 57), T = z > -26 ? llano : llano + (Math.min(h, llano) - llano) * li(-26, -34, z) + Math.max(0, h - llano) * suave(li(-30, -35, z));
  if (z > -29 && h < llano) return (h - llano) * suave(li(56, 58, x)) * suave(li(74, 68.2, x)) * suave(li(-18.2, -20.5, z)) * suave(li(-29, -27, z)); // delante de La Queda y El Castillo la acera va llana: el relieve la hundía medio metro
  return Math.max(0, h - T) * suave(li(46, 48.5, x)) * suave(li(68, 65, x)) * suave(li(-18.2, -20.5, z));
}
// contorno del empedrado de la plazuela por filas de z: [z, x]
export const BORDE = [[10.72, 128.5], [10.9, 128.7], [12.4, 129.7], [13.5, 131], [14.9, 132.9], [15.6, 133.9], [17, 135.4], [18.2, 135.8], [19.7, 136.2], [23.7, 136.5], [30, 136.6]]; export const entre = (T, v) => { let i = 1; while (i < T.length - 1 && T[i][0] < v) i++; const [a, b] = T[i - 1], [c, d] = T[i]; return b + (d - b) * Math.max(0, Math.min(1, (v - a) / (c - a))); }; export const IZQ = [[10.72, 127.9], [10.85, 127.2], [11.5, 125.24], [20.4, 123.42], [23, 122.9], [30, 122.5]];
const empedrado = (x, z) => z > 10.72 + 0.2 + Math.max(0, 128.5 - x) * 0.25 && z < 24.2 && x > entre(IZQ, z) - 0.4 && x < entre(BORDE, z) + 0.06; // lo tapa la malla de plazuela.js: el pavimento viejo se esconde debajo
export function allana(objetos, antes) { // el pavimento, los zócalos y lo que apoya en el suelo del pueblo ya construido
  let n = 0; for (const o of objetos) { const P = o.geometry?.attributes?.position; if (!P?.array || P.isInterleavedBufferAttribute) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if ((b.min.x > 74 || b.max.x < 46 || b.min.z > -18 || b.max.z < -36) && (b.min.x > 137.2 || b.max.x < 108 || b.min.z > 24.6 || b.max.z < 9)) continue; let t = 0;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (fuera(x, z) && lejosFuente(x, z)) continue; const h = antes(x, z), y = P.getY(i) - h; if (y > 0.42 || y < -0.7) continue; let d = rebaja(x, z, h); if (o.userData.suelo && empedrado(x, z)) d += 0.28; else if (o.userData.suelo && d > 0.03) d += Math.max(0, y - 0.09) * Math.min(1, d / 0.12); if (Math.abs(d) > 0.002) { P.setY(i, P.getY(i) - d); t++; } } if (t) { P.needsUpdate = true; n += t; } }
  return n;
}
