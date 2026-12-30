// Barreras de plástico rojas y blancas llenas de agua (Alberto, 26-12-2026): sujetan el coche, pero el golpe las arrastra un poco y se quedan movidas hasta la carrera siguiente.
// Cada pieza pesa lo suyo, roza contra el suelo y va enganchada a las de al lado por el pasador: al empujar una, tira de sus vecinas y la fila se comba.
import * as THREE from 'three';
import { une } from './mallas.js?v=3';
export const LARGO = 1.62; const ANCHO = 0.24, HOLGURA = 0.03;
const AJ = { minimo: 1.2, // m/s contra la barrera por debajo de los que no se mueve
  empuja: 0.62,           // parte de la velocidad del golpe que se lleva la pieza
  queda: 0.30,            // parte que conserva el coche
  roce: 7, freno: 7,      // m/s² con que se para, y lo que sube por cada metro que ya se ha corrido
  blanda: 0.55 };         // lo que duele el golpe comparado con un muro
const PESO = { raptor: 0.45, kart: 0.35, mini: 0.75, c15: 0.9 }; // el quad y el Mini empujan menos
function pieza() {
  const L = LARGO, s = new THREE.Shape(); [[-0.24, 0], [0.24, 0], [0.24, 0.16], [0.10, 0.40], [0.075, 0.78], [-0.075, 0.78], [-0.10, 0.40], [-0.24, 0.16]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  const cuerpo = new THREE.ExtrudeGeometry(s, { depth: L - 0.10, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 }).translate(0, 0, -(L - 0.10) / 2).rotateY(Math.PI / 2), cil = (r, h, x, y, z, eje) => { const g = new THREE.CylinderGeometry(r, r, h, 12); if (eje) g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
  return une([cuerpo.index ? cuerpo.toNonIndexed() : cuerpo, cil(0.055, 0.05, -0.3, 0.80, 0), cil(0.05, 0.72, L / 2, 0.40, 0), cil(0.05, 0.03, 0.45, 0.60, 0.092, 1), cil(0.05, 0.03, 0.45, 0.60, -0.092, 1)]); // con su tapón de llenado y el macho que las engancha
}
// filas: [{ pts: [[x, z]…], via: [x, z] | null (de qué lado queda la carretera; null: a la izquierda de la marcha de la fila), sigue: [objetos que van con la fila] }]
export function crearBarreras({ scene, ground, addSeg, SEG, HALF, CELL, ck, filas }) {
  const geo = pieza(), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0 }), ROJO = new THREE.Color(0xc7281e), BLANCO = new THREE.Color(0xe9e9e4);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), U = new THREE.Vector3(); let cuadro = 0, viva = false;
  const F = filas.map((f) => {
    const T = []; for (let i = 0; i + 1 < f.pts.length; i++) T.push(Math.hypot(f.pts[i + 1][0] - f.pts[i][0], f.pts[i + 1][1] - f.pts[i][1])); const total = T.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(total / LARGO)), en = (d) => { let i = 0; while (i < T.length - 1 && d > T[i]) d -= T[i++]; const k = d / T[i]; return [0, 1].map((q) => f.pts[i][q] + (f.pts[i + 1][q] - f.pts[i][q]) * k); };
    const L = [], im = new THREE.InstancedMesh(geo, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.name = 'barreras';
    for (let i = 0; i < n; i++) { const a = en(total * i / n), b = en(total * (i + 1) / n), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, an = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(an), nz = Math.cos(an), lado = f.via ? Math.sign((f.via[0] - x) * nx + (f.via[1] - z) * nz) || 1 : -1; const o = { x, z, a: an, x0: x, z0: z, a0: an, h: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, lado, vx: 0, vz: 0, w: 0, vivo: false, movida: false, f: -1, fila: null, s: [0, 0, 0, 0] }; o.s.bar = o; L.push(o); im.setColorAt(i, i % 2 ? BLANCO : ROJO); }
    const fi = { L, im, sigue: (f.sigue || []).map((G) => { let m = 1e9, o = L[0]; for (const q of L) { const d = Math.hypot(q.x - G.position.x, q.z - G.position.z); if (d < m) { m = d; o = q; } } return { G, o, dx: G.position.x - o.x, dz: G.position.z - o.z, r: G.rotation.y }; }) };
    L.forEach((o, i) => { o.fila = fi; pinta(fi, i); linea(o); addSeg(o.s); }); scene.add(im); im.computeBoundingSphere(); im.boundingSphere.radius += 5; return fi;
  });
  const quita = (o) => { for (const [k, l] of SEG) { const i = l.indexOf(o.s); if (i >= 0) { l.splice(i, 1); if (!l.length) SEG.delete(k); } } };
  function linea(o) { const c = Math.cos(o.a), s = Math.sin(o.a), x = o.x - s * ANCHO * o.lado, z = o.z + c * ANCHO * o.lado; o.s[0] = x - c * o.h; o.s[1] = z - s * o.h; o.s[2] = x + c * o.h; o.s[3] = z + s * o.h; } // lo que choca: la cara que da a la carretera
  function pinta(f, i) { const o = f.L[i], c = Math.cos(o.a) * o.h, s = Math.sin(o.a) * o.h, y0 = ground(o.x - c, o.z - s), y1 = ground(o.x + c, o.z + s); M.compose(P.set(o.x, (y0 + y1) / 2 - 0.02, o.z), Q.setFromEuler(E.set(0, -o.a, Math.atan2(y1 - y0, 2 * o.h), 'YXZ')), U.set(2 * o.h / LARGO, 1, 1)); f.im.setMatrixAt(i, M); f.im.instanceMatrix.needsUpdate = true; }
  const recoloca = (o) => { linea(o); quita(o); if (!o.fila.fuera) addSeg(o.s); }; // al quedarse quieta se apunta en la casilla que le toca
  const acompana = (f) => f.sigue.forEach((q) => { const d = q.o.a - q.o.a0, c = Math.cos(d), s = Math.sin(d), x = q.o.x + q.dx * c - q.dz * s, z = q.o.z + q.dx * s + q.dz * c; q.G.position.set(x, ground(x, z), z); q.G.rotation.y = q.r - d; });
  function empuja(o, nx, nz, v, x, z, id) { const p = v * AJ.empuja * (PESO[id] || 1), c = Math.cos(o.a), s = Math.sin(o.a), t = Math.max(-1, Math.min(1, ((x - o.x) * c + (z - o.z) * s) / o.h)); o.vx -= nx * p; o.vz -= nz * p; o.w += t * (c * -nz - s * -nx) * p * 0.8; o.w = Math.max(-3, Math.min(3, o.w)); o.vivo = o.movida = viva = true; }
  // engancha dos piezas seguidas: si el pasador tira, se reparte entre las dos (también girando)
  function engancha(A, B) {
    const ca = Math.cos(A.a) * A.h, sa = Math.sin(A.a) * A.h, cb = -Math.cos(B.a) * B.h, sb = -Math.sin(B.a) * B.h, dx = B.x + cb - A.x - ca, dz = B.z + sb - A.z - sa, l = Math.hypot(dx, dz); if (l < HOLGURA) return;
    const nx = dx / l, nz = dz / l, I = 12 / (LARGO * LARGO), ta = ca * nz - sa * nx, tb = cb * nz - sb * nx, wa = 1 + ta * ta * I, wb = 1 + tb * tb * I, k = (l - HOLGURA) / (wa + wb);
    A.x += nx * k; A.z += nz * k; A.a += ta * I * k; B.x -= nx * k; B.z -= nz * k; B.a -= tb * I * k; if (k > 0.002) A.vivo = B.vivo = A.movida = B.movida = true;
  }
  const muda = (o) => Math.hypot(o.x - o.x0, o.z - o.z0);
  return {
    filas: F,
    // las filas marcadas «soloContrario» solo existen, y solo chocan, cuando se corre al revés
    sentido(inv) { F.forEach((f, i) => { if (!filas[i].soloContrario) return; f.fuera = !inv; f.im.visible = !!inv; f.L.forEach((o) => { Object.assign(o, { x: o.x0, z: o.z0, a: o.a0, vx: 0, vz: 0, w: 0, vivo: false, movida: false }); recoloca(o); }); f.L.forEach((o, k) => pinta(f, k)); }); },
    // v: a cuánto se le echa encima el coche; (nx, nz): de la barrera al coche. null: aguanta como un muro; { v }: cuánto golpe se lleva el coche (0 si ya se ha contado en este cuadro)
    golpe(s, nx, nz, v, x, z, id) { const o = s.bar; if (v < AJ.minimo) return null; if (o.f === cuadro) return { v: 0, quita: 0 }; o.f = cuadro; empuja(o, nx, nz, v, x, z, id); return { v: v * AJ.blanda, quita: 1 - AJ.queda }; },
    // un coche dando vueltas de campana: la física del vuelco ya lo para contra la barrera; aquí solo se la lleva por delante
    rueda(x, z, vx, vz, id) { for (const f of F) if (!f.fuera) for (const o of f.L) { if (o.f > cuadro - 12 || Math.abs(o.x - x) > 4 || Math.abs(o.z - z) > 4) continue; const c = Math.cos(o.a), s = Math.sin(o.a), nx = -s * o.lado, nz = c * o.lado, t = (x - o.x) * c + (z - o.z) * s, d = (x - o.x) * nx + (z - o.z) * nz, v = -(vx * nx + vz * nz); if (Math.abs(t) < o.h + 0.6 && d > -0.3 && d < 1.5 && v > AJ.minimo) { o.f = cuadro; empuja(o, nx, nz, v * 0.8, x, z, id); } } },
    paso(dt) {
      cuadro++; if (!viva || dt <= 0) return; dt = Math.min(dt, 0.05); const n = Math.ceil(dt / 0.017), h = dt / n; viva = false;
      for (const f of F) { const L = f.L; if (!L.some((o) => o.vivo)) continue; const antes = L.map((o) => o.vivo);
        for (let k = 0; k < n; k++) {
          for (const o of L) { o.px = o.x; o.pz = o.z; o.pa = o.a; if (!o.vivo) continue; const v = Math.hypot(o.vx, o.vz), q = v > 0 ? Math.max(0, 1 - (AJ.roce + AJ.freno * muda(o)) * h / v) : 0; o.vx *= q; o.vz *= q; o.w = Math.sign(o.w) * Math.max(0, Math.abs(o.w) * (1 - 2 * h) - 6 * h); o.x += o.vx * h; o.z += o.vz * h; o.a += o.w * h; }
          for (let it = 0; it < 6; it++) { if (it & 1) for (let i = L.length - 2; i >= 0; i--) engancha(L[i], L[i + 1]); else for (let i = 0; i + 1 < L.length; i++) engancha(L[i], L[i + 1]); }
          for (const o of L) if (o.vivo) { o.vx = (o.x - o.px) / h; o.vz = (o.z - o.pz) / h; o.w = (o.a - o.pa) / h; }
        }
        L.forEach((o, i) => { if (!o.vivo && !antes[i]) return; if (Math.hypot(o.vx, o.vz) < 0.06 && Math.abs(o.w) < 0.08) { o.vx = o.vz = o.w = 0; o.vivo = false; recoloca(o); } else { viva = true; linea(o); } pinta(f, i); }); acompana(f); }
    },
    limpia() { for (const f of F) { let t = false; f.L.forEach((o, i) => { if (!o.movida) return; t = true; Object.assign(o, { x: o.x0, z: o.z0, a: o.a0, vx: 0, vz: 0, w: 0, vivo: false, movida: false }); recoloca(o); pinta(f, i); }); if (t) acompana(f); } viva = false; },
  };
}
