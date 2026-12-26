// Choques entre coches (Alberto, 26-12-2026). Cada jugador calcula solo lo que le pasa al suyo, así que lo que ve y lo que siente siempre coincide, aunque la conexión vaya con retraso.
const T = { nx: 0, nz: 0, d: 0, px: 0, pz: 0 };
// a y b: { x, z, th, caja: [atrás, delante, medio ancho] }. Devuelve hacia dónde hay que apartar a «a», cuánto y en qué punto se tocan; null si no se tocan
export function cruce(a, b) {
  const ca = Math.cos(a.th), sa = Math.sin(a.th), cb = Math.cos(b.th), sb = Math.sin(b.th), E = (o, c, s) => { const m = (o.caja[0] + o.caja[1]) / 2; return { x: o.x + c * m, z: o.z + s * m, l: (o.caja[1] - o.caja[0]) / 2, w: o.caja[2], c, s }; }, A = E(a, ca, sa), B = E(b, cb, sb), dx = A.x - B.x, dz = A.z - B.z;
  if (dx * dx + dz * dz > (A.l + A.w + B.l + B.w) ** 2) return null; let m = 1e9, nx = 0, nz = 0;
  for (const [ux, uz] of [[ca, sa], [-sa, ca], [cb, sb], [-sb, cb]]) { const ra = A.l * Math.abs(A.c * ux + A.s * uz) + A.w * Math.abs(-A.s * ux + A.c * uz), rb = B.l * Math.abs(B.c * ux + B.s * uz) + B.w * Math.abs(-B.s * ux + B.c * uz), p = dx * ux + dz * uz, e = ra + rb - Math.abs(p); if (e <= 0) return null; if (e < m) { m = e; const g = p < 0 ? -1 : 1; nx = ux * g; nz = uz * g; } }
  let n = 0, px = 0, pz = 0; for (const [P, Q] of [[A, B], [B, A]]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = P.x + P.c * P.l * i - P.s * P.w * j, z = P.z + P.s * P.l * i + P.c * P.w * j, u = (x - Q.x) * Q.c + (z - Q.z) * Q.s, v = -(x - Q.x) * Q.s + (z - Q.z) * Q.c; if (Math.abs(u) <= Q.l + 0.05 && Math.abs(v) <= Q.w + 0.05) { px += x; pz += z; n++; } }
  T.nx = nx; T.nz = nz; T.d = m; T.px = n ? px / n : (A.x + B.x) / 2; T.pz = n ? pz / n : (A.z + B.z) / 2; return T;
}
// mueve y frena a «yo» ({ x, z, vx, vz, th }, física con giro r); r: el rival. Devuelve { v, lx, lz, nx, nz } con la fuerza del golpe y el punto en el coche, o null
export function choca(yo, caja, FIS, r, cajaR, ahora) {
  const quieto = r.box > 0, k = cruce({ x: yo.x, z: yo.z, th: yo.th, caja }, { x: r.x, z: r.z, th: r.th, caja: cajaR }); if (!k) return null; const { nx, nz, px, pz } = k, d = Math.min(0.5, k.d), q = quieto ? 1 : 0.5; yo.x += nx * d * q; yo.z += nz * d * q; if (!quieto) { r.x -= nx * d * 0.5; r.z -= nz * d * 0.5; }
  const vr = (yo.vx - r.vx) * nx + (yo.vz - r.vz) * nz, rx = px - yo.x, rz = pz - yo.z, c = Math.cos(yo.th), s = Math.sin(yo.th), otra = ahora - (r.tToque || -1e9) < 260; if (vr >= 0) return { v: 0, nx, nz, lx: rx * c + rz * s, lz: -rx * s + rz * c };
  const j = -vr * (otra ? 0.15 : (quieto ? 1.15 : 0.60)); yo.vx += j * nx; yo.vz += j * nz; if (!quieto && !otra) { r.vx -= j * nx; r.vz -= j * nz; } if (FIS && !otra) FIS.r = Math.max(-2.6, Math.min(2.6, (FIS.r || 0) + Math.max(-1.5, Math.min(1.5, (rx * nz - rz * nx) * j / 2.6)))); // un toque en una esquina hace girar el coche; el retraso de la red no lo repite
  if (otra) return { v: 0, nx, nz, lx: 0, lz: 0 }; r.tToque = ahora; return { v: -vr, nx, nz, lx: rx * c + rz * s, lz: -rx * s + rz * c };
}
