// BOX: zona de asistencia antes de la meta (Alberto, 25-12-2026). Se aparca en la marca amarilla que parpadea y los mecánicos dejan el coche como nuevo; cuesta 20 s (AJUSTE.box en danos.js).
// Suelo: la zona «box» de plataforma.js. Modelo, rótulos y mecánicos: taller_blender/box/. Aquí: colocarlo, la marca, los mecánicos y la cámara de la parada.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MAT, LIGERO } from './ligero.js?v=2';
import { leeGlb } from './glb.js?v=3';
import { crearSenales, rotula } from './boxsenal.js?v=7';

export const SITIO = { u: 880, d: 7.25, entra: 866, largo: 9.4, ancho: 4.7 }; // punto del circuito, metros a la izquierda del eje y tamaño de la marca
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), liso = (t) => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };

export async function crearBox({ scene, PL, ground, addSeg, MECAS = LIGERO ? 2 : 4 }) {
  const u = (n) => new URL(n, import.meta.url).href, tx = (n) => new THREE.TextureLoader().loadAsync(u(MAT + n)), L = new GLTFLoader();
  const [g, gm, t, tm] = await Promise.all([leeGlb(L, u('mat/box.glb?v=2')), leeGlb(L, u('mat/box_meca.glb?v=1')), tx('box.webp?v=4'), tx('box_meca.webp?v=5')]);
  for (const q of [t, tm]) { q.colorSpace = THREE.SRGBColorSpace; q.flipY = false; q.anisotropy = LIGERO ? 4 : 16; }
  const O = PL.boxXZ(SITIO.u, 0), A = PL.boxXZ(SITIO.u - 1.5, 9), B = PL.boxXZ(SITIO.u + 1.5, 9), l = Math.hypot(B[0] - A[0], B[1] - A[1]), T = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], N = [T[1], -T[0]]; // T: hacia la meta; N: hacia la ladera (izquierda)
  { const p = PL.boxXZ(SITIO.u, 5), s = (p[0] - O[0]) * N[0] + (p[1] - O[1]) * N[1]; if (s < 0) { N[0] *= -1; N[1] *= -1; } }
  const P = (x, y) => [O[0] + T[0] * x + N[0] * y, O[1] + T[1] * x + N[1] * y], y0 = ground(...P(0, 9)), rumbo = Math.atan2(T[1], T[0]);
  const M4 = (x, z, y, giro) => new THREE.Matrix4().makeRotationY(-giro).setPosition(x, y, z);
  const std = (o) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0, ...o }), G = new THREE.Group(); G.userData.meta = true;
  const MA = { mate: std({}), lona: std({ roughness: 0.62, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28 }), metal: std({ roughness: 0.38, metalness: LIGERO ? 0.35 : 0.72 }), brillo: std({ roughness: 0.25 }), tela: std({ side: THREE.DoubleSide, roughness: 0.9 }), foco: new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.8, 1.7, 1.4) }) };
  // el tótem viene en el mismo modelo, apartado en x = 40: aquí se separa y se clava antes de la entrada
  const E = PL.boxXZ(SITIO.entra - 2.6, 5.35), E2 = PL.boxXZ(SITIO.entra - 1.6, 5.35), ge = Math.atan2(E2[1] - E[1], E2[0] - E[0]), mBox = M4(O[0], O[1], y0, rumbo), mTot = M4(E[0], E[1], ground(...E), ge).multiply(new THREE.Matrix4().makeTranslation(-40, 0, 0));
  g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (!o.isMesh) return; const k = o.material.name, ge0 = o.geometry.clone().applyMatrix4(o.matrixWorld), p = ge0.attributes.position, n = ge0.attributes.normal, v = new THREE.Vector3(), nb = new THREE.Matrix3().getNormalMatrix(mBox), nt = new THREE.Matrix3().getNormalMatrix(mTot);
    for (let i = 0; i < p.count; i++) { const tot = p.getX(i) > 20; v.fromBufferAttribute(p, i).applyMatrix4(tot ? mTot : mBox); p.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(tot ? nt : nb).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    ge0.computeBoundingSphere(); ge0.computeBoundingBox(); const m = new THREE.Mesh(ge0, MA[k] || MA.mate); m.name = 'box_' + k; m.castShadow = k !== 'foco'; m.receiveShadow = k !== 'foco'; G.add(m); });
  // choques: el bordillo con todo lo que hay detrás, y el pie del tótem
  { const q = [P(-6.7, 9.66), P(6.7, 9.66), P(6.7, 11.6), P(-6.7, 11.6)]; for (let i = 0; i < 4; i++) addSeg([...q[i], ...q[(i + 1) % 4]]); const w = 0.45, c = Math.cos(ge), s = Math.sin(ge); addSeg([E[0] + s * w, E[1] - c * w, E[0] - s * w, E[1] + c * w]); }
  // ---- pintura del suelo: se amolda al terreno
  const alfombra = (cx, cz, giro, W, H, mat, nx = 8, ny = 12, alto = 0.02) => { const ge1 = new THREE.PlaneGeometry(W, H, nx, ny), p = ge1.attributes.position, c = Math.cos(giro), s = Math.sin(giro); // el lado «arriba» del dibujo, hacia delante
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), x = cx + c * b - s * a, z = cz + s * b + c * a; p.setXYZ(i, x, ground(x, z) + alto, z); } ge1.computeVertexNormals(); const m = new THREE.Mesh(ge1, mat); m.receiveShadow = true; m.renderOrder = 2; m.userData.pinta = true; G.add(m); return m; };
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = LIGERO ? 4 : 16; return q; };
  const letra = "'Arial Black','Avenir Next Condensed',Arial,sans-serif", gasta = (x, w, h, n) => { x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { x.globalAlpha = 0.12 + Math.random() * 0.35; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 1 + Math.random() * 3, Math.random() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
  const pinta = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, roughness: 0.7 };
  const tMarca = lienzo(LIGERO ? 256 : 512, LIGERO ? 512 : 1024, (x, w, h) => { const b = w * 0.085; x.fillStyle = '#fff'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); x.fillRect(0, 0, b, h); x.fillRect(w - b, 0, b, h); x.globalAlpha = 0.16; x.fillRect(b, b, w - 2 * b, h - 2 * b); x.globalAlpha = 1; rotula(x, letra, w / 2, h * 0.5, w * 0.78, h * 0.42, 1.9); });
  const mMarca = new THREE.MeshStandardMaterial({ map: tMarca, color: 0xf7c600, emissive: 0xffb400, emissiveMap: tMarca, emissiveIntensity: 1, ...pinta }), mk = PL.boxXZ(SITIO.u, SITIO.d); alfombra(mk[0], mk[1], rumbo, SITIO.ancho, SITIO.largo, mMarca, 12, 22, 0.05);
  // cortina de luz a ras de suelo: desde la cabina la pintura casi no se ve y esto sí
  const tLuz = lienzo(4, 64, (x, w, h) => { const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.25, 'rgba(255,255,255,.40)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }), mLuz = new THREE.MeshBasicMaterial({ map: tLuz, color: 0xffc400, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  { const w = SITIO.ancho / 2, h = SITIO.largo / 2, C = [[-h, -w], [h, -w], [h, w], [-h, w]].map(([a, b]) => { const x = mk[0] + T[0] * a + N[0] * b, z = mk[1] + T[1] * a + N[1] * b; return [x, ground(x, z), z]; }), pos = [], uv = [], id = []; C.forEach((a, i) => { const b = C[(i + 1) % 4], k = pos.length / 3; pos.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] + 0.55, b[2], a[0], a[1] + 0.55, a[2]); uv.push(0, 0, 1, 0, 1, 1, 0, 1); id.push(k, k + 1, k + 2, k, k + 2, k + 3); });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(id); q.computeVertexNormals(); const m = new THREE.Mesh(q, mLuz); m.name = 'box_luz'; m.renderOrder = 3; G.add(m); }
  // flecha y letras de la entrada, gastadas
  { const e0 = PL.boxXZ(870.6, 5.6), e1 = PL.boxXZ(874.6, 6.7), gi = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), tf = lienzo(256, 512, (x, w, h) => { x.fillStyle = '#ffd21a'; rotula(x, letra, w / 2, h * 0.83, w * 0.96, h * 0.30, 1.6); x.beginPath(); [[100, 340], [156, 340], [156, 170], [215, 170], [128, 20], [41, 170], [100, 170]].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); gasta(x, w, h, 260); });
    alfombra((e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2, gi, 2.3, 4.6, new THREE.MeshStandardMaterial({ map: tf, ...pinta, opacity: 0.92 }), 10, 20, 0.075); }
  const senales = crearSenales({ G, PL, ground, addSeg, LIGERO, lienzo, letra, alfombra, pinta, gasta });
  scene.add(G); G.updateMatrixWorld(true); G.traverse((o) => { o.matrixAutoUpdate = false; });
  // ---- mecánicos: cinco posturas por persona (quieto, dos de carrera y dos de rodillas)
  gm.scene.updateMatrixWorld(true); const F = []; gm.scene.traverse((o) => { if (o.isMesh) F.push(o); }); F.sort((a, b) => a.name.localeCompare(b.name)); const mGente = new THREE.MeshStandardMaterial({ map: tm, roughness: 0.82 });
  const CASA = [[-3.7, 9.98], [-1.75, 10.05], [1.35, 10.0], [3.55, 9.98]], H = CASA.slice(0, MECAS).map(([x, y], i) => { const m = new THREE.Mesh(F[i % F.length].geometry, mGente), k = 0.97 + 0.05 * ((i * 7) % 3) / 2; m.name = 'box_meca' + i; m.morphTargetInfluences = [0, 0, 0, 0]; m.scale.setScalar(k); m.castShadow = true; m.frustumCulled = false; const c = P(x, y); m.position.set(c[0], ground(...c), c[1]); scene.add(m); return { m, casa: c, R: null, i, fase: i * 1.7, giro: 0, pist: 0 }; });
  const mira = (h, dx, dz, dt) => { const a = Math.atan2(dx, dz); let d = a - h.giro; d -= Math.round(d / 6.2832) * 6.2832; h.giro += d * Math.min(1, dt * 12); h.m.rotation.y = h.giro; }, pose = (h, w) => { for (let i = 0; i < 4; i++) h.m.morphTargetInfluences[i] = w[i]; };
  for (const h of H) { h.giro = Math.atan2(-N[0], -N[1]); h.m.rotation.y = h.giro; }
  const cc = P(0, 8);
  const V = { grupo: G, H, T, N, marca: mk, y0, rumbo, luz: 0,
    // ¿está el coche en la marca? a: a lo largo, b: a lo ancho, g: cuánto está torcido (0 derecho o marcha atrás, 1 cruzado)
    donde(x, z, th) { const dx = x - mk[0], dz = z - mk[1], a = dx * T[0] + dz * T[1], b = dx * N[0] + dz * N[1]; return { a, b, g: Math.abs(Math.sin(th - rumbo)), dentro: Math.abs(a) < 2.7 && Math.abs(b) < 1.45, cerca: Math.abs(a) < 14 && Math.abs(b) < 3.6 }; },
    // reparto de ruedas: dos por el lado del muro y dos que rodean el coche
    empieza(c) { const co = Math.cos(c.th), si = Math.sin(c.th), W = (x, z) => [c.x + co * x - si * z, c.z + si * x + co * z], der = -si * N[0] + co * N[1] > 0 ? 1 : -1, w = c.W / 2 + 0.62, L2 = c.L / 2 + 0.75, R = [[c.XR, der], [c.XR, -der], [c.XF, -der], [c.XF, der]], libre = H.length === 2 ? [0, 3] : [0, 1, 2, 3], al = co * T[0] + si * T[1] < 0;
      H.forEach((h, i) => { let k = libre[i]; if (al) k = 3 - k; const [x, s] = R[k], fin = W(x, s * w), ru = W(x, 0); h.R = [h.casa]; if (s !== der) { const e = Math.sign(x) * L2; h.R.push(W(e, der * w * 0.9), W(e, s * w * 0.9)); } h.R.push(fin); h.l = [0]; for (let q = 1; q < h.R.length; q++) h.l.push(h.l[q - 1] + Math.hypot(h.R[q][0] - h.R[q - 1][0], h.R[q][1] - h.R[q - 1][1])); h.ru = ru; }); },
    acaba() { for (const h of H) { h.R = null; h.m.position.set(h.casa[0], ground(...h.casa), h.casa[1]); } },
    camara(cam, c, p) { const e = c.L * 0.5 + 3.3, a = c.th - rumbo, s = Math.cos(a) < 0 ? -1 : 1, x = lim(-0.2 + 1.5 * p, -1, 2) * s, px = c.x + T[0] * (x * 2.2 + 2.4) - N[0] * e, pz = c.z + T[1] * (x * 2.2 + 2.4) - N[1] * e; cam.position.set(px, Math.max(ground(px, pz) + 0.9, y0 + 1.75 + 0.5 * p), pz); cam.up.set(0, 1, 0); cam.lookAt(c.x + N[0] * 0.8, y0 + 1.05, c.z + N[1] * 0.8); },
    // e: { dt, t (reloj), activo, conviene, p (0 a 1 mientras reparan; null si no) }
    paso(e, cam) { const d = Math.hypot(cam.position.x - cc[0], cam.position.z - cc[1]); G.visible = d < 900; const ver = d < (LIGERO ? 90 : 170), rep = e.p !== null; for (const h of H) h.m.visible = ver; if (d > 500) return; senales(e);
      const on = Math.sin(e.t * 7.2) > -0.15 ? 1 : 0; V.luz += ((rep ? 1 : on) - V.luz) * Math.min(1, e.dt * 22); if (rep) { mMarca.color.setHex(0x3ddc6a); mMarca.emissive.setHex(0x1fd04e); mLuz.color.setHex(0x2fe060); } else { mMarca.color.setHex(0xf7c600); mMarca.emissive.setHex(0xffb400); mLuz.color.setHex(0xffc400); }
      const q = e.activo ? V.luz : 0; mMarca.emissiveIntensity = 0.05 + (rep ? 0.55 : 1.25) * q; mMarca.opacity = e.activo ? 0.42 + 0.58 * q : 0.55; mLuz.opacity = (rep ? 0.26 : 0.75) * q; if (!ver || !e.dt) return;
      for (const h of H) { if (!rep || !h.R) { const s = 0.5 + 0.5 * Math.sin(e.t * 0.9 + h.fase); pose(h, [0, 0, 0, 0]); h.m.position.y = ground(...h.casa); mira(h, -N[0] + T[0] * 0.5 * Math.sin(e.t * 0.35 + h.fase) - T[0] * 0.25, -N[1] + T[1] * 0.5 * Math.sin(e.t * 0.35 + h.fase) - T[1] * 0.25, e.dt * 0.3); h.m.scale.y = h.m.scale.x * (1 + 0.004 * s); continue; }
        const Lt = h.l[h.l.length - 1], ida = lim(e.p / 0.24, 0, 1), vta = lim((e.p - 0.80) / 0.20, 0, 1), s = (vta > 0 ? 1 - vta : ida) * Lt; let k = 1; while (k < h.l.length - 1 && s > h.l[k]) k++; const f = (s - h.l[k - 1]) / (h.l[k] - h.l[k - 1] || 1), a = h.R[k - 1], b = h.R[k], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; h.m.position.set(x, ground(x, z), z);
        if (s < Lt - 0.02 || vta > 0) { const w = Math.sin(s * 3.3 + h.fase), ag = liso((s - Lt + 0.7) / 0.7) * 0.8; pose(h, [Math.max(0, w) * (1 - ag), Math.max(0, -w) * (1 - ag), ag, 0]); const v = vta > 0 ? -1 : 1; if (ag < 0.5) mira(h, (b[0] - a[0]) * v, (b[1] - a[1]) * v, e.dt); else mira(h, h.ru[0] - x, h.ru[1] - z, e.dt); if (s <= 0.02) pose(h, [0, 0, 0, 0]); }
        else { const w = 0.5 + 0.5 * Math.sin(e.t * 19 + h.fase * 3) * (Math.sin(e.t * 2.6 + h.fase) > -0.3 ? 1 : 0.1); pose(h, [0, 0, 1 - w, w]); mira(h, h.ru[0] - x, h.ru[1] - z, e.dt); } } } };
  return V;
}
