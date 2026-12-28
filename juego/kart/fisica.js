// Física del KZ2: eje trasero rígido sin diferencial, chasis que se retuerce y levanta la rueda trasera interior, slicks, freno a las cuatro ruedas con reparto regulable, embrague de mano y seis marchas.
import { CONFIG, velocidadA } from './config.js?v=4';
import { crearMotor } from './motor.js?v=4';
import { crearRuedas } from './ruedas.js?v=1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearKart(f) { // f: el estado que lee el resto del juego (marcha, rpm, derrape…)
  const C = CONFIG, g = C.chasis, M = crearMotor(C), W = crearRuedas(C), B = C.frenos, X = { cfg: C, motor: M, ruedas: W, gas: 0, freno: 0, mano: false, superficie: 'asfalto', ge: 9.81, reparto: [43, 57], derrape: 0, bloquea: [0, 0], esKart: true, soloAsfalto: true, gLat: 0, gLon: 0, fuera: 0, manguetas: [0, 0], alza: 0, velocidadA: (r, m) => velocidadA(C, r, m) * 3.6 };
  let vy0 = null, gef = 9.81, atras = false, pD = 0, pT = 0; const rep0 = B.reparto; X.reparteFreno = (d) => { if (d !== undefined) B.reparto = Math.round(lim(B.reparto + d * B.paso, B.minimo, B.maximo) * 100) / 100; return B.reparto; };
  X.palanca = (d) => { M.pide(d); }; X.manual = (si) => { if (si !== undefined) M.manual = si; return M.manual; };
  X.reinicia = () => { M.reinicia(); W.reinicia(); vy0 = null; gef = 9.81; atras = false; pD = pT = 0; X.gas = X.freno = X.derrape = X.gLat = X.gLon = X.fuera = X.alza = 0; X.bloquea = [0, 0]; X.manguetas = [0, 0]; };
  X.pon = (v) => { W.forEach((q) => { q.w = v / q.radio; }); let n = 1; while (n < C.transmision.relaciones.length && velocidadA(C, 12500, n) < v) n++; M.marcha = n; M.rpm = lim(C.motor.corte * v / velocidadA(C, C.motor.corte, n), C.motor.ralenti, C.motor.corte); };
  const vacio = (dt, gas) => { const o = gas ? C.motor.corte * (0.985 + Math.random() * 0.03) : C.motor.ralenti; M.rpm += (o - M.rpm) * Math.min(1, dt * (gas ? 11 : 4)); M.gas = gas; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; };
  X.aire = (dt, gas, alto) => { W.vuela(dt, alto); vacio(dt, gas); vy0 = null; gef = 9.81; };
  X.salida = (dt, gas, mano) => { M.maneta = mano ? 1 : M.maneta * 0.8; vacio(dt, gas); if (gas && !mano) M.rpm = Math.min(M.rpm, C.embrague.arrastra * 0.9); }; // en la parrilla: con el embrague apretado se puede buscar el régimen; sin él, el ayudante no deja subir
  X.cae = (imp) => W.aterriza(imp);
  X.paso = (dt, st, c) => { // c: thr, brk, str, mano (embrague), asfalto, pend, agua, dist
    if (!(dt > 0)) return { vf: st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), desl: 0 };
    if (W.vuelo.activo) W.vuelo.activo = false; const n = Math.max(2, Math.ceil(dt / 0.0012)), h = dt / n, m = g.masa + g.tripulacion, Iz = m * g.inerciaGiro, N = C.neumaticos, r = N.radio, SU = N.suelos, asf = typeof c.asfalto === 'number' ? lim(c.asfalto, 0, 1) : c.asfalto ? 1 : lim(1 - (c.dist - 3.2) / 1.0, 0, 1) * 0.15;
    const sup = {}; for (const k in SU.asfalto) sup[k] = SU.tierra[k] + (SU.asfalto[k] - SU.tierra[k]) * asf; X.superficie = asf > 0.6 ? 'asfalto' : 'fuera del asfalto'; X.fuera = asf > 0.6 ? 0 : X.fuera + dt; X.mano = !!c.mano;
    let vf = st.vx * Math.cos(st.th) + st.vz * Math.sin(st.th), vl = -st.vx * Math.sin(st.th) + st.vz * Math.cos(st.th); const moja = 1 - N.aguaMenos * (c.agua || 0) * lim(0.35 + Math.abs(vf) / 28, 0, 1);
    { const vv = vf * c.pend; if (vy0 !== null) gef += (lim(9.81 + (vv - vy0) / dt, 3, 19) - gef) * Math.min(1, dt * 14); vy0 = vv; X.ge = gef; }
    if (c.brk && !c.thr && vf < 0.5 && Math.abs(vl) < 1.5) atras = true; if (c.thr || vf > 1) atras = false;
    const gas = atras ? 0 : c.thr, pisa = atras ? 0 : (c.brk || (c.thr && vf < -0.8 ? 1 : 0)), ma = c.mano ? 1 : 0; let sG = 0, sL = 0;
    for (let i = 0; i < n; i++) {
      const v = Math.hypot(vf, vl), av = Math.abs(vf); f.beta = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0;
      // volante: menos ángulo al ir más deprisa, contravolante parcial y algo de brazo contra los trompos
      const pico = sup.picoY * RAD, rm = sup.muY * 9.81 / Math.max(3, v), tope = Math.min(C.direccion.maximo * RAD, Math.atan(g.batalla * sup.muY * 9.81 / Math.max(5, v * v)) + pico * C.direccion.deriva), rq = lim(v * c.str * tope / g.batalla, -rm, rm);
      const dq = c.str * tope + lim(Math.sign(f.beta) * Math.max(0, Math.abs(f.beta) - 0.05) * C.direccion.contravolante, -0.5, 0.5) - lim((f.r - rq) * C.direccion.sujeta * lim(v / 6, 0, 1), -0.35, 0.35); f.d += lim(dq - f.d, -C.direccion.rapidez * h, C.direccion.rapidez * h);
      // frenos: dos circuitos. La ayuda dosifica cerca del bloqueo, pero no puede con el eje trasero si se frena a fondo sin haber reducido
      const w0 = (W[2].w + W[3].w) / 2, blo = (a, b) => Math.max(0, -W[a].k * Math.sign(vf || 1), -W[b].k * Math.sign(vf || 1)) / sup.picoX, bD = Math.min(blo(0, 0), blo(1, 1)), bT = blo(2, 3), largo = M.marcha > 2 && M.rpm < B.sinReducir && av > 9 && !ma ? 1 : 0, ob = (b, ay) => pisa * (1 - ay * lim((b - 0.85) * 1.6, 0, 1));
      const qD = ob(bD, B.ayuda), qT = ob(bT, largo ? 0 : B.ayuda) * (largo ? 1.7 : 1); pD += lim(qD - pD, -h / B.suelta, h / B.sube); pT += lim(qT - pT, -h / B.suelta, h / B.sube); X.freno = Math.max(pD, Math.min(1, pT)); const BD = B.par * B.reparto * pD / 2, BT = B.par * (1 - B.reparto) * pT / 2;
      const patM = Math.max(0, W[2].k, W[3].k) / sup.picoX, gg = gas * (1 - C.traccion.ayuda * lim((patM - 1.1) * 0.8, 0, 1)) * (1 - C.traccion.cruzado * lim((Math.abs(f.beta) - 0.22) / 0.3, 0, 1)); X.gas = gg;
      const Tm = M.paso(h, gg, w0, pisa > 0, ma, patM > 2 ? 1 : 0, v), IT = N.inerciaT + M.sujeto * M.inerciaEje() / 2; M.enfria(h, v); X.empuje = Tm / r;
      let Fx = 0, Fy = 0, Mz = 0, pat = 0;
      for (const w of W) { const d = w.eje ? 0 : f.d * (1 + (w.i ? 1 : -1) * Math.sign(f.d) * -0.05) + X.manguetas[w.i], cd = Math.cos(d), sd = Math.sin(d), vx = vf - f.r * w.z, vy = vl + f.r * w.x, wx = vx * cd + vy * sd, wy = -vx * sd + vy * cd, br = w.eje ? BT : BD; w.freno = br;
        W.neumatico(w, h, wx, wy, w.eje ? Tm / 2 : 0, br, w.eje ? IT : N.inercia, sup, moja); const Fl = w.Fy * (w.eje ? N.detras : N.delante), fx = w.Fx * cd - Fl * sd, fy = w.Fx * sd + Fl * cd; Fx += fx; Fy += fy; Mz += w.x * fy - w.z * fx; if (w.eje) pat += Math.max(0, w.k) / 2; }
      { const e = (W[2].w + W[3].w) / 2; W[2].w = W[3].w = e; } // eje rígido: las dos ruedas giran siempre igual; para girar, una tiene que ir en el aire o deslizar
      const res = (g.rodadura + sup.rodadura + sup.hunde * v + pat * 0.02) * m * gef + (c.agua || 0) * v * 8, a = (Fx - 0.6 * C.aero.cxA * v * vf - Math.sign(vf) * Math.min(res, av * m / h)) / m - 9.81 * c.pend * 0.8 + (asf < 0.6 && gas && !ma ? gas * lim((C.rescate.hasta - vf) / 1.5, 0, 1) * (C.rescate.empuje + 9.81 * 0.8 * Math.max(0, c.pend)) : 0), al = (Fy - 0.6 * C.aero.cxA * v * vl) / m;
      vf += (a + f.r * vl) * h; vl += (al - f.r * vf) * h; f.r += (Mz / Iz - (f.r - rq * 0.6) * g.amortiguaGiro) * h; if (atras) vf += (-C.empuja - vf) * Math.min(1, h * 2.5);
      const len = lim((3 - Math.hypot(vf, vl)) / 2.2, 0, 1); if (len) { f.r += (vf * Math.tan(f.d) / g.batalla - f.r) * len * Math.min(1, h * 30); vl *= 1 - len * Math.min(1, h * 14); }
      if (pisa && !gas && av < 0.3 && Math.abs(vl) < 0.5) { vf = 0; W.forEach((q) => { q.w = 0; }); }
      W.pisa(h, c.firme, st, v); W.reparte(h, a, al, c.str * f.d > 0 ? f.d : c.str * tope * 0.6, gef, v); f.ax += (a - f.ax) * Math.min(1, h * 9); f.ay += (al - f.ay) * Math.min(1, h * 9); sG += a; sL += al;
      st.th += f.r * h; const co = Math.cos(st.th), se = Math.sin(st.th); st.vx = co * vf - se * vl; st.vz = se * vf + co * vl; st.x += st.vx * h; st.z += st.vz * h; f.patina = lim((patM - 1) * 0.6, 0, 1) * (c.thr ? 1 : 0);
    }
    { const k = Math.min(1, dt * 12); X.gLon += (sG / n / 9.81 - X.gLon) * k; X.gLat += (sL / n / 9.81 - X.gLat) * k; const y = Math.sign(vf || 1); X.bloquea = [0, 1].map((e) => { const q = W[e * 2], z = W[e * 2 + 1]; return Math.abs(vf) > 4 && pisa && Math.min(q.w * q.radio, z.w * z.radio) * y < Math.abs(vf) * 0.35 ? 1 : 0; }); X.alza = W.alza; }
    X.derrape = f.beta / RAD; f.marcha = M.marcha; f.rpm = M.rpm / C.motor.corte; f.turbo = 0; f.cambio = M.cambio; if (M.sube) f.sube = true; if (M.baja) f.baja = true; if (M.peta) f.peta = true; M.sube = M.baja = M.peta = false;
    f.desl = Math.max(...W.map((q) => (q.N > 60 && (Math.abs(q.alfa) > sup.picoY * RAD * 1.15 || Math.abs(q.k) > sup.picoX * 1.6) ? Math.max(Math.abs(q.alfa), Math.min(0.4, Math.abs(q.k) * 0.6)) : 0))) * lim(Math.hypot(vf, vl) / 8, 0, 1);
    const s = W.reduce((q, w) => q + w.N, 0) || 1; X.reparto = [Math.round((W[0].N + W[1].N) / s * 100), Math.round((W[2].N + W[3].N) / s * 100)]; return { vf, desl: Math.abs(vl) };
  };
  X.repartoSerie = rep0; return X;
}
