// Cosworth YB 2.0 16v: turbo Garrett T3 sin anti-lag (tarda en soplar y se vacía al soltar) y caja T5 de cinco marchas.
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function crearMotor(C) {
  const cero = () => ({ marcha: 1, rpm: C.motor.ralenti, turbo: 0, bar: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0, resto: 0 }), M = cero(), T = C.transmision;
  const par = M.parMaximo = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.grupo = () => (T.desarrolloLargo ? T.grupoLargo : T.grupo); M.total = () => (M.marcha < 0 ? -T.marchaAtras : T.relaciones[M.marcha - 1]) * M.grupo(); M.reinicia = () => Object.assign(M, cero());
  M.pide = (d) => { const n = M.marcha + d, R = T.relaciones; if (M.cambio > 0 || n < 1 || n > R.length || (d < 0 && M.rpm * R[n - 1] / R[M.marcha - 1] > C.motor.corte * 1.02)) return; M.marcha = n; M.cambio = T.tiempoCambio; M.espera = 0.32; if (d > 0) M.sube = true; else M.baja = true; };
  M.sopla = (h, gas) => { const m = C.motor, ob = suave(m.turboEntra, m.turboLleno, M.rpm) * gas; M.turbo += (ob - M.turbo) * Math.min(1, h * (ob > M.turbo ? 2.3 / m.turboLag * lim(M.rpm / m.turboLleno, 0.35, 1.5) : 2.3 / m.turboCae)); M.bar = M.turbo * m.presionMax; };
  // par total a las ruedas motrices (Nm). w: velocidad media de esas ruedas (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM, antes = M.gas; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.gas += (gas - M.gas) * Math.min(1, h * (gas > M.gas ? 14 : 24));
    const suelta = rr < m.embragueSalida && Math.abs(M.marcha) <= 1 && gas > 0.1, obj = M.cambio > 0 ? rr : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti); M.rpm += (Math.min(obj, m.corte * 1.02) - M.rpm) * Math.min(1, h * (suelta ? 9 : 45)); M.sopla(h, M.cambio > 0 ? M.gas * 0.6 : M.gas);
    // al cortar gas arriba queda gasolina en el escape: llamas y petardeo que se van apagando
    if (M.gas < antes && M.gas < 0.5 && M.rpm > m.llamasRpm) M.resto = Math.min(1.1, M.resto + h * 9); else M.resto = Math.max(0, M.resto - h * (gas > 0.3 ? 6 : 0.9)); if (M.resto > 0.05 && M.rpm > m.llamasRpm * 0.7 && Math.random() < m.llamas * M.resto * h) M.peta = true;
    M.corte = Math.max(0, M.corte - h); if (M.rpm > m.corte && !suelta) M.corte = 0.05;
    if (T.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = T.relaciones, n = M.marcha; if (rr > m.sube && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const s = R[n - 2] / R[n - 1]; if (rr * s < (frena ? m.sube * 0.86 : m.baja * s)) M.pide(-1); } }
    const lleno = par(M.rpm) * m.escala, dado = M.corte > 0 ? 0 : lleno * (m.parSinTurbo + (1 - m.parSinTurbo) * M.turbo) * M.gas; M.par = M.cambio > 0 ? 0 : dado - (1 - M.gas) * m.frenoMotor * lim(M.rpm / 6000, 0, 1.2) * (rr > m.ralenti * 0.8 ? 1 : 0); return M.par * G * T.rendimiento;
  };
  M.inerciaRueda = (n) => C.motor.inercia * M.total() ** 2 / n; // lo que pesa el motor en cada una de las n ruedas motrices
  return M;
}
