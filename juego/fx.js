// Efectos: polvo, humo de neumáticos, chispas (partículas cuadradas, estilo pixel) y marcas de frenada.
import * as THREE from 'three';

export function crearFX(scene, ground) {
  const MAXP = 500;
  const pos = new Float32Array(MAXP * 3), size = new Float32Array(MAXP), alpha = new Float32Array(MAXP), col = new Float32Array(MAXP * 3);
  const P = Array.from({ length: MAXP }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a: 1, g: 0 }));
  let head = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('psize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('palpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('pcol', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: 300 } },
    vertexShader: 'attribute float psize; attribute float palpha; attribute vec3 pcol; varying float va; varying vec3 vc; uniform float k; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.0, psize * k / -mv.z); va = palpha; vc = pcol; }',
    fragmentShader: 'varying float va; varying vec3 vc; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vc, va * (1.0 - d * d * 0.8)); }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const c = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, s0, s1, life, color, a = 0.6, g = 0) {
    const k = head, p = P[k]; head = (head + 1) % MAXP;
    p.life = p.max = life; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.a = a; p.g = g; c.set(color); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  // marcas de frenada: cuadraditos oscuros planos en el suelo (anillo de 700)
  const NS = 700, skid = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.38, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x151515, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), NS);
  skid.frustumCulled = false; skid.count = 0; scene.add(skid);
  let sk = 0; const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), de = new THREE.Euler(), dp = new THREE.Vector3(), ds = new THREE.Vector3(1, 1, 1);
  function marca(x, z, ang) { dm.compose(dp.set(x, ground(x, z) + 0.2, z), dq.setFromEuler(de.set(0, ang, 0)), ds); skid.setMatrixAt(sk % NS, dm); sk++; skid.count = Math.min(sk, NS); skid.instanceMatrix.needsUpdate = true; }
  const lastMark = [[0, 0], [0, 0]]; let acc = 0, shakeT = 0;

  function update(dt, s, cam, viewH) {
    mat.uniforms.k.value = viewH * 0.5 / Math.tan((cam.fov * Math.PI) / 360);
    const f = [Math.cos(s.th), Math.sin(s.th)], r = [-f[1], f[0]];
    const fx = s.fx || {}, sp = fx.sp || 0, slip = fx.slip || 0;
    const wheels = [-1, 1].map((sd) => [s.x - f[0] * 1.3 + r[0] * sd * 0.95, s.z - f[1] * 1.3 + r[1] * sd * 0.95]);
    const sliding = fx.road !== false && sp > 6 && (slip > 4 || (fx.brk && fx.vf > 12) || (s.slide)), fuera = fx.road === false && sp > 4, arranque = fx.thr && sp < 12 && sp > 0.5 && fx.road !== false;
    acc += dt;
    const every = 1 / 38; while (acc > every) {
      acc -= every;
      wheels.forEach(([wx, wz], wi) => {
        const y = ground(wx, wz);
        if (fuera) emit(wx, y + 0.3, wz, -s.vx * 0.12 + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.4, -s.vz * 0.12 + (Math.random() - 0.5) * 1.6, 0.7, 2.4, 0.9, Math.random() < 0.5 ? '#c9b47c' : '#b59c63', 0.5);
        else if (sliding) emit(wx, y + 0.3, wz, -s.vx * 0.05 + (Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 0.9, -s.vz * 0.05 + (Math.random() - 0.5) * 1.2, 0.8, 3.2, 1.0, Math.random() < 0.5 ? '#f0f0f0' : '#c8c8c8', 0.55);
        else if (arranque && Math.random() < 0.5) emit(wx, y + 0.2, wz, (Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8, 0.5, 1.6, 0.6, '#d9d0b8', 0.35);
      });
    }
    if (sliding || (fx.road !== false && fx.slide)) wheels.forEach(([wx, wz], wi) => { const d = Math.hypot(wx - lastMark[wi][0], wz - lastMark[wi][1]); if (d > 0.7) { marca(wx, wz, Math.atan2(s.vx, s.vz)); lastMark[wi][0] = wx; lastMark[wi][1] = wz; } });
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
    shakeT = Math.max(0, shakeT - dt);
    const off = fx.road === false && sp > 6 ? Math.min(0.06, sp * 0.003) : 0;
    return { shake: shakeT * 0.9 + off };
  }
  function puff(x, y, z) { for (let i = 0; i < 9; i++) emit(x, y + 0.5, z, (Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.5, (Math.random() - 0.5) * 3, 0.8, 2.4, 0.8, '#d6cdb8', 0.45); }
  return { update, puff };
}
