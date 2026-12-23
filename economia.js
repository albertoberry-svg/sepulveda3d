// Memoria y carga de las casas dibujadas a mano.
//  · Cada módulo se construye en versión ligera ('lejos') y solo se rehace en detalle ('cerca') lo que se está mirando.
//  · Los lienzos se borran de la memoria en cuanto la gráfica tiene su copia.
//  · Todas las piezas de una casa sin dibujo propio van en una sola malla con el color en los vértices.
import * as THREE from './vendor/three.module.js';

const P = new URLSearchParams(location.search);
export const MOVIL = P.has('movil') || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900);
const CERCA = MOVIL ? { k: 0.5, rot: 120, min: 96, max: 256, hojas: 0.45, hoja: 1.4, manchas: 0.35 } : { k: 0.8, rot: 220, min: 160, max: 512, hojas: 1, hoja: 1, manchas: 1 };
const LEJOS = MOVIL ? { k: 0.16, rot: 28, min: 24, max: 96, hojas: 0.12, hoja: 2.4, manchas: 0.06 } : { k: 0.25, rot: 44, min: 32, max: 160, hojas: 0.25, hoja: 1.8, manchas: 0.1 };
const TOPE = MOVIL ? 1 : 2; // zonas en detalle a la vez
export const Q = { ...CERCA }; // calidad con la que se está construyendo ahora mismo

// ---- texturas: el lienzo sobra una vez subido a la gráfica ----
let sueltos = false;
export function suelta(t) { t.onUpdate = () => { const cv = t.image; t.onUpdate = null; if (cv && cv.getContext) { t.userData.px = cv.width * cv.height; cv.width = cv.height = 0; sueltos = true; } }; return t; }

// ---- fundido ----
const pintura = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
export function fusiona(grupo) {
  const lotes = new Map(), v = new THREE.Vector3();
  for (const m of grupo.children.splice(0)) {
    const M = m.material, lisa = M.isMeshLambertMaterial && !M.map && !M.transparent && !M.vertexColors && M.emissive.getHex() === 0, k = (lisa ? '' : M.uuid) + '|' + (m.userData.rc || '');
    let l = lotes.get(k); if (!l) lotes.set(k, (l = { mat: lisa ? pintura : M, lisa, rc: m.userData.rc, n: 0, ms: [] })); l.ms.push(m); l.n += (m.geometry.index || m.geometry.attributes.position).count;
  }
  for (const l of lotes.values()) {
    const p = new Float32Array(l.n * 3), x = l.lisa ? new Uint16Array(l.n * 4) : new Float32Array(l.n * 2); let i = 0;
    for (const m of l.ms) {
      const A = m.geometry.attributes.position, U = m.geometry.attributes.uv, I = m.geometry.index, n = (I || A).count, mueve = m.position.lengthSq() > 0, c = m.material.color; if (mueve) m.updateMatrix();
      for (let j = 0; j < n; j++, i++) {
        const o = I ? I.getX(j) : j; v.fromBufferAttribute(A, o); if (mueve) v.applyMatrix4(m.matrix); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
        if (l.lisa) { x[i * 4] = c.r * 65535; x[i * 4 + 1] = c.g * 65535; x[i * 4 + 2] = c.b * 65535; x[i * 4 + 3] = 65535; } else if (U) { x[i * 2] = U.getX(o); x[i * 2 + 1] = U.getY(o); }
      }
      m.geometry.dispose();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); // sin normales: el sombreado plano las saca solo
    if (l.lisa) g.setAttribute('color', new THREE.BufferAttribute(x, 4, true)); else g.setAttribute('uv', new THREE.BufferAttribute(x, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, l.mat); m.userData.rc = l.rc; grupo.add(m);
  }
}

// ---- quién se construye, cuándo y con qué calidad ----
const lista = []; let map, aLocal, encendido = true, espera = 0;
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
const cambia = (a, b, tol) => { if (!a) return true; const x = a.split(','), y = b.split(','); return x.length !== y.length || x.some((q, i) => Math.abs(q - y[i]) > tol); };
// clave() → cotas separadas por comas, la primera absoluta · hacer() → construye · vacia() → suelta todo
export function vigila(m, local, grupo, clave, hacer, vacia) {
  if (!map) {
    map = m; aLocal = local; map.on('idle', pronto); map.on('moveend', pronto); map.on('terrain', pronto); setInterval(pronto, 2500);
    map.getCanvas().addEventListener('webglcontextrestored', () => { if (sueltos) location.reload(); }); // sin lienzos no hay de dónde repintar
  }
  lista.push({ grupo, clave, hacer, vacia, cotas: '', nivel: '', caja: null }); pronto();
}
const pronto = () => { if (!espera) espera = setTimeout(() => { espera = 0; repasa(); }, 250); };
const lejosDe = (c, p) => Math.hypot(Math.max(c.min.x - p[0], 0, p[0] - c.max.x), Math.max(c.min.y - p[1], 0, p[1] - c.max.y));
function repasa() {
  if (!encendido || jugando()) return; if (map.isMoving()) return pronto();
  const c = map.getCenter(), ojo = map.transform.getCameraLngLat?.(), puntos = [aLocal([c.lng, c.lat]), ...(ojo ? [aLocal([ojo.lng, ojo.lat])] : [])], zoom = map.getZoom();
  const cerca = lista.filter((v) => v.caja && zoom >= (v.nivel === 'cerca' ? 17.4 : 17.9)).map((v) => [Math.min(...puntos.map((p) => lejosDe(v.caja, p))) - (v.nivel === 'cerca' ? 15 : 0), v]).filter(([d, v]) => d < (v.nivel === 'cerca' ? 45 : 30)).sort((a, b) => a[0] - b[0]).slice(0, TOPE).map((q) => q[1]);
  // primero lo que falta, luego lo que se puede aligerar y al final lo que gana detalle: una cosa por turno
  const orden = lista.map((v) => { const n = cerca.includes(v) ? 'cerca' : 'lejos'; return [!v.nivel ? 0 : n === 'lejos' ? 1 : 2, v, n]; }).sort((a, b) => a[0] - b[0]);
  for (const [, v, n] of orden) {
    const k = v.clave(); if (map.getTerrain() && !(parseFloat(k) > 500)) continue; // el relieve aún no ha bajado
    if (v.nivel === n && !cambia(v.cotas, k, n === 'cerca' ? 0.12 : 0.6)) continue;
    Object.assign(Q, n === 'cerca' ? CERCA : LEJOS); try { v.hacer(); } catch (e) { console.error('casa sin dibujar', e); } v.cotas = k; v.nivel = n; v.caja = new THREE.Box3().setFromObject(v.grupo); map.triggerRepaint();
    clearTimeout(espera); espera = setTimeout(() => { espera = 0; repasa(); }, 40); return;
  }
}
// fuera del nivel 'completo' no se guarda nada
export function enciende(si) { if (si === encendido) return; encendido = si; if (si) pronto(); else for (const v of lista) { v.vacia(); v.nivel = v.cotas = ''; } }
if (typeof window !== 'undefined') window.__economia = { lista, Q, MOVIL };
