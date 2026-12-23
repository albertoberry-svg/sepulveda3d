// Suspensión de largo recorrido (320 mm): doble horquilla, muelles progresivos, dos amortiguadores por rueda y topes hidráulicos.
// En el aire las ruedas cuelgan 12 cm; al caer quedan 32 cm para absorber el golpe, y los topes hidráulicos frenan los últimos 7.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function montaSuspension(C, R) {
  const S = R.cuerpo, g = C.chasis; R.vuelo = { activo: false, t: 0, altura: 0, ultimo: 0, ultimaAltura: 0, golpe: 0, saltos: 0 };
  const amortigua = (v, e) => { const s = C.suspension, k = v > 0 ? s.compresion : s.extension, a = Math.abs(v), c = s.codo; return Math.sign(v) * s.amortiguadores * (a < c ? k.lenta[e] * a : k.lenta[e] * c + k.rapida[e] * (a - c)); };
  R.suspension = (h, ax, ay, ge) => {
    const s = C.suspension, m = g.masa + g.tripulacion, sub = s.comprime, baj = s.recorrido - s.comprime, z0 = sub - s.tope.zona; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, est = m * 9.81 * (e ? R.a : R.b) / g.batalla / 2, x = co[w.i], t = x - z0; let f = est + s.muelle[e] * x * (x > 0 ? 1 + s.progresion * (x / sub) ** 2 : 1) + amortigua(ve[w.i], e) + s.estabilizadora[e] * (x - co[w.i ^ 1]) * 0.5;
      if (t > 0) { f += s.tope.hidraulico * Math.min(1, t / s.tope.zona) * Math.max(0, ve[w.i]); if (x > sub - 0.015) f += s.tope.goma * (x - sub + 0.015); }
      if (x < -baj) f = 0; f = Math.max(0, f); w.N = f; w.sus = lim(x, -baj, sub); w.uso = lim((x + baj) / s.recorrido, 0, 1); w.vsus = ve[w.i]; w.tope = lim(t / s.tope.zona, 0, 1); F += f; Mp += f * w.x; Mr -= f * w.z; }
    S.vz += (F / m - ge) * h; S.z += S.vz * h; S.vp += (Mp + m * ax * g.alturaCG) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h; S.vr += (Mr - m * ay * g.alturaCG) / (m * g.inerciaBalanceo) * h; S.r += S.vr * h;
    S.z = lim(S.z, -0.215, 0.125); if (S.z === -0.215 && S.vz < 0) S.vz = 0; S.p = lim(S.p, -0.13, 0.13); S.r = lim(S.r, -0.15, 0.15);
  };
  // en vuelo: la carrocería sube sobre sus muelles hasta que las ruedas cuelgan del todo
  R.vuela = (dt, alto) => { const v = R.vuelo; if (!v.activo) Object.assign(v, { activo: true, t: 0, altura: 0 }); v.t += dt; v.altura = Math.max(v.altura, alto || 0); };
  R.aterriza = (imp) => { const v = R.vuelo; v.activo = false; v.ultimo = v.t; v.ultimaAltura = v.altura; v.golpe = imp; v.saltos++; S.vz -= Math.min(3.6, imp * 0.55); S.vp += Math.min(0.45, imp * 0.05); };
  return R;
}
