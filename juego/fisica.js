// Física de rally del nivel «Cine»: modelo de bicicleta con neumáticos que saturan (deslizan), reparto de peso, tracción total, cambio de seis marchas y freno de mano.
const G = 9.81, A = 1.17, B = 1.20, L = A + B, HCG = 0.50, K2 = 1.32; // ejes, centro de gravedad, inercia/masa
const PUNTA = [9.2, 14.6, 20.4, 26.6, 33.2, 41.5]; // m/s al corte en cada marcha
const curva = (D, a, k) => D * Math.sin(1.45 * Math.atan(k * a));
export function crearFisica() {
  const f = { marcha: 1, rpm: 0.2, cambio: 0, r: 0, d: 0, ax: 0, ay: 0, beta: 0, giro: 0, desl: 0, patina: 0, turbo: 0 };
  f.reinicia = () => Object.assign(f, { marcha: 1, rpm: 0.2, cambio: 0, r: 0, d: 0, ax: 0, ay: 0, beta: 0, desl: 0, patina: 0, turbo: 0 });
  f.paso = (dt, st, c, cfg) => { // c: thr, brk, str (-1..1 suavizado), mano, asfalto, pend
    const esc = cfg.vmax / 38, mu = (c.asfalto ? 1.02 : 0.60) * Math.sqrt((c.asfalto ? cfg.grip / 7.5 : cfg.gripOff / 4.2)) * (1 - 0.20 * (c.agua || 0) * Math.min(1, Math.hypot(st.vx, st.vz) / 22)), pot = 205 * cfg.acc / 24, n = Math.max(2, Math.ceil(dt / 0.004)), h = dt / n;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th);
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf);
      // cambio automático
      const pu = PUNTA[f.marcha - 1] * esc; f.cambio = Math.max(0, f.cambio - h);
      if (!f.cambio && vf > 0) { if (av > pu * 0.965 && f.marcha < 6) { f.marcha++; f.cambio = 0.11; f.sube = true; } else if (f.marcha > 1 && av < PUNTA[f.marcha - 2] * esc * (c.brk ? 0.88 : 0.74)) { f.marcha--; f.cambio = 0.09; f.baja = true; } }
      const obj = Math.max(0.16 + (av < 3 && c.thr ? 0.42 : 0), Math.min(1.02, av / (PUNTA[f.marcha - 1] * esc) + f.patina * 0.25)); f.rpm += (obj - f.rpm) * Math.min(1, h * (f.cambio ? 26 : 34)); f.turbo += ((c.thr ? Math.min(1, f.rpm * 1.25) : 0) - f.turbo) * h * (c.thr ? 2.6 : 9);
      // fuerzas longitudinales (por unidad de masa)
      let mot = 0, fre = 0; if (c.thr && !f.cambio) mot = Math.min(9.0, pot * 0.93 * (0.55 + 0.45 * f.turbo) / Math.max(av, 9)) * (f.rpm > 1.0 ? 0 : 1); if (!c.thr && av > 1) mot = -0.9 * f.rpm * Math.sign(vf);
      if (c.brk) { if (vf > 0.6) fre = -8.8 * Math.min(1, mu); else mot = vf > -8 ? -4.5 : 0; }
      const Nf = Math.max(1.5, G * B / L - f.ax * HCG / L), Nr = Math.max(1.5, G * A / L + f.ax * HCG / L), Mf = mu * Nf, Mr = mu * Nr;
      let Xf = mot * 0.44 + fre * 0.62, Xr = mot * 0.56 + fre * 0.38; const pf = Math.abs(Xf) / Mf, pr = Math.abs(Xr) / Mr; f.patina = Math.max(0, Math.min(1, Math.max(pf, pr) - 0.98) * 1.2) * (c.thr ? 1 : 0);
      const gi = Math.min(1, Math.abs(c.str)); Xf = Math.max(-Mf * (0.97 - 0.27 * gi), Math.min(Mf * (0.97 - 0.72 * gi), Xf)); Xr = Math.max(-Mr * (0.97 - 0.37 * gi), Math.min(Mr * (0.97 - 0.27 * gi), Xr));
      if (c.mano && av > 0.5) Xr = -Mr * 0.62 * Math.sign(vf);
      // dirección: menos ángulo a más velocidad y contravolante suave
      f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0; const tope = Math.min(0.56, Math.atan(L * mu * 1.25 * G * 1.05 / Math.max(6, v * v)) + 0.08);
      const dq = c.str * tope + Math.max(-0.45, Math.min(0.45, Math.sign(f.beta) * Math.max(0, Math.abs(f.beta) - 0.07) * (c.mano ? 0.2 : 0.95))); f.d += Math.max(-5.2 * h, Math.min(5.2 * h, dq - f.d));
      // neumáticos
      const u = Math.max(av, 2.2), sg = vf >= 0 ? 1 : -1, af = Math.atan((vl + A * f.r) / u) - f.d * sg, ar = Math.atan((vl - B * f.r) / u);
      let Yf = -curva(Mf * 1.14, af, 10.5) * Math.sqrt(Math.max(0.16, 1 - (Xf / Mf) ** 2)), Yr = -curva(Mr * 1.32, ar, 13) * Math.sqrt(Math.max(0.16, 1 - (Xr / Mr) ** 2)) * (c.mano ? 0.42 : 1);
      const res = 0.16 + 0.0021 * v * v + (c.asfalto ? 0 : 1.1 * cfg.dragOff / 1.7) + (c.agua || 0) * v * 0.075, a = Xf * Math.cos(f.d) - Yf * Math.sin(f.d) + Xr - Math.sign(vf) * Math.min(res, av / h) - G * c.pend * 0.8, al = Yf * Math.cos(f.d) + Xf * Math.sin(f.d) + Yr;
      let dr = (A * (Yf * Math.cos(f.d) + Xf * Math.sin(f.d)) - B * Yr) / K2 - f.r * 0.9;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += dr * h;
      const len = Math.max(0, Math.min(1, (4.5 - av) / 3)); if (len) { f.r += (vf * Math.tan(f.d) / L - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); } // casi parado: rueda sin deslizar
      if (c.brk && !c.thr && Math.abs(vf) < 0.25 && fre) vf = 0;
      f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); st.th += f.r * h;
      f.desl = Math.max(Math.abs(af) * (Math.abs(af) > 0.13 ? 1 : 0), Math.abs(ar) * (Math.abs(ar) > 0.13 ? 1 : 0)) * Math.min(1, v / 8);
      // el resto del juego trabaja en ejes del mundo: se avanza aquí para que el giro y el avance vayan a la par
      const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h;
    }
    return { vf, desl: Math.abs(vl) };
  };
  return f;
}
