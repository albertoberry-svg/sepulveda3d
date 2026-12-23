// Motor turbo con anti-lag y caja secuencial de cinco marchas.
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const M = { marcha: 1, rpm: C.motor.ralenti, turbo: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0 };
  const par = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.parMaximo = par; M.total = () => (M.marcha < 0 ? -C.transmision.marchaAtras : C.transmision.relaciones[M.marcha - 1]) * C.transmision.grupo;
  M.reinicia = () => Object.assign(M, { marcha: 1, rpm: C.motor.ralenti, turbo: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0 });
  M.pide = (d) => { const n = M.marcha + d; if (M.cambio > 0 || n < 1 || n > C.transmision.relaciones.length) return; if (d < 0 && M.rpm * C.transmision.relaciones[n - 1] / C.transmision.relaciones[M.marcha - 1] > C.motor.corte * 1.03) return; M.marcha = n; M.cambio = C.transmision.tiempoCambio; M.espera = 0.28; if (d > 0) M.sube = true; else M.baja = true; };
  // devuelve el par total en las ruedas (Nm). w: velocidad media de las ruedas (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.gas += (gas - M.gas) * Math.min(1, h * (gas > M.gas ? 16 : 26));
    const suelta = rr < m.embragueSalida && M.marcha <= 1 && gas > 0.1, obj = M.cambio > 0 ? rr : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti); // embrague patinando al salir
    M.rpm += (Math.min(obj, m.corte * 1.02) - M.rpm) * Math.min(1, h * (suelta ? 9 : 45));
    const r = lim((M.rpm - 1500) / 2000, 0, 1), pr = gas > 0.1 ? 0.25 * r + 0.75 * r * r + (M.rpm > 3400 ? 1 : 0) : m.als && M.rpm > m.alsMinRpm ? m.alsPresion : 0, ob = Math.min(1, pr); M.turbo += (ob - M.turbo) * Math.min(1, h * (ob > M.turbo ? 2.3 / m.turboLag * lim(M.rpm / 3500, 0.35, 1.8) : gas > 0.1 ? 3 : m.als ? 1.6 : 7));
    if (m.als && gas < 0.1 && M.rpm > m.alsMinRpm && Math.random() < m.alsPetardeo * h) M.peta = true;
    M.corte = Math.max(0, M.corte - h); if (M.rpm > m.corte && !suelta) M.corte = 0.045;
    if (C.transmision.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = C.transmision.relaciones, n = M.marcha; if (rr > m.sube && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const b = rr * R[n - 2] / R[n - 1]; if (b < (frena ? m.sube * 0.90 : m.baja * R[n - 2] / R[n - 1])) M.pide(-1); } }
    const lleno = par(M.rpm) * m.escala, dado = M.corte > 0 ? 0 : lleno * (m.parSinTurbo + (1 - m.parSinTurbo) * M.turbo) * M.gas; M.par = M.cambio > 0 ? 0 : dado - (1 - M.gas) * m.frenoMotor * lim(M.rpm / 6000, 0, 1.2) * (rr > m.ralenti * 0.8 ? 1 : 0);
    return M.par * G * C.transmision.rendimiento;
  };
  M.inerciaRueda = () => C.motor.inercia * M.total() ** 2 / 4; // lo que pesa el motor en cada rueda
  return M;
}
