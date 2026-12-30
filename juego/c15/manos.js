// Pulgares del piloto apoyados en el aro (Alberto, 30-12-2026: «las manos no agarran el volante»). Los dedos ya lo rodean; el pulgar de la animación común se queda a 3 cm, y aquí se dobla hasta tocarlo.
// La mano va fija al aro, así que el giro se calcula una vez y se repite en cada cuadro.
import * as THREE from 'three';
const BAJA = [['thumb_01', 'thumb_02', [0.026, -0.013, 0.024]], ['thumb_02', 'thumb_03', [0.015, -0.013, 0.034]], ['thumb_03', null, [0.002, -0.007, 0.030]]]; // hacia dónde va cada falange: hacia el aro, hacia el centro y a lo largo del aro (arriba)
export function crearPulgares(piloto, volante) {
  const B = {}; piloto.traverse((o) => { if (o.isBone) B[o.name.replace(/\W/g, '')] ??= o; }); let L = null; if (!B.thumb_01_l || !B.thumb_03_r) return () => {};
  const mide = () => { L = []; piloto.updateWorldMatrix(true, true); volante.updateWorldMatrix(true, false); const inv = volante.matrixWorld.clone().invert(), p = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion();
    for (const l of ['l', 'r']) for (const [n, h, [x, r, t]] of BAJA) { const o = B[`${n}_${l}`]; o.updateWorldMatrix(true, true); p.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); const m = Math.hypot(p.y, p.z), cy = p.y / m, cz = p.z / m, s = l === 'r' ? 1 : -1; // en el volante: x = eje, y = arriba, z = derecha
      d.set(x, cy * r + cz * t * s, cz * r - cy * t * s).transformDirection(volante.matrixWorld); const hijo = h ? B[`${h}_${l}`] : null;
      if (hijo) a.setFromMatrixPosition(hijo.matrixWorld).sub(p.setFromMatrixPosition(o.matrixWorld)).normalize(); else a.set(0, 1, 0).transformDirection(o.matrixWorld); // en la última falange el hueso apunta por su eje Y
      q.setFromUnitVectors(a, d); o.parent.getWorldQuaternion(pq); o.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); o.updateWorldMatrix(false, true); L.push([o, o.quaternion.clone()]); } };
  return () => { if (!L) mide(); for (const [o, q] of L) o.quaternion.copy(q); };
}
