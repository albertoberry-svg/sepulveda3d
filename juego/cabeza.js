// La cabeza del piloto en la cabina: un muelle que se queda atrás en los baches, las frenadas y las curvas, a unas 3 oscilaciones por segundo (Alberto, 28-12-2026).
// Sale de medir un vídeo que le gustó por lo real que parecía: allí la vista se mueve respecto al coche un 1,7 % de la altura de la pantalla de media, y en vaivén lento (2-5 Hz), no en temblor rápido.
// Aquí va a algo más de la mitad para que no maree. Con «reducir movimiento» activado en el equipo, o con ?cabeza=0, se queda como antes.
const lim = (v, m) => Math.max(-m, Math.min(m, v));
export function crearCabeza() {
  let quita = false; try { quita = /[?&]cabeza=0/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* sin matchMedia */ }
  const W2 = 400, C = 13, E = { x: 0, y: 0, z: 0, pit: 0, rol: 0 }, V = { x: 0, y: 0, z: 0, pit: 0, rol: 0 }; // 20 rad/s = 3,2 Hz, con un tercio de freno
  let py = 0, vy = 0, ay = 0, hay = false, azar = 0, az2 = 0;
  const cero = () => { for (const k in E) E[k] = V[k] = 0; hay = false; ay = 0; };
  return { E, quita, cero,
    paso(dt, y, axc, ayc, sp, malo) { // y: altura del ojo en el mundo (m); axc, ayc: inercias del coche (m/s²); malo: 0 asfalto liso … 1 muy roto
      if (quita || dt <= 0) return E; if (dt > 0.12) { cero(); return E; }
      const v = (y - py) / dt; if (!hay || Math.abs(y - py) > 0.8) { py = y; vy = 0; hay = true; return E; } const a = lim((v - vy) / dt, 45); py = y; vy = v; ay += (a - ay) * Math.min(1, dt / 0.03);
      const r = Math.min(1, sp / 30), k = r * (0.55 + 1.6 * malo), n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
      for (let i = 0; i < n; i++) { azar += (Math.random() - 0.5) * 2 * Math.sqrt(h) * 26 * k - azar * h * 9; az2 += (Math.random() - 0.5) * 2 * Math.sqrt(h) * 22 * k - az2 * h * 7; // el firme nunca es liso: empujones al azar, más con la velocidad
        const F = { x: -axc * 0.75, y: -ay * 0.42 + azar, z: -ayc * 0.75 + az2 * 0.8, pit: -axc * 0.24 + ay * 0.10 - azar * 0.16, rol: ayc * 0.16 + az2 * 0.20 };
        for (const q in E) { V[q] += (F[q] - W2 * E[q] - C * V[q]) * h; E[q] += V[q] * h; } }
      E.x = lim(E.x, 0.045); E.y = lim(E.y, 0.035); E.z = lim(E.z, 0.04); E.pit = lim(E.pit, 0.022); E.rol = lim(E.rol, 0.022); return E; } };
}
