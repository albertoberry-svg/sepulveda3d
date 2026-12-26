// Los dos cruces donde yendo en sentido contrario se dudaba de por dónde seguía la carrera (Alberto, 26-12-2026): barreras de plástico rojas y blancas que cierran la calle que no es,
// paneles direccionales de cara al que llega al revés y balizas ámbar. Sirven igual en el sentido de siempre: cierran el mismo ramal. Las barreras las pone barreras.js, que se mueven al chocar.
import * as THREE from 'three';
import { trasera } from './lamas.js?v=3';

// linea: por dónde van las barreras (metros del mundo); paneles: [x, z, de dónde llega el coche x, z]; gira: hacia dónde manda la flecha (-1 izquierda)
const CRUCES = [
  { linea: [[-318.4, 88.7], [-313.2, 89.4], [-307.6, 90.9]], paneles: [[-315.6, 88.5], [-310.6, 89.5]], llega: [-296, 95.5], gira: -1 },
  { linea: [[-778.6, -71.2], [-787.2, -70.6], [-796.4, -70.5]], paneles: [[-781.6, -71.7], [-790.6, -71.3]], llega: [-762, -66], gira: -1 },
];
export function crearCruces({ scene, ground }) {
  const PAN = [];
  // paneles TB-1: chevrones rojos sobre blanco
  const tex = (d) => { const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'); g.fillStyle = '#f0f0ec'; g.fillRect(0, 0, 768, 384); g.fillStyle = '#cf1f1a'; if (d < 0) { g.translate(768, 0); g.scale(-1, 1); } for (let x = -110; x < 768; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 118, 0); g.lineTo(x + 246, 192); g.lineTo(x + 118, 384); g.lineTo(x, 384); g.lineTo(x + 128, 192); g.closePath(); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = '#cf1f1a'; g.lineWidth = 14; g.strokeRect(7, 7, 754, 370); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const W = 1.75, H = 0.86, foco = new THREE.MeshBasicMaterial({ color: 0xffa000 }), foco2 = foco.clone(), mP = new THREE.MeshStandardMaterial({ color: 0x9aa0a5, roughness: 0.5, metalness: 0.4 });
  for (const c of CRUCES) { const t = tex(c.gira), mt = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.10, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 });
    c.paneles.forEach(([x, z], i) => { const G = new THREE.Group(), y = ground(x, z), cara = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.02, H - 0.02), mt), d = trasera(W, H, 0.42); d.position.y = cara.position.y = 1.62; cara.position.z = 0.064; G.add(d, cara); for (const q of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.05), mP); p.position.set(q, 1.02, 0); p.castShadow = true; G.add(p); const pie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.8), mP); pie.position.set(q, 0.05, 0); G.add(pie); }
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.09, 20).rotateX(Math.PI / 2), i % 2 ? foco2 : foco); f.position.set(0, 2.17, 0.02); G.add(f); G.position.set(x, y, z); G.rotation.y = Math.atan2(c.llega[0] - x, c.llega[1] - z); G.name = 'cruce_panel'; scene.add(G); (c.pan = c.pan || []).push(G); PAN.push(G); }); }
  return { filas: CRUCES.map((c) => ({ pts: c.linea, via: c.llega, sigue: c.pan })), PAN, paso(t) { const a = t % 1.1 < 0.5; foco.color.setRGB(...(a ? [3.4, 1.7, 0.1] : [0.22, 0.11, 0.02])); foco2.color.setRGB(...(a ? [0.22, 0.11, 0.02] : [3.4, 1.7, 0.1])); } };
}
