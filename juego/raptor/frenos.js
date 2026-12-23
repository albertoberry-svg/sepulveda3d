// Frenos del quad, como en uno de competición: dos circuitos independientes.
//   Maneta (mano derecha): los dos discos de las ruedas delanteras. Es la que para el quad: al frenar, el peso se va delante.
//   Pedal (pie derecho): un solo disco sobre el eje trasero rígido, así que las dos ruedas de atrás se bloquean a la vez. Para poco y sirve para cruzarlo a la entrada de la curva.
// Flecha abajo: maneta y un poco de pedal, dosificados para no bloquear. Barra espaciadora: pedal a fondo con el embrague cogido, para que bloquee sin calar el motor.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearFrenos(C) {
  const q = C.frenos, H = { maneta: 0, pedal: 0, bloqueo: 0, t: 9 };
  H.reinicia = () => { H.maneta = H.pedal = H.bloqueo = 0; H.t = 9; };
  // pisa: freno normal 0..1; mano: pedal a fondo; bD y bT: deslizamiento de frenada de cada eje (1 = en el pico de agarre); rueda: 0 gira .. 1 bloqueada
  H.mueve = (h, pisa, mano, bD, bT, rueda) => {
    const m = pisa * (1 - q.ayuda * lim((bD - 0.95) * 2.2, 0, 1)), p = mano ? 1 : pisa * q.pedal.acompana * (1 - q.ayuda * lim((bT - 0.80) * 2.2, 0, 1));
    H.maneta += lim(m - H.maneta, -h / q.maneta.suelta, h / q.maneta.sube); H.pedal += lim(p - H.pedal, -h / q.pedal.suelta, h / q.pedal.sube);
    H.t = mano ? 0 : H.t + h; H.bloqueo += ((mano ? rueda : 0) - H.bloqueo) * Math.min(1, h * 25);
  };
  H.par = (eje) => (eje ? q.pedal.par * H.pedal : q.maneta.par * H.maneta) / 2; // Nm por rueda
  // Con el eje bloqueado la zaga ya desliza sola; esto es lo que añade el piloto con el cuerpo para lanzarla (aceleración de giro, rad/s²) y lo que hace para recogerla al soltar
  H.giro = (h, mano, str, r, beta, v) => { const k = q.cruzar, ab = Math.abs(beta);
    if (mano) { if (Math.abs(str) < 0.08) return -r * 0.5; const w = Math.sign(str) * Math.abs(str) ** 0.7 * k.giro * lim((v - 1.5) / 5, 0, 1) * lim(k.lento / Math.max(v, 1), 0.45, 1), d = w - r; return d * w > 0 ? lim(d * k.fuerza, -k.tope, k.tope) * H.bloqueo : 0; }
    if (H.t < 1.2 && ab > 0.15 && r * beta < 0) return -r * k.recoge * lim((ab - 0.15) / 0.35, 0, 1) * (1 - H.t / 1.2) * (str * r > 0.15 ? 0.40 : 1); return 0; };
  return H;
}
