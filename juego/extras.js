// Vallas, balizas, carteles de curva, publicidad del estudio y decoración del circuito.
import * as THREE from 'three';
import { pixText, textW } from './font.js?v=54';
import { lamb as lambE, REAL } from './estilo.js?v=54';
import { crearCartel } from './lamas.js?v=4';
import { crearNotas } from './notas.js?v=3';
import { crearSenales, crearHitos, crearBiondas, metalGalv, crearIndicadores } from './senales.js?v=18';

const RAD = { personas: 1.2, aparcados: 4, guardia: 5, vallas: 3.5, carteles: 5, senales: 3.5, chevrones: 3, paja: 3.5, neumaticos: 3 };
// imagen subida desde el editor -> textura 1024x384
export function texturaDeImagen(url, w = 1024, h = 384, contain = false) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g0 = c.getContext('2d'); g0.fillStyle = '#ffffff'; g0.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.espera = true; const im = new Image(); im.onload = () => { t.userData.espera = false; if (contain) { const k = Math.min(w * 0.96 / im.width, h * 0.96 / im.height), iw = im.width * k, ih = im.height * k; g0.imageSmoothingQuality = 'high'; g0.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); } else g0.drawImage(im, 0, 0, w, h); t.needsUpdate = true; }; im.src = url; return t; }
export function buildExtras({ scene, CIR, NC, ground, hash, SEG, CELL, ck, addSeg, user, PL, cine, alSentido }) {
  const galv = REAL ? metalGalv() : null, paneles = [], avisos = [], hitos = [];
  const OC = (user && user.ocultar) || {}, oc = (k, x, z) => (OC[k] || []).some(([a, b, r]) => Math.hypot(a - x, b - z) <= (r || RAD[k] || 3));
  const idx = (i) => ((i % NC) + NC) % NC, P = (i) => [CIR[idx(i) * 2], CIR[idx(i) * 2 + 1]];
  const hd = (a, b) => { const A = P(a), B = P(b); return Math.atan2(B[1] - A[1], B[0] - A[0]); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const AA = new Float32Array(NC); for (let i = 0; i < NC; i++) AA[i] = wrap(hd(i, i + 5) - hd(i - 5, i)); // giro en ±20 m (+ = derecha)
  const ls = (i) => (wrap(hd(i, i + 3) - hd(i - 3, i)) > 0 ? 1 : -1); // lado del giro con una ventana corta (en horquillas la ventana larga da signo erróneo)
  const tan = (i) => { const a = hd(i - 1, i + 1); return [Math.cos(a), Math.sin(a)]; };
  const dSeg = (x, z) => { // distancia al edificio/valla más cercano
    let best = 1e9; const i = Math.floor((x + 1200) / CELL), j = Math.floor((z + 1200) / CELL);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const [ax, az, bx, bz] of SEG.get(ck(a, b)) || []) {
      const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t));
    } return best;
  };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const board = (w, h, texture) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), cine ? new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.6 }) : new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, fog: true }));
  const lamb = (c) => lambE(c);
  const inst = (geo, mat, list, colors) => { // list: [x,y,z,rotY,sx,sy,sz]
    const im = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    list.forEach((o, k) => { q.setFromEuler(e.set(0, o[3], 0)); m.compose(new THREE.Vector3(o[0], o[1], o[2]), q, new THREE.Vector3(o[4] || 1, o[5] || 1, o[6] || 1)); im.setMatrixAt(k, m); if (colors) im.setColorAt(k, c.set(colors[k])); });
    scene.add(im); return im;
  };
  const yaw = (tx, tz) => -Math.atan2(tz, tx);
  const poste = (x, z, alto, ancho, mat, cima, giro = 0) => { const y0 = ground(x, z), h = cima - y0, p = new THREE.Mesh(new THREE.BoxGeometry(ancho, h, ancho * 0.8), mat); p.rotation.y = giro; p.position.set(x, y0 + h / 2, z); scene.add(p); };

  // ---- curvas: ápices cerrados (giro > ~52° en 40 m) y zonas curvas
  const apex = [];
  for (let i = 0; i < NC; i++) { const a = Math.abs(AA[i]); if (a > 0.9) { let mx = true; for (let k = -10; k <= 10; k++) if (Math.abs(AA[idx(i + k)]) > a) mx = false; if (mx) apex.push(i); } }

  // ---- notas de rally: curvas con giro > ~31° en 40 m, de la más próxima a la más lejana (para el panel de notas)
  const notes = [];
  for (let i = 0; i < NC; i++) { const a = Math.abs(AA[i]); if (a < 0.55) continue; let mx = true; for (let k = -8; k <= 8; k++) if (Math.abs(AA[idx(i + k)]) > a) mx = false; if (mx && (!notes.length || idx(i - notes[notes.length - 1].i) > 8)) notes.push({ i, dir: ls(i), ang: a, sev: a >= 2.0 ? 1 : a >= 1.6 ? 2 : a >= 1.25 ? 3 : a >= 0.95 ? 4 : a >= 0.75 ? 5 : 6 }); }
  // ---- vallas solidas en el exterior de las curvas (rojo/blanco), con su colision
  const fence = [], fcol = [], fencePts = [], conos = [], casco = (i) => cine && NC === 891 && i > 600 && i < 790; // en el casco antiguo, conos en vez de vallas
  for (let i = 0; i < NC; i += 2) {
    if (Math.abs(AA[i]) < 0.45) continue;
    const [x, z] = P(i), [tx, tz] = tan(i), s = ls(i); // giro a la derecha -> exterior a la izquierda
    const nx = s * tz, nz = -s * tx, fx = x + nx * 4.3, fz = z + nz * 4.3;
    if (PL.muro(i, -s) || !PL.admite(i, -s) || dSeg(fx, fz) < 2.6 || oc('vallas', fx, fz)) continue; // donde hay muro de piedra no hay valla
    if (24 / Math.max(Math.abs(wrap(hd(i, i + 3) - hd(i - 3, i))), 1e-3) < 12) continue; // horquillas cerradas: sin valla (llevan chevrones, paja y neumáticos)
    { let mn = 1e9; for (const [qx, qz] of [[fx, fz], [fx - tx * 3.8, fz - tz * 3.8], [fx + tx * 3.8, fz + tz * 3.8]]) for (let k = 0; k < NC; k++) mn = Math.min(mn, Math.hypot(CIR[k * 2] - qx, CIR[k * 2 + 1] - qz)); if (mn < 3.9) continue; } // la valla nunca invade la calzada
    fencePts.push({ x: fx, z: fz, tx, tz, ox: nx, oz: nz });
    if (casco(i)) { for (let q = -3; q <= 3; q += 2) conos.push([fx + tx * q, fz + tz * q]); fencePts[fencePts.length - 1].conos = true; continue; }
    fence.push([fx, ground(fx, fz) + 0.5, fz, yaw(tx, tz), 7.6, 0.9, 0.3]); fcol.push((i / 2) & 1 ? '#d8261c' : '#f4f4f4');
    addSeg([fx - tx * 3.8, fz - tz * 3.8, fx + tx * 3.8, fz + tz * 3.8]);
  }
  if (REAL) crearBiondas(scene, fencePts.filter((f) => !f.conos).map((f) => { const g1 = ground(f.x - f.tx * 3.8, f.z - f.tz * 3.8), g2 = ground(f.x + f.tx * 3.8, f.z + f.tz * 3.8), v = -f.tz * f.ox + f.tx * f.oz > 0; return [f.x, (g1 + g2) / 2 + 0.58, f.z, yaw(f.tx, f.tz) + (v ? Math.PI : 0), Math.atan2(g2 - g1, 7.6) * (v ? -1 : 1)]; }), galv);
  else if (fence.length) inst(new THREE.BoxGeometry(1, 1, 1), lamb(0xffffff), fence, fcol);

  // ---- balizas blancas con tapa roja a ambos lados cada 20 m
  const eje = (x, z) => { let m = 1e9; for (let k = 0; k < NC; k++) { const [ax, az] = P(k), [bx, bz] = P(k + 1), ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return m; }; // distancia a la calzada en todo el circuito: en las horquillas el otro tramo pasa al lado
  const post = [], cap = [];
  for (let i = 3; i < NC; i += 5) {
    const [x, z] = P(i), [tx, tz] = tan(i);
    for (const s of [1, -1]) {
      const px = x - s * tz * 4.7, pz = z + s * tx * 4.7; // s=1 derecha, s=-1 izquierda
      if (PL.muro(i, s) || dSeg(px, pz) < 2.2 || eje(px, pz) < 4.2) continue; const y = ground(px, pz);
      hitos.push([px, y, pz, Math.atan2(-tx, -tz)]); post.push([px, y + 0.55, pz, 0, 0.18, 1.1, 0.18]); cap.push([px, y + 1.0, pz, 0, 0.2, 0.28, 0.2]);
    }
  }
  if (REAL) crearHitos(scene, hitos); else inst(new THREE.BoxGeometry(1, 1, 1), lamb(0xf2f2f2), post); if (!REAL) inst(new THREE.BoxGeometry(1, 1, 1), lamb(0xd8261c), cap);

  // ---- chevrones amarillos en los ápices
  const chev = (dir) => tex(64, 32, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
    for (const o of [0, 14]) { g.beginPath(); const a = dir > 0 ? 18 + o : 46 - o, b = dir > 0 ? 34 + o : 30 - o; g.moveTo(a, 5); g.lineTo(b + (dir > 0 ? 4 : -4), 16); g.lineTo(a, 27); g.lineTo(a + (dir > 0 ? -8 : 8), 27); g.lineTo(b + (dir > 0 ? -4 : 4), 16); g.lineTo(a + (dir > 0 ? -8 : 8), 5); g.closePath(); g.fill(); } });
  const chevT = { 1: chev(1), '-1': chev(-1) };
  // ---- carteles de distancia a las curvas cerradas
  const curvaSign = (m, dir) => tex(96, 56, (g, w, h) => {
    g.fillStyle = '#c0261a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    pixText(g, 'CURVA', 7, 8, 2, '#fff'); // flecha de la dirección
    const ax = 76, ay = 14; g.beginPath(); if (dir > 0) { g.moveTo(ax - 6, ay - 6); g.lineTo(ax + 6, ay); g.lineTo(ax - 6, ay + 6); } else { g.moveTo(ax + 6, ay - 6); g.lineTo(ax - 6, ay); g.lineTo(ax + 6, ay + 6); } g.closePath(); g.fill();
    const t = `${m} M`; pixText(g, t, Math.round((w - textW(t, 3)) / 2), 30, 3, '#ffe36b'); });
  const mast = lamb(0x777777);
  apex.forEach((a, n) => {
    const dir = ls(a), [x, z] = P(a), [tx, tz] = tan(a);
    if (REAL) { // paneles direccionales de 80 x 40 cm, de cara a quien llega
      for (let k = -5; k <= 7; k += 2) { const [cx, cz] = P(a + k), [ux, uz] = tan(a + k), ox = cx + dir * uz * 5.3, oz = cz - dir * ux * 5.3; if (dSeg(ox, oz) < 0.5 || oc('chevrones', ox, oz)) continue; let mn = 1e9; for (let q = -12; q <= 12; q++) { const [ax, az] = P(a + k + q); mn = Math.min(mn, Math.hypot(ax - ox, az - oz)); } if (mn < 4.4) continue;
        const [vx, vz] = P(a + k - 6), g0 = ground(ox, oz), yc = Math.max(g0, PL.H[idx(a + k)]); paneles.push([ox, yc + 1.12, oz, Math.atan2(vx - ox, vz - oz), dir, g0]); }
    } else for (const k of [-6, -3, 0, 3, 6]) { // chevrones en el exterior
      const [cx, cz] = P(a + k), [ux, uz] = tan(a + k), ox = cx + dir * uz * 5.4, oz = cz - dir * ux * 5.4; if (dSeg(ox, oz) < 1.4 || oc('chevrones', ox, oz)) continue;
      const b = board(2.6, 1.3, chevT[dir]); const yc = Math.max(ground(ox, oz), PL.H[idx(a + k)]); b.position.set(ox, yc + 1.7, oz); b.lookAt(ox - dir * uz * 10, b.position.y, oz + dir * ux * 10); scene.add(b);
      poste(ox, oz, 1.9, 0.15, mast, yc + 1.85);
    }
    const prev = apex[(n + apex.length - 1) % apex.length], gap = idx(a - prev); if (gap < 22) return; // curvas encadenadas: solo avisa la primera
    if (REAL) { // un solo triángulo de aviso (P-13), a unos 100 m; si ahí no cabe, se busca sitio cerca
      for (const k of [25, 23, 27, 21, 29, 19]) { const [sx, sz] = P(a - k), [ux, uz] = tan(a - k), ox = sx - uz * 5.0, oz = sz + ux * 5.0; if (dSeg(ox, oz) < 0.7 || oc('senales', ox, oz) || (NC === 891 && ox > 143.9 && ox < 158 && oz > 16 && oz < 28.5)) continue; /* ahí va el edificio de los soportales */ const g0 = ground(ox, oz), y = Math.max(g0, PL.H[idx(a - k)]), [vx, vz] = P(a - k - 12); avisos.push([ox, y + 1.95, oz, Math.atan2(vx - ox, vz - oz), dir, g0]); break; }
    } else for (const [m, k] of [[150, 38], [100, 25], [50, 13]]) {
      const [sx, sz] = P(a - k), [ux, uz] = tan(a - k), ox = sx - uz * 5.2, oz = sz + ux * 5.2; if (dSeg(ox, oz) < 1.4 || oc('senales', ox, oz)) continue;
      const y = Math.max(ground(ox, oz), PL.H[idx(a - k)]), b = board(5, 2.9, curvaSign(m, dir)); b.position.set(ox, y + 3.4, oz); b.lookAt(ox - ux * 10, b.position.y, oz - uz * 10); scene.add(b);
      poste(ox, oz, 3.6, 0.18, mast, y + 3.6);
    }
  });

  // el otro sentido lleva sus propios paneles y triángulos, además de los de siempre: en cada uno se ven los de cara y el dorso de los demás, como en una carretera de verdad
  const P2 = (k) => P(-k), tan2 = (k) => { const [a, b] = tan(-k); return [-a, -b]; }, NOT2 = REAL && NC === 891 ? crearNotas(CIR.map((_, i) => CIR[((NC - (i >> 1)) % NC) * 2 + (i & 1)]), NC, true).notas : [], np = paneles.length, na = avisos.length;
  NOT2.forEach((n, q) => { const a = n.i, dir = n.dir, lejosDe = (L, x, z, m) => L.every((p) => Math.hypot(p[0] - x, p[2] - z) > m);
    for (let k = -6; k <= 8; k += 2) for (const j of [0, 0.5]) { const m = Math.floor(a + k + j), [ax, az] = P2(m), [bx, bz] = P2(m + 1), [ux, uz] = tan2(m), cx = ax + (bx - ax) * j, cz = az + (bz - az) * j, ox = cx + dir * uz * 5.45, oz = cz - dir * ux * 5.45; if (dSeg(ox, oz) < 0.5 || oc('chevrones', ox, oz) || (NC === 891 && ox > 143.9 && ox < 158 && oz > 16 && oz < 28.5) || !lejosDe(paneles, ox, oz, 0.95)) continue;
      let mn = 1e9; for (let c = -14; c <= 14; c++) { const [qx, qz] = P2(m + c); mn = Math.min(mn, Math.hypot(qx - ox, qz - oz)); } if (mn < 4.4) continue; const [vx, vz] = P2(m - 6), g0 = ground(ox, oz), yc = Math.max(g0, PL.H[idx(-m)]); paneles.push([ox, yc + 1.12, oz, Math.atan2(vx - ox, vz - oz), dir, g0]); break; }
    if (idx(a - NOT2[(q + NOT2.length - 1) % NOT2.length].i) < 22) return;
    for (const k of [25, 23, 27, 21, 29, 19, 17, 15, 13]) { if (q && a - k < NOT2[q - 1].i + 6) continue; /* dentro de la curva anterior no: allí anunciaba la que no era */ const [sx, sz] = P2(a - k), [ux, uz] = tan2(a - k), ox = sx - uz * 5.0, oz = sz + ux * 5.0; if (dSeg(ox, oz) < 0.7 || oc('senales', ox, oz) || (NC === 891 && ox > 143.9 && ox < 158 && oz > 16 && oz < 28.5) || !lejosDe(avisos, ox, oz, 1.2) || !lejosDe(paneles, ox, oz, 1.5)) continue; const g0 = ground(ox, oz), y = Math.max(g0, PL.H[idx(k - a)]), [vx, vz] = P2(a - k - 12); avisos.push([ox, y + 1.95, oz, Math.atan2(vx - ox, vz - oz), dir, g0]); break; } });
  if (NOT2.length) console.log('señales del otro sentido: paneles', paneles.length - np, 'triángulos', avisos.length - na, 'de', NOT2.length, 'curvas');
  if (REAL) crearSenales(scene, { paneles, avisos }, galv);
  const enSentido2 = !NOT2.length ? null : (k, lado, fuera) => { const i = Math.floor(k), t = k - i, [ax, az] = P2(i), [bx, bz] = P2(i + 1), [ux, uz] = tan2(i), x = ax + (bx - ax) * t - lado * uz * fuera, z = az + (bz - az) * t + lado * ux * fuera, [vx, vz] = P2(i - 7); return { p: [x, z], mira: Math.atan2(vx - x, vz - z), suelo: ground(x, z), via: PL.H[idx(-i)], libre: Math.min(dSeg(x, z), ...paneles.concat(avisos).map((p) => Math.hypot(p[0] - x, p[2] - z) - 0.6)) }; };
  if (REAL && NC === 891) crearIndicadores(scene, (k, lado, fuera) => { const i = Math.floor(k), t = k - i, [ax, az] = P(i), [bx, bz] = P(i + 1), [ux, uz] = tan(i), x = ax + (bx - ax) * t - lado * uz * fuera, z = az + (bz - az) * t + lado * ux * fuera, [vx, vz] = P(i - 7); return { p: [x, z], mira: Math.atan2(vx - x, vz - z), suelo: ground(x, z), via: PL.H[idx(i)] }; }, galv, enSentido2);
  // ---- publicidad del estudio (en rectas, a un lado u otro, de cara al piloto)
  let adTex = tex(256, 96, (g, w, h) => {
    g.fillStyle = '#efeae2'; g.fillRect(0, 0, w, h); g.fillStyle = '#a98a5b'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
    for (let i = 0; i < 3; i++) { const x = 14 + i * 26; g.fillStyle = i === 1 ? '#c8632f' : '#b0522a'; g.fillRect(x, 12, 20, 12); g.fillStyle = '#efeae2'; g.fillRect(x + 8, 18, 4, 6); g.fillStyle = '#14130f'; g.fillRect(x, 24, 20, 3); }
    pixText(g, 'SEBASTIÁN GIL', Math.round((w - textW('SEBASTIÁN GIL', 3)) / 2) + 24, 14, 3, '#14130f');
    pixText(g, 'ARQUITECTOS', Math.round((w - textW('ARQUITECTOS', 3)) / 2), 42, 3, '#a98a5b');
    pixText(g, 'SEBASTIANGILARQUITECTOS.COM', Math.round((w - textW('SEBASTIANGILARQUITECTOS.COM', 1)) / 2), 76, 1, '#14130f'); });
  const adRatio = (user && user.cartelImg) ? (user.cartelRatio || 8 / 3) : 256 / 96, adW = Math.min(9, 3.38 * adRatio), adH = adW / adRatio; // el cartel toma la forma de la imagen
  if (user && user.cartelImg) adTex = texturaDeImagen(user.cartelImg, 1024, Math.round(1024 / adRatio));
  // dos de las vallas grandes llevan la dirección del juego (Alberto, 26-12-2026)
  const webTex = cine ? (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 / adRatio); const g = c.getContext('2d'), w = 1024, h = c.height, F = '"Avenir Next Condensed","Arial Narrow","Roboto Condensed",system-ui,sans-serif'; g.fillStyle = '#111214'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7c600'; g.fillRect(0, 0, w, h * 0.05); g.fillRect(0, h * 0.95, w, h * 0.05); g.textBaseline = 'middle'; g.textAlign = 'center'; const cabe = (s, m, k) => { do { g.font = `900 ${k}px ${F}`; k *= 0.97; } while (g.measureText(s).width > m); }; const chico = h > 200; if (chico) { cabe('CORRE EL RALLY DE SEPÚLVEDA', w * 0.72, h * 0.20); g.fillStyle = '#ffffff'; g.fillText('CORRE EL RALLY DE SEPÚLVEDA', w / 2, h * 0.26); } cabe('RALLYSEPULVEDA.COM', w * 0.92, h * 0.5); g.fillStyle = '#f7c600'; g.fillText('RALLYSEPULVEDA.COM', w / 2, h * (chico ? 0.56 : 0.52)); const n = 34, q = w / n; if (chico) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#f4f4f0' : '#111214'; g.fillRect(i * q, h * 0.95 - (2 - j) * h * 0.055, q + 0.5, h * 0.055 + 0.5); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })() : adTex;
  const used = [], adPts = []; let lastAd = -999;
  for (let i = 12; i < NC - 12; i++) {
    if (i - lastAd < 70) continue; let straight = true; for (let k = -10; k <= 10; k += 2) if (Math.abs(AA[idx(i + k)]) > 0.2) straight = false; if (!straight) continue;
    const [x, z] = P(i), [tx, tz] = tan(i); let ok = false;
    for (const s of [lastAd % 2 ? 1 : -1, lastAd % 2 ? -1 : 1]) {
      const ox = x - s * tz * 8.5, oz = z + s * tx * 8.5; if (dSeg(ox, oz) < 5 || dSeg(x - s * tz * 5.5, z + s * tx * 5.5) < 1.2) continue;
      if (oc('carteles', ox, oz)) { ok = true; lastAd = i; break; }
      const y = Math.max(ground(ox, oz), PL.H[i]), ty = tx * 0.22, tw = tz * 0.22; if (REAL) crearCartel({ scene, w: adW, h: adH, mat: board(1, 1, used.length % 4 === 1 ? webTex : adTex).material, x: ox + ty, y: y + 2.4 + adH / 2, z: oz + tw, hacia: [-tx, -tz], alSentido }); else { const b = board(adW, adH, adTex); b.position.set(ox, y + 2.4 + adH / 2, oz); b.lookAt(ox - tx * 10, b.position.y, oz - tz * 10); scene.add(b); } adPts.push([ox, oz]);
      for (const d of [-(adW / 2 - 0.5), adW / 2 - 0.5]) { const qx = ox - tz * d + tx * 0.22, qz = oz + tx * d + tz * 0.22, cima = y + 2.4 + adH; poste(qx, qz, 0, 0.25, lamb(0x4a4a4a), cima - 0.04, Math.atan2(tx, tz)); }
      ok = true; lastAd = i; used.push(i); break;
    }
  }
  // pancarta sobre el arco de salida (las dos caras)
  let bannerTex = tex(512, 72, (g, w, h) => { g.fillStyle = '#efeae2'; g.fillRect(0, 0, w, h); g.fillStyle = '#a98a5b'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4); const t = 'SEBASTIÁN GIL ARQUITECTOS'; pixText(g, t, Math.round((w - textW(t, 3)) / 2), 25, 3, '#14130f'); });
  if (!(cine && NC === 891)) { const [x0, z0] = P(0), [tx, tz] = tan(0), y = ground(x0, z0) + 6.8; for (const s of [-1, 1]) { const b = board(9.2, 1.3, (user && user.pancartaImg) ? texturaDeImagen(user.pancartaImg, 1024, 145, true) : bannerTex); b.position.set(x0 + tx * 0.5 * s, y, z0 + tz * 0.5 * s); b.lookAt(x0 + tx * 10 * s, y, z0 + tz * 10 * s); scene.add(b); } }

  // ---- decoración: balas de paja y pilas de neumáticos en los ápices; banderines en la salida
  const hay = [], tires = [];
  const pajaMat = () => { const t = tex(256, 256, (g, w, h) => { g.fillStyle = '#8f8259'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 0.6 + hash(i, 1) * 0.7; g.strokeStyle = `rgba(${165 * v | 0},${150 * v | 0},${108 * v | 0},.7)`; g.lineWidth = 1 + hash(i, 2); const x = hash(i, 3) * w, y = hash(i, 4) * h, a = hash(i, 5) * 0.7 - 0.35; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); } }); t.magFilter = THREE.LinearFilter; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); };
  apex.forEach((a) => {
    const dir = ls(a);
    for (let k = -4; k <= 4; k += 4) {
      const [cx, cz] = P(a + k), [ux, uz] = tan(a + k), ox = cx + dir * uz * 6.8, oz = cz - dir * ux * 6.8; if (dSeg(ox, oz) < 2 || (casco(a) && a > 640 && a < 680)) continue; const y = ground(ox, oz);
      const paja = !(NC === 891 && a > 596 && a < 792); // en el casco, nada de paja (Alberto, 23-12-2026)
      if (paja && !oc('paja', ox, oz)) hay.push([ox, y + 0.55, oz, hash(a, k) * 3]); if (paja && k === 0 && !oc('paja', ox, oz)) hay.push([ox + 0.2, y + 1.6, oz, hash(a, 9) * 3]);
      const tx2 = ox + ux * 3, tz2 = oz + uz * 3; if (dSeg(tx2, tz2) > 2 && !oc('neumaticos', tx2, tz2)) for (let h = 0; h < 3; h++) tires.push([tx2, ground(tx2, tz2) + 0.25 + h * 0.5, tz2]);
    }
  });
  if (hay.length) { const g = new THREE.CylinderGeometry(0.85, 0.85, 1.3, REAL ? 28 : 9); g.rotateZ(Math.PI / 2); inst(g, REAL ? pajaMat() : lamb(0xd8b84a), hay.map((o) => [o[0], o[1], o[2], o[3]])); }
  if (tires.length) inst(REAL ? new THREE.TorusGeometry(0.30, 0.115, 14, 32).rotateX(Math.PI / 2).scale(1, 1.05, 1) : new THREE.CylinderGeometry(0.62, 0.62, 0.45, 9), lamb(REAL ? 0x17181a : 0x222222), tires.map((o, n) => [o[0] + (REAL ? (n % 3 - 1) * 0.03 : 0), REAL ? ground(o[0], o[2]) + 0.11 + (n % 3) * 0.225 : o[1], o[2], 0]));
  if (!(cine && NC === 891)) { const [x0, z0] = P(0), [tx, tz] = tan(0), cols = [0xd8261c, 0xf4f4f4, 0xffd23f, 0x2a8a3a], fl = [];
    for (let k = -4.4; k <= 4.4; k += 0.9) for (const d of [-14, 14]) { const px = x0 - tz * k + tx * d, pz = z0 + tx * k + tz * d, y = ground(x0, z0) + 6.2 - Math.abs(k) * 0.04; fl.push([px, y, pz, yaw(tx, tz) + Math.PI / 2, 1, 1, 1]); }
    const tri = new THREE.ConeGeometry(0.34, 0.8, 3); tri.rotateX(Math.PI); inst(tri, new THREE.MeshBasicMaterial({ color: 0xffffff }), fl, fl.map((_, n) => cols[n % 4]));
    for (const d of [-14, 14]) for (const s of [-1, 1]) { const px = x0 - tz * s * 4.6 + tx * d, pz = z0 + tx * s * 4.6 + tz * d, p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.4, 0.22), mast); p.position.set(px, ground(px, pz) + 3.2, pz); scene.add(p); } }
  for (const [x, z] of (cine && PL.conos) || []) { const p = PL.proj(x, z); if (p && p.d > 4.1 && dSeg(x, z) > 0.45 && !conos.some((c) => Math.hypot(c[0] - x, c[1] - z) < 1.5)) conos.push([x, z]); }
  return { crearCartel, conos, adTex, adRatio, adPts, hayPts: hay.map((h) => [h[0], h[2]]), tirePts: tires.map((h) => [h[0], h[2]]), galv, pajaMat: REAL ? pajaMat() : null, notes, paneles, avisos, dSeg, P, tan, AA, idx, fencePts, apexIdx: apex, apex: apex.length, fences: fence.length, ads: used.length, hay: hay.length, tires: tires.length };
}
