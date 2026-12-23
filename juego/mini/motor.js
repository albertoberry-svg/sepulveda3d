// Serie A 1.275 con dos carburadores SU: respuesta inmediata, sin turbo ni gestión electrónica, corte mecánico de encendido y caja de cuatro marchas.
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const cero = () => ({ marcha: 1, rpm: C.motor.ralenti, turbo: 0, bar: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0, resto: 0 }), M = cero(), T = C.transmision;
  const par = M.parMaximo = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.total = () => (M.marcha < 0 ? -T.marchaAtras : T.relaciones[M.marcha - 1]) * T.grupo; M.reinicia = () => Object.assign(M, cero());
  M.pide = (d) => { const n = M.marcha + d, R = T.relaciones; if (M.cambio > 0 || n < 1 || n > R.length || (d < 0 && M.rpm * R[n - 1] / R[M.marcha - 1] > C.motor.corte * 1.02)) return; M.marcha = n; M.cambio = T.tiempoCambio; M.espera = d > 0 ? 0.8 : 0.35; if (d > 0) M.sube = true; else M.baja = true; };
  M.sopla = () => {};
  // par total a las dos ruedas delanteras (Nm). w: velocidad media de esas ruedas (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM, antes = M.gas; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.gas += (gas - M.gas) * Math.min(1, h * m.respuesta);
    const suelta = rr < m.embragueSalida && Math.abs(M.marcha) <= 1 && gas > 0.1, obj = M.cambio > 0 ? rr : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti); M.rpm += (Math.min(obj, m.corte * 1.02) - M.rpm) * Math.min(1, h * (suelta ? 10 : 50));
    if (M.gas < antes && M.gas < 0.5 && M.rpm > m.petardeoRpm) M.resto = Math.min(1, M.resto + h * 9); else M.resto = Math.max(0, M.resto - h * (gas > 0.3 ? 6 : 1.1)); if (M.resto > 0.05 && M.rpm > m.petardeoRpm * 0.7 && Math.random() < m.petardeo * M.resto * h) M.peta = true;
    M.corte = Math.max(0, M.corte - h); if (M.rpm > m.corte && !suelta && !M.corte) M.corte = m.corteEncendido; // la chispa se va y vuelve
    if (T.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = T.relaciones, n = M.marcha; if (rr > m.sube && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const s = R[n - 2] / R[n - 1]; if (rr * s < (frena ? m.sube * 0.88 : m.baja * s)) M.pide(-1); } }
    const dado = M.corte > 0 ? 0 : par(M.rpm) * m.escala * M.gas; M.par = M.cambio > 0 ? 0 : dado - (1 - M.gas) * m.frenoMotor * lim(M.rpm / 6000, 0, 1.2) * (rr > m.ralenti * 0.8 ? 1 : 0); return M.par * G * T.rendimiento;
  };
  M.inerciaRueda = (n) => C.motor.inercia * M.total() ** 2 / n; // lo que pesa el motor en cada rueda motriz
  return M;
}
