// Reflejo de verdad en los coches (29-12-2026): un cubo pequeño con lo que hay alrededor (casas, muros, árboles, cielo), que se repinta por caras, una por cuadro.
// La chapa, el barniz, los cristales y lo mojado leen de ahí. Entre repintado y repintado, el reflejo se corrige con lo que se ha movido cada punto: por eso no va a saltos.
// En móviles no existe (ni código ni memoria): siguen con el cielo fijo.
import * as THREE from 'three';
import { LIGERO } from './ligero.js?v=2';
export const VIVO = !LIGERO;
const LEJOS = 56, MENUDO = 0.075; // hasta dónde se refleja (m) y tamaño aparente por debajo del cual algo no se pinta (en 128 puntos serían 4 o 5)
const RADIO = 9; // a qué distancia se supone lo reflejado, en metros
const vacio = VIVO ? new THREE.WebGLCubeRenderTarget(1) : null;
export const CUBO = { value: vacio && vacio.texture }, SITIO = { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, -999, 0)) }, FUERZA = { value: 0 };
export const ponUniformes = (u) => { if (VIVO) { u.cuboV = CUBO; u.cuboP = SITIO; u.cuboF = FUERZA; } };
export const GLSL = !VIVO ? '' : `uniform samplerCube cuboV; uniform vec3 cuboP[6]; uniform float cuboF;
vec3 vivo(vec3 w, vec3 r, float ru){ vec3 a = abs(r); int c = a.x >= a.y && a.x >= a.z ? (r.x > 0.0 ? 0 : 1) : a.y >= a.z ? (r.y > 0.0 ? 2 : 3) : (r.z > 0.0 ? 4 : 5); vec3 d = r * ${RADIO.toFixed(1)} + clamp(w - cuboP[c], -6.0, 6.0) * vec3(1.0, 0.5, 1.0); return textureLod(cuboV, d, clamp(ru * 6.0, 0.0, 5.5)).rgb * 1.45; }
`;
// se añade detrás de la luz del cielo fijo: lo pulido refleja el cubo; lo áspero sigue como estaba
export const conVivo = (f) => (!VIVO ? f : f.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
if (cuboF > 0.0) { vec3 wV = cameraPosition - vViewPosition * mat3(viewMatrix); float kv = cuboF * smoothstep(0.62, 0.40, material.roughness);
 if (kv > 0.0) radiance = mix(radiance, vivo(wV, inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), material.roughness), kv);
 #ifdef USE_CLEARCOAT
 clearcoatRadiance = mix(clearcoatRadiance, vivo(wV, inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix), material.clearcoatRoughness), cuboF);
 #endif
}
#endif`));

// qué cara toca: hacia donde mira lo que se ve del coche (delante en el capó, detrás desde fuera) y el cielo, cada pocos cuadros; las demás, de vez en cuando
function toca(n, x, z) { const ex = x > 0 ? 0 : 1, ez = z > 0 ? 4 : 5, a = Math.abs(x) > Math.abs(z) ? ex : ez, b = a === ex ? ez : ex, r = [a ^ 1, b ^ 1, 3]; return [a, 2, b, a, 2, b, r[Math.floor(n / 7) % 3]][n % 7]; }
export function crearReflejo(renderer, lado = 128) {
  const rt = new THREE.WebGLCubeRenderTarget(lado, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.35, LEJOS, rt); cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(true);
  let n = 0, hechas = 0, nRep = 0, lista = []; const c = new THREE.Vector3(), antes = new THREE.Vector3(0, -999, 0), cRep = new THREE.Vector3(0, -999, 0), v = new THREE.Vector3();
  // qué no hace falta pintar: lo menudo y lo que queda lejos. Se repasa cada 5 m o cada 40 caras (29-12-2026: sin esto, cada cara repintaba un millón de triángulos)
  function repasa(scene) { cRep.copy(c); nRep = 0; lista = []; scene.traverse((o) => { if (!o.isMesh || o.children.length || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, e = o.matrixWorld.getMaxScaleOnAxis(), r = s.radius * e; if (!(r > 0)) return; let d;
    if (o.isInstancedMesh) { if (r < 1.6) { lista.push(o); return; } /* matas, piedras, macetas */ const b = o.boundingSphere; if (!b || !(b.radius > 0)) return; d = v.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(c) - b.radius * e; } else d = v.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(c) - r;
    if (d > LEJOS || r < 0.2 || r < MENUDO * Math.max(d, 1)) lista.push(o); }); }
  return { rt, get hechas() { return hechas; },
    // x, z: hacia dónde mira la parte del coche que se ve; p: centro del coche; fuera: lo que no debe salir (el propio coche, la lluvia); cielo: la cúpula, que se encoge para caber
    paso(scene, p, fuera, cielo, dt, caras = 1, x = 1, z = 0) {
      if (!caras) { FUERZA.value = 0; hechas = 0; return; }
      c.copy(p); if (c.distanceToSquared(antes) > 100) { hechas = 0; FUERZA.value = 0; } antes.copy(c); // salto de sitio: lo de antes no vale
      const r0 = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, ma = scene.matrixWorldAutoUpdate, tapa = [], cp = cielo.position.clone(), cs = cielo.scale.x;
      if (nRep++ > 40 || c.distanceToSquared(cRep) > 25) repasa(scene);
      for (const o of lista) if (o.visible) { o.visible = false; tapa.push(o); }
      fuera.forEach((o) => o && o.visible && o.traverse((q) => { if (q.visible && (q.isMesh || q.isPoints || q.isLine || q.isSprite)) { q.visible = false; tapa.push(q); } })); /* solo lo que se pinta: si se escondiera el grupo se irían también sus luces y habría que rehacer sombreadores en marcha (parones de 15 a 80 ms) */ CUBO.value = vacio.texture; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; cielo.position.copy(c); cielo.scale.setScalar(0.055 * LEJOS / 78); cielo.updateMatrixWorld(true); scene.matrixWorldAutoUpdate = false;
      for (let i = 0; i < caras; i++) { const k = hechas < 6 ? hechas : toca(n++, x, z), q = cc.children[k]; q.position.copy(c); q.updateMatrixWorld(true); SITIO.value[k].copy(c); rt.texture.generateMipmaps = hechas >= 5; renderer.setRenderTarget(rt, k); renderer.clear(); renderer.render(scene, q); if (hechas < 6) hechas++; }
      scene.matrixWorldAutoUpdate = ma; cielo.position.copy(cp); cielo.scale.setScalar(cs); cielo.updateMatrixWorld(true); renderer.setRenderTarget(r0); renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu; for (const o of tapa) o.visible = true; CUBO.value = rt.texture;
      if (hechas >= 6) FUERZA.value = Math.min(1, FUERZA.value + Math.max(dt, 0.016) * 4);
    } };
}
