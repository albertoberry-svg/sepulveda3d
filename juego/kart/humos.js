// HUMOS Y CHISPAS del kart (28-12-2026): aceite quemado del dos tiempos (denso cuando va bajo de vueltas, una gasa cuando va alto), bocanada en cada cambio y al cortar gas, goma quemada al patinar, bloquear o cruzarse, y chispas del bastidor al caer.
// A velocidad se aclara y dura poco: nunca tapa la carretera a la cámara que va detrás.
import * as THREE from 'three';
const R = Math.random, lim = (x, a, b) => Math.max(a, Math.min(b, x)), GOMA = ['#e4e4e6', '#d3d4d7', '#c6c8cc'], ACEITE = ['#c4cedb', '#aebacb', '#d3dae3'];
export const BOCA = new THREE.Vector3(-0.70, 0.335, -0.255); // salida del silenciador, en ejes del kart
export function crearHumos({ TI, fx, ground, LIGERO }) {
  const q = LIGERO ? 0.45 : 1, p = new THREE.Vector3(), d = new THREE.Vector3(); let aE = 0, aL = 0, marcha = 1, gas0 = 0, rico = 0, fuera = 0; const aR = [0, 0, 0, 0], H = { n: 0 };
  const echa = (...k) => { H.n++; TI.polvo(...k); };
  function escape(car, vx, vz, v, a, s, vida, n = 1, fuerza = 1.6) { for (let i = 0; i < n; i++) { p.copy(BOCA); p.x += (R() - 0.5) * 0.02; car.localToWorld(p); d.set(-0.65, -0.10, -0.60).transformDirection(car.matrixWorld); const f = fuerza * (0.6 + R() * 0.6), ar = v > 6 ? 0.55 : 0.9; echa(p.x, p.y, p.z, vx * ar + d.x * f + (R() - 0.5) * 0.35, 0.22 + R() * 0.35, vz * ar + d.z * f + (R() - 0.5) * 0.35, 0.05, s * (0.8 + R() * 0.5), vida * (0.7 + R() * 0.6), ACEITE[R() * 3 | 0], a * (0.7 + R() * 0.6)); } }
  H.paso = (dt, { car, st, X, golpe }) => { if (!(dt > 0) || !X) return; const M = X.motor, v = Math.hypot(st.vx, st.vz), len = 1 / (1 + v * 0.16), corre = M.rpm > 1200 && !M.gripado; 
    // --- escape
    rico += ((M.rpm < 8200 ? 0.35 + 0.65 * M.gas : 0.15 * M.gas) - rico) * Math.min(1, dt * 4); if (corre) { aE += dt * q * (7 + 26 * rico + 10 * M.gas); while (aE > 1) { aE--; escape(car, st.vx, st.vz, v, (0.10 + 0.20 * rico) * (0.22 + 0.78 * len), 0.40 + 0.95 * rico * len + 0.20 * len, 0.45 + 1.45 * len); } }
    if (corre && M.marcha !== marcha) { escape(car, st.vx, st.vz, v, 0.20 * (0.4 + 0.6 * len), 0.55, 0.45 + 0.5 * len, Math.ceil(4 * q), 3.0); marcha = M.marcha; }
    if (corre && M.gas - gas0 > 0.12 && v < 9) escape(car, st.vx, st.vz, v, 0.28, 1.0, 1.4, Math.ceil(3 * q), 2.4); gas0 = M.gas;
    if (st.peta) { escape(car, st.vx, st.vz, v, 0.26 * (0.5 + 0.5 * len), 0.6, 0.6, Math.ceil(3 * q), 4); p.copy(BOCA); car.localToWorld(p); for (let i = 0; i < 5 * q; i++) fx.chispa(p.x, p.y, p.z, st.vx * 0.8 + (R() - 0.5) * 2.5, 0.4 + R() * 1.4, st.vz * 0.8 + (R() - 0.5) * 2.5); }
    // --- goma
    if (!st.fly && st.fx && st.fx.road !== false) X.ruedas.forEach((w, i) => { const vr = Math.abs(w.w * w.radio), des = w.N > 20 ? Math.hypot(w.w * w.radio - v * Math.cos(w.alfa), v * Math.sin(w.alfa) * 0.9) : 0, f = lim((des - 2.2) / 7, 0, 1) * (w.desl > 0.12 || (vr < 1 && v > 4) ? 1 : 0) * lim(0.5 + (w.temp - 50) / 70, 0.5, 1.2); if (f <= 0.02) { aR[i] = 0; return; } aR[i] += dt * q * (8 + 26 * f); while (aR[i] > 1) { aR[i]--; p.set(w.x - 0.10, -0.03, w.z); car.localToWorld(p); echa(p.x + (R() - 0.5) * 0.12, p.y + 0.05, p.z + (R() - 0.5) * 0.12, st.vx * 0.42 + (R() - 0.5) * 1.1, 0.35 + R() * 0.7, st.vz * 0.42 + (R() - 0.5) * 1.1, 0.12, (0.65 + 0.9 * f) * (0.55 + 0.75 * len), 0.35 + 1.1 * len + 0.35 * f, GOMA[R() * 3 | 0], (0.12 + 0.34 * f) * (0.45 + 0.55 * len)); } });
    // --- fuera del asfalto: tierra que levantan las cuatro ruedas
    if (!st.fly && st.fx && st.fx.road === false && (v > 2.5 || M.patina > 0.3)) { fuera += dt * q * (6 + Math.min(20, v * 1.4)); while (fuera > 1) { fuera--; const w = X.ruedas[R() * 4 | 0]; p.set(w.x - 0.12, 0, w.z); car.localToWorld(p); echa(p.x, p.y + 0.05, p.z, st.vx * 0.25 + (R() - 0.5) * 1.6, 0.5 + R() * 0.9, st.vz * 0.25 + (R() - 0.5) * 1.6, 0.15, 0.9 + R() * 0.5, 0.9, R() < 0.5 ? '#a08c66' : '#8a7a5c', 0.20); if (R() < 0.35) TI.trozo(p.x, p.y + 0.05, p.z, st.vx * 0.5 + (R() - 0.5) * 3, 1 + R() * 2.4, st.vz * 0.5 + (R() - 0.5) * 3, 0.012 + R() * 0.03, 0.7, R() < 0.5 ? '#4a3d28' : '#5d6030'); } }
    // --- el bastidor toca el suelo: un kart va a dos dedos del asfalto
    if (golpe > 0.9 && v > 6) { const n = Math.min(34, 8 + golpe * 7) * q; for (let i = 0; i < n; i++) { p.set((R() - 0.55) * 1.0, -0.06, (R() < 0.5 ? -1 : 1) * (0.20 + R() * 0.12)); car.localToWorld(p); fx.chispa(p.x, p.y + 0.02, p.z, st.vx * (0.45 + R() * 0.35) + (R() - 0.5) * 2.4, 0.5 + R() * 2.2, st.vz * (0.45 + R() * 0.35) + (R() - 0.5) * 2.4); } } };
  // el escape de los karts de la máquina que van cerca
  H.rivales = (dt, L) => { aL += dt * q; if (aL < 0.09) return; aL = 0; for (const r of L.values()) if (r.ok && r.d < 38) { const lento = (r.rpm || 0) < 0.5; echa(r.pos.x + (R() - 0.5) * 0.3, r.pos.y + 0.30, r.pos.z + (R() - 0.5) * 0.3, (R() - 0.5) * 0.6, 0.25, (R() - 0.5) * 0.6, 0.08, lento ? 0.9 : 0.6, lento ? 1.1 : 0.6, ACEITE[R() * 3 | 0], lento ? 0.13 : 0.06); } };
  return H;
}
