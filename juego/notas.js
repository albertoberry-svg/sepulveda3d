// Notas de ritmo (cartelas y copiloto). El trazado sale del callejero y tiene «espolones»: la línea se mete unos metros por una calle lateral y vuelve por el mismo sitio
// (tras la horquilla de la pantalla y en el cruce del 523). Nadie conduce por ahí, así que aquí se descartan: ni curvas fantasma ni metros de más (Alberto, 25-12-2026).
export function crearNotas(CIR, NC, otro = false) { // otro: el sentido contrario
  const at = (i) => { const k = ((i % NC) + NC) % NC; return [CIR[k * 2], CIR[k * 2 + 1]]; }, dis = (i, j) => { const a = at(i), b = at(j); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  // espolón de i a j: los extremos se tocan y la vuelta pisa la ida
  const pisa = (i, j) => { const m = (i + j) / 2; for (let k = i + 1; k < m; k++) { let d = 1e9; for (let q = Math.ceil(m); q <= j; q++) d = Math.min(d, dis(k, q)); if (d > 4.5) return false; } return true; };
  const espolones = [], dentro = new Int16Array(NC).fill(-1), P = [], S = new Float64Array(NC); let L = 0;
  for (let i = 0; i < NC; i++) { P.push(i); S[i] = L; let j = 0; for (let q = Math.min(NC - 1, i + 45); q >= i + 5; q--) if (dis(i, q) < 4.2 && pisa(i, q)) { j = q; break; }
    if (j) { espolones.push([i, j]); for (let k = i + 1; k < j; k++) { S[k] = L; dentro[k] = j; } L += dis(i, j); i = j - 1; } else L += dis(i, i + 1); }
  // giro en unos 40 m, ya sin espolones
  const M = P.length, p = (q) => at(P[((q % M) + M) % M]), rumbo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), dif = (a) => a - Math.round(a / 6.283185) * 6.283185, G = [];
  for (let q = 0; q < M; q++) G.push(dif(rumbo(p(q), p(q + 5)) - rumbo(p(q - 5), p(q)))); // la misma medida de siempre (extras.js), para no cambiar la dificultad de las demás
  // horquilla de verdad: media vuelta en menos de 50 m, aunque el punto más cerrado no llegue al máximo (la de la pantalla salía como «derecha 3»)
  const T = Array.from({ length: M }, (_, q) => dif(rumbo(p(q), p(q + 1)) - rumbo(p(q - 1), p(q)))), total = (q) => { let m = 0; for (let c = q - 3; c <= q + 3; c++) { let s = 0; for (let k = -6; k < 6; k++) s += T[(c + k + M) % M]; m = Math.max(m, Math.abs(s)); } return m; };
  const notas = [];
  for (let q = 0; q < M; q++) { const a = Math.abs(G[q]); if (a < 0.55) continue; let mx = true; for (let k = -8; k <= 8 && mx; k++) { const b = Math.abs(G[(q + k + M) % M]); if (b > a || (b === a && k < 0)) mx = false; } if (!mx) continue; const t = total(q);
    notas.push({ i: P[q], dir: Math.sign(G[q]), ang: a, giro: t, sev: a >= 2.0 || (a >= 1.2 && t >= 2.7) ? 1 : a >= 1.6 ? 2 : a >= 1.25 ? 3 : a >= 0.95 ? 4 : a >= 0.75 ? 5 : 6 }); }
  // En el sentido contrario el copiloto se quedaba corto: cantaba «izquierda seis» una curva de 30 m de radio al final de la recta de meta, y Alberto se la comía (26-12-2026).
  // Ahí la nota también mira el radio de verdad: menos de 18 m, un tres como mucho; menos de 34, un cuatro. Las del sentido de siempre no se tocan.
  if (otro) {
    const radio = (n) => { let m = 1e9; for (let k = n.i - 5; k <= n.i + 5; k++) { const a = at(k - 2), b = at(k), c = at(k + 2), s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (s * n.dir > 0) m = Math.min(m, dis(k - 2, k) * dis(k, k + 2) * dis(k - 2, k + 2) / 2 / Math.abs(s)); } return m; };
    for (const n of notas) if (n.giro >= 0.95) { const r = radio(n); n.sev = Math.min(n.sev, r < 18 ? 3 : r < 34 ? 4 : 6); }
    const j = notas.findIndex((n) => n.i > 50), a = notas[j - 1]; if (NC === 891 && a && a.i > 40 && notas[j].i > 62) notas.splice(j, 0, { i: 55, dir: 1, ang: 0.6, giro: 0.8, sev: 5 }); // la derecha que va pegada a esa izquierda, que tampoco se cantaba
  }
  return { notas, espolones, largo: L, dentro, falta: (de, a) => { const d = S[a] - S[de]; return d < 0 ? d + L : d; }, // metros de verdad que quedan hasta el punto a
    sale: (i) => (dentro[i] >= 0 ? dentro[i] : i) };
}
