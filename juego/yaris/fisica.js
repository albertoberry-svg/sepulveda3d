// Chasis Rally1: junta motor con ALS, aerodinámica, suspensión de gran recorrido y 4x4 50:50 sin diferencial central.
// Con los dos ejes unidos el coche se resiste a girar en las horquillas: hay que provocar el derrape o tirar del freno de mano, que suelta el eje trasero.
import { CONFIG } from './config.js?v=24';
import { crearMotor } from './motor.js?v=9';
import { crearAero } from './aero.js?v=1';
import { montaSuspension } from './suspension.js?v=3';
import { crearRuedas } from '../rally2/ruedas.js?v=3';
import { crearSuelo } from '../raid/superficie.js?v=1';
import { pisaFirme } from '../firme.js?v=6';
import { crearFrenoMano } from '../frenomano.js?v=1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearRally1(f) { // f: el estado que lee el resto del juego (marcha, rpm, turbo, derrape…)
  const C = CONFIG, g = C.chasis, S = crearSuelo(C), M = crearMotor(C), A = crearAero(C), W = montaSuspension(C, crearRuedas(C), A), X = { cfg: C, motor: M, ruedas: W, aero: A, gas: 0, freno: 0, mano: false, superficie: 'asfalto', ge: 9.81, reparto: [52, 48], derrape: 0 };
  let vy0 = null, gef = 9.81, atras = false;
  X.modo = (m) => { if (m && C.modos[m]) C.surfaceMode = m; return C.surfaceMode; }; Object.defineProperty(X, 'ajuste', { get: () => C.modos[C.surfaceMode] });
  const HM = X.palanca = crearFrenoMano(C.frenos.palanca);
  X.reinicia = () => { HM.reinicia(); S.reinicia(); M.reinicia(); W.reinicia(); A.paso(0, 0, 0, 0); vy0 = null; gef = 9.81; atras = false; X.gas = X.freno = X.derrape = 0; };
  X.pon = (v) => { const w = v / C.neumaticos.radio, R = C.transmision.relaciones; W.forEach((q) => { q.w = w; }); let n = 0; while (n < R.length - 1 && w * R[n] * C.transmision.grupo * 9.55 > 6600) n++; M.marcha = n + 1; M.rpm = Math.max(C.motor.ralenti, w * R[n] * C.transmision.grupo * 9.55); };
  X.aire = (dt, gas) => { const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n; for (let i = 0; i < n; i++) W.suspension(h, 0, 0, 0.4); M.gas = gas; M.rpm = lim(M.rpm + ((gas ? C.motor.corte : 3200) - M.rpm) * Math.min(1, dt * (gas ? 8 : 2)), C.motor.ralenti, C.motor.corte); M.sopla(dt, gas); if (M.peta) f.peta = true; M.peta = false; vy0 = null; gef = 9.81; f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; };
  X.salida = (dt, gas) => { M.rpm += ((gas ? C.motor.embragueSalida * (0.98 + Math.random() * 0.05) : C.motor.ralenti) - M.rpm) * Math.min(1, dt * 10); M.turbo += ((gas && C.motor.als.activo ? 1 : 0) - M.turbo) * Math.min(1, dt * 5); M.gas = gas; if (gas && Math.random() < dt * 11) f.peta = true; f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; }; // control de salida
  X.cae = (imp) => { W.cuerpo.vz -= Math.min(2.6, imp * 0.42); W.cuerpo.vp += Math.min(0.8, imp * 0.09); };
  X.paso = (dt, st, c) => { // c: thr, brk, str, mano, asfalto, pend, agua, dist (m al eje)
    const n = Math.max(2, Math.ceil(dt / 0.0015)), h = dt / n, m = g.masa + g.tripulacion, Iz = m * g.inerciaGiro, mo = X.ajuste, sup = S.mira(mo, c), sn = S.id, T = C.transmision; X.superficie = sn; X.mano = !!c.mano;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th); const moja = 1 - C.neumaticos.aguaMenos * (c.agua || 0) * lim(Math.abs(vf) / 22, 0, 1);
    { const vv = vf * c.pend; if (vy0 !== null && dt > 0) gef += (lim(9.81 + (vv - vy0) / dt, 3.0, 18) - gef) * Math.min(1, dt * 14); vy0 = vv; X.ge = gef; }
    if (c.brk && !c.thr && vf < 0.6 && Math.abs(vl) < 2) atras = true; if (c.thr || vf > 1.2) atras = false; if (atras) M.marcha = -1; else if (M.marcha < 0) M.marcha = 1;
    const gas = atras ? (c.brk && vf > -8 ? 0.55 : 0) : c.thr, pisa = atras ? (c.thr ? 1 : 0) : (c.brk || (c.thr && vf < -1 ? 1 : 0)), disco = C.frenos.par * mo.disco / C.frenos.discoRef;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf); f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0; const arr = A.paso(v, f.beta, -W.cuerpo.z, mo.altura);
      // dirección: menos ángulo al ir más deprisa; la carga aerodinámica deja girar más a alta velocidad
      const pico = sup.picoY * RAD, tope = Math.min(C.direccion.maximo * RAD, Math.atan(g.batalla * sup.muY * (9.81 + A.carga / m) * 1.12 / Math.max(6, v * v)) + pico), dq = c.str * tope + lim(Math.sign(f.beta) * Math.max(0, Math.abs(f.beta) - 0.06) * (c.mano ? 0.2 : C.direccion.contravolante), -0.5, 0.5); f.d += lim(dq - f.d, -C.direccion.rapidez * h, C.direccion.rapidez * h);
      // pedales: el teclado solo pisa a fondo; las ayudas dosifican cerca del límite
      let patM = 0, bloM = 0; for (const q of W) { patM = Math.max(patM, q.k * (atras ? -1 : 1) / sup.picoX); bloM = Math.max(bloM, -q.k * Math.sign(vf || 1) / sup.picoX); }
      const gg = gas * (1 - C.traccion.ayuda * (1 - C.traccion.cruzado * lim((Math.abs(f.beta) - 0.12) / 0.2, 0, 1)) * lim((patM - 1.1) * 0.9, 0, 1)), pf = pisa * (1 - C.frenos.ayuda * lim((bloM - 0.95) * 2.2, 0, 1)); X.gas = gg; X.freno += (pf - X.freno) * Math.min(1, h * 24);
      const wm = (W[0].w + W[1].w + W[2].w + W[3].w) / 4, wt = c.mano ? (W[0].w + W[1].w) / 2 : wm, Tm = M.paso(h, gg, wt, pisa && !atras, patM > 1.8 ? 1 : 0), In = C.neumaticos.inercia + (M.cambio > 0 || c.mano ? 0 : M.inerciaRueda());
      let Fx = 0, Fy = 0, Mz = 0;
      for (const w of W) { const d = w.eje ? 0 : f.d, cd = Math.cos(d), sd = Math.sin(d), vx = vf - f.r * w.z, vy = vl + f.r * w.x, wx = vx * cd + vy * sd, wy = -vx * sd + vy * cd, B = disco * X.freno * (w.eje ? 1 - C.frenos.reparto : C.frenos.reparto) / 2 + (c.mano && w.eje ? C.frenos.freno_mano / 2 : 0), Tw = c.mano ? (w.eje ? 0 : Tm / 2 * HM.tira) : Tm / 4; w.freno = B;
        W.neumatico(w, h, wx, wy, Tw, B, w.eje && c.mano ? C.neumaticos.inercia : In, sup, moja); const fx = w.Fx * cd - w.Fy * sd, fy = w.Fx * sd + w.Fy * cd; const ag = w.eje ? HM.detras : 1; Fx += fx * ag; Fy += fy * ag; Mz += (w.x * fy - w.z * fx) * ag; }
      // autoblocantes mecánicos y ejes unidos
      for (const e of [0, 1]) { const p = W[e * 2], q = W[e * 2 + 1], mx = (T.precarga[e] + Math.abs(Tm) / 2 * (Tm > 0 ? T.rampaGas : T.rampaRetencion)[e]) * h / In, dd = lim((q.w - p.w) / 2, -mx, mx); if (!(e && c.mano)) { p.w += dd; q.w -= dd; } }
      if (!c.mano) { const dd = (W[2].w + W[3].w - W[0].w - W[1].w) / 4 * Math.min(1, h * T.unionEjes); W[0].w += dd; W[1].w += dd; W[2].w -= dd; W[3].w -= dd; }
      const res = (g.rodadura + S.arrastre(h, sup, v, lim((patM - 0.6) * 0.5, 0, 1))) * m * gef + (c.agua || 0) * v * 90, a = (Fx - arr * vf - Math.sign(vf) * Math.min(res, av * m / h)) / m - 9.81 * c.pend * 0.8, al = (Fy - arr * vl) / m;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += (Mz / Iz + HM.paso(h, c.mano, c.str, f.r, v > 2.5 ? Math.atan2(vl, vf) : 0, v) - f.r * 0.35) * h;
      const len = lim((3.5 - Math.hypot(vf, vl)) / 2.5, 0, 1); if (len) { f.r += (vf * Math.tan(f.d) / g.batalla - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); } // casi parado (contando también lo que va de lado: cruzado a 90° no está parado)
      if (pisa && !gas && av < 0.3 && Math.abs(vl) < 0.5) { vf = 0; W.forEach((q) => { q.w = 0; }); }
      pisaFirme(W, h, c.firme, st, v); W.suspension(h, a, al, gef);
      f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); st.th += f.r * h; const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h;
      f.patina = lim((patM - 1) * 0.6, 0, 1) * (c.thr ? 1 : 0);
    }
    X.derrape = f.beta / RAD; f.marcha = Math.max(1, M.marcha); f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; f.cambio = M.cambio; if (M.sube) f.sube = true; if (M.baja) f.baja = true; if (M.peta) f.peta = true; M.sube = M.baja = M.peta = false;
    f.desl = Math.max(...W.map((q) => Math.abs(q.alfa) > sup.picoY * RAD * 1.05 || Math.abs(q.k) > sup.picoX * 1.6 ? Math.max(Math.abs(q.alfa), Math.min(0.4, Math.abs(q.k) * 0.5)) : 0)) * lim(Math.hypot(vf, vl) / 8, 0, 1);
    const s = W.reduce((q, w) => q + w.N, 0) || 1; X.reparto = [Math.round((W[0].N + W[1].N) / s * 100), Math.round((W[2].N + W[3].N) / s * 100)]; return { vf, desl: Math.abs(vl) };
  };
  return X;
}
