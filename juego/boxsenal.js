// Señalización del BOX (Alberto, 25-12-2026: «tiene que estar mejor señalizada la entrada»): pórtico sobre la calzada, avisos a 100 y 50 m, banderolas,
// letras en el suelo y un camino de flechas que se mueve hacia la marca. Lo llama box.js.
import * as THREE from 'three';

// «PARQUE DE / ASISTENCIA» en dos líneas, encajado en un ancho y un alto (Alberto, 25-12-2026: nada de «BOX»)
export function rotula(x, letra, cx, cy, w, h, estira = 1) {
  x.save(); x.translate(cx, cy); x.scale(1, estira); x.textAlign = 'center'; x.textBaseline = 'middle'; const H = h / estira;
  for (const [t, y, alto] of [['PARQUE DE', -0.28, 0.36], ['ASISTENCIA', 0.20, 0.60]]) { x.font = `900 100px ${letra}`; const s = Math.min(alto * H / 74, w / x.measureText(t).width); x.save(); x.translate(0, y * H); x.scale(Math.min(s, w / x.measureText(t).width), s); x.fillText(t, 0, 4); x.restore(); }
  x.restore();
}

export const PORTICO = 861.4; // punto del circuito
export function crearSenales({ G, PL, ground, addSeg, LIGERO, lienzo, letra, alfombra, pinta, gasta }) {
  const base = (u, d) => { const c = PL.boxXZ(u, d), a = PL.boxXZ(u, d + 1), b = PL.boxXZ(u, d - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = new THREE.Vector3((b[0] - a[0]) / l, 0, (b[1] - a[1]) / l), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(r, up); return new THREE.Matrix4().makeBasis(r, up, z).setPosition(c[0], ground(...c), c[1]); }; // x a la derecha del piloto, z hacia él
  const pos = [], nor = [], col = [], K = new THREE.Color(), hierro = []; // todo lo de hierro, en una sola malla
  const caja = (M, x, y, z, a, b, c, color) => { const g = new THREE.BoxGeometry(a, b, c).toNonIndexed(); g.translate(x, y, z); g.applyMatrix4(M); K.set(color); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(K.r, K.g, K.b); g.dispose(); };
  const choca = (u, d, w = 0.16) => { const a = PL.boxXZ(u, d - w), b = PL.boxXZ(u, d + w); addSeg([a[0], a[1], b[0], b[1]]); };
  const AM = '#ffc800', NE = '#101214';
  const flecha = (x, cx, cy, r, giro) => { x.save(); x.translate(cx, cy); x.rotate(giro); x.beginPath(); [[-0.17, 0.95], [0.17, 0.95], [0.17, -0.05], [0.62, -0.05], [0, -0.95], [-0.62, -0.05], [-0.17, -0.05]].forEach(([a, b], i) => (i ? x.lineTo(a * r, b * r) : x.moveTo(a * r, b * r))); x.fill(); x.restore(); };
  const placa = (M, w, h, y, z, tex, luz) => { const g = new THREE.PlaneGeometry(w, h); g.translate(0, y, z); g.applyMatrix4(M); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: luz })); m.name = 'box_senal'; G.add(m); return m; };
  const q = LIGERO ? 0.5 : 1;

  // ---- pórtico: PARQUE DE ASISTENCIA a la izquierda, META de frente
  const M = base(PORTICO, 0), dl = 5.15, dr = -4.9, alto = 6.5;
  for (const d of [dl, dr]) { const B = base(PORTICO, d), y0 = B.elements[13] - M.elements[13]; for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) caja(M, -d + x, (alto + y0) / 2, z, 0.06, alto - y0, 0.06, '#b9bec4'); for (let y = y0 + 0.4; y < alto; y += 0.55) { caja(M, -d, y, 0.17, 0.34, 0.035, 0.035, '#9ba1a8'); caja(M, -d, y, -0.17, 0.34, 0.035, 0.035, '#9ba1a8'); caja(M, -d + 0.17, y, 0, 0.035, 0.035, 0.34, '#9ba1a8'); caja(M, -d - 0.17, y, 0, 0.035, 0.035, 0.34, '#9ba1a8'); }
    for (let i = 0; i < 5; i++) caja(M, -d, y0 + 0.15 + i * 0.3, 0, 0.46, 0.3, 0.46, i % 2 ? NE : AM); caja(M, -d, y0 + 0.02, 0, 0.9, 0.12, 0.9, '#6c7076'); choca(PORTICO, d, 0.3); }
  const an = dl - dr, xm = -(dl + dr) / 2; for (const [y, z] of [[alto, -0.17], [alto, 0.17], [alto - 0.34, -0.17], [alto - 0.34, 0.17]]) caja(M, xm, y, z, an + 0.34, 0.06, 0.06, '#b9bec4'); for (let x = -dl + 0.5; x < -dr; x += 0.55) caja(M, x, alto - 0.17, 0.17, 0.035, 0.34, 0.035, '#9ba1a8');
  const tP = lienzo(1536 * q, 312 * q, (x, w, h) => { const c = w * 0.70; x.fillStyle = AM; x.fillRect(0, 0, c, h); x.fillStyle = '#0f6b3a'; x.fillRect(c, 0, w - c, h); x.textBaseline = 'middle'; x.fillStyle = NE; const b = h * 0.05; x.fillRect(b, b, c - 2 * b, b * 0.7); x.fillRect(b, h - b * 1.7, c - 2 * b, b * 0.7); flecha(x, h * 0.62, h * 0.5, h * 0.36, -Math.PI / 2); rotula(x, letra, h * 1.02 + (c - h * 1.18) / 2, h * 0.51, c - h * 1.18, h * 0.74); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `900 ${h * 0.32}px ${letra}`; x.fillText('META', c + (w - c) * 0.40, h * 0.53); flecha(x, w - h * 0.24, h * 0.5, h * 0.24, 0); });
  const pw = 9.0, ph = 1.83; caja(M, xm, alto - 1.22, 0.16, pw + 0.12, ph + 0.12, 0.08, NE); placa(M, pw, ph, alto - 1.22, 0.215, tP, 0.55).position.set(0, 0, 0); { const m = G.children[G.children.length - 1], v = new THREE.Vector3(xm, 0, 0).transformDirection(M).multiplyScalar(Math.abs(xm)); m.position.copy(v); }
  // dos focos ámbar que se turnan, uno a cada lado del rótulo
  const mF = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffa000 })); [xm - pw / 2 - 0.28, xm - pw / 2 + 0.0 + pw + 0.28].forEach((x, i) => { const g = new THREE.CircleGeometry(0.2, 20); g.translate(x, alto - 1.22, 0.22); g.applyMatrix4(M); caja(M, x, alto - 1.22, 0.14, 0.5, 0.5, 0.1, NE); const m = new THREE.Mesh(g, mF[i]); m.name = 'box_ambar'; G.add(m); });

  // ---- avisos a 100 y 50 m de la entrada
  const aviso = (m) => lienzo(512 * q, 384 * q, (x, w, h) => { x.fillStyle = AM; x.fillRect(0, 0, w, h); x.strokeStyle = NE; x.lineWidth = w * 0.025; x.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07); x.fillStyle = NE; x.textAlign = 'center'; x.textBaseline = 'middle'; rotula(x, letra, w * 0.5, h * 0.35, w * 0.84, h * 0.46); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * 0.25}px ${letra}`; x.fillText(m + ' m', w * 0.63, h * 0.74); flecha(x, w * 0.17, h * 0.74, h * 0.15, -Math.PI / 2); });
  for (const [u, d, m] of [[842, -5.6, 100], [854.5, -5.6, 50]]) { const B = base(u, d); for (const x of [-0.85, 0.85]) caja(B, x, 1.5, 0, 0.08, 3.0, 0.08, '#8d9399'); caja(B, 0, 2.45, 0.03, 2.70, 2.03, 0.04, NE); placa(B, 2.6, 1.95, 2.45, 0.055, aviso(m), 0.4); choca(u, d, 0.95); }

  // ---- banderolas a lo largo de la entrada
  const tB = lienzo(128 * q, 512 * q, (x, w, h) => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, h * 0.02, w, h * 0.2); x.lineTo(w, h * 0.92); x.lineTo(0, h); x.closePath(); x.fillStyle = AM; x.fill(); x.clip(); x.fillStyle = NE; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(i * w / 4, h * 0.84 + j * h * 0.05, w / 4, h * 0.05); x.translate(w * 0.5, h * 0.52); x.rotate(-Math.PI / 2); rotula(x, letra, 0, 0, h * 0.58, w * 0.80); });
  const mB = new THREE.MeshStandardMaterial({ map: tB, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: tB, emissiveIntensity: 0.3 }), B3 = [];
  for (const [u, d] of [[866.4, 5.5], [868.7, 7.0], [871.0, 8.9]]) { const B = base(u, d); caja(B, 0, 2.0, 0, 0.045, 4.0, 0.045, '#d5d8db'); caja(B, 0, 0.04, 0, 0.6, 0.08, 0.6, '#3a3d42'); const g = new THREE.PlaneGeometry(0.85, 3.2, 4, 1), m = new THREE.Mesh(g, mB); g.translate(0.45, 2.45, 0); m.name = 'box_bandera'; m.applyMatrix4(B); m.updateMatrixWorld(true); m.userData.g = m.rotation.y; m.castShadow = true; G.add(m); B3.push(m); choca(u, d, 0.12); }

  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 })); m.name = 'box_hierro'; m.castShadow = m.receiveShadow = true; G.add(m); }

  // ---- suelo: letras grandes en el carril y camino de flechas hasta la marca
  { const a = PL.boxXZ(850, 1.55), b = PL.boxXZ(851, 1.55), t = lienzo(384 * q, 1024 * q, (x, w, h) => { x.fillStyle = '#ffd21a'; rotula(x, letra, w / 2, h / 2, w * 0.96, h * 0.92, 4); gasta(x, w, h, 200); }); alfombra(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), 3.0, 8.4, new THREE.MeshStandardMaterial({ map: t, ...pinta, opacity: 0.95 }), 8, 24, 0.075); } // 7,5 cm: con menos, de cerca se hunde en el asfalto
  const tF = lienzo(128 * q, 128 * q, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); [[0.06, 0.62], [0.5, 0.16], [0.94, 0.62], [0.94, 0.90], [0.5, 0.44], [0.06, 0.90]].forEach(([a, b], i) => (i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h))); x.fill(); }); tF.wrapS = THREE.ClampToEdgeWrapping; tF.wrapT = THREE.RepeatWrapping;
  const mC = new THREE.MeshStandardMaterial({ map: tF, color: 0xffc400, emissive: 0xffb000, emissiveMap: tF, emissiveIntensity: 0.5, ...pinta });
  { const R = [[856, 1.55], [860, 1.6], [864, 1.9], [867, 3.0], [870, 4.9], [873, 6.4], [875.4, 7.15], [878.7, 7.25]], c = new THREE.CatmullRomCurve3(R.map(([u, d]) => { const p = PL.boxXZ(u, d); return new THREE.Vector3(p[0], 0, p[1]); }), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.5), P = [], U = [], I = [], v = new THREE.Vector3(), t = new THREE.Vector3(), w = 0.95;
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, v); c.getTangentAt(i / n, t); for (let j = 0; j <= 4; j++) { const s = (j / 4 - 0.5) * 2 * w, x = v.x - t.z * s, z = v.z + t.x * s; P.push(x, ground(x, z) + 0.075, z); U.push(j / 4, i / n * L / 2.6); } if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } const m = new THREE.Mesh(g, mC); m.name = 'box_camino'; m.userData.pinta = true; m.renderOrder = 2; m.receiveShadow = true; G.add(m); }
  // e: { dt, t, activo, conviene (hay algo serio que reparar) }
  return (e) => { const f = e.activo ? (e.conviene ? 1 : 0.5) : 0; tF.offset.y = (tF.offset.y - e.dt * (e.activo ? (e.conviene ? 1.5 : 0.7) : 0)) % 1; mC.emissiveIntensity = 0.12 + 1.15 * f; mC.opacity = e.activo ? 0.95 : 0.45; const on = Math.sin(e.t * (e.conviene ? 9 : 5)) > 0; mF[0].color.setRGB(...(e.activo && on ? [2.6, 1.35, 0.08] : [0.16, 0.08, 0.01])); mF[1].color.setRGB(...(e.activo && !on ? [2.6, 1.35, 0.08] : [0.16, 0.08, 0.01])); };
}
