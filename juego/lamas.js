// Carteles que solo se leen en el sentido en el que se corre (Alberto, 26-12-2026): por delante el anuncio y por detrás un cerramiento de lamas grises sobre su bastidor.
// Al cambiar de sentido el panel gira media vuelta sobre sus postes, así que siempre da la cara a quien llega.
import * as THREE from 'three';
import { une } from './mallas.js?v=2';

const caja = (a, b, c, x, y, z, giro = 0) => { const g = new THREE.BoxGeometry(a, b, c); if (giro) g.rotateX(giro); return g.translate(x, y, z); };
let mLama = null, mMarco = null; const HECHAS = new Map();
function mates() { if (mLama) return; mLama = new THREE.MeshStandardMaterial({ color: 0xc6cacd, roughness: 0.52, metalness: 0.18 }); mMarco = new THREE.MeshStandardMaterial({ color: 0x858b90, roughness: 0.55, metalness: 0.25 }); }
// lamas inclinadas, como las de una celosía, con su nervio de abajo; miran hacia -z
function geometrias(w, h) {
  const k = w.toFixed(2) + 'x' + h.toFixed(2); if (HECHAS.has(k)) return HECHAS.get(k); const L = [], M = [], b = Math.min(0.10, h * 0.07), hu = h - 2 * b, n = Math.max(3, Math.round(hu / (h > 1.5 ? 0.17 : 0.10))), p = hu / n, W = w - 2 * b;
  for (let i = 0; i < n; i++) { const y = -h / 2 + b + p * (i + 0.5); L.push(caja(W, p * 1.04, 0.012, 0, y, -0.185, -0.42), caja(W, 0.016, 0.03, 0, y - p * 0.44, -0.213)); }
  M.push(caja(w, h, 0.02, 0, 0, -0.145)); for (const s of [-1, 1]) M.push(caja(w, b, 0.095, 0, s * (h - b) / 2, -0.19), caja(b, h - 2 * b, 0.095, s * (w - b) / 2, 0, -0.19));
  const nv = Math.max(0, Math.round(w / 2.6) - 1); for (let i = 1; i <= nv; i++) M.push(caja(0.05, hu, 0.03, -w / 2 + w * i / (nv + 1), 0, -0.232)); // montantes por fuera de las lamas
  for (const s of [-1, 1]) M.push(caja(w, 0.05, 0.30, 0, s * (h / 2 - 0.025), -0.01), caja(0.05, h, 0.30, s * (w / 2 - 0.025), 0, -0.01)); // canto, que tapa los postes
  const r = [une(L), une(M)]; HECHAS.set(k, r); return r;
}
export function trasera(w, h, fondo = 1) { mates(); const G = new THREE.Group(), [a, b] = geometrias(w, h); for (const [g, m] of [[a, mLama], [b, mMarco]]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); } G.scale.z = fondo; return G; }
// c: { x, y, z } centro del panel, en la línea de los postes; hacia: vector [x, z] del que llega en el sentido de siempre
export function crearCartel({ scene, w, h, mat, x, y, z, hacia, alSentido }) {
  const G = trasera(w, h), cara = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), mat); mat.side = THREE.FrontSide; mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -8; /* que de lejos no parpadee con el bastidor */ cara.position.z = 0.146; G.add(cara); G.name = 'cartel'; const g0 = Math.atan2(hacia[0], hacia[1]); G.position.set(x, y, z);
  const pon = (inv) => { G.rotation.y = g0 + (inv ? Math.PI : 0); G.updateMatrix(); G.updateMatrixWorld(true); }; pon(false); scene.add(G); alSentido?.(pon); return G;
}
