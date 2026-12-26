// Efectos: polvo, humo de neumáticos, chispas (partículas cuadradas, estilo pixel) y marcas de frenada.
import { HUELLA } from './salpica.js?v=41';
import * as THREE from 'three';

export function crearFX(scene, ground, cine = false) {
  const MAXP = cine ? 1500 : 500;
  const pos = new Float32Array(MAXP * 3), size = new Float32Array(MAXP), alpha = new Float32Array(MAXP), col = new Float32Array(MAXP * 3);
  const P = Array.from({ length: MAXP }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a: 1, g: 0 }));
  let head = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('psize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('palpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('pcol', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: 300 } },
    vertexShader: 'attribute float psize; attribute float palpha; attribute vec3 pcol; varying float va; varying vec3 vc; uniform float k; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; ' + (cine ? 'vec4 m2 = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.6, psize * 0.75 / max(-mv.z, 0.1))), 1.0); gl_Position.z = m2.z / m2.w * gl_Position.w; ' : '') + 'gl_PointSize = max(1.0, psize * k / -mv.z); va = palpha; vc = pcol; }',
    fragmentShader: 'varying float va; varying vec3 vc; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vc, va * ' + (cine ? '0.42 * (1.0 - d) * (1.0 - d * 0.5)' : '(1.0 - d * d * 0.8)') + '); }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  // el humo espeso deja además su profundidad, punteada según lo tupido que está: si no, la bruma del fondo lo borraba delante de los montes
  let espeso = 0, pD = null; if (cine) { const md = mat.clone(); md.uniforms = mat.uniforms; md.depthWrite = true; md.colorWrite = false; md.transparent = true; md.vertexShader = mat.vertexShader.replace('va = palpha;', 'va = palpha; if (palpha < 0.35 || psize < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);'); md.fragmentShader = 'varying float va; varying vec3 vc; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; float k = va * 0.42 * (1.0 - d) * (1.0 - d * 0.5), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + floor(va * 911.0) * vec2(5.588, 3.17), vec2(0.06711056, 0.00583715)))); if (k < n * 0.42 + 0.02) discard; gl_FragColor = vec4(1.0); }'; pD = new THREE.Points(geo, md); pD.frustumCulled = false; pD.renderOrder = 9; pD.visible = false; scene.add(pD); }
  const c = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, s0, s1, life, color, a = 0.6, g = 0) {
    const k = head, p = P[k]; head = (head + 1) % MAXP;
    p.life = p.max = life; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.a = a; p.g = g; c.set(color); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  // marcas de frenada: cuadraditos oscuros planos en el suelo (anillo de 700)
  const NS = cine ? 7000 : 700, skid = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.38, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x151515, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), NS);
  if (cine) { // goma sobre mojado: huella estrecha, tenue y de borde difuminado
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const g = cv.getContext('2d'), k = g.createLinearGradient(0, 0, 64, 0); [[0, 0], [0.22, 0.75], [0.4, 1], [0.5, 0.7], [0.6, 1], [0.78, 0.75], [1, 0]].forEach(([a, v]) => k.addColorStop(a, `rgba(255,255,255,${v})`)); g.fillStyle = k; g.fillRect(0, 0, 64, 4);
    skid.geometry.dispose(); skid.geometry = new THREE.PlaneGeometry(0.26, 1.0).rotateX(-Math.PI / 2); Object.assign(skid.material, { map: new THREE.CanvasTexture(cv), opacity: 0.55, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); skid.material.color.setHex(0x040405); }
  skid.frustumCulled = false; skid.count = 0; scene.add(skid);
  let sk = 0; const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), de = new THREE.Euler(), dp = new THREE.Vector3(), ds = new THREE.Vector3(1, 1, 1);
  function marca(x, z, ang) { dm.compose(dp.set(x, ground(x, z) + 0.2, z), dq.setFromEuler(de.set(0, ang, 0)), ds); skid.setMatrixAt(sk % NS, dm); sk++; skid.count = Math.min(sk, NS); skid.instanceMatrix.needsUpdate = true; }
  function tira(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), y0 = ground(x0, z0), y1 = ground(x1, z1); de.set(-Math.atan2(y1 - y0, l), Math.atan2(x1 - x0, z1 - z0), 0, 'YXZ'); dm.compose(dp.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.082, (z0 + z1) / 2), dq.setFromEuler(de), ds.set(1, 1, l)); skid.setMatrixAt(sk % NS, dm); skid.instanceMatrix.addUpdateRange((sk % NS) * 16, 16); sk++; skid.count = Math.min(sk, NS); skid.instanceMatrix.needsUpdate = true; }
  function limpia() { sk = 0; skid.count = 0; } // carrera nueva: calzada limpia
  const lastMark = [[0, 0], [0, 0]]; let acc = 0, shakeT = 0;

  function update(dt, s, cam, viewH) {
    mat.uniforms.k.value = viewH * 0.5 / Math.tan((cam.fov * Math.PI) / 360);
    const f = [Math.cos(s.th), Math.sin(s.th)], r = [-f[1], f[0]];
    const fx = s.fx || {}, sp = fx.sp || 0, slip = fx.slip || 0;
    const wheels = [-1, 1].map((sd) => [s.x - f[0] * HUELLA[3] + r[0] * sd * HUELLA[4], s.z - f[1] * HUELLA[3] + r[1] * sd * HUELLA[4]]);
    const sliding = fx.road !== false && sp > 6 && (slip > 4 || (fx.brk && fx.vf > 12) || (s.slide)), fuera = fx.road === false && sp > 4, arranque = fx.thr && sp < 12 && sp > 0.5 && fx.road !== false;
    acc += dt;
    const every = 1 / 38; while (acc > every) {
      acc -= every;
      wheels.forEach(([wx, wz], wi) => {
        const y = ground(wx, wz);
        if (cine && !fuera && s.terreno) { // arena o grava: polvo que se queda flotando detrás, en vez de agua
          if (sp < 2 && !fx.thr) return; const q = Math.min(1, Math.max(sp / 24, fx.thr ? 0.35 : 0)), pe = s.terreno === 'pedregal', C = pe ? ['#c9bfb0', '#aca08d'] : s.terreno === 'duna' ? ['#f2d6a6', '#dcb985'] : ['#e6cb9f', '#cbab7c'];
          for (let n = 0; n < 2; n++) emit(wx + (Math.random() - 0.5) * 0.5, y + 0.22, wz + (Math.random() - 0.5) * 0.5, s.vx * (0.10 + Math.random() * 0.25) + (Math.random() - 0.5) * 2.6, 0.5 + Math.random() * 1.5 * q, s.vz * (0.10 + Math.random() * 0.25) + (Math.random() - 0.5) * 2.6, 0.45, 1.9 + 3.0 * q, 1.0 + Math.random() * 1.1, C[n], (pe ? 0.62 : 0.95) * (0.30 + 0.70 * q) * (sliding ? 1.35 : 1), 0.15);
        } else if (cine && !fuera && sp > 5) { const q = Math.min(1, sp / 24); emit(wx, y + 0.25, wz, s.vx * 0.34 + (Math.random() - 0.5) * 2.4, 0.9 + Math.random() * 2.2 * q, s.vz * 0.34 + (Math.random() - 0.5) * 2.4, 0.35, 1.5 + 1.3 * q, 0.55, '#c3cad2', 0.30 + 0.42 * q); emit(wx, y + 0.15, wz, s.vx * 0.5 + (Math.random() - 0.5) * 4, 1.5 + Math.random() * 3 * q, s.vz * 0.5 + (Math.random() - 0.5) * 4, 0.05, 0.03, 0.45, '#b9c1c9', 1.5 * q, 9); for (let n = 0; n < 2; n++) emit(wx, y + 0.12, wz, s.vx * 0.42 + (Math.random() - 0.5) * 5, 1 + Math.random() * 3.6 * q, s.vz * 0.42 + (Math.random() - 0.5) * 5, 0.035, 0.025, 0.42, '#c8ced4', 1.6 * q, 9); }
        else if (fuera) emit(wx, y + 0.3, wz, -s.vx * 0.12 + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.4, -s.vz * 0.12 + (Math.random() - 0.5) * 1.6, cine ? 0.25 : 0.7, cine ? 0.9 : 2.4, 0.9, cine ? (Math.random() < 0.5 ? '#4a4030' : '#5c5140') : Math.random() < 0.5 ? '#c9b47c' : '#b59c63', cine ? 0.8 : 0.5, cine ? 6 : 0);
        else if (sliding) emit(wx, y + 0.3, wz, -s.vx * 0.05 + (Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 0.9, -s.vz * 0.05 + (Math.random() - 0.5) * 1.2, 0.8, 3.2, 1.0, Math.random() < 0.5 ? '#f0f0f0' : '#c8c8c8', 0.55);
        else if (arranque && Math.random() < 0.5) emit(wx, y + 0.2, wz, (Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8, 0.5, 1.6, 0.6, '#d9d0b8', 0.35);
      });
    }
    if (cine) { const der = !s.terreno && fx.road !== false && sp > 5 && (slip > 3 || s.tHuella > 0 || fx.slide || s.slide || (fx.brk && fx.vf > 12)); [-1, 1].forEach((sd, wi) => { const wx = s.x - f[0] * 1.26 + r[0] * sd * 0.79, wz = s.z - f[1] * 1.26 + r[1] * sd * 0.79, d = Math.hypot(wx - lastMark[wi][0], wz - lastMark[wi][1]); if (!der || d > 3) { lastMark[wi][0] = wx; lastMark[wi][1] = wz; } else if (d > 0.45) { tira(lastMark[wi][0], lastMark[wi][1], wx, wz); lastMark[wi][0] = wx; lastMark[wi][1] = wz; } }); }
    else if (sliding || (fx.road !== false && fx.slide)) wheels.forEach(([wx, wz], wi) => { const d = Math.hypot(wx - lastMark[wi][0], wz - lastMark[wi][1]); if (d > 0.7) { marca(wx, wz, Math.atan2(s.vx, s.vz)); lastMark[wi][0] = wx; lastMark[wi][1] = wz; } });
    if (fx.hit > 2.5) { // golpe: chispas y polvo
      for (let i = 0; i < 9; i++) emit(s.x + f[0] * 1.5, ground(s.x, s.z) + 0.8, s.z + f[1] * 1.5, (Math.random() - 0.5) * 9, 1 + Math.random() * 4, (Math.random() - 0.5) * 9, 0.28, 0.2, 0.45, '#ffc85a', 1, 14);
      for (let i = 0; i < 5; i++) emit(s.x + f[0] * 1.5, ground(s.x, s.z) + 0.6, s.z + f[1] * 1.5, (Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3, 1, 3.4, 0.9, '#b9b2a2', 0.5);
      shakeT = Math.min(0.5, fx.hit * 0.04); fx.hit = 0;
    }
    // actualizar partículas
    for (let i = 0; i < MAXP; i++) {
      const p = P[i];
      if (p.life <= 0) { alpha[i] = 0; continue; }
      p.life -= dt; const u = 1 - Math.max(0, p.life) / p.max;
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 1.4 * dt; p.vz *= 1 - 1.4 * dt;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.s0 + (p.s1 - p.s0) * u; alpha[i] = p.a * (1 - u) * (1 - u * 0.3);
    }
    geo.attributes.position.needsUpdate = geo.attributes.psize.needsUpdate = geo.attributes.palpha.needsUpdate = geo.attributes.pcol.needsUpdate = true;
    if (pD) { espeso = Math.max(0, espeso - dt); pD.visible = espeso > 0; }
    shakeT = Math.max(0, shakeT - dt);
    const off = fx.road === false && sp > 6 ? Math.min(0.06, sp * 0.003) : 0;
    return { shake: shakeT * 0.9 + off };
  }
  function puff(x, y, z) { for (let i = 0; i < 9; i++) emit(x, y + 0.5, z, (Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.5, (Math.random() - 0.5) * 3, 0.8, 2.4, 0.8, '#d6cdb8', 0.45); }
  function chispas(s, f) { const c = Math.cos(s.th), e = Math.sin(s.th); for (let i = 0; i < 14 + 26 * f; i++) emit(s.x + c * (Math.random() * 2.6 - 1.5) - e * (Math.random() - 0.5), ground(s.x, s.z) + 0.12, s.z + e * (Math.random() * 2.6 - 1.5) + c * (Math.random() - 0.5), s.vx * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 5, 0.8 + Math.random() * 3.2, s.vz * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 5, 0.07, 0.03, 0.35 + Math.random() * 0.3, Math.random() < 0.5 ? '#ffc24a' : '#ff8a2a', 3, 12); } // los bajos rozan
  const chispa = (x, y, z, vx, vy, vz) => emit(x, y, z, vx, vy, vz, 0.07, 0.03, 0.35 + Math.random() * 0.4, Math.random() < 0.5 ? '#ffc24a' : '#ff8a2a', 3, 12);
  return { update, puff, chispas, chispa, limpia, humo(...q) { espeso = 3; emit(...q); } };
}
