// Frenada con el pie izquierdo: gas a fondo y freno a la vez. El motor vence al freno delantero y el coche sigue tirando;
// el eje trasero, casi sin peso, solo frena: gasta su agarre en frenar, le queda poco para aguantar de lado y la zaga redondea la curva.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
export function crearFrenada(C) {
  const P = { activa: false, k: 0 }; // k: 0-1, entrada progresiva
  P.reinicia = () => { P.activa = false; P.k = 0; };
  P.mira = (thr, brk, vf) => { const p = C.frenadaPieIzquierdo; P.activa = !!(p.activo && thr && brk && vf > p.velMin * (P.activa ? 0.6 : 1)); return P.activa; };
  // devuelve la fuerza del pedal y el reparto delantero que tocan en este instante
  P.paso = (h, beta) => { const p = C.frenadaPieIzquierdo; P.k += ((P.activa ? 1 : 0) - P.k) * Math.min(1, h * 16); const afloja = lim((Math.abs(beta) / RAD - p.angulo * 0.55) / (p.angulo * 0.45), 0, 1); return { pedal: p.pedal * (1 - 0.9 * afloja), reparto: C.frenos.reparto + (p.reparto - C.frenos.reparto) * P.k, giro: p.giro * P.k * (1 - afloja) }; };
  return P;
}
