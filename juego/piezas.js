// Separa la carrocería en piezas que se pueden soltar (puertas, capó, paragolpes, alerón, espejos y faros), cortando la malla por la junta real de cada coche.
// Cada malla unida guarda dónde empieza y acaba cada pieza («tramos»): mientras nada se rompe se dibuja igual que siempre, sin coste.
import * as THREE from 'three';
// puerta: contorno por la junta (x, y); zaga: altura a la que acaba el paragolpes trasero; morro: desde dónde empieza el delantero; ala: zona del alerón o de la baca; esquina: hasta dónde dobla el paragolpes trasero por el lateral, si va en la malla del costado
export const CORTES = {
  utilitario: { puerta: [[-0.30, 0.275], [0.77, 0.275], [0.80, 0.72], [0.74, 0.985], [-0.355, 0.985]], zaga: [-1.86, 0.605], morro: 1.70, ala: (x, y) => x < -1.27 && y > 1.24, espejo: 0.88 },
  sierra: { puerta: [[-0.52, 0.30], [0.70, 0.30], [0.745, 0.50], [0.745, 0.80], [0.69, 0.965], [-0.555, 0.965]], zaga: [-2.10, 0.555], esquina: -1.74, morro: 1.86, ala: (x, y) => x < -1.68 && y > 1.035, espejo: 0.80 },
  yaris: { puerta: [[-0.62, 0.34], [0.70, 0.34], [0.735, 0.53], [0.745, 0.80], [0.69, 0.965], [-0.52, 0.965]], zaga: [-1.92, 0.60], morro: 1.86, ala: (x, y) => (x < -1.36 && y > 1.27) || (x < -1.66 && y > 1.03), espejo: 0.86 },
  c15: { puerta: [[-0.500, 0.335], [0.560, 0.335], [0.590, 0.60], [0.590, 0.945], [-0.500, 0.945]], zaga: [-2.05, 1.60], morro: 1.45, ala: () => false, espejo: 0.735 },
  mini: { puerta: [[-0.525, 0.255], [0.23, 0.235], [0.265, 0.27], [0.265, 0.905], [-0.525, 0.905]], zaga: [-1.62, 0.44], morro: 1.07, ala: (x, y) => x < -0.30 && x > -1.10 && y > 1.355, espejo: 0.655 },
  raid: { puerta: [[-0.50, 0.445], [0.74, 0.445], [0.785, 0.72], [0.70, 0.99], [-0.535, 0.99], [-0.545, 0.64]], zaga: [-2.02, 0.595], morro: 1.84, ala: (x, y) => x < -1.40 && y > 1.44 || (x < -1.72 && x > -2 && y > 1.12), espejo: 0.80 },
};
const FIJAS = /^(techo|cristal|marco|repisa|antena|antB|lado|canto|visera|cowl|limpia|escape|bajos|salp|banda|cierA|cierre)/;
function attrs(g) { return Object.keys(g.attributes); }
// corta una malla por un polígono convexo en (x, y): devuelve [dentro, fuera]; interpola todos los atributos
function corta(g, planos) {
  const K = attrs(g), A = K.map((k) => g.attributes[k]), S = A.map((a) => a.itemSize), n = S.reduce((s, q) => s + q, 0), ix = g.index, N = ix ? ix.count : A[0].count, ip = K.indexOf('position'); let op = 0; for (let i = 0; i < ip; i++) op += S[i];
  const lee = (i) => { const v = new Float32Array(n); let o = 0; A.forEach((a, q) => { for (let c = 0; c < S[q]; c++) v[o++] = a.getComponent(i, c); }); return v; }, mk = () => ({ v: [], m: new Map(), i: [], n: 0 }), D = mk(), F = mk();
  const mete = (o, vs, ids) => { const id = vs.map((v, q) => { const k = ids[q]; if (k !== undefined && o.m.has(k)) return o.m.get(k); const j = o.n++; o.v.push(v); if (k !== undefined) o.m.set(k, j); return j; }); for (let q = 1; q < id.length - 1; q++) o.i.push(id[0], id[q], id[q + 1]); };
  for (let t = 0; t < N; t += 3) { const id = [0, 1, 2].map((q) => (ix ? ix.getX(t + q) : t + q)); let po = id.map(lee), pi = [...id];
    for (const [nx, ny, d] of planos) { if (!po.length) break; const e = po.map((v) => v[op] * nx + v[op + 1] * ny - d); if (e.every((x) => x <= 0)) continue; if (e.every((x) => x > 0)) { mete(F, po, pi); po = []; break; }
      const den = [], di = [], fue = [], fi = []; for (let q = 0; q < po.length; q++) { const r = (q + 1) % po.length, a = e[q], b = e[r]; if (a <= 0) { den.push(po[q]); di.push(pi[q]); } else { fue.push(po[q]); fi.push(pi[q]); } if ((a <= 0) !== (b <= 0)) { const u = a / (a - b), v = new Float32Array(n); for (let c = 0; c < n; c++) v[c] = po[q][c] + (po[r][c] - po[q][c]) * u; den.push(v); di.push(undefined); fue.push(v); fi.push(undefined); } }
      if (fue.length > 2) mete(F, fue, fi); po = den; pi = di; }
    if (po.length > 2) mete(D, po, pi); }
  return [D, F].map((o) => { if (!o.i.length) return null; const r = new THREE.BufferGeometry(); let f = 0; K.forEach((k, q) => { const a = new Float32Array(o.n * S[q]); o.v.forEach((v, i) => { for (let c = 0; c < S[q]; c++) a[i * S[q] + c] = v[f + c]; }); f += S[q]; r.setAttribute(k, new THREE.BufferAttribute(a, S[q])); }); r.setIndex(o.i); return r; });
}
const poli = (P) => P.map((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l, (a[0] * dy - a[1] * dx) / l]; }); // contorno en sentido antihorario: fuera es positivo
export function crearCortes(id, capo) { // capo: puntos de la chapa del capó, para saber qué va encima
  const C = CORTES[id]; if (!C) return null; const pp = poli(C.puerta), pi = pp.map(([x, y, d]) => [x, y, d + (y > 0.5 ? 0.12 : 0.05)]), xs = C.puerta.map((p) => p[0]), ys = C.puerta.map((p) => p[1]), px0 = Math.min(...xs), px1 = Math.max(...xs), py0 = Math.min(...ys), py1 = Math.max(...ys), pz = [[0, 1, C.zaga[1]]], pq = C.esquina ? [[0, 1, C.zaga[1]], [1, 0, C.esquina]] : null, b = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3();
  const encima = (x, y, z) => { let m = 0.012, h = null; for (let i = 0; i < capo.length; i += 3) { const d = (capo[i] - x) ** 2 + (capo[i + 2] - z) ** 2; if (d < m) { m = d; h = capo[i + 1]; } } return h !== null && y > h - 0.055 && y < h + 0.26; };
  const una = (nom, mat, g) => { // pieza entera
    b.setFromBufferAttribute(g.attributes.position); b.getCenter(c); b.getSize(s); const x = c.x, y = c.y, z = c.z, L = z < 0 ? 'I' : 'D', az = Math.abs(z);
    if (nom === 'capo') return 'capo'; if (nom === 'frente') return 'morro'; if (/^retro/.test(nom) || (az > C.espejo && s.x < 0.3 && y > 0.86 && y < 1.16 && x > 0.1 && x < 0.75)) return 'retro' + L;
    if (!/^int_/.test(mat) && !FIJAS.test(nom) && C.ala(x, y) && nom !== 'zaga') return 'aleron';
    if ((/^faro/.test(mat) || /^far/.test(nom)) && az > 0.44 && x > C.morro - 0.35 && s.z < 0.9) return 'faro' + L;
    if (!FIJAS.test(nom) && b.min.x > C.morro) return 'morro';
    if (!/^(cowl|limpia|marco|cristal|canto)/.test(nom) && !/^int_/.test(mat) && x > 0.3 && b.min.x > xs.reduce((q, v) => Math.max(q, v)) - 0.45 && s.z < 1.7 && encima(x, y, z)) return 'capo';
    if (b.max.x < C.zaga[0] + 0.14 && y < C.zaga[1] && !/^(escape|bajos|lado)/.test(nom)) return 'zaga'; return null; };
  return (nom, mat, g) => { const inte = /^int_/.test(mat); b.setFromBufferAttribute(g.attributes.position); const L = b.min.z > 0.36 ? 'D' : b.max.z < -0.36 ? 'I' : null;
    if (/^(talon|vuelta_|apoyo_gato|gato_|desague|punto_soldadura|paso_|bajo_|labio_arco|rincon_zaga|faldon_tras|argolla|soporte_para)/.test(nom)) return [[g, null]]; if (/^puerta_tras_forro/.test(nom)) return [[g, 'zaga']]; if (inte) { if (!L || !/^(puerta|palf|pneg|pbolsa|pcro|pcarb|pmold|ptela|bolsa|tirador|cost|cordon)/.test(nom) || b.max.x < px0 || b.min.x > px1) return [[g, null]]; const [d, f] = corta(g, pi); return [[d, 'puerta' + L], [f, null]].filter((q) => q[0]); } // el panel de dentro se va con la puerta
    const cr = mat === 'cristal'; if (cr) return [[g, null]]; if (nom === 'zaga') { const [d, f] = corta(g, pz); return [[d, 'zaga'], [f, null]].filter((q) => q[0]); }
    if (pq && /^lado/.test(nom) && b.min.x < C.esquina && b.min.y < C.zaga[1]) { const [d, f] = corta(g, pq), sigue = f ? resto(nom, mat, f) : []; return [[d, 'zaga'], ...sigue].filter((q) => q[0]); } return resto(nom, mat, g); };
  function resto(nom, mat, g) { b.setFromBufferAttribute(g.attributes.position); const L = b.min.z > 0.36 ? 'D' : b.max.z < -0.36 ? 'I' : null;
    const p = una(nom, mat, g); if (p) return [[g, p]]; b.setFromBufferAttribute(g.attributes.position);
    if (L && b.max.x > px0 && b.min.x < px1 && b.max.y > py0 && b.min.y < py1 && !/^(bajos|salp|rueda|antena)/.test(nom)) { const [d, f] = corta(g, pp); return [[d, 'puerta' + L], [f, null]].filter((q) => q[0]); }
    return [[g, null]]; }
}
export function marca(geo, partes) { // partes: [[geometría, pieza]] en el orden en que se han unido
  if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, q) => q)); let v = 0, i = 0; const T = []; for (const [g, p] of partes) { const n = g.attributes.position.count, k = g.index ? g.index.count : n, u = T[T.length - 1], bx = new THREE.Box3().setFromBufferAttribute(g.attributes.position); T.push({ p: p || '', v0: v, v1: v + n, i0: i, i1: i + k, b: bx }); v += n; i += k; } geo.userData.tramos = T; return geo;
}
export function reparte(o, cortes) { // para lo que se pega después (rótulos, dorsales): se corta y se vuelve a unir
  const g = o.geometry; if (g.userData.tramos || !g.attributes.position) return; const P = cortes(o.name || '', o.material.name || '', g); if (P.length === 1) { marca(g, P); return; }
  const K = attrs(g), r = new THREE.BufferGeometry(), n = P.reduce((s, [q]) => s + q.attributes.position.count, 0); K.forEach((k) => { const z = g.attributes[k].itemSize, a = new Float32Array(n * z); let f = 0; P.forEach(([q]) => { a.set(q.attributes[k].array, f); f += q.attributes[k].array.length; }); r.setAttribute(k, new THREE.BufferAttribute(a, z)); }); const I = []; let b = 0; P.forEach(([q]) => { const x = q.index; for (let i = 0; i < x.count; i++) I.push(x.getX(i) + b); b += q.attributes.position.count; }); r.setIndex(I); r.userData = { ...g.userData }; marca(r, P); o.geometry = r;
}
