// Coche liebre: corre el récord publicado en las mismas condiciones, sea de quien sea (recorrido.js), como un coche translúcido sin choque.
// También graba cada carrera completa: si es récord se publica, y mientras no haya recorrido publicado corre la mejor de este equipo.
import * as THREE from 'three';
const PASO = 0.1, ESC = [100, 100, 100, 8000, 8000, 8000, 8000]; // muestras por décima: posición en cm y giro
const junta = (a, n) => { const o = [], p = new Array(n).fill(0); for (let i = 0; i < a.length; i++) { o.push(a[i] - p[i % n]); p[i % n] = a[i]; } return o; };
const abre = (a, n) => { const o = [], p = new Array(n).fill(0); for (let i = 0; i < a.length; i++) o.push(p[i % n] += a[i]); return o; };
export function crearLiebre(scene, cine, publicada = () => null) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, luz: { value: cine ? 0.75 : 1 } },
    ...(cine ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}),
    vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float a, luz; varying vec3 n, v; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 1.6), d = length(v); gl_FragColor = vec4(mix(vec3(0.30, 0.52, 0.66), vec3(0.80, 0.93, 1.0), f) * luz, a * (0.13 + 0.42 * f) * smoothstep(2.5, 9.0, d)); \n#include <colorspace_fragment>\n }' });
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(); let clave = '', dato = null, mio = null, ultima = null, // dato: contra lo que se corre; mio: lo mejor de este equipo
    F = [], P = [], n = 0, ant = null, pMax = 0, pend = null;
  const graba = (d) => { try { localStorage.setItem('sep3d_liebre_v1_' + clave, JSON.stringify({ t: +d.t.toFixed(2), v: d.v, f: junta(d.f, 7), p: junta(d.p, 1) })); } catch (e) { console.warn('liebre sin guardar', e); } };
  const L = { grupo: g, dif: null, get t() { return dato ? dato.t : 0; }, get v() { return dato ? dato.v : 0; }, get de() { return (dato && dato.n) || ''; }, get mio() { return mio; }, get ultima() { return ultima; },
    carga(k) { L.lee(k); const r = publicada(k); dato = r ? { t: r.t, v: 3, n: r.n, f: r.f, p: r.p } : mio; },
    lee(k) { if (k === clave) { if (pend) { mio = pend; pend = null; } return; } pend = null; clave = k; mio = null; try { const d = JSON.parse(localStorage.getItem('sep3d_liebre_v1_' + k) || 'null'); if (d && d.t > 0 && d.f.length > 14) mio = { t: d.t, v: d.v || 3, f: abre(d.f, 7), p: abre(d.p, 1) }; } catch (e) { mio = null; } },
    viste(raiz) { g.clear(); raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(); raiz.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry.attributes.normal) return; const nm = (Array.isArray(o.material) ? o.material[0] : o.material).name || ''; if (nm.startsWith('int_') || nm === 'cristal') return; for (let q = o; q && q !== raiz; q = q.parent) if (!q.visible) return; let ge = o.geometry; if (ge.userData.tramos) { ge = o.userData.geoLiebre; if (!ge) { ge = o.userData.geoLiebre = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) ge.setAttribute(k, o.geometry.attributes[k]); ge.setIndex(new THREE.BufferAttribute(o.geometry.index.array.slice(), 1)); } } const m = new THREE.Mesh(ge, mat); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); g.add(m); }); },
    empieza() { ultima = null; F = []; P = []; n = 0; ant = null; pMax = 0; L.dif = null; },
    estado: () => ({ F, P, n, pMax }), retoma(e) { F = e.F; P = e.P; n = e.n; pMax = e.pMax; ant = null; }, // para seguir la carrera tras recargar
    // cada cuadro de carrera: graba lo que hace el jugador y mueve la liebre al mismo instante
    paso(t, prog, car, corre) {
      if (corre) { const s = [car.position.x, car.position.y, car.position.z, car.quaternion.x, car.quaternion.y, car.quaternion.z, car.quaternion.w];
        if (ant) { let sg = 0; for (let i = 3; i < 7; i++) sg += s[i] * ant.s[i]; if (sg < 0) for (let i = 3; i < 7; i++) s[i] = -s[i]; }
        const salto = !ant || t - ant.t > 0.5 || Math.hypot(s[0] - ant.s[0], s[2] - ant.s[2]) > 6; // rescates y penalizaciones: sin deslizarse
        while (n * PASO <= t) { const u = salto ? 1 : (n * PASO - ant.t) / Math.max(1e-6, t - ant.t); for (let i = 0; i < 7; i++) F.push(Math.round((salto ? s[i] : ant.s[i] + (s[i] - ant.s[i]) * u) * ESC[i])); n++; }
        ant = { t, s }; while (pMax < prog) { P[pMax++] = Math.round(t * 100); if (dato) L.dif = dato.p[pMax - 1] !== undefined ? t - dato.p[pMax - 1] / 100 : null; } }
      if (!dato || !(t >= 0)) { g.visible = false; return; }
      const N = dato.f.length / 7, u = Math.min(N - 1.001, t / PASO), i = Math.floor(u), k = u - i, a = i * 7, b = a + 7, f = dato.f, lejos = Math.abs(f[b] - f[a]) + Math.abs(f[b + 2] - f[a + 2]) > 900 ? 0 : k;
      g.position.set((f[a] + (f[b] - f[a]) * lejos) / 100, (f[a + 1] + (f[b + 1] - f[a + 1]) * lejos) / 100, (f[a + 2] + (f[b + 2] - f[a + 2]) * lejos) / 100);
      g.quaternion.copy(qa.set(f[a + 3], f[a + 4], f[a + 5], f[a + 6]).normalize()).slerp(qb.set(f[b + 3], f[b + 4], f[b + 5], f[b + 6]).normalize(), lejos);
      const cerca = g.position.distanceTo(car.position), op = Math.min(1, 0.25 + Math.max(0, cerca - 2) / 8) * Math.max(0, 1 - Math.max(0, t - dato.t) / 1.5); mat.uniforms.a.value = op; g.visible = op > 0.01;
    },
    oculta() { g.visible = false; },
    // al cruzar la meta: guarda la carrera por si es récord y se la queda si es la mejor de este equipo
    fin(t) { pend = null; if (!clave || F.length < 14) return false; ultima = { k: clave, t, v: 3, f: F, p: P }; F = []; P = []; if (mio && mio.v === 3 && t >= mio.t) return false; mio = ultima; graba(mio); return true; },
    // al cerrar una vuelta suelta: mientras no haya carrera completa, sirve lo corrido hasta aquí (sale en la siguiente salida)
    parcial(t, v) { const d = pend || mio; if (!clave || v > 2 || F.length < 14 || (d && (d.v > v || (d.v === v && t >= d.t)))) return; pend = { t, v, f: F.slice(), p: P.slice() }; graba(pend); },
  };
  return L;
}
