// Cosas sueltas de la calle: conos que salen despedidos, latas que ruedan y papeles que levanta el viento o el paso del coche.
import * as THREE from 'three';
const R = Math.random, azar = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const pinta = (g, f) => { const P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { c.set(f(P.getX(i), P.getY(i), P.getZ(i))); c.toArray(C, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
function junta(L) { const A = { position: [], normal: [], color: [] }; L.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; for (const k in A) A[k].push(...g.attributes[k].array); }); const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); return g; }
function geoCono() { // 70 cm, con dos bandas blancas y base cuadrada; el origen, en el suelo
  const nar = '#ff5a0a', bl = '#f2f2ee', y = [0.03, 0.24, 0.24, 0.36, 0.36, 0.46, 0.46, 0.54, 0.54, 0.70], r = (h) => 0.145 - 0.165 * h, tr = [];
  for (let i = 0; i < y.length; i += 2) { const g = new THREE.CylinderGeometry(r(y[i + 1]), r(y[i]), y[i + 1] - y[i], 18, 1, true).translate(0, (y[i] + y[i + 1]) / 2, 0); tr.push(pinta(g, () => (i === 2 || i === 6 ? bl : nar))); }
  tr.push(pinta(new THREE.CircleGeometry(r(0.70), 12).rotateX(-Math.PI / 2).translate(0, 0.70, 0), () => '#7a2a05'), pinta(new THREE.BoxGeometry(0.38, 0.035, 0.38).translate(0, 0.018, 0), () => '#d94a08')); return junta(tr);
}
function geoLata() { // de 33 cl, tumbada: el eje es x
  const g = new THREE.CylinderGeometry(0.033, 0.033, 0.1, 14, 1, true), t = [-1, 1].map((s) => new THREE.CylinderGeometry(s > 0 ? 0.026 : 0.033, s > 0 ? 0.033 : 0.026, 0.009, 14).translate(0, s * 0.0545, 0));
  return junta([pinta(g, () => '#ffffff'), ...t.map((q) => pinta(q, () => '#b9bdc0'))]).rotateZ(Math.PI / 2);
}
function hojaTx() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = azar(9); g.fillStyle = '#efece2'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(40,40,46,.55)'; g.fillRect(12, 10, 74, 9); for (let y = 28; y < 118; y += 7) g.fillRect(12, y, 60 + r() * 44, 2.4); g.fillStyle = 'rgba(40,40,46,.25)'; g.fillRect(74, 30, 42, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function crearCosas(scene, { conos, suelos, ground, dSeg, pavimento, sombra = true }) {
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), U = new THREE.Vector3(1, 1, 1);
  const lote = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const pon = (m, i, o) => { M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.rx, o.ry, o.rz, 'YXZ')), U); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; };
  const nuevo = (x, z, ry, alto = 0) => ({ x0: x, z0: z, r0: ry, alto, x, z, y: ground(x, z) + alto, rx: 0, ry, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, vivo: false, ido: false });
  const r = azar(77);
  const CO = conos.map(([x, z]) => nuevo(x, z, r() * 6.28)), mC = lote(geoCono(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), CO.length);
  const LA = [], PA = []; suelos.forEach(([x, z, papel], i) => { const lata = !papel && i % 6 === 0; (lata ? LA : PA).push(nuevo(x, z, r() * 6.28, lata ? 0.095 : 0.075)); });
  const mL = lote(geoLata(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 }), LA.length), c = new THREE.Color(); LA.forEach((_, i) => mL.setColorAt(i, c.set(['#c8141c', '#1f5fae', '#e8b61a', '#1d7a3c', '#d9dcde'][i % 5])));
  const gp = new THREE.PlaneGeometry(0.21, 0.27, 3, 3).rotateX(-Math.PI / 2), pp = gp.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, 0.030 * Math.sin(pp.getX(i) * 17 + 0.6) + 0.022 * Math.cos(pp.getZ(i) * 14)); gp.computeVertexNormals();
  const mP = lote(gp, new THREE.MeshStandardMaterial({ map: hojaTx(), side: THREE.DoubleSide, roughness: 0.9 }), PA.length); PA.forEach((_, i) => mP.setColorAt(i, c.set(['#ffffff', '#f3e7c4', '#ffffff', '#cfe0ee', '#f0c9c0'][i % 5])));
  const TODO = [[CO, mC], [LA, mL], [PA, mP]]; const limpia = () => TODO.forEach(([L, m]) => L.forEach((o, i) => { Object.assign(o, { x: o.x0, z: o.z0, y: ground(o.x0, o.z0) + o.alto, rx: 0, ry: o.r0, rz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, vivo: false, ido: false }); pon(m, i, o); })); limpia();
  let t = 0; const pared = (o, m) => { if (dSeg(o.x, o.z) > m) return false; const e = 0.2, gx = dSeg(o.x + e, o.z) - dSeg(o.x - e, o.z), gz = dSeg(o.x, o.z + e) - dSeg(o.x, o.z - e), l = Math.hypot(gx, gz) || 1, v = (o.vx * gx + o.vz * gz) / l; if (v < 0) { o.vx -= 1.45 * v * gx / l; o.vz -= 1.45 * v * gz / l; } return true; };
  return { conos: CO, latas: LA, papeles: PA, limpia,
    paso(dt, x, z, th, vx, vz) { // devuelve la fuerza de los golpes con los conos y las latas
      if (dt <= 0) return 0; dt = Math.min(dt, 0.05); t += dt; const v = Math.hypot(vx, vz), cs = Math.cos(th), sn = Math.sin(th); let golpe = 0;
      const toca = (o, r2) => { const dx = o.x - x, dz = o.z - z, a = dx * cs + dz * sn, b = -dx * sn + dz * cs; return Math.abs(a) < 2.0 + r2 && Math.abs(b) < 0.82 + r2 ? [a, b] : null; };
      CO.forEach((o, i) => {
        if (Math.abs(o.x - x) < 6 && Math.abs(o.z - z) < 6 && v > 0.6 && o.y < ground(o.x, o.z) + 0.9) { const q = toca(o, 0.17); if (q && !(o.vivo && (o.vx * vx + o.vz * vz) / v > v)) { const s = Math.sign(q[1]) || 1, k = 1.02 + R() * 0.35, l = (0.8 + v * 0.16) * s * (0.5 + Math.abs(q[1])); o.vx = vx * k - sn * l; o.vz = vz * k + cs * l; o.vy = 1.0 + Math.min(6.5, v * 0.26) * (0.7 + R() * 0.6); o.wx = (R() - 0.5) * (4 + v); o.wz = (R() < 0.5 ? -1 : 1) * (3 + v * 0.6); o.wy = (R() - 0.5) * 8; o.vivo = o.ido = true; golpe = Math.max(golpe, Math.min(1, 0.25 + v / 25)); } }
        if (!o.vivo) return; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.wx * dt; o.ry += o.wy * dt; o.rz += o.wz * dt; pared(o, 0.2); const g = ground(o.x, o.z), tum = Math.min(1, Math.abs(Math.sin(o.rz)) + Math.abs(Math.sin(o.rx))), sue = g + 0.17 * tum;
        if (o.y < sue) { o.y = sue; if (o.vy < -1.3) { o.vy *= -0.42; o.vx *= 0.72; o.vz *= 0.72; o.wx *= 0.6; o.wz *= 0.7; } else { o.vy = 0; const f = Math.exp(-3.2 * dt); o.vx *= f; o.vz *= f; o.wy *= f; o.wx = 0; const m = Math.PI / 2 * (Math.round(o.rz / Math.PI - 0.5) * 2 + 1), h = 1 - Math.exp(-9 * dt); o.rz += (m - o.rz) * h; o.rx += (Math.round(o.rx / Math.PI) * Math.PI - o.rx) * h; o.wz = 0; if (Math.hypot(o.vx, o.vz) < 0.08 && Math.abs(m - o.rz) < 0.02) o.vivo = false; } } pon(mC, i, o); });
      LA.forEach((o, i) => {
        if (v > 0.6 && Math.abs(o.x - x) < 4 && Math.abs(o.z - z) < 4) { const q = toca(o, 0.05); if (q && o.y < ground(o.x, o.z) + 0.4 && Math.abs(q[1]) > 0.45 && !(o.vivo && Math.hypot(o.vx, o.vz) > v * 0.8)) { o.vx = vx * (0.7 + R() * 0.7) + (R() - 0.5) * 3; o.vz = vz * (0.7 + R() * 0.7) + (R() - 0.5) * 3; o.vy = 1 + R() * Math.min(4, v * 0.3); o.wy = (R() - 0.5) * 14; o.vivo = true; golpe = Math.max(golpe, 0.12); } }
        if (!o.vivo) return; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; pared(o, 0.1); const g = ground(o.x, o.z) + o.alto, s = Math.hypot(o.vx, o.vz); o.rx += s * dt / 0.06; o.ry += o.wy * dt; if (o.y < g) { o.y = g; o.vy = o.vy < -0.8 ? -o.vy * 0.45 : 0; const f = Math.exp(-1.1 * dt); o.vx *= f; o.vz *= f; o.wy *= f; if (s < 0.12 && !o.vy) o.vivo = false; } pon(mL, i, o); });
      const racha = Math.max(0, Math.sin(t * 0.43) + 0.6 * Math.sin(t * 1.13 + 1) - 0.55), dir = 0.6 + 0.9 * Math.sin(t * 0.07); // viento a rachas
      PA.forEach((o, i) => {
        const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > 130) return; const g = ground(o.x, o.z) + o.alto, suelo = o.y < g + 0.02, fase = o.r0 * 7;
        if (v > 5 && d < 4.2) { const f = (1 - d / 4.2) * v * dt; o.vx += vx / v * f * 5 + dx / (d || 1) * f * 3; o.vz += vz / v * f * 5 + dz / (d || 1) * f * 3; o.vy = Math.min(2.6, o.vy + f * 5.5 * (0.5 + R())); { const s = Math.hypot(o.vx, o.vz), m = v * 0.45; if (s > m) { o.vx *= m / s; o.vz *= m / s; } } o.wx += (R() - 0.5) * f * 9; o.wz += (R() - 0.5) * f * 9; }
        const w = racha * (0.6 + 0.8 * Math.abs(Math.sin(fase))) * (suelo ? 1 : 2.4); if (w > 0.25) { o.vx += Math.cos(dir) * w * 3.2 * dt; o.vz += Math.sin(dir) * w * 3.2 * dt; if (suelo && R() < w * dt * 1.6) { o.vy = 0.7 + R() * 1.3; o.wx = (R() - 0.5) * 7; o.wz = (R() - 0.5) * 7; } }
        if (!pavimento(o.x, o.z) || Math.hypot(o.x - o.x0, o.z - o.z0) > 22) { const l = Math.hypot(o.x0 - o.x, o.z0 - o.z) || 1; o.vx += (o.x0 - o.x) / l * 3.5 * dt; o.vz += (o.z0 - o.z) / l * 3.5 * dt; } // que no se pierda por el campo
        const s = Math.hypot(o.vx, o.vz); if (suelo && s < 0.03 && o.vy <= 0) return; const f = Math.exp(-(suelo ? 2.6 : 0.9) * dt); o.vx *= f; o.vz *= f; o.vy = (o.vy - 5 * dt) * Math.exp(-2.6 * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; pared(o, 0.15);
        if (o.y < ground(o.x, o.z) + o.alto) { o.y = ground(o.x, o.z) + o.alto; o.vy = 0; const h = Math.exp(-8 * dt); o.rx = (o.rx % 6.283) * h; o.rz = (o.rz % 6.283) * h; o.wx *= h; o.wz *= h; o.ry += s * dt * 0.8 * Math.sin(fase); } else { o.rx += (o.wx + Math.sin(t * 7 + fase) * 2) * dt; o.rz += (o.wz + Math.cos(t * 6 + fase) * 2) * dt; o.ry += 1.5 * dt; } pon(mP, i, o); });
      return golpe;
    } };
}
