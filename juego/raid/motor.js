// XU8T 1.8 16v turbo central: turbo de gran caudal sin anti-lag, caja manual de cinco marchas largas y refrigeración forzada.
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const cero = () => ({ marcha: 1, rpm: C.motor.ralenti, turbo: 0, bar: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0, terco: 0, temp: C.motor.temperatura.normal, ventilador: false }), M = cero(), T = C.transmision;
  M.parMaximo = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.reinicia = () => Object.assign(M, cero()); M.total = () => (M.marcha < 0 ? -T.marchaAtras : T.relaciones[M.marcha - 1]) * T.grupo;
  M.pide = (d) => { const n = M.marcha + d, R = T.relaciones; if (M.cambio > 0 || n < 1 || n > R.length || (d < 0 && M.rpm * R[n - 1] / R[M.marcha - 1] > C.motor.corte * 1.02)) return; M.marcha = n; M.cambio = T.tiempoCambio; M.espera = d > 0 ? 0.7 : 0.32; M.terco = d < 0 && M.gas > 0.6 ? 5 : 0; // si ha tenido que reducir a fondo (arena), apura la marcha antes de volver a subir
    if (d > 0) M.sube = true; else M.baja = true; };
  // turbo: apenas sopla por debajo de 3.000 rpm y entra de golpe a medio régimen
  M.sopla = (h, gas) => { const m = C.motor, r = lim((M.rpm - 1900) / 2300, 0, 1), ob = gas > 0.15 ? r * (0.25 + 0.75 * r) * Math.min(1, gas * 1.2) : 0, a = M.turbo; M.turbo += (ob - M.turbo) * Math.min(1, h * 2.3 / (ob > M.turbo ? m.turboLag / lim(M.rpm / 4500, 0.3, 1.6) : m.turboCae)); M.bar = M.turbo * m.presionMax; if (gas < 0.1 && a > 0.55 && M.turbo <= 0.55 && M.rpm > 4200) M.peta = true; };
  // temperatura del agua: sube con la potencia; la baja el aire de la marcha y, si hace falta, los ventiladores
  M.enfria = (h, v) => { const t = C.motor.temperatura, kW = Math.max(0, M.par) * M.rpm / 9549, dT = M.temp - 25; M.ventilador = M.temp > t.ventilador - (M.ventilador ? 5 : 0); M.temp = Math.max(60, M.temp + (kW * t.calienta - dT * (t.enfria * (0.25 + Math.min(1.6, v / 22)) + (M.ventilador ? t.ventila * 0.25 : 0)) + (M.temp < t.normal ? 0.5 : 0)) * h); };
  // par total a la salida de la caja (Nm). w: velocidad media de las ruedas (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.terco = Math.max(0, M.terco - h); M.gas += (gas - M.gas) * Math.min(1, h * (gas > M.gas ? 16 : 26));
    const suelta = rr < m.embragueSalida && Math.abs(M.marcha) <= 1 && gas > 0.1, obj = M.cambio > 0 ? rr : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti); M.rpm += (Math.min(obj, m.corte * 1.02) - M.rpm) * Math.min(1, h * (suelta ? 9 : 38)); M.sopla(h, M.cambio > 0 ? 0.6 : gas);
    M.corte = Math.max(0, M.corte - h); if (M.rpm > m.corte && !suelta) M.corte = 0.05;
    if (T.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = T.relaciones, n = M.marcha; if (rr > (M.terco ? m.corte * 0.99 : m.sube) && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const s = R[n - 2] / R[n - 1]; if (rr * s < (frena ? m.sube * 0.90 : m.baja * s)) M.pide(-1); } }
    const t = m.temperatura, lleno = M.parMaximo(M.rpm) * m.escala * (1 - t.pierde * lim((M.temp - t.limite) / 12, 0, 1)), dado = M.corte > 0 ? 0 : lleno * (m.parSinTurbo + (1 - m.parSinTurbo) * M.turbo) * M.gas, ret = (1 - M.gas) * m.frenoMotor * lim(M.rpm / 6000, 0, 1.2) * (rr > m.ralenti * 0.8 ? 1 : 0); M.par = M.cambio > 0 ? 0 : dado - ret;
    return M.par * G * T.rendimiento;
  };
  M.inerciaRueda = () => C.motor.inercia * M.total() ** 2 / 4; // lo que pesa el motor en cada rueda
  return M;
}
