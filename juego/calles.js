// Lo que hay sobre la acera izquierda, de los Fueros a la plaza del Trigo, mirando las capturas de Alberto (23-12-2026): plazas pintadas y coches del
// aparcamiento, la escalinata de piedra que sube a la carnicería junto a la panadería, y las jardineras de la plaza del Trigo.
import * as THREE from 'three';

export function crearCalles({ scene, CIR, ground, addSeg, cine }) {
  const en = (u, d) => { const k = Math.floor(u), t = u - k, x = CIR[k * 2] + (CIR[k * 2 + 2] - CIR[k * 2]) * t, z = CIR[k * 2 + 1] + (CIR[k * 2 + 3] - CIR[k * 2 + 1]) * t, ex = CIR[k * 2 + 2] - CIR[k * 2], ez = CIR[k * 2 + 3] - CIR[k * 2 + 1], l = Math.hypot(ex, ez); return { x: x + ez / l * d, z: z - ex / l * d, tx: ex / l, tz: ez / l }; };
  const pos = [], col = [], C = new THREE.Color(); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b); }, cuad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  // prisma de planta q (cuatro esquinas [x, z]) entre y0 e y1 (número o uno por esquina)
  const prisma = (q, y0, y1, hex, v = 0.12) => { const k = C.set(hex).clone().multiplyScalar(1 - v / 2 + r() * v), y = (Y, i) => (Array.isArray(Y) ? Y[i] : Y), a = q.map((p, i) => [p[0], y(y0, i), p[1]]), b = q.map((p, i) => [p[0], y(y1, i), p[1]]); cuad(b[0], b[1], b[2], b[3], k); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cuad(a[i], a[j], b[j], b[i], k); } };
  const caja = (x, z, tx, tz, L, W, y0, y1, hex, v) => prisma([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + tx * a * L / 2 - tz * b * W / 2, z + tz * a * L / 2 + tx * b * W / 2]), y0, y1, hex, v);
  const tubo = (a, b, g, hex) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.01) { caja(a[0], a[2], 1, 0, g, g, a[1], b[1], hex, 0); return; } const nx = -dz / l * g / 2, nz = dx / l * g / 2; prisma([[a[0] + nx, a[2] + nz], [b[0] + nx, b[2] + nz], [b[0] - nx, b[2] - nz], [a[0] - nx, a[2] - nz]], [a[1], b[1], b[1], a[1]], [a[1] + g, b[1] + g, b[1] + g, a[1] + g], hex, 0); };

  // ---- escalinata de la panadería: doce peldaños de piedra rosada, murete a la izquierda y pasamanos en medio
  { const A = [-1.35, -3.4], B = [2.75, -3.4], N = 12, H = 0.17, F = 0.335, y0 = ground((A[0] + B[0]) / 2, A[1] + 0.5) + 0.05, p = (x, i) => [x, A[1] - i * F];
    for (let i = 0; i < N; i++) for (let x = A[0]; x < B[0] - 0.05; x += 1.025) prisma([p(x + 0.012, i), p(x + 1.013, i), p(x + 1.013, i + 1.06), p(x + 0.012, i + 1.06)], y0 - 0.6, y0 + (i + 1) * H, '#b9917a', 0.2);
    prisma([[A[0], A[1] - N * F], [B[0], A[1] - N * F], [B[0], A[1] - N * F - 1.6], [A[0], A[1] - N * F - 1.6]], y0, y0 + N * H + 0.02, '#a98a74');
    const m = (x0, x1, i0, i1, a, b) => prisma([p(x0, i0), p(x1, i0), p(x1, i1), p(x0, i1)], y0 - 0.6, [a, a, b, b].map((h) => y0 + h), '#c2a07c'); m(A[0] - 0.5, A[0], -0.6, 5.5, 1.05, 1.15); prisma([p(A[0] - 0.55, -0.75), p(A[0] + 0.05, -0.75), p(A[0] + 0.05, 5.6), p(A[0] - 0.55, 5.6)], [1.05, 1.05, 1.15, 1.15].map((h) => y0 + h), [1.2, 1.2, 1.3, 1.3].map((h) => y0 + h), '#c79a86');
    const xm = A[0] + 1.75, P = [0.4, 4, 8, 11.6].map((i) => [xm, y0 + (Math.floor(i) + 1) * H, A[1] - i * F]); P.forEach((q, i) => { tubo(q, [q[0], q[1] + 0.92, q[2]], 0.055, '#8d9294'); if (i) tubo([P[i - 1][0], P[i - 1][1] + 0.9, P[i - 1][2]], [q[0], q[1] + 0.9, q[2]], 0.06, '#8d9294'); });
    addSeg([A[0] - 0.5, A[1] + 0.2, B[0], A[1] + 0.2]); }

  // ---- jardineras de hormigón de la plaza del Trigo
  for (const u of [638.7, 639.6, 640.5, 641.4, 642.2]) { const q = en(u, 4.75), y = ground(q.x, q.z) + 0.05, L = 1.5, W = 0.55; caja(q.x, q.z, q.tx, q.tz, L, W, y - 0.1, y + 0.52, '#b3a898', 0.06); caja(q.x, q.z, q.tx, q.tz, L - 0.14, W - 0.14, y + 0.4, y + 0.53, '#3d3024', 0);
    for (let i = 0; i < 34; i++) { const a = (r() - 0.5) * (L - 0.35), b = (r() - 0.5) * (W - 0.25), h = 0.12 + r() * 0.34, g = r() * 6.28, w = 0.07 + r() * 0.07, x = q.x + q.tx * a - q.tz * b, z = q.z + q.tz * a + q.tx * b, k = C.set(['#4c6a2c', '#6a8538', '#39521f'][i % 3]).clone(), cx = Math.cos(g) * w, cz = Math.sin(g) * w; tri([x - cx, y + 0.5, z - cz], [x + cx, y + 0.5, z + cz], [x + cz * 1.4, y + 0.53 + h, z - cx * 1.4], k); }
    const n = [q.tz * W / 2, -q.tx * W / 2]; addSeg([q.x - q.tx * L / 2 - n[0], q.z - q.tz * L / 2 - n[1], q.x + q.tx * L / 2 - n[0], q.z + q.tz * L / 2 - n[1]]); }

  // ---- la caja de piedra de la jardinera de El Mirador, bajo sus bojes (redibujado.js los posa a esta altura)
  { const x = 22.68, z = 14.46, y = ground(x, z) + 0.05; caja(x, z, 1, 0, 1.9, 0.68, y - 0.15, y + 0.5, '#b98f78', 0.1); caja(x, z, 1, 0, 2.0, 0.78, y + 0.46, y + 0.57, '#c9a690', 0.08); caja(x, z, 1, 0, 1.7, 0.5, y + 0.5, y + 0.585, '#3d3024', 0); }

  // ---- el rótulo rojo sobre el pretil
  { const q = en(628.7, 4.12), y = ground(q.x, q.z) + 1.0; const c = document.createElement('canvas'); c.width = 256; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#b3202a'; g.fillRect(0, 0, 256, 200); g.fillStyle = '#f0d58a'; g.textAlign = 'center'; g.font = 'italic bold 34px Georgia'; g.fillText('La', 80, 42); g.font = 'italic bold 52px Georgia'; g.fillText('Panadería', 128, 88, 236); g.font = 'italic 30px Georgia'; g.fillText('de Sepúlveda', 128, 122, 220); g.font = 'bold 17px Arial'; g.fillText('Pan y Dulces Artesanos', 128, 156, 230); g.fillText('desde 1850  ↘', 128, 180, 200);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.74), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.position.set(q.x, y + 0.6, q.z); m.lookAt(q.x - q.tz * 3 - q.tx * 4, y + 0.6, q.z + q.tx * 3 - q.tz * 4); scene.add(m); tubo([q.x, y - 0.1, q.z], [q.x, y + 0.24, q.z], 0.06, '#a02028'); }

  // ---- aparcamiento: rayas de las plazas y la P
  { const raya = (u0, d0, u1, d1, a = 0.1) => { const N = 8; for (let i = 0; i < N; i++) { const p = en(u0 + (u1 - u0) * i / N, d0 + (d1 - d0) * i / N), q = en(u0 + (u1 - u0) * (i + 1) / N, d0 + (d1 - d0) * (i + 1) / N), l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l * a / 2, nz = (q.x - p.x) / l * a / 2, Y = (x, z) => ground(x, z) + 0.075, k = C.set('#c9c6bd').clone(); cuad([p.x + nx, Y(p.x, p.z), p.z + nz], [q.x + nx, Y(q.x, q.z), q.z + nz], [q.x - nx, Y(q.x, q.z), q.z - nz], [p.x - nx, Y(p.x, p.z), p.z - nz], k); } };
    for (const u of [606.4, 607.12, 607.88, 608.62, 609.38, 610.1]) raya(u, 13.2, u, 18.2); }

  // ---- contrafuertes del muro de contención, en el aparcamiento de grava
  for (const [u, d, w, h, f] of [[761.55, 19.2, 1.9, 4.6, 2.6], [763.1, 21.2, 2.4, 5.2, 3.4]]) { const q = en(u, d), y = ground(en(u, d - 6).x, en(u, d - 6).z), P = (a, b) => [q.x + q.tx * a + q.tz * b, q.z + q.tz * a - q.tx * b], N = 9; for (let i = 0; i < N; i++) { const y0 = y - 0.3 + (h + 0.3) * i / N, y1 = y - 0.3 + (h + 0.3) * (i + 1) / N, s = f * (1 - i / N); for (let j = 0; j < 3; j++) { const x0 = -w / 2 + w * j / 3 + (i % 2 ? 0 : 0.12) * (j ? 1 : 0), x1 = -w / 2 + w * (j + 1) / 3 + (i % 2 ? 0 : 0.12) * (j < 2 ? 1 : 0); prisma([P(x0, -s), P(x1, -s), P(x1, 1.2), P(x0, 1.2)], y0, y1 - 0.012, ['#a99878', '#9d8c70', '#b5a381'][(i + j) % 3], 0.22); } } }

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, cine ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
}
