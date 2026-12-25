// Firme de carretera de pueblo: ondulaciones, baches (muchos con agua), parches, zanjas y tapas de alcantarilla.
// Un solo mapa en coordenadas de la carretera: S = metros recorridos por el eje, L = metros a la derecha del eje.
// La misma cuenta está en GLSL (dibujo del asfalto) y en JS (ruedas, cámara, sonido y salpicaduras): lo que se ve es lo que se pisa.
import * as THREE from 'three';
export const AJUSTE = { ondas: 1, baches: 1, parches: 1 }; // fuerza con la que se notan al conducir (0 = liso)
const RN = 256, RD = new Uint8Array(RN * RN); { let s = 4321; for (let i = 0; i < RD.length; i++) RD[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 255.999; }
export const RT = { value: new THREE.DataTexture(RD, RN, RN, THREE.RedFormat) }; RT.value.wrapS = RT.value.wrapT = THREE.RepeatWrapping; RT.value.minFilter = RT.value.magFilter = THREE.LinearFilter; RT.value.needsUpdate = true;
export const rj = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), q = (a, b) => RD[(b & 255) * RN + (a & 255)] / 255; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
export const esc = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tb = (i, j) => RD[(j & 255) * RN + (i & 255)] / 255;
const VT = { value: new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat) }; VT.value.needsUpdate = true; export const PUEBLO_T = VT; // dónde hay casas (cada 4 m)
export const GLSL = `
float tb(int i, int j){ return texelFetch(tablaR, ivec2(i, j) & 255, 0).r; }
// al: altura (m) · hoyo: dentro de un bache · agua: bache lleno · par: parche · tono: color del parche · junta: betún del borde · tapa: tapa de hierro (radio en w)
void firme(float S, float L, out float mal, out float al, out float hoyo, out float agua, out float par, out float tono, out float junta, out vec3 tapa){
  float pu = texelFetch(villaT, ivec2(int(S / 4.0) % textureSize(villaT, 0).x, 0), 0).r; mal = clamp(rl(vec2(S * 0.021 + 5.3, 3.7)) + pu * 0.16, 0.0, 1.0);
  al = (rj(vec2(S * 0.16, L * 0.35 + 9.0)) - 0.5) * 0.040 * (0.5 + mal) + (rj(vec2(S * 0.55 + 40.0, L * 0.8)) - 0.5) * 0.018 + (rj(vec2(S * 1.7, L * 1.7 + 80.0)) - 0.5) * 0.008;
  hoyo = agua = par = tono = junta = 0.0; tapa = vec3(9.0);
  { int i = int(floor(S / 12.0)), f = (i >> 8) * 7; float r = tb(i + 11, 60 + f), a = tb(i, 61 + f), b = tb(i, 62 + f), c = tb(i, 63 + f), o = tb(i, 64 + f), d = 9.0, h = 0.0; float dS = S - (float(i) + 0.5 + (c - 0.5) * 0.25) * 12.0;
    if (r < 0.60) { d = max(abs(dS) - (0.7 + 2.3 * a), abs(L - (o - 0.5) * 4.6) - (0.5 + 1.2 * b)); h = 0.012; } else if (r < 0.80) { d = abs(dS + L * (o - 0.5) * 0.5) - (0.24 + 0.22 * a); h = -0.022; }
    d += (rl(vec2(S * 3.1, L * 3.1)) - 0.5) * 0.07; par = smoothstep(0.03, -0.03, d); junta = smoothstep(0.055, 0.012, abs(d)); tono = b; al += h * par; }
  { int i = int(floor(S / 5.5)), j = int(floor(L / 2.4667 + 1.5)), f = (i >> 8) * 7; float r = tb(i, 100 + j + f);
    if (r < 0.10 + 0.55 * smoothstep(0.36, 0.72, mal)) { float a = tb(i, 110 + j + f), b = tb(i, 120 + j + f), c = tb(i, 130 + j + f), o = tb(i, 140 + j + f), q = tb(i, 150 + j + f), R = 0.17 + 0.40 * c * sqrt(c);
      vec2 d = vec2(S - (float(i) + 0.5 + (a - 0.5) * 0.5) * 5.5, L - (float(j) - 1.0 + (b - 0.5) * 0.35) * 2.4667) / vec2(R * (1.0 + 0.7 * o), R); float e = length(d) + (rl(vec2(S, L) * 5.0 + 21.0) - 0.5) * 0.60 + (rl(vec2(S, L) * 17.0) - 0.5) * 0.18;
      hoyo = smoothstep(1.0, 0.62, e); al += -(0.026 + 0.050 * q) * hoyo + 0.007 * smoothstep(1.55, 1.05, e) * (1.0 - hoyo); agua = smoothstep(0.86, 0.70, e) * step(0.30, tb(i, 160 + j + f)); } }
  if (pu > 0.5) { int i = int(floor(S / 21.0)), f = (i >> 8) * 7; if (tb(i, 180 + f) < 0.72) { vec2 d = vec2(S - (float(i) + 0.2 + 0.6 * tb(i, 181 + f)) * 21.0, L - (tb(i, 182 + f) - 0.5) * 4.4); tapa = vec3(d, length(d)); float k = smoothstep(0.36, 0.33, tapa.z); al = mix(al, al - 0.022, k); hoyo *= 1.0 - k; agua *= 1.0 - k; } }
}`;
// Manto que tapa la carretera en los terrenos del quad (manto.js lo dibuja). h: altura sobre la calzada (m) · c: cuánto la tapa (0-1)
export const MANTO = { t: '', u: { value: 0 } }, CELDA = [1.1, 0.74, 10], RELIEVE = { arena: 1, duna: 1, pedregal: 1 }; // RELIEVE: fuerza de las ondas y las piedras (0 = liso)
const MT = { h: 0, c: 0, d: 0, s: 0 }, PD = { S: 0, L: 0, r: 0, q: 0, a: 0, s: 0 }, camp = (x, m, a) => Math.exp(-(((x - m) / a) ** 2)); let LARGO = 1e9;
// montones de arena que cruzan la calzada (solo en dunas): suben el suelo de verdad, así que con velocidad se salta. S0: cresta · H: alto · sube y cae: metros · lado: 0 cruza entera, ±1 lengua que entra desde esa orilla
export const MONTONES = []; let CAJON = [];
function ponMontones(proj) { // rectas sin curva cerrada detrás, lejos de la meta y de los saltos que ya tiene el trazado
  MONTONES.length = 0; const w = (a) => Math.atan2(Math.sin(a), Math.cos(a)), I = (i) => ((i % N) + N) % N, an = (i) => Math.atan2(C[I(i + 1) * 2 + 1] - C[I(i) * 2 + 1], C[I(i + 1) * 2] - C[I(i) * 2]), H = Array.from({ length: N }, (_, i) => proj(C[i * 2], C[i * 2 + 1])?.h ?? 0), K = (i) => (H[I(i + 3)] - 2 * H[I(i)] + H[I(i - 3)]) / 142;
  const giro = (i, a, b) => { let m = 0; for (let q = a; q <= b; q++) m = Math.max(m, Math.abs(w(an(i + q) - an(i)))); return m; }; let ult = -99, lengua = -99;
  for (let i = 16; i < N - 14; i++) { const r = tb(i, 231), p = tb(i, 232), t = tb(i, 233); let rasante = false; for (let q = -9; q <= 9; q++) if (K(i + q) < -0.0036) rasante = true;
    if (!rasante && i - ult >= 24 + Math.floor(p * 12) && giro(i, -4, 13) < 0.30) { ult = i; MONTONES.push({ k: i, S0: ACC[i] + r * 3, H: 0.52 + 0.26 * t, sube: 7.5 + 2.5 * p, cae: 3.0 + r, lado: 0, s: i * 1.7 }); }
    else if (i - ult >= 8 && i - lengua >= 13 && giro(i, -2, 5) < 0.45 && r < 0.5) { lengua = i; MONTONES.push({ k: i, S0: ACC[i] + 2, H: 0.22 + 0.20 * t, sube: 6 + 3 * p, cae: 4 + 2 * r, lado: tb(i, 234) < 0.5 ? -1 : 1, s: i * 1.7 }); } }
  CAJON = Array.from({ length: Math.ceil(ACC[N] / 10) + 1 }, () => []); for (const m of MONTONES) for (let b = Math.max(0, Math.floor((m.S0 - m.sube - 2) / 10)); b <= Math.floor((m.S0 + m.cae + 2) / 10); b++) CAJON[b]?.push(m);
}
export function montonEn(S, L) { const l = CAJON[Math.floor(S / 10)]; if (!l || !l.length) return 0; const a = Math.abs(L); if (a > 3.66) return 0; let d = 0;
  for (const m of l) { const u = S - m.S0 - (rj(L * 0.34 + m.s, 5.5) - 0.5) * 2.4, p = u < 0 ? Math.max(0, 1 + u / m.sube) : 1 - esc(0, m.cae, u); if (p <= 0) continue; const forma = u < 0 ? p ** 1.55 * (1 - 0.10 * esc(0.90, 1, p)) : 0.90 * p; d = Math.max(d, m.H * forma * (0.78 + 0.44 * rj(L * 0.5 + m.s, 9.5)) * (m.lado ? 1 - esc(-0.9, 1.0, 0.6 - L * m.lado) : 1)); }
  return d * (1 - esc(2.7, 3.62, a)); }
// pedregal: por zonas, para que no se repita. bravo: 0 grava suelta … 1 canchal de piedra gorda · arenaEn: 0 piedra … 1 lengua de arena entre las piedras
const bravo = (S) => esc(0.30, 0.68, rj(S * 0.031 + 20, 6.5)), arenaEn = (S, L) => esc(0.655, 0.80, rj(S * 0.075 + 70, L * 0.30 + 41) + 0.07 * esc(2.2, 3.1, Math.abs(L)));
export function mantoEn(S, L) {
  const a = Math.abs(L), par = rj(S * 0.11, L * 0.42 + 30), va = (rj(S * 0.03 + 9, 0.5) - 0.5) * 1.5, rod = camp(L - va, -1.05, 0.36) + camp(L - va, 1.05, 0.36), ori = esc(2.35, 3.2, a) * (1 - esc(3.35, 3.7, a) * 0.8), k = RELIEVE[MANTO.t], mon = rj(S * 0.22, L > 0 ? 7 : 19); let h, c;
  if (MANTO.t === 'arena') { c = esc(0.10, 0.32, par + 0.45 * ori - 0.13 * rod); h = c * (0.030 + (0.070 * (rj(S * 0.32 + L * 0.10, L * 0.22 + 60) - 0.5) - 0.030 * rod) * k + ori * (0.020 + 0.150 * mon)); }
  else if (MANTO.t === 'duna') { const f = S / 9.5 + rj(S * 0.035, L * 0.24) * 1.4 + L * 0.05, p = f - Math.floor(f), o = p < 0.68 ? esc(0, 0.68, p) : 1 - esc(0.68, 1, p), am = 0.30 + 0.70 * esc(0.25, 0.75, rj(S * 0.05 + 50, 3)); c = esc(-0.02, 0.06, par + 0.3 * ori); h = c * (0.020 + (0.120 * am * o - 0.026 * rod) * k + ori * (0.03 + 0.200 * mon) * (1 - 0.4 * o)); }
  else { const sa = arenaEn(S, L), z = bravo(S); MT.s = sa; c = esc(0.02, 0.20, par + 0.35 * ori - 0.06 * rod); h = c * (0.030 + ((0.050 + 0.050 * z) * (rj(S * 0.33 + L * 0.13, L * 0.42 + 60) - 0.5) + (0.030 + 0.030 * z) * (1 - 0.7 * sa) * (rj(S * 0.95, L * 0.95 + 9) - 0.5) - 0.034 * rod) * k + 0.030 * sa + ori * (0.02 + 0.150 * mon)); }
  if (a > 3.1) { const e = 1 - esc(-0.12, 0.12, a - 3.24 - 0.50 * rj(S * 0.55, L > 0 ? 3 : 13)); h *= e; c *= e; } // orilla irregular
  const b = Math.min(1, Math.min(S, LARGO - S) / 3); if (b < 1) { h *= Math.max(0, b); c = 0.9 + (c - 0.9) * Math.max(0, b); } // en la junta de la vuelta los dos lados casan
  MT.d = 0; if (MANTO.t === 'duna') { MT.d = montonEn(S, L); if (MT.d > 0.02) c = Math.max(c, esc(0.02, 0.10, MT.d)); } MT.h = h; MT.c = c; return MT;
}
export function piedraEn(i, j) { // piedra suelta de la celda (i a lo largo, j a lo ancho), o null. r: radio · a: lo que asoma respecto al radio (las gordas de la zona de paso son lajas hundidas) · s: arena que la rodea
  const f = (i >> 8) * 7, L = (j - 4.5 + (tb(i, 200 + j + f) - 0.5) * 0.7) * CELDA[1], S = (i + 0.5 + (tb(i, 220 + j + f) - 0.5) * 0.8) * CELDA[0], o = Math.abs(L) > 2.5, z = bravo(S), s = arenaEn(S, L), rod = Math.abs(Math.abs(L - (rj(S * 0.03 + 9, 0.5) - 0.5) * 1.5) - 1.05) < 0.34;
  if (Math.abs(L) > 3.4 || tb(i, 190 + j + f) > (o ? 0.92 : (0.42 + 0.46 * z) * (rod ? 0.45 : 1)) * (1 - 0.6 * s)) return null; const q = tb(i, 210 + j + f), q3 = q * q * q;
  PD.S = S; PD.L = L; PD.q = q; PD.s = s; PD.r = 0.045 + 0.065 * q + (o ? 0.19 : 0.15 * z) * q3; PD.a = Math.min(0.66, (o ? 0.150 : 0.052) / PD.r) * (1 - 0.45 * s); return PD;
}
const E = { mal: 0, al: 0, hoyo: 0, agua: 0, par: 0, tapa: 0, canto: 0 };
export function firmeEn(S, L) { // la misma cuenta que arriba; devuelve siempre el mismo objeto
  const v = VT.value.image, pu = v.data[Math.floor(S / 4) % v.width] / 255, mal = E.mal = Math.min(1, rj(S * 0.021 + 5.3, 3.7) + pu * 0.16); let base = (rj(S * 0.16, L * 0.35 + 9) - 0.5) * 0.040 * (0.5 + mal) + (rj(S * 0.55 + 40, L * 0.8) - 0.5) * 0.018 + (rj(S * 1.7, L * 1.7 + 80) - 0.5) * 0.008, hp = 0, hb = 0; E.hoyo = E.agua = E.par = E.tapa = 0;
  { const i = Math.floor(S / 12), f = (i >> 8) * 7, r = tb(i + 11, 60 + f), a = tb(i, 61 + f), b = tb(i, 62 + f), c = tb(i, 63 + f), o = tb(i, 64 + f), dS = S - (i + 0.5 + (c - 0.5) * 0.25) * 12; let d = 9, h = 0; if (r < 0.60) { d = Math.max(Math.abs(dS) - (0.7 + 2.3 * a), Math.abs(L - (o - 0.5) * 4.6) - (0.5 + 1.2 * b)); h = 0.012; } else if (r < 0.80) { d = Math.abs(dS + L * (o - 0.5) * 0.5) - (0.24 + 0.22 * a); h = -0.022; } if (d < 0.2) { d += (rj(S * 3.1, L * 3.1) - 0.5) * 0.07; E.par = 1 - esc(-0.03, 0.03, d); hp = h * E.par; } }
  { const i = Math.floor(S / 5.5), j = Math.floor(L / 2.4667 + 1.5), f = (i >> 8) * 7; if (tb(i, 100 + j + f) < 0.10 + 0.55 * esc(0.36, 0.72, mal)) { const a = tb(i, 110 + j + f), b = tb(i, 120 + j + f), c = tb(i, 130 + j + f), o = tb(i, 140 + j + f), q = tb(i, 150 + j + f), R = 0.17 + 0.40 * c * Math.sqrt(c), l = Math.hypot((S - (i + 0.5 + (a - 0.5) * 0.5) * 5.5) / (R * (1 + 0.7 * o)), (L - (j - 1 + (b - 0.5) * 0.35) * 2.4667) / R);
    if (l < 2) { const e = l + (rj(S * 5 + 21, L * 5 + 21) - 0.5) * 0.60 + (rj(S * 17, L * 17) - 0.5) * 0.18; E.hoyo = 1 - esc(0.62, 1, e); hb = -(0.026 + 0.050 * q) * E.hoyo + 0.007 * (1 - esc(1.05, 1.55, e)) * (1 - E.hoyo); E.agua = tb(i, 160 + j + f) >= 0.30 ? 1 - esc(0.70, 0.86, e) : 0; } } }
  if (pu > 0.5) { const i = Math.floor(S / 21), f = (i >> 8) * 7; if (tb(i, 180 + f) < 0.72) { const k = 1 - esc(0.33, 0.36, Math.hypot(S - (i + 0.2 + 0.6 * tb(i, 181 + f)) * 21, L - (tb(i, 182 + f) - 0.5) * 4.4)); if (k > 0) { E.tapa = k; hb -= 0.022 * k; E.hoyo *= 1 - k; E.agua *= 1 - k; } } }
  E.canto = hp * AJUSTE.parches + hb * AJUSTE.baches; E.al = base * AJUSTE.ondas + E.canto;
  if (MANTO.t) { const m = mantoEn(S, L), c = m.c; let p = 0; if (MANTO.t === 'pedregal') { const e = piedraEn(Math.floor(S / CELDA[0]), Math.floor(L / CELDA[1] + 5)); if (e) { const d = ((S - e.S) ** 2 + (L - e.L) ** 2) / (e.r * e.r * 1.3); if (d < 1) p = e.r * e.a * Math.sqrt(1 - d) * RELIEVE.pedregal; } }
    E.canto = E.canto * (1 - 0.92 * c) + p; E.al = E.al * (1 - 0.92 * c) + m.h + p; E.agua *= 1 - c; E.hoyo *= 1 - c; E.mal = MANTO.t === 'pedregal' ? 0.5 + 0.5 * c : E.mal * (1 - 0.8 * c); } return E;
}
let ACC = null, C = null, N = 0;
export function crearFirme(CIR, NC, proj) { // proj: punto del eje más cercano (plataforma.js)
  C = CIR; N = NC; ACC = new Float32Array(NC + 1); for (let i = 0; i < NC; i++) { const b = (i + 1) % NC; ACC[i + 1] = ACC[i] + Math.hypot(CIR[b * 2] - CIR[i * 2], CIR[b * 2 + 1] - CIR[i * 2 + 1]); }
  LARGO = ACC[NC]; ponMontones(proj); const F = { S: 0, L: 0, x: 0, z: 0, tx: 1, tz: 0, ok: false, en: firmeEn, ajuste: AJUSTE,
    // una vez por fotograma se busca el eje; las ruedas se sitúan respecto a ese punto
    situa(x, z) { const p = proj(x, z); F.ok = !!p && p.d < 3.7; if (!F.ok) return F; const n = (p.k + 1) % N, ex = C[n * 2] - C[p.k * 2], ez = C[n * 2 + 1] - C[p.k * 2 + 1], l = Math.hypot(ex, ez) || 1; F.x = x; F.z = z; F.tx = ex / l; F.tz = ez / l; F.S = ACC[p.k] + p.t * l; F.L = p.d * p.lado; return F; },
    alto(x, z) { const dx = x - F.x, dz = z - F.z, L = F.L - dx * F.tz + dz * F.tx; F.canto = 0; if (Math.abs(L) > 3.7) return 0; let S = F.S + dx * F.tx + dz * F.tz; if (S < 0) S += ACC[N]; const e = firmeEn(S, L); F.canto = e.canto; return e.al; },
    pueblo(si) { const d = new Uint8Array(si.length); si.forEach((q, i) => { d[i] = q ? 255 : 0; }); VT.value.dispose(); VT.value = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat); VT.value.unpackAlignment = 1; VT.value.needsUpdate = true; } };
  return F;
}
// alto del montón que hay en ese punto de la calzada (lo suma el suelo del juego: ruedas, cámara, polvo y saltos)
export const altoMonton = (p) => (!ACC || MANTO.t !== 'duna' || !p || p.d > 3.66 ? 0 : montonEn(ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]), p.d * p.lado));
export const cubreEn = (p) => { if (!ACC || !MANTO.t) return 0; return mantoEn(ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]), p.d * p.lado).c; }, altoManto = (p) => { if (!ACC || !MANTO.t || !p || p.d > 3.7) return 0; return mantoEn(ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]), p.d * p.lado).h; };
export const aguaEnHoyo = (p) => { if (!ACC) return 0; const S = ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]); return firmeEn(S, p.d * p.lado).agua; };
// contacto de cada rueda con el firme: la goma redondea los cantos. R.fb: altura bajo la rueda, R.vb: a qué velocidad sube o baja, R.golpe: el mayor escalón (m) pisado en el fotograma
export function pisaFirme(R, h, F, st, v) {
  if (!R.fb) { R.fb = [0, 0, 0, 0]; R.vb = [0, 0, 0, 0]; R.golpe = [0, 0, 0, 0]; R.dentro = [0, 0, 0, 0]; } const co = Math.cos(st.th), se = Math.sin(st.th), k = Math.min(1, h * (v + 0.5) / 0.10);
  for (const w of R) { const i = w.i, o = F && F.ok ? F.alto(st.x + co * w.x - se * w.z, st.z + se * w.x + co * w.z) : 0, d = (o - R.fb[i]) * k; R.fb[i] += d; const q = Math.max(-1.6, Math.min(1.6, d / h)); R.vb[i] = q; if (F && F.ok && Math.abs(F.canto) > Math.abs(R.golpe[i])) R.golpe[i] = F.canto; }
}
// lo que sube el suelo por la grava, la arena o las dunas; y pintura (mallas con userData.pinta) que se posa encima al cambiar de terreno: si no, queda enterrada
export const altoPiso = (p) => { if (!ACC || !MANTO.t || !p || p.d > 3.7) return 0; const m = mantoEn(ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]), p.d * p.lado); return m.h + m.d; };
export function posaPintura(raiz, proj) { raiz?.traverse((o) => { if (!o.userData.pinta) return; const g = o.geometry, p = g.attributes.position; let y = g.userData.y0; if (!y) { y = g.userData.y0 = new Float32Array(p.count); for (let i = 0; i < p.count; i++) y[i] = p.getY(i); } const ex = MANTO.t ? 0.015 : 0; for (let i = 0; i < p.count; i++) { const h = altoPiso(proj(p.getX(i), p.getZ(i))); p.setY(i, y[i] + h + (h ? ex : 0)); } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }); }
