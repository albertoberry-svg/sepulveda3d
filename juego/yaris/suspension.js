// Suspensión de gran recorrido: muelles, amortiguador de cuatro vías (compresión y extensión, lenta y rápida), estabilizadoras y topes progresivos.
// La carga aerodinámica empuja la carrocería hacia abajo: comprime los muelles y llega a la rueda como peso.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function montaSuspension(C, R, A) { // R: ruedas (rally2/ruedas.js) · A: aerodinámica
  const S = R.cuerpo, g = C.chasis, modo = () => C.modos[C.surfaceMode];
  const amortigua = (v, e) => { const s = C.suspension, k = v > 0 ? s.compresion : s.extension, a = Math.abs(v), c = s.codo; return Math.sign(v) * (a < c ? k.lenta[e] * a : k.lenta[e] * c + k.rapida[e] * (a - c)); };
  R.suspension = (h, ax, ay, ge) => {
    const s = C.suspension, m = g.masa + g.tripulacion, M = modo(), rec = M.recorrido * 0.5; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, est = m * 9.81 * (e ? R.a : R.b) / g.batalla / 2, x = co[w.i], t = x - (rec - s.topeProgresivo); let f = est + M.muelle[e] * x + amortigua(ve[w.i], e) + M.estabilizadora[e] * (x - co[w.i ^ 1]) * 0.5; if (t > 0) f += s.tope * t * Math.min(1, t / s.topeProgresivo);
      f = Math.max(0, f); w.N = f; w.sus = lim(x, -rec, rec); w.uso = lim(0.5 + x / rec * 0.5, 0, 1); w.vsus = ve[w.i]; F += f; Mp += f * w.x; Mr -= f * w.z; }
    F -= A.carga; Mp += A.detras * R.b - A.delante * R.a;
    S.vz += (F / m - ge) * h; S.z += S.vz * h; S.vp += (Mp + m * ax * g.alturaCG) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h; S.vr += (Mr - m * ay * g.alturaCG) / (m * g.inerciaBalanceo) * h; S.r += S.vr * h;
    S.z = lim(S.z, -0.2, 0.2); S.p = lim(S.p, -0.12, 0.12); S.r = lim(S.r, -0.14, 0.14);
  };
  return R;
}
