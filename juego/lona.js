// La lona de «Luminaria» en el piñón junto al Ayuntamiento (Alberto, 26-12-2026: propaganda de un grupo de teatro sin ánimo de lucro). El cartel es el suyo, tal cual.
import * as THREE from 'three';
import { MAT, LIGERO } from './ligero.js?v=2';
import { T } from './cine.js?v=17';
const RAZON = 518 / 386, SITIOS = [ // centro del borde de arriba, normal hacia la calle, ancho; balcon: cuelga suelta de la barandilla
  { x: 25.72 - 0.208 * 3.04 - 0.978 * 0.22, z: 16.3 + 0.978 * 3.04 - 0.208 * 0.22, y: 5.15, n: [-0.978, -0.208], an: 3.5, giro: 0.0098, focos: true } /* a 10 cm del muro y paralela a él: las esquinas se metían dentro; con dos focos (Alberto, 26-12-2026) */,
  { x: 16.45 * 0.7431 + 17.27 * 0.6691, z: -16.45 * 0.6691 + 17.27 * 0.7431, y: 3.20, n: [0.6691, 0.7431], an: 2.3, balcon: true }];
export async function crearLona({ scene }) {
  const t = await new THREE.TextureLoader().loadAsync(new URL(MAT + 'luminaria.webp?v=1', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIGERO ? 4 : 8;
  const L = SITIOS.map((q) => tiende(scene, t, q));
  return { mira(cx, cz) { for (const l of L) l.mira(cx, cz); } };
}
function tiende(scene, t, { x: X, z: Z, y: Y, n: N, an: AN, balcon, giro = 0, focos }) {
  const AL = AN * RAZON, G = new THREE.Group(); G.name = 'lona'; G.position.set(X, Y - AL / 2, Z); G.rotation.y = Math.atan2(N[0], N[1]) + giro;
  const g = new THREE.PlaneGeometry(AN, AL, 26, 34), m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.10 });
  m.onBeforeCompile = (s) => { s.uniforms.T = T; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform float T; float aire(vec2 p){ vec2 q = p / vec2(${(AN / 2).toFixed(2)}, ${(AL / 2).toFixed(3)}); float r = 0.55 + 0.45 * sin(T * 0.51) * sin(T * 0.33 + 2.0); ${balcon ? 'float k = (1.0 - q.y) * 0.5; return 0.02 + k * k * (0.05 + 0.10 * r) + k * (0.030 * r * sin(p.x * 2.6 - T * 2.2 + p.y * 1.3) + 0.016 * sin(p.x * 5.0 + T * 3.1))' : 'float suelto = (1.0 - q.x * q.x) * (1.0 - q.y * q.y * 0.86); return suelto * (0.05 + 0.075 * r + 0.022 * sin(p.y * 2.3 - T * 1.9 + p.x) + 0.014 * sin(p.x * 3.7 + T * 2.6))'} + 0.012 * cos(p.x * ${(Math.PI * 2 / (AN / 6)).toFixed(3)}) * smoothstep(0.75, 1.0, abs(q.y)); }`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal; { float e = 0.03, a = aire(position.xy); objectNormal = normalize(vec3(a - aire(position.xy + vec2(e, 0.0)), a - aire(position.xy + vec2(0.0, e)), e)); }').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += aire(position.xy);'); if (focos) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec2 a = (vEmissiveMapUv - vec2(0.24, 1.0)) * vec2(1.9, 1.05), b = (vEmissiveMapUv - vec2(0.76, 1.0)) * vec2(1.9, 1.05); totalEmissiveRadiance *= 1.0 + vec3(1.0, 0.90, 0.72) * 3.6 * (exp(-dot(a, a) * 2.6) + exp(-dot(b, b) * 2.6)); }'); }; m.customProgramCacheKey = () => 'lona' + !!balcon + !!focos;
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o);
  // dobladillo, ollaos y las cuerdas a las argollas de la pared
  const V = [], I = [], C = [], c = new THREE.Color(), mete = (geo, color) => { const b = V.length / 3, p = geo.attributes.position; c.set(color); for (let i = 0; i < p.count; i++) { V.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(c.r, c.g, c.b); } for (let i = 0; i < geo.index.count; i++) I.push(b + geo.index.getX(i)); geo.dispose(); };
  const cuerda = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.CylinderGeometry(0.008, 0.008, L, 5); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); q.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); mete(q, '#d9d2bf'); };
  for (let i = 0; i <= 6; i++) for (const s of balcon ? [1] : [-1, 1]) { const x = -AN / 2 + 0.07 + i * (AN - 0.14) / 6, y = s * (AL / 2 - 0.07); mete(new THREE.TorusGeometry(0.032, 0.010, 6, 12).translate(x, y, 0.03), '#b9b4a6'); cuerda([x, y, 0.02], [x * 1.02, y + s * (balcon ? 0.10 : 0.24), balcon ? -0.05 : -0.09]); if (!balcon) mete(new THREE.TorusGeometry(0.026, 0.008, 5, 10).translate(x * 1.02, y + s * 0.25, -0.085), '#3a3835'); }
  if (balcon) mete(new THREE.CylinderGeometry(0.018, 0.018, AN + 0.06, 8).rotateZ(Math.PI / 2).translate(0, -AL / 2 + 0.02, 0.10), '#8a7a5c'); // el listón que la tensa
  else for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { const y = -AL / 2 + i * AL / 7, x = s * (AN / 2 - 0.07); mete(new THREE.TorusGeometry(0.032, 0.010, 6, 12).translate(x, y, 0.025), '#b9b4a6'); cuerda([x, y, 0.02], [x + s * 0.2, y, -0.09]); mete(new THREE.TorusGeometry(0.026, 0.008, 5, 10).translate(x + s * 0.21, y, -0.085), '#3a3835'); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const h = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); G.add(h);
  const F = focos ? ponFocos(G, AN, AL) : null;
  G.traverse((k) => { k.updateMatrix(); }); scene.add(G);
  return { mira(cx, cz) { const d = Math.hypot(cx - G.position.x, cz - G.position.z); G.visible = d < 260; h.visible = d < 45; if (F) F.visible = d < 170; o.castShadow = d < 60; } };
}
// dos focos de brazo sobre el cartel; la luz va pintada (en la lona y en la pared), sin luces de verdad: no cuesta nada
function ponFocos(G, AN, AL) {
  const F = new THREE.Group(), V = [], N = [], I = [], mete = (g) => { const b = V.length / 3; V.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(b + i); g.dispose(); }, y0 = AL / 2 + 0.26, X = [-0.26 * AN, 0.26 * AN], luz = [];
  for (const x of X) {
    mete(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16).rotateX(Math.PI / 2).translate(x, y0, -0.085)); // la placa de la pared
    mete(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.09], [0.10, 0.10], [0.22, 0.42], [0.20, 0.70], [0.12, 0.82]].map(([y, z]) => new THREE.Vector3(x, y0 + y, z))), 14, 0.018, 7));
    const pon = (g) => g.rotateX(0.62).translate(x, y0 + 0.05, 0.80); // la campana mira hacia abajo y hacia la pared
    mete(pon(new THREE.CylinderGeometry(0.05, 0.155, 0.20, 20, 1, true))); mete(pon(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 14).translate(0, 0.13, 0)));
    luz.push(pon(new THREE.CircleGeometry(0.142, 20).rotateX(Math.PI / 2).translate(0, -0.085, 0)));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1d2a24, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide })); m.castShadow = true; F.add(m);
  const mb = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.5, 2.4), side: THREE.DoubleSide }); for (const l of luz) F.add(new THREE.Mesh(l, mb));
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const q = c.getContext('2d'); q.globalCompositeOperation = 'lighter'; const W = AN + 0.9, H = AL + 0.9; for (const x of X) { q.save(); q.translate((x / W + 0.5) * 256, 256 * 0.09); q.scale(1, 1.35); const r = q.createRadialGradient(0, 0, 4, 0, 0, 88); r.addColorStop(0, 'rgba(255,214,150,.75)'); r.addColorStop(0.5, 'rgba(255,196,120,.26)'); r.addColorStop(1, 'rgba(255,180,100,0)'); q.fillStyle = r; q.fillRect(-256, -256, 512, 700); q.restore(); }
  q.globalCompositeOperation = 'multiply'; for (const [a, b, d, e] of [[0, 0, 26, 0], [256, 0, 230, 0], [0, 0, 0, 20]]) { const r = q.createLinearGradient(a, b, d, e); r.addColorStop(0, '#000'); r.addColorStop(1, '#fff'); q.fillStyle = r; q.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, color: 0x9a8d78, fog: false, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); p.position.set(0, 0.20, -0.082); F.add(p);
  F.name = 'lona-focos'; G.add(F); return F;
}
