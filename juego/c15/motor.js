// XUD7: diésel atmosférico de inyección indirecta. Todo el par abajo, volante pesado, sin mariposa y con regulador en la bomba en vez de corte de encendido.
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const cero = () => ({ marcha: 1, rpm: C.motor.ralenti, turbo: 0, bar: 0, gas: 0, carga: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, espera: 0 }), M = cero(), T = C.transmision;
  const par = M.parMaximo = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.roce = (r) => C.motor.frenoMotor[0] + C.motor.frenoMotor[1] * lim(r / C.motor.corte, 0, 1.3);
  M.total = () => (M.marcha < 0 ? -T.marchaAtras : T.relaciones[M.marcha - 1]) * T.grupo; M.reinicia = () => Object.assign(M, cero()); M.sopla = () => {};
  M.pide = (d) => { const n = M.marcha + d, R = T.relaciones; if (M.cambio > 0 || n < 1 || n > R.length || (d < 0 && M.rpm * R[n - 1] / R[M.marcha - 1] > C.motor.corte * 1.02)) return; M.marcha = n; M.cambio = T.tiempoCambio; M.espera = d > 0 ? 1.1 : 0.6; if (d > 0) M.sube = true; else M.baja = true; };
  // par total a las dos ruedas delanteras (Nm). w: velocidad media de esas ruedas (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.gas += (gas - M.gas) * Math.min(1, h * m.respuesta);
    const suelta = rr < m.embragueSalida && Math.abs(M.marcha) <= 1 && gas > 0.1, obj = M.cambio > 0 ? Math.max(rr, m.ralenti) : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti);
    M.rpm += (Math.min(obj, m.corte * 1.03) - M.rpm) * Math.min(1, h * (suelta ? 6 : M.cambio > 0 ? 7 : 40)); // el volante pesado tarda en igualar
    if (T.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = T.relaciones, n = M.marcha; if (rr > m.sube && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const s = R[n - 2] / R[n - 1]; if (rr * s < (frena ? m.sube * 0.80 : m.baja * s)) M.pide(-1); } }
    const lleno = par(M.rpm) * m.escala; M.carga = M.cambio > 0 ? 0 : M.gas; M.par = M.cambio > 0 ? 0 : lleno * M.gas - (1 - M.gas) * M.roce(M.rpm) * (rr > m.ralenti * 0.9 ? 1 : 0); return M.par * G * T.rendimiento;
  };
  M.inerciaRueda = (n) => C.motor.inercia * M.total() ** 2 / n;
  return M;
}
