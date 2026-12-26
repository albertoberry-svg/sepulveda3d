// Paraguas del público, modelados (Alberto, 26-12-2026: «los paraguas en general están muy mal hechos»): ocho gajos con la tela tensada entre las varillas, tirantes, puntas, caña y mango curvo.
// La persona es una foto que gira de 45 en 45 grados (publico.js): el paraguas usa el mismo giro y sale siempre de su mano cerrada. De cerca, completo; de lejos, sencillo.
import * as THREE from 'three';
import { LIGERO } from './ligero.js?v=2';
import { SOL, T } from './cine.js?v=17';
const h = (i, k) => { const s = Math.sin(i * 91.7 + k * 213.3) * 43758.5453; return s - Math.floor(s); };
const R = 0.56, H = 0.25, ALTO = 0.86, Q = 1.22; // radio, fondo de la copa y altura sobre la mano
// el puño de cada persona en sus dos posturas (lo escribe taller_blender/paraguas/gente_mano.py): x derecha, y atrás, z arriba
const PUNO = { 5: [[-0.1717, -0.3160, 1.2107], [-0.1671, -0.3187, 1.2202]], 9: [[-0.1466, -0.3277, 1.1504], [-0.1421, -0.3306, 1.1597]] };
const TELAS = [[0.020, 0.050, 0.22], [0.62, 0.40, 0.03], [0.022, 0.15, 0.055], [0.016, 0.016, 0.020], [0.07, 0.27, 0.48], [0.58, 0.55, 0.48], [0.40, 0.020, 0.028], [0.58, 0.15, 0.015], [0.17, 0.035, 0.26], [0.52, 0.09, 0.20], [0.020, 0.018, 0.022], [0.05, 0.22, 0.24]];

function modelo(fino) {
  const p = [], c = [], tr = [], add = (V, k, f) => { for (const v of V) { p.push(...v); c.push(...k, f); } };
  const quad = (a, b, d, e, k, f) => add([a, b, d, a, d, e], k, f);
  const copa = (t, g, f) => { const s = Math.sin(Math.PI * f), r = R * Math.sin(t * Q) / Math.sin(Q) * (1 - 0.085 * s * (0.35 + 0.65 * t)), a = (g + f) / 8 * 6.28319; return [Math.cos(a) * r, Math.sin(a) * r, ALTO - H * (1 - Math.cos(t * Q)) / (1 - Math.cos(Q)) - 0.020 * s * Math.sin(t * 3.0) + 0.012 * s * t * t]; };
  const TT = fino ? [0, 0.10, 0.28, 0.46, 0.64, 0.80, 0.92, 1] : [0, 0.45, 1], DV = fino ? 4 : 1, BL = [1, 1, 1], n = [], nor = (g) => n.push(g);
  // tela, gajo a gajo (los pliegues quedan marcados en las varillas): normales propias de cada gajo
  for (let g = 0; g < 8; g++) for (let i = 0; i < TT.length - 1; i++) for (let j = 0; j < DV; j++) { const f = [j / DV, (j + 1) / DV], a = copa(TT[i], g, f[0]), b = copa(TT[i + 1], g, f[0]), d = copa(TT[i + 1], g, f[1]), e = copa(TT[i], g, f[1]); if (i) quad(a, b, d, e, BL, 1); else add([a, b, d], BL, 1); const N = (t, q) => { const o = 0.01, u = copa(Math.min(1.02, t + o), g, q), v = copa(Math.max(0.02, t - o), g, q), w = copa(Math.max(0.06, t), g, Math.min(1, q + 0.06)), x = copa(Math.max(0.06, t), g, Math.max(0, q - 0.06)), A = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], B = [w[0] - x[0], w[1] - x[1], w[2] - x[2]], z = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...z) || 1; return z.map((y) => y / l); }, na = N(TT[i], f[0]), nb = N(TT[i + 1], f[0]), nd = N(TT[i + 1], f[1]), ne = N(TT[i], f[1]); (i ? [na, nb, nd, na, nd, ne] : [na, nb, nd]).forEach(nor); }
  const tubo = (P, r, m, k) => { for (let i = 0; i < P.length - 1; i++) { const a = new THREE.Vector3(...P[i]), b = new THREE.Vector3(...P[i + 1]), d = b.clone().sub(a).normalize(), x = Math.abs(d.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), u = x.clone().cross(d).normalize(), v = d.clone().cross(u), ra = Array.isArray(r) ? r[i] : r, rb = Array.isArray(r) ? r[i + 1] : r, q = (c0, s, rr) => { const w = s / m * 6.28319, o = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)); return [c0.clone().addScaledVector(o, rr).toArray(), o.toArray()]; };
    for (let s = 0; s < m; s++) { const A = q(a, s, ra), B = q(b, s, rb), C = q(b, s + 1, rb), D = q(a, s + 1, ra); quad(A[0], B[0], C[0], D[0], k, 0); [A, B, C, A, C, D].forEach((z) => nor(z[1])); } } };
  const MET = [0.30, 0.31, 0.33], NEG = [0.018, 0.018, 0.020], MAD = [0.13, 0.055, 0.020];
  tubo([[0, 0, -0.07], [0, 0, ALTO + 0.015]], 0.0062, fino ? 8 : 3, fino ? MET : NEG);
  if (fino) {
    tubo([[0, 0, ALTO + 0.004], [0, 0, ALTO + 0.018], [0, 0, ALTO + 0.065]], [0.016, 0.009, 0.004], 8, NEG);
    const C = [[0, 0, 0.055], [0, 0, 0], [0, 0, -0.095]]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 3.35; C.push([0, 0.032 - 0.032 * Math.cos(a), -0.095 - 0.032 * Math.sin(a)]); } tubo(C, [0.0095, 0.0105, 0.0105, ...Array(6).fill(0.0105), 0.009], 8, MAD);
    tubo([[0, 0, ALTO - 0.33], [0, 0, ALTO - 0.27]], 0.012, 8, NEG); // corredera
    for (let g = 0; g < 8; g++) { const v = [0.04, 0.35, 0.68, 1].map((t) => { const q = copa(t, g, 0); return [q[0] * 0.995, q[1] * 0.995, q[2] - 0.006]; }); tubo(v, 0.0028, 3, MET); const m = copa(0.52, g, 0); tubo([[Math.cos(g / 8 * 6.283) * 0.012, Math.sin(g / 8 * 6.283) * 0.012, ALTO - 0.30], [m[0], m[1], m[2] - 0.008]], 0.0024, 3, MET); const e = copa(1, g, 0), o = copa(1.035, g, 0); tubo([[e[0], e[1], e[2] - 0.003], [o[0], o[1], o[2] - 0.003]], [0.0055, 0.0035], 5, MET); }
  }
  const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n.flat(), 3)); G.setAttribute('parte', new THREE.Float32BufferAttribute(c, 4)); return G;
}

export function crearParaguas(scene, a, b, quien) { // a, b: los datos de publico.js (sitio y tamaño; modelo, rumbo, fase y ritmo); quien: a quiénes les toca
  const n = quien.length; if (!n) return { paso() {} }; const CERCA = LIGERO ? 20 : 42;
  const D = quien.map((q) => { const P = PUNO[b[q * 4]], k = Math.floor(h(q, 1) * TELAS.length); return { q, P, k, inc: [0.10 + (h(q, 2) - 0.5) * 0.12, 0.19 + (h(q, 3) - 0.5) * 0.14], giro: h(q, 4) * 0.785, t: 0.94 + h(q, 5) * 0.12 }; });
  const VER = 'attribute vec4 parte, ja, jb, jc, jd; attribute vec3 je; uniform float T; uniform vec3 telas[12]; varying vec3 vTela; varying float vEs;\n';
  const PON = (ojo) => `vec3 dC = ${ojo}; dC.y = 0.0; dC = normalize(dC); vec3 der = vec3(dC.z, 0.0, -dC.x); float vi = mod(floor((jb.y - atan(dC.x, dC.z)) / 0.7853982 + 0.5), 8.0), cu = step(0.5, fract(T * jb.w + jb.z)), an = vi * 0.7853982, ca = cos(an), sa = sin(an), cg = cos(jd.w), sg = sin(jd.w);
    vec3 puno = mix(jc.xyz, jd.xyz, cu); vec2 inc = je.yz + 0.010 * vec2(sin(T * 1.3 + jb.z * 40.0), cos(T * 1.05 + jb.z * 70.0));`;
  const LLEVA = 'vec3 lleva(vec3 v, vec3 dC, vec3 der, vec2 inc, float ca, float sa, float cg, float sg) { v.xy = vec2(v.x * cg - v.y * sg, v.x * sg + v.y * cg); v = vec3(v.xy + inc * v.z, v.z - dot(inc, v.xy)); return v; }\nvec3 almundo(vec3 v, vec3 dC, vec3 der, float ca, float sa) { return der * (v.x * ca - v.y * sa) - dC * (v.x * sa + v.y * ca) + vec3(0.0, v.z, 0.0); }\n';
  const POS = 'vec3 transformed = ja.xyz + almundo(lleva(position, dC, der, inc, ca, sa, cg, sg) * jc.w + puno, dC, der, ca, sa) * ja.w;';
  const uni = (s) => { s.uniforms.T = T; s.uniforms.telas = { value: TELAS.map((c) => new THREE.Vector3(...c)) }; s.uniforms.sol = { value: SOL }; };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => { uni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VER + LLEVA).replace('#include <beginnormal_vertex>', PON('cameraPosition - ja.xyz') + ' vec3 objectNormal = normalize(almundo(lleva(normal, dC, der, inc, ca, sa, cg, sg), dC, der, ca, sa)); vEs = parte.w; vTela = parte.w > 0.5 ? telas[int(je.x + 0.5)] : parte.rgb;').replace('#include <begin_vertex>', POS);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sol; varying vec3 vTela; varying float vEs;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTela * (vEs > 0.5 && !gl_FrontFacing ? 0.55 : 1.0);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vEs > 0.5 && !gl_FrontFacing) totalEmissiveRadiance += vTela * 0.16; // la luz que pasa por la tela'); };
  m.customProgramCacheKey = () => 'cine-paraguas';
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.onBeforeCompile = (s) => { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 sol;\n' + VER + LLEVA).replace('#include <begin_vertex>', PON('sol') + POS); }; dm.customProgramCacheKey = () => 'cine-paraguas-sombra';
  const NOM = { ja: 4, jb: 4, jc: 4, jd: 4, je: 3 }, lote = (fino) => { const g = modelo(fino); for (const [k, t] of Object.entries(NOM)) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); } g.instanceCount = 0; const o = new THREE.Mesh(g, m); o.name = fino ? 'paraguas' : 'paraguas_lejos'; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = !!fino; o.customDepthMaterial = dm; scene.add(o); return o; }, L = [lote(true), lote(false)];
  let ux = 1e9, uz = 1e9; const reparte = (x, z) => { const c = [0, 0]; for (const d of D) { const i = d.q * 4, w = Math.hypot(a[i] - x, a[i + 2] - z) < CERCA ? 0 : 1, j = c[w]++, A = L[w].geometry.attributes; for (let k = 0; k < 4; k++) { A.ja.array[j * 4 + k] = a[i + k]; A.jb.array[j * 4 + k] = b[i + k]; } A.jc.array.set(d.P[0], j * 4); A.jc.array[j * 4 + 3] = d.t; A.jd.array.set(d.P[1], j * 4); A.jd.array[j * 4 + 3] = d.giro; A.je.array[j * 3] = d.k; A.je.array[j * 3 + 1] = d.inc[0]; A.je.array[j * 3 + 2] = d.inc[1]; }
    L.forEach((o, w) => { o.geometry.instanceCount = c[w]; o.visible = c[w] > 0; for (const k in NOM) o.geometry.attributes[k].needsUpdate = true; }); ux = x; uz = z; };
  reparte(1e6, 1e6); return { n, paso(x, z, movido) { if (movido || Math.hypot(x - ux, z - uz) > 4) reparte(x, z); } };
}
