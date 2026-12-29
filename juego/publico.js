// Público del nivel «Cine»: doce personas modeladas (MakeHuman, CC0) fotografiadas desde ocho lados y con dos posturas; se apartan de un salto si el coche se les echa encima.
import * as THREE from 'three';
import { MAT } from './ligero.js?v=2';
import { SOL, T } from './cine.js?v=27';
import { OCULTOS } from './publico-ocultos.js?v=2';
import { pie } from './publico-pies.js?v=2';
import { crearParaguas } from './paraguas.js?v=12';
const h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const RIT = [2.6, 3.6, 0.35, 2.3, 0.3, 0.25, 0.4, 0.6, 3.9, 0.22, 2.9, 3.3];
export const FLASH = { coche: { value: new THREE.Vector3() }, alto: { value: 720 } };
const TERRAZA = (x, z) => { const s = (125.24 - x) * 0.989 + (11.52 - z) * 0.147, o = (125.24 - x) * 0.147 * -1 + (11.52 - z) * 0.989; return s > -0.6 && s < 10 && o > -0.5 && o < 2.6; }; // delante del bar Fidelia ya está su propia gente
export async function crearPublico(scene, gente0, terreno, proj) {
  const ground = (x, z) => terreno(x, z) + pie(x, z);
  // donde se amontonan, se aclara: como mucho 7 por cada 4x4 m y 26 por cada 12x12 m
  const ap = new Map(), cabe = (q, l, max) => { const c = l + ':' + Math.floor(q.x / l) + ',' + Math.floor(q.z / l), n = ap.get(c) || 0; ap.set(c, n + 1); return n < max; };
  const gente = gente0.filter((q) => cabe(q, 4, 7) && cabe(q, 12, 26)).map((q) => ({ ...q })); console.log('publico', gente0.length, '->', gente.length); gente.forEach((q, i) => { for (let v = 0; v < 6; v++) { const p = proj(q.x, q.z); if (!p || p.d > 4.9) break; const e = 0.8, gx = (proj(q.x + e, q.z)?.d ?? 9) - (proj(q.x - e, q.z)?.d ?? 9), gz = (proj(q.x, q.z + e)?.d ?? 9) - (proj(q.x, q.z - e)?.d ?? 9), l = Math.hypot(gx, gz) || 1, m = 5.0 - p.d + h(i, 12) * 1.8; q.x += gx / l * m; q.z += gz / l * m; } }); // nadie en la calzada

  { const m = new Set(); for (let i = 0; i < OCULTOS.length; i += 2) m.add(Math.round(OCULTOS[i] * 10) + ',' + Math.round(OCULTOS[i + 1] * 10)); for (let i = gente.length - 1; i >= 0; i--) { const q = gente[i]; if (TERRAZA(q.x, q.z) || m.has(Math.round(+q.x.toFixed(1) * 10) + ',' + Math.round(+q.z.toFixed(1) * 10))) gente.splice(i, 1); } console.log('publico a la vista', gente.length); }
  const t = await new THREE.TextureLoader().loadAsync(new URL(MAT + 'publico.webp?v=2', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const n = gente.length, p = new THREE.PlaneGeometry(1.2, 2.4).translate(0, 1.17, 0), g = new THREE.InstancedBufferGeometry(); ['position', 'normal', 'uv'].forEach((k) => g.setAttribute(k, p.attributes[k])); g.setIndex(p.index); g.instanceCount = n;
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4); gente.forEach((q, i) => { let ti = Math.floor(h(i, 3) * 12); if (!q.wave && [0, 1, 3, 8, 10, 11].includes(ti) && h(i, 9) < 0.6) ti = [2, 4, 5, 6, 7, 9][Math.floor(h(i, 4) * 6)]; a.set([q.x, ground(q.x, q.z), q.z, 0.93 + h(i, 5) * 0.12], i * 4); b.set([ti, q.rot + (h(i, 6) - 0.5) * 0.5, h(i, 7), RIT[ti] * (0.85 + h(i, 8) * 0.3)], i * 4); });
  const ia = new THREE.InstancedBufferAttribute(a, 4); ia.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ia', ia); g.setAttribute('ib', new THREE.InstancedBufferAttribute(b, 4));
  const V = (ojo) => `vec3 dC = ${ojo}; dC.y = 0.0; dC = normalize(dC); vec3 der = vec3(dC.z, 0.0, -dC.x); float vi = mod(floor((ib.y - atan(dC.x, dC.z)) / 0.7853982 + 0.5), 8.0), cu = step(0.5, fract(T * ib.w + ib.z)); vQ = vec2((vi + cu * 8.0 + clamp(uv.x, 0.01, 0.99)) / 16.0, 1.0 - (ib.x + 1.0 - clamp(uv.y, 0.004, 0.996)) / 12.0); vS = vec2(ib.z, ib.x);`;
  const VAR = 'attribute vec4 ia, ib; uniform float T; varying vec2 vQ, vS;\n', pos = 'vec3 transformed = ia.xyz + (der * position.x + vec3(0.0, position.y, 0.0)) * ia.w;';
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide, alphaTest: 0.42 });
  m.onBeforeCompile = (s) => { s.uniforms.gen = { value: t }; s.uniforms.T = T;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VAR).replace('#include <beginnormal_vertex>', V('cameraPosition - ia.xyz') + ' vec3 objectNormal = normalize(dC * 0.7 + der * (uv.x - 0.5) * 1.6 + vec3(0.0, 0.65, 0.0));').replace('#include <begin_vertex>', pos);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gen; varying vec2 vQ, vS;').replace('#include <map_fragment>', `vec4 c = texture2D(gen, vQ); { vec2 dx = dFdx(vQ) * vec2(3072.0, 4608.0), dy = dFdy(vQ) * vec2(3072.0, 4608.0); c.a *= 1.0 + 0.25 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); }
      float lu = dot(c.rgb, vec3(0.3, 0.59, 0.11)), ropa = max(smoothstep(0.05, 0.30, (c.b - c.r) / max(c.b, 0.02)), smoothstep(0.45, 0.6, lu) * smoothstep(0.12, 0.04, c.r - c.b)), alto = step(0.42, fract(vQ.y * 12.0)); vec3 ti = 0.5 + 0.5 * cos(6.2831 * (vS.x * 3.7 + vS.y * 0.31 + vec3(0.0, 0.33, 0.62))); ti = mix(vec3(dot(ti, vec3(0.33))), ti, 0.62); c.rgb = mix(c.rgb, lu * mix(vec3(0.35), ti * 1.9 + 0.12, alto), ropa * step(0.3, fract(vS.x * 17.0)) * 0.85 * smoothstep(0.015, 0.06, lu));
      diffuseColor = vec4(c.rgb * 1.05, c.a);`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0;'); };
  m.customProgramCacheKey = () => 'cine-publico';
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = true;
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.42, side: THREE.DoubleSide }); dm.onBeforeCompile = (s) => { s.uniforms.gen = { value: t }; s.uniforms.T = T; s.uniforms.sol = { value: SOL }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 sol;\n' + VAR).replace('#include <begin_vertex>', V('sol') + pos); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gen; varying vec2 vQ, vS;').replace('#include <map_fragment>', 'diffuseColor.a = texture2D(gen, vQ).a;'); }; o.customDepthMaterial = dm; scene.add(o); const PAR = crearParaguas(scene, a, b, gente.map((q, i) => i).filter((i) => b[i * 4] === 5 || b[i * 4] === 9));
  { // flashes: en las aglomeraciones, algunos espectadores hacen fotos cuando pasa el coche
    const cel = new Map(), kk = (x, z) => Math.floor(x / 6) * 4096 + Math.floor(z / 6); gente.forEach((q) => cel.set(kk(q.x, q.z), (cel.get(kk(q.x, q.z)) || 0) + 1)); const F = gente.map((q, i) => [q, i]).filter(([q, i]) => { let c = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) c += cel.get(kk(q.x + u * 6, q.z + v * 6)) || 0; return c >= 9 && h(i, 21) < 0.34; });
    const P = new Float32Array(F.length * 3), Z = new Float32Array(F.length); F.forEach(([q, i], j) => { P.set([q.x + Math.sin(q.rot) * 0.32, ground(q.x, q.z) + 1.52 + h(i, 22) * 0.16, q.z + Math.cos(q.rot) * 0.32], j * 3); Z[j] = h(i, 23); });
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setAttribute('z', new THREE.BufferAttribute(Z, 1));
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { T, coche: FLASH.coche, alto: FLASH.alto },
      vertexShader: `attribute float z; uniform float T, alto; uniform vec3 coche; varying float vI; float hh(float a){ return fract(sin(a * 91.17) * 43758.5453); }
void main(){ float per = 1.2 + z * 1.8, n = floor(T / per + z * 17.0), t = fract(T / per + z * 17.0) * per, d = distance(position.xz, coche.xz), pr = mix(0.80, 0.08, smoothstep(25.0, 130.0, d)); float ini = hh(n + z * 113.0) * per * 0.8, u = t - ini; vI = hh(n * 1.7 + z * 57.0) < pr && u > 0.0 ? exp(-u * 13.0) : 0.0; if (vI < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; } vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_Position.z -= 0.0004 * gl_Position.w; gl_PointSize = clamp(alto * 2.3 * projectionMatrix[1][1] * 0.5 / -m.z, 22.0, 420.0); }`,
      fragmentShader: `varying float vI; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p), n = exp(-r * r * 130.0) * 34.0, a = exp(-r * 5.0) * 2.0, e = exp(-abs(p.y) * 60.0) * exp(-abs(p.x) * 4.0) * 2.2; gl_FragColor = vec4(vec3(0.88, 0.94, 1.0) * (n + a + e) * vI * smoothstep(1.0, 0.75, r), 1.0); }` });
    const fo = new THREE.Points(fg, fm); fo.frustumCulled = false; fo.renderOrder = 5; scene.add(fo); console.log('flashes', F.length); }
  const CEL = 8, malla = new Map(), k = (i, j) => i * 4096 + j; gente.forEach((q, i) => { const c = k(Math.floor(q.x / CEL), Math.floor(q.z / CEL)); (malla.get(c) || malla.set(c, []).get(c)).push(i); });
  const fuera = new Map(); // índice -> desplazamiento lateral
  return { n, aparta(x, z, vx, vz, dt) {
    const v = Math.hypot(vx, vz); let cam = false;
    if (v > 1.5) { const ux = vx / v, uz = vz / v, ci = Math.floor(x / CEL), cj = Math.floor(z / CEL), r = 3; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const q of malla.get(k(ci + i, cj + j)) || []) { const dx = a[q * 4] - x, dz = a[q * 4 + 2] - z, de = dx * ux + dz * uz, la = -dx * uz + dz * ux; if (de < -2.4 || de > 3 + v * 0.75 || Math.abs(la) > 2.0) continue; const s = la >= 0 ? 1 : -1, q0 = Math.min(2.05 - Math.abs(la), dt * 7.5); const fu = de < 2.2 && Math.abs(la) < 1.1 ? 1.15 - Math.abs(la) : q0; a[q * 4] += -uz * s * Math.max(q0, fu); a[q * 4 + 2] += ux * s * Math.max(q0, fu); fuera.set(q, 0.45); cam = true; } }
    fuera.forEach((t0, q) => { const t1 = t0 - dt; a[q * 4 + 1] = ground(a[q * 4], a[q * 4 + 2]) + Math.max(0, Math.sin(Math.max(0, t1) / 0.45 * Math.PI)) * 0.35; if (t1 <= 0) fuera.delete(q); else fuera.set(q, t1); cam = true; });
    if (cam) ia.needsUpdate = true; PAR.paso(x, z, cam);
  } };
}
