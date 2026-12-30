// Contorno de choque de cada vehículo, medido en su maqueta (Alberto, 23-12-2026: «nos chocamos antes de llegar a la pared»).
// Antes todos chocaban con el mismo: dos círculos de 1,25 m que sumaban 4,7 × 2,5 m, así que el quad se paraba a más de un metro de la pared.
export const REDONDEO = 0.16; // las esquinas, un poco redondeadas: así no se engancha en las juntas entre paredes
// [atrás, delante, medio ancho] en metros desde el centro; sin espejos
const CAJAS = { raptor: [-0.96, 0.95, 0.63], kart: [-0.82, 1.00, 0.70], utilitario: [-2.04, 2.08, 0.92], sierra: [-2.35, 2.21, 0.90], yaris: [-2.17, 2.20, 0.94], mini: [-1.81, 1.43, 0.77], c15: [-2.28, 1.72, 0.80], raid: [-2.34, 2.18, 0.91] };
export const cajaDe = (id) => CAJAS[id] || [-2.1, 2.1, 0.92];

const S = { nx: 0, nz: 0, d: 0 };
// ¿toca el segmento a-b la caja puesta en (x, z) con rumbo (c, s)? Devuelve hacia dónde y cuánto hay que apartarla; null si no la toca.
// (x0, z0): dónde estaba antes de moverse; dice de qué lado de la pared venía, para no cruzarla nunca
export function toca(caja, x, z, c, s, x0, z0, ax, az, bx, bz) {
  const r = REDONDEO, u0 = caja[0] + r, u1 = caja[1] - r, w = caja[2] - r, A = (ax - x) * c + (az - z) * s, B = -(ax - x) * s + (az - z) * c, C = (bx - x) * c + (bz - z) * s, D = -(bx - x) * s + (bz - z) * c;
  if (Math.max(A, C) < u0 - r || Math.min(A, C) > u1 + r || Math.max(B, D) < -w - r || Math.min(B, D) > w + r) return null;
  const ex = C - A, ez = D - B, l2 = ex * ex + ez * ez || 1e-9;
  let t0 = 0, t1 = 1, corta = true; // ¿atraviesa la caja interior?
  for (const [p, d, lo, hi] of [[A, ex, u0, u1], [B, ez, -w, w]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) corta = false; continue; } let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } if (t0 > t1) corta = false;
  let nu, nv, d;
  if (corta) { // muy metida: sale por el lado de la pared del que venía
    const l = Math.sqrt(l2); nu = -ez / l; nv = ex / l; const gx = nu * c - nv * s, gz = nu * s + nv * c; if ((x0 - ax) * gx + (z0 - az) * gz < 0) { nu = -nu; nv = -nv; }
    const cara = A * nu + B * nv, min = Math.min(u0 * nu, u1 * nu) - w * Math.abs(nv); d = cara - min + r; // lo que sobra la caja al otro lado
    const libre = Math.min(u1 - Math.min(A, C), Math.max(A, C) - u0, w - Math.min(B, D), Math.max(B, D) + w) + r; // la punta de una pared: basta con rodearla
    if (libre < 0.3 && libre < d) { const k = [[u1 - Math.min(A, C), -1, 0], [Math.max(A, C) - u0, 1, 0], [w - Math.min(B, D), 0, -1], [Math.max(B, D) + w, 0, 1]].sort((p, q) => p[0] - q[0])[0]; nu = k[1]; nv = k[2]; d = k[0] + r; }
  } else { // el punto más cercano entre la pared y la caja interior
    let m = 1e9, qx = 0, qz = 0; const mira = (px, pz, sx, sz) => { const e = Math.hypot(px - sx, pz - sz); if (e < m) { m = e; qx = px - sx; qz = pz - sz; } };
    mira(Math.max(u0, Math.min(u1, A)), Math.max(-w, Math.min(w, B)), A, B); mira(Math.max(u0, Math.min(u1, C)), Math.max(-w, Math.min(w, D)), C, D);
    for (let i = 0; i < 4; i++) { const px = i & 1 ? u1 : u0, pz = i & 2 ? w : -w, t = ((px - A) * ex + (pz - B) * ez) / l2; if (t > 0 && t < 1) mira(px, pz, A + ex * t, B + ez * t); }
    if (m >= r || m < 1e-6) return null; nu = qx / m; nv = qz / m; d = r - m;
  }
  if (d <= 0) return null; S.nx = nu * c - nv * s; S.nz = nu * s + nv * c; S.d = d; return S;
}

// Mueve la caja de (x0, z0) a su sitio a pasos de menos de 15 cm, apartándola de cada pared que toca. `golpe(seg, nx, nz)` decide: 'pasa' la salta.
const L = [], P = { x: 0, z: 0 };
export function mueve(caja, x0, z0, x, z, th, cerca, golpe) {
  const c = Math.cos(th), s = Math.sin(th), al = Math.max(-caja[0], caja[1]) + caja[2] + Math.hypot(x - x0, z - z0); L.length = 0;
  for (const g of cerca) { const ex = g[2] - g[0], ez = g[3] - g[1], t = Math.max(0, Math.min(1, ((x - g[0]) * ex + (z - g[1]) * ez) / (ex * ex + ez * ez || 1))), dx = g[0] + ex * t - x, dz = g[1] + ez * t - z; if (dx * dx + dz * dz < al * al && !L.includes(g)) L.push(g); }
  P.x = x; P.z = z; if (!L.length) return P;
  let mx = x - x0, mz = z - z0; const n = Math.min(24, Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.14))); mx /= n; mz /= n; let px = x0, pz = z0;
  for (let i = 0; i < n; i++) { const ax = px, az = pz; px += mx; pz += mz;
    for (let it = 0; it < 3; it++) { let algo = false; for (let q = 0; q < L.length; q++) { const g = L[q], t = toca(caja, px, pz, c, s, ax, az, g[0], g[1], g[2], g[3]); if (!t || t.d < 1e-4) continue; const { nx, nz, d } = t; if (golpe(g, nx, nz) === 'pasa') { L.splice(q--, 1); continue; } px += nx * d; pz += nz * d; const m = mx * nx + mz * nz; if (m < 0) { mx -= m * nx; mz -= m * nz; } algo = true; } if (!algo) break; } }
  P.x = px; P.z = pz; return P;
}
