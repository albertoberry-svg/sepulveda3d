// Los coches de la Guardia Civil y la ambulancia del SAMUR, modelados en Blender (taller_blender/emergencias/). ambiente.js dice dónde van y hace
// parpadear sus luces (materiales mA y mB); aquí se cargan y se ponen. Vienen en metros, con el morro hacia +x y los colores en los vértices.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { leeGlb } from './glb.js?v=3';

export async function crearEmergencias(scene, lista, cine) { // lista: {tipo: 'guardia' | 'samur', m: Matrix4, mA, mB}
  const L = new GLTFLoader(), MAT = {}, sitios = [];
  for (const tipo of new Set(lista.map((c) => c.tipo))) {
    const e = (await leeGlb(L, new URL(`mat/${tipo}.glb?v=1`, import.meta.url).href)).scene; e.updateMatrixWorld(true); const P = [];
    e.traverse((o) => { if (!o.isMesh) return; const n = o.material.name.replace('sos_', ''), m = o.material; if (o.matrixWorld.determinant()) P.push([n, o.geometry.applyMatrix4(o.matrixWorld)]);
      if (!cine) { MAT[n] ||= new THREE.MeshLambertMaterial({ vertexColors: true }); return; } if (MAT[n]) return; MAT[n] = m; m.vertexColors = true; m.envMapIntensity = { vidrio: 0.9, metal: 0.8 }[n] || 0.6; if (n === 'chapa') m.color.setScalar(1.12); if (n === 'faro') m.color.setScalar(0.7); });
    for (const c of lista.filter((q) => q.tipo === tipo)) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(c.m); for (const [n, geo] of P) { const o = new THREE.Mesh(geo, n === 'luzA' ? c.mA : n === 'luzB' ? c.mB : MAT[n]); o.matrixAutoUpdate = false; o.castShadow = n === 'chapa' || n === 'mate'; o.receiveShadow = true; g.add(o); } scene.add(g); g.updateMatrixWorld(true); sitios.push({ g, tipo, x: c.m.elements[12], z: c.m.elements[14] }); }
  }
  { // sombra blanda debajo, como la de los aparcados
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.filter = 'blur(6px)'; g.fillStyle = '#000'; g.fillRect(13, 13, 102, 38); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const s of sitios) { const o = new THREE.Mesh(geo, m); o.scale.set(...(s.tipo === 'samur' ? [7.2, 1, 3.3] : [5.4, 1, 2.9])); o.position.y = 0.012; o.renderOrder = 2; s.g.add(o); s.g.updateMatrixWorld(true); } }
  return { mira(x, z) { let d = 1e9; for (const s of sitios) { const q = Math.hypot(s.x - x, s.z - z); s.g.visible = q < 330; if (s.tipo === 'samur') d = Math.min(d, q); } return d; } }; // distancia a la ambulancia, para la sirena
}
