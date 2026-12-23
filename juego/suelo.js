// Sonido de rodar por el campo, sin ningún tono: rumor de tierra, crujido hecho con miles de granos, piedras contra los bajos y baches.
// Funciones puras (sin Web Audio): devuelven muestras, para poder medirlas también fuera del navegador.
const R = Math.random;
const lenta = (n, sr, hz) => { const m = Math.max(4, Math.round(n / sr * hz)), v = Array.from({ length: m }, R), o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * m, k = Math.floor(x), f = x - k, s = f * f * (3 - 2 * f); o[i] = v[k % m] * (1 - s) + v[(k + 1) % m] * s; } return o; }; // variación irregular que cierra en bucle
const nivela = (y, rms) => { let s = 0; for (const x of y) s += x * x; const k = rms / (Math.sqrt(s / y.length) + 1e-9); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * k); return y; };
export function rumor(sr, seg) { // la tierra bajo las ruedas: ruido grave que sube y baja con el terreno
  const n = Math.round(sr * seg), y = new Float32Array(n), a = lenta(n, sr, 7), b = lenta(n, sr, 2.3), k1 = 1 - Math.exp(-6.283 * 150 / sr), k2 = 1 - Math.exp(-6.283 * 28 / sr); let p = 0, q = 0, h = 0; for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) { p += (R() * 2 - 1 - p) * k1; q += (p - q) * k1; h += (q - h) * k2; y[i] = (q - h) * (0.25 + 1.1 * a[i] * a[i] + 0.5 * b[i]); }
  const c = Math.round(sr * 0.05); for (let i = 0; i < c; i++) y[i] *= i / c; for (let i = 0; i < c; i++) y[n - 1 - i] *= i / c; return nivela(y, 0.20);
}
export function crujido(sr, seg, porSeg, grave) { // cada grano es un chasquido de ruido de pocos milisegundos; muchos flojos y unos pocos fuertes
  const n = Math.round(sr * seg), y = new Float32Array(n), d = lenta(n, sr, 5), N = Math.round(porSeg * seg);
  for (let g = 0; g < N; g++) { const i0 = Math.floor(R() * n); if (R() > 0.25 + d[i0] * 0.95) continue; const am = Math.min(7, Math.pow(R() + 0.004, -0.55)) * (0.5 + R()), dur = (0.0012 + R() * R() * 0.011) * (grave ? 1.7 : 1), L = Math.round(dur * 5 * sr), fc = (grave ? 260 : 600) * Math.pow(2, R() * 3.2), k = 1 - Math.exp(-6.283 * fc / sr); let p = 0, h = 0; for (let i = 0; i < L; i++) { p += (R() * 2 - 1 - p) * k; h += (p - h) * 0.012; y[(i0 + i) % n] += (p - h) * am * Math.min(1, i / 9) * Math.exp(-i / (dur * sr)) / Math.sqrt(k); } }
  return nivela(y, 0.16);
}
export function piedras(sr, seg, porSeg) { // golpes secos en la chapa de los bajos, cada uno distinto y muy apagado
  const n = Math.round(sr * seg), y = new Float32Array(n), N = Math.round(porSeg * seg); for (let g = 0; g < N; g++) golpea(y, Math.floor(R() * n), sr, Math.min(4, Math.pow(R() + 0.02, -0.5)) * 0.5, true); return nivela(y, 0.10);
}
function golpea(y, i0, sr, am, cierra) { const n = y.length, L = Math.round(sr * 0.07), e = 0.0008 + R() * 0.0022, M = [[170 + R() * 260, 0.010], [520 + R() * 600, 0.007], [1500 + R() * 1500, 0.004]].map(([f, d]) => { const r = Math.exp(-1 / (d * (0.7 + R() * 0.8) * sr)); return { a: 2 * r * Math.cos(6.283 * f / sr), b: -r * r, g: (1 - r) * (0.6 + R()), p: 0, q: 0 }; }); for (let i = 0; i < L; i++) { const x = (R() * 2 - 1) * Math.exp(-i / (e * sr)); let s = x * 0.10; for (const m of M) { const v = x * m.g * 4 + m.a * m.p + m.b * m.q; m.q = m.p; m.p = v; s += v; } const j = i0 + i; if (cierra) y[j % n] += s * am; else if (j < n) y[j] += s * am; } }
export function bache(sr) { // la rueda cae en un hoyo: empujón sordo, rebote y traqueteo de lo que va suelto
  const n = Math.round(sr * 0.62), y = new Float32Array(n), r2 = 0.075 + R() * 0.06, k = 1 - Math.exp(-6.283 * (75 + R() * 45) / sr); let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / sr, en = Math.min(1, t / 0.007) * Math.exp(-t / 0.050) + (t > r2 ? 0.55 * Math.min(1, (t - r2) / 0.007) * Math.exp(-(t - r2) / 0.065) : 0); p += (R() * 2 - 1 - p) * k; q += (p - q) * k; y[i] = q * en * 9 / Math.sqrt(k); }
  for (let g = 0; g < 14; g++) golpea(y, Math.floor(sr * (0.012 + R() * R() * 0.34)), sr, 0.10 + R() * R() * 0.45, false); let m = 0; for (const x of y) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) y[i] = y[i] / m * 0.9 * Math.min(1, (n - i) / (sr * 0.04)); return y;
}
