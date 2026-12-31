// Chasis de la C15: tracción delantera con diferencial libre, caja alta y suspensión blanda. Subvira, se tumba y levanta la trasera interior.
// Motor (motor.js), suspensión (suspension.js), neumático compartido (rally2/ruedas.js), valores (config.js). Bucle heredado de mini/fisica.js.
import { CONFIG } from './config.js?v=676540';
import { crearMotor } from './motor.js?v=676540';
import { crearFrenada } from '../mini/frenada.js?v=1';
import { montaSuspension } from './suspension.js?v=676540';
import { crearRuedas } from '../rally2/ruedas.js?v=4';
import { crearSuelo } from '../raid/superficie.js?v=1';
import { pisaFirme } from '../firme.js?v=7';
import { crearFrenoMano } from '../frenomano.js?v=1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180, NOMBRE = { asfalto: 'asfalto seco', humedo: 'asfalto húmedo', tierra: 'tierra / grava', barro: 'barro', nieve: 'nieve', hielo: 'hielo', arena: 'arena blanda', duna: 'dunas', pedregal: 'pedregal' };
export function crearC15(f) { // f: el estado que lee el resto del juego (marcha, rpm, turbo, derrape…)
  const C = CONFIG, g = C.chasis, S = crearSuelo(C), M = crearMotor(C), P = crearFrenada(C), W = montaSuspension(C, crearRuedas(C)), X = { cfg: C, motor: M, ruedas: W, pie: P, gas: 0, freno: 0, mano: false, superficie: 'asfalto seco', reparto: [62, 38], ge: 9.81, balanceo: 0, cabeceo: 0, despegue: [0, 0, 0, 0], derrape: 0, sobreviraje: 0, nombre: 'CITROËN C15 1.8 D · 1995' }, mez = {};
  let vy0 = null, gef = 9.81, atras = false, tRac = 0, tPet = 0, cola = 0, gasA = 0; X.fuego = 0;
  // desde 70 km/h (C.escape), y más cuanto más corre: humo blanco (X.fuego, 0-1) y petardeo a rachas; al soltar gas, otra racha. Solo adorno: no quita ni da fuerza
  const escape = (dt, v) => { const e = C.escape, k = v * 3.6, meta = k > e.desde ? lim(e.inicio + (1 - e.inicio) * (k - e.desde) / (e.lleno - e.desde), 0, 1) : 0, u = X.fuego, va = (r) => r[0] + (r[1] - r[0]) * u; X.fuego += lim(meta - X.fuego, -dt * 0.8, dt * 0.8); if (k < e.desde || u < 0.05) { cola = 0; gasA = X.gas; return; }
    tRac -= dt; tPet -= dt; if (tRac <= 0 || (gasA > 0.5 && X.gas < 0.1 && Math.random() < 0.3 + u)) { cola = Math.max(cola, 1 + Math.floor(Math.random() * va(e.racha))); tRac = va(e.pausa) * (0.6 + 0.8 * Math.random()); } gasA = X.gas; if (cola > 0 && tPet <= 0) { cola--; tPet = 0.045 + Math.random() * 0.095; M.peta = true; } };
  X.modos = Object.keys(C.modos); X.modo = (m) => { if (m && C.modos[m]) C.surfaceMode = m; return C.surfaceMode; }; Object.defineProperty(X, 'ajuste', { get: () => C.modos[C.surfaceMode] });
  const HM = X.palanca = crearFrenoMano(C.frenos.palanca);
  X.reinicia = () => { HM.reinicia(); S.reinicia(); M.reinicia(); W.reinicia(); P.reinicia(); vy0 = null; gef = 9.81; atras = false; X.fuego = cola = tRac = 0; X.gas = X.freno = X.derrape = X.sobreviraje = 0; };
  X.pon = (v) => { const w = v / C.neumaticos.radio, R = C.transmision.relaciones, G = C.transmision.grupo * 9.55; W.forEach((q) => { q.w = w; }); let n = 0; while (n < R.length - 1 && w * R[n] * G > 4300) n++; M.marcha = n + 1; M.rpm = Math.max(C.motor.ralenti, w * R[n] * G); };
  X.aire = (dt, gas) => { const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n; for (let i = 0; i < n; i++) W.suspension(h, 0, 0, 0.4); M.gas = gas; M.rpm = lim(M.rpm + ((gas ? C.motor.corte : 1100) - M.rpm) * Math.min(1, dt * (gas ? 4 : 1.6)), C.motor.ralenti, C.motor.corte); vy0 = null; gef = 9.81; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; };
  X.salida = (dt, gas) => { M.rpm += ((gas ? C.motor.embragueSalida * (0.96 + Math.random() * 0.08) : C.motor.ralenti) - M.rpm) * Math.min(1, dt * 5); M.gas = gas; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; };
  X.cae = (imp) => { W.cuerpo.vz -= Math.min(2.2, imp * 0.36); W.cuerpo.vp += Math.min(0.7, imp * 0.08); };
  const firme = (c) => { const N = X.ajuste.neumaticos, z = C.superficiePrueba; if (N[z]) { X.superficie = NOMBRE[z]; return N[z]; } if (!c.asfalto) { const t = (c.dist || 0) < 3.7 + C.neumaticos.bordeTierra ? 'tierra' : 'barro'; X.superficie = NOMBRE[t]; return N[t]; } const k = lim((c.agua || 0) * 1.3, 0, 1); X.superficie = NOMBRE[k > 0.5 ? 'humedo' : 'asfalto']; for (const q in N.asfalto) mez[q] = N.asfalto[q] + (N.humedo[q] - N.asfalto[q]) * k; return mez; };
  X.paso = (dt, st, c) => { // c: thr, brk, str, mano, asfalto, pend, agua, dist (m al eje)
    const n = Math.max(2, Math.ceil(dt / 0.0015)), h = dt / n, T = C.transmision, m = g.masa + g.tripulacion, Iz = m * g.inerciaGiro, sup = firme(c); X.mano = !!c.mano;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th);
    { const vv = vf * c.pend; if (vy0 !== null && dt > 0) gef += (lim(9.81 + (vv - vy0) / dt, 3.0, 18) - gef) * Math.min(1, dt * 14); vy0 = vv; X.ge = gef; }
    if (c.brk && !c.thr && vf < 0.6 && Math.abs(vl) < 2) atras = true; if (c.thr || vf > 1.2) atras = false; if (atras) M.marcha = -1; else if (M.marcha < 0) M.marcha = 1;
    const pie = P.mira(c.thr && !atras, c.brk, vf), gas = atras ? (c.brk && vf > -8 ? 0.6 : 0) : c.thr, pisa = atras ? (c.thr ? 1 : 0) : (c.brk || (c.thr && vf < -1 ? 1 : 0)); let patM = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf), arr = 0.6 * C.aero.cxA * v;
      // dirección directa: menos ángulo al ir más deprisa; en el derrape las ruedas miran hacia donde va el coche
      f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0; const ab = Math.abs(f.beta), pi = P.paso(h, f.beta), pico = sup.picoY * RAD, tope = Math.min(C.direccion.maximo * RAD, Math.atan(g.batalla * sup.muY * 9.81 * 1.12 / Math.max(6, v * v)) + pico), dq = lim(c.str * tope + Math.sign(f.beta) * Math.max(0, ab - 0.06) * (c.mano ? 0.2 : C.direccion.contravolante * (1 - 0.6 * P.k)), -C.direccion.maximo * RAD, C.direccion.maximo * RAD); f.d += lim(dq - f.d, -C.direccion.rapidez * h, C.direccion.rapidez * h);
      // pedales: el teclado solo pisa a fondo; las ayudas (0 = ninguna) dosifican
      patM = 0; let bloM = 0; for (const j of [0, 1]) patM = Math.max(patM, W[j].k * (atras ? -1 : 1) / sup.picoX); for (const w of W) bloM = Math.max(bloM, -w.k * Math.sign(vf || 1) / sup.picoX);
      const gg = gas * (1 - C.traccion.ayuda * (1 - C.traccion.cruzado * lim((Math.abs(f.beta) - 0.12) / 0.2, 0, 1)) * lim((patM - C.traccion.patinaje) * 0.8, 0, 1)), pf = (pie ? pi.pedal : pisa) * (1 - C.frenos.ayuda * lim((bloM - 0.95) * 2.2, 0, 1)); X.gas = gg; X.freno += (pf - X.freno) * Math.min(1, h * C.frenos.pedal);
      const wt = (W[0].w + W[1].w) / 2, Tm = M.paso(h, gg, wt, pisa && !atras, patM > 2.4 ? 1 : 0), Im = C.neumaticos.inercia + (M.cambio > 0 ? 0 : M.inerciaRueda(2));
      let Fx = 0, Fy = 0, Mz = 0;
      for (const w of W) { const e = w.eje, d = e ? 0 : f.d, cd = Math.cos(d), sd = Math.sin(d), vx = vf - f.r * w.z, vy = vl + f.r * w.x, wx = vx * cd + vy * sd, wy = -vx * sd + vy * cd, B = C.frenos.par * X.freno * (e ? 1 - pi.reparto : pi.reparto) / 2 + (c.mano && e ? C.frenos.freno_mano / 2 : 0); w.freno = B;
        W.neumatico(w, h, wx, wy, e ? 0 : Tm / 2 * HM.tira, B, e ? C.neumaticos.inercia : Im, sup, 1); const fx = w.Fx * cd - w.Fy * sd, fy = w.Fx * sd + w.Fy * cd; const ag = w.eje ? HM.detras : 1; Fx += fx * ag; Fy += fy * ag; Mz += (w.x * fy - w.z * fx) * ag; }
      { const L = T.autoblocante, mx = (L.precarga + Math.abs(Tm) / 2 * (Tm > 0 ? L.gas : L.retencion)) * h / Im, dd = lim((W[1].w - W[0].w) / 2, -mx, mx); W[0].w += dd; W[1].w -= dd; } // autoblocante delantero
      if (pi.giro > 0) Mz += c.str * pi.giro * m * sup.muY * 0.55 * lim(v / 9, 0, 1); // el cuerpo del piloto ayuda a colocar la zaga
      const res = (g.rodadura + S.arrastre(h, sup, v, lim((patM - 0.6) * 0.5, 0, 1))) * m * gef + (c.agua || 0) * v * 45; let a = (Fx - arr * vf - Math.sign(vf) * Math.min(res, av * m / h)) / m - 9.81 * c.pend * 0.8, al = (Fy - arr * vl) / m;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += (Mz / Iz + HM.paso(h, c.mano, c.str, f.r, v > 2.5 ? Math.atan2(vl, vf) : 0, v) - f.r * (0.45 + (f.r * f.beta < 0 ? C.derrape.frenaGiro * lim((ab / RAD - C.derrape.angulo * 0.6) / 16, 0, 1.5) : 0))) * h;
      const len = lim((3.5 - Math.hypot(vf, vl)) / 2.5, 0, 1); if (len) { f.r += (vf * Math.tan(f.d) / g.batalla - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); } // casi parado (contando también lo que va de lado: cruzado a 90° no está parado)
      if (pisa && !gas && av < 0.3 && Math.abs(vl) < 0.5) { vf = 0; W.forEach((q) => { q.w = 0; }); }
      pisaFirme(W, h, c.firme, st, v); W.suspension(h, a, al, gef);
      f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); st.th += f.r * h; const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h;
      f.patina = lim((patM - 1) * 0.5, 0, 1) * (c.thr ? 1 : 0);
    }
    X.derrape = f.beta / RAD; { const ad = Math.max(Math.abs(W[0].alfa), Math.abs(W[1].alfa)), at = Math.max(Math.abs(W[2].alfa), Math.abs(W[3].alfa)); X.sobreviraje = (Math.atan(at) - Math.atan(ad)) / RAD * lim(Math.hypot(vf, vl) / 6, 0, 1); } // > 0: se va de atrás; < 0: se va de morro
    escape(dt, Math.hypot(vf, vl)); f.marcha = Math.max(1, M.marcha); f.rpm = M.rpm / C.motor.corte; f.turbo = 0; f.cambio = M.cambio; if (M.sube) f.sube = true; if (M.baja) f.baja = true; if (M.peta) f.peta = true; M.sube = M.baja = M.peta = false;
    f.desl = Math.max(...W.map((q) => Math.abs(q.alfa) > sup.picoY * RAD * 1.05 || Math.abs(q.k) > sup.picoX * 1.6 ? Math.max(Math.abs(q.alfa), Math.min(0.4, Math.abs(q.k) * 0.5)) : 0)) * lim(Math.hypot(vf, vl) / 8, 0, 1);
    const s = W.reduce((q, w) => q + w.N, 0) || 1; X.reparto = [Math.round((W[0].N + W[1].N) / s * 100), Math.round((W[2].N + W[3].N) / s * 100)]; X.balanceo = W.cuerpo.r / RAD; X.cabeceo = W.cuerpo.p / RAD; X.despegue = W.aire; f.carga = M.carga; f.sinPeso = W.map((q) => q.N < 60); return { vf, desl: Math.abs(vl) };
  };
  return X;
}
