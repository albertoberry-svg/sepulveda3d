// Plataforma de la carretera: a nivel de lado a lado (conserva subidas y bajadas) y muros de piedra donde hay desnivel.
import * as THREE from 'three';

const PLANO = 4.2;   // semiancho a nivel: 3,7 de asfalto + 0,2 de arcén + 0,3 de muro
const ASFALTO = 3.7, BORDE = 3.9, EJE_MURO = 4.05, ALTO = 1.0, GRUESO = 0.3;
const MEDIR = 5.4;   // distancia al eje a la que se mide el desnivel
const UMBRAL = 0.5, DE_MURO = 1.0; // caída de 0,5 a 1 m: quitamiedos; más de 1 m: muro
const RADIO = 8;     // más allá el terreno es el natural

export function crearPlataforma(natural, CIR, NC) {
  const idx = (i) => ((i % NC) + NC) % NC;
  const MAT_MURO = [];
  // rasante: altura del eje, suavizada a lo largo (±12 m) para no perder subidas y bajadas
  const H0 = new Float32Array(NC); for (let i = 0; i < NC; i++) H0[i] = natural(CIR[i * 2], CIR[i * 2 + 1]);
  const H = new Float32Array(NC); for (let i = 0; i < NC; i++) { let a = 0; for (let k = -3; k <= 3; k++) a += H0[idx(i + k)] * (4 - Math.abs(k)); H[i] = a / 16; }

  // donde el circuito pasa pegado a sí mismo (horquillas, calles paralelas) los dos tramos van a la misma altura
  const pares = [];
  for (let i = 0; i < NC; i++) for (let j = i + 7; j < NC; j++) if (NC - j + i > 6 && Math.hypot(CIR[i * 2] - CIR[j * 2], CIR[i * 2 + 1] - CIR[j * 2 + 1]) < 9) pares.push([i, j]);
  const cerca = new Set(); for (const [i, j] of pares) for (let k = -8; k <= 8; k++) { cerca.add(idx(i + k)); cerca.add(idx(j + k)); }
  for (let it = 0; it < 60; it++) {
    for (const [i, j] of pares) { const m = (H[i] + H[j]) / 2; H[i] += (m - H[i]) * 0.5; H[j] += (m - H[j]) * 0.5; }
    const T = H.slice(); for (const k of cerca) H[k] = (T[idx(k - 1)] + 2 * T[k] + T[idx(k + 1)]) / 4;
  }
  for (const [i, j] of pares) { const m = (H[i] + H[j]) / 2; H[i] += (m - H[i]) * 0.5; H[j] += (m - H[j]) * 0.5; }

  const C = 16, MAPA = new Map(), key = (i, j) => i * 4096 + j;
  for (let k = 0; k < NC; k++) {
    const ax = CIR[k * 2], az = CIR[k * 2 + 1], n = idx(k + 1), bx = CIR[n * 2], bz = CIR[n * 2 + 1];
    for (let i = Math.floor((Math.min(ax, bx) - RADIO) / C); i <= Math.floor((Math.max(ax, bx) + RADIO) / C); i++)
      for (let j = Math.floor((Math.min(az, bz) - RADIO) / C); j <= Math.floor((Math.max(az, bz) + RADIO) / C); j++) { const q = key(i, j); (MAPA.get(q) || MAPA.set(q, []).get(q)).push(k); }
  }
  // punto del eje más cercano: distancia, altura de la rasante, índice y lado (+1 derecha, -1 izquierda)
  function proj(x, z) {
    const l = MAPA.get(key(Math.floor(x / C), Math.floor(z / C))); if (!l) return null;
    let best = null, bd = 1e18;
    for (const k of l) {
      const ax = CIR[k * 2], az = CIR[k * 2 + 1], n = idx(k + 1), ex = CIR[n * 2] - ax, ez = CIR[n * 2 + 1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = { k, t, h: H[k] + (H[n] - H[k]) * t, lado: ex * dz - ez * dx >= 0 ? 1 : -1 }; }
    }
    if (best) best.d = Math.sqrt(bd);
    return best;
  }

  // ---- muestras cada ~1 m a cada lado: ¿hace falta muro?
  const M = []; // { i (índice del eje), x, z (eje), nx, nz (normal a la derecha), h }
  for (let k = 0; k < NC; k++) {
    const n = idx(k + 1), ax = CIR[k * 2], az = CIR[k * 2 + 1], bx = CIR[n * 2], bz = CIR[n * 2 + 1];
    const tang = (q) => { const a = idx(q - 1), b = idx(q + 1), x = CIR[b * 2] - CIR[a * 2], z = CIR[b * 2 + 1] - CIR[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const ta = tang(k), tb = tang(n);
    for (let s = 0; s < 4; s++) { const t = s / 4, tx = ta[0] + (tb[0] - ta[0]) * t, tz = ta[1] + (tb[1] - ta[1]) * t, l = Math.hypot(tx, tz) || 1;
      M.push({ i: k, x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx: -tz / l, nz: tx / l, h: H[k] + (H[n] - H[k]) * t }); }
  }
  const NM = M.length, MURO = {};
  for (const lado of [1, -1]) {
    const f = M.map((m) => natural(m.x + m.nx * MEDIR * lado, m.z + m.nz * MEDIR * lado) - m.h);
    const w = f.map((d) => d < -UMBRAL); // solo donde el terreno cae; si sube, no hay muro
    for (let i = 0; i < NM; i++) if (w[i]) for (let g = 3; g > 1; g--) if (w[(i + g) % NM]) { for (let k = 1; k < g; k++) if (f[(i + k) % NM] < -UMBRAL * 0.6) w[(i + k) % NM] = true; break; } // sin huecos sueltos
    // mediana de 5 muestras para que no alternen trozos sueltos de muro y quitamiedos
    const muro = f.map((_, i) => [-2, -1, 0, 1, 2].map((k) => -f[(i + k + NM) % NM]).sort((a, b) => a - b)[2] > DE_MURO);
    MURO[lado] = { w, muro, baja: f.map((d) => d < 0) };
  }
  const porIndice = (i, lado) => { for (let s = -4; s < 8; s++) if (MURO[lado].w[(idx(i) * 4 + s + NM) % NM]) return true; return false; };

  // altura del suelo (física y objetos)
  function ground(x, z) {
    const p = proj(x, z); if (!p || p.d >= RADIO) return natural(x, z);
    if (p.d <= PLANO) return p.h;
    const n = natural(x, z);
    if (MURO[p.lado].w[p.k * 4 + Math.round(p.t * 3)]) return n;
    return p.h + (n - p.h) * Math.min(1, (p.d - PLANO) / 2.5);
  }
  // altura de los vértices de la malla del terreno: siempre por debajo de la calzada
  function mallaY(x, z) {
    const p = proj(x, z); if (!p || p.d >= RADIO) return natural(x, z);
    const n = natural(x, z), muro = MURO[p.lado].w[p.k * 4 + Math.round(p.t * 3)];
    if (n < p.h && muro) return p.d <= 3.6 ? p.h - 0.2 : n;
    if (p.d <= PLANO + 0.6) return p.h - 0.12;
    return ground(x, z);
  }

  function malla(HALF, ST, sub, uvDe) {
    const fino = ST / sub, NC2 = Math.round(2 * HALF / ST), NF = NC2 * sub + 1;
    const esFina = (i, j) => { if (i < 0 || j < 0 || i >= NC2 || j >= NC2) return false; const p = proj(-HALF + (i + 0.5) * ST, -HALF + (j + 0.5) * ST); return !!p && p.d < 12; };
    const F = new Uint8Array(NC2 * NC2); for (let j = 0; j < NC2; j++) for (let i = 0; i < NC2; i++) F[j * NC2 + i] = esFina(i, j) ? 1 : 0;
    const fina = (i, j) => i >= 0 && j >= 0 && i < NC2 && j < NC2 && F[j * NC2 + i] === 1;
    const pos = [], uv = [], ix = [], V = new Map();
    const vert = (a, b) => { // a, b en la rejilla fina
      const q = b * NF + a; let v = V.get(q); if (v !== undefined) return v;
      const x = -HALF + a * fino, z = -HALF + b * fino; let y = mallaY(x, z);
      // en el borde con una celda gruesa se interpola su arista para no dejar rendijas
      if (a % sub && !(b % sub) && !(fina(Math.floor(a / sub), b / sub) && fina(Math.floor(a / sub), b / sub - 1))) { const t = (a % sub) / sub; y = mallaY(x - t * ST, z) * (1 - t) + mallaY(x + (1 - t) * ST, z) * t; }
      else if (b % sub && !(a % sub) && !(fina(a / sub, Math.floor(b / sub)) && fina(a / sub - 1, Math.floor(b / sub)))) { const t = (b % sub) / sub; y = mallaY(x, z - t * ST) * (1 - t) + mallaY(x, z + (1 - t) * ST) * t; }
      v = pos.length / 3; pos.push(x, y, z); uv.push(...uvDe(x, z)); V.set(q, v); return v;
    };
    for (let j = 0; j < NC2; j++) for (let i = 0; i < NC2; i++) {
      const n = F[j * NC2 + i] ? sub : 1, paso = sub / n;
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
        const a = i * sub + u * paso, b = j * sub + v * paso, p00 = vert(a, b), p10 = vert(a + paso, b), p01 = vert(a, b + paso), p11 = vert(a + paso, b + paso);
        ix.push(p00, p01, p10, p10, p01, p11);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // arcén de 20 cm (algo más, hasta tocar el muro) a los dos lados del asfalto
  function arcen(scene, mat0) {
    const mat = mat0 || new THREE.MeshStandardMaterial({ color: 0x9d8f70, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const lado of [1, -1]) {
      const pos = [], ix = [];
      for (let i = 0; i <= NM; i++) { const m = M[i % NM]; for (const o of [ASFALTO - 0.05, BORDE + 0.05]) pos.push(m.x + m.nx * o * lado, m.h + 0.05, m.z + m.nz * o * lado); if (i < NM) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
      const me = new THREE.Mesh(g, mat); me.receiveShadow = true; scene.add(me);
    }
  }

  function piedra() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#6f675a'; g.fillRect(0, 0, 256, 128);
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let fila = 0; fila < 4; fila++) for (let x = -r() * 30; x < 256;) {
      const w = 28 + r() * 36, v = 150 + r() * 60;
      for (const dx of [0, 256]) { g.fillStyle = `rgb(${v | 0},${(v * 0.93) | 0},${(v * 0.8) | 0})`; g.beginPath(); g.roundRect(x + dx + 2, fila * 32 + 2, w - 4, 28, 9); g.fill(); }
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,50,35,${r() * 0.3})`; g.fillRect(x + r() * w, fila * 32 + r() * 30, 2, 2); }
      x += w;
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  // muros: malla + segmentos de colisión en la cara interior
  function muros(scene, addSeg, libre) {
    const pos = [], uv = [], lista = [], rail = [], talud = [];
    const metal = (a, b, c, d) => rail.push(...a, ...b, ...c, ...a, ...c, ...d);
    const cara = (a, b, c, d, u0, u1, v0, v1) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); };
    for (const lado of [1, -1]) {
      const { w, muro, baja } = MURO[lado]; let acc = 0; const clase = (k) => (w[k] ? (muro[k] ? 2 : 1) : 0);
      for (let i = 0; i < NM; i++) {
        const j = (i + 1) % NM, a = M[i], b = M[j];
        if (!w[i] || !w[j]) continue;
        const pt = (m, o) => [m.x + m.nx * o * lado, m.z + m.nz * o * lado];
        // no invadir la calzada (cruces y horquillas) ni meterse en un edificio
        const [cx, cz] = [(pt(a, EJE_MURO)[0] + pt(b, EJE_MURO)[0]) / 2, (pt(a, EJE_MURO)[1] + pt(b, EJE_MURO)[1]) / 2], p = proj(cx, cz);
        if ((p && p.d < BORDE - 0.05) || !libre(cx, cz)) continue;
        const i1 = pt(a, EJE_MURO - GRUESO / 2), i2 = pt(b, EJE_MURO - GRUESO / 2), e1 = pt(a, EJE_MURO + GRUESO / 2), e2 = pt(b, EJE_MURO + GRUESO / 2);
        const largo = Math.hypot(i2[0] - i1[0], i2[1] - i1[1]); if (largo > 4) continue;
        const base = (m) => Math.min(m.h, natural(m.x + m.nx * 4.6 * lado, m.z + m.nz * 4.6 * lado)) - 0.5;
        const ya = base(a), yb = base(b), ta = a.h + ALTO, tb = b.h + ALTO, u0 = acc / 2.2, u1 = (acc + largo) / 2.2, va = (ya - a.h) / 1.1, vt = ALTO / 1.1; acc += largo;
        const P = (q, y) => [q[0], y, q[1]];
        if (!muro[i]) { // quitamiedos metálico: banda ondulada sobre postes, con el talud tapado debajo del arcén
          const c1 = pt(a, EJE_MURO), c2 = pt(b, EJE_MURO), banda = (y0, y1, o) => { const q1 = pt(a, EJE_MURO - o), q2 = pt(b, EJE_MURO - o); return [P(q1, a.h + y0), P(q2, b.h + y0), P(q2, b.h + y1), P(q1, a.h + y1)]; };
          for (const [y0, y1, o] of [[0.42, 0.54, 0.1], [0.54, 0.62, 0.04], [0.62, 0.74, 0.1]]) metal(...banda(y0, y1, o));
          if (i % 2 === 0) { const d = 0.05, q = [[c1[0] - d, c1[1] - d], [c1[0] + d, c1[1] - d], [c1[0] + d, c1[1] + d], [c1[0] - d, c1[1] + d]]; for (let k = 0; k < 4; k++) metal(P(q[k], ya), P(q[(k + 1) % 4], ya), P(q[(k + 1) % 4], a.h + 0.78), P(q[k], a.h + 0.78)); }
          const s1 = pt(a, BORDE + 0.05), s2 = pt(b, BORDE + 0.05); talud.push(...P(s1, ya), ...P(s2, yb), ...P(s2, b.h + 0.05), ...P(s1, ya), ...P(s2, b.h + 0.05), ...P(s1, a.h + 0.05));
          addSeg([i1[0], i1[1], i2[0], i2[1], { h: a.h, baja: baja[i], x: cx, z: cz, valla: true }]); lista.push([cx, cz, lado]); continue;
        }
        cara(P(i1, ya), P(i2, yb), P(i2, tb), P(i1, ta), u0, u1, va, vt);
        cara(P(e2, yb), P(e1, ya), P(e1, ta), P(e2, tb), u1, u0, va, vt);
        cara(P(i1, ta), P(i2, tb), P(e2, tb), P(e1, ta), u0, u1, 0, 0.3);
        if (clase((i + NM - 1) % NM) !== 2) cara(P(e1, ya), P(i1, ya), P(i1, ta), P(e1, ta), 0, 0.14, va, vt);
        if (clase(j) !== 2 || clase((j + 1) % NM) === 0) cara(P(i2, yb), P(e2, yb), P(e2, tb), P(i2, tb), 0, 0.14, va, vt);
        addSeg([i1[0], i1[1], i2[0], i2[1], { h: a.h, baja: baja[i], x: cx, z: cz }]); lista.push([cx, cz, lado]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const mm0 = new THREE.MeshStandardMaterial({ map: piedra(), roughness: 0.95, side: THREE.DoubleSide }); MAT_MURO.push(mm0); const me = new THREE.Mesh(g, mm0); me.castShadow = me.receiveShadow = true; scene.add(me);
    const suelta = (v, mat) => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.computeVertexNormals(); const mm = new THREE.Mesh(gg, mat); mm.castShadow = mm.receiveShadow = true; scene.add(mm); };
    suelta(rail, new THREE.MeshStandardMaterial({ color: 0xc3c8cc, metalness: 0.65, roughness: 0.38, side: THREE.DoubleSide }));
    suelta(talud, new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 1, side: THREE.DoubleSide }));
    return lista;
  }

  return { MAT_MURO, H, proj, ground, malla, arcen, muros, muro: porIndice, PLANO };
}
