// Rocas calizas del nivel «Cine»: piedra tallada por planos de fractura y estratos, con líquenes, musgo y humedad. Todo propio, sin fotografías.
import * as THREE from 'three';
const az = (n) => { let s = n * 7919 + 13; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const rn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), l = (a, b, t) => a + (b - a) * t; return l(l(l(h3(i, j, k), h3(i + 1, j, k), u), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); };
function forma(sem, det, plana) {
  const r = az(sem), PL = []; for (let i = 0; i < 15; i++) { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u); PL.push([q * Math.cos(a), u, q * Math.sin(a), 0.62 + r() * 0.42]); } PL.push([0.06, 1, 0.04, plana]);
  const o = r() * 50, sup = (d, v) => { let m = 0; for (const p of PL) { const c = d.x * p[0] + d.y * p[1] + d.z * p[2]; if (c > 0.03) m += Math.pow(c / p[3], 26); } let R = Math.pow(m, -1 / 26); R = Math.min(R, 1.35);
    const y = d.y * R * 5.2 + rn(d.x * 2 + o, d.y * 2, d.z * 2) * 0.9, f = y - Math.floor(y), es = Math.max(0, 1 - Math.abs(f - 0.5) * 9) * (0.4 + 0.8 * rn(d.x * 3, Math.floor(y) * 3.1 + o, d.z * 3)); // juntas de estrato
    R *= 1 - es * 0.075 + (rn(d.x * 3.1 + o, d.y * 3.1, d.z * 3.1) - 0.5) * 0.17 + (rn(d.x * 8 + o, d.y * 8, d.z * 8) - 0.5) * 0.07 + (rn(d.x * 19, d.y * 19 + o, d.z * 19) - 0.5) * 0.025; return v.set(d.x * R * 1.12, d.y * R * 0.80, d.z * R); };
  const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, N = g.attributes.normal, d = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), q = new THREE.Vector3(), e = 0.028;
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); if (Math.abs(d.y) > 0.98) t.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); else t.set(d.z, 0, -d.x).normalize(); b.crossVectors(d, t); sup(d, a0); sup(q.copy(d).addScaledVector(t, e).normalize(), a1); sup(q.copy(d).addScaledVector(b, e).normalize(), a2); P.setXYZ(i, a0.x, a0.y, a0.z); a1.sub(a0).cross(a2.sub(a0)).normalize(); if (a1.dot(d) < 0) a1.negate(); N.setXYZ(i, a1.x, a1.y, a1.z); }
  g.deleteAttribute('uv'); return g;
}
export function crearRocas(scene, lista, ground, vale, cuantas = 1) { // lista: [x, z, tamaño, giro]; vale(x, z): sitio permitido para piedras sueltas
  const D = cuantas > 0.7 ? 10 : cuantas > 0.4 ? 9 : cuantas > 0.2 ? 6 : 4, F = [forma(3, D, 0.80), forma(11, D, 0.55), forma(29, D, 0.95), forma(47, D, 0.42)], C = [forma(5, 4, 0.7), forma(17, 4, 0.5)];
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR, vNg; varying float vAl;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 e = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vR = position * e + fract(instanceMatrix[3].xyz * 0.137) * 40.0; vNg = normalize(mat3(instanceMatrix) * (normal / (e * e))); vAl = position.y; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vR, vNg; varying float vAl;
float q3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float r3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(q3(i), q3(i + vec3(1, 0, 0)), f.x), mix(q3(i + vec3(0, 1, 0)), q3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(q3(i + vec3(0, 0, 1)), q3(i + vec3(1, 0, 1)), f.x), mix(q3(i + vec3(0, 1, 1)), q3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float f3(vec3 p){ return r3(p) * 0.5 + r3(p * 2.07 + 3.1) * 0.27 + r3(p * 4.3 + 7.7) * 0.15 + r3(p * 9.1) * 0.08; }
float grieta(vec3 p){ float a = abs(r3(p * 1.7 + 9.0) - 0.5), b = abs(r3(p * vec3(1.2, 4.6, 1.2) + 21.0) - 0.5); return max(smoothstep(0.035, 0.0, a) * 0.7, smoothstep(0.05, 0.0, b)); }
float alt(vec3 p){ return f3(p * 5.0) * 0.55 + f3(p * 21.0) * 0.30 - grieta(p) * 0.35; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float lj = smoothstep(14.0, 60.0, length(vViewPosition)), n1 = f3(vR * 1.3), n2 = f3(vR * 6.0 + 5.0), n3 = f3(vR * 24.0), gr = grieta(vR); vec3 pz = mix(vec3(0.225, 0.208, 0.180), vec3(0.385, 0.362, 0.318), smoothstep(0.25, 0.75, n1 * 0.6 + n2 * 0.4)); pz *= 0.72 + 0.56 * n3; pz = mix(pz, pz * vec3(1.02, 0.82, 0.62), smoothstep(0.55, 0.75, f3(vR * 2.1 + 31.0)) * 0.55);
pz *= 1.0 - 0.45 * smoothstep(0.52, 0.72, f3(vR * vec3(3.4, 0.5, 3.4) + 13.0)) * (1.0 - smoothstep(0.3, 0.9, vNg.y)); // chorretones de agua
float lq = smoothstep(0.63, 0.69, f3(vR * 7.5 + 41.0)) * smoothstep(-0.2, 0.5, vNg.y); pz = mix(pz, vec3(0.47, 0.48, 0.44), lq * 0.7); pz = mix(pz, vec3(0.36, 0.25, 0.07), smoothstep(0.70, 0.74, f3(vR * 9.0 + 77.0)) * 0.55);
float mg = smoothstep(0.50, 0.66, f3(vR * 2.6 + 57.0) + 0.16 * smoothstep(0.2, -0.5, vAl)) * smoothstep(-0.1, 0.55, vNg.y); pz = mix(pz, vec3(0.055, 0.085, 0.022) * (0.6 + 0.9 * n3), mg * 0.85); pz *= 1.0 - gr * 0.6; pz *= mix(0.42, 1.0, smoothstep(-0.45, 0.15, vAl)); diffuseColor.rgb = pz;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.80 + 0.18 * n3, 0.97, mg);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (lj < 1.0) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), dx = dFdx(vR), dy = dFdy(vR); float a0 = alt(vR), hx = alt(vR + dx) - a0, hy = alt(vR + dy) - a0; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec3 gd = sign(de) * (hx * r1 + hy * r2) * 0.085; normal = normalize(mix(normalize(abs(de) * normal - gd), normal, lj)); }`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0;');
  }; m.customProgramCacheKey = () => 'cine-roca';
  const bajo = (x, z, s) => Math.min(ground(x, z), ground(x + s * 0.8, z), ground(x - s * 0.8, z), ground(x, z + s * 0.8), ground(x, z - s * 0.8)); // apoya por el lado más bajo de la ladera
  const lotes = new Map(), pon = (t, x, y, z, s, g, i, k) => { const c = t + '|' + Math.floor(x / 90) + '|' + Math.floor(z / 90); (lotes.get(c) || lotes.set(c, []).get(c)).push([x, y, z, s, g, i, k]); }; let sueltas = 0;
  lista.forEach(([x, z, s, g], n) => { const r = az(n + 5); pon(n % 4, x, bajo(x, z, s) + s * (0.12 + r() * 0.16), z, s * (0.75 + r() * 0.35), g, (r() - 0.5) * 0.35, 0.8 + r() * 0.5);
    const c = r() < 0.45 ? 2 + Math.floor(r() * 3) : 1; for (let q = 0; q < c; q++) { const a = r() * 6.283, d = s * (0.9 + r() * 0.7), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, e = s * (0.25 + r() * 0.35); if (vale(X, Z)) pon(Math.floor(r() * 4), X, bajo(X, Z, e) + e * 0.12, Z, e, r() * 6.283, (r() - 0.5) * 0.5, 0.8 + r() * 0.5); }
    for (let q = 0; q < 14; q++) { const a = r() * 6.283, d = s * (0.8 + r() * 2.2), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, e = 0.04 + r() * r() * 0.16; if (q < 14 * cuantas && vale(X, Z)) { pon(4 + (q & 1), X, bajo(X, Z, e) + e * 0.2, Z, e, r() * 6.283, r() - 0.5, 0.7 + r() * 0.6); sueltas++; } } });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), V = new THREE.Vector3(), out = [];
  lotes.forEach((qs, c) => { const t = +c.split('|')[0], im = new THREE.InstancedMesh(t < 4 ? F[t] : C[t - 4], m, qs.length); qs.forEach(([x, y, z, s, g, i, k], n) => im.setMatrixAt(n, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(i, g, i * 0.6)), V.set(s, s * k, s)))); im.castShadow = t < 4; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); out.push([im, im.boundingSphere.center.x, im.boundingSphere.center.z, t < 4 ? 330 : 90]); });
  console.log('rocas', lista.length, 'sueltas', sueltas); return { mallas: out.map((o) => o[0]), mira(x, z) { out.forEach(([o, a, b, d]) => { o.visible = (a - x) ** 2 + (b - z) ** 2 < d * d; }); } };
}
