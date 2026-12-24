// Chasis del Sierra: propulsión trasera con autoblocante de discos (o 4x4 de 1990), dirección, frenos sin ABS y derrape.
// Suspensión y neumáticos: módulo compartido rally2/ruedas.js, con los valores de este coche (config.js → suspension y neumaticos).
import { CONFIG, V4X4 } from './config.js?v=24';
import { crearMotor } from './motor.js?v=9';
import { crearAero } from './aero.js?v=1';
import { crearRuedas } from '../rally2/ruedas.js?v=3';
import { pisaFirme } from '../firme.js?v=6';
import { crearFrenoMano } from '../frenomano.js?v=1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearSierra(f) { // f: el estado que lee el resto del juego (marcha, rpm, turbo, derrape…)
  const C = CONFIG, g = C.chasis, Q = C.isSapphire4x4Version; if (Q) Object.assign(g, { masa: V4X4.masa, inerciaGiro: V4X4.inerciaGiro });
  const M = crearMotor(C), W = crearRuedas(C), A = crearAero(C), X = { cfg: C, motor: M, ruedas: W, aero: A, gas: 0, freno: 0, mano: false, superficie: 'asfalto seco', reparto: [54, 46], ge: 9.81, derrape: 0, sobreviraje: 0, nombre: Q ? 'SIERRA COSWORTH 4x4 · 1990' : 'SIERRA RS COSWORTH · 1987' }, mez = {};
  let vy0 = null, gef = 9.81, atras = false; const w0 = (v) => v / C.neumaticos.radio;
  const HM = X.palanca = crearFrenoMano(C.frenos.palanca);
  X.reinicia = () => { HM.reinicia(); M.reinicia(); W.reinicia(); vy0 = null; gef = 9.81; atras = false; X.gas = X.freno = X.derrape = X.sobreviraje = 0; };
  X.pon = (v) => { const w = w0(v), R = C.transmision.relaciones; W.forEach((q) => { q.w = w; }); let n = 0; while (n < R.length - 1 && w * R[n] * M.grupo() * 9.55 > 6300) n++; M.marcha = n + 1; M.rpm = Math.max(C.motor.ralenti, w * R[n] * M.grupo() * 9.55); };
  X.aire = (dt, gas) => { const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n; for (let i = 0; i < n; i++) W.suspension(h, 0, 0, 0.4, 0); M.gas = gas; M.rpm = lim(M.rpm + ((gas ? C.motor.corte : 2500) - M.rpm) * Math.min(1, dt * (gas ? 6 : 2)), C.motor.ralenti, C.motor.corte); M.sopla(dt, gas); vy0 = null; gef = 9.81; f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; };
  X.salida = (dt, gas) => { M.rpm += ((gas ? C.motor.embragueSalida * (0.97 + Math.random() * 0.06) : C.motor.ralenti) - M.rpm) * Math.min(1, dt * 7); M.sopla(dt, gas * 0.55); M.gas = gas; f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; };
  X.cae = (imp) => { W.cuerpo.vz -= Math.min(2.6, imp * 0.42); W.cuerpo.vp += Math.min(0.8, imp * 0.09); };
  const firme = (c) => { const N = C.neumaticos; if (!c.asfalto) { const t = (c.dist || 0) < 3.7 + N.bordeTierra; X.superficie = t ? 'tierra / grava' : 'barro'; return t ? N.tierra : N.barro; } const k = N.firme === 'humedo' ? 1 : lim((c.agua || 0) * 1.3, 0, 1); X.superficie = k > 0.5 ? 'asfalto húmedo' : 'asfalto seco'; for (const q in N.seco) mez[q] = N.seco[q] + (N.humedo[q] - N.seco[q]) * k; return mez; };
  X.paso = (dt, st, c) => { // c: thr, brk, str, mano, asfalto, pend, agua, dist (m al eje)
    const n = Math.max(2, Math.ceil(dt / 0.0015)), h = dt / n, T = C.transmision, m = g.masa + g.tripulacion, Iz = m * g.inerciaGiro, sup = firme(c); X.mano = !!c.mano;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th);
    { const vv = vf * c.pend; if (vy0 !== null && dt > 0) gef += (lim(9.81 + (vv - vy0) / dt, 3.0, 18) - gef) * Math.min(1, dt * 14); vy0 = vv; X.ge = gef; }
    if (c.brk && !c.thr && vf < 0.6 && Math.abs(vl) < 2) atras = true; if (c.thr || vf > 1.2) atras = false; if (atras) M.marcha = -1; else if (M.marcha < 0) M.marcha = 1;
    const gas = atras ? (c.brk && vf > -8 ? 0.55 : 0) : c.thr, pisa = atras ? (c.thr ? 1 : 0) : (c.brk || (c.thr && vf < -1 ? 1 : 0)), mot = Q ? [0, 1, 2, 3] : [2, 3], D = C.frenos.discos;
    let patM = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf), arr = A.paso(v, f.beta);
      // dirección: menos ángulo al ir más deprisa; en el derrape las ruedas miran hacia donde va el coche
      f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0; const ab = Math.abs(f.beta), tope = Math.min(C.direccion.maximo * RAD, Math.atan(g.batalla * sup.muY * 9.81 * 1.12 / Math.max(6, v * v)) + sup.picoY * RAD), dq = lim(c.str * tope * (1 - 0.55 * lim(ab / 0.6, 0, 1) * (c.str * f.beta < 0 ? 1 : 0)) + Math.sign(f.beta) * Math.max(0, ab - 0.05) * (c.mano ? 0.25 : C.direccion.contravolante) - (c.mano ? 0 : f.r * C.derrape.anticipa * lim(ab * 5, 0, 1)), -C.direccion.maximo * RAD, C.direccion.maximo * RAD); f.d += lim(dq - f.d, -C.direccion.rapidez * h, C.direccion.rapidez * h);
      // pedales: el teclado solo pisa a fondo; las ayudas (0 = ninguna) dosifican
      patM = 0; let bloM = 0; for (const j of mot) patM = Math.max(patM, W[j].k * (atras ? -1 : 1) / sup.picoX); for (const w of W) bloM = Math.max(bloM, -w.k * Math.sign(vf || 1) / sup.picoX);
      const lado = lim((ab / RAD - C.derrape.angulo) / 14, 0, 1) * C.derrape.sujeta, gg = gas * (1 - C.traccion.ayuda * lim((patM - C.traccion.patinaje) * 0.7, 0, 1)) * (1 - lado), pf = pisa * (1 - C.frenos.ayuda * lim((bloM - 0.95) * 2.2, 0, 1)); X.gas = gg; X.freno += (pf - X.freno) * Math.min(1, h * 22);
      // con el freno de mano se pisa el embrague: el eje trasero queda suelto
      const suelto = c.mano, wt = mot.reduce((s, j) => s + W[j].w, 0) / mot.length, Tm0 = M.paso(h, gg, wt, pisa && !atras, patM > 3.2 ? 1 : 0), Tm = suelto ? 0 : Tm0, In = C.neumaticos.inercia + (M.cambio > 0 || suelto ? 0 : M.inerciaRueda(mot.length)), rp = Q ? V4X4.reparto : [0, 1];
      let Fx = 0, Fy = 0, Mz = 0;
      for (const w of W) { const e = w.eje, d = e ? 0 : f.d, cd = Math.cos(d), sd = Math.sin(d), vx = vf - f.r * w.z, vy = vl + f.r * w.x, wx = vx * cd + vy * sd, wy = -vx * sd + vy * cd, B = C.frenos.par * X.freno * (e ? 1 - C.frenos.reparto : C.frenos.reparto) / 2 + (c.mano && e ? C.frenos.freno_mano / 2 : 0); w.freno = B;
        W.neumatico(w, h, wx, wy, Tm * rp[e] / 2, B, rp[e] ? In : C.neumaticos.inercia, sup, 1); const fx = w.Fx * cd - w.Fy * sd, fy = w.Fx * sd + w.Fy * cd; const ag = w.eje ? HM.detras : 1; Fx += fx * ag; Fy += fy * ag; Mz += (w.x * fy - w.z * fx) * ag; }
      // autoblocante: acopla las dos ruedas del eje hasta su par de bloqueo
      for (const e of Q ? [0, 1] : [1]) { const L = e ? T.autoblocante : T.delantero4x4, p = W[e * 2], q = W[e * 2 + 1], mx = (L.precarga + Math.abs(Tm) * rp[e] / 2 * (Tm > 0 ? L.gas : L.retencion)) * h / In, dd = lim((q.w - p.w) / 2, -mx, mx); if (!(e && suelto)) { p.w += dd; q.w -= dd; } }
      if (Q && !suelto) { const dd = lim((W[2].w + W[3].w - W[0].w - W[1].w) / 4, -3, 3) * Math.min(1, h * T.viscoso4x4); W[0].w += dd; W[1].w += dd; W[2].w -= dd; W[3].w -= dd; }
      const res = (g.rodadura + sup.rodadura) * m * gef + (c.agua || 0) * v * 90; let a = (Fx - arr * vf - Math.sign(vf) * Math.min(res, av * m / h)) / m - 9.81 * c.pend * 0.8, al = (Fy - arr * vl) / m;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += (Mz / Iz + HM.paso(h, c.mano, c.str, f.r, v > 2.5 ? Math.atan2(vl, vf) : 0, v) - f.r * (0.40 + (f.r * f.beta < 0 ? C.derrape.frenaGiro * lim((ab / RAD - C.derrape.angulo * 0.6) / 16, 0, 1.5) : 0))) * h;
      const len = lim((3.5 - Math.hypot(vf, vl)) / 2.5, 0, 1); if (len) { f.r += (vf * Math.tan(f.d) / g.batalla - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); } // casi parado (contando también lo que va de lado: cruzado a 90° no está parado)
      if (pisa && !gas && av < 0.3 && Math.abs(vl) < 0.5) { vf = 0; W.forEach((q) => { q.w = 0; }); }
      pisaFirme(W, h, c.firme, st, v); W.suspension(h, a, al, gef, v);
      f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); st.th += f.r * h; const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h;
      f.patina = lim((patM - 1) * 0.35, 0, 1) * (c.thr ? 1 : 0);
    }
    X.derrape = f.beta / RAD; { const ad = Math.max(Math.abs(W[0].alfa), Math.abs(W[1].alfa)), at = Math.max(Math.abs(W[2].alfa), Math.abs(W[3].alfa)); X.sobreviraje = (Math.atan(at) - Math.atan(ad)) / RAD * lim(Math.hypot(vf, vl) / 6, 0, 1); } // > 0: se va de atrás; < 0: se va de morro
    f.marcha = Math.max(1, M.marcha); f.rpm = M.rpm / C.motor.corte; f.turbo = M.turbo; f.cambio = M.cambio; if (M.sube) f.sube = true; if (M.baja) f.baja = true; if (M.peta) f.peta = true; M.sube = M.baja = M.peta = false;
    f.desl = Math.max(...W.map((q) => Math.abs(q.alfa) > sup.picoY * RAD * 1.05 || Math.abs(q.k) > sup.picoX * 1.6 ? Math.max(Math.abs(q.alfa), Math.min(0.4, Math.abs(q.k) * 0.5)) : 0)) * lim(Math.hypot(vf, vl) / 8, 0, 1);
    const s = W.reduce((q, w) => q + w.N, 0) || 1; X.reparto = [Math.round((W[0].N + W[1].N) / s * 100), Math.round((W[2].N + W[3].N) / s * 100)]; return { vf, desl: Math.abs(vl) };
  };
  return X;
}
