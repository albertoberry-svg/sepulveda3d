// Herramientas para modelar edificios a mano: paños con huecos, arcos, cornisas y faldones de teja.
// Cada edificio tiene sus ejes propios (u, v) sobre un punto `ll`; z es la altura sobre el nivel del mar del mapa.
import * as THREE from './vendor/three.module.js';

export function crearTaller(grupo, aLocal, teja, ll, EU, EV) {
  const O = aLocal(ll), P = (u, v, z) => [O[0] + u * EU[0] + v * EV[0], O[1] + u * EU[1] + v * EV[1], z];
  const grados = (u, v) => { const [x, y] = P(u, v, 0), m = aLocal([ll[0] + 0.001, ll[1] + 0.001]); return [ll[0] + (x - O[0]) / (m[0] - O[0]) * 0.001, ll[1] + (y - O[1]) / (m[1] - O[1]) * 0.001]; };

  // ---- texturas: sillares (y los mismos, grises, para norte y oeste) ----
  function sillares(base) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    let n = 11; const azar = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let j = 0, y = 0; j < 9; j++, y += 256 / 9) for (let x = -azar() * 40; x < 256;) {
      const w = 22 + azar() * 34, k = azar();
      g.fillStyle = k < 0.5 ? 'rgba(255,236,190,' + azar() * 0.3 + ')' : 'rgba(110,70,30,' + azar() * 0.22 + ')';
      g.fillRect(x + 1, y + 1, w - 2, 256 / 9 - 2);
      g.fillStyle = 'rgba(80,55,30,.35)'; g.fillRect(x + w - 1, y, 1.5, 256 / 9); g.fillRect(x, y + 256 / 9 - 1.5, w, 1.5);
      x += w;
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const lam = (o) => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, flatShading: true, ...o });
  const oro = lam({ map: sillares('#c9a263') }), gris = lam({ map: sillares('#a9987a') }), clara = lam({ color: '#d9bd86' }), sombra = lam({ color: '#2b211a' }),
    madera = lam({ color: '#5a3a26' }), hierro = lam({ color: '#2d2a27' }), bronce = lam({ color: '#6d5a36' }), tejas = lam({ map: teja, color: '#c98466' });

  // ---- piezas ----
  function malla(pts, material, uv) { // abanico de un polígono convexo en coordenadas (u, v, z)
    const pos = [], uvs = [];
    for (let i = 1; i + 1 < pts.length; i++) for (const k of [0, i, i + 1]) { pos.push(...P(...pts[k])); uvs.push(...uv(pts[k])); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); grupo.add(m); return m;
  }
  // un paño vertical entre dos puntos de la planta; los ejes (s, z) sirven para decorarlo
  function pano(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; // n: hacia fuera, mirando con a a la izquierda
    const en = (s, z, f = 0) => [a[0] + d[0] * s + n[0] * f, a[1] + d[1] * s + n[1] * f, z];
    const forma = (sh, material, f, hondo = 0) => { // dibuja una THREE.Shape (en s, z) a f metros del paño
      const g = hondo ? new THREE.ExtrudeGeometry(sh, { depth: hondo, bevelEnabled: false, curveSegments: 12 }) : new THREE.ShapeGeometry(sh, 12);
      const q = g.attributes.position, uvs = [];
      for (let i = 0; i < q.count; i++) { const s = q.getX(i), z = q.getY(i), h = q.getZ(i); uvs.push(s / 4, z / 4); q.setXYZ(i, ...P(...en(s, z, f - h))); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); grupo.add(new THREE.Mesh(g, material));
    };
    const rect = (s0, s1, z0, z1, material, f = 0, hondo = 0) => forma(new THREE.Shape([[s0, z0], [s1, z0], [s1, z1], [s0, z1]].map((p) => new THREE.Vector2(...p))), material, f, hondo);
    const arcoSh = (s, z0, w, h) => { const r = w / 2, sh = new THREE.Shape(); sh.moveTo(s - r, z0); sh.lineTo(s + r, z0); sh.lineTo(s + r, z0 + h - r); sh.absarc(s, z0 + h - r, r, 0, Math.PI); sh.lineTo(s - r, z0); return sh; };
    const arco = (s, z0, w, h, material, f) => forma(arcoSh(s, z0, w, h), material, f);
    // ventana románica: dos arquivoltas, columnillas y el hueco
    const ventana = (s, z0, w, h, hueco = 0.22) => {
      arco(s, z0, w + 0.7, h + 0.35, clara, 0.06); arco(s, z0, w + 0.36, h + 0.18, gris, 0.08); arco(s, z0, w, h, oro, 0.1);
      arco(s, z0 + 0.35, hueco, h - 0.7, sombra, 0.12);
      for (const k of [-1, 1]) { rect(s + k * (w / 2 + 0.02) - 0.08, s + k * (w / 2 + 0.02) + 0.08, z0, z0 + h - w / 2, clara, 0.2, 0.14); rect(s + k * (w / 2 + 0.02) - 0.14, s + k * (w / 2 + 0.02) + 0.14, z0 + h - w / 2 - 0.18, z0 + h - w / 2, clara, 0.24, 0.2); }
    };
    const cornisa = (z, s0 = 0, s1 = L) => { rect(s0, s1, z - 0.16, z, clara, 0.32, 0.32); for (let s = s0 + 0.25; s < s1 - 0.1; s += 0.62) rect(s - 0.09, s + 0.09, z - 0.46, z - 0.16, clara, 0.24, 0.24); };
    return { L, en, forma, rect, arcoSh, arco, ventana, cornisa };
  }
  const muro = (a, b, z0, z1, material) => { const w = pano(a, b); w.rect(0, w.L, z0, z1, material); return w; };
  const faldon = (pts) => { // faldón de tejas: u de la textura a lo largo del alero, v por la pendiente
    const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    malla(pts, tejas, (p) => { const s = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1], t = (p[0] - a[0]) * -d[1] + (p[1] - a[1]) * d[0]; return [s / 0.88, Math.hypot(t, p[2] - a[2]) / 1.44]; });
    const borde = pano([a[0], a[1]], [b[0], b[1]]); borde.rect(0, borde.L, a[2] - 0.16, a[2] + 0.02, tejas, 0.02); // canto del alero
  };

  // mampostería: piedras irregulares sobre mortero tostado
  function mamposteria() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); g.fillStyle = '#a8866a'; g.fillRect(0, 0, 256, 256);
    let n = 7; const azar = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < 256; y += 14) for (let x = azar() * 10; x < 250; x += 17) {
      g.fillStyle = ['#c3ad8d', '#b49c7e', '#9b8770', '#cdb795', '#b98d70'][Math.floor(azar() * 5)];
      g.beginPath(); g.ellipse(x + azar() * 4, y + 7 + azar() * 4, 5 + azar() * 4, 4 + azar() * 2.5, azar() - 0.5, 0, 7); g.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }

  return { P, grados, mamposteria, sillares, lam, oro, gris, clara, sombra, madera, hierro, bronce, tejas, malla, pano, muro, faldon };
}
