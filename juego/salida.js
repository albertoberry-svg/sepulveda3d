// Salida como en un rally de verdad (Alberto, 25-12-2026): el coche aparece unos 25 m antes, el piloto se coloca en la línea y él mismo pide la cuenta atrás.
// La línea está donde antes arrancaba el coche, para que los récords sigan siendo comparables. Aquí: la línea pintada, su luz y saber si el coche está bien puesto; el turno lo lleva juego.js (fase «sale»).
import * as THREE from 'three';
import { LIGERO } from './ligero.js?v=2';
export function crearSalida({ scene, CIR, NC, ground }) {
  const k = NC - 3, a = [CIR[k * 2], CIR[k * 2 + 1]], b = [CIR[(k + 1) % NC * 2], CIR[(k + 1) % NC * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [-T[1], T[0]], AV = 2.25; // la línea queda AV metros por delante del centro del coche
  const P = (x, y) => [a[0] + T[0] * (AV + x) + N[0] * y, a[1] + T[1] * (AV + x) + N[1] * y], W = 6.6, L = 0.42, G = new THREE.Group(); G.name = 'salida';
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; { const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 64); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.globalAlpha = 0.15 + Math.random() * 0.4; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 64, 2 + Math.random() * 9, 1 + Math.random() * 3, Math.random() * 3, 0, 7); g.fill(); } }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = LIGERO ? 4 : 16;
  const mL = new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffc400, emissiveMap: tx, emissiveIntensity: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, roughness: 0.7 });
  const ge = new THREE.PlaneGeometry(W, L, 24, 2), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const q = P(p.getY(i) + L / 2, p.getX(i)); p.setXYZ(i, q[0], ground(...q) + 0.03, q[1]); } ge.computeVertexNormals(); { const n = ge.attributes.normal; if (n.getY(0) < 0) { const I = ge.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; ge.computeVertexNormals(); } }
  const m = new THREE.Mesh(ge, mL); m.receiveShadow = true; m.renderOrder = 2; m.userData.pinta = true; G.add(m);
  // cortina de luz baja, solo mientras te colocas: desde la cabina la pintura casi no se ve
  const c2 = document.createElement('canvas'); c2.width = 4; c2.height = 64; { const g = c2.getContext('2d'), q = g.createLinearGradient(0, 64, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.3, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); }
  const mZ = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), color: 0xffc400, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), gz = new THREE.PlaneGeometry(W, 0.6, 12, 1), z = gz.attributes.position;
  for (let i = 0; i < z.count; i++) { const q = P(L / 2, z.getX(i)); z.setXYZ(i, q[0], ground(...q) + 0.03 + (z.getY(i) + 0.3), q[1]); } const luz = new THREE.Mesh(gz, mZ); luz.renderOrder = 3; luz.userData.pinta = true; luz.visible = false; G.add(luz); scene.add(G);
  return { grupo: G, T, P,
    // falta: metros del morro a la línea; b: a qué lado; g: cuánto está torcido; listo: parado, derecho y pegado a la línea
    donde(x, zc, th, largo, v = 0) { const dx = x - a[0], dz = zc - a[1], f = AV - (dx * T[0] + dz * T[1]) - largo / 2, d = dx * N[0] + dz * N[1], g = Math.acos(Math.max(-1, Math.min(1, Math.cos(th) * T[0] + Math.sin(th) * T[1]))); return { falta: f, b: d, g, listo: f > -0.6 && f < 2.4 && Math.abs(d) < 2.6 && g < 0.30 && v < 0.45, cerca: f > -0.6 && f < 2.4, perdido: f > 45 || f < -9 || Math.abs(d) > 11 }; },
    paso(t, activo, listo) { luz.visible = activo; if (!activo) { mL.emissiveIntensity = 0; return; } const q = listo ? 1 : 0.55 + 0.45 * Math.sin(t * 5.5); mZ.color.setHex(listo ? 0x2fe060 : 0xffc400); mL.emissive.setHex(listo ? 0x1fd04e : 0xffb400); mZ.opacity = 0.65 * q; mL.emissiveIntensity = 0.8 * q; } };
}
