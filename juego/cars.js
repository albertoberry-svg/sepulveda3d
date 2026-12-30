// Coches del juego: ajustes de conducción y modelos low-poly (sin marcas ni licencias).
import * as THREE from 'three';
import { pixText } from './font.js?v=54';
import { REAL, lamb as lambE } from './estilo.js?v=54';

// El id interno 'utilitario' se conserva: de él cuelgan los récords y la liebre ya guardados. Los coches nuevos se añaden aquí.
export const CARS = [
  { id: 'utilitario', nombre: 'HYUNDAI i20 N', desc: 'Pequeño y ágil: poca punta, mucho agarre en las calles estrechas.', color: 0x8d9094, acento: 0x1b2a5c, vmax: 31, vmaxOff: 15, acc: 19, grip: 8.8, gripOff: 4.6, dragOff: 1.8, giro: 1.15, stats: [2, 2, 5, 3], tipo: 'hatch', num: '06' },
  { id: 'sierra', nombre: 'FORD SIERRA RS COSWORTH', desc: 'Grupo A de 1987. Propulsión trasera: se conduce con el acelerador.', color: 0xf1f0ea, acento: 0x1a3fa0, vmax: 40, vmaxOff: 16, acc: 25, grip: 6.7, gripOff: 3.8, dragOff: 1.9, giro: 1.05, stats: [5, 4, 3, 2], tipo: 'rally', num: '87' },
  { id: 'yaris', nombre: 'TOYOTA GR YARIS RALLY1', desc: 'WRC 2026: 380 CV, tracción total y una carga aerodinámica enorme.', color: 0xf1f0ea, acento: 0x1a2a5c, vmax: 56, vmaxOff: 24, acc: 31, grip: 10.5, gripOff: 5.4, dragOff: 1.6, giro: 1.10, stats: [5, 5, 5, 5], tipo: 'hatch', num: '17' },
  { id: 'mini', nombre: 'MINI COOPER S 1275', desc: 'Montecarlo, años 60. 650 kg, tracción delantera y muy poca punta: gana en las curvas.', color: 0x9b1218, acento: 0xeee6d0, vmax: 34, vmaxOff: 17, acc: 16, grip: 9.4, gripOff: 5.4, dragOff: 1.5, giro: 1.30, stats: [1, 2, 5, 5], tipo: 'hatch', num: '64' },
  { id: 'c15', nombre: 'CITROËN C15 1.8 D CORREOS', desc: 'Furgoneta de reparto de 1995: 60 CV diésel, 945 kg y una caja alta. Se tumba, levanta la rueda de atrás y llega siempre. Tecla F: telemetría.', color: 0xf7c600, acento: 0x00338d, vmax: 37, vmaxOff: 18, acc: 9, grip: 7.6, gripOff: 5.2, dragOff: 1.5, giro: 1.05, stats: [1, 1, 2, 4], tipo: 'hatch', num: '15' },
  { id: 'raid', nombre: 'PEUGEOT 205 T16 GRAND RAID', desc: 'París-Dakar 1987. 390 CV, tracción total y 32 cm de suspensión: se traga los saltos y el campo.', color: 0xf0aa14, acento: 0x14225c, vmax: 58, vmaxOff: 34, acc: 27, grip: 8.6, gripOff: 6.8, dragOff: 1.0, giro: 1.00, stats: [5, 4, 3, 5], tipo: 'hatch', num: '205' },
  { id: 'raptor', nombre: 'YAMAHA RAPTOR 700R DAKAR', desc: 'Quad 4x2 de rally raid: 62 CV, 235 kg y el piloto descolgándose en cada curva. El espacio es el pedal trasero: bloquea el eje y lo cruza.', color: 0xe9e9e4, acento: 0x0a2a8c, vmax: 43, vmaxOff: 36, acc: 22, grip: 7.6, gripOff: 6.6, dragOff: 1.0, giro: 1.25, stats: [3, 4, 2, 5], tipo: 'hatch', num: '198' },
];
export const STAT_NAMES = ['VELOCIDAD', 'ACELERACIÓN', 'AGARRE', 'CAMPO'];

// caja redondeada (solo estilo realista): caja subdividida cuyos vértices se acercan a una esfera de radio r en las esquinas
const rbox = (w, h, d, r = 0.12) => { if (!REAL) return new THREE.BoxGeometry(w, h, d); const g = new THREE.BoxGeometry(w, h, d, 6, 4, 6), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); } g.computeVertexNormals(); return g; };
const taper = (g, front, rear) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) + (p.getX(i) > 0 ? -front : rear)); g.computeVertexNormals(); return g; };
const numTex = (num, bg, fg) => { const c = document.createElement('canvas'); c.width = 24; c.height = 16; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 24, 16); g.fillStyle = '#fff'; g.beginPath(); g.arc(12, 8, 7, 0, 7); g.fill(); pixText(g, num, 12 - 5, 4, 1, fg); pixText(g, num, 12 - 5, 4, 1, fg); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };


// ---------------------------------------------------------------- modelo realista: silueta extruida y suavizada + cristales, pilares, faros, pasos de rueda y barro
const txt2 = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const PERF = { rally: { f: [0.27, 0.17, 0.24, 0.17, 0.15], belt: 0.86, roof: 1.36, L: 4.15, W: 1.84, R: 0.37 }, hatch: { f: [0.22, 0.15, 0.30, 0.20, 0.13], belt: 0.84, roof: 1.42, L: 3.6, W: 1.7, R: 0.33 }, suv: { f: [0.2, 0.12, 0.4, 0.1, 0.18], belt: 1.02, roof: 1.62, L: 4.35, W: 1.95, R: 0.44 }, sport: { f: [0.36, 0.2, 0.18, 0.14, 0.12], belt: 0.72, roof: 1.14, L: 4.45, W: 1.86, R: 0.36 } };
export function buildCarReal(cfg) {
  const T = cfg.tipo, P = PERF[T], { L, W, belt, roof, R } = P, car = new THREE.Group(), wheels = [], parts = {};
  const f = P.f, xN = L / 2, xA = xN - f[0] * L, x2 = xA - f[1] * L, x3 = x2 - f[2] * L, xD = x3 - f[3] * L, xT = -L / 2;
  const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const plain = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, metalness: o.m === undefined ? 0.5 : o.m, roughness: o.r === undefined ? 0.3 : o.r, clearcoat: o.cc || 0, clearcoatRoughness: 0.15 });
  const paintPlain = plain(cfg.color, { cc: 1 }), trim = plain(cfg.acento, { r: 0.4, m: 0.2 }), dark = plain(0x14161a, { r: 0.6, m: 0.2 }), glass = plain(0x16222e, { r: 0.05, m: 0.95, cc: 1 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; car.add(m); return m; };
  const smooth = (pts, it = 2) => { let a = pts.map((q) => [q[0], q[1]]); for (let k = 0; k < it; k++) { const b = []; for (let i = 0; i < a.length; i++) { const p0 = a[i], p1 = a[(i + 1) % a.length]; b.push([0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]], [0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]]); } a = b; } return a.map((q) => new THREE.Vector2(q[0], q[1])); };
  const ext = (shape, depth, bev, seg = 3) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: seg, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return g; };
  // carrocería inferior (capó, laterales, cola)
  const bodyPts = [[xN, 0.36], [xN + 0.04, 0.55], [xN - 0.25 * f[0] * L, belt - 0.1], [xA + 0.1, belt - 0.02], [xA, belt], [(xA + xD) / 2, belt + 0.01], [xD, belt + 0.02], [xT + 0.12, belt], [xT, belt - 0.12], [xT - 0.01, 0.52], [xT + 0.04, 0.34], [(xN + xT) / 2, 0.3]];
  const bg = ext(new THREE.Shape(smooth(bodyPts, 2)), W - 0.16, 0.08, 3); const bp = bg.attributes.position, cl = new Float32Array(bp.count * 3), c0 = new THREE.Color(cfg.color), dust = new THREE.Color(0x8d7b5f), tc = new THREE.Color();
  for (let i = 0; i < bp.count; i++) { const t = Math.max(0, Math.min(1, (0.66 - bp.getY(i)) / 0.38)) * 0.7; tc.copy(c0).lerp(dust, t); cl[i * 3] = tc.r; cl[i * 3 + 1] = tc.g; cl[i * 3 + 2] = tc.b; }
  bg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); bg.computeVertexNormals(); add(bg, paintMat, 0, 0, 0);
  // cabina: cristal + techo + pilares
  const gs = new THREE.Shape([new THREE.Vector2(xA + 0.04, belt + 0.01), new THREE.Vector2(x2 + 0.05, roof - 0.05), new THREE.Vector2(x3 - 0.05, roof - 0.05), new THREE.Vector2(xD - 0.02, belt + 0.01)]);
  add(ext(gs, W * 0.78, 0.07, 3), glass, 0, 0, 0);
  const rl = x2 - x3 + 0.5; add(ext(new THREE.Shape([new THREE.Vector2(x2 + 0.15, roof - 0.045), new THREE.Vector2(x2 + 0.05, roof + 0.04), new THREE.Vector2(x3 - 0.05, roof + 0.04), new THREE.Vector2(x3 - 0.2, roof - 0.045)]), W * 0.7, 0.05, 2), T === 'rally' ? trim : paintPlain, 0, 0, 0);
  const pillar = (xa, ya, xb, yb, z, w = 0.09) => { const d = Math.hypot(xb - xa, yb - ya), m = add(new THREE.BoxGeometry(d, 0.07, w), paintPlain, (xa + xb) / 2, (ya + yb) / 2, z); m.rotation.z = Math.atan2(yb - ya, xb - xa); };
  [-1, 1].forEach((s) => { pillar(xA + 0.02, belt, x2 + 0.1, roof - 0.04, s * W * 0.405); pillar(xD, belt, x3 - 0.1, roof - 0.04, s * W * 0.405); });
  add(new THREE.BoxGeometry(0.1, roof - belt - 0.03, W * 0.82), paintPlain, (x2 + x3) / 2, (roof + belt) / 2, 0); // pilar B
  // bajos, parachoques, parrilla, faros, pilotos
  add(new THREE.BoxGeometry(L * 0.62, 0.13, W + 0.02), dark, 0, 0.27, 0);
  add(new THREE.BoxGeometry(0.2, 0.2, W - 0.12), dark, xN - 0.02, 0.4, 0); add(new THREE.BoxGeometry(0.2, 0.2, W - 0.12), dark, xT + 0.02, 0.4, 0);
  add(new THREE.BoxGeometry(0.06, 0.16, W * 0.4), dark, xN + 0.0, 0.56, 0);
  [-1, 1].forEach((sd) => {
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 14).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff6d2 }), xN - 0.04, 0.62, sd * (W / 2 - 0.3));
    parts[sd > 0 ? 'tailR' : 'tailL'] = add(new THREE.BoxGeometry(0.06, 0.13, 0.4), new THREE.MeshBasicMaterial({ color: 0x7a1010 }), xT + 0.0, belt - 0.12, sd * (W / 2 - 0.3));
    add(new THREE.BoxGeometry(0.3, 0.12, 0.16), paintPlain, xA - 0.1, belt + 0.1, sd * (W / 2 + 0.1)); // retrovisor
    [xA - 0.65, xD + 0.45].forEach((xx) => add(new THREE.BoxGeometry(0.014, 0.5, 0.02), dark, xx, belt - 0.26, sd * (W / 2 + 0.05))); // juntas de puerta
    add(new THREE.BoxGeometry(0.16, 0.035, 0.03), trim, (xA + x2) / 2 - 0.1, belt - 0.1, sd * (W / 2 + 0.06));
  });
  // pasos de rueda, ruedas
  const wp = [[L * 0.32, 1], [L * 0.32, -1], [-L * 0.31, 1], [-L * 0.31, -1]];
  wp.forEach(([x, sd], i) => {
    add(new THREE.CylinderGeometry(R + 0.09, R + 0.09, W + 0.03, 24).rotateX(Math.PI / 2), plain(0x090a0c, { r: 0.9, m: 0 }), x, R, 0);
    const piv = new THREE.Group(); piv.position.set(x, R, sd * (W / 2 - 0.05)); const spin = new THREE.Group(); piv.add(spin);
    const ww = T === 'suv' ? 0.34 : 0.28, tire = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ww, 26).rotateX(Math.PI / 2), plain(0x0e0e10, { r: 0.92, m: 0 })); tire.castShadow = true; spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, ww + 0.02, 18).rotateX(Math.PI / 2), plain(0xd5d5d8, { r: 0.22, m: 1 })); spin.add(rim);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(R * 1.05, 0.035, ww + 0.04), plain(0x3a3a3e, { r: 0.5, m: 0.8 })); sp.rotation.z = k * Math.PI / 5; spin.add(sp); }
    car.add(piv); wheels.push({ piv, spin, front: i < 2, R });
  });

  // ---- detalles: rejilla, antinieblas, limpiaparabrisas, manillas, aletines, ventilaciones, escape, matrícula y pegatinas del estudio
  const light = plain(0xcfd2d6, { r: 0.35, m: 0.6 });
  for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.04, 0.022, W * 0.36), light, xN + 0.035, 0.49 + k * 0.05, 0);
  [-1, 1].forEach((sd) => {
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), xN - 0.01, 0.38, sd * (W / 2 - 0.22));
    const wp = add(new THREE.BoxGeometry(0.02, 0.018, 0.5), dark, xA - 0.1, belt + 0.07, sd * 0.28); wp.rotation.y = sd * 0.12;
    add(new THREE.BoxGeometry(0.15, 0.03, 0.035), light, xA - 0.95, belt - 0.12, sd * (W / 2 + 0.065)); add(new THREE.BoxGeometry(0.15, 0.03, 0.035), light, xD + 0.8, belt - 0.12, sd * (W / 2 + 0.065));
    add(new THREE.BoxGeometry(L * 0.5, 0.03, 0.03), light, 0, belt - 0.02, sd * (W / 2 + 0.045)); // línea de cintura
    add(new THREE.BoxGeometry(0.05, 0.05, 0.4), new THREE.MeshBasicMaterial({ color: 0xe8e8e8 }), xT - 0.005, 0.5, sd * (W / 2 - 0.65)); // marcha atrás
  });
  [[L * 0.32, 1], [L * 0.32, -1], [-L * 0.31, 1], [-L * 0.31, -1]].forEach(([x, sd]) => add(new THREE.BoxGeometry(R * 2 + 0.34, 0.09, 0.16), T === 'rally' ? trim : paintPlain, x, R * 2 + 0.03, sd * (W / 2 - 0.03))); // aletines
  const plate = txt2(128, 40, (g, w, h) => { g.fillStyle = '#f4f0dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#222'; g.font = '900 24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cfg.matricula || '4821 KLM', w / 2, h / 2 + 1); g.fillStyle = '#1a56c0'; g.fillRect(3, 3, 14, h - 6); });
  { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), new THREE.MeshBasicMaterial({ map: plate })); pl.position.set(xT - 0.012, 0.52, 0); pl.rotation.y = -Math.PI / 2; car.add(pl); const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), new THREE.MeshBasicMaterial({ map: plate })); pf.position.set(xN + 0.05, 0.36, 0); pf.rotation.y = Math.PI / 2; car.add(pf); }
  [-1, 1].forEach((sd) => add(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 10).rotateZ(Math.PI / 2), plain(0xa8a8ac, { r: 0.3, m: 0.9 }), xT - 0.06, 0.3, sd * (W / 2 - 0.25)));
  if (T === 'rally' || T === 'sport') for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.05, 0.015, W * 0.3), dark, xN - 0.55 - k * 0.1, belt - 0.045 + k * 0.012, 0);
  if (!cfg.civil) { // pegatinas de patrocinador (estudio)
    const sp = txt2(256, 40, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(239,234,226,0.94)'; g.fillRect(0, 0, w, h); g.fillStyle = '#a98a5b'; g.fillRect(0, h - 5, w, 5); g.fillStyle = '#14130f'; g.font = "800 21px 'Arial Black', Impact, system-ui, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEBASTIÁN GIL ARQUITECTOS', w / 2, h / 2 - 2); });
    [-1, 1].forEach((sd) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.226), new THREE.MeshBasicMaterial({ map: sp })); pl.position.set(-0.2, 0.5, sd * (W / 2 + 0.032)); pl.rotation.y = sd > 0 ? 0 : Math.PI; car.add(pl); });
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.14), new THREE.MeshBasicMaterial({ map: sp })); hs.rotation.x = -Math.PI / 2; hs.rotation.z = Math.PI / 2; hs.position.set(xN - 0.9, belt - 0.025, 0); car.add(hs);
  }
  // extras por tipo
  if (T === 'rally') { // decoración azul y blanca: franjas de capó y maletero y faja lateral
    [-0.24, 0.24].forEach((z) => { const c = add(new THREE.BoxGeometry(xN - 0.15 - xA - 0.1, 0.02, 0.2), trim, (xN - 0.15 + xA + 0.1) / 2, belt - 0.015, z); c.rotation.z = -0.06; add(new THREE.BoxGeometry(xD - xT - 0.2, 0.02, 0.2), trim, (xD + xT) / 2, belt + 0.095, z); });
    [-1, 1].forEach((sd) => add(new THREE.BoxGeometry(L * 0.5, 0.11, 0.02), trim, 0, belt - 0.11, sd * (W / 2 + 0.035)));
  }
  if (T === 'rally' || T === 'sport') { const hy = T === 'sport' ? belt + 0.1 : belt + 0.38; add(new THREE.BoxGeometry(0.55, 0.05, W * 0.94), dark, xT + 0.08, hy, 0); [-1, 1].forEach((sd) => add(new THREE.BoxGeometry(0.1, hy - belt + 0.02, 0.05), dark, xT + 0.14, (hy + belt) / 2 - 0.02, sd * W * 0.36)); }
  if (T === 'rally') { [-0.5, -0.17, 0.17, 0.5].forEach((z) => add(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 14).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff6d2 }), xN - 0.18, 0.76, z)); add(new THREE.BoxGeometry(0.5, 0.14, 0.34), dark, x2 - 0.1, roof + 0.1, 0); add(new THREE.BoxGeometry(0.5, 0.05, W * 0.7), trim, xA - 0.45, belt + 0.002, 0); }
  if (T === 'suv') { add(new THREE.BoxGeometry((x2 - x3) * 0.9, 0.05, W * 0.78), dark, (x2 + x3) / 2, roof + 0.1, 0); [-0.55, -0.18, 0.18, 0.55].forEach((z) => add(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff6d2 }), x2 + 0.1, roof + 0.2, z)); [-1, 1].forEach((sd) => add(new THREE.BoxGeometry(L * 0.4, 0.06, 0.2), dark, 0, 0.36, sd * (W / 2 + 0.06))); }
  if (T === 'sport') add(new THREE.BoxGeometry(0.5, 0.04, 0.4), dark, xN - 0.6, belt - 0.14, 0);
  const nt = cfg.civil ? null : numTex(cfg.num, '#' + new THREE.Color(cfg.color).getHexString(), '#111');
  if (!cfg.civil) [-1, 1].forEach((sd) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ map: nt })); pl.position.set((xA + xD) / 2 - 0.1, belt - 0.3, sd * (W / 2 + 0.03)); pl.rotation.y = sd > 0 ? 0 : Math.PI; car.add(pl); });
  return { group: car, wheels, parts, L, W };
}

let BLOB_TEX = null;
function sombraBlob(L, W) { // sombra de contacto suave bajo el coche: lo asienta sobre el asfalto
  if (!BLOB_TEX) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); BLOB_TEX = new THREE.CanvasTexture(cv); BLOB_TEX.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.9, W + 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  m.position.y = 0.06; m.renderOrder = 2; return m;
}
export function buildCar(cfg) {
  const o = buildCarBase(cfg); if (REAL) o.group.add(sombraBlob(o.L, o.W)); return o;
}
function buildCarBase(cfg) {
  if (REAL) return buildCarReal(cfg);
  const car = new THREE.Group(), wheels = [], parts = {};
  const lamb = (c, o) => lambE(c, o), basic = (c) => new THREE.MeshBasicMaterial({ color: c });
  const T = cfg.tipo, L = T === 'hatch' ? 3.5 : T === 'suv' ? 4.3 : T === 'sport' ? 4.4 : 4.1, W = T === 'hatch' ? 1.66 : T === 'suv' ? 1.95 : 1.84, bodyH = T === 'suv' ? 0.85 : T === 'sport' ? 0.5 : 0.6, yBody = (T === 'suv' ? 0.78 : 0.52);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; car.add(m); return m; };
  const paint = lamb(cfg.color, { r: 0.28, m: 0.5 }), trim = lamb(cfg.acento, { r: 0.4 }), dark = lamb(0x181a1d, { r: 0.6 }), glass = lamb(0x22313f, { r: 0.08, m: 0.9 });
  // carrocería
  add(taper(rbox(L, bodyH, W, 0.16), T === 'sport' ? 0.35 : 0.15, 0.1), paint, 0, yBody, 0);
  add(new THREE.BoxGeometry(L + 0.12, 0.22, W + 0.06), dark, 0, yBody - bodyH / 2 + 0.06, 0); // faldón
  // cabina
  const cl = T === 'hatch' ? L * 0.62 : T === 'suv' ? L * 0.62 : T === 'sport' ? L * 0.4 : L * 0.46, ch = T === 'suv' ? 0.72 : T === 'sport' ? 0.42 : 0.5, cx = T === 'sport' ? -0.35 : T === 'hatch' ? -0.1 : -0.25;
  add(taper(rbox(cl, ch, W * 0.9, 0.1), T === 'hatch' ? 0.35 : 0.65, T === 'hatch' ? 0.18 : 0.5), glass, cx, yBody + bodyH / 2 + ch / 2 - 0.02, 0);
  add(taper(rbox(cl * 0.82, 0.1, W * 0.84, 0.04), 0.5, 0.4), paint, cx - 0.04, yBody + bodyH / 2 + ch - 0.02, 0); // techo
  // capó y luces
  add(new THREE.BoxGeometry(0.1, 0.2, W - 0.2), dark, L / 2 + 0.02, yBody - 0.08, 0); // parachoques
  [-1, 1].forEach((s) => {
    add(new THREE.BoxGeometry(0.1, 0.17, 0.34), basic(0xfff2b0), L / 2 - 0.02, yBody + 0.06, s * (W / 2 - 0.3));
    parts[s > 0 ? 'tailR' : 'tailL'] = add(new THREE.BoxGeometry(0.1, 0.15, 0.32), new THREE.MeshBasicMaterial({ color: 0x7a1010 }), -L / 2 + 0.02, yBody + 0.08, s * (W / 2 - 0.28));
    add(new THREE.BoxGeometry(0.34, 0.1, 0.14), paint, 0.3, yBody + bodyH / 2 + 0.06, s * (W / 2 + 0.12)); // retrovisores
  });
  // franja y dorsal
  add(new THREE.BoxGeometry(L * 0.7, 0.02, 0.28), trim, -0.1, yBody + bodyH / 2 + 0.005, 0);
  const nt = numTex(cfg.num, '#' + new THREE.Color(cfg.color).getHexString(), '#111');
  [-1, 1].forEach((s) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ map: nt })); pl.position.set(-0.15, yBody + 0.02, s * (W / 2 + 0.005)); pl.rotation.y = s > 0 ? 0 : Math.PI; car.add(pl); });
  // extras por tipo
  if (T === 'rally' || T === 'sport') { // alerón
    add(new THREE.BoxGeometry(0.5, 0.06, W * 0.95), dark, -L / 2 + 0.05, yBody + bodyH / 2 + (T === 'sport' ? 0.28 : 0.55), 0);
    [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.1, T === 'sport' ? 0.28 : 0.55, 0.06), dark, -L / 2 + 0.1, yBody + bodyH / 2 + (T === 'sport' ? 0.14 : 0.27), s * W * 0.38));
  }
  if (T === 'rally') [-0.45, -0.15, 0.15, 0.45].forEach((z) => add(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 6).rotateZ(Math.PI / 2), basic(0xfff2b0), L / 2 - 0.25, yBody + 0.18, z * 1.0)); // faros auxiliares
  if (T === 'suv') { // baca con focos
    add(new THREE.BoxGeometry(cl * 0.8, 0.06, W * 0.8), dark, cx - 0.05, yBody + bodyH / 2 + ch + 0.08, 0);
    [-0.5, -0.17, 0.17, 0.5].forEach((z) => add(new THREE.BoxGeometry(0.12, 0.12, 0.2), basic(0xfff2b0), cx + cl * 0.3, yBody + bodyH / 2 + ch + 0.18, z * 1.0));
  }
  if (T === 'hatch') add(new THREE.BoxGeometry(0.1, 0.12, 0.5), basic(0xffffff), -L / 2 - 0.02, yBody - 0.02, 0); // matrícula
  // ruedas
  const R = T === 'suv' ? 0.42 : 0.36, ww = T === 'suv' ? 0.34 : 0.28, wheelPos = [[L * 0.32, 1], [L * 0.32, -1], [-L * 0.31, 1], [-L * 0.31, -1]];
  wheelPos.forEach(([x, s], i) => {
    const piv = new THREE.Group(); piv.position.set(x, R, s * (W / 2 - 0.05)); const spin = new THREE.Group(); piv.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ww, REAL ? 20 : 10).rotateX(Math.PI / 2), lamb(0x111111, { r: 0.95 })); tire.castShadow = true; spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, ww + 0.02, REAL ? 14 : 6).rotateX(Math.PI / 2), lamb(0xcfcfcf, { r: 0.25, m: 0.9 })); spin.add(rim);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(R * 0.9, 0.04, ww + 0.03), lamb(0x555555)); spin.add(hub);
    car.add(piv); wheels.push({ piv, spin, front: i < 2, R });
  });
  return { group: car, wheels, parts, L, W };
}
