// Física del Raptor 700R del Dakar: tracción trasera 4x2 con eje rígido, sin diferencial, piloto que mueve su peso y suspensión de largo recorrido.
import { CONFIG, velocidadA } from './config.js?v=18';
import { crearMotor } from './motor.js?v=12';
import { montaSuspension } from './suspension.js?v=3';
import { crearPiloto } from './piloto.js?v=1';
import { crearSuelo } from '../raid/superficie.js?v=1';
import { crearMasas } from '../raid/masas.js?v=1';
import { crearRuedas } from '../rally2/ruedas.js?v=4';
import { pisaFirme } from '../firme.js?v=7';
import { crearFrenos } from './frenos.js?v=1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearRaptor(f) { // f: el estado que lee el resto del juego (marcha, rpm, derrape…)
  const C = CONFIG, g = C.chasis; g.masa = g.masaLlena; const M = crearMotor(C), P = crearPiloto(C), W = montaSuspension(C, crearRuedas(C), P), D = crearMasas(C, W), S = crearSuelo(C), SU = { neumaticos: { ...C.neumaticos.suelos } }, X = { cfg: C, motor: M, ruedas: W, deposito: D, suelo: S, piloto: P, gas: 0, freno: 0, mano: false, superficie: 'asfalto', ge: 9.81, reparto: [48, 52], derrape: 0, velocidadA: (rpm, marcha) => velocidadA(C, rpm, marcha) * 3.6 };
  let vy0 = null, gef = 9.81, atras = false, sac = 0; const HM = X.frenos = crearFrenos(C);
  X.combustible = (p) => { if (p !== undefined && p !== null) D.pon(p); return C.fuelLoadPercent; };
  X.terreno = (t) => { const q = C.montajes[t] || C.montajes['']; C.superficiePrueba = C.montajes[t] ? t : ''; X.montaje = q; C.transmision.corona = q.corona; C.neumaticos.delante = q.delante; C.neumaticos.detras = q.detras; SU.neumaticos = { ...C.neumaticos.suelos }; if (q.suelo) SU.neumaticos[t] = { ...SU.neumaticos[t], ...q.suelo }; return q.ruedas; }; X.terreno(C.superficiePrueba);
  X.reinicia = () => { HM.reinicia(); M.reinicia(); W.reinicia(); S.reinicia(); P.reinicia(); D.pon(C.fuelLoadPercent); Object.assign(W.vuelo, { activo: false, t: 0, altura: 0, ultimo: 0, ultimaAltura: 0, golpe: 0, saltos: 0 }); W.dosRuedas = 0; vy0 = null; gef = 9.81; atras = false; sac = 0; X.gas = X.freno = X.derrape = 0; };
  X.pon = (v) => { W.forEach((q) => { q.w = v / C.neumaticos.radio; }); let n = 1; while (n < C.transmision.relaciones.length && velocidadA(C, 7000, n) < v) n++; M.marcha = n; M.rpm = lim(C.motor.corte * v / velocidadA(C, C.motor.corte, n), C.motor.ralenti, C.motor.corte); };
  X.aire = (dt, gas, alto) => { W.vuela(dt, alto); P.paso(dt, 0, 0, 0, 20, 0, true); const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n; for (let i = 0; i < n; i++) W.suspension(h, 0, 0, 0.4); M.gas = gas; M.rpm = lim(M.rpm + ((gas ? C.motor.corte : 2800) - M.rpm) * Math.min(1, dt * (gas ? 8 : 2.2)), C.motor.ralenti, C.motor.corte); M.sopla(dt, gas); if (M.peta) f.peta = true; M.peta = false; vy0 = null; gef = 9.81; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; };
  X.salida = (dt, gas) => { M.rpm += ((gas ? C.motor.embragueSalida * (0.95 + Math.random() * 0.10) : C.motor.ralenti) - M.rpm) * Math.min(1, dt * 10); M.gas = gas; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; };
  X.cae = (imp) => W.aterriza(imp);
  X.paso = (dt, st, c) => { // c: thr, brk, str, mano, asfalto, pend, agua, dist (m al eje)
    if (!(dt > 0)) return { vf: st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), desl: 0 };
    if (W.vuelo.activo) W.vuelo.activo = false;
    D.calcula(); W.forEach((w) => { w.x = w.eje ? -W.b : W.a; }); const n = Math.max(2, Math.ceil(dt / 0.0015)), h = dt / n, m = g.masa + g.tripulacion, Iz = m * g.inerciaGiro, sup = S.mira(SU, c), T = C.transmision, r = C.neumaticos.radio; X.superficie = S.nombre; X.mano = !!c.mano; const roto = S.id === 'asfalto' ? 0 : S.id === 'tierra' ? 0.45 : 0.8;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th); const moja = 1 - C.neumaticos.aguaMenos * (c.agua || 0) * lim(Math.abs(vf) / 22, 0, 1);
    { const vv = vf * c.pend; if (vy0 !== null && dt > 0) gef += (lim(9.81 + (vv - vy0) / dt, 3.0, 20) - gef) * Math.min(1, dt * 14); vy0 = vv; X.ge = gef; }
    if (c.brk && !c.thr && vf < 0.6 && Math.abs(vl) < 2) atras = true; if (c.thr || vf > 1.2) atras = false; if (atras) M.marcha = -1; else if (M.marcha < 0) M.marcha = 1;
    const gas = atras ? (c.brk && vf > -5 ? 0.5 : 0) : c.thr, pisa = atras ? (c.thr ? 1 : 0) : (c.brk || (c.thr && vf < -1 ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf); f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0;
      P.paso(h, f.ax, f.ay, c.str, v, roto, false);
      // manillar: menos ángulo al ir más deprisa y contravolante parcial. Si el quad se levanta sobre dos ruedas, el piloto abre la dirección
      const pico = sup.picoY * RAD, rm = sup.muY * 9.81 / Math.max(3, v), tope = Math.min(C.direccion.maximo * RAD, Math.atan(g.batalla * sup.muY * 9.81 * 1.05 / Math.max(6, v * v)) + pico * C.direccion.deriva), alza = lim((Math.abs(W.cuerpo.r) - C.piloto.vuelco) / 0.10, 0, 1) * (W.cuerpo.r * f.d < 0 ? 1 : 0), rq = lim(v * c.str * tope / g.batalla, -rm, rm), dq = (c.str * tope + lim(Math.sign(f.beta) * Math.max(0, Math.abs(f.beta) - 0.06) * (c.mano ? 0.2 : C.direccion.contravolante), -0.6, 0.6) - (c.mano ? 0 : lim((f.r - rq) * C.direccion.sujeta * lim(v / 6, 0, 1), -0.45, 0.45))) * (1 - 0.75 * alza); f.d += lim(dq - f.d, -C.direccion.rapidez * h, C.direccion.rapidez * h);
      { const dv = W.vb ? W.vb[0] - W.vb[1] : 0, k = C.direccion; sac += (dv * k.sacudida * (1 - k.amortiguador) * lim(v / 20, 0, 1.5) - sac) * Math.min(1, h * 40); } const dir = f.d + sac; X.sacudida = sac;
      const patM = Math.max(0, W[2].k * (atras ? -1 : 1), W[3].k * (atras ? -1 : 1)) / sup.picoX; const blo = (a, b) => Math.max(0, -W[a].k * Math.sign(vf || 1), -W[b].k * Math.sign(vf || 1)) / sup.picoX, girT = av > 0.8 ? 1 - lim(Math.abs(W[2].w) * r / av / 0.5, 0, 1) : 0;
      const gg = gas * (1 - C.traccion.ayuda * lim((patM - 1.3) * 0.7, 0, 1)) * (1 - 0.6 * lim((W.cuerpo.p - 0.14) / 0.08, 0, 1)) * (1 - C.traccion.cruzado * lim((Math.abs(f.beta) - 0.42) / 0.35, 0, 1)); X.gas = gg; HM.mueve(h, pisa, c.mano, blo(0, 1), blo(2, 3), girT); X.freno = Math.max(HM.maneta, HM.pedal); // en un caballito afloja el gas
      const w0 = (W[2].w + W[3].w) / 2, Tm = M.paso(h, gg, w0, pisa && !atras, patM > 2 ? 1 : 0), Ie = C.neumaticos.inercia * 1.25 + (M.cambio > 0 || c.mano ? 0 : M.inerciaEje() / 2), Tt = c.mano ? 0 : Tm; M.enfria(h, v * (1 - 0.5 * S.hundido) * (C.motor.temperatura.tapa[S.id] ?? 1)); D.gasta(h, Math.max(0, M.par) * M.rpm / 9549); X.empuje = Tt / r;
      let Fx = 0, Fy = 0, Mz = 0, pat = 0, FxT = 0;
      for (const w of W) { const d = w.eje ? 0 : dir, cd = Math.cos(d), sd = Math.sin(d), vx = vf - f.r * w.z, vy = vl + f.r * w.x, wx = vx * cd + vy * sd, wy = -vx * sd + vy * cd, B = HM.par(w.eje); w.freno = B;
        W.neumatico(w, h, wx, wy, w.eje ? Tt / 2 : 0, B, w.eje ? Ie : C.neumaticos.inercia, sup, moja); const Fl = w.Fy * (w.eje ? C.neumaticos.detras : C.neumaticos.delante), fx = w.Fx * cd - Fl * sd, fy = w.Fx * sd + Fl * cd; Fx += fx; Fy += fy; Mz += w.x * fy - w.z * fx; if (w.eje) FxT += fx; if (w.eje) pat += Math.max(0, w.k) / 2; }
      { const e = (W[2].w + W[3].w) / 2; W[2].w = W[3].w = e; } // eje rígido: las dos ruedas traseras giran siempre igual, y para girar hay que hacer deslizar una
      const res = (g.rodadura + S.arrastre(h, sup, v, pat)) * m * gef + (c.agua || 0) * v * 26, a = (Fx - 0.6 * C.aero.cxA * v * vf - Math.sign(vf) * Math.min(res, av * m / h)) / m - 9.81 * c.pend * 0.8, al = (Fy - 0.6 * C.aero.cxA * v * vl) / m;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += (Mz / Iz + HM.giro(h, c.mano, c.str, f.r, v > 2.5 ? Math.atan2(vl, vf) : 0, v) - (c.mano ? 0 : (f.r - rq * 0.5) * g.amortiguaGiro) - f.r * (0.4 + (!c.mano && HM.t > 0.25 && f.beta * f.r < 0 ? C.piloto.sujeta * lim((Math.abs(f.beta) - 0.42) / 0.4, 0, 1) : 0))) * h;
      const len = lim((3.5 - Math.hypot(vf, vl)) / 2.5, 0, 1); if (len) { f.r += (vf * Math.tan(f.d) / g.batalla - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); }
      if (pisa && !gas && av < 0.3 && Math.abs(vl) < 0.5) { vf = 0; W.forEach((q) => { q.w = 0; }); }
      pisaFirme(W, h, c.firme, st, v); W.suspension(h, a - C.frenos.encoge * HM.pedal * Math.min(0, FxT) / m, al, gef);
      f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); st.th += f.r * h; const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h;
      f.patina = lim((patM - 1) * 0.6, 0, 1) * (c.thr ? 1 : 0);
    }
    X.derrape = f.beta / RAD; f.marcha = Math.max(1, M.marcha); f.rpm = M.rpm / C.motor.corte; f.turbo = 0; f.cambio = M.cambio; if (M.sube) f.sube = true; if (M.baja) f.baja = true; if (M.peta) f.peta = true; M.sube = M.baja = M.peta = false;
    f.desl = Math.max(...W.map((q) => Math.abs(q.alfa) > sup.picoY * RAD * 1.05 || Math.abs(q.k) > sup.picoX * 1.6 ? Math.max(Math.abs(q.alfa), Math.min(0.4, Math.abs(q.k) * 0.5)) : 0)) * lim(Math.hypot(vf, vl) / 8, 0, 1);
    const s = W.reduce((q, w) => q + w.N, 0) || 1; X.reparto = [Math.round((W[0].N + W[1].N) / s * 100), Math.round((W[2].N + W[3].N) / s * 100)]; return { vf, desl: Math.abs(vl) };
  };
  return X;
}
