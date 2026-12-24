// Monocilíndrico atmosférico de 686 cc: respuesta directa, retención fuerte, caja secuencial y temperatura (en arena blanda se calienta).
import { desarrollo } from './config.js?v=16';
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const cero = () => ({ marcha: 1, rpm: C.motor.ralenti, turbo: 0, bar: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0, terco: 0, temp: C.motor.temperatura.normal, ventilador: false }), M = cero(), T = C.transmision; let antes = 0;
  M.parMaximo = (r) => { const c = C.motor.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.reinicia = () => { Object.assign(M, cero()); antes = 0; }; M.total = () => desarrollo(C, M.marcha);
  M.pide = (d) => { const n = M.marcha + d, R = T.relaciones; if (M.cambio > 0 || n < 1 || n > R.length || (d < 0 && M.rpm * R[n - 1] / R[M.marcha - 1] > C.motor.corte * 1.02)) return; M.marcha = n; M.cambio = T.tiempoCambio; M.espera = d > 0 ? 0.55 : 0.28; M.terco = d < 0 && M.gas > 0.6 ? 4 : 0; if (d > 0) M.sube = true; else M.baja = true; };
  M.sopla = (h, gas) => { if (antes > 0.7 && gas < 0.1 && M.rpm > 5200 && Math.random() < 0.5) M.peta = true; antes = gas; }; // sin turbo: solo petardea al cortar gas arriba
  M.enfria = (h, v) => { const t = C.motor.temperatura, kW = Math.max(0, M.par) * M.rpm / 9549, dT = M.temp - 25; M.ventilador = M.temp > t.ventilador - (M.ventilador ? 5 : 0); M.temp = Math.max(60, M.temp + (kW * t.calienta - dT * (t.enfria * (0.18 + Math.min(1.7, v / 16)) + (M.ventilador ? t.ventila * 0.10 : 0)) + (M.temp < t.normal ? 0.6 : 0)) * h); };
  // par a la salida del eje (Nm). w: velocidad del eje trasero (rad/s)
  M.paso = (h, gas, w, frena, patina) => {
    const m = C.motor, G = M.total(), rr = Math.abs(w * G) * RPM; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.terco = Math.max(0, M.terco - h); M.gas += (gas - M.gas) * Math.min(1, h * (gas > M.gas ? 20 : 34));
    const suelta = rr < m.embragueSalida && Math.abs(M.marcha) <= 1 && gas > 0.1, obj = M.cambio > 0 ? rr : suelta ? Math.max(rr, m.ralenti + (m.embragueSalida - m.ralenti) * gas) : Math.max(rr, m.ralenti); M.rpm += (Math.min(obj, m.corte * 1.02) - M.rpm) * Math.min(1, h * (suelta ? 11 : 42)); M.sopla(h, M.cambio > 0 ? antes : gas);
    M.corte = Math.max(0, M.corte - h); if (M.rpm > m.corte && !suelta) M.corte = 0.045;
    if (T.automatica && !M.cambio && !M.espera && M.marcha > 0) { const R = T.relaciones, n = M.marcha; if (rr > (M.terco ? m.corte * 0.99 : m.sube) && n < R.length && gas > 0.1 && patina < 0.5) M.pide(1); else if (n > 1) { const s = R[n - 2] / R[n - 1]; if (rr * s < (frena ? m.sube * 0.90 : m.baja * s)) M.pide(-1); } }
    const t = m.temperatura, lleno = M.parMaximo(M.rpm) * m.escala * (1 - t.pierde * lim((M.temp - t.limite) / 12, 0, 1)), dado = M.corte > 0 ? 0 : lleno * M.gas, ret = (1 - M.gas) * m.frenoMotor * lim(M.rpm / 6000, 0, 1.3) * (rr > m.ralenti * 0.8 ? 1 : 0); M.par = M.cambio > 0 ? 0 : dado - ret; return M.par * G * T.rendimiento;
  };
  M.inerciaEje = () => C.motor.inercia * M.total() ** 2; // lo que pesa el motor en el eje
  return M;
}
