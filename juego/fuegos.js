// Fuegos artificiales al cruzar la línea de meta: fuentes de chispas en los postes del arco y, por encima, una tanda de cohetes con
// varios tipos de estallido (peonía, crisantemo con estela, anillo, sauce, crossette y estrella), color que cambia, centelleo y destello en el cielo.
import * as THREE from 'three';

export function crearFuegos(scene, ground) {
  const MAXP = 10000, pos = new Float32Array(MAXP * 3), size = new Float32Array(MAXP), alpha = new Float32Array(MAXP), col = new Float32Array(MAXP * 3);
  const P = Array.from({ length: MAXP }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a: 1, g: 0, d: 0, r1: 1, g1: 1, b1: 1, r2: 1, g2: 1, b2: 1, tr: 0, fl: 0, cr: 0, ph: 0 })); let head = 0;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('psize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('palpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('pcol', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 300 } },
    vertexShader: 'attribute float psize; attribute float palpha; attribute vec3 pcol; varying float va; varying vec3 vc; uniform float k; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.5, psize * k / -mv.z); va = palpha; vc = pcol; }',
    fragmentShader: 'varying float va; varying vec3 vc; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; float g = 1.0 - d; float core = pow(g, 4.0); gl_FragColor = vec4(vc * (0.55 + core * 0.9), va * (g * 0.7 + core * 0.6)); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const cA = new THREE.Color(), cB = new THREE.Color();
  const PAL = [[0xff3b2a, 0xff9a2a], [0xffd23f, 0xff8a1f], [0x4aa8ff, 0x2a5aff], [0x3ddc6a, 0xd4ff3a], [0xff5fa8, 0xff2a6a], [0xb06aff, 0x6a3aff], [0xff8a1f, 0xff3b2a], [0xffffff, 0xffd27a], [0x00f0ff, 0xff4d9a], [0xff2a6a, 0x2ac8ff], [0xa6ff2f, 0x00d4ff]];
  const R = Math.random, pick = () => PAL[Math.floor(R() * PAL.length)];
  function emit(x, y, z, vx, vy, vz, s0, s1, life, c1, c2, a, g, d, tr, fl, cr) {
    const k = head, p = P[k]; head = (head + 1) % MAXP; cA.set(c1); cB.set(c2 === undefined ? c1 : c2);
    p.life = p.max = life; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.a = a; p.g = g; p.d = d || 0; p.r1 = cA.r; p.g1 = cA.g; p.b1 = cA.b; p.r2 = cB.r; p.g2 = cB.g; p.b2 = cB.b; p.tr = tr || 0; p.fl = fl || 0; p.cr = cr || 0; p.ph = R() * 6.28;
  }
  let flash = 0, flashCol = 0xffffff, booms = 0, T = 0;
  const sched = [], rockets = [], fuentes = [];
  function dirEsfera() { const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; }
  const K = 1.75, E = (x, y, z, vx, vy, vz, ...r) => emit(x, y, z, vx * K, vy * K, vz * K, ...r);
  function estallido(x, y, z, pal, tipo) {
    const [c1, c2] = pal, [d1, d2] = pick();
    if (tipo === 0) { // peonía (esfera) con corazón de otro color
      for (let i = 0; i < 230; i++) { const [a, b, c] = dirEsfera(), sp = 9 + R() * 8; E(x, y, z, a * sp, b * sp, c * sp, 2.7, 0.5, 1.7 + R() * 1.0, c1, c2, 1, 6, 0.55, 0, R() < 0.25 ? 1 : 0); }
      for (let i = 0; i < 90; i++) { const [a, b, c] = dirEsfera(), sp = 3 + R() * 4; E(x, y, z, a * sp, b * sp, c * sp, 1.8, 0.35, 1.4 + R() * 0.6, d1, d2, 1, 5, 0.6, 0, 0); }
    } else if (tipo === 1) { // crisantemo con estela
      for (let i = 0; i < 150; i++) { const [a, b, c] = dirEsfera(), sp = 10 + R() * 8; E(x, y, z, a * sp, b * sp, c * sp, 2.8, 0.5, 2.0 + R() * 0.9, c1, c2, 1, 7, 0.5, 1, 0); }
    } else if (tipo === 2) { // anillo en un plano al azar + esfera interior
      const [nx, ny, nz] = dirEsfera(), ax = Math.abs(nx) < 0.8 ? [1, 0, 0] : [0, 1, 0], ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0], ul = Math.hypot(ux, uy, uz) || 1, vx0 = ny * uz - nz * uy, vy0 = nz * ux - nx * uz, vz0 = nx * uy - ny * ux;
      for (let i = 0; i < 110; i++) { const t = i / 110 * 6.283, cs = Math.cos(t), sn = Math.sin(t), sp = 13; E(x, y, z, (ux / ul * cs + vx0 * sn) * sp, (uy / ul * cs + vy0 * sn) * sp, (uz / ul * cs + vz0 * sn) * sp, 2.8, 0.5, 1.8, c1, c2, 1, 5, 0.4, 0, 0); }
      for (let i = 0; i < 70; i++) { const [a, b, c] = dirEsfera(), sp = 5 + R() * 3; E(x, y, z, a * sp, b * sp, c * sp, 1.8, 0.35, 1.5, d1, d2, 1, 5, 0.5, 0, 1); }
    } else if (tipo === 3) { // sauce llorón dorado
      for (let i = 0; i < 190; i++) { const [a, b, c] = dirEsfera(), sp = 6 + R() * 9; E(x, y, z, a * sp, b * sp * 0.8 + 2, c * sp, 2.0, 0.4, 3.2 + R() * 1.4, 0xffc040, 0xff7a1a, 0.95, 2.6, 1.3, 1, 1); }
    } else if (tipo === 4) { // crossette: chispas grandes que vuelven a estallar
      for (let i = 0; i < 12; i++) { const [a, b, c] = dirEsfera(), sp = 11 + R() * 4; E(x, y, z, a * sp, b * sp, c * sp, 3.0, 2.2, 0.8, c1, c2, 1, 4, 0.5, 1, 0, 1); }
    } else { // estrella de cinco puntas
      const rot = R() * 6.283, [nx, ny, nz] = dirEsfera(), ax = Math.abs(nx) < 0.8 ? [1, 0, 0] : [0, 1, 0], ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0], ul = Math.hypot(ux, uy, uz) || 1, vx0 = ny * uz - nz * uy, vy0 = nz * ux - nx * uz, vz0 = nx * uy - ny * ux;
      for (let k = 0; k < 5; k++) for (let j = 0; j < 22; j++) { const t = rot + k * 1.2566 + 0, f = j / 22, rr = 3 + f * 12, cs = Math.cos(t), sn = Math.sin(t); E(x, y, z, (ux / ul * cs + vx0 * sn) * rr, (uy / ul * cs + vy0 * sn) * rr, (uz / ul * cs + vz0 * sn) * rr, 2.2, 0.4, 1.8, c1, c2, 1, 4, 0.5, 0, 0); }
    }
    for (let i = 0; i < 70; i++) { const [a, b, c] = dirEsfera(), sp = 4 + R() * 12; E(x, y, z, a * sp, b * sp, c * sp, 0.9, 0.15, 1.8 + R() * 2.0, 0xffffff, 0xffe9a0, 0.9, 3, 0.7, 0, 1); } // centelleo
    for (let i = 0; i < 26; i++) E(x, y, z, (R() - 0.5) * 3, (R() - 0.5) * 3, (R() - 0.5) * 3, 3, 0.8, 0.3, c1, 0xffffff, 0.3, 0, 2, 0, 0); // fogonazo
    flash = Math.max(flash, 0.75); flashCol = c1; booms++;
  }
  // (x0,z0) = línea de meta, (tx,tz) = sentido de la carrera; grande = fin de carrera
  function lanzar(x0, z0, tx, tz, grande) {
    const n = grande ? 44 : 22, dur = grande ? 11 : 6;
    for (let i = 0; i < n; i++) { const ahead = 40 + R() * 75, lat = (R() - 0.5) * (40 + ahead * 0.8); sched.push({ t: (i / n) * dur + R() * 0.3, x: x0 + tx * ahead - tz * lat, z: z0 + tz * ahead + tx * lat, h: 6 + ahead * 0.17 + R() * 7, pal: pick(), tipo: Math.floor(R() * 6) }); }
    if (grande) for (let i = 0; i < 12; i++) sched.push({ t: dur + 0.4 + i * 0.12, x: x0 + tx * (55 + R() * 70) - tz * (R() - 0.5) * 100, z: z0 + tz * (55 + R() * 70) + tx * (R() - 0.5) * 100, h: 14 + R() * 12, pal: pick(), tipo: Math.floor(R() * 6) }); // gran final
    for (const sd of [-1, 1]) fuentes.push({ x: x0 - tz * sd * 5.2, z: z0 + tx * sd * 5.2, t: grande ? 9 : 5 }); // fuentes de chispas en los postes
    for (let i = 0; i < (grande ? 12 : 7); i++) { const ahead = 18 + R() * 85, lat = (R() < 0.5 ? -1 : 1) * (9 + R() * 16); fuentes.push({ x: x0 + tx * ahead - tz * lat, z: z0 + tz * ahead + tx * lat, t: 2.5 + R() * (grande ? 7 : 3.5), alto: 1.8, d: i * 0.25 }); } // cascadas laterales más altas
  }
  function update(dt, cam, viewH) {
    mat.uniforms.k.value = viewH * 0.5 / Math.tan((cam.fov * Math.PI) / 360); booms = 0; T += dt; flash *= Math.pow(0.04, dt);
    for (let i = sched.length - 1; i >= 0; i--) { const s = sched[i]; s.t -= dt; if (s.t <= 0) { rockets.push({ x: s.x, z: s.z, y: ground(s.x, s.z) + 1, vy: s.h / 0.95, life: 0.95, pal: s.pal, tipo: s.tipo }); sched.splice(i, 1); } }
    for (let i = fuentes.length - 1; i >= 0; i--) { const f = fuentes[i]; if (f.d > 0) { f.d -= dt; continue; } f.t -= dt; const y0 = ground(f.x, f.z) + 0.4, al = f.alto || 1, pal = f.alto ? pick() : [0xffd27a, 0xff7a1a]; for (let k = 0; k < 7; k++) emit(f.x, y0, f.z, (R() - 0.5) * 5 * al, (9 + R() * 6) * al, (R() - 0.5) * 5 * al, 1.8, 0.25, 1.0 + R() * 0.6, pal[0], pal[1], 0.9, 9, 0.2, 0, 1); if (f.t <= 0) fuentes.splice(i, 1); }
    for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y += r.vy * dt; r.life -= dt; for (let k = 0; k < 3; k++) emit(r.x + (R() - 0.5) * 0.3, r.y - k * 0.4, r.z + (R() - 0.5) * 0.3, (R() - 0.5) * 2, -3, (R() - 0.5) * 2, 1.4, 0.2, 0.55, 0xffd890, 0xff6a10, 0.85, 0, 0, 0, 0); if (r.life <= 0) { estallido(r.x, r.y, r.z, r.pal, r.tipo); rockets.splice(i, 1); } }
    for (let i = 0; i < MAXP; i++) {
      const p = P[i]; if (p.life <= 0) { alpha[i] = 0; continue; }
      p.life -= dt; const u = 1 - Math.max(0, p.life) / p.max;
      if (p.cr && u * p.max >= 0.7) { for (let k = 0; k < 30; k++) { const [a, b, c] = dirEsfera(), sp = 3 + R() * 5; emit(p.x, p.y, p.z, a * sp, b * sp, c * sp, 2.4, 0.3, 1.1 + R() * 0.5, 0xffffff, 0xffc060, 1, 5, 0.6, 0, 1); } p.life = 0; alpha[i] = 0; flash = Math.max(flash, 0.25); continue; }
      p.vy -= p.g * dt; const dr = 1 - p.d * dt; p.vx *= dr; p.vz *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.tr && u < 0.6 && R() < 0.55) emit(p.x, p.y, p.z, (R() - 0.5), (R() - 0.5), (R() - 0.5), p.s0 * 0.45, 0.1, 0.55, 0xffffff, 0, 0.6, 0, 0, 0, 0);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.s0 + (p.s1 - p.s0) * u;
      const mix = Math.min(1, u * 1.2); col[i * 3] = p.r1 + (p.r2 - p.r1) * mix; col[i * 3 + 1] = p.g1 + (p.g2 - p.g1) * mix; col[i * 3 + 2] = p.b1 + (p.b2 - p.b1) * mix;
      alpha[i] = p.a * Math.pow(1 - u, 1.2) * (p.fl && u > 0.35 ? 0.45 + 0.55 * Math.abs(Math.sin(T * 38 + p.ph)) : 1);
    }
    geo.attributes.position.needsUpdate = geo.attributes.psize.needsUpdate = geo.attributes.palpha.needsUpdate = geo.attributes.pcol.needsUpdate = true;
    return booms;
  }
  return { lanzar, update, get activo() { return sched.length > 0 || rockets.length > 0 || fuentes.length > 0; }, vivas: () => { let n = 0, ex = null; for (let i = 0; i < MAXP; i++) if (P[i].life > 0) { n++; if (!ex) ex = [P[i].x, P[i].y, P[i].z, size[i], alpha[i]]; } return [n, ex]; }, estallido: (x, y, z, tipo) => estallido(x, y, z, pick(), tipo), get destello() { return { v: flash, c: flashCol }; } };
}
