// Nivel «Cine»: cielo real, día nublado con lluvia y posproceso (reflejos en el suelo mojado, oclusión, niebla, desenfoque de movimiento, resplandor y revelado).
// En el canal alfa de la escena viajan dos marcas: menos de 1 = suelo mojado (cuánto refleja); 2 = coche del jugador (no se desenfoca).
import * as THREE from 'three';
import { MAT } from './ligero.js?v=2';
import { VIVO, GLSL as REFLEJO, ponUniformes } from './reflejo.js?v=7';

export const SOL = new THREE.Vector3(-0.62, 0.40, -0.48).normalize(); // sol bajo de tarde, que se cuela entre la lluvia
export const COCHE_INV = { value: new THREE.Matrix4().makeTranslation(0, -999, 0) };
export const T = { value: 0 }; // reloj común de los sombreadores
const SOL_CIELO = 11 * Math.PI / 180, SOL_U = 0.5986;
export const SOL_VISTO = new THREE.Vector3(SOL.x, Math.tan(SOL_CIELO) * Math.hypot(SOL.x, SOL.z), SOL.z).normalize();
// color del aire según hacia dónde se mira: crema encendida hacia el sol, ocre apagado de espaldas (la llovizna dispersa la luz hacia delante)
export const NIEBLA = `vec3 nieC(vec3 V, vec3 so){ float a = dot(V, so), s = max(a + 0.10 * V.y * V.y * a, 0.0), s2 = s * s, s4 = s2 * s2, s8 = s4 * s4; a = 0.5 + 0.5 * a; return vec3(0.350, 0.318, 0.268) + vec3(0.285, 0.172, 0.047) * a * a + vec3(0.42, 0.295, 0.15) * s4 * s + vec3(0.52, 0.375, 0.19) * s8 * s8 * s8 * s2; }`;
const carga = (u) => new Promise((ok, ko) => new THREE.TextureLoader().load(new URL(u.replace('mat/', MAT), import.meta.url).href, ok, undefined, ko));

export const poda = (L, f, k = 0) => (f >= 1 ? L : L.filter((_, i) => { const s = Math.sin(i * 91.7 + k * 17.3 + 4.1) * 43758.5453; return s - Math.floor(s) < f; })); // se queda con una parte, repartida por igual
export async function crearCielo(renderer, scene) {
  const t = await carga('mat/cielo.webp'); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const giro = Math.atan2(SOL.z, SOL.x) / (2 * Math.PI) - SOL_U;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: t }, giro: { value: giro }, sol: { value: SOL_VISTO }, env: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform float giro, env; uniform vec3 sol; ${NIEBLA}
void main(){ vec3 n = normalize(d); float el = asin(clamp(n.y, -1.0, 1.0)) - 0.073; el = max(el, -0.02);
  float u = atan(n.z, n.x) / 6.2831853 - giro; float v = 1.0 - (0.5 - el / 3.14159265) * 2048.0 / 1100.0;
  vec3 c = pow(textureLod(t, vec2(u, v), 0.0).rgb, vec3(2.6)) * 12.0;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), l2 = 0.42 + 0.95 * pow(l / (l + 0.55), 0.8); c = mix(vec3(l2), c / max(l, 1e-3) * l2, 0.10) * vec3(0.93, 0.985, 1.05); // cielo cubierto: se quita el sol y se comprime
  float s = max(dot(n, sol), 0.0), nube = smoothstep(0.55, 1.25, l2); c *= mix(vec3(0.74, 0.635, 0.50), vec3(0.94, 0.745, 0.51), 0.5 + 0.5 * dot(n, sol)); // nubes teñidas
  c += vec3(1.0, 0.76, 0.44) * (0.30 * pow(s, 4.0) * (0.5 + nube) + 0.8 * pow(s, 30.0) * (0.6 + 0.8 * nube) + 3.0 * pow(s, 260.0));
  c = mix(nieC(n, sol), c, smoothstep(0.0, 0.30, n.y));
  if (env > 0.5) { c = min(c, vec3(9.0)) + vec3(1.0, 0.74, 0.42) * 9.0 * pow(s, 90.0); c *= vec3(0.93, 1.0, 1.13); c = mix(vec3(0.215, 0.172, 0.112), c, smoothstep(-0.06, 0.02, n.y)); }
  gl_FragColor = vec4(c, 1.0); }` });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(1300, 48, 24), m); domo.renderOrder = 3; // después de lo opaco: solo se calcula el cielo que se ve
  domo.frustumCulled = false;
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); m.uniforms.env.value = 1; es.add(domo); scene.environment = pm.fromScene(es, 0.0, 0.1, 3000).texture; m.uniforms.env.value = 0; pm.dispose();
  scene.environmentIntensity = 0.80; scene.add(domo); return domo; // menos cielo y más sol: así se separan luz y sombra
}

// ---------------------------------------------------------------- lluvia
export function crearLluvia(scene, cuanta = 1) {
  const N = Math.round(11000 * cuanta), g = new THREE.InstancedBufferGeometry(), sem = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sem[i] = Math.random();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sem', new THREE.InstancedBufferAttribute(sem, 4)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { T, vc: { value: new THREE.Vector3() }, cerca: { value: 0.6 }, sol: { value: SOL_VISTO } },
    vertexShader: `attribute vec4 sem; uniform float T, cerca; uniform vec3 vc, sol; varying float a; varying vec2 q; varying float br;
void main(){ vec3 B = vec3(34.0, 18.0, 34.0), v = vec3(1.6, -11.0 - sem.w * 3.0, 0.9);
  vec3 p = mod(sem.xyz * B + v * T - cameraPosition, B) - B * 0.5 + cameraPosition;
  vec3 e = (v - vc) * 0.0085; vec3 w = p + e * position.y; vec3 ojo = normalize(p - cameraPosition), lado = normalize(cross(e, ojo));
  float d = length(p - cameraPosition); w += lado * position.x * (0.0011 + d * 0.00042);
  a = smoothstep(cerca, cerca + 1.6, d) * smoothstep(17.0, 9.0, d); q = position.xy; br = pow(max(dot(ojo, normalize(sol)), 0.0), 6.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: 'varying float a, br; varying vec2 q; void main(){ float f = (1.0 - q.x * q.x) * sin(q.y * 3.1416); gl_FragColor = vec4(mix(vec3(0.66, 0.62, 0.54), vec3(1.9, 1.5, 0.95), br), a * f * (0.20 + 0.16 * br));  }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o;
}

// ---------------------------------------------------------------- posproceso
const VS = 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMUN = `varying vec2 uv0; uniform sampler2D tC, tD; uniform mat4 iVP, VP; uniform vec3 ojo; uniform vec2 px; uniform float T;
float prof(vec2 u){ return textureLod(tD, u, 0.0).r; }
vec3 mundo(vec2 u, float d){ vec4 p = iVP * vec4(vec3(u, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;
export function crearPost(renderer, Q) {
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const mk = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { ...HF, ...o });
  const esc = mk({ samples: Q.muestras, depthBuffer: true }); esc.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); esc.depthTexture.minFilter = esc.depthTexture.magFilter = THREE.NearestFilter;
  const ao = mk(), ao2 = mk(), A = mk(), B = mk(), rayos = mk(), NB = 6, baja = Array.from({ length: NB }, () => mk()), sube = Array.from({ length: NB - 1 }, () => mk());
  const U = { iVP: { value: new THREE.Matrix4() }, VP: { value: new THREE.Matrix4() }, VPa: { value: new THREE.Matrix4() }, ojo: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() }, T, sol: { value: SOL_VISTO }, solP: { value: new THREE.Vector3() }, blur: { value: 0 }, near: { value: 0.3 } };
  const pase = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...U, ...Object.fromEntries(Object.keys(u).map((k) => [k, { value: u[k] }])) } });

  const mAO = pase(COMUN + `vec2 cen(vec2 u){ return (floor(u / px + 0.25) + 0.5) * px; } // centro del píxel: a media resolución uv0 cae en el borde y salían rayas
vec3 pos(vec2 u){ return mundo(u, prof(u)); }
void main(){ vec2 c0 = cen(uv0); float d = prof(c0); if (d >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 P = mundo(c0, d), x1 = pos(c0 + vec2(px.x, 0.0)) - P, x2 = P - pos(c0 - vec2(px.x, 0.0)), y1 = pos(c0 + vec2(0.0, px.y)) - P, y2 = P - pos(c0 - vec2(0.0, px.y));
  vec3 N = normalize(cross(dot(x1, x1) < dot(x2, x2) ? x1 : x2, dot(y1, y1) < dot(y2, y2) ? y1 : y2)); float z = length(P - ojo), r = clamp(0.75 / z, 0.004, 0.16), o = 0.0, g = ign(gl_FragCoord.xy) * 6.2832;
  for (int i = 0; i < ${Q.ao || 1}; i++) { float f = (float(i) + 0.5) / ${(Q.ao || 1).toFixed(1)}, a = g + float(i) * 2.39996; vec2 u = cen(c0 + vec2(cos(a) * px.x / px.y, sin(a)) * r * f); float q = prof(u); if (q >= 1.0 || u.y < 0.0 || u.x < 0.0 || u.x > 1.0) continue; vec3 v = mundo(u, q) - P; float l = length(v); o += max(0.0, dot(v, N) / (l + 1e-4) - 0.12) * smoothstep(2.2, 0.3, l); }
  gl_FragColor = vec4(clamp(1.0 - o / ${(Q.ao || 1).toFixed(1)} * 2.4, 0.0, 1.0), z, 0.0, 1.0); }`, { tC: null, tD: esc.depthTexture });
  const mAOb = pase(COMUN + 'void main(){ vec2 c = textureLod(tC, uv0, 0.0).rg; float s = 0.0, w = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 q = textureLod(tC, uv0 + vec2(x, y) * px * 2.0, 0.0).rg; float k = exp(-abs(q.g - c.g) * 6.0 / (1.0 + c.g * 0.1)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }', { tC: ao.texture, tD: esc.depthTexture });

  // luz indirecta tapada + reflejos en lo mojado + niebla
  const mComp = pase(COMUN + `uniform sampler2D tAO; uniform vec3 sol; uniform float near, conAO, pasos; ${NIEBLA}
${REFLEJO}float lin(vec3 p){ return (VP * vec4(p, 1.0)).w; }
vec3 color(vec2 u){ return min(textureLod(tC, u, 0.0).rgb, vec3(14.0)); }
void main(){ vec4 c = textureLod(tC, uv0, 0.0); float d = prof(uv0); vec3 P = mundo(uv0, d), V = P - ojo; float z = length(V); V /= z; float coche = step(1.5, c.a);
  vec3 Ng = cross(dFdx(P), dFdy(P)), c0 = c.rgb; // la inclinación se mide aquí, fuera de los «if»: dentro, algunas gráficas de Windows dan un número inválido en el borde de lo mojado y salía un contorno de luz
  if (d < 1.0) {
    ${Q.ao ? '{ float o = mix(1.0, textureLod(tAO, uv0, 0.0).r, 0.92 * conAO); vec3 al = clamp(c.rgb * 1.6, 0.0, 0.75); c.rgb *= max(vec3(o), ((o * (2.0404 * al - 0.3324) + (-4.7951 * al + 0.6417)) * o + (2.7552 * al + 0.6903)) * o); } // la luz que rebota en los rincones claros los tiñe de su color; // sin oclusión, su textura está en negro: hay que dejar de usarla' : ''}
    float moj = clamp(1.0 - c.a, 0.0, 1.0);
    if (moj > 0.10 && z < 95.0) {
      float lN = length(Ng); vec3 N = lN > 1e-12 ? Ng / lN : vec3(0.0, 1.0, 0.0); if (N.y < 0.0) N = -N; N = normalize(mix(N, vec3(0.0, 1.0, 0.0), N.y < 0.8 ? 1.0 : 0.25));
      float jit = ign(gl_FragCoord.xy + fract(T) * 61.0), rug = (1.0 - moj) * 0.05 + 0.002; vec2 k = (vec2(h21(floor(P.xz * 90.0)), h21(floor(P.zx * 90.0) + 7.0)) - 0.5) * rug; N = normalize(N + vec3(k.x, 0.0, k.y));
      vec3 R = reflect(V, N); float fr = 0.04 + 0.96 * pow(clamp(1.0 - dot(-V, N), 0.0, 1.0), 5.0); vec3 Q = P + N * (0.03 + z * 0.003); float paso = 0.16 + z * 0.012, t = paso * jit; bool ok = false; vec2 rh = normalize(R.xz), sh = normalize(sol.xz); float al = max(dot(rh, sh), 0.0); vec3 bru = nieC(normalize(vec3(R.x, abs(R.y) * 0.5, R.z)), sol) * moj * (0.55 * fr + 0.20 * pow(al, 7.0) * smoothstep(0.0, 0.10, fr + 0.03)); vec2 u; float ant = 0.0, kv = 0.0, np = pasos; ${VIVO ? 'if (cuboF > 0.0) { kv = cuboF * smoothstep(38.0, 14.0, distance(P, cuboP[0])); if (moj < 0.23 && kv > 0.98) np = 0.0; } // ahí manda el cubo: no hace falta buscar en la pantalla' : ''}
      for (int i = 0; i < ${Q.reflejos}; i++) { if (float(i) >= np) break; t += paso; paso *= ${(1 + 0.19 * Math.pow(26 / Math.max(6, Q.reflejos), 0.95)).toFixed(3)}; vec3 S = Q + R * t; vec4 s = VP * vec4(S, 1.0); if (s.w < near) break; u = s.xy / s.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break; float q = prof(u); if (q >= 1.0) { ant = t; continue; } float dz = s.w - lin(mundo(u, q));
        if (dz > 0.0 && dz < paso * 1.6 + 0.25 && S.y - P.y > 0.10 + z * 0.004) { float a = ant, b = t; for (int j = 0; j < 5; j++) { float m = (a + b) * 0.5; vec4 e = VP * vec4(Q + R * m, 1.0); vec2 w = e.xy / e.w * 0.5 + 0.5; if (e.w - lin(mundo(w, prof(w))) > 0.0) { b = m; u = w; } else a = m; } t = b; ok = true; break; } ant = t; }
      float mr = clamp(fr * 1.35, 0.0, 1.0) * moj, w = 0.0; vec3 r = vec3(0.0);
      if (ok) { float ab = (0.25 + (1.0 - moj) * 2.6) * clamp(t * 0.5, 0.2, 5.0) / z * 0.06; r = color(u) * 0.3 + color(u + vec2(0.0, ab)) * 0.22 + color(u - vec2(0.0, ab)) * 0.22 + color(u + vec2(ab * 0.2, 2.0 * ab)) * 0.13 + color(u - vec2(ab * 0.2, 2.0 * ab)) * 0.13;
        w = smoothstep(0.0, 0.08, u.x) * smoothstep(1.0, 0.92, u.x) * smoothstep(1.0, 0.9, u.y); }
      ${VIVO ? 'if (cuboF > 0.0) { w *= mix(1.0, smoothstep(0.22, 0.46, moj), kv); c.rgb = mix(c.rgb, vivo(P, R, 0.10 + (1.0 - moj) * 0.45), mr * kv * (1.0 - w)); bru *= 1.0 - 0.45 * kv * (1.0 - w); } // lo poco mojado, y lo que se sale de la pantalla, se busca en el cubo del coche: sale difuminado y sin punteado' : ''}
      c.rgb = mix(c.rgb, r, mr * w) + bru * mix(1.0, 0.75 * smoothstep(0.75, 0.35, moj), w); // el suelo mojado devuelve la bruma encendida
    }
  }
  if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = any(isnan(c0)) || any(isinf(c0)) ? vec3(0.0) : c0; // un número inválido nunca se pinta como luz
  float s = max(dot(V, sol), 0.0); vec3 nie = nieC(V, sol);
  float f = d < 1.0 ? 1.0 - exp(-pow(z * mix(0.0037, 0.0078, s * s * s), 1.15) * (1.0 - coche)) : exp(-max(V.y, 0.0) * 9.0) * 0.85;
  c.rgb = mix(c.rgb, nie, clamp(f, 0.0, 0.93)); gl_FragColor = vec4(min(c.rgb, vec3(40.0)), coche); }`, { tC: esc.texture, tD: esc.depthTexture, tAO: ao2.texture, conAO: 1, pasos: Q.reflejos }); ponUniformes(mComp.uniforms);

  const mBlur = pase(COMUN + `uniform mat4 VPa; uniform float blur; void main(){ vec4 c = textureLod(tC, uv0, 0.0); if (c.a > 0.5 || blur <= 0.0) { gl_FragColor = c; return; }
  float d = min(prof(uv0), 0.99999); vec4 q = VPa * vec4(mundo(uv0, d), 1.0); vec2 v = (uv0 - (q.xy / q.w * 0.5 + 0.5)) * blur; float l = length(v); if (l > 0.045) v *= 0.045 / l; if (l < 0.0006) { gl_FragColor = c; return; }
  float j = ign(gl_FragCoord.xy) - 0.5; vec3 s = c.rgb; float w = 1.0; for (int i = -5; i <= 5; i++) { vec4 e = textureLod(tC, uv0 + v * (float(i) + j) / 10.0, 0.0); float k = 1.0 - step(0.5, e.a); s += e.rgb * k; w += k; } gl_FragColor = vec4(s / w, 0.0); }`, { tC: A.texture, tD: esc.depthTexture });
  const mBaja = pase('varying vec2 uv0; uniform sampler2D tC; uniform vec2 paso; uniform float um; void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = textureLod(tC, uv0 + vec2(x, y) * paso, 0.0).rgb; float l = max(c.r, max(c.g, c.b)); if (um > 0.0) c *= smoothstep(um, um * 3.0, l) ; float k = 1.0 / (1.0 + l * step(0.001, um)); s += c * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }', { tC: null, paso: new THREE.Vector2(), um: 0 });
  const mSube = pase('varying vec2 uv0; uniform sampler2D tC, tG; uniform vec2 paso; void main(){ vec3 s = textureLod(tG, uv0, 0.0).rgb * 4.0; s += (textureLod(tG, uv0 + vec2(paso.x, 0.0), 0.0) + textureLod(tG, uv0 - vec2(paso.x, 0.0), 0.0) + textureLod(tG, uv0 + vec2(0.0, paso.y), 0.0) + textureLod(tG, uv0 - vec2(0.0, paso.y), 0.0)).rgb * 2.0; s += (textureLod(tG, uv0 + paso, 0.0) + textureLod(tG, uv0 - paso, 0.0) + textureLod(tG, uv0 + vec2(paso.x, -paso.y), 0.0) + textureLod(tG, uv0 + vec2(-paso.x, paso.y), 0.0)).rgb; gl_FragColor = vec4(textureLod(tC, uv0, 0.0).rgb + s / 16.0 * 0.85, 1.0); }', { tC: null, tG: null, paso: new THREE.Vector2() });
  const mRay = pase(COMUN + 'uniform vec3 solP; void main(){ if (solP.z <= 0.0) { gl_FragColor = vec4(0.0); return; } vec2 v = (solP.xy - uv0) / 13.0; float j = ign(gl_FragCoord.xy), k = 1.0; vec3 s = vec3(0.0); vec2 u = uv0 + v * j; for (int i = 0; i < 12; i++) { if (u.x >= 0.0 && u.x <= 1.0 && u.y >= 0.0 && u.y <= 1.0) s += min(textureLod(tC, u, 0.0).rgb, vec3(4.0)) * step(1.0, prof(u)) * k; u += v; k *= 0.912; } gl_FragColor = vec4(s / 12.0 * solP.z, 1.0); }', { tC: B.texture, tD: esc.depthTexture });
  const mFin = pase(COMUN + `uniform sampler2D tG, tR; uniform float nitidez, expo;
vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c){ c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = rrt(c); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }
void main(){ vec2 q = uv0 - 0.5; float r2 = dot(q, q); vec2 ca = q * r2 * 0.006; vec3 c = vec3(textureLod(tC, uv0 + ca, 0.0).r, textureLod(tC, uv0, 0.0).g, textureLod(tC, uv0 - ca, 0.0).b);
  vec3 m = (textureLod(tC, uv0 + vec2(px.x, 0.0), 0.0) + textureLod(tC, uv0 - vec2(px.x, 0.0), 0.0) + textureLod(tC, uv0 + vec2(0.0, px.y), 0.0) + textureLod(tC, uv0 - vec2(0.0, px.y), 0.0)).rgb * 0.25; c = max(c + clamp(c - m, -0.12, 0.12) * nitidez, 0.0);
  c += textureLod(tG, uv0, 0.0).rgb * 0.16; c += textureLod(tR, uv0, 0.0).rgb * vec3(1.0, 0.76, 0.44) * 0.26 * (1.0 - 0.8 * step(0.5, textureLod(tC, uv0, 0.0).a));
  c = aces(c * expo); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.04); c *= mix(vec3(0.99, 1.0, 0.97), vec3(1.015, 1.0, 0.965), smoothstep(0.05, 0.6, l)); c = pow(max(c, 0.0), vec3(1.10));
  c *= 1.0 - smoothstep(0.22, 0.70, r2) * 0.35; c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c += (h21(gl_FragCoord.xy + fract(T) * 91.0) - 0.5) * 0.028; gl_FragColor = vec4(c, 1.0); }`, { tC: B.texture, tG: sube[0].texture, tR: rayos.texture, nitidez: 0.35, expo: 1.17, tD: null });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mFin), sq = new THREE.Scene(), cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sq.add(quad);
  const pinta = (m, d) => { quad.material = m; renderer.setRenderTarget(d); renderer.render(sq, cq); };
  let W = 0, H = 0; const v = new THREE.Vector2(), sv = new THREE.Vector4(), ultVP = new THREE.Matrix4(); let hay = false;
  function talla() { renderer.getDrawingBufferSize(v); if (v.x === W && v.y === H) return; W = v.x; H = v.y; esc.setSize(W, H); [A, B].forEach((r) => r.setSize(W, H)); const w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2); [ao, ao2].forEach((r) => r.setSize(w2, h2)); rayos.setSize(Math.ceil(W / 6), Math.ceil(H / 6)); baja.forEach((r, i) => r.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); sube.forEach((r, i) => r.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); U.px.value.set(1 / W, 1 / H); hay = false; }
  const V = { reflejos: Q.reflejos, ao: Q.ao > 0, estela: Q.estela, rayos: Q.rayos }; // lo que se puede apagar en marcha
  return { esc, U, mFin, V, m: { mAO, mAOb, mComp, mBlur, mRay }, r: { ao, ao2, A, B, rayos },
    get objetivo() { talla(); return esc; },
    render(scene, cam, dt, corte) {
      talla(); cam.updateMatrixWorld(); renderer.setRenderTarget(esc); renderer.setClearColor(0x000000, 1); renderer.render(scene, cam);
      U.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.iVP.value.copy(U.VP.value).invert(); U.VPa.value.copy(hay && !corte ? ultVP : U.VP.value); ultVP.copy(U.VP.value); hay = true; U.ojo.value.copy(cam.position); U.blur.value = dt > 0 ? Math.min(1.2, 0.011 / dt) : 0; U.near.value = cam.near;
      sv.set(cam.position.x + SOL_VISTO.x * 1000, cam.position.y + SOL_VISTO.y * 1000, cam.position.z + SOL_VISTO.z * 1000, 1).applyMatrix4(U.VP.value); const ax = sv.x / sv.w, ay = sv.y / sv.w; U.solP.value.set(ax * 0.5 + 0.5, ay * 0.5 + 0.5, sv.w > 0 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(ax), Math.abs(ay)) - 0.9) * 1.6) : 0);
      mComp.uniforms.conAO.value = V.ao ? 1 : 0; mComp.uniforms.pasos.value = V.reflejos;
      if (V.ao) { pinta(mAO, ao); pinta(mAOb, ao2); } if (V.estela) { pinta(mComp, A); pinta(mBlur, B); } else pinta(mComp, B);
      let src = B.texture, sw = W, sh = H; baja.forEach((r, i) => { mBaja.uniforms.tC.value = src; mBaja.uniforms.paso.value.set(1 / sw, 1 / sh); mBaja.uniforms.um.value = i ? 0 : 0.9; pinta(mBaja, r); src = r.texture; sw = r.width; sh = r.height; });
      let g = baja[NB - 1]; for (let i = NB - 2; i >= 0; i--) { mSube.uniforms.tC.value = baja[i].texture; mSube.uniforms.tG.value = g.texture; mSube.uniforms.paso.value.set(1 / g.width, 1 / g.height); pinta(mSube, sube[i]); g = sube[i]; }
      if (!V.rayos) U.solP.value.z = 0; if (U.solP.value.z > 0) pinta(mRay, rayos); else if (rayos.usado) { pinta(mRay, rayos); } rayos.usado = U.solP.value.z > 0; pinta(mFin, null);
    } };
}
