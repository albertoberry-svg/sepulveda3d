// Dinámica del piloto: mueve su peso (más de la cuarta parte del conjunto) para que el quad no vuelque y para dar tracción.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export function crearPiloto(C) {
  const q = C.piloto, P = { masa: q.masa, lat: 0, lon: 0, pie: 0, cg: C.chasis.alturaCG };
  P.reinicia = () => { P.lat = P.lon = P.pie = 0; P.cg = C.chasis.alturaCG; };
  // ay, ax: aceleraciones (derecha y delante); str: hacia dónde pide girar (se anticipa); suelo: 0 liso .. 1 roto; vuela: en el aire
  P.paso = (h, ax, ay, str, v, suelo, vuela) => { P.masa = q.masa; const k = Math.min(1, h * q.rapidez), lat = vuela ? 0 : lim(ay / 7.0 + str * 0.30 * lim(v / 8, 0, 1), -1, 1) * q.alcance, lon = vuela ? -q.atras * 0.45 : ax > 0 ? lim(ax / 5, 0, 1) * q.delante : lim(ax / 7, -1, 0) * q.atras, pie = vuela ? 1 : lim(suelo + lim((v - 24) / 60, 0, 0.35), 0, 1);
    P.lat += (lat - P.lat) * k; P.lon += (lon - P.lon) * k; P.pie += (pie - P.pie) * Math.min(1, h * 4); P.cg = C.chasis.alturaCG + 0.035 * P.pie - 0.05 * Math.abs(P.lat) / (q.alcance || 1); }; // de pie sube el centro de gravedad; descolgado, baja
  return P;
}
