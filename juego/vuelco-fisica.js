// Física de los accidentes: el coche deja de ser un coche que rueda y pasa a ser un sólido que cae, vuelca, rebota y se arrastra por el terreno de verdad.
// Se calcula por adelantado (el motor avisa de lo que va a pasar): así solo hay accidente si de verdad vuelca, y las cámaras saben dónde colocarse.
// Ejes del coche: x hacia delante, y hacia arriba, z a la derecha. Todo por unidad de masa.
const H = 1 / 240, REG = 4, G = 9.81; // paso de cálculo; se guarda una muestra de cada REG (60 por segundo)
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);

// contorno de cada vehículo, medido sobre su modelo: [x, y, medio ancho, tipo]. Tipos: c chapa, v cristal o montante, b bajos, m mecánica saliente
const FORMA = {
  utilitario: { h: 0.52, k: [0.36, 1.30, 1.08], P: [[-1.76, 1.50, 0.62, 'c'], [-0.85, 1.44, 0.58, 'c'], [0.14, 1.36, 0.60, 'v'], [1.02, 0.94, 0.72, 'v'], [1.62, 0.80, 0.76, 'c'], [1.95, 0.60, 0.70, 'c'], [2.06, 0.26, 0.45, 'c'], [1.76, 0.24, 0.86, 'c'], [-1.88, 0.55, 0.80, 'c'], [-1.98, 0.30, 0.45, 'c'], [-1.78, 0.98, 0.70, 'c'], [0.55, 0.86, 0.88, 'c'], [-0.60, 0.88, 0.88, 'c'], [0.90, 0.12, 0.84, 'b'], [-0.95, 0.12, 0.84, 'b']], caja: [-2.0, 2.05, 0.12, 1.42, 0.88] },
  sierra: { h: 0.53, k: [0.37, 1.55, 1.25], P: [[-2.10, 1.34, 0.60, 'c'], [-0.90, 1.40, 0.56, 'c'], [0.14, 1.37, 0.58, 'v'], [1.05, 0.92, 0.70, 'v'], [1.86, 0.79, 0.70, 'c'], [2.17, 0.60, 0.50, 'c'], [2.12, 0.24, 0.66, 'c'], [-2.14, 0.80, 0.76, 'c'], [-2.24, 0.50, 0.70, 'c'], [-2.20, 0.26, 0.60, 'c'], [0.55, 0.86, 0.86, 'c'], [-0.70, 0.88, 0.85, 'c'], [0.89, 0.10, 0.82, 'b'], [-0.95, 0.10, 0.82, 'b']], caja: [-2.2, 2.15, 0.10, 1.40, 0.86] },
  yaris: { h: 0.51, k: [0.35, 1.24, 1.05], P: [[-2.05, 1.58, 0.68, 'c'], [-0.85, 1.44, 0.56, 'c'], [0.14, 1.37, 0.59, 'v'], [1.02, 0.94, 0.72, 'v'], [1.84, 0.76, 0.80, 'c'], [2.03, 0.62, 0.66, 'c'], [2.15, 0.22, 0.60, 'c'], [1.86, 0.40, 0.95, 'c'], [-2.02, 0.60, 0.88, 'c'], [-2.12, 0.26, 0.60, 'c'], [-1.90, 1.00, 0.74, 'c'], [0.55, 0.86, 0.88, 'c'], [-0.60, 0.88, 0.90, 'c'], [0.94, 0.12, 0.86, 'b'], [-0.95, 0.12, 0.86, 'b']], caja: [-2.1, 2.12, 0.12, 1.42, 0.90] },
  c15: { h: 0.68, k: [0.33, 1.55, 1.35], P: [[-2.10, 1.76, 0.60, 'c'], [-1.35, 1.80, 0.60, 'c'], [-0.62, 1.78, 0.58, 'c'], [0.08, 1.36, 0.56, 'v'], [0.60, 0.97, 0.66, 'v'], [1.30, 0.86, 0.66, 'c'], [1.62, 0.66, 0.60, 'c'], [1.70, 0.34, 0.66, 'c'], [-2.20, 1.00, 0.70, 'c'], [-2.24, 0.40, 0.70, 'c'], [0.45, 0.80, 0.78, 'c'], [-1.20, 0.90, 0.78, 'c'], [0.80, 0.18, 0.68, 'b'], [-1.30, 0.20, 0.68, 'b']], caja: [-2.2, 1.70, 0.18, 1.78, 0.77] },
  mini: { h: 0.45, k: [0.27, 0.86, 0.72], P: [[-1.34, 1.30, 0.48, 'c'], [-1.30, 1.60, 0.36, 'c'], [-0.50, 1.33, 0.52, 'c'], [0.10, 1.30, 0.52, 'v'], [0.55, 0.88, 0.60, 'v'], [1.06, 0.74, 0.62, 'c'], [1.36, 0.60, 0.42, 'c'], [1.30, 0.26, 0.58, 'c'], [-1.70, 0.58, 0.54, 'c'], [-1.76, 0.32, 0.50, 'c'], [0.25, 0.78, 0.71, 'c'], [-0.75, 0.80, 0.70, 'c'], [0.46, 0.12, 0.70, 'b'], [-0.80, 0.12, 0.70, 'b']], caja: [-1.72, 1.36, 0.10, 1.32, 0.70] },
  raid: { h: 0.62, k: [0.40, 1.40, 1.38], P: [[-1.90, 1.64, 0.62, 'c'], [-0.80, 1.52, 0.60, 'c'], [0.14, 1.44, 0.60, 'v'], [1.05, 1.00, 0.74, 'v'], [1.79, 0.86, 0.70, 'c'], [2.12, 0.74, 0.50, 'c'], [2.02, 0.30, 0.60, 'c'], [1.80, 0.40, 0.90, 'c'], [-2.07, 0.66, 0.86, 'c'], [-2.20, 0.44, 0.76, 'c'], [-1.95, 1.06, 0.80, 'c'], [0.55, 0.92, 0.89, 'c'], [-0.70, 0.95, 0.88, 'c'], [0.78, 0.16, 0.86, 'b'], [-1.00, 0.16, 0.86, 'b']], caja: [-2.15, 2.10, 0.16, 1.50, 0.88] },
  kart: { h: 0.33, k: [0.16, 0.42, 0.34], P: [[-0.72, 0.34, 0.60, 'c'], [-0.40, 0.52, 0.18, 'm'], [0.12, 0.60, 0.15, 'm'], [0.42, 0.50, 0.16, 'c'], [0.90, 0.26, 0.50, 'c'], [0.98, 0.10, 0.45, 'c'], [0.05, 0.24, 0.68, 'c'], [0.40, 0.03, 0.34, 'b'], [-0.45, 0.03, 0.34, 'b']], caja: [-0.75, 0.95, 0.03, 0.58, 0.68] }, // sin el piloto, que sale despedido
  raptor: { h: 0.56, k: [0.17, 0.34, 0.27], P: [[-0.90, 0.92, 0.36, 'c'], [-0.30, 0.86, 0.26, 'm'], [0.27, 1.06, 0.42, 'm'], [0.55, 1.10, 0.10, 'm'], [0.86, 0.76, 0.38, 'c'], [0.93, 0.62, 0.20, 'c'], [0.05, 0.36, 0.50, 'm'], [0.62, 0.20, 0.30, 'b'], [-0.60, 0.22, 0.20, 'b']], caja: [-0.9, 0.9, 0.2, 0.95, 0.42] },
};
// tipo → rebote y rozamiento contra tierra y contra asfalto o piedra
const TIPO = { c: [0.20, 0.62, 0.38], v: [0.14, 0.58, 0.42], b: [0.14, 0.55, 0.36], m: [0.24, 0.66, 0.42], r: [0.34, 0.85, 0.80] };

export function crearFisica({ ground, firme, muros, arboles, rocas }) {
  // coche: { id, ruedas: [[x, y, z, radio, ancho]] } · ini: { p, q, v, w } del origen del coche (el suelo entre las ruedas)
  function lanza(coche, ini) {
    const F = FORMA[coche.id] || FORMA.utilitario, h = F.h, L = [], W0 = coche.ruedas;
    for (const [x, y, z, t] of F.P) for (const s of [1, -1]) L.push({ l: [x, y - h, z * s], t, T: TIPO[t], rueda: false });
    for (const [x, y, z, r, an] of W0) for (const [dx, dy] of [[0, -r], [r * 0.75, -r * 0.66], [-r * 0.75, -r * 0.66], [r, 0], [-r, 0], [0, r]]) L.push({ l: [x + dx, y + dy - h, z + Math.sign(z) * an], t: 'r', T: TIPO.r, rueda: true, baja: dy < 0 });
    const n = L.length, K = F.k, [bx0, bx1, by0, by1, bz] = F.caja, R3 = Math.max(...L.map((q) => Math.hypot(...q.l)));
    const q = ini.q.slice(), R = new Float64Array(9), I = new Float64Array(9), p = [0, 0, 0], v = ini.v.slice(), w = ini.w.slice(), rw = L.map(() => [0, 0, 0]);
    const mat = () => { const [x, y, z, s] = q; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * s); R[2] = 2 * (x * z + y * s); R[3] = 2 * (x * y + z * s); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * s); R[6] = 2 * (x * z - y * s); R[7] = 2 * (y * z + x * s); R[8] = 1 - 2 * (x * x + y * y);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let a = 0; for (let k = 0; k < 3; k++) a += R[i * 3 + k] * R[j * 3 + k] / K[k]; I[i * 3 + j] = a; } };
    mat(); for (let i = 0; i < 3; i++) p[i] = ini.p[i] + R[i * 3 + 1] * h; { const r = [R[1] * h, R[4] * h, R[7] * h]; v[0] += w[1] * r[2] - w[2] * r[1]; v[1] += w[2] * r[0] - w[0] * r[2]; v[2] += w[0] * r[1] - w[1] * r[0]; }
    const S = { t: 0, n: 0, fin: false, P: [], Q: [], V: [], E: [], C: [], vueltas: 0, vuelta: 0, tumba: 1, bajada: 0, dt: H * REG }, y0 = p[1]; let quieto = 0, ang = 0, cel = null, cerca = [], evT = new Map(), nn = 0;
    // un contacto: punto r (respecto al centro), normal n, hondura d
    const con = []; let nc = 0; const mete = (rx, ry, rz, nx, ny, nz, d, T, i, suelo) => { let c = con[nc]; if (!c) c = con[nc] = {}; nc++; c.rx = rx; c.ry = ry; c.rz = rz; c.nx = nx; c.ny = ny; c.nz = nz; c.d = d; c.T = T; c.i = i; c.suelo = suelo; c.jn = 0; c.jt = 0; c.ju = 0; };
    const ef = (rx, ry, rz, nx, ny, nz) => { const a = ry * nz - rz * ny, b = rz * nx - rx * nz, c = rx * ny - ry * nx; return 1 + a * (I[0] * a + I[1] * b + I[2] * c) + b * (I[3] * a + I[4] * b + I[5] * c) + c * (I[6] * a + I[7] * b + I[8] * c); };
    const imp = (rx, ry, rz, jx, jy, jz) => { v[0] += jx; v[1] += jy; v[2] += jz; const a = ry * jz - rz * jy, b = rz * jx - rx * jz, c = rx * jy - ry * jx; w[0] += I[0] * a + I[1] * b + I[2] * c; w[1] += I[3] * a + I[4] * b + I[5] * c; w[2] += I[6] * a + I[7] * b + I[8] * c; };
    const contactos = () => {
      nc = 0; const ck = Math.round(p[0] / 4) * 5003 + Math.round(p[2] / 4); if (ck !== cel) { cel = ck; cerca = muros(p[0], p[2], 9); }
      const M = cerca.length ? cerca.filter((s) => { const ex = s[2] - s[0], ez = s[3] - s[1], t = cl(((p[0] - s[0]) * ex + (p[2] - s[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); return Math.hypot(p[0] - s[0] - ex * t, p[2] - s[1] - ez * t) < R3 + 0.3; }) : cerca;
      for (let i = 0; i < n; i++) {
        const a = L[i].l, rx = R[0] * a[0] + R[1] * a[1] + R[2] * a[2], ry = R[3] * a[0] + R[4] * a[1] + R[5] * a[2], rz = R[6] * a[0] + R[7] * a[1] + R[8] * a[2], x = p[0] + rx, y = p[1] + ry, z = p[2] + rz, o = rw[i]; o[0] = rx; o[1] = ry; o[2] = rz; let pared = false;
        for (const s of M) { // el muro se interpone entre el centro del coche y este punto
          if (s[4] !== undefined && (y > s[4] || p[1] > s[4] + 0.75)) continue; const ex = s[2] - s[0], ez = s[3] - s[1], D = rx * ez - rz * ex; if (Math.abs(D) < 1e-9) continue; const px = s[0] - p[0], pz = s[1] - p[2], t = (px * ez - pz * ex) / D, u = (px * rz - pz * rx) / D; if (t <= 0 || t >= 1 || u < 0 || u > 1) continue;
          const l = Math.hypot(ex, ez) || 1; let nx = -ez / l, nz = ex / l; if (nx * rx + nz * rz > 0) { nx = -nx; nz = -nz; } mete(rx, ry, rz, nx, 0, nz, Math.min(0.4, (1 - t) * -(nx * rx + nz * rz)), L[i].T, i, false); pared = true; break; }
        if (pared) continue;
        const g = ground(x, z) + 0.07; if (y < g) { const d = g - y, e = 0.35; let nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e), ny = 2 * e; const l0 = Math.hypot(nx, nz);
          if (d > 0.55 && l0 > 1.2) { nx /= l0; nz /= l0; mete(rx, ry, rz, nx, 0, nz, 0.10, L[i].T, i, false); continue; } // el canto de un escalón (muro de contención): empuja hacia fuera, no hacia arriba
          if (l0 > 1.4) { nx *= 1.4 / l0; nz *= 1.4 / l0; } const l = Math.hypot(nx, ny, nz); mete(rx, ry, rz, nx / l, ny / l, nz / l, d * ny / l, L[i].T, i, true); }
        if (rocas) for (const k of rocas(x, z)) { const ax = x - k[0], ay = y - k[1], az = z - k[2], l = Math.hypot(ax, ay, az); if (l < k[3]) mete(rx, ry, rz, ax / l, ay / l, az / l, k[3] - l, L[i].T, i, false); }
      }
      // lo que toca al coche por el medio: coronación de los muros bajos y troncos de los árboles
      const caja = (x, y, z, hor, T) => { const dx = x - p[0], dy = y - p[1], dz = z - p[2], a = R[0] * dx + R[3] * dy + R[6] * dz, b = R[1] * dx + R[4] * dy + R[7] * dz + h, c = R[2] * dx + R[5] * dy + R[8] * dz; if (a < bx0 || a > bx1 || b < by0 || b > by1 || c < -bz || c > bz) return;
        const D = [[a - bx0, 0, 1], [bx1 - a, 0, -1], [b - by0, 1, 1], [by1 - b, 1, -1], [c + bz, 2, 1], [bz - c, 2, -1]].sort((s, t) => s[0] - t[0]); for (const [d, k, s] of D) { let nx = R[k] * s, ny = R[3 + k] * s, nz = R[6 + k] * s; if (hor) { const l = Math.hypot(nx, nz); if (l < 0.5) continue; nx /= l; nz /= l; ny = 0; } else if (ny < 0.25) continue; mete(dx, dy, dz, nx, ny, nz, Math.min(d, 0.25), T, -1, false); return; } };
      for (const s of M) if (s[4] !== undefined) { const ex = s[2] - s[0], ez = s[3] - s[1], l2 = ex * ex + ez * ez || 1, t = ((p[0] - s[0]) * ex + (p[2] - s[1]) * ez) / l2, u = 0.7 / Math.sqrt(l2); for (const k of [-u, 0, u]) if (t + k >= 0 && t + k <= 1) caja(s[0] + ex * (t + k), s[4], s[1] + ez * (t + k), false, TIPO.b); }
      if (arboles) for (const a of arboles(p[0], p[2])) { const dx = a[0] - p[0], dz = a[2] - p[2]; if (dx * dx + dz * dz > R3 * R3) continue; for (let y = -1.0; y <= 1.01; y += 0.4) if (p[1] + y > a[1] - 0.3) { const l = Math.hypot(dx, dz) || 1; caja(a[0] - dx / l * a[3], p[1] + y, a[2] - dz / l * a[3], true, TIPO.m); } }
    };
    const antes = [0, 0, 0];
    function paso() {
      antes[0] = v[0]; antes[1] = v[1]; antes[2] = v[2]; v[1] -= G * H; { // giroscópico: hace que las vueltas cambien de eje como en la realidad
        const a = R[0] * w[0] + R[3] * w[1] + R[6] * w[2], b = R[1] * w[0] + R[4] * w[1] + R[7] * w[2], c = R[2] * w[0] + R[5] * w[1] + R[8] * w[2], A = a + H * (K[1] - K[2]) * b * c / K[0], B = b + H * (K[2] - K[0]) * c * a / K[1], C = c + H * (K[0] - K[1]) * a * b / K[2]; for (let i = 0; i < 3; i++) w[i] = R[i * 3] * A + R[i * 3 + 1] * B + R[i * 3 + 2] * C; }
      contactos(); const vm = Math.hypot(v[0], v[2]);
      for (let k = 0; k < nc; k++) { const c = con[k]; c.m = 1 / ef(c.rx, c.ry, c.rz, c.nx, c.ny, c.nz); const ux = v[0] + w[1] * c.rz - w[2] * c.ry, uy = v[1] + w[2] * c.rx - w[0] * c.rz, uz = v[2] + w[0] * c.ry - w[1] * c.rx, vn = ux * c.nx + uy * c.ny + uz * c.nz; c.vn0 = vn; c.obj = vn < -0.9 ? -vn * c.T[0] * (vn < -6 ? 0.8 : 1) : 0;
        let tx = ux - vn * c.nx, ty = uy - vn * c.ny, tz = uz - vn * c.nz; const vt = Math.hypot(tx, ty, tz); c.vt = vt; if (vt > 1e-4) { tx /= vt; ty /= vt; tz /= vt; } else { tx = 1; ty = tz = 0; const d = c.nx; tx -= d * c.nx; ty -= d * c.ny; tz -= d * c.nz; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; }
        c.tx = tx; c.ty = ty; c.tz = tz; c.ux = c.ny * tz - c.nz * ty; c.uy = c.nz * tx - c.nx * tz; c.uz = c.nx * ty - c.ny * tx; c.mt = 1 / ef(c.rx, c.ry, c.rz, tx, ty, tz); c.mu2 = 1 / ef(c.rx, c.ry, c.rz, c.ux, c.uy, c.uz);
        const duro = c.suelo && firme(p[0] + c.rx, p[2] + c.rz); c.duro = duro || !c.suelo; let mu = c.duro ? c.T[2] : c.T[1];
        if (c.i >= 0 && L[c.i].rueda && L[c.i].baja) { const la = Math.abs(tx * R[2] + ty * R[5] + tz * R[8]), rec = Math.sqrt(Math.max(0, 1 - la * la)), hinca = c.duro ? 0 : 1.15 * cl((vt * la - 3.5) / 5, 0, 1); mu = la * (mu + hinca) + rec * (R[4] > 0.3 ? 0.10 : 0.6); } // de lado, la llanta se clava en la tierra: es lo que hace volcar; de frente, rueda
        else if (!c.duro) mu += 0.22 * cl(vt / 12, 0, 1); // los cantos aran la tierra
        c.mu = mu; }
      for (let it = 0; it < 7; it++) for (let k = 0; k < nc; k++) { const c = con[k], { rx, ry, rz } = c; let ux = v[0] + w[1] * rz - w[2] * ry, uy = v[1] + w[2] * rx - w[0] * rz, uz = v[2] + w[0] * ry - w[1] * rx, j = (c.obj - (ux * c.nx + uy * c.ny + uz * c.nz)) * c.m, a = c.jn; c.jn = Math.max(0, a + j); j = c.jn - a; imp(rx, ry, rz, c.nx * j, c.ny * j, c.nz * j);
        ux = v[0] + w[1] * rz - w[2] * ry; uy = v[1] + w[2] * rx - w[0] * rz; uz = v[2] + w[0] * ry - w[1] * rx; const M2 = c.mu * c.jn; j = -(ux * c.tx + uy * c.ty + uz * c.tz) * c.mt; a = c.jt; c.jt = cl(a + j, -M2, M2); j = c.jt - a; let jx = c.tx * j, jy = c.ty * j, jz = c.tz * j; j = -(ux * c.ux + uy * c.uy + uz * c.uz) * c.mu2; a = c.ju; c.ju = cl(a + j, -M2, M2); j = c.ju - a; imp(rx, ry, rz, jx + c.ux * j, jy + c.uy * j, jz + c.uz * j); }
      let dm = 0, dk = null; for (let k = 0; k < nc; k++) if (con[k].d > dm) { dm = con[k].d; dk = con[k]; } if (dk && dm > 0.025) { const c = Math.min(0.03, (dm - 0.025) * 0.22); p[0] += dk.nx * c; p[1] += dk.ny * c; p[2] += dk.nz * c; }
      if (nc) { const am = 1 - 0.55 * H * Math.min(3, nc); v[0] *= am; v[2] *= am; const aw = 1 - 0.9 * H * Math.min(3, nc); w[0] *= aw; w[1] *= aw; w[2] *= aw; } const wl = Math.hypot(...w); if (wl > 13) { const k = 13 / wl; w[0] *= k; w[1] *= k; w[2] *= k; } if (v[1] > 7.5) v[1] = 7.5;
      p[0] += v[0] * H; p[1] += v[1] * H; p[2] += v[2] * H; { const [x, y, z, s] = q, a = w[0] * H / 2, b = w[1] * H / 2, c = w[2] * H / 2; q[0] += a * s + b * z - c * y; q[1] += b * s + c * x - a * z; q[2] += c * s + a * y - b * x; q[3] += -a * x - b * y - c * z; const l = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= l; } mat();
      ang += Math.hypot(w[0], w[2]) * H; if (R[4] < S.tumba) S.tumba = R[4]; S.bajada = Math.max(S.bajada, y0 - p[1]); { const lado = R[4] > 0.35 ? 1 : R[4] < -0.35 ? -1 : 0; if (lado && lado !== S.lado) { if (S.lado) S.vuelta++; S.lado = lado; } } // medias vueltas dadas
      // golpes y arrastres, para el polvo, el sonido y las cámaras
      for (let k = 0; k < nc; k++) { const c = con[k]; if (c.jn > 0.10 || c.vt > 2.5) { const cla = c.i < 0 ? 99 : L[c.i].rueda ? 40 + (c.i / 6 | 0) : c.i, e = evT.get(cla); if (!e) evT.set(cla, { t: S.t, x: p[0] + c.rx, y: p[1] + c.ry, z: p[2] + c.rz, f: c.jn, vt: c.vt, vn: -Math.min(0, c.vn0), duro: c.duro, tipo: c.i < 0 ? 'm' : L[c.i].t, tx: c.tx, ty: c.ty, tz: c.tz }); else { e.f += c.jn; e.vn = Math.max(e.vn, -c.vn0); } } }
      S.t += H; if (++nn % REG === 0) { S.P.push(p[0] - R[1] * h, p[1] - R[4] * h, p[2] - R[7] * h); S.Q.push(q[0], q[1], q[2], q[3]); S.V.push(v[0], v[1], v[2], w[0], w[1], w[2]); S.C.push(nc); const l = [...evT.values()]; evT.clear(); S.E.push(l); S.n++;
        const lento = Math.hypot(...v) < 0.45 && Math.hypot(...w) < 0.5; quieto = lento ? quieto + H * REG : 0; if (quieto > 0.3 || S.t > 9) S.fin = true; }
      S.vueltas = ang / 6.2832; S.vm = vm;
    }
    S.avanza = (ms, hasta = 99) => { const t0 = performance.now(); while (!S.fin && S.t < hasta) { for (let i = 0; i < 8 && !S.fin; i++) paso(); if (performance.now() - t0 > ms) break; } return S.fin; };
    S.h = h; S.R3 = R3; return S;
  }
  return { lanza, FORMA };
}
