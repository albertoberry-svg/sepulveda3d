// Suspensión Hydrolastic: caucho firme de recorrido corto y un circuito de líquido que une la rueda delantera con la trasera del mismo lado.
// Cuando sube la delantera, el líquido empuja la trasera: el coche se mantiene plano y apenas balancea.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function montaSuspension(C, R) { // R: ruedas (rally2/ruedas.js)
  const S = R.cuerpo, g = C.chasis;
  R.suspension = (h, ax, ay, ge) => {
    const s = C.suspension, m = g.masa + g.tripulacion, rec = s.recorrido * 0.5; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, est = m * 9.81 * (e ? R.a : R.b) / g.batalla / 2, x = co[w.i], t = x - (rec - s.topeProgresivo);
      let f = est + s.muelle[e] * x + s.liquido * (x + co[w.i ^ 2]) * 0.5 + (ve[w.i] > 0 ? s.compresion : s.extension)[e] * ve[w.i] + s.estabilizadora[e] * (x - co[w.i ^ 1]) * 0.5; if (t > 0) f += s.tope * t * Math.min(1, t / s.topeProgresivo);
      f = Math.max(0, f); w.N = f; w.sus = lim(x, -rec, rec * 1.1); w.uso = lim(0.5 + x / rec * 0.5, 0, 1); F += f; Mp += f * w.x; Mr -= f * w.z; }
    S.vz += (F / m - ge) * h; S.z += S.vz * h; S.vp += (Mp + m * ax * g.alturaCG) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h; S.vr += (Mr - m * ay * g.alturaCG) / (m * g.inerciaBalanceo) * h; S.r += S.vr * h;
    S.z = lim(S.z, -0.15, 0.15); S.p = lim(S.p, -0.12, 0.12); S.r = lim(S.r, -0.14, 0.14);
  };
  return R;
}
