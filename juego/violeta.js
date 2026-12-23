// La Violeta, C/ Sancho García 17-19: modelada en Blender mirando las fotos de Alberto (taller_blender/violeta/). El modelo ya viene en metros y orientado; su origen es (120, -9, 108).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { leeGlb } from './glb.js?v=3';

export const RC = '7421804VL3772S';
const O = [120, -9, 108], PLANTA = [[129.7, 112.6], [127.9, 111.7], [124.75, 112.18], [124.65, 111.25], [124.15, 111.35], [124.2, 112.2], [121.7, 112.6], [121.3, 111.7], [120.85, 111.85], [120.6, 112.1], [113.1, 103.2], [111.05, 100.65], [111.55, 100.2], [110.75, 99.25], [110.1, 99.5]];

export async function cargaVioleta() { return (await leeGlb(new GLTFLoader(), new URL('mat/violeta.glb?v=1', import.meta.url).href)).scene; }

export function ponVioleta(raiz, { scene, addSeg, cine }) {
  raiz.position.set(...O); raiz.updateMatrixWorld(true);
  raiz.traverse((o) => {
    if (!o.isMesh) return; const m = o.material, n = m.name.replace('violeta_', ''); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; m.side = THREE.DoubleSide;
    if (!cine) { o.material = new THREE.MeshLambertMaterial({ map: m.map, vertexColors: m.vertexColors, side: THREE.DoubleSide }); return; }
    m.envMapIntensity = n === 'ceramica' ? 0.9 : 0.7; m.color.setScalar({ ceramica: 1.9, enfoscado: 1.22, grano: 1.35, teja: 1.25 }[n] || 1.1); // con la luz de lluvia del juego quedaba más oscura que en las fotos
    for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8;
  });
  scene.add(raiz); for (let i = 1; i < PLANTA.length; i++) addSeg([...PLANTA[i - 1], ...PLANTA[i]]);
}
