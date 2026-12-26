// Pintadas de ánimo de la afición, a rodillo blanco, en las horquillas. Van dentro del propio asfalto: las grietas, los baches y el agua las desgastan.
// Las frases están dibujadas en mat/pintadas.webp (24 casillas, 4 columnas x 6 filas, de izquierda a derecha y de abajo arriba); se generan con taller_blender/pintadas.py
import * as THREE from 'three';
import { MAT } from './ligero.js?v=2';
export const FRASES = ['¡VENGA! ♥', '¡DALE GAS!', '¡ÁNIMO!', '¡VAMOS CHAVAL!', '¡A TOPE!', '¡AÚPA GIL!', 'SIN MIEDO', '¡QUE SE ENFRÍA EL ASADO!', '¡OLÉ OLÉ!', '¡VIVA SEPÚLVEDA!', 'EL PREGONERO DIGITAL', '¡YA CASI ESTÁ!', 'PEÑA LOS FUEROS', 'SEPÚLVEDA RALLY 2027', '¡AÚPA EL PEDRUSCO!', 'VOTA ALONSITO', '40 ANIVERSARIO PEÑA LAS CIMITARRAS', 'GO GO SEPÚLVEDA!!', '¡QUÉ ALEGRÍA, QUÉ ALBOROTO, OTRO PERRITO PILOTO!', 'VIVAN LOS QUINTOS DEL 74', 'RALLYSEPULVEDA.COM'];
const WEB = 20; // el dominio del juego: dos en el sentido de siempre y una en el contrario (Alberto, 26-12-2026)
const META = 13; // la de la llegada: justo antes del arco de meta
const FIJAS = [10, 12]; // frases con sitio propio: El Pregonero Digital y Peña Los Fueros
// Las del sentido contrario (Alberto, 26-12-2026): están siempre, como las de siempre, y se leen viniendo al revés. [punto del trazado de la curva que anuncian, frase, largo en metros]
const CONTRARIAS = [[844, 14, 10], [797, 15, 10], [672, 16, 13], [338, 18, 15], [214, 17, 10], [126, 11, 10], [0, META, 10], [285, WEB, 13]];
const PROPIAS = [[402, 19, 13], [152, WEB, 13], [500, WEB, 13]]; // en el sentido de siempre, fuera del pueblo: VIVAN LOS QUINTOS DEL 74 (Alberto, 26-12-2026)
export const AJUSTE = { antes: 30, largo: 10, separacion: 60, max: 14, meta: 27 }; // metros antes del centro de la horquilla, largo de cada pintada y distancia mínima entre dos; meta: a cuántos metros del arco empieza la de la llegada
const vacia = (n) => { const t = new THREE.DataTexture(n, n.length, 1, THREE.RedFormat); t.unpackAlignment = 1; t.needsUpdate = true; return t; };
export const PIN = { pinT: { value: null }, pinC: { value: vacia(new Uint8Array(1)) }, pinP: { value: Array.from({ length: 20 }, () => new THREE.Vector4(-99, 1, 0, 0)) } };
export function ponPintadas(notas, acc, NC, aniso) {
  new THREE.TextureLoader().load(new URL(MAT + 'pintadas.webp?v=9', import.meta.url).href, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; PIN.pinT.value = t; });
  const L = acc[NC], c = new Uint8Array(Math.ceil(L / 4) + 1), P = []; let ult = -1e9;
  const H = notas.filter((n) => n.sev <= 2).sort((a, b) => a.sev - b.sev || a.i - b.i).slice(0, AJUSTE.max).sort((a, b) => a.i - b.i);
  for (const n of H) { const s = acc[n.i] - AJUSTE.antes; if (s < 40 || s > L - 60 || s - ult < AJUSTE.separacion) continue; ult = s; P.push([s, n]); }
  for (const fija of FIJAS) { const curva = [3, 4, 5].map((g) => notas.find((n) => n.sev === g && acc[n.i] > 90 && acc[n.i] < L - 40 && P.every(([s]) => Math.abs(s + AJUSTE.antes - acc[n.i]) > AJUSTE.separacion))).find(Boolean); if (curva && P.length < 14) P.push([acc[curva.i] - AJUSTE.antes, curva, fija]); } // cada una, en la primera curva libre, mejor cuanto más cerrada
  let u = 0; P.sort((a, b) => a[0] - b[0]); if (P.length < 14) P.push([L - AJUSTE.meta, { i: NC - Math.round(AJUSTE.meta / 4), sev: 9 }, META]);
  P.forEach(([s, n, fija], j) => { const f = fija ?? (j === P.length - 2 ? 11 : u++ % 10); PIN.pinP.value[j].set(s, AJUSTE.largo, f, 0); for (let q = Math.floor(s / 4); q <= Math.floor((s + AJUSTE.largo) / 4); q++) c[q] = j + 1; });
  if (NC === 891) for (const [k, f, largo, dir] of [...CONTRARIAS.map((q) => [...q, 1]), ...PROPIAS.map((q) => [...q, 0])]) { const j = P.length; if (j > 19) break; const s = !dir ? acc[k] : k ? acc[k] + 20 : 38; let libre = true; for (let q = Math.floor(s / 4) - 1; q <= Math.floor((s + largo) / 4) + 1; q++) if (c[q]) libre = false; if (!libre) { console.warn('pintada sin sitio', FRASES[f]); continue; } P.push([s, { i: k, sev: -1 }]); PIN.pinP.value[j].set(s, largo, f, dir); for (let q = Math.floor(s / 4); q <= Math.floor((s + largo) / 4); q++) c[q] = j + 1; }
  PIN.pinC.value.dispose(); PIN.pinC.value = vacia(c); return P.map(([s, n], j) => ({ s, i: n.i, sev: n.sev, frase: FRASES[PIN.pinP.value[j].z] }));
}
export const GLSL = `float pintada(float S, float X){ vec2 g = vec2(X, S / 10.0), k = vec2(0.25, 1.0 / 6.0), gx = dFdx(g) * k, gy = dFdy(g) * k; int id = int(texelFetch(pinC, ivec2(min(int(S / 4.0), textureSize(pinC, 0).x - 1), 0), 0).r * 255.0 + 0.5); if (id == 0) return 0.0; vec4 q = pinP[id - 1]; vec2 u = vec2(X, (S - q.x) / q.y); if (u.y <= 0.004 || u.y >= 0.996) return 0.0; if (q.w > 0.5) u = 1.0 - u; /* se lee viniendo al revés */ return textureGrad(pinT, (vec2(mod(q.z, 4.0), floor(q.z / 4.0)) + u) * k, gx, gy).r; }
`;
