// El piloto del quad sale despedido en los vuelcos: muñeco de 16 puntos unidos por los huesos, que cae, rueda y resbala por el terreno. Se calcula entero al empezar
// el accidente y luego solo se reproduce (así vale igual para la cámara lenta y la repetición).
import * as THREE from 'three';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, H = 1 / 240;
const NOM = ['pelvis', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];
const RAD = [0.15, 0.17, 0.13, 0.16, 0.11, 0.07, 0.06, 0.11, 0.07, 0.06, 0.13, 0.08, 0.09, 0.13, 0.08, 0.09], PESO = [3, 4, 1.5, 1.6, 1.5, 0.8, 0.5, 1.5, 0.8, 0.5, 2, 1.2, 0.8, 2, 1.2, 0.8];
const HUESO = [[0, 1], [1, 2], [2, 3], [1, 4], [1, 7], [4, 7], [2, 4], [2, 7], [4, 5], [5, 6], [7, 8], [8, 9], [0, 10], [0, 13], [10, 13], [1, 10], [1, 13], [0, 4], [0, 7], [10, 11], [11, 12], [13, 14], [14, 15]];
const TOPE = [[3, 1, 0.92], [3, 0, 0.90], [4, 6, 0.45, 5], [7, 9, 0.45, 8], [10, 12, 0.42, 11], [13, 15, 0.42, 14], [11, 1, 0.45, 10], [14, 1, 0.45, 13], [11, 14, 0.16], [12, 15, 0.16], [6, 3, 0.24], [9, 3, 0.24], [2, 0, 0.88]]; // no se dobla más de lo que da un cuerpo
export function crearCaida({ hu, HU, reposo, p0, pos, giroDe, gira, cuerpo, esc, suelta }) { // suelta: { uy, f, i, lanza } con qué inclinación o golpe se cae, desde qué muestra, y parte de la velocidad que conserva al clavarse
  const B = NOM.map((n) => hu[n]), n = NOM.length, a = new V3(), b = new V3(), c = new V3(), d = new V3(), q = new Q4(), q2 = new Q4(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(); let R = null, base0 = null;
  const base = (hl, hr, ch, o) => { const z = b.subVectors(hr, hl).normalize(), y = c.addVectors(hl, hr).multiplyScalar(0.5).sub(ch).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return o.setFromRotationMatrix(m.makeBasis(d.crossVectors(y, z), y, z)); };
  const reposa = () => { HU.forEach((h, i) => h.quaternion.copy(reposo[i])); hu.pelvis.position.copy(p0); };
  return {
    graba(S, ground, muros) {
      R = null; let i0 = -1; for (let i = suelta ? 2 : 6; i < S.n; i++) { let f = 0; for (const e of S.E[i]) f += e.f; const k = i * 4, uy = 1 - 2 * (S.Q[k] ** 2 + S.Q[k + 2] ** 2); if (uy < (suelta?.uy ?? 0.60) || (f > (suelta?.f ?? 5) && i > (suelta?.i ?? 12))) { i0 = i; break; } } if (i0 < 0) return;
      const ahora = HU.map((h) => h.quaternion.clone()), pp = hu.pelvis.position.clone(); // tal como iba montado
      const X = B.map((h) => pos(h, new V3())); reposa(); const L0 = B.map((h) => pos(h, new V3())); base0 = base(L0[10], L0[13], L0[1], new Q4()); HU.forEach((h, i) => h.quaternion.copy(ahora[i])); hu.pelvis.position.copy(pp);
      const D = HUESO.map(([i, j]) => X[i].distanceTo(X[j])), T = TOPE.map(([i, j, k, via]) => k * (via ? X[i].distanceTo(X[via]) + X[via].distanceTo(X[j]) : k > 0.5 ? X[i].distanceTo(X[j]) : 1));
      const Pq = new V3().fromArray(S.P, i0 * 3), Qq = new Q4().fromArray(S.Q, i0 * 4), v0 = new V3().fromArray(S.V, i0 * 6), w0 = new V3().fromArray(S.V, i0 * 6 + 3), cg = new V3(0, S.h, 0).applyQuaternion(Qq).add(Pq), up = new V3(0, 1, 0).applyQuaternion(Qq);
      if (suelta && i0 < 30) v0.lerp(a.set(S.V[0], v0.y, S.V[2]), suelta.lanza); // el kart se clava, el piloto sigue
      const P = X.map((x) => x.clone().applyQuaternion(Qq).add(Pq)), A = P.map((p) => { a.crossVectors(w0, b.subVectors(p, cg)).multiplyScalar(0.8).add(v0).addScaledVector(up, 1.6); a.y = Math.min(6, a.y + 0.8); const s = a.length(); if (s > 24) a.multiplyScalar(24 / s); return p.clone().addScaledVector(a, -H); });
      const N = S.n - i0 + 150, F = new Float32Array(N * n * 3); let cerca = [];
      for (let f = 0; f < N; f++) { P.forEach((p, i) => p.toArray(F, (f * n + i) * 3)); if (f % 6 === 0) cerca = muros(P[0].x, P[0].z, 4);
        for (let s = 0; s < 4; s++) {
          for (let i = 0; i < n; i++) { const p = P[i], o = A[i], vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z, k = 1 - 0.12 * H; o.copy(p); p.x += vx * k; p.y += vy * k - 9.81 * H * H; p.z += vz * k; }
          for (let it = 0; it < 6; it++) { HUESO.forEach(([i, j], k) => une(P[i], P[j], D[k], PESO[i], PESO[j])); TOPE.forEach(([i, j], k) => { if (P[i].distanceToSquared(P[j]) < T[k] * T[k]) une(P[i], P[j], T[k], PESO[i], PESO[j], 0.5); }); }
          for (let i = 0; i < n; i++) { const p = P[i], o = A[i], r = RAD[i];
            for (const w of cerca) { if (w[4] !== undefined && o.y > w[4]) continue; const ex = w[2] - w[0], ez = w[3] - w[1], dx = p.x - o.x, dz = p.z - o.z, Z = dx * ez - dz * ex; if (Math.abs(Z) < 1e-9) continue; const u = ((w[0] - o.x) * ez - (w[1] - o.z) * ex) / Z, t = ((w[0] - o.x) * dz - (w[1] - o.z) * dx) / Z; if (u > 0 && u < 1.2 && t > 0 && t < 1) { p.x = o.x - dx * 0.1; p.z = o.z - dz * 0.1; o.x = p.x; o.z = p.z; } }
            const g = ground(p.x, p.z) + 0.04 + r; if (p.y < g) { const h = Math.min(g - p.y, 0.25), vy = p.y - o.y; p.y += h; const vx = p.x - o.x, vz = p.z - o.z, l = Math.hypot(vx, vz), fr = Math.min(1, (0.62 * (h + 9.81 * H * H) + 0.0004) / Math.max(1e-6, l)); o.x += vx * fr; o.z += vz * fr; o.y = p.y + Math.min(0, vy) * 0.12; } } } }
      R = { t0: i0 / 60, N, F };
    },
    rastro(S) { // recorrido de la cadera, con la misma forma que el del quad, para las cámaras
      if (!R) return null; const i0 = Math.round(R.t0 * 60), P = Array.from(S.P); for (let i = i0; i < S.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = R.F[(i - i0) * n * 3 + k]; const Q = new Float32Array(S.n * 4); for (let i = 0; i < S.n; i++) Q[i * 4 + 3] = 1; return { P, Q, n: S.n, h: 0, R3: 1.45, t0: R.t0 }; },
    pon(t) { // coloca el esqueleto; el coche ya tiene su sitio en el mundo
      if (!R || t < R.t0) return false; const u = Math.min(R.N - 1.001, (t - R.t0) * 60), f = Math.floor(u), k = u - f, F = R.F; cuerpo.updateWorldMatrix(true, false); inv.copy(cuerpo.matrixWorld).invert();
      const P = NOM.map((_, i) => { const j = (f * n + i) * 3, l = j + n * 3; return new V3(F[j] + (F[l] - F[j]) * k, F[j + 1] + (F[l + 1] - F[j + 1]) * k, F[j + 2] + (F[l + 2] - F[j + 2]) * k).applyMatrix4(inv); });
      reposa(); gira(hu.pelvis, base(P[10], P[13], P[1], q).multiply(q2.copy(base0).invert()));
      const cad = pos(hu.pelvis, new V3()), qp = giroDe(hu.pelvis.parent, new Q4()); hu.pelvis.position.add(new V3().subVectors(P[0], cad).applyQuaternion(qp.invert()).divideScalar(esc));
      const lleva = (h, hijo, i, j) => { pos(h, a); pos(hijo, b); gira(h, q.setFromUnitVectors(c.subVectors(b, a).normalize(), d.subVectors(P[j], P[i]).normalize())); };
      lleva(hu.spine_02, hu.neck_01, 1, 2); lleva(hu.neck_01, hu.head, 2, 3); for (const i of [4, 7, 10, 13]) { lleva(B[i], B[i + 1], i, i + 1); lleva(B[i + 1], B[i + 2], i + 1, i + 2); } return true; },
  };
}
function une(p, q, D, mp, mq, fuerza = 1) { const x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, l = Math.sqrt(x * x + y * y + z * z) || 1e-6, k = (l - D) / l * fuerza / (mp + mq); p.x += x * k * mq; p.y += y * k * mq; p.z += z * k * mq; q.x -= x * k * mp; q.y -= y * k * mp; q.z -= z * k * mp; }
