// Suspensión del quad: trapecios independientes delante (270 mm) y basculante con eje rígido y bieletas progresivas detrás (285 mm).
// El peso del piloto entra aquí: P.lat (m a la derecha) y P.lon (m hacia delante) reparten la carga entre las ruedas.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function montaSuspension(C, R, P) {
  const S = R.cuerpo, g = C.chasis; R.vuelo = { activo: false, t: 0, altura: 0, ultimo: 0, ultimaAltura: 0, golpe: 0, saltos: 0 }; R.dosRuedas = 0;
  R.forEach((w) => { w.z = (w.i & 1 ? 1 : -1) * (w.eje ? 0.483 : 0.541); });
  const amortigua = (v, e) => { const s = C.suspension, k = v > 0 ? s.compresion : s.extension, a = Math.abs(v), c = s.codo; return Math.sign(v) * (a < c ? k.lenta[e] * a : k.lenta[e] * c + k.rapida[e] * (a - c)); };
  R.suspension = (h, ax, ay, ge) => {
    const s = C.suspension, m = g.masa + g.tripulacion, zM = s.comprime[0] + 0.01; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, sub = s.comprime[e], baj = s.recorrido[e] - sub, est = m * 9.81 * (e ? R.a : R.b) / g.batalla / 2, x = co[w.i], ot = w.i ^ 1, xx = e ? (x + co[ot]) / 2 : x, vv = e ? (ve[w.i] + ve[ot]) / 2 : ve[w.i], t = xx - (sub - s.tope.zona); // detrás, un solo amortiguador para las dos ruedas
      let f = est + s.muelle[e] * xx * (xx > 0 ? 1 + s.progresion[e] * (xx / sub) ** 2 : 1) + amortigua(vv, e) + s.estabilizadora[e] * (x - co[ot]) * 0.5 + (e ? 420 * (ve[w.i] - ve[ot]) * 0.5 : 0);
      if (t > 0) { f += s.tope.hidraulico * Math.min(1, t / s.tope.zona) * Math.max(0, vv); if (xx > sub - 0.012) f += s.tope.goma * (xx - sub + 0.012); }
      if (xx < -baj) f = 0; f = Math.max(0, f); w.N = f; w.sus = lim(xx, -baj, sub); w.uso = lim((xx + baj) / s.recorrido[e], 0, 1); w.vsus = vv; w.tope = lim(t / s.tope.zona, 0, 1); F += f; Mp += f * w.x; Mr -= f * w.z; }
    const mp = P.masa * 9.81; S.vz += (F / m - ge) * h; S.z += S.vz * h; S.vp += (Mp + m * ax * P.cg - mp * P.lon) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h; S.vr += (Mr - m * ay * P.cg + mp * P.lat) / (m * g.inerciaBalanceo) * h; S.vr *= 1 - 1.5 * h; S.r += S.vr * h;
    S.z = lim(S.z, -zM, 0.115); if (S.z === -zM && S.vz < 0) S.vz = 0; const p0 = S.p, r0 = S.r; S.p = lim(S.p, -0.20, 0.24); S.r = lim(S.r, -0.30, 0.30); if (S.p !== p0) S.vp = 0; if (S.r !== r0) S.vr = 0;
    const iz = R[0].N + R[2].N, de = R[1].N + R[3].N; R.dosRuedas += ((Math.min(iz, de) < 25 && F > 500 ? 1 : 0) - R.dosRuedas) * Math.min(1, h * 12); // va sobre dos ruedas
  };
  R.vuela = (dt, alto) => { const v = R.vuelo; if (!v.activo) Object.assign(v, { activo: true, t: 0, altura: 0 }); v.t += dt; v.altura = Math.max(v.altura, alto || 0); };
  R.aterriza = (imp) => { const v = R.vuelo; v.activo = false; v.ultimo = v.t; v.ultimaAltura = v.altura; v.golpe = imp; v.saltos++; S.vz -= Math.min(3.2, imp * 0.5); S.vp += Math.min(0.5, imp * 0.05); };
  return R;
}
