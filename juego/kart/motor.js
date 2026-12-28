// Dos tiempos de 125 cc con caja secuencial de seis: vacío abajo, estalla arriba. Embrague de mano, corte de encendido al subir, paso de vueltas al reducir de más, y agua que se calienta en el limitador.
import { desarrollo } from './config.js?v=5';
const RPM = 60 / (2 * Math.PI), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearMotor(C) {
  const m = C.motor, T = C.transmision, t = m.temperatura, E = C.embrague;
  const cero = () => ({ marcha: 1, rpm: m.ralenti, turbo: 0, bar: 0, gas: 0, cambio: 0, par: 0, sube: false, baja: false, peta: false, corte: 0, espera: 0, temp: t.normal, ventilador: false, maneta: 0, patina: 0, salud: 1, gripado: false, tCarrera: 0, limitador: 0, pasada: 0, ultimoPaso: 0, sujeto: 0, blip: 0 });
  const M = cero(); let antes = 0; M.parrilla = false; M.manual = false; M.conDanos = false; M.radiador = 1;
  M.parMaximo = (r) => { const c = m.curva; if (r <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (r <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + (y - x) * (r - a) / (b - a); } return 0; };
  M.reinicia = () => { Object.assign(M, cero()); antes = 0; }; M.total = () => desarrollo(C, M.marcha);
  // piloto: +1 sube, -1 baja (N entre medias de la primera y parado). En manual la caja obedece aunque sea una barbaridad
  M.pide = (d, solo) => { if (!solo) M.manual = true; const n = M.marcha + d; if (M.cambio > 0 || M.gripado || n < 0 || n > T.relaciones.length || (n === 0 && M.eje > 25)) return false; if (solo && d < 0 && M.eje * desarrollo(C, n) * RPM > m.corte) return false;
    M.marcha = n; M.cambio = d > 0 ? T.tiempoCambio : T.tiempoBaja; M.espera = d > 0 ? 0.32 : 0.15; if (d > 0) M.sube = true; else { M.baja = true; M.blip = T.tiempoBaja; } return true; };
  M.eje = 0;
  const pasaDeVueltas = (r) => { const p = m.pasado, e = lim((r - p.aviso) / (p.rompe - p.aviso), 0, 1.2); if (e <= 0 || M.pasada > 0) return; M.pasada = 0.5 + e; M.ultimoPaso = Math.round(r / 100) * 100; if (M.conDanos && !M.parrilla) { M.salud = Math.max(0, M.salud - m.pasado.quita[0] - m.pasado.quita[1] * e * e); if (M.salud <= 0.02) gripa(); } };
  const gripa = () => { if (!M.conDanos) return; M.gripado = true; M.salud = 0; };
  // en la parrilla (colocándose y con el semáforo) el motor no sufre: calentándolo con el embrague apretado llegaba gripado al verde (Alberto, 29-12-2026)
  M.enfria = (h, v) => { if (M.parrilla) { M.temp = Math.min(M.temp, t.normal + 4); M.salud = 1; M.gripado = false; M.tCarrera = 0; } else M.tCarrera += h; const kW = Math.max(0, M.par) * M.rpm / 9549; M.temp += (kW * t.calienta + t.corta * Math.min(1, M.limitador) - (M.temp - t.ambiente) * t.enfria * (0.35 + Math.min(1.5, v / 17)) * M.radiador + (M.temp < t.normal - 6 ? 1.2 : 0)) * h; M.temp = lim(M.temp, 20, 110); if (M.conDanos && !M.parrilla && M.tCarrera > t.margen && M.temp > t.gripa) { M.salud -= h * t.castiga * (1 + (M.temp - t.gripa) / 4); if (M.salud <= 0) gripa(); } };
  // un paso: gas 0-1, w giro del eje trasero (rad/s), maneta 1 = embrague apretado. Devuelve el par en el eje (Nm) y deja en M.sujeto cuánta inercia de motor va pegada al eje
  M.paso = (h, gas, w, frena, maneta, patina, v) => {
    M.eje = Math.abs(w); const G = M.total(), rr = w * G * RPM; M.cambio = Math.max(0, M.cambio - h); M.espera = Math.max(0, M.espera - h); M.pasada = Math.max(0, M.pasada - h); M.corte = Math.max(0, M.corte - h); M.blip = Math.max(0, M.blip - h);
    M.maneta += lim((maneta ? 1 : 0) - M.maneta, -h / E.suelta, h / E.aprieta); M.gas += (gas - M.gas) * Math.min(1, h * (gas > M.gas ? 26 : 40));
    if (M.gripado) { M.rpm = Math.max(0, M.rpm - 60000 * h); M.par = 0; M.sujeto = 0; return M.maneta > 0.5 ? 0 : -Math.sign(w) * 130 * Math.min(1, Math.abs(w) / 3); } // clavado: arrastra el eje hasta que se aprieta el embrague
    if (M.rpm >= m.corte && M.corte <= 0) M.corte = 0.022; M.limitador = lim(M.limitador + (M.corte > 0 ? 3 : -1.5) * h, 0, 1.3);
    const agua = 1 - t.pierde * lim((M.temp - t.limite) / 10, 0, 1), fuerza = m.escala * agua * (0.45 + 0.55 * M.salud) * (M.pasada > 0 && !M.conDanos ? 0.25 : 1), enc = M.corte > 0 || (M.cambio > 0 && !M.blip) ? 0 : 1;
    const da = M.blip > 0 ? 0.8 : M.gas, Te = enc * da * M.parMaximo(M.rpm) * fuerza - (1 - da * enc) * m.frenoMotor * lim(M.rpm / 12000, 0, 1.4) - (M.rpm > m.corte ? (M.rpm - m.corte) * 0.004 : 0);
    // embrague: con la maneta suelta va pegado, salvo al arrancar, que el ayudante lo hace patinar para que el motor no se ahogue
    const solo = !frena && M.gas > 0.05 && rr < E.arrastra ? lim((M.rpm - E.arrastra * (0.62 + 0.38 * M.gas)) / 1500, 0.02, 1) : rr < m.ralenti * 1.4 ? 0 : 1, cap = G ? E.par * (1 - M.maneta) * Math.min(solo, M.cambio > 0 && !M.blip ? 0.15 : 1) : 0;
    let s = 0; const dif = M.rpm - rr; if (cap > 0) { const Tn = dif / RPM * m.inercia / h * 0.5; s = lim(Te + Tn, -cap, cap); } M.patina = lim(Math.abs(dif) / 4000, 0, 1) * (cap > 1 ? 1 : 0);
    M.rpm = Math.max(M.rpm + (Te - s) / m.inercia * h * RPM, 0); if (M.rpm < m.ralenti) M.rpm += (m.ralenti - M.rpm) * Math.min(1, h * 30); if (!G || cap < 1) M.rpm = Math.min(M.rpm, m.corte * 1.015);
    M.sujeto = cap > 0 ? 1 - lim((Math.abs(s) - cap * 0.98) / (cap * 0.02), 0, 1) : 0; if (M.sujeto > 0.5 && rr > m.pasado.aviso && !M.blip) pasaDeVueltas(rr);
    M.par = Math.max(0, Te); if (antes > 0.7 && gas < 0.1 && M.rpm > 11000 && Math.random() < 0.25) M.peta = true; antes = gas;
    if (!M.manual && T.automatica && !M.cambio && !M.espera && !M.maneta && M.marcha > 0) { const n = M.marcha, R = T.relaciones; if (rr > m.sube && gas > 0.1 && patina < 0.6 && n < R.length) M.pide(1, true); else if (n > 1 && rr * R[n - 2] / R[n - 1] < (frena ? m.sube * 0.985 : m.baja * R[n - 2] / R[n - 1])) M.pide(-1, true); }
    if (M.marcha === 0 && !M.manual && gas > 0.1) M.marcha = 1; return s * G * T.rendimiento;
  };
  M.inerciaEje = () => m.inercia * M.total() ** 2;
  return M;
}
