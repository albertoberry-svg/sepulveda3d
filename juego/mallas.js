// Une varias geometrías en una sola (posición, normal y uv) para pintar menos piezas.
import * as THREE from 'three';
export function une(gs) {
  const P = [], N = [], U = [], I = [], O = [], ao = gs.some((g) => g.attributes.uv1); let b = 0;
  gs.forEach((g) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, a = g.attributes.uv1; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); if (ao) O.push(a ? a.getX(i) : 1); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + b); else for (let i = 0; i < p.count; i++) I.push(i + b); b += p.count; });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (ao) o.setAttribute('ao', new THREE.Float32BufferAttribute(O, 1)); o.setIndex(I);
  if (gs.some((g) => g.userData.tinte)) { // piezas lisas de varios materiales en una sola: color y acabado (rugosidad, metal, barniz, clase de tela) van en cada vértice
    const C = new Uint16Array(b * 3), R = new Uint16Array(b * 4); let v = 0; for (const g of gs) { const T = g.userData.tinte, n = g.attributes.position.count; for (let i = 0; i < n; i++, v++) { for (let k = 0; k < 3; k++) C[v * 3 + k] = Math.round(T[k] * 65535); for (let k = 0; k < 4; k++) R[v * 4 + k] = Math.round(T[3 + k] * 65535); } }
    o.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); o.setAttribute('rm', new THREE.BufferAttribute(R, 4, true)); }
  return o;
}
export function instancias(scene, geo, mat, lista) { // lista: [x, y, z, giroY, sx, sy, sz, inclinación]
  if (!lista.length) return null; const im = new THREE.InstancedMesh(geo, mat, lista.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  lista.forEach((o, i) => im.setMatrixAt(i, m.compose(v.set(o[0], o[1], o[2]), q.setFromEuler(e.set(0, o[3] || 0, o[7] || 0, 'YXZ')), s.set(o[4] ?? 1, o[5] ?? 1, o[6] ?? 1)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); return im;
}
