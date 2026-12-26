// Plataforma de la carretera: a nivel de lado a lado (conserva subidas y bajadas) y muros de piedra donde hay desnivel.
import * as THREE from 'three';
import { MAT } from './ligero.js?v=2';
import { rasanteReal, crearPuente, bajoTablero, TRAMO } from './puente.js?v=2';
import { DESDE, FACHADA } from './aceras.js?v=1';

const MACHONES = [[-139.13, 43.93, 0.08, 0.5, 0.62, -0.7, 2.12]];
const PLANO = 4.2;   // semiancho a nivel: 3,7 de asfalto + 0,2 de arcén + 0,3 de muro
const ASFALTO = 3.7, BORDE = 3.9, EJE_MURO = 4.05, ALTO = 1.0, GRUESO = 0.3;
const MEDIR = 5.4;   // distancia al eje a la que se mide el desnivel
const UMBRAL = 0.5, DE_MURO = 1.0; // caída de 0,5 a 1 m: quitamiedos; más de 1 m: muro
const RADIO = 8;     // más allá el terreno es el natural

// Defensas de la carretera real, por tramos (Alberto, 23-12-2026). Puntos del circuito en el sentido de la carrera; lado 1 = derecha.
//  muro / valla: siempre · nada: ninguna · pueblo: muro donde hay desnivel, nunca valla · campo: valla solo en desniveles importantes y en curvas con caída
const TRAMOS = {
  1: [[0, 104, 'campo'], [104, 123, 'valla'], [123, 185, 'campo'], [185, 235, 'muro'], [235, 388, 'nada'], [388, 499.5, 'valla'], [499.5, 834, 'pueblo'], [834, 891, 'campo']], // Puente Grande y 100 m más; del primer cruce a la señal de prioridad peatonal, valla
  '-1': [[0, 104, 'campo'], [104, 123, 'valla'], [123, 185, 'campo'], [185, 324, 'muro'], [324, 345, 'valla'], [345, 499.5, 'nada'], [499.5, 834, 'pueblo'], [834, 891, 'campo']], // muro hasta poco antes de la primera horquilla; en ella, valla
};
export const defensa = (k, lado) => TRAMOS[lado].find((t) => k >= t[0] && k < t[1])?.[2] || 'campo';

export function crearPlataforma(natural, CIR, NC) {
  const idx = (i) => ((i % NC) + NC) % NC;
  const MAT_MURO = [];
  // rasante: altura del eje, suavizada a lo largo (±12 m) para no perder subidas y bajadas
  const H0 = new Float32Array(NC); for (let i = 0; i < NC; i++) H0[i] = natural(CIR[i * 2], CIR[i * 2 + 1]);
  const H = new Float32Array(NC); for (let i = 0; i < NC; i++) { let a = 0; for (let k = -3; k <= 3; k++) a += H0[idx(i + k)] * (4 - Math.abs(k)); H[i] = a / 16; }

  // donde el circuito pasa pegado a sí mismo (horquillas, calles paralelas) los dos tramos van a la misma altura
  const pares = [];
  for (let i = 0; i < NC; i++) for (let j = i + 7; j < NC; j++) if (NC - j + i > 6 && Math.hypot(CIR[i * 2] - CIR[j * 2], CIR[i * 2 + 1] - CIR[j * 2 + 1]) < 9) pares.push([i, j]);
  const cerca = new Set(); for (const [i, j] of pares) for (let k = -8; k <= 8; k++) { cerca.add(idx(i + k)); cerca.add(idx(j + k)); }
  for (let it = 0; it < 60; it++) {
    for (const [i, j] of pares) { const m = (H[i] + H[j]) / 2; H[i] += (m - H[i]) * 0.5; H[j] += (m - H[j]) * 0.5; }
    const T = H.slice(); for (const k of cerca) H[k] = (T[idx(k - 1)] + 2 * T[k] + T[idx(k + 1)]) / 4;
  }
  for (const [i, j] of pares) { const m = (H[i] + H[j]) / 2; H[i] += (m - H[i]) * 0.5; H[j] += (m - H[j]) * 0.5; }

  const PUENTE = rasanteReal(H, NC); // los puentes, a su cota: el relieve ahí mide el río

  const C = 16, MAPA = new Map(), key = (i, j) => i * 4096 + j;
  for (let k = 0; k < NC; k++) {
    const ax = CIR[k * 2], az = CIR[k * 2 + 1], n = idx(k + 1), bx = CIR[n * 2], bz = CIR[n * 2 + 1];
    for (let i = Math.floor((Math.min(ax, bx) - RADIO) / C); i <= Math.floor((Math.max(ax, bx) + RADIO) / C); i++)
      for (let j = Math.floor((Math.min(az, bz) - RADIO) / C); j <= Math.floor((Math.max(az, bz) + RADIO) / C); j++) { const q = key(i, j); (MAPA.get(q) || MAPA.set(q, []).get(q)).push(k); }
  }
  // punto del eje más cercano: distancia, altura de la rasante, índice y lado (+1 derecha, -1 izquierda)
  function proj(x, z) {
    const l = MAPA.get(key(Math.floor(x / C), Math.floor(z / C))); if (!l) return null;
    let best = null, bd = 1e18;
    for (const k of l) {
      const ax = CIR[k * 2], az = CIR[k * 2 + 1], n = idx(k + 1), ex = CIR[n * 2] - ax, ez = CIR[n * 2 + 1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = { k, t, h: H[k] + (H[n] - H[k]) * t, lado: ex * dz - ez * dx >= 0 ? 1 : -1 }; }
    }
    if (best) best.d = Math.sqrt(bd);
    return best;
  }

  // delante del Ayuntamiento no hay muro (Alberto, 23-12-2026): el terreno se rellena a nivel de la calle hasta la fachada
  const MIRADOR = H[641] + 0.93, VILLA = NC === 891 ? [635.5, 648] : null, FONDO_V = [[635.5, 4.2], [637.2, 11], [641, 11], [644.5, 9], [646.5, 4.2], [648, 4.2]];
  // y delante de La Violeta tampoco: acera de cemento a ras de calle hasta la fachada (violeta.js)
  const VIOL = NC === 891 ? [694.6, 701] : null, FONDO_L = [[694.6, 4.2], [695.2, 8.6], [695.8, 7.2], [696.4, 8.6], [696.7, 8.0], [697.2, 6.3], [698.3, 6.9], [699.4, 8.2], [701, 4.4]];
  const ZONAS = VILLA ? [{ U: VILLA, F: FONDO_V, lado: 1, k0: 630, k1: 654, c: [2, 62, -16, 32] }, { U: VIOL, F: FONDO_L, lado: -1, k0: 688, k1: 706, c: [100, 140, 88, 124], cem: true },
    // acera izquierda de los Fueros y la plaza del Trigo: el relieve subía 2 m a cinco metros del eje y todo eso es llano (Alberto, 23-12-2026)
    { U: [597.5, 615.5], lado: -1, T: 2, k0: 592, k1: 620, c: [-150, -50, -6, 56], F: [[597.5, 4.2], [599, 6.5], [600, 8.5], [601, 7.3], [605.6, 7.5], [606, 21.4], [610.7, 21.6], [611.1, 9], [612, 8], [613.4, 8], [614, 6], [615.5, 4.2]], sube: (u, d) => (u > 605.7 && u < 611 ? 0.11 * Math.max(0, d - 6.5) : 0), suelo: [[598.5, 605.75, 'losa'], [605.75, 611, 'asfalto'], [611, 615.25, 'losa']] },
    { U: [625.6, 649], lado: -1, k0: 621, k1: 653, c: [-36, 58, -26, 26], T: 4, pretil: [626.75, 632.75], F: [[625.6, 4.2], [626.6, 5], [627, 7], [628, 6.3], [630, 6.2], [631, 7.6], [631.2, 11.4], [633.2, 11.4], [633.4, 7.2], [634, 6], [635, 5], [635.6, 4.2], [637, 4.2], [638, 6.4], [639, 8.4], [640, 9.6], [641, 10.8], [642, 11.8], [642.8, 8], [643.8, 5], [645, 4.8], [649, 4.2]], sube: (u, d) => (u > 631 && u < 633.4 ? Math.min(2.04, 0.51 * Math.max(0, d - 7.4)) : 0), pav: 7.6, suelo: [[626, 638, 'losa'], [638, 643.25, 'cantos', 20], [643.25, 648.5, 'losa']] },
    // delante del nº 38 de Sancho García: rellano a ras de calle, sin muro (tiene la puerta y la cochera)
    { U: [751.5, 757.6], lado: 1, T: 1.4, k0: 747, k1: 761, c: [-66, -22, 100, 134], F: [[751.5, 4.4], [752, 9], [753, 11.5], [754, 10], [755, 7.6], [756, 6.6], [757, 4.9], [757.6, 4.4]], suelo: [[751.75, 757.5, 'cemento']] },
    // el aparcamiento de grava, al pie del muro de contención de la calle de arriba
    { U: [757.4, 768], lado: -1, T: 0.9, k0: 754, k1: 770, c: [-46, 6, 66, 120], F: [[757.4, 4.4], [758, 11.5], [758.5, 14.2], [759, 15.2], [760, 16.7], [761, 18.2], [762, 19.2], [763, 20.4], [764, 21.2], [764.6, 20], [765.2, 14], [766, 8], [768, 4.4]], suelo: [[757.5, 766.75, 'grava']], grava: true },
    // BOX, a la izquierda antes de la meta (Alberto, 25-12-2026): apartadero llano de asfalto con su entrada y su salida (box.js lo viste)
    { U: [866, 889], lado: -1, T: 6, k0: 862, k1: 890, F: [[866, 4.2], [870, 6.6], [874, 10.2], [876, 11.3], [883.5, 11.3], [885, 7.6], [887, 5.2], [889, 4.2]], suelo: [[866.25, 888.75, 'asfalto']], box: true }] : [];
  const ZBOX = ZONAS.find((Z) => Z.box); if (ZBOX) { const c = ZBOX.c = [1e9, -1e9, 1e9, -1e9]; for (let k = 862; k <= 890; k++) { c[0] = Math.min(c[0], CIR[k * 2] - 19); c[1] = Math.max(c[1], CIR[k * 2] + 19); c[2] = Math.min(c[2], CIR[k * 2 + 1] - 19); c[3] = Math.max(c[3], CIR[k * 2 + 1] + 19); } }
  // aparcamiento de Correos (plaza de los Gorrinos): el piso que dibuja gorrinos.js va por encima del relieve; aquí, la misma cuenta, para que coches y ruedas lo pisen
  const PATIO = NC === 891 ? [[119.3, 88.2], [118.5, 85.2], [117.5, 81.6], [116.6, 78.6], [115.7, 75.6], [114.8, 72.6], [113.1, 68.5], [115.6, 67.7], [133.5, 67.7], [132.7, 72.6], [131.8, 78.6], [131.3, 84.0], [132.1, 85.2], [132.3, 88.2]] : null, NIVEL = PATIO ? natural(124.4, 76.6) + 2.0 : 0;
  function enPatio(x, z) { if (!PATIO || x < 113 || x > 134 || z < 67.6 || z > 88.3) return false; let den = false; for (let i = 0, j = PATIO.length - 1; i < PATIO.length; j = i++) { const [ax, az] = PATIO[i], [bx, bz] = PATIO[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) den = !den; } return den; }
  const altoPatio = (x, z) => Math.max(natural(x, z) + 0.14, NIVEL - Math.max(0, 66.1 - z) * 0.24);
  const BORDILLO = 0.06; // la acera, unos 5 cm sobre la calzada (Alberto, 23-12-2026)
  const fondo = (Z, u) => { const i = Math.max(1, Z.F.findIndex((f) => f[0] >= u)), [a, b] = [Z.F[i - 1], Z.F[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
  // el aparcamiento de grava queda dentro de la horquilla: por abajo lo cierra la carretera, por arriba el muro de contención y al fondo el talud
  const GRAVA = NC === 891 ? ZONAS.find((Z) => Z.grava) : null, PG = [], MG = [743.5, 755.25]; // MG: tramo de la calle de arriba con muro de contención
  if (GRAVA) { for (let k = 757; k <= 766; k++) PG.push([CIR[k * 2], CIR[k * 2 + 1]]); for (let k = 744; k <= 756; k++) PG.push([CIR[k * 2], CIR[k * 2 + 1]]); }
  function hGrava(x, z) { let bd = 1e9, h = 0; for (let k = 757; k < 766; k++) { const ax = CIR[k * 2], az = CIR[k * 2 + 1], ex = CIR[k * 2 + 2] - ax, ez = CIR[k * 2 + 3] - az, t = Math.max(k === 757 ? 0.5 : 0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), d = Math.hypot(x - ax - ex * t, z - az - ez * t); if (d < bd) { bd = d; h = H[k] + (H[k + 1] - H[k]) * t; } } return h; }
  function grava(x, z) {
    let den = false, e = 1e9; for (let i = 0, j = PG.length - 1; i < PG.length; j = i++) { const [ax, az] = PG[i], [bx, bz] = PG[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) den = !den; }
    if (den) e = 0; else { const [a, b] = [PG[9], PG[10]], ex = b[0] - a[0], ez = b[1] - a[1], t = ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez); if (t < 0 || t > 1) return null; e = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); }
    if (e >= 5) return null; let h = hGrava(x, z); const p = proj(x, z);
    if (p && p.k >= 740 && p.k < 757) { const u = p.k + p.t; if (p.lado > 0 || p.d < 4.35 && u < MG[1]) return null; if (u > MG[1] - 1.5) { const w = Math.min(1, (u - MG[1] + 1.5) / 1.5), t = Math.max(0, Math.min(1, (p.d - PLANO) / 5)); h += (p.h - h) * (1 - t * t * (3 - 2 * t)) * w; } }
    return { d: e, f: 0, T: 5, h, s: 0, cem: 2, nueva: true, u: 760, lado: -1 };
  }
  function villa(x, z) { // { d, h, f, u, lado }: distancia al eje, altura de la calle y fondo a nivel; null fuera de la acera
    for (const Z of ZONAS) {
      if (x < Z.c[0] || x > Z.c[1] || z < Z.c[2] || z > Z.c[3]) continue; if (Z.grava) { const g = grava(x, z); if (g) return g; continue; } let bd = 1e9, q = null;
      for (let k = Z.k0; k < Z.k1; k++) { const ax = CIR[k * 2], az = CIR[k * 2 + 1], ex = CIR[k * 2 + 2] - ax, ez = CIR[k * 2 + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = x - ax - ex * t, dz = z - az - ez * t, d = Math.hypot(dx, dz); if (d < bd) { bd = d; q = { u: k + t, d, h: H[k] + (H[k + 1] - H[k]) * t, lado: ex * dz - ez * dx >= 0 ? 1 : -1 }; } }
      if (q.lado !== Z.lado || q.u < Z.U[0] || q.u > Z.U[1]) continue; if (Z.auto) { const p = proj(x, z); if (p && p.d < q.d - 0.3 && (p.k < Z.k0 || p.k > Z.k1)) continue; } q.f = fondo(Z, q.u); q.T = Z.T || 3; q.cem = Z.cem; q.box = !!Z.box; q.nueva = !!Z.suelo; q.s = Z.sube ? Z.sube(q.u, q.d) : Z.auto ? BORDILLO : 0; if (q.d < q.f + q.T) return q;
    }
    return null;
  }
  const relleno = (v, n) => { const t = Math.max(0, Math.min(1, (v.d - v.f) / v.T)), b = v.h + v.s; return b + ((v.nueva ? n : Math.min(n, v.h)) - b) * t * t * (3 - 2 * t); };

  // ---- muestras cada ~1 m a cada lado: ¿hace falta muro?
  const M = []; // { i (índice del eje), x, z (eje), nx, nz (normal a la derecha), h }
  for (let k = 0; k < NC; k++) {
    const n = idx(k + 1), ax = CIR[k * 2], az = CIR[k * 2 + 1], bx = CIR[n * 2], bz = CIR[n * 2 + 1];
    const tang = (q) => { const a = idx(q - 1), b = idx(q + 1), x = CIR[b * 2] - CIR[a * 2], z = CIR[b * 2 + 1] - CIR[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const ta = tang(k), tb = tang(n);
    for (let s = 0; s < 4; s++) { const t = s / 4, tx = ta[0] + (tb[0] - ta[0]) * t, tz = ta[1] + (tb[1] - ta[1]) * t, l = Math.hypot(tx, tz) || 1;
      M.push({ i: k, x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx: -tz / l, nz: tx / l, h: H[k] + (H[n] - H[k]) * t }); }
  }
  const NM = M.length, MURO = {}, CONOS = [];
  for (const lado of [1, -1]) {
    const f = M.map((m) => natural(m.x + m.nx * MEDIR * lado, m.z + m.nz * MEDIR * lado) - m.h);
    const w = f.map((d) => d < -UMBRAL); // solo donde el terreno cae; si sube, no hay muro
    for (let i = 0; i < NM; i++) if (w[i]) for (let g = 3; g > 1; g--) if (w[(i + g) % NM]) { for (let k = 1; k < g; k++) if (f[(i + k) % NM] < -UMBRAL * 0.6) w[(i + k) % NM] = true; break; } // sin huecos sueltos
    // mediana de 5 muestras para que no alternen trozos sueltos de muro y quitamiedos
    const muro = f.map((_, i) => [-2, -1, 0, 1, 2].map((k) => -f[(i + k + NM) % NM]).sort((a, b) => a - b)[2] > DE_MURO);
    if (NC === 891) {
      const gira = (i) => { const a = M[(i - 20 + NM) % NM], b = M[(i + 20) % NM]; return Math.abs(Math.atan2(a.nx * b.nz - a.nz * b.nx, a.nx * b.nx + a.nz * b.nz)) > 0.3; };
      const campo = f.map((d, i) => d < -1.0 || (d < -0.5 && gira(i)));
      const limpia = (v, n) => { let i0 = 0; while (i0 < NM && campo[i0] === v) i0++; for (let q = 0; q < NM;) { const i = (i0 + q) % NM; if (campo[i] !== v) { q++; continue; } let l = 0; while (l < NM && campo[(i + l) % NM] === v) l++; if (l < n) for (let k = 0; k < l; k++) campo[(i + k) % NM] = !v; q += l; } };
      limpia(false, 20); limpia(true, 24); // sin huecos ni vallas de menos de 20 m
      for (let i = 0; i < NM; i++) { const t = defensa(i / 4, lado); if (t === 'pueblo') { if (w[i] && (i < 600 * 4 || i >= 790 * 4)) muro[i] = true; } else { w[i] = t === 'muro' || t === 'valla' || (t === 'campo' && campo[i]); muro[i] = t === 'muro'; } }
    }
    if (NC === 891 && lado < 0) for (let i = 776.25 * 4; i < 781.75 * 4; i++) w[i] = muro[i] = true; // antes del molino: el pretil del mapa era hueco; aquí sigue el muro macizo
    for (const Z of ZONAS) if (Z.lado === lado) for (let i = Math.round(Z.U[0] * 4); i < Z.U[1] * 4; i++) w[i] = muro[i] = !!Z.pretil && i >= Z.pretil[0] * 4 && i < Z.pretil[1] * 4;
    if (PATIO && lado > 0) for (let i = 690 * 4; i <= 690.75 * 4; i++) w[i] = muro[i] = false; // entrada al aparcamiento de Correos, entre el pilar de la copa y la fachada (Alberto, 26-12-2026)
    if (PATIO && lado > 0) for (let i = 678.5 * 4; i < 685 * 4; i++) w[i] = muro[i] = false; // de la esquina de la casa hacia arriba no hay muro: la fachada da a la calle (Alberto, 26-12-2026)
    if (NC === 891) for (let i = 600 * 4; i < 790 * 4; i++) if (w[i] && !muro[i]) { w[i] = false; if (i % 2 === 0 && !(PUENTE && i >= TRAMO[0] * 4 && i < TRAMO[1] * 4)) CONOS.push([M[i].x + M[i].nx * 4.35 * lado, M[i].z + M[i].nz * 4.35 * lado]); } // casco antiguo: conos en vez de quitamiedos (Alberto, 23-12-2026)
    MURO[lado] = { w, muro, baja: f.map((d) => d < 0) };
  }
  // en el casco no hay taludes: donde no hace falta muro, la acera va llana del bordillo a la fachada
  if (NC === 891) for (const lado of [1, -1]) {
    const L = FACHADA[lado], libre = (i) => { const u = i / 4; return u >= 615.5 && !(u > 648 && u < 671.5) && u < (lado < 0 ? 742 : 752) && !MURO[lado].w[i] && !ZONAS.some((Z) => Z.lado === lado && !Z.auto && u > Z.U[0] - 0.3 && u < Z.U[1] + 0.3); };
    const f = (i) => { const v = L[i - DESDE * 4]; if (lado < 0 && i >= 672 * 4 && i < 676 * 4) return 9.5; /* bajo los soportales */ return v ? Math.max(4.5, v / 10 + 0.8) : 6.2; };
    for (let i = DESDE * 4; i < 790 * 4; i++) { if (!libre(i)) continue; let n = i; while (libre(n + 1)) n++; if (n - i >= 5) { const F = [], c = [1e9, -1e9, 1e9, -1e9]; for (let q = i; q <= n; q++) { F.push([q / 4, Math.max(f(q), Math.min(f(Math.max(i, q - 1)), f(Math.min(n, q + 1))))]); const m = M[q]; c[0] = Math.min(c[0], m.x - 15); c[1] = Math.max(c[1], m.x + 15); c[2] = Math.min(c[2], m.z - 15); c[3] = Math.max(c[3], m.z + 15); }
        const a = i / 4, b = n / 4; ZONAS.push({ auto: true, U: [a, b], lado, T: 1.6, k0: Math.floor(a) - 2, k1: Math.ceil(b) + 2, c, F, suelo: lado < 0 && a < 676 && b > 672 ? [[a, 675.5, 'cantos'], [675.5, b, 'cemento']] : [[a, b, a < 650 ? 'losa' : 'cemento']] }); } i = n; }
  }
  if (GRAVA) for (let i = Math.round(MG[0] * 4); i < MG[1] * 4; i++) MURO[-1].w[i] = MURO[-1].muro[i] = true;
  if (GRAVA) for (let i = CONOS.length - 1; i >= 0; i--) { const p = proj(...CONOS[i]); if (p && p.lado < 0 && p.k + p.t > MG[0] - 0.5 && p.k + p.t < MG[1] + 0.5) CONOS.splice(i, 1); }
  const porIndice = (i, lado) => { for (const Z of ZONAS) if (Z.lado === lado && idx(i) >= Z.U[0] - 1 && idx(i) <= Z.U[1]) return true; // ni vallas ni paja en la acera
    for (let s = -4; s < 8; s++) if (MURO[lado].w[(idx(i) * 4 + s + NM) % NM]) return true; return false; };

  const admite = (i, lado) => NC !== 891 || defensa(idx(i), lado) === 'campo' || (idx(i) > 600 && idx(i) < 790); // ¿caben vallas sueltas de curva?

  // el BOX: ¿está dentro del asfalto (con margen m)?, su contorno para la máscara de calzada y el paso de «punto del circuito y metros al eje» a coordenadas
  const enBox = (x, z, m = 0) => { const v = villa(x, z); return v && v.box && v.d <= v.f + m ? v : null; };
  const boxXZ = (u, d) => { const m = M[Math.floor(u * 4)], n = M[Math.floor(u * 4) + 1], t = u * 4 - Math.floor(u * 4); return [m.x + (n.x - m.x) * t - m.nx * d, m.z + (n.z - m.z) * t - m.nz * d]; };
  const boxPoly = () => { if (!ZBOX) return []; const P = []; for (let i = ZBOX.U[0] * 4; i <= ZBOX.U[1] * 4; i++) P.push(boxXZ(i / 4, 3)); for (let i = ZBOX.U[1] * 4; i >= ZBOX.U[0] * 4; i--) P.push(boxXZ(i / 4, fondo(ZBOX, i / 4) + 0.1)); return P; };
  // altura del suelo (física y objetos)
  function ground(x, z) {
    if (enPatio(x, z)) { const p = proj(x, z); if (!p || p.d > PLANO) { const h = altoPatio(x, z); if (!p || z < 84.9 || x < 125.5) return h; const t = Math.max(0, Math.min(1, (131.1 - x) / 5.4)), s = t * t * (3 - 2 * t); return p.h * (1 - s) + h * s; } } // rampa de entrada (correos.js)
    return suelo(x, z, natural(x, z));
  }
  function suelo(x, z, n) {
    const p = proj(x, z), v = p && p.d <= PLANO ? null : villa(x, z); if (v) return relleno(v, n);
    if (!p || p.d >= RADIO) return n;
    if (p.d <= PLANO) return p.h;
    if (n < p.h && MURO[p.lado].w[p.k * 4 + Math.round(p.t * 3)]) return n;
    return p.h + (n - p.h) * Math.min(1, (p.d - PLANO) / 2.5);
  }
  // altura de los vértices de la malla del terreno: siempre por debajo de la calzada
  const trasMuro = (p) => GRAVA && p && (p.lado < 0 || p.d < 2.6) && p.k + p.t > MG[0] && p.k + p.t < MG[1];
  function mallaY(x, z) {
    const p = proj(x, z); if (trasMuro(p) && p.d < 5.6 && hGrava(x, z) < p.h - 0.6) return Math.min(hGrava(x, z), p.h) - 0.3; // la tierra no asoma por delante del muro alto
    const v = p && p.d <= PLANO + 0.6 ? null : villa(x, z); if (v) return relleno(v, natural(x, z)) - (v.cem === 2 ? 0.4 : v.nueva ? 0.16 : 0.05);
    if (!p || p.d >= RADIO) return natural(x, z);
    if (PUENTE && bajoTablero(p.k + p.t)) return natural(x, z);
    const n = natural(x, z), muro = MURO[p.lado].w[p.k * 4 + Math.round(p.t * 3)];
    if (n < p.h && muro) return p.d <= 3.6 ? p.h - 0.2 : n;
    if (p.d <= PLANO + 0.6) return p.h - 0.12;
    return suelo(x, z, n);
  }

  const enGravera = (x, z) => (!!GRAVA && x > -52 && x < -4 && z > 64 && z < 122) || (!!ZBOX && x > ZBOX.c[0] && x < ZBOX.c[1] && z > ZBOX.c[2] && z < ZBOX.c[3]); // aquí, cuadrícula fina también lejos del eje: el escalón del muro no admite celdas grandes
  function malla(HALF, ST, sub, uvDe) {
    const fino = ST / sub, NC2 = Math.round(2 * HALF / ST), NF = NC2 * sub + 1;
    const esFina = (i, j) => { if (i < 0 || j < 0 || i >= NC2 || j >= NC2) return false; const X = -HALF + (i + 0.5) * ST, Z = -HALF + (j + 0.5) * ST, p = proj(X, Z); return (!!p && p.d < 12) || enGravera(X, Z); };
    const F = new Uint8Array(NC2 * NC2); for (let j = 0; j < NC2; j++) for (let i = 0; i < NC2; i++) F[j * NC2 + i] = esFina(i, j) ? 1 : 0;
    const fina = (i, j) => i >= 0 && j >= 0 && i < NC2 && j < NC2 && F[j * NC2 + i] === 1;
    const pos = [], uv = [], ix = [], V = new Map();
    const vert = (a, b) => { // a, b en la rejilla fina
      const q = b * NF + a; let v = V.get(q); if (v !== undefined) return v;
      const x = -HALF + a * fino, z = -HALF + b * fino; let y = mallaY(x, z);
      // en el borde con una celda gruesa se interpola su arista para no dejar rendijas
      if (a % sub && !(b % sub) && !(fina(Math.floor(a / sub), b / sub) && fina(Math.floor(a / sub), b / sub - 1))) { const t = (a % sub) / sub; y = mallaY(x - t * ST, z) * (1 - t) + mallaY(x + (1 - t) * ST, z) * t; }
      else if (b % sub && !(a % sub) && !(fina(a / sub, Math.floor(b / sub)) && fina(a / sub - 1, Math.floor(b / sub)))) { const t = (b % sub) / sub; y = mallaY(x, z - t * ST) * (1 - t) + mallaY(x, z + (1 - t) * ST) * t; }
      v = pos.length / 3; pos.push(x, y, z); uv.push(...uvDe(x, z)); V.set(q, v); return v;
    };
    for (let j = 0; j < NC2; j++) for (let i = 0; i < NC2; i++) {
      const n = F[j * NC2 + i] ? sub : 1, paso = sub / n;
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
        const a = i * sub + u * paso, b = j * sub + v * paso, p00 = vert(a, b), p10 = vert(a + paso, b), p01 = vert(a, b + paso), p11 = vert(a + paso, b + paso);
        ix.push(p00, p01, p10, p10, p01, p11);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // altura del terreno tal como se pinta: la de los triángulos de `malla`, no la del relieve del que salen
  function pintada(HALF, ST, sub) {
    const fino = ST / sub, NC2 = Math.round(2 * HALF / ST), F = new Map(), memo = new Map();
    const fina = (i, j) => { if (i < 0 || j < 0 || i >= NC2 || j >= NC2) return false; const k = j * NC2 + i; let v = F.get(k); if (v === undefined) { const X = -HALF + (i + 0.5) * ST, Z = -HALF + (j + 0.5) * ST, p = proj(X, Z); F.set(k, (v = (!!p && p.d < 12) || enGravera(X, Z))); } return v; };
    const alto = (a, b) => { const k = b * (NC2 * sub + 1) + a; let y = memo.get(k); if (y !== undefined) return y; const x = -HALF + a * fino, z = -HALF + b * fino; y = mallaY(x, z);
      if (a % sub && !(b % sub) && !(fina(Math.floor(a / sub), b / sub) && fina(Math.floor(a / sub), b / sub - 1))) { const t = (a % sub) / sub; y = mallaY(x - t * ST, z) * (1 - t) + mallaY(x + (1 - t) * ST, z) * t; }
      else if (b % sub && !(a % sub) && !(fina(a / sub, Math.floor(b / sub)) && fina(a / sub - 1, Math.floor(b / sub)))) { const t = (b % sub) / sub; y = mallaY(x, z - t * ST) * (1 - t) + mallaY(x, z + (1 - t) * ST) * t; }
      memo.set(k, y); return y; };
    return (x, z) => { const i = Math.floor((x + HALF) / ST), j = Math.floor((z + HALF) / ST), paso = fina(i, j) ? 1 : sub, L = paso * fino, a = Math.floor((x + HALF) / L), b = Math.floor((z + HALF) / L), u = (x + HALF) / L - a, v = (z + HALF) / L - b, A = a * paso, B = b * paso;
      const p10 = alto(A + paso, B), p01 = alto(A, B + paso); return u + v <= 1 ? alto(A, B) * (1 - u - v) + p10 * u + p01 * v : alto(A + paso, B + paso) * (u + v - 1) + p10 * (1 - v) + p01 * (1 - u); };
  }

  // arcén de 20 cm (algo más, hasta tocar el muro) a los dos lados del asfalto
  function arcen(scene, mat0) {
    const mat = mat0 || new THREE.MeshStandardMaterial({ color: 0x9d8f70, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const casco = (i) => NC === 891 && i >= 596 * 4 && i < 768 * 4, piedra = new THREE.MeshStandardMaterial({ color: 0x8d8272, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); // en el casco, encintado de piedra en vez de cuneta con musgo
    for (const lado of [1, -1]) for (const enCasco of NC === 891 ? [false, true] : [false]) {
      const pos = [], ix = [];
      for (let i = 0; i <= NM; i++) { const m = M[i % NM]; for (const o of [ASFALTO - 0.05, BORDE + 0.05]) pos.push(m.x + m.nx * o * lado, m.h + (enCasco ? 0.075 : 0.05), m.z + m.nz * o * lado); if (i < NM && casco(i) === enCasco) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      const me = new THREE.Mesh(g, enCasco ? piedra : mat); me.receiveShadow = true; scene.add(me);
    }
  }

  // acera de losas delante del Ayuntamiento, a ras de la calle
  function acera(scene, hazMat) {
    const cuadricula = (pos, uv, ix) => { // la grava, en cuadrícula de un metro recortada contra las dos calles
      const num = new Map(), x0 = -48, z0 = 70; const v = (i, j) => { const q = i * 1000 + j; if (num.has(q)) return num.get(q); let x = x0 + i, z = z0 + j, fuera = false, g = null; const p = proj(x, z); let borde = false;
        if (p && p.d < 4.3) { const L = p.k >= 756 ? 3.93 : 4.12, m = M[(p.k * 4 + Math.round(p.t * 4)) % NM], falta = L - (p.lado < 0 ? p.d : -p.d); if (falta > 0) { borde = true; x -= m.nx * falta; z -= m.nz * falta; } }
        g = grava(x, z); if (!g && !borde || g && g.d > 1.2) fuera = true; const r = { n: pos.length / 3, fuera, borde }; pos.push(x, (g ? relleno(g, natural(x, z)) : hGrava(x, z)) + 0.05, z); uv.push(x / 4, z / 4); num.set(q, r); return r; };
      for (let i = 0; i < 50; i++) for (let j = 0; j < 50; j++) { const q = [v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)]; if (q.some((a) => a.fuera) || q.every((a) => a.borde)) continue; ix.push(q[0].n, q[1].n, q[2].n, q[0].n, q[2].n, q[3].n); }
    };
    for (const Z of ZONAS) for (const [ua, ub, tipo, tope] of Z.suelo || [[Z.U[0], Z.U[1] - 0.25, Z.cem ? 'cemento' : 'losa']]) { const pos = [], uv = [], ix = [], cem = tipo === 'cemento', alza = Z.lado < 0 || Z.suelo, i0 = Math.ceil(ua * 4), i1 = Math.floor(ub * 4), hasta = tope || (tipo === 'asfalto' ? 99 : Z.pav || 99), N = tipo === 'asfalto' ? 18 : tipo === 'grava' ? 16 : 9;
    if (tipo === 'grava') cuadricula(pos, uv, ix); else for (let i = i0; i <= i1; i++) { const m = M[i], f = Math.min(hasta, Math.max(4.6, fondo(Z, i / 4))) + 0.2;
      for (let j = 0; j <= N; j++) { const d = Z.auto ? (j < 2 ? 3.93 + 0.02 * j : 3.95 + (f - 3.95) * (j - 1) / (N - 1)) : 3.9 + (f - 3.9) * j / N, x = m.x + m.nx * d * Z.lado, z = m.z + m.nz * d * Z.lado; pos.push(x, Z.auto ? m.h + BORDILLO + 0.05 + (j ? 0 : -0.07) : alza ? ground(x, z) + 0.05 : Math.min(m.h, ground(x, z) + 0.02) + 0.045, z); uv.push(x / (tipo === 'cantos' ? 5.2 : 4), z / (tipo === 'cantos' ? 5.2 : 4)); if (i < i1 && j < N) { const k = (i - i0) * (N + 1) + j; ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } }
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#7f6a5a'; g.fillRect(0, 0, 512, 512);
    if (cem) { g.fillStyle = '#8b857c'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 5200; k++) { const v = r(), t = 1 + r() * r() * (k < 160 ? 46 : 4); g.fillStyle = v < 0.5 ? `rgba(64,60,54,${r() * (k < 160 ? 0.07 : 0.3)})` : `rgba(186,178,164,${r() * (k < 160 ? 0.08 : 0.3)})`; g.beginPath(); g.arc(r() * 512, r() * 512, t, 0, 7); g.fill(); } g.strokeStyle = 'rgba(48,45,40,.55)'; g.lineWidth = 2; for (const y of [2, 258]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.moveTo(y, 0); g.lineTo(y, 512); g.stroke(); } } // cemento gastado, en paños de 2 m
    else [58, 70, 46, 64, 52, 74, 62, 86].reduce((y, h) => { const cor = [0]; while (cor[cor.length - 1] < 430) cor.push(cor[cor.length - 1] + 60 + r() * 60); cor[cor.length - 1] = 512; for (let k = 1; k < cor.length; k++) { const v = 0.86 + r() * 0.26; g.fillStyle = `rgb(${184 * v | 0},${156 * v | 0},${134 * v | 0})`; g.fillRect(cor[k - 1] + 2, y + 2, cor[k] - cor[k - 1] - 4, h - 4); } return y + h; }, 0);
    if (tipo === 'cantos') for (const [x0, y0, an, al] of [[92, 84, 190, 146], [340, 60, 150, 170], [84, 316, 160, 160], [318, 318, 178, 130]]) { g.fillStyle = '#8f7c64'; g.fillRect(x0, y0, an, al); for (let k = 0; k < an * al / 26; k++) { const v = 0.6 + r() * 0.55, a = 1.5 + r() * 2.6; g.fillStyle = `rgb(${196 * v | 0},${176 * v | 0},${146 * v | 0})`; g.beginPath(); g.ellipse(x0 + a + r() * (an - 2 * a), y0 + a + r() * (al - 2 * a), a, a * 0.72, r() * 3, 0, 7); g.fill(); } } // paños de cantos entre losas
    if (tipo === 'grava') { g.fillStyle = '#a3957d'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 60; k++) { g.fillStyle = r() < 0.5 ? 'rgba(120,108,88,.10)' : 'rgba(206,192,164,.12)'; g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 70, 0, 7); g.fill(); } for (let k = 0; k < 15000; k++) { const v = 0.55 + r() * 0.65, a = 0.8 + r() * r() * 3.4, x = r() * 512, y = r() * 512; g.fillStyle = 'rgba(50,42,32,.35)'; g.fillRect(x, y + a * 0.6, a * 1.6, a * 0.7); g.fillStyle = `rgb(${186 * v | 0},${172 * v | 0},${148 * v | 0})`; g.beginPath(); g.ellipse(x + a, y + a * 0.5, a, a * 0.7, r() * 3, 0, 7); g.fill(); } }
    if (tipo === 'asfalto') { g.fillStyle = '#4b4a48'; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 9000; k++) { const v = 40 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v - 3},.55)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals();
    const m0 = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), me = new THREE.Mesh(ge, hazMat ? hazMat(m0) : m0); me.receiveShadow = true; scene.add(me); }
  }

  // sillares grandes y lisos de piedra rosada, la de Sepúlveda: cinco por hilada (6,6 m) y dos hiladas contrapeadas (2,2 m)
  function piedra(albardilla) {
    const W = 2048, A = albardilla ? 128 : 704, c = document.createElement('canvas'); c.width = W; c.height = A; const g = c.getContext('2d'); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const TON = albardilla ? ['#b59d80', '#a99579', '#b8a286'] : ['#dcb088', '#cf9f78', '#e6c09b', '#d6a981', '#dfb793'], hil = albardilla ? 1 : 2, H = A / hil; g.fillStyle = '#8d7257'; g.fillRect(0, 0, W, A);
    for (let f = 0; f < hil; f++) { const N = albardilla ? 4 : 5, m = Array.from({ length: N }, () => 0.86 + r() * 0.28), tot = m.reduce((a, b) => a + b, 0); let x = f * W / N / 2;
      for (let k = 0; k < N; k++) { const w = m[k] / tot * W, y = f * H; for (const dx of [0, -W]) { const X = x + dx; if (X > W || X + w < 0) continue; const s0 = s; g.save(); g.beginPath(); g.rect(X + 2.5, y + (albardilla ? 0 : 2.5), w - 5, H - (albardilla ? 0 : 5)); g.clip(); g.fillStyle = TON[Math.floor(r() * TON.length)]; g.fillRect(X, y, w, H);
          for (let q = 0; q < 26; q++) { const a = 30 + r() * 150; g.fillStyle = r() < 0.5 ? `rgba(120,78,50,${0.03 + r() * 0.05})` : `rgba(250,226,196,${0.03 + r() * 0.06})`; g.beginPath(); g.ellipse(X + r() * w, y + r() * H, a, a * (0.2 + r() * 0.3), r() * 0.5 - 0.25, 0, 7); g.fill(); }
          for (let q = 0; q < 420; q++) { g.fillStyle = r() < 0.6 ? `rgba(92,64,44,${r() * 0.28})` : `rgba(255,238,214,${r() * 0.25})`; const t = 0.7 + r() * r() * 3.4; g.fillRect(X + r() * w, y + r() * H, t, t); }
          g.strokeStyle = 'rgba(70,48,32,.30)'; g.lineWidth = 7; g.strokeRect(X, y, w, H); g.restore(); if (dx === 0) s = s0; } x += w; } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3, albardilla ? 1 : 0.5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // muros: malla + segmentos de colisión en la cara interior
  function muros(scene, addSeg, libre) {
    const pos = [], uv = [], pos2 = [], uv2 = [], lista = [], rail = [], talud = [], CAN = 0.14; let arranque = 0, vuelve = 0; // CAN: canto de la albardilla
    const metal = (a, b, c, d) => rail.push(...a, ...b, ...c, ...a, ...c, ...d);
    const cara = (a, b, c, d, u0, u1, v0, v1) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); };
    const P3 = (q, y) => [q[0], y, q[1]], copa = (a, b, c, d, u0, u1, v0, v1) => { pos2.push(...a, ...b, ...c, ...a, ...c, ...d); uv2.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); };
    // un trozo de muro entre dos secciones { p: punto, n: normal hacia fuera, t: altura de arriba, b: base }: paño de sillares y albardilla corrida que vuela 5 cm
    const pieza = (A, B, u0, u1, tapaA, tapaB) => { const q = (S, o) => [S.p[0] + S.n[0] * o, S.p[1] + S.n[1] * o], g = GRUESO / 2, e = g + 0.05, ta = A.t - CAN, tb = B.t - CAN, v = (y, S) => (y - S.t + 1) / 1.1;
      pos.push(...P3(q(A, -g), A.b), ...P3(q(B, -g), B.b), ...P3(q(B, -g), tb), ...P3(q(A, -g), A.b), ...P3(q(B, -g), tb), ...P3(q(A, -g), ta)); uv.push(u0, v(A.b, A), u1, v(B.b, B), u1, v(tb, B), u0, v(A.b, A), u1, v(tb, B), u0, v(ta, A));
      pos.push(...P3(q(B, g), B.b), ...P3(q(A, g), A.b), ...P3(q(A, g), ta), ...P3(q(B, g), B.b), ...P3(q(A, g), ta), ...P3(q(B, g), tb)); uv.push(u1, v(B.b, B), u0, v(A.b, A), u0, v(ta, A), u1, v(B.b, B), u0, v(ta, A), u1, v(tb, B));
      copa(P3(q(A, -e), ta), P3(q(B, -e), tb), P3(q(B, -e), B.t - 0.02), P3(q(A, -e), A.t - 0.02), u0, u1, 0, 0.3); copa(P3(q(B, e), tb), P3(q(A, e), ta), P3(q(A, e), A.t - 0.02), P3(q(B, e), B.t - 0.02), u1, u0, 0, 0.3); copa(P3(q(A, -e), A.t - 0.02), P3(q(B, -e), B.t - 0.02), P3(q(B, e), B.t), P3(q(A, e), A.t), u0, u1, 0.3, 1); copa(P3(q(B, -e), tb), P3(q(A, -e), ta), P3(q(A, e), ta), P3(q(B, e), tb), u1, u0, 0, 0.6);
      for (const [S, si, d] of [[A, tapaA, 1], [B, tapaB, -1]]) if (si) { const t = S.t - CAN; cara(P3(q(S, g * d), S.b), P3(q(S, -g * d), S.b), P3(q(S, -g * d), t), P3(q(S, g * d), t), 0.05, 0.19, v(S.b, S), v(t, S)); copa(P3(q(S, e * d), t), P3(q(S, -e * d), t), P3(q(S, -e * d), S.t), P3(q(S, e * d), S.t), 0.05, 0.2, 0, 0.3); } };
    const vallas = [];
    for (const lado of [1, -1]) {
      const { w, muro, baja } = MURO[lado]; let acc = 0; const pto = (m, o) => [m.x + m.nx * o * lado, m.z + m.nz * o * lado], medio = (i) => { const p = pto(M[i], EJE_MURO), q = pto(M[(i + 1) % NM], EJE_MURO); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
      // hay: tramos que de verdad se levantan (sin invadir la calzada en cruces y horquillas ni meterse en un edificio). Con esto se sabe dónde acaba cada muro y se cierra su testa; los huecos sueltos de medio metro o un metro se rellenan
      const hay = new Uint8Array(NM), casa = new Uint8Array(NM); for (let i = 0; i < NM; i++) { const j = (i + 1) % NM, a = M[i]; if (!w[i] || !w[j] || (PUENTE && i >= TRAMO[0] * 4 && i < TRAMO[1] * 4)) continue; const [cx, cz] = medio(i), p = proj(cx, cz);
        if (p && p.d < BORDE - (GRAVA && lado < 0 && a.i >= 750 && a.i < 757 ? 0.75 : 0.05)) continue; /* en el vértice de la horquilla los tramos se apelotonan, pero el muro no se corta */ const i1 = pto(a, EJE_MURO - GRUESO / 2), i2 = pto(M[j], EJE_MURO - GRUESO / 2); if (Math.hypot(i2[0] - i1[0], i2[1] - i1[1]) > 4) continue; if (!(GRAVA && lado < 0 && a.i >= 752 && a.i < 757) && !libre(cx, cz)) { casa[i] = 1; continue; } hay[i] = 1; }
      for (let i = 0; i < NM; i++) if (casa[i] && muro[i] && hay[(i + NM - 1) % NM]) { let n = 1; while (n < 3 && casa[(i + n) % NM]) n++; if (hay[(i + n) % NM] && muro[(i + n) % NM]) for (let q = 0; q < n; q++) hay[(i + q) % NM] = 1; }
      const clase = (k) => (hay[k] ? (muro[k] ? 2 : 1) : 0);
      for (let i = 0; i < NM; i++) {
        const j = (i + 1) % NM, a = M[i], b = M[j];
        if (!w[i] || !w[j] || (PUENTE && i >= TRAMO[0] * 4 && i < TRAMO[1] * 4)) continue;
        const pt = (m, o) => [m.x + m.nx * o * lado, m.z + m.nz * o * lado];
        if (!hay[i]) continue; const [cx, cz] = medio(i);
        const i1 = pt(a, EJE_MURO - GRUESO / 2), i2 = pt(b, EJE_MURO - GRUESO / 2), e1 = pt(a, EJE_MURO + GRUESO / 2), e2 = pt(b, EJE_MURO + GRUESO / 2);
        const largo = Math.hypot(i2[0] - i1[0], i2[1] - i1[1]); if (largo > 4) continue;
        const base = (m) => Math.min(m.h, natural(m.x + m.nx * 4.6 * lado, m.z + m.nz * 4.6 * lado)) - 0.5 - (GRAVA && lado < 0 && m.i > 741 && m.i < 757 ? 7.5 : 0); /* el muro de contención baja hasta el aparcamiento */
        const ya = base(a), yb = base(b), ta = a.h + ALTO, tb = b.h + ALTO, u0 = acc / 2.2, u1 = (acc + largo) / 2.2, va = (ya - a.h) / 1.1, vt = ALTO / 1.1; acc += largo;
        const P = (q, y) => [q[0], y, q[1]];
        if (!muro[i]) { // quitamiedos metálico: banda ondulada sobre postes, con el talud tapado debajo del arcén
          const c1 = pt(a, EJE_MURO), c2 = pt(b, EJE_MURO), banda = (y0, y1, o) => { const q1 = pt(a, EJE_MURO - o), q2 = pt(b, EJE_MURO - o); return [P(q1, a.h + y0), P(q2, b.h + y0), P(q2, b.h + y1), P(q1, a.h + y1)]; };
          for (const [y0, y1, o] of [[0.42, 0.54, 0.1], [0.54, 0.62, 0.04], [0.62, 0.74, 0.1]]) metal(...banda(y0, y1, o));
          if (i % 2 === 0) { const d = 0.05, q = [[c1[0] - d, c1[1] - d], [c1[0] + d, c1[1] - d], [c1[0] + d, c1[1] + d], [c1[0] - d, c1[1] + d]]; for (let k = 0; k < 4; k++) metal(P(q[k], ya), P(q[(k + 1) % 4], ya), P(q[(k + 1) % 4], a.h + 0.78), P(q[k], a.h + 0.78)); }
          const s1 = pt(a, BORDE + 0.05), s2 = pt(b, BORDE + 0.05); talud.push(...P(s1, ya), ...P(s2, yb), ...P(s2, b.h + 0.05), ...P(s1, ya), ...P(s2, b.h + 0.05), ...P(s1, a.h + 0.05));
          addSeg([i1[0], i1[1], i2[0], i2[1], { h: a.h, baja: baja[i], x: cx, z: cz, valla: true }]); lista.push([cx, cz, lado]); vallas.push([i, lado]); continue;
        }
        if (VILLA && lado === 1 && j <= VILLA[0] * 4 && j > 2500) arranque = j; if (VIOL && lado === -1 && !vuelve && i >= VIOL[1] * 4 - 1 && i < VIOL[1] * 4 + 12) vuelve = i;
        if (PATIO && lado === 1 && i >= 685 * 4 && i < 690 * 4) { const q = (m, y) => { const p = pt(m, EJE_MURO); return { x: p[0], z: p[1], nx: m.nx, nz: m.nz, h: m.h, b: y }; }; (lista.sancho ||= [q(a, ya)]).push(q(b, yb)); addSeg([i1[0], i1[1], i2[0], i2[1], { h: a.h, baja: baja[i], x: cx, z: cz }]); lista.push([cx, cz, lado]); continue; } // lo levanta muro-sancho.js
        const sec = (m, y) => ({ p: pt(m, EJE_MURO), n: [m.nx * lado, m.nz * lado], t: m.h + ALTO, b: y }); pieza(sec(a, ya), sec(b, yb), u0, u1, clase((i + NM - 1) % NM) !== 2, clase(j) !== 2);
        addSeg([i1[0], i1[1], i2[0], i2[1], { h: a.h, baja: baja[i], x: cx, z: cz }]); lista.push([cx, cz, lado]);
      }
    }
    // machones macizos que cierran la testa de un muro del mapa que acababa hueco: [x, z, rumbo, largo, ancho, base, alto]
    if (NC === 891) for (const [x, z, a, l, g, y0, y1] of MACHONES) { const caja = (f, vu, b, t, u) => { const c = Math.cos(a), s = Math.sin(a), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + c * i * (l / 2 + vu) - s * j * (g / 2 + vu), z + s * i * (l / 2 + vu) + c * j * (g / 2 + vu)]); for (let k = 0; k < 4; k++) f(P3(q[(k + 1) % 4], b), P3(q[k], b), P3(q[k], t), P3(q[(k + 1) % 4], t), 0.02, 0.02 + u, 0, Math.min(0.9, (t - b) / 1.1)); f(P3(q[3], t), P3(q[2], t), P3(q[1], t), P3(q[0], t), 0.05, 0.05 + u, 0.3, 0.9); f(P3(q[0], b), P3(q[1], b), P3(q[2], b), P3(q[3], b), 0.05, 0.05 + u, 0.3, 0.9); }; const h = proj(x, z).h; caja(cara, 0, h + y0, h + y1 - 0.12, 0.2); { const c = Math.cos(a), t = Math.sin(a), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + c * i * l / 2 - t * j * g / 2, z + t * i * l / 2 + c * j * g / 2]); for (let k = 0; k < 4; k++) addSeg([...q[k], ...q[(k + 1) % 4]]); } caja(copa, 0.05, h + y1 - 0.12, h + y1, 0.25); }
    if (VILLA) { // el muro de la carretera sigue hasta el pretil del mirador, sin hueco, bordeando la acera; el pretil también para el coche
      const m = M[arranque || Math.round(VILLA[0] * 4)], a = [m.x + m.nx * EJE_MURO, m.z + m.nz * EJE_MURO], fin = [15.84, 21.0], c1 = [a[0] + m.nz * 1.6 + m.nx * 1.2, a[1] - m.nx * 1.6 + m.nz * 1.2], c2 = [fin[0] - 0.6, fin[1] - 3.2], N = 10, B = (t) => [0, 1].map((k) => a[k] * (1 - t) ** 3 + 3 * c1[k] * t * (1 - t) ** 2 + 3 * c2[k] * t * t * (1 - t) + fin[k] * t ** 3), y0 = m.h + ALTO, y1 = MIRADOR, L = [];
      for (let i = 0; i <= N; i++) { const p = B(i / N), q = B(Math.min(1, i / N + 0.02)), o = B(Math.max(0, i / N - 0.02)), l = Math.hypot(q[0] - o[0], q[1] - o[1]), n = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l], t = y0 + (y1 - y0) * i / N; L.push({ p, n, t, b: Math.min(t - 1, natural(p[0] + n[0] * 0.7, p[1] + n[1] * 0.7)) - 0.6 }); }
      let u = 0; for (let i = 0; i < N; i++) { const A = L[i], C = L[i + 1], l = Math.hypot(C.p[0] - A.p[0], C.p[1] - A.p[1]) / 2.2; pieza(A, C, u, u + l, false, i === N - 1); u += l; addSeg([A.p[0] - A.n[0] * GRUESO / 2, A.p[1] - A.n[1] * GRUESO / 2, C.p[0] - C.n[0] * GRUESO / 2, C.p[1] - C.n[1] * GRUESO / 2, { h: A.t - ALTO, baja: true, x: (A.p[0] + C.p[0]) / 2, z: (A.p[1] + C.p[1]) / 2 }]); lista.push([A.p[0], A.p[1], 1]); }
      addSeg([15.76, 20.75, 24.4, 22.2]);
      // el muro que baja vuelve hasta la esquina de La Violeta
      { const m = M[vuelve || Math.round(VIOL[1] * 4)], a = [m.x - m.nx * EJE_MURO, m.z - m.nz * EJE_MURO], b = [110.15, 99.75], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]); a[0] += (b[0] - a[0]) / l0 * 0.12; a[1] += (b[1] - a[1]) / l0 * 0.12; const l = l0 - 0.12, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], S = [0, 0.5, 1].map((t) => { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return { p, n, t: m.h + ALTO, b: Math.min(m.h, natural(...p)) - 0.8 }; }); for (let i = 0; i < 2; i++) pieza(S[i], S[i + 1], i * l / 4.4, (i + 1) * l / 4.4, false, i === 1); addSeg([...a, ...b, { h: m.h, baja: true, x: a[0], z: a[1] }]); }
    }
    const sup = (p, u, alb) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const mat = new THREE.MeshStandardMaterial({ map: piedra(alb), roughness: 0.95, side: THREE.DoubleSide }); MAT_MURO.push(mat); const me = new THREE.Mesh(g, mat); me.castShadow = me.receiveShadow = true; scene.add(me); return mat; };
    const mm0 = sup(pos, uv, false), mm1 = sup(pos2, uv2, true);
    if (PUENTE) { const q = crearPuente(scene, addSeg, { M, natural, piedra: mm0, labra: mm1 }); lista.push(...q.lista); }
    const suelta = (v, mat) => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.computeVertexNormals(); const mm = new THREE.Mesh(gg, mat); mm.castShadow = mm.receiveShadow = true; scene.add(mm); };
    suelta(rail, new THREE.MeshStandardMaterial({ color: 0xc3c8cc, metalness: 0.65, roughness: 0.38, side: THREE.DoubleSide }));
    // lonas de publicidad en algunas vallas: estudio, Ayuntamiento, Taberna del Peri, chucherías El Goloso y la dirección del juego
    if (NC === 891) {
      const L = [], LU = [], hay = new Set(vallas.map(([i, l]) => i * l)), CADA = 44, LARGO = 4; let n = 0, ult = -1e9, la = 0;
      const pega = (i, lado) => { for (let q = -3; q < LARGO + 3; q++) if (!hay.has((i + q) * lado)) return false; return true; };
      for (const [i, lado] of vallas) { if (lado !== la) { la = lado; ult = i - CADA + 12; } if (i - ult < CADA || !pega(i, lado)) continue; ult = i; const v0 = 1 - (n % 5 + 1) / 5, v1 = v0 + 0.2; n++;
        for (let q = 0; q < LARGO; q++) { const a = M[i + q], b = M[(i + q + 1) % NM], pt = (m, y) => [m.x + m.nx * (EJE_MURO - 0.13) * lado, m.h + y, m.z + m.nz * (EJE_MURO - 0.13) * lado], ua = lado > 0 ? 1 - q / LARGO : q / LARGO, ub = lado > 0 ? 1 - (q + 1) / LARGO : (q + 1) / LARGO, A0 = pt(a, 0.12), B0 = pt(b, 0.12), A1 = pt(a, 0.86), B1 = pt(b, 0.86);
          if (lado > 0) { L.push(...A0, ...A1, ...B1, ...A0, ...B1, ...B0); LU.push(ua, v0, ua, v1, ub, v1, ua, v0, ub, v1, ub, v0); } else { L.push(...A0, ...B1, ...A1, ...A0, ...B0, ...B1); LU.push(ua, v0, ub, v1, ua, v1, ua, v0, ub, v0, ub, v1); } } }
      const t = new THREE.TextureLoader().load(new URL(MAT + 'lonas.webp?v=2', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(LU, 2)); g.computeVertexNormals(); const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, side: THREE.DoubleSide })); me.castShadow = me.receiveShadow = true; scene.add(me); lista.lonas = n;
    }
    suelta(talud, new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 1, side: THREE.DoubleSide }));
    return lista;
  }

  return { MAT_MURO, H, proj, ground, malla, pintada, arcen, acera, conos: CONOS, muros, muro: porIndice, admite, villa, enBox, boxXZ, boxPoly, enGrava: (x, z) => !!GRAVA && grava(x, z)?.d === 0, PLANO };
}
