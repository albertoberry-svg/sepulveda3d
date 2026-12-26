// Ruedas: suspensión McPherson independiente, neumático Pacejka simplificado con temperatura, y freno de disco.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearRuedas(C) { // orden: delantera izq., delantera dcha., trasera izq., trasera dcha.
  const g = C.chasis, a = g.batalla * (1 - g.repartoDelantero), b = g.batalla * g.repartoDelantero;
  const R = [0, 1, 2, 3].map((i) => ({ i, eje: i < 2 ? 0 : 1, x: i < 2 ? a : -b, z: (i & 1 ? 1 : -1) * g.via / 2, w: 0, N: 3400, sus: 0, k: 0, alfa: 0, desl: 0, temp: 40, Fx: 0, Fy: 0, freno: 0 }));
  R.a = a; R.b = b;
  // cuerpo sobre los muelles: altura, cabeceo (+ morro arriba) y balanceo (+ apoya a la derecha)
  const S = R.cuerpo = { z: 0, vz: 0, p: 0, vp: 0, r: 0, vr: 0 };
  R.reinicia = () => { R.forEach((q) => Object.assign(q, { w: 0, sus: 0, k: 0, alfa: 0, desl: 0, temp: 40, Fx: 0, Fy: 0, freno: 0 })); Object.assign(S, { z: 0, vz: 0, p: 0, vp: 0, r: 0, vr: 0 }); if (R.fb) { R.fb.fill(0); R.vb.fill(0); R.golpe.fill(0); } };
  const M = () => g.masa + g.tripulacion;
  // ax, ay: aceleraciones del coche; ge: gravedad efectiva (baja al coronar un rasante, sube en los badenes); R.fb, R.vb: altura del firme bajo cada rueda (firme.js); v: velocidad para la carga del alerón
  R.suspension = (h, ax, ay, ge, v) => {
    const s = C.suspension, m = M(), q = 0.6 * v * v, rec = s.recorrido[s.montaje] * 0.5; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, est = m * 9.81 * (e ? a : b) / g.batalla / 2, otra = co[w.i ^ 1]; let f = est + s.muelle[e] * co[w.i] + (ve[w.i] > 0 ? s.compresion : s.extension)[e] * ve[w.i] + s.estabilizadora[e] * (co[w.i] - otra) * 0.5; if (co[w.i] > rec) f += s.tope * (co[w.i] - rec);
      f = Math.max(0, f); w.N = f + q * g.apoyoAero[e] / 2; w.sus = lim(co[w.i], -rec, rec * 1.15); F += f; Mp += f * w.x; Mr -= f * w.z; }
    S.vz += (F / m - ge) * h; S.z += S.vz * h; S.vp += (Mp + m * ax * g.alturaCG) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h; S.vr += (Mr - m * ay * g.alturaCG) / (m * g.inerciaBalanceo) * h; S.r += S.vr * h;
    S.z = lim(S.z, -0.2, 0.2); S.p = lim(S.p, -0.12, 0.12); S.r = lim(S.r, -0.14, 0.14);
  };
  // fuerzas de una rueda; vx, vy: velocidad del suelo en ejes de la rueda. T: par motor, B: par de freno disponible, I: inercia
  R.neumatico = (w, h, vx, vy, T, B, I, sup, moja) => {
    const n = C.neumaticos, t = n.temperatura, r = n.radio, F0 = M() * 9.81 / 4, u = Math.max(Math.abs(vx), 1.6), ter = lim(1 - ((w.temp - t.ideal) / t.ancho) ** 2 * 0.10, t.minimo, 1), car = lim(1 - n.sensibilidadCarga * (w.N / F0 - 1), 0.75, 1.15), Bk = Math.tan(Math.PI / 2 / sup.C), py = Math.tan(sup.picoY * RAD);
    const al = -vy / u, k = lim((w.w * r - vx) / u, -3, 3), muX = sup.muX * (B > 0 && k * vx < 0 ? 1 + (C.frenos.agarre ?? 0.30) * lim(2.6 - Math.abs(k) / sup.picoX, 0, 1) : 1), // al frenar la goma agarra más que al acelerar (Alberto e Iván, 26-12-2026: «frenan poco»); con la rueda bloqueada, no: el freno de mano sigue igual
      s = Math.hypot(k / sup.picoX, al / py) + 1e-6, f = Math.sin(sup.C * Math.atan(Bk * s)) * w.N * car * ter * moja; let Fx = muX * f * (k / sup.picoX) / s; const Fy = sup.muY * f * (al / py) / s;
    // giro de la rueda, implícito para que no vibre
    const dF = muX * (f / s) / sup.picoX * r / u; let wn = (w.w * I + h * (T - Fx * r + dF * r * w.w)) / (I + h * dF * r); if (B > 0) { const fr = B * h / (I + h * dF * r); wn = Math.abs(wn) <= fr ? 0 : wn - Math.sign(wn) * fr; }
    Fx = lim(Fx + dF * (wn - w.w), -muX * w.N * 1.2, muX * w.N * 1.2); w.w = wn; w.k = k; w.alfa = al; w.s = s; w.desl = lim(s - 0.9, 0, 3); w.Fx = Fx; w.Fy = Fy;
    const pot = Math.abs(Fx * (wn * r - vx)) + Math.abs(Fy * vy); w.temp += (pot * t.calienta - (w.temp - t.ambiente) * t.enfria * (1 + Math.abs(vx) * 0.02)) * h; w.temp = lim(w.temp, t.ambiente, 160); return w;
  };
  return R;
}
