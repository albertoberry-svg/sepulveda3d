// Oficios para dibujar casas a mano con detalle: huecos de verdad con jambas, carpintería, forja, revocos pintados en lienzo,
// rótulos, canalones, faroles… Lo usan trigo.js y fueros.js, encima de taller.js. Las z son cotas del mapa.
import * as THREE from './vendor/three.module.js';
import { crearTaller } from './taller.js?v=2';
import { Q, suelta, fusiona } from './economia.js?v=1';

export function crearOficio(grupo, aLocal, teja, LL) {
  const T = crearTaller(grupo, aLocal, teja, LL, [1, 0], [0, 1]);
  let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647), entre = (a, b) => a + (b - a) * azar();
  const { grados, lam, mamposteria, pano, muro, faldon, malla } = T;

  // ---- materiales ----
  const colores = new Map(), c = (color) => { let m = colores.get(color); if (!m) colores.set(color, (m = lam({ color }))); return m; };
  const hierro = c('#2b2826'), plomo = c('#7d8286'), cobre = c('#6b4436'), cable = c('#2a2725'), vidrio = c('#3f4a4e'), reflejo = c('#7f8d90'), visillo = c('#cfcabb'), negro = c('#1f1a17'),
    roble = c('#8a4f26'), robleO = c('#6d3b1c'), nogal = c('#3d271b'), nogal2 = c('#4c3224'), granate = c('#56291f'), granate2 = c('#6a3529'), grisaz = c('#8d9793'), pino = c('#8b4a26'), vieja = c('#54301d'),
    rosada = c('#dcb088'), rosada2 = c('#cf9f78'), rosada3 = c('#e6c09b'), sill = [c('#c9996a'), c('#b98558'), c('#d8b083'), c('#c08f66')], musgo = c('#8f8468'), losa = c('#b49a86'), losa2 = c('#a68b78'), pretil = c('#a99579'),
    revocoL = c('#cbb28b'), cemento = c('#a39480'), barro = c('#c0714a'), barroO = c('#a4573a'), boj = c('#3f5a2b'), boj2 = c('#54733a'), tejaB = [c('#b98a68'), c('#a57254'), c('#c79a78')], viga = c('#4b3425'), gris = c('#b9b4a8'), blanco = c('#ece6da'),
    amarillo = c('#e8b21c'), amarillo2 = c('#c9940f'), rojo = c('#b3202a'), gualda = c('#eebb22'), morado = c('#6e2f63'), claro = c('#e9e4ea'), carmesi = c('#a51c33'), luz = c('#efe3bd'), flor = c('#e2a21d'), chapa = c('#c9c4b6');
  const ripio = lam({ map: mamposteria() });

  // ---- lienzos pintados: g en metros, con el origen abajo a la izquierda ----
  let lienzos = [];
  const limpia = () => { for (const m of grupo.children.splice(0)) m.geometry.dispose(); for (const m of lienzos) { m.map.dispose(); m.dispose(); } lienzos = []; semilla = 7; };
  const mezcla = (hex, k) => { const n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join() + ')'; };
  function lienzo(L, H, pinta, ppm = 90, extra = {}) {
    const cv = document.createElement('canvas'), k = Math.min(ppm * Q.k, 1800 / L); cv.width = Math.max(4, Math.round(L * k)); cv.height = Math.max(4, Math.round(H * k));
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, -k, 0, cv.height); const guarda = semilla; semilla = 7919 + lienzos.length * 104729; pinta(g, L, H, cv, k); semilla = guarda; // el dibujo no altera el azar de las piezas: de lejos y de cerca salen iguales
    const t = suelta(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = lam({ map: t, ...extra }); lienzos.push(m); return m;
  }
  // mancha de bordes difuminados del color que tenga puesto el lienzo
  const nubes = new Map();
  function nube(g, x, y, rx, ry) {
    let s = nubes.get(g.fillStyle); if (!s) { s = document.createElement('canvas'); s.width = s.height = 32; const q = s.getContext('2d'), d = q.createRadialGradient(16, 16, 0, 16, 16, 16), n = (g.fillStyle.match(/^#/) ? [1, 3, 5].map((i) => parseInt(g.fillStyle.slice(i, i + 2), 16)) : g.fillStyle.match(/[\d.]+/g).map(Number)), al = n[3] ?? 1, c = n.slice(0, 3).join(); d.addColorStop(0, `rgba(${c},${al})`); d.addColorStop(0.45, `rgba(${c},${al * 0.75})`); d.addColorStop(1, `rgba(${c},0)`); q.fillStyle = d; q.fillRect(0, 0, 32, 32); nubes.set(g.fillStyle, s); }
    g.drawImage(s, x - rx * 1.25, y - ry * 1.25, rx * 2.5, ry * 2.5);
  }
  function revoca(g, L, H, base, { fuerza = 1, grietas = 0, lluvia = 1 } = {}) {
    g.fillStyle = base; g.fillRect(0, 0, L, H);
    for (let i = 0; i < L * H * 7 * Math.max(0.3, Q.manchas); i++) { g.fillStyle = azar() < 0.5 ? 'rgba(255,240,212,1)' : 'rgba(112,74,40,1)'; g.globalAlpha = 0.12 * fuerza * azar(); nube(g, azar() * L, azar() * H, entre(0.15, 1.1), entre(0.12, 0.6)); } g.globalAlpha = 1;
    for (let i = 0; i < L * H * 55 * Q.manchas; i++) { g.fillStyle = azar() < 0.5 ? 'rgba(255,245,225,.16)' : 'rgba(95,62,35,.15)'; const r = entre(0.008, 0.03); g.fillRect(azar() * L, azar() * H, r, r); }
    for (let i = 0; i < L * 3 * lluvia; i++) { const x = azar() * L, l = entre(0.4, 2); const d = g.createLinearGradient(0, H, 0, H - l); d.addColorStop(0, 'rgba(95,68,45,.2)'); d.addColorStop(1, 'rgba(95,68,45,0)'); g.fillStyle = d; g.fillRect(x, H - l, entre(0.04, 0.25), l); }
    for (let i = 0; i < grietas; i++) grieta(g, azar() * L, H * entre(0.4, 1), entre(1, 3));
  }
  function grieta(g, x, y, largo) { g.strokeStyle = 'rgba(70,45,28,.55)'; g.lineWidth = 0.018; g.beginPath(); g.moveTo(x, y); for (let l = 0; l < largo; l += 0.18) { x += entre(-0.09, 0.09); y -= 0.18; g.lineTo(x, y); } g.stroke(); }
  function desconchon(g, x, y, rx, ry, color) { g.fillStyle = color; g.beginPath(); for (let a = 0; a < 6.28; a += 0.35) { const r = entre(0.7, 1.1); g.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(80,52,30,.35)'; g.lineWidth = 0.02; g.stroke(); }
  // rótulo suelto; pinta(g, ancho, alto) en píxeles, con el origen arriba
  function rotulo(w, s, z, an, al, f, pinta, transp = false) {
    const cv = document.createElement('canvas'); const W = Math.round(Math.max(Q.min, Math.min(Q.max, an * Q.rot))), k = W / 512, alto = Math.round(512 * al / an), g = cv.getContext('2d'); cv.width = W; cv.height = Math.max(4, Math.round(alto * k)); g.scale(k, k); { const guarda = semilla; pinta(g, 512, alto); semilla = guarda; }
    const t = suelta(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = lam({ map: t, ...(transp ? { transparent: true, alphaTest: 0.35 } : {}) }); lienzos.push(m);
    cuadro(w, s - an / 2, s + an / 2, z, z + al, f, m);
  }
  const cuadro = (w, s0, s1, z0, z1, f, m) => { const q = [[s0, z0], [s1, z0], [s1, z1], [s0, z1]].map(([s, z]) => w.en(s, z, f)); malla(q, m, (p) => [[0, 0], [1, 0], [1, 1], [0, 1]][q.indexOf(p)]); };
  const letras = (g, texto, x, y, px, max, tinta, fuente = 'Georgia, serif', peso = 'bold') => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tinta; do { g.font = `${peso} ${px}px ${fuente}`; px -= 2; } while (px > 8 && g.measureText(texto).width > max); g.fillText(texto, x, y); };
  const placa = (w, s, z, an, al, lineas, fondo = '#efe9da', tinta = '#33415f') => rotulo(w, s, z, an, al, 0.05, (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.strokeStyle = '#a07f5c'; g.lineWidth = W * 0.05; g.strokeRect(0, 0, W, H); lineas.forEach((t, i) => letras(g, t, W / 2, H * (i + 0.65) / (lineas.length + 0.3), H / (lineas.length + 0.35), W * 0.84, tinta)); });

  // ---- piezas ----
  const forma = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  // pared con huecos de verdad; `cima` = perfil de arriba de derecha a izquierda; el lienzo cubre de z0 a z1
  function pared(w, z0, z1, mat, huecos = [], { cima, jamba = rosada, fondo = 0.24 } = {}) {
    const sh = forma([[0, z0], [w.L, z0], ...(cima || [[w.L, z1], [0, z1]])]);
    for (const h of huecos) { const [a, b, p, q] = [h.s - h.an / 2, h.s + h.an / 2, h.z, h.z + h.al]; sh.holes.push(new THREE.Path([[a, p], [a, q], [b, q], [b, p]].map((v) => new THREE.Vector2(...v)))); }
    const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, uv = [];
    for (let i = 0; i < P.count; i++) { const s = P.getX(i), z = P.getY(i); uv.push(s / w.L, (z - z0) / (z1 - z0)); P.setXYZ(i, ...T.P(...w.en(s, z, 0))); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); grupo.add(new THREE.Mesh(g, mat));
    for (const h of huecos) { // jambas, dintel y alféizar
      const [a, b, p, q] = [h.s - h.an / 2, h.s + h.an / 2, h.z, h.z + h.al];
      for (const [[s0, y0], [s1, y1]] of [[[a, p], [a, q]], [[a, q], [b, q]], [[b, q], [b, p]], [[b, p], [a, p]]]) malla([w.en(s0, y0, 0), w.en(s1, y1, 0), w.en(s1, y1, -fondo - 0.03), w.en(s0, y0, -fondo - 0.03)], h.jamba || jamba, () => [0, 0]);
    }
  }
  function tubo(a, b, r, mat, n = 6) { // cilindro entre dos puntos (x, y, z)
    const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d) || 1, e = d.map((v) => v / L), k = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let u = x(e, k); const l = Math.hypot(...u); u = u.map((v) => v / l); const v = x(e, u);
    const en = (p, i, R) => p.map((q, j) => q + (u[j] * Math.cos(i / n * 6.2832) + v[j] * Math.sin(i / n * 6.2832)) * R), [r0, r1] = Array.isArray(r) ? r : [r, r];
    for (let i = 0; i < n; i++) malla([en(a, i, r0), en(a, i + 1, r0), en(b, i + 1, r1), en(b, i, r1)], mat, () => [0, 0]);
  }
  const hilo = (pts, r = 0.018, mat = cable) => pts.slice(1).forEach((p, i) => tubo(pts[i], p, r, mat, 3));
  const disco = (x, y, z, r, mat, n = 14) => malla(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r, z]), mat, () => [0, 0]);
  const bola = (x, y, z, r, mat, rz = r) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + 0.1 * Math.sin(P.getX(i) * 9 + P.getY(i) * 7 + P.getZ(i) * 5); P.setXYZ(i, ...T.P(x + P.getX(i) * r * k, y + P.getY(i) * r * k, z + P.getZ(i) * rz * k)); } g.computeVertexNormals(); grupo.add(new THREE.Mesh(g, mat)); };
  const cerco = (w, h, m, mat, f = 0.05, sube = 0, base = true) => { const a = h.s - h.an / 2, b = h.s + h.an / 2, p = h.z, q = h.z + h.al; w.rect(a - m, a, p, q + m + sube, mat, f, f); w.rect(b, b + m, p, q + m + sube, mat, f, f); w.rect(a, b, q, q + m + sube, mat, f, f); if (base) w.rect(a - m, b + m, p - 0.12, p, mat, f + 0.03, f + 0.03); };
  // ventana o balconera de dos hojas, hundida en el muro
  function carpinteria(w, h, mad, { filas = 3, tabla = 0, f = -0.2, cortina = 0, hojas = 2 } = {}) {
    const a = h.s - h.an / 2, b = h.s + h.an / 2, p = h.z, q = h.z + h.al, t = p + h.al * tabla;
    w.rect(a, b, p, q, vidrio, f - 0.02); if (cortina) w.rect(a + 0.05, b - 0.05, t, t + (q - t) * cortina, visillo, f - 0.01);
    malla([w.en(a + h.an * 0.12, t + 0.05, f - 0.012), w.en(a + h.an * 0.3, t + 0.05, f - 0.012), w.en(a + h.an * 0.46, q - 0.1, f - 0.012), w.en(a + h.an * 0.28, q - 0.1, f - 0.012)], reflejo, () => [0, 0]);
    const an = h.an / hojas;
    for (let i = 0; i < hojas; i++) {
      const s0 = a + an * i, s1 = s0 + an; for (const [u, v] of [[s0, s0 + 0.075], [s1 - 0.075, s1]]) w.rect(u, v, p, q, mad, f + 0.03, 0.05);
      w.rect(s0, s1, q - 0.09, q, mad, f + 0.03, 0.05); w.rect(s0, s1, p, p + 0.1, mad, f + 0.03, 0.05);
      for (let k = 1; k < filas; k++) { const y = t + (q - t) * k / filas; w.rect(s0, s1, y - 0.022, y + 0.022, mad, f + 0.02, 0.04); }
      if (tabla) { w.rect(s0, s1, p, t, mad, f + 0.01, 0.03); w.rect(s0 + 0.13, s1 - 0.13, p + 0.17, t - 0.1, robleO === mad ? roble : mad, f + 0.035, 0.03); w.rect(s0, s1, t - 0.045, t + 0.045, mad, f + 0.04, 0.05); }
    }
  }
  function reja(w, s, z, an, al, { f = -0.05, paso = 0.12, trav = [0.22, 0.62, 0.86] } = {}) {
    const n = Math.round(an / paso); for (let i = 0; i <= n; i++) { const x = s - an / 2 + an * i / n; w.rect(x - 0.011, x + 0.011, z, z + al, hierro, f, 0.022); }
    for (const k of trav) w.rect(s - an / 2 - 0.05, s + an / 2 + 0.05, z + al * k - 0.014, z + al * k + 0.014, hierro, f + 0.01, 0.03);
  }
  // aro de la cenefa
  const aro = (w, s, z, r, f) => { const o = new THREE.Shape(); o.absarc(s, z, r, 0, Math.PI * 2); const i = new THREE.Path(); i.absarc(s, z, r * 0.72, 0, Math.PI * 2); o.holes.push(i); w.forma(o, hierro, f); };
  function baranda(w, s0, s1, z, vuelo, { al = 1, cenefa = true, bola: bolas = false, lados = true } = {}) {
    const L = s1 - s0, n = Math.round(L / 0.125), base = cenefa ? 0.24 : 0.05;
    for (const [y, g] of [[al - 0.035, 0.035], [base, 0.022], [0.03, 0.025]]) w.rect(s0, s1, z + y, z + y + g, hierro, vuelo, 0.035);
    for (let i = 0; i <= n; i++) { const x = s0 + L * i / n; w.rect(x - 0.01, x + 0.01, z + (cenefa ? base : 0), z + al, hierro, vuelo, 0.02); if (bolas) for (const k of [0.42, 0.74]) w.rect(x - 0.022, x + 0.022, z + al * k, z + al * k + 0.06, hierro, vuelo + 0.012, 0.044); }
    if (cenefa) for (let s = s0 + 0.12; s < s1 - 0.06; s += 0.2) { aro(w, s, z + 0.135, 0.09, vuelo + 0.003); }
    if (vuelo > 0.2 && lados) for (const x of [s0, s1]) {
      for (const [y, g] of [[al - 0.035, 0.035], [base, 0.022], [0.03, 0.025]]) w.rect(x - 0.015, x + 0.015, z + y, z + y + g, hierro, vuelo, vuelo);
      for (let v = 0.12; v < vuelo - 0.04; v += 0.13) w.rect(x - 0.01, x + 0.01, z, z + al, hierro, v, 0.02);
      w.rect(x - 0.022, x + 0.022, z, z + al + 0.05, hierro, vuelo, 0.044);
    }
  }
  const repisa = (w, s0, s1, z, vuelo, mat = rosada2) => { w.rect(s0 - 0.08, s1 + 0.08, z - 0.12, z, mat, vuelo + 0.06, vuelo + 0.06); w.rect(s0, s1, z - 0.2, z - 0.12, mat, vuelo * 0.82, vuelo * 0.82); w.rect(s0 + 0.08, s1 - 0.08, z - 0.28, z - 0.2, mat, vuelo * 0.55, vuelo * 0.55); };
  // sillares de esquina, a soga y tizón
  function esquina(w, s, dir, z0, z1, { corto = 0.42, largo = 0.72, mats = sill, f = 0.035 } = {}) { let i = 0; for (let z = z0; z < z1 - 0.05; i++) { const h = Math.min(entre(0.36, 0.52), z1 - z), l = (i % 2 ? corto : largo) * entre(0.88, 1.1); w.rect(Math.min(s, s + dir * l), Math.max(s, s + dir * l), z + 0.012, z + h - 0.012, mats[Math.floor(azar() * mats.length)], f * entre(0.7, 1.2), f); z += h; } }
  function canalon(w, z, f, s0 = -0.05, s1 = w.L + 0.05, mat = plomo) { tubo(w.en(s0, z, f), w.en(s1, z, f), 0.075, mat, 7); for (let s = s0 + 0.4; s < s1; s += 0.95) w.rect(s - 0.012, s + 0.012, z - 0.09, z + 0.09, hierro, f + 0.085, 0.17); }
  function bajante(w, s, z0, z1, f0, mat = plomo) { tubo(w.en(s, z1, f0), w.en(s, z1 - 0.38, 0.1), 0.05, mat); tubo(w.en(s, z1 - 0.38, 0.1), w.en(s, z0 + 1.9, 0.1), 0.05, mat); tubo(w.en(s, z0 + 1.95, 0.1), w.en(s, z0, 0.1), 0.06, cobre); }
  const bocas = (w, z, f = 0.34) => { for (let s = 0.1, i = 0; s < w.L; s += 0.21, i++) tubo(w.en(s, z + 0.03, 0), w.en(s, z - 0.03, f + (i % 3) * 0.012), 0.092, tejaB[i % 3], 5); };
  function farol(w, s, z) { // farol fernandino en su palomilla
    const e = (f, y, ds = 0) => w.en(s + ds, z + y, f); w.rect(s - 0.04, s + 0.04, z - 0.5, z + 0.1, hierro, 0.05, 0.05); hilo([e(0.03, 0), e(0.3, 0.02), e(0.62, 0.1)], 0.022, hierro); hilo([e(0.03, -0.42), e(0.16, -0.36), e(0.27, -0.2), e(0.4, -0.12), e(0.5, 0.05)], 0.02, hierro); aro(w, s, z - 0.12, 0.08, 0.2);
    const q = w.en(s, z, 0.62), cuad = (r0, y0, r1, y1, m) => tubo([q[0], q[1], z + y0], [q[0], q[1], z + y1], [r0, r1], m, 4); cuad(0.05, 0.08, 0.12, 0.16, hierro); cuad(0.12, 0.16, 0.2, 0.56, luz); cuad(0.25, 0.56, 0.09, 0.74, hierro); cuad(0.09, 0.74, 0.07, 0.8, hierro); cuad(0.1, 0.8, 0.01, 0.9, hierro);
    for (const k of [-1, 1]) for (const j of [0, 1]) hilo([[...w.en(s + (j ? k * 0.12 : 0), 0, 0.62 + (j ? 0 : k * 0.12)).slice(0, 2), z + 0.16], [...w.en(s + (j ? k * 0.205 : 0), 0, 0.62 + (j ? 0 : k * 0.205)).slice(0, 2), z + 0.56]], 0.012, hierro);
  }
  function maceta(x, y, z, r, h, mat, copa) { tubo([x, y, z], [x, y, z + h], [r * 0.72, r], mat, 14); tubo([x, y, z + h - 0.09], [x, y, z + h], [r * 1.08, r * 1.08], mat, 14); disco(x, y, z + h - 0.03, r, nogal); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * 0.55 * Math.sqrt(i / 9); bola(x + Math.cos(a) * d, y + Math.sin(a) * d, z + h + copa * entre(0.2, 0.62), copa * entre(0.3, 0.42), i % 2 ? boj : boj2); } }
  // puerta de cuarterones: filas de tableros por hoja
  function puerta(w, h, mat, mat2, { hojas = 2, filas = [0.3, 0.12, 0.38, 0.12], cols = 1, f = -0.17, clavos = false } = {}) {
    const a = h.s - h.an / 2, p = h.z, an = h.an / hojas; w.rect(a, a + h.an, p, p + h.al, mat, f, 0.05);
    for (let i = 0; i < hojas; i++) { const s0 = a + an * i, an2 = (an - 0.12) / cols; let y = p + 0.1; const tot = filas.reduce((t, v) => t + v, 0), util = h.al - 0.14; for (const k of filas) { const al = util * k / tot; for (let j = 0; j < cols; j++) { w.rect(s0 + 0.06 + an2 * j + 0.025, s0 + 0.06 + an2 * (j + 1) - 0.025, y + 0.025, y + al - 0.035, mat2, f + 0.03, 0.03); w.rect(s0 + 0.06 + an2 * j + 0.07, s0 + 0.06 + an2 * (j + 1) - 0.07, y + 0.07, y + al - 0.08, mat, f + 0.045, 0.02); } y += al; } if (i) w.rect(s0 - 0.03, s0 + 0.03, p, p + h.al, mat2, f + 0.05, 0.05); }
    if (clavos) for (let y = p + 0.3; y < p + h.al; y += 0.62) for (let s = a + 0.1; s < a + h.an - 0.05; s += 0.14) w.rect(s - 0.015, s + 0.015, y - 0.015, y + 0.015, hierro, f + 0.06, 0.02);
  }

  // solado: losas a una cota, con su canto; donde el terreno es más alto queda debajo y no se ve
  function solado(pts, z, hondo = 5, mat = losaTx) { malla(pts.map((p) => [...p, z]), mat, (p) => [p[0] / 4, p[1] / 4]); pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; muro(a, b, z - hondo, z, ripio); pano(a, b).rect(0, Math.hypot(b[0] - a[0], b[1] - a[1]), z - 0.16, z, losa, 0.03, 0.03); }); }
  const losaTx = (() => { // enlosado irregular de piedra rosada
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#7f6a5a'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512;) { const h = [58, 70, 46, 64, 52, 74, 62, 86][Math.round(y / 64) % 8]; for (let x = -azar() * 60; x < 512;) { const w = entre(60, 130); g.fillStyle = mezcla('#b89c86', entre(0.86, 1.12)); g.fillRect(x + 2, y + 2, w - 4, Math.min(h, 512 - y) - 4); x += w; } y += h; }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return lam({ map: t });
  })();

  function alero(w, E, f = 0.66) { w.rect(-0.05, w.L + 0.05, E - 0.1, E - 0.03, viga, f, f); for (let s = 0.25; s < w.L; s += 0.62) { w.rect(s - 0.06, s + 0.06, E - 0.27, E - 0.1, viga, f - 0.08, f - 0.08); } }

  // ---- fundido: todas las piezas de una casa con el mismo material, en una sola malla ----
  const funde = () => fusiona(grupo);

  const fondoHiedra = c('#27421a');
  // mampostería de piedra caliza: cantos irregulares sobre mortero, en hiladas flojas
  function mampuesto(g, L, H, { mortero = '#dabb94', tonos = ['#ecdcb8', '#e2caa0', '#d8bb8e', '#f3e8cf', '#cfae80'], tam = 0.2, dens = 0.8 } = {}) {
    revoca(g, L, H, mortero, { fuerza: 0.8, lluvia: 0.4 });
    for (let y = tam * 0.4, i = 0; y < H; y += tam * 0.86, i++) for (let x = (i % 2) * tam * 0.6; x < L;) {
      const w = tam * entre(0.7, 1.9), h = tam * entre(0.55, 0.95); if (azar() < dens) {
        const cx = x + w / 2, cy = y + entre(-0.25, 0.25) * tam, pts = []; for (let a = 0; a < 6.2; a += 0.9) { const k = entre(0.78, 1.05), ca = Math.cos(a), sa = Math.sin(a), m = Math.max(Math.abs(ca), Math.abs(sa)) ** 0.6; pts.push([cx + ca / m * w * 0.42 * k, cy + sa / m * h * 0.46 * k]); }
        const traza = (d) => { g.beginPath(); pts.forEach(([a, b], j) => (j ? g.lineTo(a + d, b - d) : g.moveTo(a + d, b - d))); g.closePath(); g.fill(); };
        g.fillStyle = 'rgba(98,66,40,.42)'; traza(0.014); g.fillStyle = tonos[Math.floor(azar() * tonos.length)]; traza(0);
      } x += w;
    }
  }
  // hiedra: un fondo oscuro recortado y miles de hojas sueltas encima. `zona` = contorno [s, z]; `libres` = huecos que no tapa
  const dentro = (p, z) => { let d = false; for (let i = 0, j = z.length - 1; i < z.length; j = i++) if ((z[i][1] > p[1]) !== (z[j][1] > p[1]) && p[0] < (z[j][0] - z[i][0]) * (p[1] - z[i][1]) / (z[j][1] - z[i][1]) + z[i][0]) d = !d; return d; };
  function hojas(n, donde, mats) { // donde() → [punto, dirección a lo largo, normal] o null
    const lotes = mats.map(() => []), guarda = semilla; n = Math.ceil(n * Q.hojas);
    for (let i = 0; i < n; i++) {
      const q = donde(); if (!q) continue; const [p, u, v] = q, t = entre(0.09, 0.17) * Q.hoja, a = entre(0, 6.28), ca = Math.cos(a) * t, sa = Math.sin(a) * t, vuelo = entre(-0.05, 0.13), cae = entre(-0.03, 0.06);
      const en = (x, y, f) => T.P(p[0] + u[0] * x + v[0] * f, p[1] + u[1] * x + v[1] * f, p[2] + y), A = en(ca, sa, 0), B = en(-sa * 0.8, ca * 0.8, vuelo), C = en(-ca, -sa, cae), D = en(sa * 0.8, -ca * 0.8, vuelo * 0.6);
      lotes[Math.floor(azar() * mats.length)].push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    semilla = guarda + 1;
    lotes.forEach((l, i) => { if (!l.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); grupo.add(new THREE.Mesh(g, mats[i])); });
  }
  const sentido = (w) => { const a = w.en(0, 0, 0), b = w.en(1, 0, 0), n = w.en(0, 0, 1); return [[b[0] - a[0], b[1] - a[1]], [n[0] - a[0], n[1] - a[1]]]; };
  function hiedra(w, zona, libres, mats, dens = 62) {
    const S = zona.map((p) => p[0]), Z = zona.map((p) => p[1]), [s0, s1, z0, z1] = [Math.min(...S), Math.max(...S), Math.min(...Z), Math.max(...Z)], [u, v] = sentido(w), sh = forma(zona);
    for (const h of libres) sh.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(h.s + a * (h.an / 2 + 0.16), h.z + h.al / 2 + b * (h.al / 2 + 0.16)))));
    w.forma(sh, fondoHiedra, 0.06);
    hojas(Math.round((s1 - s0) * (z1 - z0) * dens), () => { const s = entre(s0 - 0.15, s1 + 0.15), z = entre(z0 - 0.25, z1), k = [s + entre(-0.14, 0.14), z + entre(-0.14, 0.14)]; if (!dentro(k, zona) || libres.some((h) => Math.abs(s - h.s) < h.an / 2 + 0.1 && z > h.z - 0.1 && z < h.z + h.al + 0.12)) return null; return [w.en(s, z, entre(0.08, 0.24)), u, v]; }, mats);
  }
  // cerco de piedra ancha, de cuatro piezas
  const marco = (w, h, m = 0.3, mat = rosada, base = 0.34) => { const a = h.s - h.an / 2, b = h.s + h.an / 2, q = h.z + h.al; w.rect(a - m, a, h.z, q, mat, 0.04, 0.04); w.rect(b, b + m, h.z, q, mat, 0.04, 0.04); w.rect(a - m - 0.05, b + m + 0.05, q, q + m, mat === rosada ? rosada2 : mat, 0.045, 0.045); w.rect(a - m - 0.04, b + m + 0.04, h.z - base, h.z, mat === rosada ? rosada3 : mat, 0.045, 0.045); };

  return { T, mampuesto, hojas, sentido, hiedra, marco, fondoHiedra, hierro, plomo, cobre, cable, vidrio, reflejo, visillo, negro, roble, robleO, nogal, nogal2, granate, granate2, grisaz, pino, vieja, rosada, rosada2, rosada3, sill, musgo, losa, losa2, pretil, revocoL, cemento, barro, barroO, boj, boj2, tejaB, viga, gris, blanco, amarillo, amarillo2, rojo, gualda, morado, claro, carmesi, luz, flor, chapa, ripio, c, azar, entre, mezcla, lienzo, revoca, nube, grieta, desconchon, rotulo, cuadro, letras, placa, forma, pared, tubo, hilo, disco, bola, cerco, carpinteria, reja, aro, baranda, repisa, esquina, canalon, bajante, bocas, farol, maceta, puerta, solado, alero, limpia, funde, grados, lam, pano, muro, faldon, malla };
}
