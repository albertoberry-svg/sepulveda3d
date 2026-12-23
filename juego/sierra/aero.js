// Aerodinámica: resistencia y carga real del alerón «cola de ballena» sobre el eje trasero.
export function crearAero(C) {
  const A = { carga: 0, arrastre: 0 };
  // beta: ángulo de derrape (rad). De lado el alerón trabaja peor. Deja el apoyo por eje en chasis.apoyoAero (Cz·S)
  A.paso = (v, beta) => { const a = C.aero, k = 1 - a.pierdeDerrapando * Math.min(1, Math.abs(Math.sin(beta)) * 1.6), s = C.chasis.apoyoAero; s[0] = a.apoyoDelantero; s[1] = a.apoyoAleron * k; A.carga = 0.6 * v * v * s[1]; A.arrastre = 0.6 * (a.cxA + a.resistenciaAleron) * v; return A.arrastre; }; // N por (m/s)
  return A;
}
