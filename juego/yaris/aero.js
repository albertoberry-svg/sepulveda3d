// Aerodinámica de alta carga: difusor con efecto suelo, faldones, labio delantero y alerón biplano. Fuerza ∝ v².
export function crearAero(C) {
  const A = { carga: 0, delante: 0, detras: 0, arrastre: 0 }; // N
  // v: m/s · beta: ángulo de derrape (rad) · baja: metros que ha bajado el coche sobre su altura de reposo · altura: la del preajuste (tierra va más alto y el difusor trabaja peor)
  A.paso = (v, beta, baja, altura) => {
    const a = C.aero, q = 0.6 * v * v, k = 1 - a.pierdeDerrapando * Math.min(1, Math.abs(Math.sin(beta)) * 1.6), s = Math.max(0.5, Math.min(1.35, 1 + a.efectoSuelo * (baja - altura))), dif = a.difusor * s, fal = a.faldones * s;
    A.delante = q * k * (a.morro + fal * 0.5 + dif * 0.30); A.detras = q * k * (a.alerones + fal * 0.5 + dif * 0.70); A.carga = A.delante + A.detras; A.arrastre = 0.6 * a.cxA * v; return A.arrastre; // N por (m/s)
  };
  return A;
}
