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
const E = { mal: 0, al: 0, hoyo: 0, agua: 0, par: 0, tapa: 0, canto: 0 };
export function firmeEn(S, L) { // la misma cuenta que arriba; devuelve siempre el mismo objeto
  const v = VT.value.image, pu = v.data[Math.floor(S / 4) % v.width] / 255, mal = E.mal = Math.min(1, rj(S * 0.021 + 5.3, 3.7) + pu * 0.16); let base = (rj(S * 0.16, L * 0.35 + 9) - 0.5) * 0.040 * (0.5 + mal) + (rj(S * 0.55 + 40, L * 0.8) - 0.5) * 0.018 + (rj(S * 1.7, L * 1.7 + 80) - 0.5) * 0.008, hp = 0, hb = 0; E.hoyo = E.agua = E.par = E.tapa = 0;
  { const i = Math.floor(S / 12), f = (i >> 8) * 7, r = tb(i + 11, 60 + f), a = tb(i, 61 + f), b = tb(i, 62 + f), c = tb(i, 63 + f), o = tb(i, 64 + f), dS = S - (i + 0.5 + (c - 0.5) * 0.25) * 12; let d = 9, h = 0; if (r < 0.60) { d = Math.max(Math.abs(dS) - (0.7 + 2.3 * a), Math.abs(L - (o - 0.5) * 4.6) - (0.5 + 1.2 * b)); h = 0.012; } else if (r < 0.80) { d = Math.abs(dS + L * (o - 0.5) * 0.5) - (0.24 + 0.22 * a); h = -0.022; } if (d < 0.2) { d += (rj(S * 3.1, L * 3.1) - 0.5) * 0.07; E.par = 1 - esc(-0.03, 0.03, d); hp = h * E.par; } }
  { const i = Math.floor(S / 5.5), j = Math.floor(L / 2.4667 + 1.5), f = (i >> 8) * 7; if (tb(i, 100 + j + f) < 0.10 + 0.55 * esc(0.36, 0.72, mal)) { const a = tb(i, 110 + j + f), b = tb(i, 120 + j + f), c = tb(i, 130 + j + f), o = tb(i, 140 + j + f), q = tb(i, 150 + j + f), R = 0.17 + 0.40 * c * Math.sqrt(c), l = Math.hypot((S - (i + 0.5 + (a - 0.5) * 0.5) * 5.5) / (R * (1 + 0.7 * o)), (L - (j - 1 + (b - 0.5) * 0.35) * 2.4667) / R);
    if (l < 2) { const e = l + (rj(S * 5 + 21, L * 5 + 21) - 0.5) * 0.60 + (rj(S * 17, L * 17) - 0.5) * 0.18; E.hoyo = 1 - esc(0.62, 1, e); hb = -(0.026 + 0.050 * q) * E.hoyo + 0.007 * (1 - esc(1.05, 1.55, e)) * (1 - E.hoyo); E.agua = tb(i, 160 + j + f) >= 0.30 ? 1 - esc(0.70, 0.86, e) : 0; } } }
  if (pu > 0.5) { const i = Math.floor(S / 21), f = (i >> 8) * 7; if (tb(i, 180 + f) < 0.72) { const k = 1 - esc(0.33, 0.36, Math.hypot(S - (i + 0.2 + 0.6 * tb(i, 181 + f)) * 21, L - (tb(i, 182 + f) - 0.5) * 4.4)); if (k > 0) { E.tapa = k; hb -= 0.022 * k; E.hoyo *= 1 - k; E.agua *= 1 - k; } } }
  E.canto = hp * AJUSTE.parches + hb * AJUSTE.baches; E.al = base * AJUSTE.ondas + E.canto; return E;
}
let ACC = null, C = null, N = 0;
export function crearFirme(CIR, NC, proj) { // proj: punto del eje más cercano (plataforma.js)
  C = CIR; N = NC; ACC = new Float32Array(NC + 1); for (let i = 0; i < NC; i++) { const b = (i + 1) % NC; ACC[i + 1] = ACC[i] + Math.hypot(CIR[b * 2] - CIR[i * 2], CIR[b * 2 + 1] - CIR[i * 2 + 1]); }
  const F = { S: 0, L: 0, x: 0, z: 0, tx: 1, tz: 0, ok: false, en: firmeEn, ajuste: AJUSTE,
    // una vez por fotograma se busca el eje; las ruedas se sitúan respecto a ese punto
    situa(x, z) { const p = proj(x, z); F.ok = !!p && p.d < 3.7; if (!F.ok) return F; const n = (p.k + 1) % N, ex = C[n * 2] - C[p.k * 2], ez = C[n * 2 + 1] - C[p.k * 2 + 1], l = Math.hypot(ex, ez) || 1; F.x = x; F.z = z; F.tx = ex / l; F.tz = ez / l; F.S = ACC[p.k] + p.t * l; F.L = p.d * p.lado; return F; },
    alto(x, z) { const dx = x - F.x, dz = z - F.z, L = F.L - dx * F.tz + dz * F.tx; F.canto = 0; if (Math.abs(L) > 3.7) return 0; let S = F.S + dx * F.tx + dz * F.tz; if (S < 0) S += ACC[N]; const e = firmeEn(S, L); F.canto = e.canto; return e.al; },
    pueblo(si) { const d = new Uint8Array(si.length); si.forEach((q, i) => { d[i] = q ? 255 : 0; }); VT.value.dispose(); VT.value = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat); VT.value.unpackAlignment = 1; VT.value.needsUpdate = true; } };
  return F;
}
export const aguaEnHoyo = (p) => { if (!ACC) return 0; const S = ACC[p.k] + p.t * (ACC[p.k + 1] - ACC[p.k]); return firmeEn(S, p.d * p.lado).agua; };
// contacto de cada rueda con el firme: la goma redondea los cantos. R.fb: altura bajo la rueda, R.vb: a qué velocidad sube o baja, R.golpe: el mayor escalón (m) pisado en el fotograma
export function pisaFirme(R, h, F, st, v) {
  if (!R.fb) { R.fb = [0, 0, 0, 0]; R.vb = [0, 0, 0, 0]; R.golpe = [0, 0, 0, 0]; R.dentro = [0, 0, 0, 0]; } const co = Math.cos(st.th), se = Math.sin(st.th), k = Math.min(1, h * (v + 0.5) / 0.10);
  for (const w of R) { const i = w.i, o = F && F.ok ? F.alto(st.x + co * w.x - se * w.z, st.z + se * w.x + co * w.z) : 0, d = (o - R.fb[i]) * k; R.fb[i] += d; const q = Math.max(-1.6, Math.min(1.6, d / h)); R.vb[i] = q; if (F && F.ok && Math.abs(F.canto) > Math.abs(R.golpe[i])) R.golpe[i] = F.canto; }
}
