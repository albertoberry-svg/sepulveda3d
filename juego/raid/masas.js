// Combustible: 400 litros detrás de los asientos. Llenos pesan 300 kg; al vaciarse el coche pierde peso, el reparto se va hacia delante y sube un poco el centro de gravedad.
export function crearMasas(C, R) {
  const g = C.chasis, q = C.combustible, F = { porc: 0, kg: 0, litros: 0 };
  const lleno = q.litros * q.densidad, seco = g.masaLlena - lleno, b0 = g.batalla * g.repartoDelantero, h0 = g.alturaCG, k0 = g.inerciaGiro, r0 = g.repartoDelantero;
  F.calcula = () => { F.kg = lleno * F.porc / 100; F.litros = q.litros * F.porc / 100; const M = g.masaLlena + g.tripulacion, falta = lleno - F.kg, m = M - falta, dx = falta * q.detras / m; // el centro de gravedad avanza dx al faltar combustible detrás
    g.masa = seco + F.kg; R.b = b0 + dx; R.a = g.batalla - R.b; g.repartoDelantero = R.b / g.batalla; g.alturaCG = (M * h0 - falta * q.altura) / m; g.inerciaGiro = (M * k0 - falta * q.detras ** 2) / m - dx * dx; for (const w of R) w.x = w.eje ? -R.b : R.a; };
  F.pon = (p) => { F.porc = Math.max(0, Math.min(100, +p || 0)); C.fuelLoadPercent = F.porc; F.calcula(); return F.porc; };
  F.gasta = (h, kW) => { if (F.porc > 0 && kW > 0) F.porc = Math.max(0, F.porc - kW * q.consumo * h / 1000 / lleno * 100); };
  F.reparto0 = r0; F.pon(C.fuelLoadPercent); return F;
}
