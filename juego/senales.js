// Señalización a tamaño real según la norma española: paneles direccionales de 80 × 40 cm, triángulo P-13 de 90 cm, hitos de arista y bionda metálica.
import * as THREE from 'three';
import { une, instancias } from './mallas.js?v=2';
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const R = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const uso = (g, w, h) => { for (let i = 0; i < 40; i++) { const x = R() * w, l = h * (0.2 + R() * 0.6), y = R() * h; const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(60,55,45,${0.05 + R() * 0.10})`); q.addColorStop(1, 'rgba(60,55,45,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + R() * 5, l); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(80,72,58,${R() * 0.22})`; g.beginPath(); g.arc(R() * w, h - R() * R() * h * 0.5, 0.6 + R() * 2.4, 0, 7); g.fill(); } };
function redonda(ps, r) { const s = new THREE.Shape(), n = ps.length; ps.forEach((p, i) => { const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), A = [p[0] + u[0] / lu * r, p[1] + u[1] / lu * r], B = [p[0] + v[0] / lv * r, p[1] + v[1] / lv * r]; if (i) s.lineTo(...A); else s.moveTo(...A); s.quadraticCurveTo(p[0], p[1], ...B); }); s.closePath(); return s; }
function chapa(forma, w, h) { // cara con su dibujo y chapa plegada por detrás
  const c = new THREE.ShapeGeometry(forma, 6), p = c.attributes.position, u = c.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); c.translate(0, 0, 0.0165);
  return [c, new THREE.ExtrudeGeometry(forma, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.013)];
}
export const metalGalv = () => { const t = lienzo(256, 256, (g, w, h) => { g.fillStyle = '#a3a8ab'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 140 + R() * 55; g.fillStyle = `rgba(${v},${v + 3},${v + 5},.35)`; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 10, 2 + R() * 7, R() * 3, 0, 7); g.fill(); } uso(g, w, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.46, metalness: 0.65, side: THREE.DoubleSide }); };
export function crearSenales(scene, { paneles, avisos }, metal) {
  const PW = 0.80, PH = 0.40, TL = 0.90, TH = TL * 0.866, cara = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05 });
  const flecha = (dir) => lienzo(512, 256, (g, w, h) => { g.fillStyle = '#e9ebec'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d3f8f'; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 16); g.fill(); g.translate(w / 2, 0); g.scale(dir, 1); g.fillStyle = '#eceeee'; g.beginPath(); g.moveTo(-92, 26); g.lineTo(8, 26); g.lineTo(96, h / 2); g.lineTo(8, h - 26); g.lineTo(-92, h - 26); g.lineTo(-4, h / 2); g.closePath(); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); uso(g, w, h); });
  const curva = (dir) => lienzo(512, 444, (g, w, h) => {
    const tri = (k) => { const cx = w / 2, cy = h * 2 / 3; g.beginPath(); [[0, -h * 2 / 3], [w / 2, h / 3], [-w / 2, h / 3]].forEach(([x, y], i) => (i ? g.lineTo(cx + x * k, cy + y * k) : g.moveTo(cx + x * k, cy + y * k))); g.closePath(); };
    g.fillStyle = '#e9e9e6'; g.fillRect(0, 0, w, h); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#b3161b'; g.lineWidth = 20; tri(0.90); g.fill(); g.stroke(); g.fillStyle = g.strokeStyle = '#efefec'; g.lineWidth = 14; tri(0.60); g.fill(); g.stroke();
    g.translate(w / 2, 0); g.scale(dir, 1); g.strokeStyle = g.fillStyle = '#121214'; g.lineWidth = 32; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-26, 382); g.lineTo(-26, 318); g.quadraticCurveTo(-26, 262, 24, 240); g.stroke(); g.beginPath(); g.moveTo(6, 196); g.lineTo(70, 222); g.lineTo(28, 278); g.closePath(); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); uso(g, w, h); });
  const fP = redonda([[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]], 0.03), fT = redonda([[-TL / 2, -TH / 2], [TL / 2, -TH / 2], [0, TH / 2]], 0.055), [cP, dP] = chapa(fP, PW, PH), [cT, dT] = chapa(fT, TL, TH);
  const brida = (y) => new THREE.BoxGeometry(0.13, 0.035, 0.05).translate(0, y, -0.035), atras = une([dP, brida(0.09), brida(-0.09)]), atrasT = une([dT, brida(0.02), brida(-0.25)]);
  [1, -1].forEach((d) => { const a = paneles.filter((q) => q[4] === d).map((q) => q.slice(0, 4)), b = avisos.filter((q) => q[4] === d).map((q) => q.slice(0, 4)); instancias(scene, cP, cara(flecha(d)), a); instancias(scene, cT, cara(curva(d)), b); });
  instancias(scene, atras, metal, paneles.map((q) => q.slice(0, 4))); instancias(scene, atrasT, metal, avisos.map((q) => q.slice(0, 4)));
  const palo = une([new THREE.BoxGeometry(0.08, 1, 0.04).translate(0, 0.5, 0)]), pl = [[paneles, PH / 2 + 0.02], [avisos, TH * 0.30]].flatMap(([l, e]) => l.map((q) => { const s = Math.sin(q[3]), c = Math.cos(q[3]), base = q[5] - 0.3; return [q[0] - s * 0.062, base, q[2] - c * 0.062, q[3], 1, q[1] + e - base, 1]; }));
  instancias(scene, palo, metal, pl);
}
// hito de arista: blanco, con franja negra inclinada y reflectante
export function crearHitos(scene, lista) { // [x, y, z, giro]
  const t = lienzo(64, 512, (g, w, h) => { g.fillStyle = '#dcddd8'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; g.beginPath(); g.moveTo(0, 92); g.lineTo(w, 62); g.lineTo(w, 186); g.lineTo(0, 216); g.fill(); g.fillStyle = '#d99a1c'; g.beginPath(); g.roundRect(20, 98, 24, 78, 4); g.fill(); uso(g, w, h); const q = g.createLinearGradient(0, h * 0.72, 0, h); q.addColorStop(0, 'rgba(84,72,54,0)'); q.addColorStop(1, 'rgba(84,72,54,.75)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const s = new THREE.Shape(); s.moveTo(-0.06, -0.15); s.lineTo(0.06, -0.15); s.lineTo(0.06, 0.93); s.quadraticCurveTo(0.055, 1.0, 0, 1.0); s.quadraticCurveTo(-0.055, 0.985, -0.06, 0.90); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 3 }).translate(0, 0, -0.022), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 0.14 + 0.5, p.getY(i));
  instancias(scene, g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), lista);
}
// bionda: banda en doble onda sobre postes
export function crearBiondas(scene, lista, metal) { // [x, y, z, giro, inclinación]
  const pf = [[-0.155, 0.0], [-0.135, 0.03], [-0.105, 0.075], [-0.06, 0.08], [-0.03, 0.035], [0, 0.012], [0.03, 0.035], [0.06, 0.08], [0.105, 0.075], [0.135, 0.03], [0.155, 0.0]], L = 8.06, P = [], N = [], U = [], I = [];
  pf.forEach(([y, z], i) => { const a = pf[Math.max(0, i - 1)], b = pf[Math.min(pf.length - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz); [-L / 2, L / 2].forEach((x, k) => { P.push(x, y, z); N.push(0, -dz / l, dy / l); U.push(k * 6, i / 10 * 0.5); }); if (i < pf.length - 1) { const q = i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } });
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setIndex(I);
  const pz = [b]; for (const x of [-3, -1, 1, 3]) { pz.push(new THREE.BoxGeometry(0.10, 1.15, 0.06).translate(x, -0.42, -0.07)); pz.push(new THREE.BoxGeometry(0.07, 0.16, 0.05).translate(x, 0, -0.015)); }
  instancias(scene, une(pz), metal, lista.map((q) => [q[0], q[1], q[2], q[3], 1, 1, 1, q[4]]));
}
