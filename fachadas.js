// PRUEBA (solo local): fachadas de la Plaza de España pintadas a partir de las fotos del Catastro (no se pega ninguna foto).
// Se cuelga de la escena de tejados.js. u = 0 izquierda .. 1 derecha visto desde la calle.
// la fachada no puede salirse de la casa: se busca el tramo de pared real que tiene detrás y se recorta a él
function recorte(c, muros, suelo) {
  const { A, u, L } = c, n = [u[1], -u[0]], base = suelo(c.medio), paso = 0.3, m = [];
  const locales = muros.map((w) => {
    const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], l = Math.hypot(ex, ey);
    if (l < 0.05 || Math.abs((ex * u[0] + ey * u[1]) / l) < 0.85) return null;
    const rel = (p) => [(p[0] - A[0]) * u[0] + (p[1] - A[1]) * u[1], (p[0] - A[0]) * n[0] + (p[1] - A[1]) * n[1]];
    return { p: rel(w.a), q: rel(w.b), za: w.za, zb: w.zb, z0: suelo(w.ref) - base };
  }).filter(Boolean);
  for (let x = paso / 2; x < L; x += paso) {
    let mejor = null;
    for (const w of locales) {
      const t = (x - w.p[0]) / (w.q[0] - w.p[0] || 1e-9);
      if (t < -0.02 || t > 1.02) continue;
      const d = w.p[1] + (w.q[1] - w.p[1]) * t, h = w.z0 + w.za + (w.zb - w.za) * t;
      if (d < -1.6 || d > 0.9) continue;
      if (!mejor || d > mejor.d + 0.2 || (d > mejor.d - 0.2 && h > mejor.h)) mejor = { d, h };
    }
    m.push(mejor && mejor.d > -0.6 ? { x, ...mejor } : null);
  }
  if (!locales.length) return null; // sin datos de paredes: se deja como está
  const tramos = [];
  let tramo = [];
  const cierra = () => {
    if (tramo.length * paso >= 1.2) {
      const orden = (k) => tramo.map((s) => s[k]).sort((a, b) => a - b), hs = orden('h'), ds = orden('d');
      let x0 = tramo[0].x - paso / 2, x1 = Math.min(L, tramo[tramo.length - 1].x + paso / 2);
      if (x0 < 0.5) x0 = 0;
      if (L - x1 < 0.5) x1 = L;
      tramos.push({ x0, x1, d: Math.max(-0.5, ds[Math.floor(ds.length * 0.8)]), tope: hs[Math.floor(hs.length * 0.2)] + 0.2 });
    }
    tramo = [];
  };
  for (const s of m) {
    const ant = tramo[tramo.length - 1];
    if (!s || (ant && (Math.abs(s.h - ant.h) > 1.2 || Math.abs(s.h - tramo[0].h) > 2 || Math.abs(s.d - ant.d) > 0.5))) cierra();
    if (s) tramo.push(s);
  }
  cierra();
  return tramos;
}

import { MOVIL, suelta } from './economia.js?v=1';
export function crearFachadas(THREE, datos, aLocal, repinta, reales) {
  let logoMat = null;
  // cartel del estudio: monograma del logo y el nombre en letra gruesa (la fina del logo no se lee a esta escala)
  const cartelLogo = () => {
    if (logoMat) return logoMat;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const dibuja = (mono) => {
      g.fillStyle = '#f4efe4'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#8a6f45'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 152);
      if (mono) g.drawImage(mono, 14, 20, 120, 120);
      g.fillStyle = '#14130F'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 46px Georgia, serif'; g.fillText('SEBASTIÁN GIL', 322, 62, 350);
      g.fillStyle = '#6B645A'; g.font = '700 28px Georgia, serif'; g.fillText('ARQUITECTOS', 322, 112, 340);
      t.needsUpdate = true; repinta();
    };
    dibuja(null);
    fetch(new URL('img/marca/logo-monograma-bronce.svg', import.meta.url)).then((r) => r.text()).then((t2) => {
      const im = new Image(); im.onload = () => dibuja(im);
      const conTam = /<svg[^>]*\swidth=/.test(t2) ? t2 : t2.replace('<svg ', '<svg width="240" height="240" ');
      im.src = URL.createObjectURL(new Blob([conTam], { type: 'image/svg+xml' }));
    });
    return (logoMat = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  };
  const grupo = new THREE.Group(), mats = {}, casas = [];
  const CUBO = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const liso = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const mat = (c) => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const lienzo = (w, h, pinta) => {
    const cv = document.createElement('canvas'), k = MOVIL ? 0.6 : 1, g = cv.getContext('2d'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); if (k !== 1) g.scale(k, k); pinta(g, w, h);
    const t = suelta(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, flatShading: true });
  };
  let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  const tono = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  // muro pintado: sillería, revoco o entramado de madera
  const muros = {};
  function muro(tipo, color) {
    const clave = tipo + color;
    if (muros[clave]) return muros[clave];
    const m = lienzo(160, 160, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      if (tipo === 'mamposteria') { // piedra irregular de los cubos
        for (let i = 0; i < 420; i++) { g.fillStyle = tono(color, 0.78 + azar() * 0.4); g.beginPath(); g.ellipse(azar() * w, azar() * h, 3 + azar() * 6, 2 + azar() * 4, azar(), 0, 7); g.fill(); }
      } else if (tipo === 'silleria') {
        for (let y = 0; y < h; y += 16) for (let x = 0, k = (y / 16) % 2 ? 14 : 0; x < w;) {
          const a = Math.min(24 + Math.floor(azar() * 24), w - x); g.fillStyle = tono(color, 0.9 + azar() * 0.18); g.fillRect((x + k) % w, y, a - 1.5, 14.5); x += a;
        }
      } else {
        for (let i = 0; i < 200; i++) { g.fillStyle = tono(color, 0.93 + azar() * 0.12); g.fillRect(azar() * w, azar() * h, 6, 4); }
      }
    });
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.name = 'muro-' + tipo + color; // el rally lo lee para saber si es piedra o revoco
    return (muros[clave] = m);
  }

  for (const f of datos) {
    if (f.rc === '7227501VL3772N') continue; // la Peña va modelada entera en pena.js
    if (f.pano === 'paloma') continue; // La Blanca Paloma, en aparcamiento.js
    if (f.rc === '7521304VL3772S') continue; // y San Bartolomé en bart.js
    if (f.rc === '7521301VL3772S' || f.rc === '7521302VL3772S' || f.rc === '7522101VL3772S' || /^(7522102|7522103|7522812|7422801|7422802|7422803|7422804|7421501|742210[1-8]|742270[1-4]|742290[2-6]|7322604|732270[123]|7322102|7221401|7222102|7222103|722261[67]|7121903|7121404|7121901|7121902|7121813|7121814|712120[4567]|7222615|7321308|732131[0123467]|7321332|742130[23]|7421401|742180[1-6]|742180[9]|7421701|7421503|7421601|7421901|7421902|7521305|7521306|752120[1568])VL3772S$|^7319601|^7421810|^7421811|^7320301|^40227A00400069/.test(f.rc)) continue; // manzana.js
    const A = aLocal(f.A), B = aLocal(f.B), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    const casa = new THREE.Group(), ux = dx / L, uy = dy / L;
    casa.position.set(A[0], A[1], 0); casa.rotation.z = Math.atan2(uy, ux);
    casas.push({ f, casa, H: 0, A, u: [ux, uy], L, corte: '', medio: [(f.A[0] + f.B[0]) / 2, (f.A[1] + f.B[1]) / 2] });
  }

  // ---- la antigua cárcel/ayuntamiento de la Plaza de España, con reloj, escudo, cubos y campanario
  function reloj(x, y, z, lado) {
    const m = lienzo(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256); g.fillStyle = '#fbfaf5'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#8b7a5e'; g.stroke();
      g.fillStyle = '#1b1b1b'; g.font = '700 24px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, k) => { const a = k * Math.PI / 6 - Math.PI / 2; g.fillText(t, 128 + Math.cos(a) * 93, 128 + Math.sin(a) * 93); });
      g.lineWidth = 7; g.strokeStyle = '#1b1b1b'; g.beginPath(); g.moveTo(62, 146); g.lineTo(128, 128); g.lineTo(176, 112); g.stroke();
    });
    m.alphaTest = 0.5;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), m); d.rotation.x = Math.PI / 2; d.position.set(x, y, z); return d;
  }
  const escudoMat = () => {
    const m = lienzo(512, 300, (g) => {
      g.clearRect(0, 0, 512, 300); g.fillStyle = '#b59a74'; g.strokeStyle = '#6f5a3e'; g.lineWidth = 4;
      const forma = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); };
      const bola = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); };
      for (const k of [1, -1]) { // leones rampantes que sostienen el escudo
        const X = (x) => 256 + k * x;
        forma([[X(95), 280], [X(120), 215], [X(100), 165], [X(78), 130], [X(108), 118], [X(132), 145], [X(170), 160], [X(196), 215], [X(232), 236], [X(212), 252], [X(172), 236], [X(160), 282], [X(138), 282], [X(146), 232], [X(122), 282]]);
        bola(X(126), 112, 30); bola(X(116), 108, 17);
      }
      forma([[182, 80], [330, 80], [330, 200], [300, 252], [256, 272], [212, 252], [182, 200]]);
      g.fillStyle = '#c9b08a'; forma([[198, 96], [314, 96], [314, 196], [290, 236], [256, 252], [222, 236], [198, 196]]);
      g.beginPath(); g.moveTo(256, 96); g.lineTo(256, 252); g.moveTo(198, 164); g.lineTo(314, 164); g.stroke();
      g.fillStyle = '#b59a74'; forma([[196, 78], [190, 34], [222, 56], [256, 20], [290, 56], [322, 34], [316, 78]]); bola(256, 18, 9);
    });
    m.alphaTest = 0.5; return m;
  };
  function ayuntamiento(casa, f, H, L) {
    casa.clear(); semilla = 11;
    const piedra = '#d9c29c', clara = '#e6d3ae', sombra = '#b79d78', madera = '#6b432c', hierro = '#26272a', Y = -0.12;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const bola = (x, y, z, r, color) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color)); m.position.set(x, y, z); casa.add(m); };
    const textura = (m, w, h) => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * h / 4); };
    textura(plano(L / 2, Y, (H - 2) / 2, L, H + 2, muro('silleria', piedra)), L, H + 2);
    const marco = (x, z, w, h) => caja(x, Y - 0.04, z + h / 2, w + 0.34, 0.1, h + 0.34, clara);
    const porton = (u, z, w, h, filas, cols) => { // madera de cuarterones
      const x = u * L; marco(x, z, w, h); caja(x, Y - 0.08, z + h / 2, w, 0.1, h, madera);
      for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) caja(x - w / 2 + w * (i + 0.5) / cols, Y - 0.14, z + h * (j + 0.5) / filas, w / cols * 0.66, 0.03, h / filas * 0.66, tono(madera, 1.18));
      caja(x, Y - 0.15, z + h / 2, 0.05, 0.03, h, tono(madera, 0.6));
    };
    porton(0.25, 1.35, 1.05, 1.6, 4, 3); porton(0.62, 0.3, 2.3, 3.2, 8, 6); porton(0.89, 1.3, 1.25, 1.7, 4, 4);
    caja(0.765 * L, Y - 0.06, 2.55, 0.85, 0.06, 0.6, '#6f7470'); // placa
    for (let k = 0; k < 2; k++) caja(0.62 * L, Y - 0.35 + k * 0.14, 0.07 + k * 0.14, 3.4 - k * 0.5, 0.55 - k * 0.2, 0.14, sombra);
    caja(0.22 * L, Y - 0.22, 0.3, 0.4 * L, 0.4, 0.6, sombra); // poyo de piedra
    // balcón corrido sobre ménsula moldurada
    caja(L / 2, Y - 0.18, 3.95, L, 0.36, 0.2, sombra); caja(L / 2, Y - 0.42, 4.14, L * 0.98, 0.84, 0.18, clara);
    for (const u of [0.26, 0.55, 0.84]) {
      porton(u, 4.25, 1.2, 2.05, 3, 2); caja(u * L, Y - 0.14, 6.6, 1.75, 0.26, 0.14, clara); caja(u * L, Y - 0.08, 6.47, 1.6, 0.14, 0.1, sombra);
    }
    const by = Y - 0.82;
    caja(L / 2, by, 5.3, L * 0.98, 0.05, 0.06, hierro); caja(L / 2, by, 4.35, L * 0.98, 0.03, 0.04, hierro);
    for (let x = 0.12; x < L * 0.99; x += 0.17) caja(x, by, 4.77, 0.025, 0.025, 1.08, hierro);
    for (const u of [0.012, 0.34, 0.67, 0.988]) { caja(u * L, by, 4.8, 0.06, 0.06, 1.15, hierro); bola(u * L, by, 5.42, 0.07, hierro); }
    // planta alta: rejas, escudo y pináculos
    caja(L / 2, Y - 0.14, 7.02, L, 0.28, 0.16, clara); caja(L / 2, Y - 0.08, 6.9, L, 0.16, 0.1, sombra);
    for (const u of [0.25, 0.86]) {
      marco(u * L, 7.6, 0.8, 1.05); caja(u * L, Y - 0.08, 8.12, 0.8, 0.1, 1.05, '#2b241f');
      for (let k = -0.3; k <= 0.31; k += 0.2) caja(u * L + k, Y - 0.15, 8.12, 0.035, 0.03, 1.05, hierro);
    }
    const e = plano(0.56 * L, Y - 0.1, 8.15, 3.4, 2.0, escudoMat()); e.material.transparent = false;
    for (const u of [0.08, 0.385, 0.735, 0.955]) { caja(u * L, Y - 0.14, 7.4, 0.42, 0.24, 0.6, clara); caja(u * L, Y - 0.14, 7.82, 0.24, 0.18, 0.28, sombra); bola(u * L, Y - 0.14, 8.12, 0.17, clara); }
    caja(L / 2, Y - 0.2, H - 0.1, L + 0.2, 0.4, 0.2, clara); caja(L / 2, Y - 0.42, H + 0.04, L + 0.2, 0.08, 0.08, '#7d8a86');
    // frontón del reloj
    const cx = 0.55 * L;
    caja(cx, Y + 0.05, H + 1.0, 2.6, 0.3, 2.0, piedra);
    for (const k of [-1, 1]) {
      caja(cx + k * 1.18, Y - 0.14, H + 1.0, 0.26, 0.14, 2.0, clara); bola(cx + k * 1.18, Y - 0.1, H + 2.42, 0.15, clara);
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(k * 1.15, 0); s.quadraticCurveTo(k * 0.95, 0.35, k * 0.45, 0.4); s.quadraticCurveTo(k * 0.05, 0.55, 0, 1.15); s.lineTo(0, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), mat(clara)); m.rotation.x = Math.PI / 2; m.position.set(cx + k * 1.3, Y - 0.05, H); casa.add(m);
    }
    caja(cx, Y - 0.08, H + 2.08, 2.9, 0.36, 0.18, clara);
    const c = new THREE.Shape(); c.moveTo(-1.1, 0); c.quadraticCurveTo(-0.8, 0.15, -0.55, 0.45); c.absarc(0, 0.45, 0.55, Math.PI, 0, true); c.quadraticCurveTo(0.8, 0.15, 1.1, 0); c.lineTo(-1.1, 0);
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(c, 16), mat(piedra)); fr.rotation.x = Math.PI / 2; fr.position.set(cx, Y - 0.1, H + 2.17); casa.add(fr);
    bola(cx, Y - 0.1, H + 3.35, 0.16, clara);
    casa.add(reloj(cx, Y - 0.2, H + 1.05, 1.55));
    // cubos de la muralla detrás, con remate irregular
    const mamp = muro('mamposteria', '#bfa888');
    const cubo = (x, y, r, alto) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, alto + 2, 22), mamp); textura(m, 2 * Math.PI * r, alto + 2);
      m.rotation.x = Math.PI / 2; m.position.set(x, y, (alto - 2) / 2); casa.add(m);
      for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7, h = 0.15 + azar() * 0.5; caja(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74, alto + h / 2 - 0.05, 0.5, 0.5, h, tono('#bfa888', 0.9 + azar() * 0.2)); }
    };
    const t1 = H + 5.2, x1 = 0.2 * L;
    cubo(x1, 2.4, 1.9, t1); cubo(L - 0.9, 2.3, 1.75, H + 5.8);
    textura(plano(0.6 * L, 1.9, H + 1.6, 0.6 * L, 4.6, mamp), 0.6 * L, 4.6);
    // campanario sobre el cubo izquierdo, con campana y nido
    const yb = 1.4;
    for (const k of [-1, 1]) caja(x1 + k * 0.55, yb, t1 + 1.0, 0.32, 0.5, 2.0, clara);
    caja(x1, yb, t1 + 0.15, 1.6, 0.6, 0.3, sombra); caja(x1, yb, t1 + 2.1, 1.7, 0.65, 0.24, clara); caja(x1, yb, t1 + 2.42, 1.0, 0.45, 0.4, clara);
    const camp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.36, 0.62, 12), mat('#3b3a30')); camp.rotation.x = Math.PI / 2; camp.position.set(x1, yb, t1 + 1.4); casa.add(camp);
    const nido = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.4, 0.42, 9), mat('#6d5b41')); nido.rotation.x = Math.PI / 2; nido.position.set(x1, yb, t1 + 2.85); casa.add(nido);
  }
  // galería de madera sobre una pared: antepecho, pies derechos y alero de teja
  function galeria(casa, H, L) {
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const madera = '#6a4a32';
    caja(L / 2, 1.0, H + 1.1, L, 0.2, 2.3, '#8d7358');
    caja(L / 2, -0.2, H + 0.08, L, 0.5, 0.16, madera); caja(L / 2, -0.35, H + 1.0, L, 0.08, 0.1, madera);
    for (let x = 0.1; x < L; x += 0.19) caja(x, -0.35, H + 0.55, 0.06, 0.05, 0.85, madera);
    for (let x = 0.08; x <= L; x += (L - 0.16) / 3) caja(x, -0.35, H + 1.15, 0.14, 0.14, 2.2, madera);
    const alero = caja(L / 2, 0.15, H + 2.45, L + 0.5, 1.5, 0.12, '#9a5a3c'); alero.rotation.x = 0.3;
  }

  // ---- la casa de la tienda, a la izquierda del reloj: se levanta hasta la cornisa de la plaza (el láser le da menos)
  function tienda(casa, f, H, L) {
    casa.clear(); semilla = 23;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const cuerpo = (z0, z1, color, vuelo) => {
      const s = new THREE.Shape(f.cuerpo.map(([x, y]) => new THREE.Vector2(x, y ? y : -vuelo)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), mat(color)); m.position.z = z0; casa.add(m);
    };
    const piedra = '#d7c3a0', clara = '#e6d3ae', madera = '#6b432c', teja = '#a8674a', Y = -0.12;
    cuerpo(-2, H, tono(piedra, 0.94), 0); cuerpo(H, H + 0.22, teja, 0.45);
    const muroF = new THREE.Mesh(new THREE.PlaneGeometry(L, H + 2), muro('silleria', piedra)), uv = muroF.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (H + 2) / 4);
    muroF.rotation.x = Math.PI / 2; muroF.position.set(L / 2, Y, (H - 2) / 2); casa.add(muroF);
    const marco = (x, z, w, h) => caja(x, Y - 0.04, z + h / 2, w + 0.3, 0.1, h + 0.3, clara);
    // planta baja: escaparates con toldo y la puerta en medio
    for (const u of [0.27, 0.77]) {
      const x = u * L, w = 2.7;
      marco(x, 0.35, w, 2.35); caja(x, Y - 0.08, 1.52, w, 0.1, 2.35, madera);
      caja(x, Y - 0.14, 1.62, w - 0.24, 0.03, 1.95, '#56707c');
      for (const k of [-w / 6, w / 6]) caja(x + k, Y - 0.17, 1.62, 0.07, 0.03, 1.95, madera);
      caja(x, Y - 0.17, 2.2, w - 0.24, 0.03, 0.06, madera);
      const lona = caja(x, Y - 0.45, 3.0, w + 0.3, 0.85, 0.06, '#e3d7bd'); lona.rotation.x = 0.38; caja(x, Y - 0.85, 2.73, w + 0.3, 0.05, 0.2, '#e3d7bd');
    }
    const px = 0.52 * L; marco(px, 0.05, 1.15, 2.6); caja(px, Y - 0.08, 1.35, 1.15, 0.1, 2.6, madera); caja(px, Y - 0.14, 1.75, 0.75, 0.03, 1.4, '#56707c'); caja(px, Y - 0.14, 0.55, 0.75, 0.03, 0.7, tono(madera, 1.2));
    // dos plantas de ventanas encima de la tienda
    for (const [z, us] of [[4.0, [0.17, 0.48, 0.8]], [6.5, [0.2, 0.52, 0.83]]]) for (const u of us) {
      const x = u * L; marco(x, z, 0.95, 1.35); caja(x, Y - 0.08, z + 0.68, 0.95, 0.1, 1.35, madera);
      for (const k of [-0.22, 0.22]) caja(x + k, Y - 0.14, z + 0.72, 0.34, 0.03, 1.1, '#3d4a52');
      caja(x, Y - 0.1, z - 0.07, 1.3, 0.2, 0.1, clara);
    }
    caja(L / 2, Y - 0.2, H - 0.08, L + 0.1, 0.4, 0.18, clara);
    // balcón de madera arriba, con su tejadillo, junto al cubo
    const x0 = L * 0.42, w = L - x0, z = H + 0.22;
    caja(x0 + w / 2, 1.5, z + 1.15, w, 0.2, 2.3, '#8d7358');
    caja(x0 + w / 2, 0.3, z + 0.07, w, 0.6, 0.14, madera); caja(x0 + w / 2, 0.05, z + 1.0, w, 0.08, 0.1, madera);
    for (let x = x0 + 0.1; x < L; x += 0.19) caja(x, 0.05, z + 0.55, 0.06, 0.05, 0.85, madera);
    for (let i = 0; i <= 3; i++) caja(x0 + 0.08 + i * (w - 0.16) / 3, 0.05, z + 1.15, 0.15, 0.15, 2.3, madera);
    const alero = caja(x0 + w / 2, 0.6, z + 2.5, w + 0.5, 1.7, 0.14, teja); alero.rotation.x = 0.3;
  }

  // ---- la pared de los tablones de anuncios, en la plaza del Trigo, pegada a la casa de la tienda
  function tablon(casa, f, H, L) {
    casa.clear(); semilla = 31;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const piedra = '#d3bd97', clara = '#e6d3ae', rosada = '#c9a283', hierro = '#2c2d2b', Y = -0.12;
    for (const [z0, z1, color, vuelo] of [[-2, H, tono(piedra, 0.94), 0], [H, H + 0.22, '#a8674a', 0.45]]) {
      const sh = new THREE.Shape([[0, -vuelo], [L, -vuelo], [L, 3.4], [0, 3.4]].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), mat(color)); m.position.z = z0; casa.add(m);
    }
    const pared = plano(L / 2, Y, (H - 2) / 2, L, H + 2, muro('mamposteria', piedra)), uv = pared.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (H + 2) / 4);
    for (let z = 0.2, k = 0; z < H - 0.3; z += 0.45, k++) { const a = k % 2 ? 0.45 : 0.7; caja(a / 2, Y - 0.03, z, a, 0.06, 0.4, rosada); } // sillares de la esquina
    caja(L / 2, Y - 0.2, H - 0.08, L + 0.1, 0.4, 0.18, clara);
    // ventanuco en arco con reja
    const arco = (x, z, w, h, y, color) => {
      const r = w / 2, sh = new THREE.Shape(); sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h - r); sh.absarc(0, h - r, r, 0, Math.PI); sh.lineTo(-r, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), mat(color)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m);
    };
    const xv = 0.7 * L; arco(xv, 2.75, 0.86, 1.75, Y - 0.02, rosada); arco(xv, 2.9, 0.52, 1.45, Y - 0.04, '#3a332b');
    for (const k of [-0.13, 0, 0.13]) caja(xv + k, Y - 0.08, 3.55, 0.025, 0.02, 1.25, hierro);
    for (const z of [3.0, 4.05]) caja(xv, Y - 0.1, z, 0.95, 0.03, 0.035, hierro);
    // tablón en arco
    const xt = 0.4 * L; arco(xt, 0.35, 1.6, 3.15, Y - 0.05, clara);
    const cartel = lienzo(256, 512, (g) => {
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#a9463c'; g.fillRect(0, 0, 256, 150);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 22px Georgia, serif'; g.fillText('Tablón de anuncios', 128, 62); g.font = '700 46px Georgia, serif'; g.fillText('Sepúlveda', 128, 118);
      ['#cfd8dc', '#7a8f5a', '#2f3b52', '#c9702f', '#e5e1d5', '#3b78b5'].forEach((c, i) => { g.fillStyle = c; g.fillRect(22 + (i % 2) * 112, 175 + Math.floor(i / 2) * 105, 96, 88); });
    });
    const t = new THREE.Shape(), r = 0.66; t.moveTo(-r, 0); t.lineTo(r, 0); t.lineTo(r, 2.95 - r); t.absarc(0, 2.95 - r, r, 0, Math.PI); t.lineTo(-r, 0);
    const g = new THREE.ShapeGeometry(t, 20), tu = g.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setXY(i, (tu.getX(i) + r) / (2 * r), tu.getY(i) / 2.95);
    const panel = new THREE.Mesh(g, cartel); panel.rotation.x = Math.PI / 2; panel.position.set(xt, Y - 0.08, 0.45); casa.add(panel);
    // tablón apaisado
    const xp = 0.77 * L; caja(xp, Y - 0.05, 1.55, 1.95, 0.1, 1.5, '#d9c7a4');
    plano(xp, Y - 0.11, 1.55, 1.8, 1.35, lienzo(256, 192, (c) => {
      c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, 256, 192);
      ['#d98a94', '#b7d3ae', '#22222a', '#9fc4cc', '#3f7a4a', '#b5332b', '#dfe3ea', '#cfd8dc', '#7c4a3a', '#4a6fa5'].forEach((k, i) => { c.fillStyle = k; c.fillRect(10 + (i % 5) * 50, 14 + Math.floor(i / 5) * 90, 38, 68); });
    }));
    // farol en la esquina, azulejo y bajante
    caja(0.3, Y - 0.35, 5.1, 0.06, 0.7, 0.06, hierro); caja(0.3, Y - 0.12, 4.7, 0.06, 0.06, 0.8, hierro);
    caja(0.3, Y - 0.72, 5.42, 0.36, 0.36, 0.5, '#e8e2c8'); caja(0.3, Y - 0.72, 5.72, 0.52, 0.52, 0.1, hierro); caja(0.3, Y - 0.72, 5.14, 0.3, 0.3, 0.07, hierro);
    plano(0.14 * L, Y - 0.05, 2.7, 0.34, 0.28, lienzo(64, 52, (c) => { c.fillStyle = '#eef1f4'; c.fillRect(0, 0, 64, 52); c.fillStyle = '#27477a'; c.textAlign = 'center'; c.font = '700 11px Georgia'; c.fillText('MANZANA', 32, 18); c.font = '700 26px Georgia'; c.fillText('1', 32, 45); }));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, H, 8), mat('#8d9292')); b.rotation.x = Math.PI / 2; b.position.set(L - 0.15, Y - 0.1, H / 2); casa.add(b);
  }

  // ---- la Prisión del Concejo, en la esquina de la plaza del Trigo
  function concejo(casa, f, H, L) {
    casa.clear(); semilla = 41;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const piedra = '#d3bd97', clara = '#e6d3ae', rosada = '#c9a283', madera = '#7a4a33', hierro = '#2c2d2b', teja = '#a8674a', Y = -0.12;
    const cuerpo = (z0, z1, y0, y1, color) => {
      const sh = new THREE.Shape([[0, y0], [L, y0], [L, y1], [0, y1]].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), mat(color)); m.position.z = z0; casa.add(m);
    };
    cuerpo(-2, H, 0, 3.8, tono(piedra, 0.94)); cuerpo(H, H + 0.16, -0.45, 2, teja);
    const pared = plano(L / 2, Y, (H - 2) / 2, L, H + 2, muro('mamposteria', piedra)), uv = pared.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (H + 2) / 4);
    for (let z = 0.2, k = 0; z < H - 0.3; z += 0.45, k++) { const a = k % 2 ? 0.45 : 0.7; caja(L - a / 2, Y - 0.03, z, a, 0.06, 0.4, rosada); }
    caja(L / 2, Y - 0.2, H - 0.08, L + 0.1, 0.4, 0.18, clara);
    // ático retranqueado con cuatro ventanas
    cuerpo(H, H + 2.3, 1.4, 3.8, '#cdbd9e'); cuerpo(H + 2.3, H + 2.52, 1.0, 4.1, teja);
    for (const u of [0.12, 0.37, 0.66, 0.89]) { caja(u * L, 1.36, H + 1.45, 0.95, 0.08, 0.95, clara); caja(u * L, 1.3, H + 1.45, 0.65, 0.08, 0.7, '#4a3528'); }
    // portada en arco, con el letrero en las dovelas
    const xd = 0.48 * L;
    const arco = (x, z, w, h, y, color) => {
      const r = w / 2, sh = new THREE.Shape(); sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h - r); sh.absarc(0, h - r, r, 0, Math.PI); sh.lineTo(-r, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), mat(color)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m);
    };
    arco(xd, 0.4, 3.3, 3.65, Y - 0.03, '#d6b08c'); arco(xd, 0.4, 2.0, 2.7, Y - 0.06, madera);
    for (const k of [-0.7, -0.35, 0, 0.35, 0.7]) caja(xd + k, Y - 0.09, 1.4, k ? 0.03 : 0.06, 0.02, 1.95, tono(madera, 0.65));
    const letrero = lienzo(512, 256, (g) => {
      g.clearRect(0, 0, 512, 256); g.fillStyle = '#2b2018'; g.font = '700 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const t = 'PRISIÓN DEL CONCEJO';
      [...t].forEach((c, i) => { const a = -Math.PI / 2 + (i - (t.length - 1) / 2) * 0.112; g.save(); g.translate(256 + Math.cos(a) * 205, 244 + Math.sin(a) * 205); g.rotate(a + Math.PI / 2); g.fillText(c, 0, 0); g.restore(); });
    });
    letrero.alphaTest = 0.4; plano(xd, Y - 0.08, 3.06, 3.4, 1.7, letrero);
    for (let k = 0; k < 3; k++) caja(xd, Y - 0.55 + k * 0.17, 0.07 + k * 0.13, 3.0 - k * 0.3, 0.9 - k * 0.3, 0.14, '#b9a585');
    for (const [a, b] of [[0.05, xd - 1.75], [xd + 1.75, L - 0.1]]) { caja((a + b) / 2, Y - 0.2, 0.35, b - a, 0.4, 0.5, '#bda888'); caja((a + b) / 2, Y - 0.24, 0.66, b - a, 0.48, 0.14, clara); }
    // lápidas
    caja(0.12 * L, Y - 0.05, 3.0, 0.65, 0.06, 1.05, clara); for (let k = 0; k < 6; k++) caja(0.12 * L, Y - 0.09, 2.65 + k * 0.14, 0.45, 0.01, 0.025, '#8a7658');
    caja(0.83 * L, Y - 0.05, 3.35, 0.52, 0.06, 0.66, '#e9e2d0'); for (let k = 0; k < 4; k++) caja(0.83 * L, Y - 0.09, 3.15 + k * 0.13, 0.38, 0.01, 0.025, '#5c5346');
    // balcón principal con recerco y guardapolvo
    const xb = 0.52 * L;
    caja(xb, Y - 0.04, 5.6, 1.85, 0.1, 2.5, '#d6b08c'); caja(xb, Y - 0.14, 6.98, 2.15, 0.3, 0.14, clara);
    caja(xb, Y - 0.1, 5.5, 1.1, 0.08, 2.1, madera); for (const k of [-0.24, 0.24]) caja(xb + k, Y - 0.15, 5.6, 0.34, 0.02, 1.65, '#33404a');
    caja(xb, Y - 0.32, 4.32, 1.95, 0.64, 0.16, clara);
    caja(xb, Y - 0.62, 5.35, 1.85, 0.05, 0.06, hierro); for (let x = -0.9; x <= 0.91; x += 0.15) caja(xb + x, Y - 0.62, 4.85, 0.025, 0.025, 1.0, hierro);
    for (const k of [-0.6, -0.2, 0.2, 0.6]) caja(xb + k, Y - 0.45, 4.5, 0.3, 0.2, 0.2, '#8a5a3a');
    // ventanas pequeñas
    for (const [u, z, w, h] of [[0.83, 5.2, 0.75, 0.85], [0.41, 7.65, 0.5, 0.65], [0.67, 7.9, 0.68, 0.95]]) {
      caja(u * L, Y - 0.04, z + h / 2, w + 0.3, 0.1, h + 0.3, clara); caja(u * L, Y - 0.1, z + h / 2, w, 0.08, h, '#3a2f27'); caja(u * L, Y - 0.15, z + h / 2, 0.05, 0.02, h, madera);
    }
    const xr = 0.07 * L; caja(xr, Y - 0.04, 5.45, 0.7, 0.1, 0.95, rosada); caja(xr, Y - 0.1, 5.45, 0.46, 0.08, 0.68, '#2e2823');
    for (const k of [-0.12, 0, 0.12]) caja(xr + k, Y - 0.16, 5.45, 0.025, 0.02, 0.68, hierro);
    for (const z of [5.3, 5.6]) caja(xr, Y - 0.16, z, 0.46, 0.02, 0.025, hierro);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, H, 8), mat('#7f8a86')); b.rotation.x = Math.PI / 2; b.position.set(0.12, Y - 0.12, H / 2); casa.add(b);
  }

  // ---- La Panadería de Sepúlveda, frente encalado de la Bajada a San Esteban (dos paños)
  function panaderia(casa, f, H, L) {
    casa.clear(); semilla = 53;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const cal = '#f2eee4', cerco = '#c9b596', madera = '#7a4a33', hierro = '#2c2d2b', teja = '#a8674a', piedra = '#cbb999', Y = -0.4;
    const pared = plano(L / 2, Y, (H - 2) / 2, L, H + 2, muro('revoco', cal)), uv = pared.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (H + 2) / 4);
    for (const x of [0.04, L - 0.04]) caja(x, Y / 2, (H - 2) / 2, 0.08, -Y, H + 2, cal);
    // alero con canes y tejas
    caja(L / 2, Y - 0.2, H + 0.08, L + 0.1, 0.8, 0.16, teja); caja(L / 2, Y - 0.1, H - 0.06, L, 0.3, 0.12, '#8a6a4c');
    for (let x = 0.3; x < L; x += 0.85) caja(x, Y - 0.22, H - 0.2, 0.14, 0.45, 0.18, madera);
    const hueco = (x, z, w, h, o = {}) => {
      caja(x, Y - 0.03, z + h / 2, w + 0.2, 0.06, h + 0.2, cerco); caja(x, Y - 0.07, z + h / 2, w, 0.06, h, madera);
      for (const k of [-0.25, 0.25]) caja(x + k * w, Y - 0.11, z + h * 0.55, w * 0.34, 0.02, h * 0.72, '#4a3c33');
      if (o.reja) { for (let k = -w / 2 + 0.12; k < w / 2; k += 0.16) caja(x + k, Y - 0.16, z + h / 2, 0.025, 0.02, h, hierro); caja(x, Y - 0.16, z + h / 2, w, 0.02, 0.025, hierro); }
      if (o.baranda) { caja(x, Y - 0.24, z + 0.95, w + 0.25, 0.04, 0.05, hierro); for (let k = -(w + 0.2) / 2; k <= (w + 0.2) / 2; k += 0.14) caja(x + k, Y - 0.24, z + 0.48, 0.022, 0.022, 0.96, hierro); caja(x, Y - 0.14, z - 0.04, w + 0.3, 0.28, 0.09, piedra); }
    };
    const bajante = (x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, H, 8), mat('#8d938f')); b.rotation.x = Math.PI / 2; b.position.set(x, Y - 0.1, H / 2); casa.add(b); };
    const rotulo = (x, z, w, h, pintar) => { const m = lienzo(512, Math.round(512 * h / w), pintar); m.alphaTest = 0.4; plano(x, Y - 0.12, z, w, h, m); };
    if (f.pano === 'a') {
      bajante(0.15);
      hueco(0.46 * L, 5.5, 0.95, 1.65, { baranda: true }); hueco(0.84 * L, 6.1, 0.9, 0.85);
      hueco(0.3 * L, 3.1, 1.15, 1.45); hueco(0.74 * L, 3.15, 1.05, 1.45);
      hueco(0.52 * L, 1.05, 1.15, 1.05);
      // farol de forja
      caja(0.93 * L, Y - 0.3, 4.2, 0.05, 0.6, 0.05, hierro); caja(0.93 * L, Y - 0.6, 3.95, 0.3, 0.3, 0.45, '#efe4bd'); caja(0.93 * L, Y - 0.6, 4.22, 0.42, 0.42, 0.1, hierro);
    } else {
      const alto = Math.min(6.1, H - 1.3); // el terreno sube: las de arriba cuelgan del alero
      hueco(0.08 * L, alto, 0.85, 0.8); hueco(0.38 * L, alto, 0.8, 0.8); hueco(0.72 * L, alto + 0.15, 0.6, 0.6);
      hueco(0.42 * L, 3.05, 1.25, 1.95); hueco(0.7 * L, 3.8, 0.75, 0.75, { reja: true });
      // puerta bajo la escalera
      caja(0.4 * L, Y - 0.03, 1.15, 1.6, 0.06, 2.3, '#b9a585'); caja(0.4 * L, Y - 0.07, 1.05, 1.15, 0.06, 2.1, '#5b4636');
      // escalera exterior: rellano sobre la puerta y peldaños bajando a la derecha
      const x0 = 0.29 * L, x1 = 0.55 * L, x2 = 0.95 * L, z1 = 2.85, n = 14, dx = (x2 - x1) / n;
      caja((x0 + x1) / 2, Y - 0.6, z1, x1 - x0, 1.2, 0.3, cal);
      for (let i = 0; i < n; i++) { const z = z1 * (1 - (i + 0.5) / n); caja(x1 + (i + 0.5) * dx, Y - 0.6, z - 0.15, dx + 0.02, 1.2, 0.45, cal); caja(x1 + (i + 0.5) * dx, Y - 0.6, z + 0.1, dx + 0.02, 1.22, 0.06, piedra); }
      for (let x = x0; x <= x1; x += 0.16) caja(x, Y - 1.17, z1 + 0.6, 0.025, 0.025, 0.9, hierro);
      for (let i = 0; i <= n * 2; i++) { const x = x1 + i * dx / 2, z = z1 * (1 - i / (n * 2)); caja(x, Y - 1.17, z + 0.6, 0.025, 0.025, 0.9, hierro); }
      caja((x0 + x1) / 2, Y - 1.17, z1 + 1.06, x1 - x0, 0.06, 0.06, hierro);
      const pasamanos = caja((x1 + x2) / 2, Y - 1.17, z1 / 2 + 1.06, Math.hypot(x2 - x1, z1), 0.06, 0.06, hierro); pasamanos.rotation.y = Math.atan2(z1, x2 - x1);
      rotulo(0.13 * L, 2.35, 2.5, 0.75, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#6b4a33'; g.textAlign = 'center'; g.font = 'italic 46px Georgia, serif'; g.fillText('La Panadería de Sepúlveda', w / 2, h * 0.45, w - 10); g.font = '30px Georgia, serif'; g.fillText('horno de asar · asados', w / 2, h * 0.8); });
      // señal de prohibido aparcar
      caja(0.19 * L, Y - 0.5, 0.95, 0.07, 0.07, 1.9, '#6d716f');
      for (const [r, color, y] of [[0.3, '#c3342b', -0.55], [0.22, '#2f5c9e', -0.56]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 24), mat(color)); d.rotation.x = Math.PI / 2; d.position.set(0.19 * L, Y + y + 0.0, 1.9); casa.add(d); }
    }
  }

  // ---- Calle los Fueros, 4: La Blanca Paloma, el portalón y SeSanto
  function fueros(casa, f, H, L) {
    casa.clear(); semilla = 61;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const piedra = '#d4bd92', clara = '#e3cfa6', rosada = '#cda784', madera = '#6e4128', hierro = '#3b332e', teja = '#b56f4c', Y = -0.12;
    const pared = (z0, z1, color, tipo) => { const m = plano(L / 2, Y, (z0 + z1) / 2, L, z1 - z0, muro(tipo, color)), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (z1 - z0) / 4); };
    const alero = () => { for (let k = 0; k < 3; k++) caja(L / 2, Y - 0.06 - k * 0.09, H - 0.3 + k * 0.12, L + 0.1 + k * 0.08, 0.2 + k * 0.2, 0.09, k % 2 ? '#c98a63' : teja); };
    const sillares = (x, lado, z0, z1) => { for (let z = z0 + 0.2, k = 0; z < z1; z += 0.42, k++) { const a = k % 2 ? 0.38 : 0.6; caja(x + lado * a / 2, Y - 0.025, z, a, 0.05, 0.38, k % 3 ? clara : rosada); } };
    const hueco = (x, z, w, h, persiana) => {
      caja(x, Y - 0.03, z + h / 2, w + 0.34, 0.06, h + 0.34, clara); caja(x, Y - 0.08, z + h / 2, w, 0.06, h, madera);
      if (persiana) caja(x, Y - 0.12, z + h * (persiana === 'toda' ? 0.5 : 0.68), w - 0.1, 0.02, h * (persiana === 'toda' ? 0.92 : 0.56), persiana === 'toda' ? '#e8e6df' : '#9a6247');
      else for (const k of [-0.24, 0.24]) caja(x + k * w, Y - 0.12, z + h / 2, w * 0.34, 0.02, h * 0.84, '#c9d0d4');
    };
    const balcon = (x0, x1, z, vuelo) => {
      const w = x1 - x0, x = (x0 + x1) / 2;
      caja(x, Y - vuelo / 2, z - 0.09, w, vuelo, 0.18, '#c8a983');
      for (let c = x0 + 0.25; c <= x1 - 0.1; c += Math.max(0.8, (w - 0.5) / 4)) caja(c, Y - vuelo * 0.35, z - 0.36, 0.22, vuelo * 0.7, 0.36, rosada);
      for (let c = x0 + 0.05; c <= x1; c += 0.14) caja(c, Y - vuelo + 0.03, z + 0.52, 0.022, 0.022, 1.02, hierro);
      for (const c of [x0 + 0.03, x1 - 0.03]) caja(c, Y - vuelo / 2, z + 1.04, 0.05, vuelo, 0.05, hierro);
      caja(x, Y - vuelo + 0.03, z + 1.04, w, 0.05, 0.05, hierro);
    };
    const farol = (x, z) => { caja(x, Y - 0.25, z - 0.3, 0.05, 0.5, 0.05, hierro); caja(x, Y - 0.5, z, 0.3, 0.3, 0.44, '#efe4bd'); caja(x, Y - 0.5, z + 0.27, 0.42, 0.42, 0.1, hierro); };
    const rotulo = (x, z, w, h, pintar) => { const m = lienzo(512, Math.round(512 * h / w), pintar); m.alphaTest = 0.4; plano(x, Y - 0.17, z, w, h, m); };

    if (f.pano === 'portalon') {
      caja(L / 2, Y - 0.03, H / 2 - 0.5, L, 0.1, H + 1, rosada);
      const w = L - 0.45, h = H - 0.55;
      caja(L / 2, Y - 0.1, h / 2, w, 0.08, h, '#8a5530');
      for (let x = L / 2 - w / 2 + 0.2; x < L / 2 + w / 2; x += 0.26) caja(x, Y - 0.15, h / 2, 0.025, 0.02, h, '#5c361f');
      for (let z = 0.35; z < h; z += 0.55) for (let x = L / 2 - w / 2 + 0.33; x < L / 2 + w / 2; x += 0.52) caja(x, Y - 0.17, z, 0.06, 0.02, 0.06, '#2e2620');
      caja(L / 2, Y - 0.17, h / 2, 0.06, 0.02, h, '#3d2415');
      caja(L / 2, Y - 0.25, H - 0.3, L + 0.1, 0.6, 0.14, teja); caja(L / 2, Y - 0.1, H - 0.14, L + 0.1, 0.3, 0.2, '#c98a63');
      return;
    }
    const piso = H / 3, z1 = Math.max(3.0, piso + 0.15), z2 = z1 + (H - z1) / 2;
    pared(-2, H, piedra, 'mamposteria'); alero();
    if (f.pano === 'paloma') {
      sillares(L, -1, 0, H - 0.4);
      // tienda: dos huecos con recerco rosado
      for (const u of [0.36, 0.66]) { caja(u * L, Y - 0.03, 1.25, 1.35, 0.06, 2.75, rosada); caja(u * L, Y - 0.07, 1.15, 0.95, 0.06, 2.4, u < 0.5 ? '#e3d8c4' : '#4a5a5e'); }
      rotulo(0.52 * L, z1 - 0.12, 0.66 * L, 0.62, (g, w, h) => { g.fillStyle = '#22262e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f0e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 ' + Math.round(h * 0.55) + 'px Georgia, serif'; g.fillText('La Blanca Paloma', w / 2, h / 2, w - 20); });
      hueco(0.45 * L, z1 + 0.55, 1.05, z2 - z1 - 0.9, 'toda'); balcon(0.06 * L, 0.74 * L, z1 + 0.55, 0.8);
      hueco(0.52 * L, z2 + 0.4, 1.0, H - z2 - 1.0); balcon(0.18 * L, 0.84 * L, z2 + 0.4, 0.8);
    } else {
      // zócalo de mampostería con imposta oscura a la altura de la primera planta
      caja(L / 2, Y - 0.07, z1 - 0.25, L + 0.05, 0.16, 0.22, '#5d4436');
      sillares(0, 1, z1, H - 0.4); sillares(0.34 * L, -1, z1, H - 0.4);
      hueco(0.2 * L, z1 + 0.7, 0.75, 0.95); hueco(0.2 * L, z2 + 0.55, 0.85, 0.85, 'media'); farol(0.19 * L, z1 + 1.15);
      hueco(0.64 * L, z1 + 0.35, 1.15, z2 - z1 - 0.75); balcon(0.41 * L, L - 0.05, z1 + 0.35, 0.95);
      hueco(0.62 * L, z2 + 0.25, 1.2, H - z2 - 0.9, 'toda'); balcon(0.43 * L, 0.9 * L, z2 + 0.25, 0.85);
      // puerta en arco del restaurante
      const xd = 0.66 * L, arco = (w, h, y, color) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - 0.35); sh.quadraticCurveTo(0, h + 0.15, -w / 2, h - 0.35); sh.lineTo(-w / 2, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), mat(color)); m.rotation.x = Math.PI / 2; m.position.set(xd, y, 0); casa.add(m); };
      arco(3.0, 2.75, Y - 0.04, clara); arco(2.55, 2.5, Y - 0.07, '#2f3a38');
      caja(xd - 0.55, Y - 0.1, 1.0, 1.1, 0.02, 2.0, '#e6d29c'); caja(xd + 0.62, Y - 0.1, 1.0, 0.95, 0.02, 2.0, '#44554f');
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), mat('#35332f')); d.rotation.x = Math.PI / 2; d.position.set(xd - 0.55, Y - 0.13, 1.35); casa.add(d);
      rotulo(xd - 0.55, 1.33, 0.75, 0.3, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d8b86a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic ' + Math.round(h * 0.6) + 'px Georgia, serif'; g.fillText('SeSanto', w / 2, h / 2); });
      caja(0.46 * L, Y - 0.04, 2.35, 0.32, 0.04, 0.42, '#2a62a8'); caja(0.45 * L, Y - 0.05, 1.45, 0.65, 0.05, 0.85, '#34322f');
      // sombrillas recogidas de la terraza
      for (const u of [0.28, 0.37]) { caja(u * L, Y - 0.5, 0.55, 0.05, 0.05, 1.1, '#77736c'); const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.5, 10), mat('#ece7da')); c.rotation.x = Math.PI / 2; c.position.set(u * L, Y - 0.5, 1.85); casa.add(c); }
    }
  }

  // dibuja una fachada en sus ejes: x a lo largo, z arriba, -y hacia la calle
  function pinta(casa, f, H, L, T = H) { // H reparte las plantas; T es hasta dónde llega la pared
    casa.clear(); semilla = 7 + Math.round(Math.abs(f.A[0]) * 1e6) % 1000;
    const caja = (x, y, z, ax, ay, az, color) => { const m = new THREE.Mesh(CUBO, mat(color)); m.scale.set(ax, ay, az); m.position.set(x, y, z); casa.add(m); return m; };
    const plano = (x, y, z, w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); casa.add(m); return m; };
    const n = f.plantas.length, baja = H * (n > 1 ? Math.min(1.25 / n, 0.5) : 1), alta = n > 1 ? (H - baja - 0.3) / (n - 1) : 0;
    const pared = plano(L / 2, -0.12, (T - 2) / 2, L, T + 2, muro(f.muro, f.color)), uv = pared.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 4, uv.getY(i) * (T + 2) / 4);
    const recerco = f.recerco || tono(f.color, 1.14);

    if (f.muro === 'entramado') {
      for (let i = 1; i < n; i++) {
        const z0 = baja + (i - 1) * alta, z1 = z0 + alta;
        caja(L / 2, -0.15, z0, L, 0.06, 0.22, '#3a2a20'); caja(L / 2, -0.15, z1 - 0.05, L, 0.06, 0.14, '#3a2a20');
        for (let x = 0.08; x < L; x += 0.62) caja(x, -0.145, (z0 + z1) / 2, 0.11, 0.05, alta, '#3a2a20');
      }
    }
    if (f.soportal) { // hueco oscuro del soportal y sus columnas de piedra
      plano(L / 2, -0.13, (baja - 0.35) / 2, L - 0.2, baja - 0.35, mat('#4a4038'));
      caja(L / 2, -0.55, baja - 0.22, L, 0.95, 0.24, '#4a3526');
      for (const u of f.soportal) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, baja - 0.34, 10), mat('#b3a68f'));
        col.rotation.x = Math.PI / 2; col.position.set(Math.max(0.18, Math.min(L - 0.18, u * L)), -0.9, (baja - 0.34) / 2); casa.add(col);
      }
    }
    const fy = f.soportal ? -0.14 : -0.13;
    if (f.basa) plano(L / 2, -0.125, (baja - 2.3) / 2, L, baja + 1.7, mat(f.basa)); // planta baja de otra piedra
    for (const [u, w, alto] of f.arcos || []) { // arcos de descarga de piedra, cegados, sobre los huecos de abajo
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI * (0.12 + 0.76 * k / 12), r = w / 2;
        const d = caja(u * L + Math.cos(a) * r, -0.15, alto - r * 0.6 + Math.sin(a) * r * 0.6, w * 0.085, 0.06, 0.34, f.basa || recerco);
        d.rotation.y = -Math.atan2(Math.cos(a) * 0.6, -Math.sin(a)) - Math.PI;
      }
    }
    for (const [u, w, z, color] of f.toldos || []) { const lona = caja(u * L, -0.5, z, w, 0.85, 0.06, color); lona.rotation.x = 0.38; caja(u * L, -0.9, z - 0.27, w, 0.05, 0.22, color); }

    f.plantas.forEach((p, i) => {
      const z = i ? baja + (i - 1) * alta : 0, libre = i ? alta : baja;
      if (i && z + libre * 0.8 > T + 0.2) return; // esa planta ya no cabe en este tramo
      for (const [tipo, u, ancho, color] of p.h) {
        const x = u * L, w = Math.min(ancho, L * 0.8);
        if (tipo === 'ap') { // puerta en arco de piedra
          const alto = Math.min(libre * 0.82, 2.9), r = w / 2;
          for (const [m2, c, y] of [[0.22, recerco, -0.15], [0, color, -0.18]]) {
            const R = r + m2, sh = new THREE.Shape();
            sh.moveTo(-R, 0); sh.lineTo(R, 0); sh.lineTo(R, alto - r); sh.absellipse(0, alto - r, R, R, 0, Math.PI); sh.lineTo(-R, 0);
            const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), mat(c)); m.rotation.x = Math.PI / 2; m.position.set(x, y, 0); casa.add(m);
          }
          caja(x, -0.2, (alto - r) / 2, 0.05, 0.02, alto - r, tono(color, 0.55));
          continue;
        }
        if (tipo === 'a') { // arco de soportal
          const alto = libre * 0.8, r = w / 2, s = new THREE.Shape();
          s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, alto - r * 0.8); s.absellipse(0, alto - r * 0.8, r, r * 0.8, 0, Math.PI); s.lineTo(-r, 0);
          for (const [esc, c, y] of [[1.22, recerco, -0.15], [1, color, -0.17]]) {
            const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), mat(c)); m.rotation.x = Math.PI / 2; m.scale.set(esc, c === color ? 1 : 1.07, 1); m.position.set(x, y, 0); casa.add(m);
          }
          continue;
        }
        if (tipo === 'per') { // cierre metálico enrollable
          const alto = Math.min(libre * 0.66, 3.2);
          caja(x, fy, alto / 2, w + 0.14, 0.08, alto + 0.1, '#3f2e28'); caja(x, fy - 0.03, alto / 2, w, 0.08, alto, color);
          for (let zz = 0.12; zz < alto; zz += 0.16) caja(x, fy - 0.075, zz, w, 0.02, 0.025, tono(color, 0.8));
          continue;
        }
        const ventana = tipo === 'v' || tipo === 'r';
        const alto = ventana ? Math.min(libre * (tipo === 'r' ? 0.55 : 0.46), w * 1.25) : Math.min(libre * (i ? 0.72 : 0.7), 2.7);
        const zi = ventana ? z + libre * (i ? 0.3 : 0.32) : z + (i ? 0.12 : tipo === 'e' ? 0.45 : 0);
        caja(x, fy, zi + (alto + 0.16) / 2, w + 0.3, 0.08, alto + 0.16, recerco);
        caja(x, fy - 0.03, zi + alto / 2, w, 0.08, alto, color);
        if (tipo === 'p') { // tablazón y junta central
          caja(x, fy - 0.075, zi + alto / 2, 0.05, 0.02, alto, tono(color, 0.55));
          for (const k of [0.3, 0.62]) caja(x, fy - 0.075, zi + alto * k, w, 0.02, 0.05, tono(color, 0.7));
        } else { // hojas con cristal o persiana
          for (const lado of [-1, 1]) caja(x + lado * w * 0.24, fy - 0.075, zi + alto * 0.55, w * 0.34, 0.02, alto * 0.78, '#3d4a52');
          for (const k of [0.33, 0.55, 0.77]) caja(x, fy - 0.09, zi + alto * k, w * 0.9, 0.02, 0.04, color);
          if (ventana) caja(x, fy - 0.04, zi - 0.06, w + 0.34, 0.2, 0.1, recerco);
          if (tipo === 'r') {
            for (let px = -w / 2; px <= w / 2 + 0.01; px += w / 6) caja(x + px, fy - 0.2, zi + alto / 2, 0.03, 0.03, alto + 0.08, '#232325');
            for (const k of [0, 0.5, 1]) caja(x, fy - 0.2, zi + alto * k, w + 0.04, 0.03, 0.03, '#232325');
          }
        }
      }
      // balcones: losa y barandilla de hierro
      const vuelos = [];
      if (p.corrido) vuelos.push([p.corrido[0] * L, p.corrido[1] * L]);
      else if (i) for (const [tipo, u, ancho] of p.h) if (tipo === 'b') vuelos.push([u * L - ancho / 2 - 0.3, u * L + ancho / 2 + 0.3]);
      for (const [a, b] of i ? vuelos : []) {
        const x = (a + b) / 2, w = b - a, v = 0.55, hierro = '#232325';
        caja(x, -v / 2 - 0.1, z + 0.06, w, v, 0.13, tono(f.color, 0.86));
        caja(x, -v - 0.08, z + 1.08, w, 0.05, 0.06, hierro);
        caja(x, -v - 0.08, z + 0.24, w, 0.03, 0.03, hierro);
        for (let px = a + 0.03; px <= b; px += 0.14) caja(px, -v - 0.08, z + 0.6, 0.025, 0.025, 0.96, hierro);
        for (const px of [a, b]) { caja(px, -v / 2 - 0.1, z + 1.08, 0.05, v, 0.05, hierro); caja(px, -v - 0.08, z + 0.6, 0.06, 0.06, 1.0, hierro); }
        for (let px = a + 0.3; px < b; px += 1.6) caja(px, -0.28, z - 0.09, 0.14, 0.34, 0.2, tono(f.color, 0.72));
      }
      for (const r of [p.rotulo, p.rotulo2]) {
        if (!r) continue;
        const [texto, u, fondo, tinta] = r;
        if (texto === 'LOGO') { const lw = Math.min(3.2, L * 0.85); plano(u * L, p.corrido || p.h.some((q) => q[0] === 'b') ? -0.76 : -0.24, z + 0.68, lw, lw / 3.2, cartelLogo()); continue; }
        const w = Math.min(Math.max(1.3, texto.length * 0.2), L * 0.92), h = 0.42;
        const cartel = lienzo(Math.round(w * 110), Math.round(h * 110), (g, cw, ch) => {
          g.fillStyle = fondo; g.fillRect(0, 0, cw, ch); g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 ' + ch * 0.6 + 'px Georgia, serif'; g.fillText(texto, cw / 2, ch / 2, cw * 0.92);
        });
        plano(Math.max(w / 2, Math.min(L - w / 2, u * L)), i ? -0.75 : -0.22, i ? z + 0.62 : z + libre - 0.3, w, h, cartel);
      }
    });
    if (f.zocalo) caja(L / 2, -0.135, 0.3, L, 0.03, 1.4, f.zocalo);
    if (f.esquinas) for (let z = 0.2, k = 0; z < T - 0.3; z += 0.45, k++) {
      const a = k % 2 ? 0.42 : 0.62;
      caja(a / 2, -0.15, z, a, 0.06, 0.4, f.esquinas); caja(L - a / 2, -0.15, z, a, 0.06, 0.4, f.esquinas);
    }
    if (f.vuelo && T > H - 0.6) { // cuerpo volado sobre vigas de madera
      caja(L / 2, -0.35, (baja + H) / 2 - 0.1, L, 0.45, H - baja, f.color);
      for (let x = 0.3; x < L; x += 0.9) caja(x, -0.42, baja - 0.14, 0.18, 0.65, 0.2, '#4a3526');
      for (const [tipo, u, ancho, color] of f.plantas.slice(1).flatMap((p, i) => p.h.map((q) => [i, q[1], q[2], q[3]]))) caja(u * L, -0.6, baja + tipo * alta + alta * 0.5, ancho, 0.06, alta * 0.4, color);
    }
    if (f.toldo) {
      const [a, b, color, texto] = f.toldo, w = (b - a) * L, x = (a + b) / 2 * L;
      const lona = caja(x, -0.7, baja - 0.3, w, 1.25, 0.06, color); lona.rotation.x = 0.32;
      if (texto) plano(x, -1.32, baja - 0.66, w, 0.36, lienzo(Math.round(w * 90), 32, (g, cw, ch) => {
        g.fillStyle = color; g.fillRect(0, 0, cw, ch); g.fillStyle = '#3a2a20'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 22px Georgia, serif'; g.fillText(texto, cw / 2, ch / 2, cw * 0.95);
      }));
    }
    if (f.banderas !== undefined) ['#7b2035', '#c8a02c', '#b3202a'].forEach((c, k) => {
      const x = f.banderas * L + (k - 1) * 0.55, z = baja + alta * 0.75;
      caja(x, -0.85, z, 0.04, 0.9, 0.04, '#777'); caja(x, -1.25, z - 0.45, 0.04, 0.34, 0.9, c);
    });
    if (f.cornisa) { caja(L / 2, -0.25, T - 0.12, L + 0.1, 0.34, 0.2, recerco); caja(L / 2, -0.18, baja - 0.04, L, 0.14, 0.1, recerco); }
    if (f.escudo && baja + f.escudo[0] * alta <= T + 0.3) {
      const [planta, u] = f.escudo, z = baja + (planta - 1) * alta + alta * 0.5;
      caja(u * L, -0.17, z, 1.0, 0.12, 1.1, tono(f.color, 0.8)); caja(u * L, -0.24, z, 0.55, 0.1, 0.72, tono(f.color, 1.08));
      for (const lado of [-1, 1]) caja(u * L + lado * 0.72, -0.18, z - 0.1, 0.3, 0.1, 0.7, tono(f.color, 0.82));
    }
    if (f.reloj && T > H - 0.6) {
      const cara = lienzo(128, 128, (g) => {
        g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 6; g.stroke();
        for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillStyle = '#222'; g.fillRect(64 + Math.cos(a) * 46 - 3, 64 + Math.sin(a) * 46 - 3, 6, 6); }
        g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 64); g.lineTo(92, 74); g.stroke();
      });
      caja(f.reloj * L, -0.14, H + 0.75, 1.7, 0.2, 1.6, f.color);
      plano(f.reloj * L, -0.26, H + 0.75, 1.15, 1.15, cara);
      cara.transparent = true;
    }
  }

  // todo se funde en una malla por material: miles de piezas sueltas irían a tirones
  // (lo de color liso, por barrios de 120 m: así no se dibuja lo que queda fuera de la pantalla)
  function fundir() {
    for (const m of [...grupo.children]) { m.geometry.dispose(); grupo.remove(m); }
    const cubos = new Map(), v = new THREE.Vector3();
    for (const c of casas) {
      c.casa.updateMatrixWorld(true); const barrio = Math.floor(c.casa.position.x / 120) + ',' + Math.floor(c.casa.position.y / 120);
      for (const m of c.casa.children) {
        const clave = m.material.map ? m.material : barrio; let b = cubos.get(clave); if (!b) cubos.set(clave, (b = { n: 0, ms: [] }));
        b.ms.push(m); b.n += (m.geometry.index || m.geometry.attributes.position).count;
      }
    }
    for (const [clave, b] of cubos) {
      const conColor = typeof clave === 'string', p = new Float32Array(b.n * 3), x = conColor ? new Uint16Array(b.n * 4) : new Float32Array(b.n * 2); let i = 0;
      for (const m of b.ms) {
        const I = m.geometry.index, P = m.geometry.attributes.position, U = m.geometry.attributes.uv, n = (I || P).count, q = m.material.color;
        for (let j = 0; j < n; j++, i++) {
          const o = I ? I.getX(j) : j; v.fromBufferAttribute(P, o).applyMatrix4(m.matrixWorld); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
          if (conColor) { x[i * 4] = q.r * 65535; x[i * 4 + 1] = q.g * 65535; x[i * 4 + 2] = q.b * 65535; x[i * 4 + 3] = 65535; } else { x[i * 2] = U.getX(o); x[i * 2 + 1] = U.getY(o); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      if (conColor) g.setAttribute('color', new THREE.BufferAttribute(x, 4, true)); else g.setAttribute('uv', new THREE.BufferAttribute(x, 2));
      g.computeBoundingSphere(); grupo.add(new THREE.Mesh(g, conColor ? liso : clave));
    }
  }

  // la parte de la fachada que cae en el tramo [x0,x1]: huecos y adornos en su sitio, medidos ahora sobre el tramo
  function parte(f, L, x0, x1) {
    const w = x1 - x0, dentro = (u) => u * L >= x0 && u * L < x1, r = (u) => (u * L - x0) / w;
    const rango = (a, b) => { const p = Math.max(x0, a * L), q = Math.min(x1, b * L); return q - p > 0.6 ? [(p - x0) / w, (q - x0) / w] : null; };
    const soportal = f.soportal && f.soportal.filter(dentro).map(r), toldo = f.toldo && rango(f.toldo[0], f.toldo[1]);
    return {
      ...f,
      plantas: f.plantas.map((p) => ({
        h: p.h.filter((q) => dentro(q[1])).map(([t, u, an, c]) => [t, Math.max(an / 2 + 0.15, Math.min(w - an / 2 - 0.15, u * L - x0)) / w, Math.min(an, w - 0.4), c]),
        corrido: p.corrido && rango(p.corrido[0], p.corrido[1]) || undefined,
        rotulo: p.rotulo && dentro(p.rotulo[1]) ? [p.rotulo[0], r(p.rotulo[1]), p.rotulo[2], p.rotulo[3]] : undefined,
        rotulo2: p.rotulo2 && dentro(p.rotulo2[1]) ? [p.rotulo2[0], r(p.rotulo2[1]), p.rotulo2[2], p.rotulo2[3]] : undefined,
      })),
      soportal: soportal && soportal.length ? soportal : undefined,
      toldo: toldo ? [...toldo, f.toldo[2], f.toldo[3]] : undefined,
      toldos: f.toldos && f.toldos.filter((q) => dentro(q[0])).map((q) => [r(q[0]), ...q.slice(1)]),
      arcos: f.arcos && f.arcos.filter((q) => dentro(q[0])).map((q) => [r(q[0]), ...q.slice(1)]),
      escudo: f.escudo && dentro(f.escudo[1]) ? [f.escudo[0], r(f.escudo[1])] : undefined,
      reloj: f.reloj && dentro(f.reloj) ? r(f.reloj) : undefined,
      banderas: f.banderas !== undefined && dentro(f.banderas) ? r(f.banderas) : undefined,
    };
  }
  // repasa las casas por turnos de unos milisegundos: recalcular las 612 de golpe congelaba el mapa
  let turno = 0, sucio = false;
  function asentar(suelo, ms = 1e9) {
    const limite = performance.now() + ms;
    while (turno < casas.length && performance.now() < limite) {
      const c = casas[turno++], z = suelo(c.medio), zr = suelo(c.f.ref);
      if (c.tramos && Math.abs(z - c.z) < 1 && Math.abs(zr - c.zr) < 1) continue; // nada ha cambiado aquí
      c.z = z; c.zr = zr;
      const H = Math.round((zr + c.f.H - z) * 10) / 10;
      const entera = [{ x0: 0, x1: c.L, d: 0, tope: H }];
      const tramos = c.f.especial || c.f.galeria ? entera : recorte(c, reales.get(c.f.rc) || [], suelo) || entera;
      const corte = tramos.map((t) => [t.x0, t.x1, t.d, t.tope].map((v) => v.toFixed(1)).join()).join(';');
      if (H > 1.8 && corte !== c.corte) { // corrales y ruinas bajas también se pintan
        c.H = H; c.corte = corte; c.tramos = tramos;
        const todo = [];
        for (const t of tramos) {
          const T = Math.min(H, t.tope), w = t.x1 - t.x0, entera = w > c.L - 0.05;
          if (T < 1.7) continue;
          const g = new THREE.Group();
          if (c.f.especial === 'tienda') tienda(g, c.f, H, w);
          else if (c.f.especial === 'tablon') tablon(g, c.f, H, w);
          else if (c.f.especial === 'concejo') concejo(g, c.f, H, w);
          else if (c.f.especial === 'panaderia') panaderia(g, c.f, H, w);
          else if (c.f.especial === 'fueros') fueros(g, c.f, H, w);
          else if (c.f.especial) ayuntamiento(g, c.f, H, w);
          else { pinta(g, entera ? c.f : parte(c.f, c.L, t.x0, t.x1), H, w, T); if (c.f.galeria) galeria(g, H, w); }
          for (const m of g.children) { m.position.x += t.x0; m.position.y -= t.d; todo.push(m); }
        }
        c.casa.clear(); if (todo.length) c.casa.add(...todo);
        sucio = true;
      }
      if (Math.abs(c.casa.position.z - z) > 0.05) { c.casa.position.z = z; sucio = true; }
    }
    if (turno < casas.length) return { fin: false, cambia: false };
    const cambia = sucio; turno = 0; sucio = false;
    if (cambia) fundir(); // solo al acabar la vuelta, una vez
    return { fin: true, cambia };
  }
  return { grupo, asentar, casas };
}
