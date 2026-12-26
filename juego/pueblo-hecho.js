// El pueblo del rally, ya construido, para móviles y tabletas: es lo mismo que levanta pueblo.js, guardado en un archivo (mat/m/pueblo.bin.gz).
// Construirlo en el teléfono gastaba más memoria que todo lo demás junto y paraba la página varios segundos: en Chrome de iPhone la carga no pasaba del 35 % (Alberto, 24-12-2026).
// GENERADO con taller_blender/pueblo_movil/hornea.sh. SI CAMBIAN LAS CASAS, LOS MÓDULOS DEL MAPA, EL RELIEVE O EL TRAZADO HAY QUE REHACERLO. Para comparar con el construido allí mismo: ?pueblovivo
// Desde el 25-12-2026 también en el ordenador (Alberto pidió que cargara antes): mat/pueblo_cine, pueblo_alta (alta y media) y pueblo_baja (baja y mínima). Si se rehace uno hay que rehacer los cuatro.
import * as THREE from '../vendor/three.module.js';

const infla = async (b) => {
  if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return (await import('../vendor/fflate.js')).gunzipSync(new Uint8Array(b)); // navegadores antiguos
};
const dibujo = (blob) => new Promise((ok, mal) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); URL.revokeObjectURL(u); i.src = ''; ok(c); }; i.onerror = () => { URL.revokeObjectURL(u); mal(new Error('imagen del pueblo')); }; i.src = u; });

export async function traePueblo({ archivo = 'm/pueblo.bin.gz?v=1', fotos, scene, firma, casas, avanza = () => new Promise((ok) => setTimeout(ok, 0)) }) {
  const pf = fotos && fetch(new URL('mat/' + fotos, import.meta.url)).then((q) => { if (!q.ok) throw new Error('fotos del pueblo ' + q.status); return q.arrayBuffer(); }); pf?.catch(() => {}); // en el ordenador las fotos van aparte (separa.py)
  const r = await fetch(new URL('mat/' + archivo, import.meta.url)); if (!r.ok) throw new Error('pueblo ' + r.status);
  let B = new Uint8Array(await r.arrayBuffer()); if (B[0] === 0x1f && B[1] === 0x8b) B = await infla(B); // por si el servidor ya lo entrega descomprimido
  const n0 = B[0] | B[1] << 8 | B[2] << 16 | B[3] << 24, H = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n0))), C0 = 4 + n0;
  if (H.firma !== firma || H.casas !== casas) throw new Error('el pueblo guardado es de otro trazado'); // juego.js lo construye como siempre
  const W0 = H.fuera ? new Uint8Array(await pf) : B, D0 = H.fuera ? 0 : C0, imgs = []; for (const [i, q] of H.I.entries()) { imgs.push(await dibujo(new Blob([W0.subarray(D0 + q[2], D0 + q[2] + q[3])], { type: 'image/webp' }))); if (i % 20 === 19) await avanza(0.3 * i / H.I.length); }
  const fuentes = imgs.map((c) => new (THREE.TextureSource || THREE.Source)(c)), T = H.T.map((q) => { const t = new THREE.CanvasTexture(imgs[q.i]); t.source = fuentes[q.i]; t.wrapS = q.ws; t.wrapT = q.wt; t.repeat.fromArray(q.r); t.offset.fromArray(q.o); t.rotation = q.rot; t.center.fromArray(q.c); t.colorSpace = q.cs; t.flipY = q.fy; t.anisotropy = q.an; t.magFilter = q.mg; t.minFilter = q.mn; t.generateMipmaps = q.gm; if (q.libera) t.userData.tope = 1.2e6; t.needsUpdate = true;
    if (q.libera) t.onUpdate = () => { const c = t.image; t.onUpdate = null; if (c && c.getContext) c.width = c.height = 0; }; return t; }); // ya en la gráfica, el lienzo sobra
  const lee = new THREE.MaterialLoader(), M = H.M.map((j) => { const m = lee.parse(j); for (const k in j) if (k.startsWith('T_')) m[k.slice(2)] = T[j[k]]; return m; });
  // cada lista de números va por separado, byte a byte (así se comprime mucho más), con la diferencia respecto al anterior
  const flujo = (n) => { const [de, tam, k] = H.F[n], a = C0 + de, b = a + tam, c = b + tam; let p = 0; const lee1 = k === 1 ? () => B[a + p] : k === 2 ? () => B[a + p] | B[b + p] << 8 : () => B[a + p] | B[b + p] << 8 | B[c + p] << 16; return () => { const z = lee1(); p++; return (z >>> 1) ^ -(z & 1); }; };
  const fi = flujo('i'), fx = flujo('x'), fy = flujo('y'), fz = flujo('z'), fc = flujo('c'), fu = flujo('u'), fv = flujo('v'), e = 1 / H.rej, objetos = []; let t0 = performance.now(), I = new Int32Array(4096), W = new Float32Array(4096 * 8);
  for (const [k, q] of H.mallas.entries()) {
    if (I.length < q.q) { I = new Int32Array(q.q * 1.4 | 0); W = new Float32Array(I.length * 8); }
    let x = q.lo[0], y = q.lo[1], z = q.lo[2], u = 0, v = 0, c = 0; for (let i = 0, w = 0; i < q.q; i++, w += 8) { W[w] = (x += fx()) * e; W[w + 1] = (y += fy()) * e; W[w + 2] = (z += fz()) * e; if (q.uv) { u += fu(); v += fv(); W[w + 3] = q.uv[0] + u * q.uv[2]; W[w + 4] = q.uv[1] + v * q.uv[2]; } if (q.p) { c += fc(); W[w + 5] = q.p[c * 3] / 4095; W[w + 6] = q.p[c * 3 + 1] / 4095; W[w + 7] = q.p[c * 3 + 2] / 4095; } }
    const n = q.n, P = new Float32Array(n * 3), U = q.uv && new Float32Array(n * 2), K = q.p && new Float32Array(n * 3); let alto = 0;
    for (let i = 0; i < n; i++) { const s = alto - fi(); if (s === alto) alto++; const w = s * 8; P[i * 3] = W[w]; P[i * 3 + 1] = W[w + 1]; P[i * 3 + 2] = W[w + 2]; if (U) { U[i * 2] = W[w + 3]; U[i * 2 + 1] = W[w + 4]; } if (K) { K[i * 3] = W[w + 5]; K[i * 3 + 1] = W[w + 6]; K[i * 3 + 2] = W[w + 7]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (K) g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, M[q.m]); o.castShadow = !!q.cs; o.receiveShadow = !!q.rs; o.matrixAutoUpdate = false; if (q.h) { g.computeBoundingSphere(); o.userData.mini = g.boundingSphere; o.userData.hasta = q.h; } if (q.s) o.userData.suelo = true; objetos.push(o);
    if (performance.now() - t0 > 50) { await avanza(0.3 + 0.7 * k / H.mallas.length); t0 = performance.now(); }
  }
  const pavimento = crearPavimento(objetos.filter((o) => o.userData.suelo)); for (const o of objetos) scene.add(o); // al final: si algo falla, no queda medio pueblo puesto
  return { sustituidos: new Set(H.sus), objetos, pavimento, stats: { ...H.stats, hecho: true } };
}

// dónde hay calle o acera dibujada (lo mismo que pueblo.js)
function crearPavimento(suelos) {
  const pav = new Set(), CP = 0.5; for (const m of suelos) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map((k) => [P.getX(i + k), P.getZ(i + k)]), n = Math.ceil(Math.max(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1])) / 0.4) || 1; for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) pav.add(Math.floor((q[0][0] + (q[1][0] - q[0][0]) * a / n + (q[2][0] - q[0][0]) * b / n) / CP) * 100003 + Math.floor((q[0][1] + (q[1][1] - q[0][1]) * a / n + (q[2][1] - q[0][1]) * b / n) / CP)); } }
  return (x, z, mar = 0) => { for (const [a, b] of mar ? [[0, 0], [mar, 0], [-mar, 0], [0, mar], [0, -mar]] : [[0, 0]]) if (pav.has(Math.floor((x + a) / CP) * 100003 + Math.floor((z + b) / CP))) return true; return false; };
}
