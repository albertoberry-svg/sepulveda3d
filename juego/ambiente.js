// Ambiente del circuito: espectadores tras las vallas, coches aparcados, coches de la Guardia Civil, hierba y rocas.
import * as THREE from 'three';
import { REAL, lamb } from './estilo.js?v=54';
import { buildCar } from './cars.js?v=61';
import { texturaDeImagen } from './extras.js?v=54';
import { juntaQuietos } from './junta.js?v=1';

export function buildAmbiente({ scene, CIR, NC, ground, hash, addSeg, X, onRoad, user }) {
  const { dSeg, P, tan, idx, fencePts } = X, upd = [], info = {}, layout = { aparcados: [], guardia: [], personas: [], vallas: fencePts.map((f) => [f.x, f.z]), carteles: X.adPts, paja: X.hayPts, neumaticos: X.tirePts };
  const AUTO = (user && user.automaticos) || {}, on = (k) => AUTO[k] !== false, USR = (user && user.elementos) || [], OC = (user && user.ocultar) || {}, RAD = { personas: 1.2, aparcados: 4, guardia: 5, carteles: 5 }, oc = (k, x, z) => (OC[k] || []).some(([a, b, r]) => Math.hypot(a - x, b - z) <= (r || RAD[k] || 3));
  const nearest = (x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < NC; i++) { const d = (CIR[i * 2] - x) ** 2 + (CIR[i * 2 + 1] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const COLORES = [0xf2f2f2, 0xcfd3d8, 0x8e9399, 0x2b2d31, 0x15161a, 0xb3201a, 0x1f4a8a, 0x2f6b3f, 0xc9b78a, 0xd97a1e, 0x7a1f2e, 0x4a6fa5, 0xe8c230, 0x5a3b2a, 0x9fb7c9];
  const colorAzar = (x, z, k = 0) => COLORES[Math.floor(hash(Math.round(x * 3) + k, Math.round(z * 3) + 11) * COLORES.length) % COLORES.length];
  const modeloAzar = (x, z) => { const h = hash(Math.round(x * 2) + 5, Math.round(z * 2) + 3); return h < 0.5 ? 'hatch' : h < 0.8 ? 'suv' : 'sport'; };
  const normalAt = (x, z) => { const e = 1.5; return new THREE.Vector3(-(ground(x + e, z) - ground(x - e, z)) / (2 * e), 1, -(ground(x, z + e) - ground(x, z - e)) / (2 * e)).normalize(); };
  function placeCar(g, x, z, tx, tz) { const up = normalAt(x, z), fw = new THREE.Vector3(tx, 0, tz); fw.addScaledVector(up, -fw.dot(up)).normalize(); const rt = new THREE.Vector3().crossVectors(fw, up).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fw, up, rt)); g.position.set(x, ground(x, z) + 0.09, z); scene.add(g); coches.push(g); }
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
    const cv = { color: colorAzar(px, pz), tipo: modeloAzar(px, pz) }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true });
    const yawN = (hash(i, 4) - 0.5) * 0.09; placeCar(c.group, px, pz, tx * Math.cos(yawN) - tz * Math.sin(yawN), tz * Math.cos(yawN) + tx * Math.sin(yawN)); rectSegs(px, pz, tx, tz, c.L || 4, c.W || 1.8); layout.aparcados.push([px, pz]); parked++; last = i;
  }
  info.aparcados = parked;

  // ---- coches de la Guardia Civil con la barra de luces azul parpadeando
  const txt = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const doorTex = txt(256, 48, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1f7a3d'; g.font = "900 34px 'Arial Black', Impact, system-ui, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GUARDIA CIVIL', w / 2, h / 2 + 1); });
  const AGENTES = [];
  function patrullaAt(px, pz, tx, tz, s, esU) {
    const c = buildCar({ id: 'gc', nombre: '', color: 0xf3f3f1, acento: 0x1f7a3d, tipo: 'suv', num: '', civil: true }), g = c.group, W = c.W || 1.95, roofY = c.roof || 1.6, belt = c.belt || 1;
    const green = lamb(0x1f7a3d, { r: 0.45, m: 0.2 }); [-1, 1].forEach((sd) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry((c.L || 4.3) * 0.62, 0.2, 0.025), green); b.position.set(0, 0.62, sd * (W / 2 + 0.045)); g.add(b);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.31), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true })); pl.position.set(-0.15, belt - 0.12, sd * (W / 2 + 0.06)); pl.rotation.y = sd > 0 ? 0 : Math.PI; g.add(pl);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, W * 0.64), lamb(0x15161a, { r: 0.5 })); bar.position.set(0.1, roofY + 0.2, 0); g.add(bar);
    const mA = new THREE.MeshBasicMaterial({ color: 0x0b1a3a }), mB = new THREE.MeshBasicMaterial({ color: 0x0b1a3a });
    luces.add(mA).add(mB); [[mA, -1], [mB, 1]].forEach(([m, sd]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, W * 0.27), m); l.position.set(0.1, roofY + 0.27, sd * W * 0.17); g.add(l); });
    upd.push((t) => { const ph = Math.floor(t * 5) % 2; mA.color.setHex(ph ? 0x0b1a3a : 0x4a8cff); mB.color.setHex(ph ? 0x4a8cff : 0x0b1a3a); });
    placeCar(g, px, pz, tx, tz); rectSegs(px, pz, tx, tz, c.L || 4.3, W);
    if (!esU) layout.guardia.push([px, pz]); AGENTES.push({ x: px - (-s * tz) * 0.35 + tx * 3.4, z: pz - (s * tx) * 0.35 + tz * 3.4, tx, tz, s, u: !!esU });
  }
  const patrulla = (i, s) => { const [px, pz, tx, tz] = side(i, s, 6.3); patrullaAt(px, pz, tx, tz, s); };
  let pc = 0; const want = on('guardia') ? [6, Math.floor(NC * 0.5)] : []; want.forEach((w, k) => { for (let d = 0; d < 60; d++) { const i = idx(w + d); let ok = true; for (let q = -6; q <= 6; q += 2) if (Math.abs(X.AA[idx(i + q)]) > 0.12) ok = false; if (!ok) continue; const [px, pz] = side(i, k ? -1 : 1, 6.3); if (dSeg(px, pz) < 3.2) continue; if (oc('guardia', px, pz)) break; patrulla(i, k ? -1 : 1); pc++; break; } });
  info.guardiaCivil = pc;

  // ---- espectadores tras las vallas (y en la salida)
  const skin = [0xf1c9a5, 0xe0ac82, 0xc68863, 0x8d5a3b], shirts = [0xd8261c, 0x2f6fd0, 0xf2c230, 0x3f8f4a, 0xf4f4f4, 0x15151a, 0xe86aa0, 0xff8a1f, 0x7a4bb0], pants = [0x2b3a55, 0x2a2a2e, 0x5a4a3a, 0x6b7a8a];
  const PEOPLE = []; const pick = (a, h) => a[Math.floor(h * a.length) % a.length];
  const addP = (x, z, rot, o = {}) => { if (!o.user && oc('personas', x, z)) return; const n = PEOPLE.length; PEOPLE.push({ u: !!(o.user || o.u), x, z, rot, s: 0.92 + hash(n, 1) * 0.22, shirt: o.shirt !== undefined ? o.shirt : pick(shirts, hash(n, 2)), pants: o.pants !== undefined ? o.pants : pick(pants, hash(n, 3)), skin: pick(skin, hash(n, 4)), wave: o.wave !== undefined ? o.wave : hash(n, 5) < 0.4, ph: hash(n, 6) * 6.28, hat: !!o.hat }); };
  fencePts.forEach((f, k) => {
    if (!on('personas') || hash(k, 31) > 0.7) return; const cnt = 2 + Math.floor(hash(k, 32) * 4);
    for (let j = 0; j < cnt; j++) { const t = (j - (cnt - 1) / 2) * 0.95 + (hash(k, 40 + j) - 0.5) * 0.5, d = 1.5 + (j % 2) * 0.9 + hash(k, 50 + j) * 0.8, px = f.x + f.ox * d + f.tx * t, pz = f.z + f.oz * d + f.tz * t; if (dSeg(px, pz) < 1.0 || onRoad(px, pz)) continue; addP(px, pz, Math.atan2(-f.ox, -f.oz) + (hash(k, 60 + j) - 0.5) * 0.5); }
  });
  if (on('personas')) { const [x0, z0] = P(0), [tx, tz] = tan(0); for (let j = 0; j < 26; j++) { const sd = j % 2 ? 1 : -1, t = (Math.floor(j / 2) - 6.5) * 1.5 + (hash(j, 70) - 0.5), d = 7.8 + hash(j, 71) * 3.2, px = x0 - sd * tz * d + tx * t, pz = z0 + sd * tx * d + tz * t; if (dSeg(px, pz) < 1.2 || onRoad(px, pz)) continue; addP(px, pz, Math.atan2(sd * tz, -sd * tx), { wave: hash(j, 72) < 0.6 }); } }
  // ---- elementos colocados con el editor (elementos.json)
  const userRest = [];
  USR.forEach((e) => {
    const x = e.x, z = e.z, ni = nearest(x, z), [tx, tz] = tan(ni), rd = Math.atan2(CIR[ni * 2] - x, CIR[ni * 2 + 1] - z);
    if (e.tipo === 'persona') { const n = Math.max(1, Math.min(40, e.n || 5)); for (let j = 0; j < n; j++) { const a = hash(j, 200 + ni) * 6.283, r = Math.sqrt(hash(j, 201 + ni)) * (0.6 + n * 0.22); addP(x + Math.cos(a) * r, z + Math.sin(a) * r, rd + (hash(j, 202) - 0.5) * 0.7, { user: true, wave: e.saluda === false ? false : hash(j, 203) < 0.5 }); } }
    else if (e.tipo === 'guardia') { const sd = ((CIR[ni * 2] - x) * -tz + (CIR[ni * 2 + 1] - z) * tx) > 0 ? -1 : 1; patrullaAt(x, z, e.rot !== undefined ? Math.cos(e.rot * Math.PI / 180) : tx, e.rot !== undefined ? Math.sin(e.rot * Math.PI / 180) : tz, sd, true); }
    else if (e.tipo === 'coche') { const porDefecto = !e.color || e.color === 'auto' || String(e.color).toLowerCase() === '#e9e9ec', cv = { color: porDefecto ? colorAzar(x, z) : parseInt(String(e.color).replace('#', ''), 16), tipo: (!e.modelo || e.modelo === 'auto' || (porDefecto && e.modelo === 'hatch')) ? modeloAzar(x, z) : e.modelo }, c = buildCar({ id: 'civ', nombre: '', color: cv.color, acento: 0x1a1a1a, tipo: cv.tipo, num: '', civil: true }), a = e.rot !== undefined ? e.rot * Math.PI / 180 : Math.atan2(tz, tx); placeCar(c.group, x, z, Math.cos(a), Math.sin(a)); rectSegs(x, z, Math.cos(a), Math.sin(a), c.L || 4, c.W || 1.8); }
    else userRest.push(e);
  });
  AGENTES.forEach((a, k) => { addP(a.x + (-a.s * a.tz) * 0.1, a.z + (a.s * a.tx) * 0.1, Math.atan2(a.s * a.tz, -a.s * a.tx), { shirt: 0x2f5d3a, pants: 0x2f5d3a, wave: false, hat: true, u: a.u }); });
  const N = PEOPLE.length; info.personas = N; let golpea = null; const deco = { hierba: [], rocas: [], gente: [] }; // lo que se puede quitar sin cambiar los choques
  if (N) {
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
    const rocks = []; for (let i = 0; i < NC && on('rocas'); i += 1) for (const s of [-1, 1]) { if (hash(i * 3, 100 + s) > 0.2) continue; const d = 6 + hash(i, 101 + s) * 26, [px, pz] = side(i, s, d); if (onRoad(px, pz) || dSeg(px, pz) < 2.5) continue; rocks.push([px, pz, 0.5 + hash(i, 102) * 1.5, hash(i, 103) * 6.28]); }
    const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks.length);
    rocks.forEach(([x, z, s, r], i) => { m4.compose(new THREE.Vector3(x, ground(x, z) + s * 0.1, z), qq.setFromEuler(ee.set((hash(i, 104) - 0.5) * 0.4, r, (hash(i, 105) - 0.5) * 0.4)), new THREE.Vector3(s * (0.9 + hash(i, 106) * 0.7), s * (0.5 + hash(i, 107) * 0.5), s * (0.8 + hash(i, 108) * 0.6))); rm.setMatrixAt(i, m4); cc.setHSL(0.09, 0.08 + hash(i, 109) * 0.08, 0.34 + hash(i, 110) * 0.2); rm.setColorAt(i, cc); });
    rm.castShadow = rm.receiveShadow = true; scene.add(rm); deco.rocas.push(rm); info.rocas = rocks.length;
  }
  // vallas, carteles, árboles, rocas, paja y neumáticos del editor
  const sIdx = (sm) => idx(Math.round(sm / 4));
  userRest.forEach((e) => {
    if (e.tipo === 'valla') { const i1 = sIdx(e.s1), i2 = sIdx(e.s2), lado = e.lado === 'izq' ? -1 : 1, off = e.off || 4.3, n = ((i2 - i1) % NC + NC) % NC;
      for (let k = 0; k <= n; k += 2) { const i = idx(i1 + k), [x, z] = P(i), [tx, tz] = tan(i), px = x - lado * tz * off, pz = z + lado * tx * off, m = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.9, 0.3), lamb((k / 2) & 1 ? 0xd8261c : 0xf4f4f4, { r: 0.6 })); m.position.set(px, ground(px, pz) + 0.5, pz); m.rotation.y = -Math.atan2(tz, tx); m.castShadow = true; scene.add(m); addSeg([px - tx * 3.8, pz - tz * 3.8, px + tx * 3.8, pz + tz * 3.8]); } }
    else if (e.tipo === 'cartel') { const ni = nearest(e.x, e.z), [tx, tz] = tan(ni), ratio = e.img ? (e.ratio || 8 / 3) : X.adRatio;
      let w, h; if (e.ancho && e.alto) { w = e.ancho; h = e.alto; } else if (e.ancho) { w = e.ancho; h = w / ratio; } else if (e.alto) { h = e.alto; w = h * ratio; } else { w = Math.min(9, 3.38 * ratio); h = w / ratio; }
      const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: e.img ? texturaDeImagen(e.img, 1024, Math.round(1024 / ratio)) : X.adTex, side: THREE.DoubleSide })), y = ground(e.x, e.z);
      b.position.set(e.x, y + 2.4 + h / 2, e.z); b.lookAt(e.x - tx * 10, y + 2.4 + h / 2, e.z - tz * 10); scene.add(b);
      [-(w / 2 - 0.5), w / 2 - 0.5].forEach((d) => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4 + h, 0.25), lamb(0x4a4a4a)), qx = e.x - tz * d + tx * 0.22, qz = e.z + tx * d + tz * 0.22; q.position.set(qx, ground(qx, qz) + (2.4 + h) / 2, qz); scene.add(q); }); }
    else if (e.tipo === 'arbol') { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 2, 8), lamb(0x5a4129)), c1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.2, 12), lamb(0x2f6a30)), c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.6, 12), lamb(0x38783a)); t.position.y = 1; c1.position.y = 3.6; c2.position.y = 6; g.add(t, c1, c2); const sc = e.tam || 1; g.scale.set(sc, sc, sc); g.position.set(e.x, ground(e.x, e.z), e.z); g.traverse((o) => { o.castShadow = REAL; }); scene.add(g); }
    else if (e.tipo === 'roca') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 0.95, flatShading: true })), sc = e.tam || 1.2; m.scale.set(sc * 1.2, sc * 0.7, sc); m.rotation.y = hash(Math.round(e.x), Math.round(e.z)) * 6; m.position.set(e.x, ground(e.x, e.z) + sc * 0.15, e.z); m.castShadow = true; scene.add(m); }
    else if (e.tipo === 'paja') { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.3, 9).rotateZ(Math.PI / 2), lamb(0xd8b84a)); m.position.set(e.x + (k % 2) * 1.3 - 0.6, ground(e.x, e.z) + 0.55 + (k > 1 ? 1.0 : 0), e.z + (k > 0 ? 0.2 : 0)); m.castShadow = true; scene.add(m); } }
    else if (e.tipo === 'neumaticos') { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.45, 12), lamb(0x222222)); m.position.set(e.x, ground(e.x, e.z) + 0.25 + k * 0.5, e.z); m.castShadow = true; scene.add(m); } }
  });
  info.usuario = USR.length;
  layout.personas = PEOPLE.filter((q) => !q.u).map((q) => [Math.round(q.x), Math.round(q.z)]);
  info.bloques = juntaQuietos(scene, coches, luces);
  return { update(t) { upd.forEach((f) => f(t)); }, golpea: (...a) => (golpea ? golpea(...a) : []), info, layout, deco };
}
