// Quita trabajo que no se nota en la imagen: no manda pintar lo que en pantalla no llega a un punto, ni las copias repetidas (árboles, vallas, público, bidones...) que quedan
// fuera de la vista, y no recalcula la posición de lo que está quieto. Las casas tapadas por el monte van aparte (ocultas.js). Aquí no se toca nunca lo que choca.
import * as THREE from 'three';

// ---- lo quieto no se recalcula: three rehace cada cuadro la posición de los 3.000 objetos aunque no se hayan movido
export function matricesQuietas() {
  const P = THREE.Object3D.prototype; if (P.__quietas) return; P.__quietas = true;
  const calcula = P.updateMatrix;
  P.updateMatrix = function () { if (this.pivot) return calcula.call(this); // con pivote, lo de siempre
    const p = this.position, q = this.quaternion, s = this.scale; let c = this.__q;
    if (c === undefined) c = this.__q = new Float64Array(10).fill(NaN);
    else if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; calcula.call(this); };
  const hace = (o) => { const p = o.parent; if (o.matrixWorldAutoUpdate) { if (p === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(p.matrixWorld, o.matrix); } o.matrixWorldNeedsUpdate = false; o.__v = (o.__v || 0) + 1; o.__p = p; o.__pv = p ? p.__v || 0 : 0; };
  const IX = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14], aMano = (o) => { const e = o.matrix.elements; let c = o.__m, d = false; if (!c) { c = o.__m = new Float64Array(12).fill(NaN); } for (let i = 0; i < 12; i++) if (c[i] !== e[IX[i]]) { c[i] = e[IX[i]]; d = true; } return d; }; // las que se colocan a mano (toldos, piezas sueltas)
  const toca = (o) => { const p = o.parent; if (!o.matrixAutoUpdate && aMano(o)) return true; return o.matrixWorldNeedsUpdate || o.__p !== p || (p !== null && o.__pv !== (p.__v || 0)); }; // se movió él, cambió de padre o se movió el padre
  P.updateMatrixWorld = function (force) { if (this.matrixAutoUpdate) this.updateMatrix(); if (force || toca(this)) { hace(this); force = true; } const c = this.children; for (let i = 0, l = c.length; i < l; i++) c[i].updateMatrixWorld(force); };
  P.updateWorldMatrix = function (padres, hijos, force = false) { const p = this.parent; if (padres === true && p !== null) p.updateWorldMatrix(true, false); if (this.matrixAutoUpdate) this.updateMatrix(); if (force || toca(this)) { hace(this); force = true; } if (hijos === true) { const c = this.children; for (let i = 0, l = c.length; i < l; i++) c[i].updateWorldMatrix(false, true, force); } };
}

// punto: radio en puntos de pantalla por debajo del cual no se pinta. Cuanto más justo va el equipo, más se recorta
const PUNTO = { cine: 0.45, alta: 0.5, media: 0.7, baja: 1.1, minima: 1.6 };
export function crearAligera({ scene, renderer, fuera }) { // fuera: grupos que no se tocan (el coche)
  const S = new THREE.Sphere(), M = new THREE.Matrix4(), v = new THREE.Vector3(), t = new THREE.Vector2(), dir = new THREE.Vector3(), uDir = new THREE.Vector3(9, 9, 9), uPos = new THREE.Vector3(1e9, 0, 0), pos = new THREE.Vector3(1e9, 0, 0);
  const vistos = new WeakSet(); let sueltos = [], lotes = [], n = 0, i0 = 0, k0 = 0, nivel0 = '';
  const luce = (m) => [].concat(m).some((q) => !q || q.transparent || q.blending !== THREE.NormalBlending || q.isShaderMaterial || q.isMeshBasicMaterial); // luces, humo, cristales: se quedan como están
  function repasa() { // apunta lo nuevo (el pueblo va llegando por partes)
    const anda = (o) => { if (fuera.includes(o)) return; if (o.isMesh && !vistos.has(o)) { vistos.add(o); const g = o.geometry, at = g.attributes;
        if (o.isInstancedMesh) { const tri = (g.index ? g.index.count : at.position.count) / 3;
          if (o.count >= 6 && tri * o.count >= 3000 && o.frustumCulled && o.instanceMatrix.usage !== THREE.DynamicDrawUsage && !o.userData.mueve && !o.morphTexture && !Object.values(at).some((a) => a.isInstancedBufferAttribute)) { if (!o.boundingSphere) o.computeBoundingSphere(); if (o.boundingSphere.radius > 90) lotes.push(lote(o)); } }
        else if (!g.isInstancedBufferGeometry && at.position && !o.isSkinnedMesh && !luce(o.material)) { if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius; if (r > 0 && r < 60) sueltos.push(o); } }
      for (const c of o.children) anda(c); };
    anda(scene); }
  function lote(o) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const N = o.count, E = new Float32Array(N * 4); o.updateWorldMatrix(true, false);
    for (let i = 0; i < N; i++) { o.getMatrixAt(i, M); S.copy(g.boundingSphere).applyMatrix4(M).applyMatrix4(o.matrixWorld); E.set([S.center.x, S.center.y, S.center.z, S.radius], i * 4); }
    return { o, N, E, m: o.instanceMatrix.array.slice(), c: o.instanceColor ? o.instanceColor.array.slice() : null, v: o.instanceMatrix.version, l: new Int32Array(N).fill(-1), n: N }; }
  function reparte(cam, f, punto, atras) { cam.getWorldDirection(dir); const p = cam.position, ta = Math.tan(cam.fov * Math.PI / 360), co = Math.cos(Math.atan(ta * Math.hypot(1, cam.aspect)) + 0.22); // cono de la vista con margen
    lotes = lotes.filter((L) => { if (L.v === L.o.instanceMatrix.version) return true; console.warn('aligera: alguien mueve', L.o.name || L.o.uuid); return false; });
    for (const L of lotes) { const { o, E } = L; let k = 0, cambia = false;
      for (let i = 0; i < L.N; i++) { const x = E[i * 4] - p.x, y = E[i * 4 + 1] - p.y, z = E[i * 4 + 2] - p.z, r = E[i * 4 + 3], d = Math.hypot(x, y, z);
        if (d - r > 60 && (r * f / d < punto || (d > atras && x * dir.x + y * dir.y + z * dir.z < co * d - r))) continue; if (L.l[k] !== i) { L.l[k] = i; cambia = true; } k++; }
      if (!cambia && k === L.n) continue; L.n = k; const A = o.instanceMatrix.array, C = o.instanceColor && o.instanceColor.array; for (let q = 0; q < k; q++) { const i = L.l[q]; for (let j = 0; j < 16; j++) A[q * 16 + j] = L.m[i * 16 + j]; if (C) for (let j = 0; j < 3; j++) C[q * 3 + j] = L.c[i * 3 + j]; }
      for (let q = k; q < L.N; q++) L.l[q] = -1; o.count = k; if (k) { o.layers.mask = 1; o.instanceMatrix.needsUpdate = true; if (C) o.instanceColor.needsUpdate = true; L.v = o.instanceMatrix.version; } else o.layers.mask = 0; } }
  function mira1(o, p, f, punto) { const s = o.geometry.boundingSphere; if (!s) return; v.copy(s.center).applyMatrix4(o.matrixWorld); const r = s.radius * o.matrixWorld.getMaxScaleOnAxis(), d = v.distanceTo(p) - r, q = d > 1 ? r * f / d : 99, si = o.layers.mask !== 0; if (si ? q < punto : q > punto * 1.15) o.layers.mask = si ? 0 : 1; }
  return { get lotes() { return lotes; }, get sueltos() { return sueltos; }, get fuera() { return sueltos.filter((o) => !o.layers.mask).length; }, repasa,
    mira(cam, nivel, espejos) { if (n++ % 240 === 0) repasa(); renderer.getDrawingBufferSize(t); const f = t.y / 2 / Math.tan(cam.fov * Math.PI / 360), punto = PUNTO[nivel] || 0.7, p = cam.position;
      const salto = p.distanceToSquared(pos) > 16 || nivel !== nivel0; pos.copy(p); nivel0 = nivel; const N = sueltos.length, k = salto ? N : Math.ceil(N / 8); for (let i = 0; i < k; i++) { if (i0 >= N) i0 = 0; mira1(sueltos[i0++], p, f, punto); }
      cam.getWorldDirection(dir); if (salto || p.distanceToSquared(uPos) > 36 || dir.dot(uDir) < 0.995 || k0++ > 40) { k0 = 0; uPos.copy(p); uDir.copy(dir); reparte(cam, f, punto, espejos ? 260 : 0); } },
    todo() { for (const o of sueltos) o.layers.mask = 1; for (const L of lotes) { L.o.instanceMatrix.array.set(L.m); if (L.c) L.o.instanceColor.array.set(L.c); L.o.count = L.N; L.o.layers.mask = 1; L.o.instanceMatrix.needsUpdate = true; if (L.c) L.o.instanceColor.needsUpdate = true; L.v = L.o.instanceMatrix.version; L.n = L.N; L.l.fill(-1); } } };
}
