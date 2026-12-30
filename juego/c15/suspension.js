// Suspensión de la C15: McPherson blanda con barra de 17 mm delante y brazos tirados detrás. Es la que hace el balanceo exagerado.
// Se añade al cálculo común (rally2/ruedas.js) lo que en un coche bajo no se nota y aquí manda: el peso de la caja que se vence hacia fuera,
// las vías distintas, los topes progresivos de goma y el tope de estirada, que es el que despega del suelo la rueda trasera interior.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function montaSuspension(C, R) {
  const S = R.cuerpo, g = C.chasis; for (const w of R) w.z = (w.i & 1 ? 1 : -1) * (w.eje ? g.viaTrasera : g.viaDelantera) / 2;
  R.aire = [0, 0, 0, 0]; // m que cada rueda está despegada del suelo
  R.suspension = (h, ax, ay, ge) => {
    const s = C.suspension, m = g.masa + g.tripulacion, nd = g.noSuspendida, ms = m - nd[0] - nd[1], hb = g.centroBalanceo[0] + (g.centroBalanceo[1] - g.centroBalanceo[0]) * R.a / g.batalla, hs = (m * g.alturaCG - (nd[0] + nd[1]) * C.neumaticos.radio) / ms, br = hs - hb; let F = 0, Mp = 0, Mr = 0;
    const co = R.map((w) => -(S.z + S.p * w.x - S.r * w.z) + (R.fb ? R.fb[w.i] : 0)), ve = R.map((w) => -(S.vz + S.vp * w.x - S.vr * w.z) + (R.vb ? R.vb[w.i] : 0));
    for (const w of R) { const e = w.eje, x = co[w.i], v = ve[w.i], pe = nd[e] / 2 * ge, est = m * 9.81 * (e ? R.a : R.b) / g.batalla / 2 - nd[e] / 2 * 9.81, t = x - (s.compresionMax[e] - s.topeProgresivo), u = -x - s.extensionMax[e];
      let f = est + s.muelle[e] * x + (v > 0 ? s.compresion : s.extension)[e] * v + s.estabilizadora[e] * (x - co[w.i ^ 1]) * 0.5;
      if (t > 0) f += s.tope[e] * t * (0.35 + t / s.topeProgresivo) * (v > 0 ? 1 : s.topeDevuelve); if (u > 0) f -= s.retencion * u; // goma de tope y de estirada
      // reparto lateral que no pasa por los muelles: el de las ruedas y el de los centros de balanceo
      const via = 2 * Math.abs(w.z), dir = Math.sign(w.z) * ay * (nd[e] * C.neumaticos.radio + ms * (e ? R.a : R.b) / g.batalla * g.centroBalanceo[e]) / via;
      const N = f + pe - dir; if (N < 0) f = -pe + dir; w.N = Math.max(0, N); R.aire[w.i] = N <= 0 ? Math.max(0, u) : 0;
      w.sus = lim(x, -s.extensionMax[e], s.compresionMax[e]); w.uso = lim((x + s.extensionMax[e]) / (s.extensionMax[e] + s.compresionMax[e]), 0, 1); F += f; Mp += f * w.x; Mr -= f * w.z; }
    S.vz += (F / ms - ge) * h; S.z += S.vz * h; S.vp += (Mp + ms * ax * hs) / (m * g.inerciaCabeceo) * h; S.p += S.vp * h;
    S.vr += (Mr - ms * ay * br * Math.cos(S.r) + ms * ge * br * Math.sin(S.r)) / (m * g.inerciaBalanceo + ms * br * br * 0.35) * h; S.r += S.vr * h; // la caja alta se vence y empuja más
    S.z = lim(S.z, -0.2, 0.2); S.p = lim(S.p, -0.14, 0.14); S.r = lim(S.r, -s.balanceoMax, s.balanceoMax);
  };
  return R;
}
