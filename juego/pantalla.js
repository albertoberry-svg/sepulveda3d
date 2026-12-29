// Pantalla gigante de la horquilla: LED de 18 x 10 m que retransmite en directo tu coche con cámaras de televisión, con rótulos y tiempos, y la Taberna del Peri debajo.
// Modelo y anuncio: taller_blender/pantalla/. No es un vídeo: cada pocos cuadros se pinta la escena desde una cámara de TV, solo mientras la pantalla está a la vista.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=5';
import { NIEBLA, SOL_VISTO, T } from './cine.js?v=27';
export const SITIO = { x: -922, z: -39, giro: Math.atan2(0.985, 0.13), piso: -30.1, e: 1.15 }; // al fondo de la recta, por fuera de la curva
const VER = 330, LEJOS = 1100, PLAN = { cine: [1280, 1, 15], alta: [1024, 1, 12], media: [768, 2, 10], baja: [512, 3, 8], minima: [0, 9, 4] }; // alcance (m) del espectáculo y de la imagen; por nivel, lo máximo de cerca: ancho, cada cuántos cuadros y rótulos por segundo
// Cuanto más lejos, menos gasto: se pinta al tamaño con que se ve (de 160 puntos a lo máximo), cada menos cuadros, y la bruma y el desenfoque la difuminan.
const ANCHOS = [160, 256, 384, 512, 640, 768, 1024, 1280], suave = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ORO = '#f0c04e', FU = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
const fmt = (t, n = 1) => `${Math.floor(t / 60)}:${(t % 60).toFixed(n).padStart(n ? n + 3 : 2, '0')}`;

export function librePantalla(x, z, m = 0) { // sin árboles ni público en la tarima, ni nada alto delante
  const c = Math.cos(SITIO.giro), s = Math.sin(SITIO.giro), dx = x - SITIO.x, dz = z - SITIO.z, a = (dx * c - dz * s) / SITIO.e, f = (dx * s + dz * c) / SITIO.e; // a: a lo largo; f: hacia el público
  return !((Math.abs(a) < 12.6 + m && f > -6.5 - m && f < 3.4 + m) || (m > 1 && Math.abs(a) < 9 && f > 0 && f < 180));
}

export async function crearPantalla({ scene, ground, renderer, CIR, NC, H, addSeg }) {
  const u = (n) => new URL(n, import.meta.url).href, tl = new THREE.TextureLoader(), [g, t, tp] = await Promise.all([leeGlb(new GLTFLoader(), u('mat/pantalla.glb?v=1')), tl.loadAsync(u(MAT + 'pantalla.webp?v=1')), tl.loadAsync(u(MAT + 'peri_led.webp?v=1'))]);
  t.colorSpace = tp.colorSpace = THREE.SRGBColorSpace; t.flipY = tp.flipY = false; t.anisotropy = tp.anisotropy = 8;
  const G = new THREE.Group(); G.position.set(SITIO.x, SITIO.piso, SITIO.z); G.rotation.y = SITIO.giro; G.scale.setScalar(SITIO.e); g.scene.updateMatrixWorld(true); G.updateMatrixWorld(true);

  // ---- señal de televisión: escena -> revelado -> pantalla
  let W = 0, HH = 0; const esc = new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: LIGERO ? 2 : 4 }); esc.depthTexture = new THREE.DepthTexture(16, 9, THREE.UnsignedIntType);
  const tv = new THREE.WebGLRenderTarget(16, 9, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); tv.texture.anisotropy = 4;
  const cT = new THREE.PerspectiveCamera(30, 16 / 9, 0.25, 420), base = new THREE.Matrix3();
  const rev = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { c: { value: esc.texture }, d: { value: esc.depthTexture }, B: { value: base }, sol: { value: SOL_VISTO }, nf: { value: new THREE.Vector2(cT.near, cT.far) }, px: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 q; uniform sampler2D c, d; uniform mat3 B; uniform vec3 sol; uniform vec2 nf, px; ${NIEBLA}
vec3 aces(vec3 v){ v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v; v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * v, 0.0, 1.0); }
void main(){ vec4 k = texture2D(c, q); vec3 m = (texture2D(c, q + vec2(px.x, 0.0)).rgb + texture2D(c, q - vec2(px.x, 0.0)).rgb + texture2D(c, q + vec2(0.0, px.y)).rgb + texture2D(c, q - vec2(0.0, px.y)).rgb) * 0.25; if (any(isnan(k.rgb))) k = vec4(0.0);
  vec3 V = normalize(B * vec3(q * 2.0 - 1.0, 1.0)), n = nieC(V, sol); float p = texture2D(d, q).r, z = nf.x * nf.y / (nf.y - p * (nf.y - nf.x)), s = max(dot(V, sol), 0.0);
  vec3 a = max(k.rgb + clamp(k.rgb - m, -0.15, 0.15) * 0.5, 0.0) + n * 0.30 * clamp(1.0 - k.a, 0.0, 1.0); // suelo mojado: devuelve la bruma
  a = mix(a, n, clamp(p < 1.0 ? 1.0 - exp(-pow(z * mix(0.0040, 0.0070, s * s * s), 1.15)) : exp(-max(V.y, 0.0) * 9.0) * 0.85, 0.0, 0.9));
  a = aces(a * 1.2); float l = dot(a, vec3(0.2126, 0.7152, 0.0722)); a = max(mix(vec3(l), a, 1.22), 0.0); gl_FragColor = vec4(sqrt(a), 1.0); }` });
  const sq = new THREE.Scene(), cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), rev); quad.frustumCulled = false; sq.add(quad);
  const lienzo = document.createElement('canvas'); lienzo.width = LIGERO ? 768 : 1024; lienzo.height = LIGERO ? 432 : 576; const c = lienzo.getContext('2d'), tr = new THREE.CanvasTexture(lienzo); tr.userData.vivo = true; tr.colorSpace = THREE.SRGBColorSpace; tr.anisotropy = 4; const EC = lienzo.width / 1024;

  // ---- superficies luminosas: puntos de LED de cerca, juntas de los módulos y brillo
  const LED = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 led(vec3 col, vec2 q, vec2 pt, vec2 mo, vec3 v){ vec2 g = q * pt, w = fwidth(g); float c = 1.0 - smoothstep(0.25, 0.75, max(w.x, w.y)); if (c > 0.0) { vec2 f = fract(g) - 0.5; vec3 r = vec3(length(f - vec2(-0.24, 0.0)), length(f), length(f - vec2(0.24, 0.0))); col = mix(col, col * (vec3(0.30) + 1.55 * smoothstep(0.36, 0.14, r)), c); }
  vec2 m = q * mo, j = min(fract(m), 1.0 - fract(m)) / max(fwidth(m), vec2(1e-4)); col *= 0.965 + 0.07 * h1(floor(m)); col *= 0.80 + 0.20 * smoothstep(0.0, 1.1, min(j.x, j.y)); return col * mix(0.62, 1.0, smoothstep(0.05, 0.55, v.z)); }`;
  const luz = { value: 2.3 }, bruma = { value: 1 }, lejos = { value: 0 }; // la luz de los LED atraviesa la niebla: alfa 2, como el coche (cine.js)
  const VL = 'varying vec2 q; varying vec3 vv, vm; void main(){ q = uv; vm = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; vec4 p = modelViewMatrix * vec4(position, 1.0); vv = vec3(0.0, 0.0, abs(dot(normalize(p.xyz), normalize(normalMatrix * normal)))); gl_Position = projectionMatrix * p; }';
  const mL = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { i: { value: tv.texture }, r: { value: tr }, T, luz, bruma, lejos, sol: { value: SOL_VISTO }, hay: { value: 0 }, corte: { value: 0 } }, vertexShader: VL, fragmentShader: `varying vec2 q; varying vec3 vv, vm; uniform sampler2D i, r; uniform vec3 sol; uniform float T, hay, corte, luz, bruma, lejos; ${NIEBLA} ${LED}
void main(){ vec3 a = texture2D(i, q, lejos * 2.2).rgb; a = a * a * hay; vec4 o = texture2D(r, q, lejos * 2.2); a = mix(a, o.rgb, o.a);
  float b = q.x + (q.y - 0.5) * 0.35, x = mix(-0.75, 1.75, corte), w = step(0.001, corte) * (1.0 - smoothstep(0.27, 0.275, abs(b - x))); vec2 k = floor(vec2(b * 32.0, q.y * 18.0)); float aj = mod(k.x + k.y, 2.0), bo = step(0.20, abs(b - x)); a = mix(a, mix(vec3(0.72, 0.46, 0.09), vec3(aj) * 0.85 + 0.01, bo), w); // cortinilla a cuadros de las repeticiones
  gl_FragColor = vec4(led(a, q, vec2(384.0, 216.0), vec2(16.0, 9.0), vv) * luz + 0.012, 1.0 + bruma); gl_FragColor.rgb = mix(gl_FragColor.rgb, nieC(normalize(vm), sol), lejos * 0.85); }` });
  const mF = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { i: { value: tp }, T, luz, bruma, lejos, sol: { value: SOL_VISTO } }, vertexShader: VL, fragmentShader: `varying vec2 q; varying vec3 vv, vm; uniform sampler2D i; uniform vec3 sol; uniform float T, luz, bruma, lejos; ${NIEBLA} ${LED}
void main(){ vec3 a = texture2D(i, vec2(q.x, 1.0 - q.y), lejos * 2.2).rgb; float l = max(a.r, max(a.g, a.b)), s = fract(T * 0.16) * 2.4 - 0.7; a *= 1.0 + 1.3 * exp(-pow((q.x + q.y * 0.06 - s) * 14.0, 2.0)) * smoothstep(0.12, 0.6, l) + 0.05 * sin(T * 2.1);
  vec2 b = vec2(q.x * 16.0, q.y * 1.9), e = min(b, vec2(16.0, 1.9) - b); float bm = step(min(e.x, e.y), 0.075), u = e.y < e.x ? b.x : b.y; a += bm * vec3(1.0, 0.62, 0.16) * smoothstep(0.42, 0.18, abs(fract(u * 2.5) - 0.5)) * (0.25 + 0.95 * step(0.5, fract(u * 0.8333 - T * 0.9))); // bombillas que corren por el marco
  gl_FragColor = vec4(led(a, q, vec2(384.0, 46.0), vec2(16.0, 2.0), vv) * luz + 0.01, 1.0 + bruma); gl_FragColor.rgb = mix(gl_FragColor.rgb, nieC(normalize(vm), sol), lejos * 0.85); }` });
  let led = null; g.scene.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; if (n === 'led' || n === 'faja') { const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }
    const m = n === 'led' ? mL : n === 'faja' ? mF : n === 'foco' ? new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.3, 5) }) : new THREE.MeshStandardMaterial({ map: t, roughness: n === 'metal' ? 0.42 : 0.72, metalness: n === 'metal' ? 0.55 : 0, envMapIntensity: n === 'metal' ? 1 : 0.7, side: n === 'tela' ? THREE.DoubleSide : THREE.FrontSide });
    if (n === 'tela') { m.onBeforeCompile = (s) => { s.uniforms.T = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float T;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = clamp(position.x - (position.x > 0.0 ? 9.35 : -9.35), 0.0, 2.6); transformed.z += sin(k * 3.0 - T * 7.0) * 0.13 * k; transformed.y += sin(k * 2.1 - T * 5.3) * 0.05 * k; }'); }; m.customProgramCacheKey = () => 'bandera'; }
    const x = new THREE.Mesh(o.geometry, m); x.castShadow = !['led', 'faja', 'foco'].includes(n); x.receiveShadow = x.castShadow; if (n === 'led') led = x; G.add(x); });
  scene.add(G); G.updateMatrixWorld(true); G.traverse((o) => { o.matrixAutoUpdate = false; });
  { const e = (a, b) => { const p = new THREE.Vector3(a, 0, b).applyMatrix4(G.matrixWorld); return [p.x, p.z]; }, K = [e(-11.8, 2.5), e(11.8, 2.5), e(11.8, -5.3), e(-11.8, -5.3)]; K.forEach((p, i) => addSeg([...p, ...K[(i + 1) % 4]])); }
  const centro = new THREE.Vector3(0, 8.4, 0.6).applyMatrix4(G.matrixWorld), nor = new THREE.Vector3(Math.sin(SITIO.giro), 0, Math.cos(SITIO.giro)), bola = new THREE.Sphere(centro, 9.5 * SITIO.e), fr = new THREE.Frustum(), mv = new THREE.Matrix4();

  // ---- realización: qué cámara toca según por dónde va el coche
  const en = (k, d, h) => { const a = k * 2, b = ((k + 1) % NC) * 2, ex = CIR[b] - CIR[a], ez = CIR[b + 1] - CIR[a + 1], l = Math.hypot(ex, ez) || 1, x = CIR[a] - ez / l * d, z = CIR[a + 1] + ex / l * d; return new THREE.Vector3(x, Math.max(ground(x, z), H[k] - 1) + h, z); };
  const PLANOS = [[236, 262, 'KM 1,0', en(265, 5.6, 2.6)], [262, 276, 'HELICÓPTERO'], [276, 291, 'KM 1,2 · RECTA', en(294, 6.2, 2.0)], [291, 305, 'CÁMARA A BORDO'], [305, 318, 'GRÚA · KM 1,3', en(322, -5.8, 4.2)], [318, 331, 'CÁMARA PANTALLA', new THREE.Vector3(3, 13.5, 1.4).applyMatrix4(G.matrixWorld)], [331, 352, 'HORQUILLA', en(341, -8.5, 2.6)]];
  const ojo = new THREE.Vector3(), mira = new THREE.Vector3(), aux = new THREE.Vector3(), aux2 = new THREE.Vector3(), M = { plano: '', t: 0, n: 0, seg: 0, para: 0, modo: 'vivo', tm: 0, corte: 0, dicho: false, heli: new THREE.Vector3(), hayHeli: false, tR: 0 };
  const REC = []; let recT = 0; const guarda = { p: new THREE.Vector3(), q: new THREE.Quaternion(), cu: new THREE.Quaternion(), cy: 0 };
  const tapado = (a, b) => { for (let i = 1; i < 16; i++) { const k = i / 16; if (ground(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k) > a.y + (b.y - a.y) * k) return true; } return false; };
  const oculta = (a) => { for (let i = 1; i < 40; i++) { const k = i / 40; if (ground(a.x + (centro.x - a.x) * k, a.z + (centro.z - a.z) * k) > a.y + (centro.y + 5 - a.y) * k) return true; } return false; };
  function encuadra(car, k, v, dt, ahora, largo) {
    const p = car.position; mira.set(p.x, p.y + 0.75, p.z); let e = PLANOS.find((q) => k >= q[0] && k < q[1]), nom = e ? e[2] : 'HELICÓPTERO', talla = 4.6;
    if (M.modo === 'vivo' && M.para > 6) nom = 'GRÚA'; if (e && e[3] && nom !== 'GRÚA' && (tapado(e[3], mira) || e[3].distanceTo(mira) > 150)) nom = 'HELICÓPTERO';
    if (nom === 'HELICÓPTERO') { aux.set(-13, 7.5, 7).applyQuaternion(car.quaternion).add(p); aux.y = Math.max(aux.y, p.y + 6.5, ground(aux.x, aux.z) + 4); if (!M.hayHeli || M.heli.distanceTo(aux) > 40 || M.plano !== nom) M.heli.copy(aux); else M.heli.lerp(aux, 1 - Math.exp(-3.2 * dt)); M.hayHeli = true; ojo.copy(M.heli); talla = 7.5; aux2.set(1 + v * 0.03, 0, 0).applyQuaternion(car.quaternion); mira.add(aux2); }
    else if (nom === 'CÁMARA A BORDO') { ojo.set(largo * 0.5 + 2.3, 1.05, 1.6).applyQuaternion(car.quaternion).add(p); ojo.y = Math.max(ojo.y, ground(ojo.x, ojo.z) + 0.5); mira.y -= 0.12; talla = 1.5 + largo * 0.72; }
    else if (nom === 'GRÚA') { const a = ahora * 0.22, r = 7.2; ojo.set(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); ojo.y = Math.max(p.y + 1.2 + 0.9 * Math.sin(ahora * 0.35), ground(ojo.x, ojo.z) + 0.8); talla = 5.4; }
    else { ojo.copy(e[3]); aux2.set(Math.min(1.6, v * 0.05), 0, 0).applyQuaternion(car.quaternion); mira.add(aux2); }
    const d = ojo.distanceTo(mira), w = ahora; cT.position.copy(ojo); mira.x += Math.sin(w * 1.7) * d * 0.0016; mira.y += Math.sin(w * 2.3 + 1) * d * 0.0014 - talla * 0.055; cT.lookAt(mira); cT.fov = Math.max(5.5, Math.min(58, 2 * Math.atan(talla / 2 / d) * 57.3 * 0.62 * (16 / 9) * 0.9)); cT.updateProjectionMatrix(); cT.updateMatrixWorld();
    if (M.plano !== nom) { M.plano = nom; M.t = 0; }
    const y = Math.tan(cT.fov * Math.PI / 360), m = cT.matrixWorld.elements, x = y * cT.aspect; base.set(m[0] * x, m[4] * y, -m[8], m[1] * x, m[5] * y, -m[9], m[2] * x, m[6] * y, -m[10]);
  }
  function talla(w) { if (w === W) return; W = w; HH = Math.round(w * 9 / 16); esc.setSize(W, HH); tv.setSize(W, HH); rev.uniforms.px.value.set(1 / W, 1 / HH); }

  // ---- rótulos
  const mapa = (() => { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (let i = 0; i < NC; i++) { a = Math.min(a, CIR[i * 2]); b = Math.max(b, CIR[i * 2]); e = Math.min(e, CIR[i * 2 + 1]); f = Math.max(f, CIR[i * 2 + 1]); } const s = Math.min(190 / (b - a), 120 / (f - e)); return { s, x: (x) => (x - (a + b) / 2) * s, y: (z) => (z - (e + f) / 2) * s, r: new Path2D() }; })(); for (let i = 0; i <= NC; i += 3) mapa.r[i ? 'lineTo' : 'moveTo'](mapa.x(CIR[(i % NC) * 2]), mapa.y(CIR[(i % NC) * 2 + 1])); mapa.r.closePath();
  const tx = (s, x, y, f, col, al = 'left', max) => { c.font = `${f} ${FU}`; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y, max); };
  const caja = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  function anuncio(a) { const g = c.createRadialGradient(512, 300, 30, 512, 300, 620); g.addColorStop(0, '#4a1d0e'); g.addColorStop(1, '#070504'); c.fillStyle = g; c.fillRect(0, 0, 1024, 576); const k = 1 + 0.03 * Math.min(1, a / 4), w = 980 * k; c.drawImage(tp.image, 512 - w / 2, 262 - w * 0.0596, w, w * 0.1191); tx('PATROCINA ESTA RETRANSMISIÓN', 512, 176, '700 40px', '#f3ecdc', 'center'); tx('RALLY SEPÚLVEDA  ·  TV', 512, 420, '600 38px', ORO, 'center'); }
  function rotula(D, ahora, viva) {
    c.setTransform(EC, 0, 0, EC, 0, 0); c.clearRect(0, 0, 1024, 576); c.textBaseline = 'alphabetic';
    if (M.modo === 'anuncio') { anuncio(M.tm); tr.needsUpdate = true; return; }
    if (!viva) { caja(0, 0, 1024, 576, '#0d1218'); c.save(); c.translate(560, 270); c.scale(2.7, 2.7); c.strokeStyle = '#3d4a58'; c.lineWidth = 5; c.stroke(mapa.r); c.strokeStyle = '#dfe6ec'; c.lineWidth = 1.6; c.stroke(mapa.r); c.fillStyle = '#ff3524'; c.beginPath(); c.arc(mapa.x(D.x), mapa.y(D.z), 5.5, 0, 7); c.fill(); c.restore(); }
    const rep = M.modo === 'repite', N = 'rgba(9,11,15,0.84)';
    // cabecera
    caja(28, 24, 226, 46, rep ? '#d8a21c' : '#c5161d'); if (!rep && ahora % 1.2 < 0.75) { c.fillStyle = '#fff'; c.beginPath(); c.arc(50, 47, 9, 0, 7); c.fill(); } tx(rep ? 'REPETICIÓN' : 'EN DIRECTO', rep ? 141 : 150, 60, '800 36px', rep ? '#14100a' : '#fff', 'center', 190); caja(254, 24, 290, 46, N); tx('RALLY SEPÚLVEDA', 272, 58, '700 32px', '#fff', 'left', 262);
    tx(rep ? 'CÁMARA LENTA' : viva ? M.plano : 'SEGUIMIENTO EN VIVO', 30, 98, '700 23px', 'rgba(255,255,255,0.92)');
    // torre de tiempos
    const L = D.lista.slice(0, 5), y0 = 122, al = 37; if (L.length) { caja(28, y0, 236, al, ORO); tx('RÉCORDS', 40, y0 + 28, '800 28px', '#14100a'); }
    L.forEach((r, i) => { const y = y0 + al * (i + 1); caja(28, y, 236, al - 2, N); caja(28, y, 32, al - 2, i ? '#e9e9e4' : '#c98bff'); tx(String(i + 1), 44, y + 27, '800 26px', '#111', 'center'); tx(r.n.toUpperCase(), 70, y + 27, '700 26px', '#fff', 'left', 92); tx(i ? '+' + (r.t - L[0].t).toFixed(1) : fmt(r.t), 256, y + 27, '600 25px', i ? '#cfd4da' : ORO, 'right', 88); });
    { const y = y0 + (L.length ? al * (L.length + 1) : 0); caja(28, y, 236, al + 5, '#c5161d'); tx('TÚ', 70, y + 31, '800 31px', '#fff'); const d = D.dif; tx(d === null || d === undefined ? 'EN PISTA' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}`, 256, y + 31, '800 30px', '#fff', 'right', 130); }
    // mapa
    if (viva) { c.save(); c.translate(900, 92); c.fillStyle = 'rgba(9,11,15,0.55)'; c.fillRect(-106, -70, 212, 140); c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 7; c.stroke(mapa.r); c.strokeStyle = '#fff'; c.lineWidth = 3.2; c.stroke(mapa.r); c.fillStyle = '#ff3524'; c.beginPath(); c.arc(mapa.x(D.x), mapa.y(D.z), 8, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.restore(); }
    // tiempo de la vuelta
    caja(28, 452, 452, 100, N); caja(28, 452, 9, 100, D.col || ORO); tx(`VUELTA ${D.lap}/3`, 54, 486, '700 30px', ORO); tx(D.coche, 466, 486, '600 27px', '#cfd4da', 'right', 250); tx(fmt(D.t), 52, 543, '800 66px', D.col || '#fff'); if (D.mejor > 20) { tx('MEJOR', 466, 515, '600 20px', '#9aa3ac', 'right'); tx(fmt(D.mejor, 2), 466, 542, '700 31px', '#c98bff', 'right'); }
    // velocidad y marcha
    const km = Math.round((rep ? M.vr || 0 : D.v) * 3.6); caja(716, 452, 280, 100, N); if (!rep) for (let i = 0; i < 20; i++) caja(728 + i * 13, 460, 10, 11, i / 20 < D.rpm ? (i > 16 ? '#ff3a2a' : i > 12 ? '#ffb52e' : '#58e07c') : 'rgba(255,255,255,0.14)'); tx(String(km), 866, 540, '800 72px', '#fff', 'right'); tx('km/h', 876, 540, '600 26px', '#cfd4da'); if (!rep) tx(String(D.marcha), 966, 516, '800 44px', ORO, 'center');
    tr.needsUpdate = true;
  }

  // ---- cada cuadro: devuelve si ha pintado la señal
  const API = { centro, luz, bruma, grupo: G, led, M, cT, tv, PLANOS, tele: true, fuerza: null,
    paso({ dt, ahora, cam, car, cuerpo, k, kl = k, v, D, nivel, corre, largo = 4, fuera, visto, repon, di }) {
      const d = cam.position.distanceTo(centro), cerca = d < VER; if (corre && dt > 0 && (recT += dt) > 0.033) { recT = 0; REC.push([car.position.x, car.position.y, car.position.z, ...car.quaternion.toArray(), k, cuerpo.rotation.x, cuerpo.rotation.z, v]); if (REC.length > 200) REC.shift(); }
      if (corre && !M.dicho && D.lap === 1 && kl > 232 && kl < 248 && v > 8 && di) { M.dicho = true; di('¡Sonríe, que salimos en la tele!'); } // se ve a lo lejos, antes de que empiece el speaker
      if (!cerca) { M.modo = 'vivo'; M.para = 0; if (kl < 200 || kl > 400) M.dicho = false; M.corte = mL.uniforms.corte.value = 0; if (d > LEJOS) return false; } lejos.value = suave(100, 600, d);
      aux.copy(cam.position).sub(centro); if (aux.dot(nor) < 2) return false; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mv.multiplyMatrices(cam.projectionMatrix, mv.copy(cam.matrixWorld).invert())); const [w0, cada, hz0] = PLAN[nivel] || PLAN.media, hz = cerca ? hz0 : 1.5; let si = fr.intersectsSphere(bola);
      if (si && d > 120) { if (ahora - (M.tT || -9) > 0.4 || ahora < M.tT) { M.tT = ahora; M.tapa = oculta(cam.position); } si = !M.tapa; } // detrás de una loma no se pinta
            M.t += dt; M.tm += dt; M.corte = M.corte > 0 ? (M.corte + dt * 1.5 >= 1 ? 0 : M.corte + dt * 1.5) : 0; mL.uniforms.corte.value = M.corte;
      M.para = v < 1.5 && corre && cerca ? M.para + dt : 0; // si te paras a mirar: repetición a cámara lenta, anuncio y grúa alrededor del coche
      if (M.modo === 'vivo' && M.para > 2.5 && M.para < 6 && REC.length > 90 && v < 1.5) { M.modo = 'repite'; M.tm = 0; M.corte = 0.001; M.cinta = REC.slice(0, -70); if (M.cinta.length < 40) M.cinta = REC.slice(); }
      else if (M.modo === 'repite' && (M.tm > M.cinta.length / 30 / 0.55 || v > 5)) { M.modo = v > 5 ? 'vivo' : 'anuncio'; M.tm = 0; M.corte = 0.001; } else if (M.modo === 'anuncio' && (M.tm > 4.5 || v > 5)) { M.modo = 'vivo'; M.corte = 0.001; M.para = Math.max(M.para, 6.1); }
      if (!si) return false; const tope = LIGERO ? Math.min(640, w0) : w0, alto = renderer.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360), pide = Math.min(tope, 16 * SITIO.e * alto / Math.max(d, 8) * (d < 110 ? 2.4 : 1.7)); // puntos con que se ve, y un poco más para que quede nítida
      if (pide > (M.w || 0) || pide < (M.w || 0) * 0.55 || M.w > tope) M.w = ANCHOS.find((q) => q >= pide) || tope; const w = w0 ? Math.min(M.w, tope) : 0, n = Math.round((cada + (LIGERO ? 1 : 0)) * (d < 110 ? 1 : d < 200 ? 2 : d < VER ? 3 : 10)); let ha = false; mL.uniforms.hay.value = w && M.modo !== 'anuncio' ? 1 : 0;
      if (w && M.modo !== 'anuncio' && (M.n++ % n === 0 || !M.listo)) { M.listo = ha = true; talla(w); let kk = k;
        const rp = M.modo === 'repite' && M.cinta[Math.min(M.cinta.length - 1, Math.floor(M.tm * 30 * 0.55))]; if (rp) { guarda.p.copy(car.position); guarda.q.copy(car.quaternion); guarda.x = cuerpo.rotation.x; guarda.z = cuerpo.rotation.z; car.position.set(rp[0], rp[1], rp[2]); car.quaternion.set(rp[3], rp[4], rp[5], rp[6]); kk = rp[7]; cuerpo.rotation.x = rp[8]; cuerpo.rotation.z = rp[9]; M.vr = rp[10]; }
        encuadra(car, API.fuerza ? PLANOS.find((q) => q[2] === API.fuerza)[0] : kk, v, dt * n, ahora, largo); visto(cT, HH);
        const au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, rt = renderer.getRenderTarget(), vi = fuera.map((o) => [o, o.visible]); vi.forEach(([o]) => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
        renderer.setRenderTarget(esc); renderer.render(scene, cT); renderer.setRenderTarget(tv); renderer.render(sq, cq); renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu; vi.forEach(([o, x]) => { o.visible = x; });
        if (rp) { car.position.copy(guarda.p); car.quaternion.copy(guarda.q); cuerpo.rotation.x = guarda.x; cuerpo.rotation.z = guarda.z; } repon(); }
      if (ahora - M.tR > 1 / hz || ahora < M.tR) { M.tR = ahora; rotula(D, ahora, w > 0); } return ha;
    },
    prepara() { rotula({ lista: [], lap: 1, t: 0, v: 0, rpm: 0, marcha: 1, coche: '', x: CIR[0], z: CIR[1], dif: null }, 0, true); renderer.initTexture(tr); renderer.initTexture(t); renderer.initTexture(tp); } };
  API.prepara(); return API;
}
