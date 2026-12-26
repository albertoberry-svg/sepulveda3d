// Ambiente del circuito: espectadores tras las vallas, coches aparcados, coches de la Guardia Civil, hierba y rocas.
import * as THREE from 'three';
import { REAL, lamb } from './estilo.js?v=54';
import { buildCar } from './cars.js?v=77';
import { texturaDeImagen } from './extras.js?v=92';
import { crearBiondas } from './senales.js?v=16';
import { juntaQuietos } from './junta.js?v=1';

export function buildAmbiente({ scene, CIR, NC, ground, hash, addSeg, X, onRoad, user, cine, enBox = () => null, boxXZ, alSentido }) {
  const { dSeg, P, tan, idx, fencePts } = X, upd = [], info = {}, layout = { aparcados: [], guardia: [], personas: [], vallas: fencePts.map((f) => [f.x, f.z]), carteles: X.adPts, paja: X.hayPts, neumaticos: X.tirePts };
  const AUTO = (user && user.automaticos) || {}, on = (k) => AUTO[k] !== false, USR = (user && user.elementos) || [], OC = (user && user.ocultar) || {}, RAD = { personas: 1.2, aparcados: 4, guardia: 5, carteles: 5 }, oc = (k, x, z) => (OC[k] || []).some(([a, b, r]) => Math.hypot(a - x, b - z) <= (r || RAD[k] || 3));
  const nearest = (x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < NC; i++) { const d = (CIR[i * 2] - x) ** 2 + (CIR[i * 2 + 1] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const COLORES = [0xf2f2f2, 0xcfd3d8, 0x8e9399, 0x2b2d31, 0x15161a, 0xb3201a, 0x1f4a8a, 0x2f6b3f, 0xc9b78a, 0xd97a1e, 0x7a1f2e, 0x4a6fa5, 0xe8c230, 0x5a3b2a, 0x9fb7c9];
  const colorAzar = (x, z, k = 0) => COLORES[Math.floor(hash(Math.round(x * 3) + k, Math.round(z * 3) + 11) * COLORES.length) % COLORES.length];
  const modeloAzar = (x, z) => { const h = hash(Math.round(x * 2) + 5, Math.round(z * 2) + 3); return h < 0.5 ? 'hatch' : h < 0.8 ? 'suv' : 'sport'; };
  const normalAt = (x, z) => { const e = 1.5; return new THREE.Vector3(-(ground(x + e, z) - ground(x - e, z)) / (2 * e), 1, -(ground(x, z + e) - ground(x, z - e)) / (2 * e)).normalize(); };
  const aparcados3d = []; let rocasCine = []; const rocasUsr = [];
  function placeCar(g, x, z, tx, tz) { const up = normalAt(x, z), fw = new THREE.Vector3(tx, 0, tz); fw.addScaledVector(up, -fw.dot(up)).normalize(); const rt = new THREE.Vector3().crossVectors(fw, up).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fw, up, rt)); g.position.set(x, ground(x, z) + 0.09, z); g.updateMatrix(); if (cine && g.userData.calle) aparcados3d.push({ ...g.userData.calle, m: g.matrix.clone() }); scene.add(g); coches.push(g); }
  const coches = [], luces = new Set(); // coches quietos (se unen al final) y materiales que parpadean
  const rectSegs = (x, z, tx, tz, L, W) => { const nx = -tz, nz = tx, c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + tx * a * L / 2 + nx * b * W / 2, z + tz * a * L / 2 + nz * b * W / 2]); for (let i = 0; i < 4; i++) addSeg([c[i][0], c[i][1], c[(i + 1) % 4][0], c[(i + 1) % 4][1]]); };
  const side = (i, s, d) => { const [x, z] = P(i), [tx, tz] = tan(i); return [x - s * tz * d, z + s * tx * d, tx, tz]; };

  // ---- coches aparcados junto a la carretera (sólidos)
  const CIV = [{ color: 0xe9e9ec, tipo: 'hatch' }, { color: 0x33353a, tipo: 'suv' }, { color: 0x7a8794, tipo: 'hatch' }, { color: 0x8b1f1f, tipo: 'sport' }, { color: 0xd9d0b8, tipo: 'suv' }, { color: 0x1e3f66, tipo: 'hatch' }];
  let parked = 0, last = -999;
  for (let i = 40; i < NC - 40 && parked < 5 && on('aparcados'); i++) {
    if (i - last < 95) continue; let straight = true; for (let k = -7; k <= 7; k += 2) if (Math.abs(X.AA[idx(i + k)]) > 0.1) straight = false; if (!straight) continue;
    const s = parked % 2 ? 1 : -1, [px, pz, tx, tz] = side(i, s, 6.1); if (dSeg(px, pz) < 3.2 || onRoad(px, pz)) continue;
    if (oc('aparcados', px, pz)) { last = i; continue; }
    if (normalAt(px, pz).y < 0.85) { parked++; last = i; continue; } // en pleno talud no aparca nadie (los demás se quedan donde estaban)
    const cv = { color: colorAzar(px, pz), tipo: modeloAzar(px, pz) }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true });
    if (cine) { c.group = new THREE.Group(); c.group.userData.calle = { color: cv.color, tipo: cv.tipo }; }
    const yawN = (hash(i, 4) - 0.5) * 0.09; placeCar(c.group, px, pz, tx * Math.cos(yawN) - tz * Math.sin(yawN), tz * Math.cos(yawN) + tx * Math.sin(yawN)); rectSegs(px, pz, tx, tz, c.L || 4, c.W || 1.8); layout.aparcados.push([px, pz]); parked++; last = i;
  }
  // los del aparcamiento del Cristóbal (calles.js pinta las plazas); las otras dos plazas las ocupa el castillo hinchable (castillo.js)
  if (NC === 891 && on('aparcados')) for (const [u, d] of [[606.75, 15.6], [607.5, 15.6]]) { const k = Math.floor(u), t = u - k, [ax, az, tx, tz] = side(k, -1, d), [bx, bz] = side(k + 1, -1, d), px = ax + (bx - ax) * t, pz = az + (bz - az) * t, cv = { color: colorAzar(px, pz), tipo: modeloAzar(px, pz) }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true }); if (cine) { c.group = new THREE.Group(); c.group.userData.calle = cv; } placeCar(c.group, px, pz, tz, -tx); rectSegs(px, pz, tz, -tx, 4, 1.8); layout.aparcados.push([px, pz]); }
  // el aparcamiento de grava bajo el muro de Sancho García (plataforma.js lo allana): tres coches con el morro al muro
  const GRAVA = NC === 891 ? [[757, 4], [758, 4], [759, 4], [760, 4], [761, 4], [762, 4], [763, 4], [764, 4], [765, 4], [766, 4]].map(([k, d]) => side(k, -1, d)).concat([748, 749, 750, 751, 752, 753, 754, 755].map((k) => side(k, -1, 4))) : [], enGrava = (x, z) => { let c = false; for (let i = 0, j = GRAVA.length - 1; i < GRAVA.length; j = i++) { const [ax, az] = GRAVA[i], [bx, bz] = GRAVA[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
  const enU = (u, d) => { const k = Math.floor(u), t = u - k, a = side(k, -1, d), b = side(k + 1, -1, d); return a.map((v, i) => v + (b[i] - v) * t); };
  if (NC === 891 && on('aparcados')) for (const [u, d, g] of [[759.5, 13.4, 0.05], [760.35, 14.6, -0.06], [762.2, 16.9, 0.04]]) { const [px, pz, ax, az] = enU(u, d), c0 = Math.cos(g), s0 = Math.sin(g), tx = az * c0 + ax * s0, tz = -ax * c0 + az * s0, cv = { color: colorAzar(px, pz), tipo: modeloAzar(px, pz) }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true }); if (cine) { c.group = new THREE.Group(); c.group.userData.calle = cv; } placeCar(c.group, px, pz, tx, tz); rectSegs(px, pz, tx, tz, 4, 1.8); layout.aparcados.push([px, pz]); }
  // aparcamiento de Correos: la furgoneta del pretil, el coche delante de la oficina y los que miran al seto (Alberto, 26-12-2026)
  if (NC === 891 && on('aparcados')) for (const [px, pz, g] of [[127.9, 73.6, 1.72], [123.6, 85.9, 0.04], [120.5, 81.6, 3.42], [119.7, 78.5, 3.36], [118.8, 75.2, 3.45], [121.6, 69.6, 1.5]]) { const tx = Math.cos(g), tz = Math.sin(g), cv = { color: colorAzar(px, pz), tipo: modeloAzar(px, pz) }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true }); if (cine) { c.group = new THREE.Group(); c.group.userData.calle = cv; } placeCar(c.group, px, pz, tx, tz); rectSegs(px, pz, tx, tz, 4, 1.8); layout.aparcados.push([px, pz]); }
  info.aparcados = parked;

  // ---- coches de la Guardia Civil con la barra de luces azul parpadeando
  const txt = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const doorTex = txt(256, 48, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1f7a3d'; g.font = "900 34px 'Arial Black', Impact, system-ui, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GUARDIA CIVIL', w / 2, h / 2 + 1); });
  const AGENTES = []; let pcs = 0; const SUMA = { color: new THREE.Color().setRGB(0.24, 0.85, 3.1), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, texB = {};
  const brillo = (suelo) => texB[suelo] || (texB[suelo] = txt(256, 256, (g) => { const e = g.createRadialGradient(128, 128, 0, 128, 128, 126); (suelo ? [[0, 0.75], [0.35, 0.35], [1, 0]] : [[0, 1], [0.07, 0.85], [0.18, 0.28], [0.5, 0.07], [1, 0]]).forEach(([q, a]) => e.addColorStop(q, `rgba(255,255,255,${a})`)); g.fillStyle = e; g.fillRect(0, 0, 256, 256); if (!suelo) { const l = g.createLinearGradient(0, 0, 256, 0); [[0, 0], [0.5, 0.8], [1, 0]].forEach(([q, a]) => l.addColorStop(q, `rgba(255,255,255,${a})`)); g.fillStyle = l; g.fillRect(0, 125, 256, 6); } }));
  const sos3d = []; // los que se ponen con su modelo de Blender (emergencias.js)
  function patrullaAt(px, pz, tx, tz, s, esU, tipo = 'guardia') {
    const samur = tipo === 'samur';
    const c = buildCar({ id: 'gc', nombre: '', color: 0xf3f3f1, acento: 0x1f7a3d, tipo: 'suv', num: '', civil: true }), g = cine || samur ? new THREE.Group() : c.group, W = samur ? 2.2 : c.W || 1.95, roofY = cine ? 1.40 : c.roof || 1.6, belt = c.belt || 1;
     const green = lamb(0x1f7a3d, { r: 0.45, m: 0.2 }); (cine || samur ? [] : [-1, 1]).forEach((sd) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry((c.L || 4.3) * 0.62, 0.2, 0.025), green); b.position.set(0, 0.62, sd * (W / 2 + 0.045)); g.add(b);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.31), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true })); pl.position.set(-0.15, belt - 0.12, sd * (W / 2 + 0.06)); pl.rotation.y = sd > 0 ? 0 : Math.PI; g.add(pl);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, W * 0.64), lamb(0x15161a, { r: 0.5 })); bar.position.set(0.1, roofY + 0.2, 0); if (!cine && !samur) g.add(bar);
    const mA = new THREE.MeshBasicMaterial({ color: 0x0b1a3a }), mB = new THREE.MeshBasicMaterial({ color: 0x0b1a3a });
    luces.add(mA).add(mB); (cine || samur ? [] : [[mA, -1], [mB, 1]]).forEach(([m, sd]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, W * 0.27), m); l.position.set(0.1, roofY + 0.27, sd * W * 0.17); g.add(l); });
    const fase = pcs++ * 0.37; if (!cine) upd.push((t) => { const ph = Math.floor(t * 1.8 + fase) % 2; mA.color.setHex(ph ? 0x0b1a3a : 0x4a8cff); mB.color.setHex(ph ? 0x4a8cff : 0x0b1a3a); });
    else { // rotativo: doble destello a un lado y luego al otro, un ciclo cada 1,3 s; halo en el aire y resplandor en el suelo
      const halo = [-1, 1].map((sd, q) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(false), ...SUMA, fog: true })); if (samur) h.position.set(q ? 0.78 : -2.73, q ? 2.46 : 2.72, 0); else h.position.set(-0.26, 1.82, sd * 0.28); h.userData.luz = true; g.add(h); return h; }), sue = new THREE.Mesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: brillo(true), ...SUMA, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); sue.position.y = 0.09; g.add(sue); luces.add(sue.material); halo.forEach((h) => luces.add(h.material));
      const pulso = (u) => { let v = 0; for (const c of [0.07, 0.23]) { const d = u - c; v = Math.max(v, d < -0.02 ? 0 : d < 0.05 ? 1 : Math.exp(-(d - 0.05) * 16)); } return v; };
      upd.push((t) => { const c = (t / 1.3 + fase) % 1, a = pulso(c * 1.3), b = pulso(((c + 0.5) % 1) * 1.3); [[mA, a, 0], [mB, b, 1]].forEach(([m, v, i]) => { m.color.setRGB(0.02 + 1.6 * v, 0.05 + 4.2 * v, 0.16 + 13 * v); halo[i].material.opacity = v; const e = 1.8 + 4.6 * v; halo[i].scale.set(e * 1.5, e, 1); halo[i].visible = v > 0.02; }); sue.material.opacity = 0.07 * Math.max(a, b); }); }
    placeCar(g, px, pz, tx, tz); if (cine || samur) { const m = g.matrix.clone(); m.elements[13] -= 0.03; sos3d.push({ tipo, m, mA, mB }); } rectSegs(px, pz, tx, tz, samur ? 6 : cine ? 4.5 : c.L || 4.3, W); if (samur) return;
    if (!esU) layout.guardia.push([px, pz]); AGENTES.push({ x: px - (-s * tz) * 0.35 + tx * 3.4, z: pz - (s * tx) * 0.35 + tz * 3.4, tx, tz, s, u: !!esU });
  }
  // tras las barreras de los dos cruces (cruces.js): los ramales cerrados contaban como calzada y el juego apartaba estas patrullas a otro sitio (Alberto, 26-12-2026)
  const FIJAS = cine && NC === 891 ? { 291: [-803.2, -81.6, -0.82, -0.57], 292: [-786.6, -74.4, -1, -0.06], 466: [-314.8, 86.5, -0.98, -0.18], 467: [-320.6, 81.3, 0.66, 0.75] } : {}; if (cine && NC === 891) patrullaAt(-794.6, -76.2, -0.995, -0.1, 1, true, 'samur');
  const patrulla = (i, s) => { const [px, pz, tx, tz] = side(i, s, 6.3); patrullaAt(px, pz, tx, tz, s); };
  const eje = (x, z) => { let m = 1e9; for (let k = 0; k < NC; k++) { const b = (k + 1) % NC, ax = CIR[k * 2], az = CIR[k * 2 + 1], ex = CIR[b * 2] - ax, ez = CIR[b * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return m; }; // distancia real al trazado (dSeg mide a las vallas)
  const libre = (x, z, m) => { if (!cine || eje(x, z) >= m) return [x, z]; for (let q = 0.5; q < 26; q += 0.5) for (let a = 0; a < 24; a++) { const X2 = x + Math.cos(a * 0.2618) * q, Z2 = z + Math.sin(a * 0.2618) * q; if (eje(X2, Z2) >= m && dSeg(X2, Z2) > 1.2) return [X2, Z2]; } return [x, z]; }; // en cine, nada colocado con el editor invade la calzada
  let pc = 0; const want = on('guardia') ? [6, Math.floor(NC * 0.5)] : []; want.forEach((w, k) => { for (let d = 0; d < 60; d++) { const i = idx(w + d); let ok = true; for (let q = -6; q <= 6; q += 2) if (Math.abs(X.AA[idx(i + q)]) > 0.12) ok = false; if (!ok) continue; const lado = k ? -1 : 1, llano = (s) => { const [ax, az] = side(i, s, 6.3), [bx, bz] = side(i, s, 8.6), h = ground(CIR[i * 2], CIR[i * 2 + 1]); return Math.abs(ground(ax, az) - h) < 0.55 && Math.abs(ground(bx, bz) - h) < 1; }, l2 = !cine || llano(lado) ? lado : llano(-lado) ? -lado : 0; if (!l2) continue; // ni detrás de un muro ni barranco abajo
    const [px, pz] = side(i, l2, 6.3); if (dSeg(px, pz) < 3.2) continue; if (oc('guardia', px, pz)) break; patrulla(i, l2); pc++; break; } });
  if (NC === 891 && on('guardia')) patrullaAt(126.4, 80.6, Math.cos(0.62), Math.sin(0.62), -1, false); // en el aparcamiento de Correos, de cara a la salida
  if (NC === 891 && on('guardia')) for (const [u, d, g, tipo] of [[759.3, 7.9, 0.42, 'guardia'], [762.4, 9.2, 0.3, 'samur']]) { if (tipo === 'samur' && !cine) continue; const [px, pz, ax, az] = enU(u, d), c0 = Math.cos(g), s0 = Math.sin(g); patrullaAt(px, pz, -(ax * c0 - az * s0), -(az * c0 + ax * s0), -1, false, tipo); }
  // accidente junto a la ambulancia: s metros a lo largo de la calzada desde el punto 763 y d hacia la izquierda (accidente.js lo dibuja)
  let accidente = null; if (NC === 891 && cine && on('guardia')) {
    const [bx, bz] = side(763, -1, 0), [ex, ez] = side(764, -1, 0), [ix, iz] = side(763, -1, 1), l = Math.hypot(ex - bx, ez - bz), fx = (ex - bx) / l, fz = (ez - bz) / l, nx = ix - bx, nz = iz - bz, en = (s, d) => [bx + fx * s + nx * d, bz + fz * s + nz * d], mira = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
    const coche = en(9.6, 9.6), cam = en(4.7, 9.3), pil = en(3.3, 5.6), ap = en(-9, 0), q = (n, p, a, v, e) => [n, p[0], p[1], mira(p, a), v, e], pies = en(3.6, 8.4), lx = (cam[0] - pies[0]) / Math.hypot(cam[0] - pies[0], cam[1] - pies[1]), lz = (cam[1] - pies[1]) / Math.hypot(cam[0] - pies[0], cam[1] - pies[1]), co = (a, b) => [cam[0] + lx * a - lz * b, cam[1] + lz * a + lx * b]; // a: hacia la cabeza del herido; b: a un lado
    const borde = (n, u, d, v) => { const [x, z, ax, az] = enU(u, d); return [n, x, z, Math.atan2(-ax, -az) + (d > 0 ? -0.25 : 0.25), v, true]; };
    accidente = { coche: [...coche, nx * 0.94 + fx * 0.34, nz * 0.94 + fz * 0.34], x0: ap[0], z0: ap[1], x: coche[0], z: coche[1], rueda: en(6.6, 5.2), huella: [en(1.5, 0.8), en(6.5, 3.5), en(8.6, 8.2)],
      gente: [q('copiloto', cam, pies, 0.9), q('rcp', co(0.30, 0.74), co(0.30, 0), 5.2), q('cabeza', co(1.62, 0), cam, 1.1), q('suero', co(0.35, -0.95), cam, 0.7), q('piloto', pil, ap, 0.8), q('cura', en(2.5, 5.15), pil, 1.6), q('radio', en(1.9, 7.1), ap, 1.9), borde('bandera', 757.7, 3.8, 3.4), borde('freno1', 760.3, 4, 4.6), borde('freno2', 761.9, 4.2, 5), borde('freno3', 753.4, -4.3, 4.2)] };
    rectSegs(coche[0], coche[1], accidente.coche[2], accidente.coche[3], 4.3, 2.2); rectSegs(cam[0], cam[1], lx, lz, 3, 2.4);
  }
  const quiosco = NC === 891 && cine ? [90, -15.2, Math.atan2(-0.32, 0.95)] : null; if (quiosco) rectSegs(90, -15.2, 0.948, 0.319, 3.3, 2.9); // quiosco de la plaza (quiosco.js); la patrulla que estaba aquí, junto a los soportales
  info.guardiaCivil = pc;

  // ---- espectadores tras las vallas (y en la salida)
  const skin = [0xf1c9a5, 0xe0ac82, 0xc68863, 0x8d5a3b], shirts = [0xd8261c, 0x2f6fd0, 0xf2c230, 0x3f8f4a, 0xf4f4f4, 0x15151a, 0xe86aa0, 0xff8a1f, 0x7a4bb0], pants = [0x2b3a55, 0x2a2a2e, 0x5a4a3a, 0x6b7a8a];
  const PEOPLE = []; const pick = (a, h) => a[Math.floor(h * a.length) % a.length];
  const addP = (x, z, rot, o = {}) => { if (NC === 891 && x > 124.5 && x < 132 && z > 82.2 && z < 88.3) { const q = PEOPLE.length; x = 127.3 + hash(q, 881) * 1.7; z = 76.4 + hash(q, 882) * 1.7; rot = Math.PI * 0.5 + (hash(q, 883) - 0.5); } /* la entrada al aparcamiento de Correos, despejada */ if (!o.user && oc('personas', x, z)) return; const n = PEOPLE.length; PEOPLE.push({ u: !!(o.user || o.u), x, z, rot, s: 0.92 + hash(n, 1) * 0.22, shirt: o.shirt !== undefined ? o.shirt : pick(shirts, hash(n, 2)), pants: o.pants !== undefined ? o.pants : pick(pants, hash(n, 3)), skin: pick(skin, hash(n, 4)), wave: o.wave !== undefined ? o.wave : hash(n, 5) < 0.4, ph: hash(n, 6) * 6.28, hat: !!o.hat }); };
  fencePts.forEach((f, k) => {
    if (!on('personas') || hash(k, 31) > 0.7) return; const cnt = 2 + Math.floor(hash(k, 32) * 4);
    for (let j = 0; j < cnt; j++) { const t = (j - (cnt - 1) / 2) * 0.95 + (hash(k, 40 + j) - 0.5) * 0.5, d = 1.5 + (j % 2) * 0.9 + hash(k, 50 + j) * 0.8, px = f.x + f.ox * d + f.tx * t, pz = f.z + f.oz * d + f.tz * t; if (dSeg(px, pz) < 1.0 || onRoad(px, pz)) continue; addP(px, pz, Math.atan2(-f.ox, -f.oz) + (hash(k, 60 + j) - 0.5) * 0.5); }
  });
  if (on('personas')) { const [x0, z0] = P(0), [tx, tz] = tan(0); for (let j = 0; j < 26; j++) { const sd = j % 2 ? 1 : -1, t = (Math.floor(j / 2) - 6.5) * 1.5 + (hash(j, 70) - 0.5), d = 7.8 + hash(j, 71) * 3.2, px = x0 - sd * tz * d + tx * t, pz = z0 + sd * tx * d + tz * t; if ((cine && NC === 891 && t > -4.2 && t < 3.2) || dSeg(px, pz) < 1.2 || onRoad(px, pz)) continue; addP(px, pz, Math.atan2(sd * tz, -sd * tx), { wave: hash(j, 72) < 0.6 }); } }
  // ---- elementos colocados con el editor (elementos.json)
  const userRest = [];
  USR.forEach((e) => {
    if (e.tipo !== 'persona' && enBox(e.x, e.z, 2.5)) return; // en el BOX no se aparca
    let [tx, tz] = tan(nearest(e.x, e.z)), llano = false; const x = e.x, z = e.z, ni = nearest(x, z), rd = Math.atan2(CIR[ni * 2] - x, CIR[ni * 2 + 1] - z);
    if (e.tipo === 'persona') { const n = Math.max(1, Math.min(40, e.n || 5)); for (let j = 0; j < n; j++) { const a = hash(j, 200 + ni) * 6.283, r = Math.sqrt(hash(j, 201 + ni)) * (0.6 + n * 0.22); addP(x + Math.cos(a) * r, z + Math.sin(a) * r, rd + (hash(j, 202) - 0.5) * 0.7, { user: true, wave: e.saluda === false ? false : hash(j, 203) < 0.5 }); } }
    else if (e.tipo === 'guardia' && FIJAS[e.id]) { const q = FIJAS[e.id]; patrullaAt(q[0], q[1], q[2], q[3], 1, true); }
    else if (e.tipo === 'guardia') { let [gx, gz] = libre(x, z, 7.2); if (cine && normalAt(gx, gz).y < 0.975) { let mj = 1e9; for (let q = -22; q <= 22; q++) for (const s of [-1, 1]) for (const d of [6.8, 7.8]) { const [a, b] = side(idx(ni + q), s, d), c = Math.acos(Math.min(1, normalAt(a, b).y)) * 57 + Math.abs(q) * 0.12 + Math.abs(ground(a, b) - ground(CIR[idx(ni + q) * 2], CIR[idx(ni + q) * 2 + 1])) * 4; if (c < mj && dSeg(a, b) > 2.4 && eje(a, b) > 6.4) { mj = c; [gx, gz] = [a, b]; } } if (mj < 1e9) { [tx, tz] = tan(nearest(gx, gz)); llano = true; } } const sd = ((CIR[ni * 2] - gx) * -tz + (CIR[ni * 2 + 1] - gz) * tx) > 0 ? -1 : 1; patrullaAt(gx, gz, e.rot !== undefined && !llano ? Math.cos(e.rot * Math.PI / 180) : tx, e.rot !== undefined && !llano ? Math.sin(e.rot * Math.PI / 180) : tz, sd, true); }
    else if (e.tipo === 'coche') { const porDefecto = !e.color || e.color === 'auto' || String(e.color).toLowerCase() === '#e9e9ec', cv = { color: porDefecto ? colorAzar(x, z) : parseInt(String(e.color).replace('#', ''), 16), tipo: (!e.modelo || e.modelo === 'auto' || (porDefecto && e.modelo === 'hatch')) ? modeloAzar(x, z) : e.modelo }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true }), a = e.rot !== undefined ? e.rot * Math.PI / 180 : Math.atan2(tz, tx); if (cine) { c.group = new THREE.Group(); c.group.userData.calle = { color: cv.color, tipo: cv.tipo }; } placeCar(c.group, x, z, Math.cos(a), Math.sin(a)); rectSegs(x, z, Math.cos(a), Math.sin(a), c.L || 4, c.W || 1.8); }
    else if (e.tipo === 'paja' && NC === 891 && ni > 580 && ni < 792) return; else userRest.push(e); // en el casco, sin paja
  });
  if (cine && NC === 891 && on('personas')) for (let k = 0; k < 9; k++) { const [x, z] = side(638 + k * 0.85 | 0, 1, 5.3 + hash(k, 811) * 1.5), [tx, tz] = tan(638 + k * 0.85 | 0), j = (hash(k, 812) - 0.5) * 3, px = x + tx * j, pz = z + tz * j; if (dSeg(px, pz) > 0.7) addP(px, pz, Math.atan2(tz, -tx) + (hash(k, 813) - 0.5) * 0.5, { user: true, wave: k % 4 !== 3 }); } // animando delante del Ayuntamiento
  AGENTES.forEach((a, k) => { addP(a.x + (-a.s * a.tz) * 0.1, a.z + (a.s * a.tx) * 0.1, Math.atan2(a.s * a.tz, -a.s * a.tx), { shirt: 0x2f5d3a, pants: 0x2f5d3a, wave: false, hat: true, u: a.u }); });
  if (NC === 891 && on('personas')) { // público entre los coches de la grava, y dos sanitarios junto a la ambulancia
    for (let k = 0; k < 16; k++) { const u = [757.9, 758.1, 760.75, 760.95, 760.85, 761.0, 764.2, 764.35, 764.5, 764.7, 758.2, 760.9, 764.3, 764.6, 764.9, 758.0][k], d = [6.4, 7.5, 6.6, 7.5, 9.2, 10.4, 6.6, 7.8, 9.0, 7.2, 10.2, 11.6, 10.2, 10.8, 9.5, 8.8][k], [x, z, ax, az] = enU(u, d); addP(x, z, Math.atan2(-az, ax) + (hash(k, 823) - 0.5) * 0.7, { user: true, wave: false }); PEOPLE[PEOPLE.length - 1].sos = true; }
    for (const [u, d] of [[763.35, 7.1], [761.6, 7.6]]) { const [x, z, ax, az] = enU(u, d); addP(x, z, Math.atan2(-az, ax) + 0.3, { user: true, wave: false, shirt: 0xe8c81a, pants: 0x1c3566 }); PEOPLE[PEOPLE.length - 1].sos = true; }
    const quietos = coches.map((g) => [g.position.x, g.position.z, g.matrix.elements[0], g.matrix.elements[2], sos3d.some((s) => s.tipo === 'samur' && Math.hypot(s.m.elements[12] - g.position.x, s.m.elements[14] - g.position.z) < 0.5) ? 3.4 : 2.5]);
    const enSenda = (x, z) => { const a = enU(449.1, 5.7), b = enU(445.3, 17.5), dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), s = enU(450.1, 5.4); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 1.5 || Math.hypot(x - s[0], z - s[1]) < 2.2; }; // la escalera de la Senda de la Glorieta y su cartel, sin nadie encima
    for (let i = PEOPLE.length - 1; i >= 0; i--) { const p = PEOPLE[i]; if (NC === 891 && enSenda(p.x, p.z) || quiosco && (Math.abs((p.x - 90) * 0.948 + (p.z + 15.2) * 0.319) < 2.9 && Math.abs((p.z + 15.2) * 0.948 - (p.x - 90) * 0.319 - 3) < 5.2 || Math.hypot(p.x - 83.6, p.z + 19.4) < 2.6) || accidente && (Math.hypot(p.x - accidente.x, p.z - accidente.z) < 9.5 || Math.hypot(p.x - accidente.gente[0][1], p.z - accidente.gente[0][2]) < 6.5 || accidente.gente.some((g) => Math.hypot(p.x - g[1], p.z - g[2]) < 1.3)) || enGrava(p.x, p.z) && quietos.some(([x, z, a, b, l]) => { const dx = p.x - x, dz = p.z - z; return Math.abs(dx * a + dz * b) < l && Math.abs(dz * a - dx * b) < 1.45; }) || enGrava(p.x, p.z) && !p.sos && (hash(i, 829) < 0.6 || sos3d.some((s) => { const dx = p.x - s.m.elements[12], dz = p.z - s.m.elements[14]; return Math.hypot(dx, dz) < (s.tipo === 'samur' ? 7 : 5.5); }))) PEOPLE.splice(i, 1); } // nadie metido dentro de un coche
  }
  PEOPLE.forEach((p, i) => { const v = enBox(p.x, p.z, 1.6); if (!v) return; const u = 874.5 + ((v.u - 866) * 1.9 + hash(i, 831) * 6) % 11, [x, z] = boxXZ(u, 13.6 + hash(i, 832) * 3.4), [a, b] = boxXZ(u, 7); p.x = x; p.z = z; p.rot = Math.atan2(a - x, b - z); }); // el público que caía dentro del BOX lo mira desde la ladera
  const N = PEOPLE.length; info.personas = N; let golpea = null; const deco = { hierba: [], rocas: [], gente: [] }; // lo que se puede quitar sin cambiar los choques
  if (N && !cine) {
    const mkI = (geo, n) => { const m = new THREE.InstancedMesh(geo, lamb(0xffffff, { r: 0.9 }), n); m.castShadow = REAL; scene.add(m); return m; };
    const legs = mkI(new THREE.CylinderGeometry(0.15, 0.17, 0.82, 8).translate(0, 0.41, 0), N), torso = mkI(new THREE.CylinderGeometry(0.2, 0.23, 0.66, 8).translate(0, 1.15, 0), N), head = mkI(new THREE.SphereGeometry(0.155, 10, 8).translate(0, 1.64, 0), N), arms = mkI(new THREE.CylinderGeometry(0.05, 0.05, 0.56, 6).translate(0, -0.28, 0), N * 2), hatN = PEOPLE.filter((q) => q.hat).length, hats = mkI(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 10).translate(0, 1.8, 0), Math.max(1, hatN));
    // versión de pocas caras de cada pieza, para equipos justos (mismo sitio y mismos golpes)
    const cil = (r1, r2, h, y) => new THREE.CylinderGeometry(r1, r2, h, 5).translate(0, y, 0);
    deco.gente.push([legs, cil(0.15, 0.17, 0.82, 0.41)], [torso, cil(0.2, 0.23, 0.66, 1.15)], [head, new THREE.SphereGeometry(0.155, 6, 4).translate(0, 1.64, 0)], [arms, cil(0.05, 0.05, 0.56, -0.28)]);
    deco.gente.forEach((p) => p.push(p[0].geometry));
    const base = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), am = new THREE.Matrix4(), loc = new THREE.Matrix4(), c = new THREE.Color(); const bases = []; let hi = 0;
    PEOPLE.forEach((p, i) => {
      base.compose(v.set(p.x, ground(p.x, p.z), p.z), q.setFromEuler(e.set(0, p.rot, 0)), sc.set(p.s, p.s, p.s)); bases.push(base.clone());
      legs.setMatrixAt(i, base); torso.setMatrixAt(i, base); head.setMatrixAt(i, base); legs.setColorAt(i, c.set(p.pants)); torso.setColorAt(i, c.set(p.shirt)); head.setColorAt(i, c.set(p.skin)); arms.setColorAt(i * 2, c.set(p.shirt)); arms.setColorAt(i * 2 + 1, c.set(p.shirt));
      if (p.hat) { hats.setMatrixAt(hi, base); hats.setColorAt(hi, c.set(0x1b3a24)); hi++; }
    });
    const setArms = (i, a1, a2) => { const b = bases[i]; loc.compose(v.set(-0.26, 1.4, 0), q.setFromEuler(e.set(0, 0, a1)), sc.set(1, 1, 1)); am.multiplyMatrices(b, loc); arms.setMatrixAt(i * 2, am); loc.compose(v.set(0.26, 1.4, 0), q.setFromEuler(e.set(0, 0, a2)), sc.set(1, 1, 1)); am.multiplyMatrices(b, loc); arms.setMatrixAt(i * 2 + 1, am); };
    PEOPLE.forEach((p, i) => setArms(i, 0.12, -0.12)); arms.instanceMatrix.needsUpdate = true;
    const wavers = PEOPLE.map((p, i) => (p.wave ? i : -1)).filter((i) => i >= 0);
    upd.push((t) => { wavers.forEach((i) => { if (vuelo.has(i)) return; const p = PEOPLE[i]; setArms(i, 0.12, -(2.45 + Math.sin(t * 6 + p.ph) * 0.45)); }); arms.instanceMatrix.needsUpdate = true; });
    // ---- atropellos: la persona sale despedida (parábola con giros) y queda tumbada en el suelo
    const CEL = 6, grid = new Map(); PEOPLE.forEach((p, i) => { const k = Math.floor(p.x / CEL) + ',' + Math.floor(p.z / CEL); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    const hatIdx = new Map(); { let hh = 0; PEOPLE.forEach((p, i) => { if (p.hat) hatIdx.set(i, hh++); }); }
    const mm = new THREE.Matrix4(), q2 = new THREE.Quaternion(), e2 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), piv = new THREE.Matrix4().makeTranslation(0, -0.85, 0), l2 = new THREE.Matrix4(), a2 = new THREE.Matrix4();
    function poner(i, F, brazos) {
      const p = PEOPLE[i]; mm.compose(v3.set(F.x, F.y + 0.85, F.z), q2.setFromEuler(e2.set(F.rx, F.ry, F.rz, 'YXZ')), s3.set(p.s, p.s, p.s)); mm.multiply(piv);
      legs.setMatrixAt(i, mm); torso.setMatrixAt(i, mm); head.setMatrixAt(i, mm); if (hatIdx.has(i)) hats.setMatrixAt(hatIdx.get(i), mm);
      for (let k = 0; k < 2; k++) { l2.compose(v3.set(k ? 0.26 : -0.26, 1.4, 0), q2.setFromEuler(e2.set(0, 0, brazos * (k ? -1 : 1))), one); a2.multiplyMatrices(mm, l2); arms.setMatrixAt(i * 2 + k, a2); }
      legs.instanceMatrix.needsUpdate = torso.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true; if (hatIdx.has(i)) hats.instanceMatrix.needsUpdate = true;
    }
    var vuelo = new Map(); let lastT = 0;
    upd.push((t) => { const dt = Math.min(0.05, lastT ? t - lastT : 0.016); lastT = t; vuelo.forEach((F, i) => {
      if (F.estado !== 'vuela') return; F.vy -= 9.8 * dt; F.x += F.vx * dt; F.y += F.vy * dt; F.z += F.vz * dt; F.rx += F.wx * dt; F.ry += F.wy * dt; F.rz += F.wz * dt; const gy = ground(F.x, F.z);
      if (F.y <= gy) { if (F.vy < -2.5 && F.rebotes < 2) { F.y = gy; F.vy = -F.vy * 0.3; F.vx *= 0.6; F.vz *= 0.6; F.wx *= 0.5; F.wy *= 0.5; F.wz *= 0.5; F.rebotes++; } else { F.estado = 'quieto'; F.y = gy - 0.85 + 0.2; F.rx = Math.PI / 2 * (hash(i, 77) < 0.5 ? 1 : -1); F.rz = 0; } }
      poner(i, F, F.estado === 'vuela' ? 2.6 : 0.4);
    }); });
    golpea = (cx, cz, vx, vz, sp) => { // devuelve las posiciones [x,z] de las personas alcanzadas
      const out = []; if (sp < 2.2) return out; const L = Math.hypot(vx, vz) || 1, dx = vx / L, dz = vz / L;
      for (const off of [1.2, -0.9]) { const px = cx + dx * off, pz = cz + dz * off, ci = Math.floor(px / CEL), cj = Math.floor(pz / CEL);
        for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) for (const i of grid.get(a + ',' + b) || []) {
          if (vuelo.has(i)) continue; const p = PEOPLE[i], d = Math.hypot(p.x - px, p.z - pz); if (d > 1.5) continue;
          const v = sp * 1.15 + 3; vuelo.set(i, { estado: 'vuela', rebotes: 0, x: p.x, y: ground(p.x, p.z), z: p.z, vx: dx * v * 0.85 + (p.x - px) * 2.5, vz: dz * v * 0.85 + (p.z - pz) * 2.5, vy: 4.5 + sp * 0.32, rx: 0, ry: p.rot, rz: 0, wx: (Math.random() - 0.5) * 9, wy: (Math.random() - 0.5) * 7, wz: (Math.random() - 0.5) * 12 });
          out.push([p.x, p.z]);
        } }
      return out;
    };
  }

  // ---- hierba y rocas (solo estilo realista)
  if (REAL) {
    const gt = txt(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let b = 0; b < 16; b++) { const x = 6 + hash(b, 1) * 52, hh = 26 + hash(b, 2) * 34, lean = (hash(b, 3) - 0.5) * 18; g.strokeStyle = `hsl(${78 + hash(b, 4) * 30},${42 + hash(b, 5) * 20}%,${26 + hash(b, 6) * 22}%)`; g.lineWidth = 2.2 + hash(b, 7) * 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + lean * 0.4, 64 - hh * 0.6, x + lean, 64 - hh); g.stroke(); } });
    const pts = []; for (let i = 0; i < NC && on('hierba'); i += 2) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const d = 4.8 + hash(i * 2 + k, 91 + s) * 22, [px, pz] = side(i, s, d), jx = (hash(i, 92 + k) - 0.5) * 6, [tx, tz] = tan(i), qx = px + tx * jx, qz = pz + tz * jx; if (onRoad(qx, qz) || dSeg(qx, qz) < 1.4) continue; pts.push([qx, qz, 0.8 + hash(i + k, 93) * 0.9, hash(i, 94 + k) * 6.28]); }
    const gm = new THREE.MeshStandardMaterial({ map: gt, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, metalness: 0 }), g1 = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.05).translate(0, 0.52, 0), gm, pts.length), g2 = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.05).translate(0, 0.52, 0).rotateY(Math.PI / 2), gm, pts.length), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), cc = new THREE.Color();
    pts.forEach(([x, z, s, r], i) => { m4.compose(new THREE.Vector3(x, ground(x, z) - 0.02, z), qq.setFromEuler(ee.set(0, r, 0)), new THREE.Vector3(s, s, s)); g1.setMatrixAt(i, m4); g2.setMatrixAt(i, m4); cc.setHSL(0.24 + hash(i, 95) * 0.05, 0.35, 0.62 + hash(i, 96) * 0.4); g1.setColorAt(i, cc); g2.setColorAt(i, cc); });
    scene.add(g1, g2); deco.hierba.push(g1, g2); info.hierba = pts.length;
    const rg = new THREE.IcosahedronGeometry(1, 1), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const k = 0.8 + hash(i * 7 + (Math.round(rp.getX(i) * 100) | 0), 5) * 0.35; rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k); } rg.computeVertexNormals();
    const rocks = []; for (let i = 0; i < NC && on('rocas'); i += 1) for (const s of [-1, 1]) { if (hash(i * 3, 100 + s) > 0.2) continue; const d = 6 + hash(i, 101 + s) * 26, [px, pz] = side(i, s, d); if (onRoad(px, pz) || dSeg(px, pz) < 2.5 || enGrava(px, pz)) continue; rocks.push([px, pz, 0.5 + hash(i, 102) * 1.5, hash(i, 103) * 6.28]); }
    rocasCine = rocks; const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks.length);
    rocks.forEach(([x, z, s, r], i) => { m4.compose(new THREE.Vector3(x, ground(x, z) + s * 0.1, z), qq.setFromEuler(ee.set((hash(i, 104) - 0.5) * 0.4, r, (hash(i, 105) - 0.5) * 0.4)), new THREE.Vector3(s * (0.9 + hash(i, 106) * 0.7), s * (0.5 + hash(i, 107) * 0.5), s * (0.8 + hash(i, 108) * 0.6))); rm.setMatrixAt(i, m4); cc.setHSL(0.09, 0.08 + hash(i, 109) * 0.08, 0.34 + hash(i, 110) * 0.2); rm.setColorAt(i, cc); });
    rm.castShadow = rm.receiveShadow = true; if (!cine) scene.add(rm); deco.rocas.push(rm); info.rocas = rocks.length;
  }
  // vallas, carteles, árboles, rocas, paja y neumáticos del editor
  const sIdx = (sm) => idx(Math.round(sm / 4));
  const biond = [], arbolesUsr = [], bala = new THREE.CylinderGeometry(0.85, 0.85, 1.3, REAL ? 28 : 9).rotateZ(Math.PI / 2), rueda = REAL ? new THREE.TorusGeometry(0.30, 0.115, 14, 32).rotateX(Math.PI / 2) : null, mPaja = REAL ? X.pajaMat : lamb(0xd8b84a), mRueda = lamb(REAL ? 0x17181a : 0x222222);
  userRest.forEach((e) => {
    if (e.tipo === 'paja' || e.tipo === 'neumaticos') { const [lx, lz] = libre(e.x, e.z, 6); e = { ...e, x: lx, z: lz }; }
    if (e.tipo === 'valla') { const i1 = sIdx(e.s1), i2 = sIdx(e.s2), lado = e.lado === 'izq' ? -1 : 1, off = e.off || 4.3, n = ((i2 - i1) % NC + NC) % NC;
      for (let k = 0; k <= n; k += 2) { const i = idx(i1 + k), [x, z] = P(i), [tx, tz] = tan(i), px = x - lado * tz * off, pz = z + lado * tx * off; if (cine) { let mn = 1e9; for (const q of [-3.8, 0, 3.8]) for (let c = 0; c < NC; c++) mn = Math.min(mn, Math.hypot(CIR[c * 2] - px - tx * q, CIR[c * 2 + 1] - pz - tz * q)); if (mn < 3.6) continue; } const m = REAL ? null : new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.9, 0.3), lamb((k / 2) & 1 ? 0xd8261c : 0xf4f4f4, { r: 0.6 })); if (m) { m.position.set(px, ground(px, pz) + 0.5, pz); m.rotation.y = -Math.atan2(tz, tx); m.castShadow = true; scene.add(m); } else { const g1 = ground(px - tx * 3.8, pz - tz * 3.8), g2 = ground(px + tx * 3.8, pz + tz * 3.8), v = lado > 0; biond.push([px, (g1 + g2) / 2 + 0.58, pz, -Math.atan2(tz, tx) + (v ? Math.PI : 0), Math.atan2(g2 - g1, 7.6) * (v ? -1 : 1)]); } addSeg([px - tx * 3.8, pz - tz * 3.8, px + tx * 3.8, pz + tz * 3.8]); } }
    else if (e.tipo === 'cartel') { const ni = nearest(e.x, e.z), [tx, tz] = tan(ni), ratio = e.img ? (e.ratio || 8 / 3) : X.adRatio;
      let w, h; if (e.ancho && e.alto) { w = e.ancho; h = e.alto; } else if (e.ancho) { w = e.ancho; h = w / ratio; } else if (e.alto) { h = e.alto; w = h * ratio; } else { w = Math.min(9, 3.38 * ratio); h = w / ratio; }
      const mat = new THREE.MeshBasicMaterial({ map: e.img ? texturaDeImagen(e.img, 1024, Math.round(1024 / ratio)) : X.adTex, side: THREE.DoubleSide }), y = ground(e.x, e.z);
      if (REAL) X.crearCartel({ scene, w, h, mat, x: e.x + tx * 0.22, y: y + 2.4 + h / 2, z: e.z + tz * 0.22, hacia: [-tx, -tz], alSentido }); else { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); b.position.set(e.x, y + 2.4 + h / 2, e.z); b.lookAt(e.x - tx * 10, y + 2.4 + h / 2, e.z - tz * 10); scene.add(b); }
      [-(w / 2 - 0.5), w / 2 - 0.5].forEach((d) => { const qx = e.x - tz * d + tx * 0.22, qz = e.z + tx * d + tz * 0.22, pie = REAL ? ground(qx, qz) - 0.3 : ground(qx, qz), cima = REAL ? y + 2.36 + h : pie + 2.4 + h, q = new THREE.Mesh(new THREE.BoxGeometry(0.25, cima - pie, REAL ? 0.2 : 0.25), lamb(0x4a4a4a)); q.position.set(qx, (pie + cima) / 2, qz); if (REAL) q.rotation.y = Math.atan2(tx, tz); scene.add(q); /* girados con el panel y sin asomar por arriba */ }); }
    else if (e.tipo === 'arbol' && cine) arbolesUsr.push([e.x, ground(e.x, e.z), e.z, 8 * (e.tam || 1), Math.round(e.x) & 1, e.x * 1.7]);
    else if (e.tipo === 'arbol') { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 2, 8), lamb(0x5a4129)), c1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.2, 12), lamb(0x2f6a30)), c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.6, 12), lamb(0x38783a)); t.position.y = 1; c1.position.y = 3.6; c2.position.y = 6; g.add(t, c1, c2); const sc = e.tam || 1; g.scale.set(sc, sc, sc); g.position.set(e.x, ground(e.x, e.z), e.z); g.traverse((o) => { o.castShadow = REAL; }); scene.add(g); }
    else if (e.tipo === 'roca' && cine) rocasUsr.push([e.x, e.z, (e.tam || 1.2) * 1.05, e.x * 1.3]);
    else if (e.tipo === 'roca') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 0.95, flatShading: true })), sc = e.tam || 1.2; m.scale.set(sc * 1.2, sc * 0.7, sc); m.rotation.y = hash(Math.round(e.x), Math.round(e.z)) * 6; m.position.set(e.x, ground(e.x, e.z) + sc * 0.15, e.z); m.castShadow = true; scene.add(m); }
    else if (e.tipo === 'paja') { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(bala, mPaja); m.position.set(e.x + (k % 2) * 1.3 - 0.6, ground(e.x, e.z) + 0.55 + (k > 1 ? 1.0 : 0), e.z + (k > 0 ? 0.2 : 0)); m.castShadow = true; scene.add(m); } }
    else if (e.tipo === 'neumaticos') { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(rueda || new THREE.CylinderGeometry(0.62, 0.62, 0.45, 12), mRueda); m.position.set(e.x + (REAL ? (k - 1) * 0.03 : 0), ground(e.x, e.z) + (REAL ? 0.11 + k * 0.225 : 0.25 + k * 0.5), e.z); m.castShadow = true; scene.add(m); } }
  });
  if (biond.length) crearBiondas(scene, biond, X.galv);
  info.usuario = USR.length;
  layout.personas = PEOPLE.filter((q) => !q.u).map((q) => [Math.round(q.x), Math.round(q.z)]);
  info.bloques = juntaQuietos(scene, coches, luces);
  return { update(t) { upd.forEach((f) => f(t)); }, golpea: (...a) => (golpea ? golpea(...a) : []), info, layout, deco, PEOPLE, arbolesUsr, aparcados3d, sos3d, accidente, quiosco, enGrava, rocas: [...rocasCine.filter(([x, z]) => eje(x, z) > 6.2), ...rocasUsr].filter(([x, z]) => !enGrava(x, z)) };
}
