// Freno de mano hidráulico, común a los cinco coches: bloquea detrás, el eje trasero desliza, el coche rota hacia donde apunta la dirección y al soltar recupera el agarre.
// Lo que hace de más respecto a la física pura (provocar el giro y recogerlo al soltar) es lo que un piloto hace con el peso y el embrague y un mando no puede transmitir.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const AJUSTE = { agarre: 0.62, giro: 2.05, fuerza: 7.5, tope: 6.5, recoge: 8, tira: 0.2 }; // agarre trasero al bloquear · giro buscado (rad/s) · empuje hacia él · límite · freno del trompo al soltar · tracción que queda delante
export function crearFrenoMano(q = {}) { const A = { ...AJUSTE, ...q };
  const H = { p: 0, t: 9, detras: 1, tira: 1, // p: palanca 0..1, t: segundos desde que se soltó
    reinicia() { H.p = 0; H.t = 9; H.detras = H.tira = 1; },
    // devuelve la aceleración de giro que hay que sumar; str: dirección pedida, r: giro actual, beta: ángulo de derrape, v: velocidad
    paso(h, mano, str, r, beta, v) {
      H.p += lim((mano ? 1 : 0) - H.p, -h * 7, h * 14); H.t = mano ? 0 : H.t + h; H.detras = 1 - (1 - A.agarre) * H.p; H.tira = mano ? A.tira : 1; const ab = Math.abs(beta);
      if (mano) { if (Math.abs(str) < 0.08) return 0; const q = Math.sign(str) * Math.abs(str) ** 0.7 * A.giro * lim((v - 1.5) / 6, 0, 1), d = q - r; return d * q > 0 ? lim(d * A.fuerza, -A.tope, A.tope) * H.p : -r * 0.6; }
      if (H.t < 1.1 && ab > 0.2 && r * beta < 0) return -r * A.recoge * lim((ab - 0.2) / 0.35, 0, 1) * (1 - H.t / 1.1) * (str * r > 0.15 ? 0.45 : 1); // si sigue girando a favor, se le deja seguir más
      return 0; } };
  return H; }
