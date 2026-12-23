// Quiosco de prensa y recuerdos de la plaza («La Casita de Lucía»), modelado en Blender con las fotos de Alberto (taller_blender/quiosco/).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
export async function crearQuiosco(scene, [x, z, rot], ground) {
  const u = (n) => new URL(n, import.meta.url).href, [g, t] = await Promise.all([leeGlb(new GLTFLoader(), u('mat/quiosco.glb?v=1')), new THREE.TextureLoader().loadAsync(u(MAT + 'quiosco.webp?v=1'))]);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const G = new THREE.Group(); G.position.set(x, ground(x, z), z); G.rotation.y = rot; g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => { if (!o.isMesh) return; const v = o.material.name === 'vidrio', m = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ map: t, roughness: v ? 0.14 : 0.72, envMapIntensity: v ? 1 : 0.6 })); m.castShadow = m.receiveShadow = true; G.add(m); });
  scene.add(G); return G;
}
