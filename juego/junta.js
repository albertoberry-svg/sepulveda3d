// Une las piezas de muchos coches quietos en pocas mallas por material y zona: se ven igual y la gráfica trabaja mucho menos.
import * as THREE from 'three';

const firma = (m) => [m.type, m.color?.getHex(), m.roughness, m.metalness, m.clearcoat, m.emissive?.getHex(), m.map?.uuid, m.transparent, m.opacity, m.side, m.flatShading].join('|');

export function juntaQuietos(scene, grupos, vivos = new Set()) { // vivos: materiales que cambian (luces): no se unen
  const lotes = new Map(), nm = new THREE.Matrix3();
  grupos.forEach((grupo) => {
    grupo.updateMatrixWorld(true);
    const usadas = [];
    grupo.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || vivos.has(o.material)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), M = o.matrixWorld;
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(M);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv?.array;
      const c = grupo.position, k = `${firma(o.material)}|${o.castShadow}|${Math.floor(c.x / 120)},${Math.floor(c.z / 120)}`;
      let l = lotes.get(k); if (!l) lotes.set(k, l = { m: o.material, sombra: o.castShadow, recibe: o.receiveShadow, P: [], N: [], U: [] });
      const espejo = M.determinant() < 0, orden = espejo ? [0, 2, 1] : [0, 1, 2];
      for (let t = 0; t < p.length / 3; t += 3) for (const d of orden) { const v = t + d; l.P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); l.N.push(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); l.U.push(uv ? uv[v * 2] : 0, uv ? uv[v * 2 + 1] : 0); }
      g.dispose(); usadas.push(o);
    });
    usadas.forEach((o) => { // lo unido sale del grupo (sus hijos, si los tuviera, se quedan)
      [...o.children].forEach((h) => grupo.attach(h));
      o.removeFromParent();
    });
  });
  lotes.forEach((l) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(l.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.U, 2));
    const m = new THREE.Mesh(g, l.m); m.castShadow = l.sombra; m.receiveShadow = l.recibe; m.matrixAutoUpdate = false; scene.add(m);
  });
  return lotes.size;
}
