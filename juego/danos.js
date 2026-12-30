// Daños del coche (Alberto, 25-12-2026). Aquí se decide qué se estropea con cada golpe y cómo se nota al conducir; lo que se ve está en destrozo.js y el panel en panel-danos.js.
// La idea es que se note sin aburrir: los toques no hacen nada, primero sufre la chapa, la mecánica avisa mucho antes de fallar, ningún golpe la rompe de una vez
// y se arregla en un solo sitio: el BOX que hay antes de la meta (box.js). Nada se repara solo.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), R = Math.random;
export const AJUSTE = {
  minimo: 3.2,        // m/s contra algo a partir de los que se rompe algo; por debajo es un roce
  fuerte: 19,         // m/s de más que dan el daño máximo
  exponente: 1.80,    // cuanto más alto, menos castigan los golpes medianos
  topeMecanica: 0.22, // lo más que un choque puede quitarle a una pieza mecánica
  topeAccidente: 0.38, // lo mismo, en un vuelco entero
  espectaculo: 1.25,  // en un vuelco la carrocería sufre más que la mecánica: mucho destrozo a la vista y poca avería
  topeMotor: 0.14,    // el motor aún menos: harían falta más de siete choques a lo bestia para pararlo
  libre: 0.28,        // hasta aquí una pieza está tocada pero va igual
  box: 20,            // segundos que cuesta parar en el BOX: deja el coche como nuevo
};
export const MECANICA = ['motor', 'radiador', 'cambio', 'direccion', 'frenos', 'rueda0', 'rueda1', 'rueda2', 'rueda3'];
export const CHAPA = ['morro', 'capo', 'zaga', 'puertaI', 'puertaD', 'techo', 'aleron', 'retroI', 'retroD', 'faroI', 'faroD', 'lunaP', 'lunaT', 'vidI', 'vidD'];
export const NOMBRE = { motor: 'Motor', radiador: 'Radiador', cambio: 'Cambio y embrague', direccion: 'Dirección', frenos: 'Frenos', rueda0: 'Rueda delantera izquierda', rueda1: 'Rueda delantera derecha', rueda2: 'Rueda trasera izquierda', rueda3: 'Rueda trasera derecha', morro: 'Paragolpes delantero', capo: 'Capó', zaga: 'Paragolpes trasero', puertaI: 'Puerta izquierda', puertaD: 'Puerta derecha', techo: 'Techo', aleron: 'Alerón', retroI: 'Retrovisor izquierdo', retroD: 'Retrovisor derecho', faroI: 'Faro izquierdo', faroD: 'Faro derecho', lunaP: 'Parabrisas', lunaT: 'Luneta trasera', vidI: 'Ventanilla izquierda', vidD: 'Ventanilla derecha' };
export const PIEZAS_KART = { morro: 'Spoiler delantero', capo: 'Panel frontal', zaga: 'Parachoques trasero', puertaI: 'Pontón izquierdo', puertaD: 'Pontón derecho' };
// factura del taller, en euros a pieza rota del todo
const EUROS = { motor: 18500, radiador: 940, cambio: 7600, direccion: 1450, frenos: 2300, rueda0: 780, rueda1: 780, rueda2: 780, rueda3: 780, morro: 1350, capo: 1180, zaga: 990, puertaI: 1240, puertaD: 1240, techo: 2600, aleron: 1650, retroI: 210, retroD: 210, faroI: 460, faroD: 460, lunaP: 620, lunaT: 380, vidI: 160, vidD: 160 };

export function crearDanos({ avisa = () => {}, rompe = () => {}, dice = () => {} } = {}) {
  // avisa(texto, color): mensaje en pantalla; rompe(pieza, antes, ahora, golpe): para lo que se ve; dice(clave): el copiloto
  const D = { d: {}, activo: false, temp: 78, golpes: 0, accidente: null, abandono: false, sesgo: 0, pinchada: -1, paradas: 0, T: 0 };
  let motorAtras = false, quad = false, kart = false, NO = /^$/, L = 4, W = 1.8, XF = 1.24, XR = -1.3, tFallo = 0, tSalta = 0, tHumo = 0, marcha = 1, dicho = {}, peorAc = {};
  const Z = () => [...MECANICA, ...CHAPA].forEach((k) => { D.d[k] = 0; }); Z();
  const f = (k) => lim((D.d[k] - AJUSTE.libre) / (1 - AJUSTE.libre), 0, 1); // efecto: nada hasta «libre»
  D.efecto = f; D.pon = (E, id) => { L = E.L; W = E.W; XF = E.XF; XR = E.XR; motorAtras = id === 'raid' || id === 'raptor' || id === 'kart'; quad = id === 'raptor'; kart = id === 'kart'; NO = quad ? /^(puerta|techo|luna|vid|retro)/ : kart ? /^(techo|luna|vid|retro|faro|aleron)/ : /^$/; D.id = id; };
  D.reinicia = () => { Z(); Object.assign(D, { temp: 78, golpes: 0, accidente: null, abandono: false, sesgo: 0, paradas: 0, T: 0 }); dicho = {}; tFallo = tSalta = 0; peorAc = {}; };
  function dana(k, q, g = {}) { if (!(q > 0.004) || NO.test(k)) return; const a = D.d[k], meca = MECANICA.includes(k); let t = meca || g.tipo !== 'chapa' ? q : q * AJUSTE.espectaculo; if (meca) { const Q = (g || {}).q ??= {}; t = Math.min(q, (k === 'motor' ? AJUSTE.topeMotor : AJUSTE.topeMecanica) - (Q[k] || 0)); if (t <= 0) return; Q[k] = (Q[k] || 0) + t; if (D.accidente) { const u = peorAc[k] || 0, m = k === 'motor' ? AJUSTE.topeMotor : AJUSTE.topeAccidente; t = Math.min(t, Math.max(0, m - u)); peorAc[k] = u + t; } } const b = Math.min(1, a + t); if (b <= a) return; D.d[k] = b; rompe(k, a, b, g); if (meca) canta(k, a, b); }
  // el copiloto avisa cuando algo pasa de tocado a roto; cada cosa, una vez
  const PASO = { motor: [[0.35, 'motor1'], [0.70, 'motor2']], radiador: [[0.45, 'agua']], cambio: [[0.50, 'cambio']], direccion: [[0.45, 'direccion']], frenos: [[0.50, 'frenos']], rueda0: [[0.70, 'pinchazo']], rueda1: [[0.70, 'pinchazo']], rueda2: [[0.70, 'pinchazo']], rueda3: [[0.70, 'pinchazo']] };
  function canta(k, a, b) { for (const [u, c] of PASO[k] || []) if (a < u && b >= u && !dicho[k + u]) { dicho[k + u] = 1; dice(c, k); } }
  // golpe: x hacia delante, z a la derecha, y altura, en metros desde el centro del coche; v: m/s contra lo que choca
  D.golpe = (g) => { // g: { x, z, y, v, tipo: 'muro' | 'chapa' | 'cristal' | 'rueda' | 'caida', rueda }
    if (!D.activo || D.abandono) return 0; const e = Math.pow(lim((g.v - AJUSTE.minimo) / AJUSTE.fuerte, 0, 1.15), AJUSTE.exponente); if (e <= 0) return 0; g.e = e;
    if (e > 0.03) { D.golpes++; } const u = g.x / (L / 2), w = g.z / (W / 2), izq = w < 0, S = izq ? 'I' : 'D', al = g.y ?? 0.5, j = (k) => 0.75 + R() * 0.5 * k; // un poco de azar: dos golpes iguales no rompen lo mismo
    const deRueda = (q) => { let m = 9, n = 0; [[XF, -1], [XF, 1], [XR, -1], [XR, 1]].forEach(([x, s], i) => { const t = Math.hypot(g.x - x, (g.z - s * W * 0.44) * 0.9); if (t < m) { m = t; n = i; } }); const c = lim(1.25 - m / 0.95, 0, 1); if (c > 0) { dana('rueda' + n, e * q * c * j(1), g); if (n < 2) { const antes = D.d.direccion; dana('direccion', e * 0.50 * c * j(1), g); if (kart) D.sesgo = lim(D.sesgo + (n ? 1 : -1) * c * lim(e * 2.2, 0, 0.9), -1, 1); else if (D.d.direccion > antes) D.sesgo = lim(D.sesgo + (n ? 1 : -1) * 0.6 * c, -1, 1); } else dana('frenos', e * 0.18 * c, g); } };
    if (D.id === 'c15' && g.tipo !== 'rueda') dana('zaga', e * 1.4 * j(1), g); // cierre flojo: cualquier golpe serio abre las puertas de atrás
    if (g.tipo === 'caida') { for (const n of [0, 1, 2, 3]) dana('rueda' + n, e * 0.30 * j(1), g); dana('cambio', e * 0.22 * j(1), g); dana('direccion', e * 0.16, g); dana('morro', e * 0.4, g); return e; }
    if (g.tipo === 'rueda') { const n = g.rueda ?? 0; dana('rueda' + n, e * 0.75 * j(1), g); dana('cambio', e * 0.14, g); if (n < 2) dana('direccion', e * 0.32 * j(1), g); dana('frenos', e * 0.12, g); return e; }
    if (g.tipo === 'chapa') { const c = u > 0.45 ? ['capo', 'morro', 'faro' + S] : u < -0.45 ? ['aleron', 'zaga', 'lunaT'] : ['puerta' + S, 'vid' + S, 'retro' + S]; dana(c[R() * 3 | 0], (0.16 + 0.45 * e) * j(1), g); } // y además algo suelto de esa zona
    if (al > (quad ? 0.9 : kart ? 0.75 : 1.02)) { // por arriba: techo y cristales
      dana('techo', e * 0.9 * j(1), g); dana(u > 0.05 ? 'lunaP' : 'lunaT', e * 1.25 * j(1) + 0.05, g); dana('vid' + S, e * 0.8 * Math.abs(w) * j(1), g); if (u < -0.35) dana('aleron', e * 1.5 * j(1), g); if (Math.abs(w) > 0.35 && u > 0 && u < 0.5) dana('retro' + S, e * 2.2, g); dana('motor', e * 0.10, g); if (quad || kart) { dana('morro', e * 0.6, g); dana('direccion', e * 0.4, g); } return e; }
    if (u > 0.52) { // morro
      const c = Math.abs(w); dana('morro', e * 1.45 * j(1) + 0.04, g); dana('capo', e * 1.15 * j(1), g); dana('faro' + S, e * (0.7 + 1.2 * c) * j(1), g); if (c < 0.4) dana('faro' + (izq ? 'D' : 'I'), e * 0.9, g); if (!kart) dana('radiador', e * (0.62 - 0.28 * c) * j(1), g); else dana('direccion', e * 0.30 * j(1), g); if (!motorAtras) dana('motor', e * 0.30 * (1 - 0.5 * c) * j(1), g); dana('direccion', e * 0.24 * j(1), g); dana('lunaP', e * 0.45 * j(1), g); if (c > 0.4) deRueda(0.8); return e; }
    if (u < -0.55) { // zaga
      dana('zaga', e * 1.45 * j(1) + 0.04, g); dana('lunaT', e * 0.95 * j(1), g); dana('aleron', e * 0.75 * j(1), g); dana('cambio', e * 0.42 * j(1), g); if (motorAtras) dana('motor', e * 0.30 * j(1), g); if (Math.abs(w) > 0.4) deRueda(0.7); return e; }
    dana('puerta' + S, e * 1.25 * j(1) + 0.03, g); dana('vid' + S, e * 0.95 * j(1), g); if (u > -0.05) dana('retro' + S, e * 2.4 * j(1) + 0.05, g); deRueda(0.9); dana('cambio', e * 0.10, g); if (kart) dana(izq ? 'radiador' : 'motor', e * (izq ? 0.60 : 0.22) * j(1), g); return e; }; // kart: el radiador va a la izquierda y el motor a la derecha
  // cascotes de las tiendas de barro (Alberto, 26-12-2026): desgastan la rueda que los pisa y a veces la pinchan. n: 0 y 1 delante, 2 y 3 detrás; pares, a la izquierda
  D.pisa = (n, pincha) => { const k = 'rueda' + n, a = D.d[k]; if (!D.activo || D.abandono || a > 0.70) return false; if (!pincha) { if (a < 0.45) dana(k, 0.012, {}); return false; } D.d[k] = 0.80; rompe(k, a, 0.80, {}); canta(k, a, 0.80); return true; };
  D.entraAccidente = () => { D.accidente = {}; peorAc = {}; }; D.saleAccidente = () => { D.accidente = null; };
  // BOX: el coche entero vuelve a nuevo. parte(): foto de los daños al llegar; repone(foto, p): lo que queda por arreglar cuando va hecho p (0 a 1)
  D.total = () => { let t = 0; for (const k in D.d) t += D.d[k]; return t; }; D.peor = () => Math.max(...MECANICA.map((k) => D.d[k]));
  D.parte = () => ({ d: { ...D.d }, temp: D.temp, sesgo: D.sesgo });
  D.repone = (f0, p) => { const q = 1 - lim(p, 0, 1); for (const k in f0.d) D.d[k] = f0.d[k] * q; D.sesgo = f0.sesgo * q; D.temp = 80 + (f0.temp - 80) * q; if (q === 0) { D.paradas++; dicho = {}; tFallo = tSalta = 0; } };
  D.factura = () => { const L2 = []; let t = 0; for (const k in D.d) { if (NO.test(k)) continue; const c = D.d[k] < 0.06 ? 0 : Math.round(EUROS[k] * (0.15 + 0.85 * D.d[k]) * (D.id === 'mini' ? 0.45 : D.id === 'c15' ? 0.35 : quad ? 0.4 : kart ? 0.3 : 1) / 10) * 10; if (c) { L2.push([(kart && PIEZAS_KART[k]) || NOMBRE[k], c, D.d[k]]); t += c; } } L2.sort((a, b) => b[1] - a[1]); return { lineas: L2, total: t }; };
  D.estado = () => ({ d: { ...D.d }, temp: D.temp, golpes: D.golpes, sesgo: D.sesgo, paradas: D.paradas }); D.retoma = (e) => { if (!e) return; Object.assign(D.d, e.d); Object.assign(D, { temp: e.temp, golpes: e.golpes, sesgo: e.sesgo, paradas: e.paradas || 0 }); };

  // ---- conducción. Se cuelga por fuera de la física de cada coche: cambia lo que pisa el piloto, el agarre de cada rueda y lo que tarda el cambio
  const puestos = new WeakSet();
  D.engancha = (X) => { if (!X || puestos.has(X)) return; puestos.add(X); const N = X.ruedas, T = X.cfg.transmision, n0 = N.neumatico, p0 = X.paso; 
    N.neumatico = (w, h, vx, vy, Tm, B, I, sup, moja) => { if (!D.activo) return n0.call(N, w, h, vx, vy, Tm, B, I, sup, moja); const e = f('rueda' + w.i), pin = D.d['rueda' + w.i] > 0.70; return n0.call(N, w, h, vx, vy, Tm, B + (pin && Math.abs(vx) > 0.6 ? 55 + 45 * e : 0), I, sup, moja * (1 - (w.eje ? 0.20 : 0.24) * e - (pin ? 0.08 : 0)) * (w.eje && D.d.aleron > 0.8 ? 1 - 0.07 * lim(Math.abs(vx) / 35, 0, 1) : 1)); };
    X.paso = (dt, st, c, ...r) => { if (!D.activo) return p0.call(X, dt, st, c, ...r); const tc = T.tiempoCambio; T.tiempoCambio = tc * (1 + 5.5 * f('cambio')) + 0.10 * f('cambio'); const q = D.mandos(dt, st, c, X); const s = p0.call(X, dt, st, q, ...r); T.tiempoCambio = tc; return s; }; };
  D.mandos = (dt, st, c, X) => { const v = Math.hypot(st.vx, st.vz), mot = f('motor'), cam = f('cambio'), dir = f('direccion'), fre = f('frenos'), M = X.motor; D.T += dt; let g = 1 - 0.38 * mot;
    if (!kart && D.temp > 116) g *= 1 - 0.26 * lim((D.temp - 116) / 12, 0, 1); // el motor se protege: pierde fuerza antes de romperse
    if (D.d.motor > 0.5 && c.thr) { tFallo -= dt; if (tFallo < -0.10) tFallo = 0.5 + R() * (3.4 - 2.4 * mot); if (tFallo < 0) { g *= 0.12; D.falla = 1; } } D.falla = Math.max(0, (D.falla || 0) - dt * 6);
    if (M && M.marcha !== marcha) { if (M.marcha > marcha && cam > 0.25 && R() < 0.34 * cam) { tSalta = 0.22 + 0.30 * cam; D.rasca = 1; } marcha = M.marcha; } if (tSalta > 0) { tSalta -= dt; g *= 0.05; } if (cam > 0.3 && v < 7) g *= 1 - 0.25 * cam; // la marcha no entra a la primera; el embrague patina al salir
    const giro = lim(v / 9, 0, 1), k = 1 - 0.20 * dir; let str = c.str * k + (kart ? 0 : D.sesgo * dir * 0.17 * giro); if (kart) { const t = 0.095 * dir, s = D.sesgo; X.manguetas[0] = s < 0 ? s * t : -0.25 * s * t; X.manguetas[1] = s > 0 ? s * t : -0.25 * s * t; } /* kart: bieleta doblada, la rueda de ese lado apunta mal */ for (const i of [0, 1]) if (D.d['rueda' + i] > 0.7) str += (i ? 1 : -1) * 0.05 * giro; // se va hacia el lado del golpe o de la rueda pinchada
    if (D.abandono) return { ...c, thr: 0, brk: v < 2 ? 1 : 0.10, str: lim(str, -1, 1) };
    return { ...c, thr: c.thr * g, brk: c.brk * (1 - 0.34 * fre), str: lim(str, -1, 1) }; };
  // temperatura y averías que van a más; devuelve lo que hace falta para el humo
  D.paso = (dt, { gas, v, marcha: carrera, motor: K }) => { if (!D.activo || !(dt > 0)) return; if (kart && K) { K.radiador = 1 - 0.85 * f('radiador'); const a = D.d.motor, b = K.gripado ? 1 : Math.max(a, 1 - K.salud); if (b > a) { D.d.motor = b; canta('motor', a, b); } D.temp = K.temp; if (carrera && !D.abandono && D.d.motor >= 0.999) { D.abandono = true; dice('roto'); rompe('motor', 0.9, 1, null); } return; } const r = f('radiador'), meta = 80 + 12 * (gas ? 1 : 0) + r * (16 + 25 * (gas ? 1 : 0)) + 14 * f('motor') - 9 * lim(v / 30, 0, 1); D.temp += (meta - D.temp) * Math.min(1, dt * (meta > D.temp ? 0.050 : 0.075));
    if (carrera && !D.abandono) { if (D.temp > 119) { const a = D.d.motor; D.d.motor = Math.min(1, a + dt * 0.0013 * (D.temp - 119) / 6); canta('motor', a, D.d.motor); } if (D.temp > 112 && !dicho.calor) { dicho.calor = 1; dice('calor'); } if (D.temp < 100) delete dicho.calor;
      if (D.d.motor >= 0.999) { D.abandono = true; dice('roto'); rompe('motor', 0.9, 1, null); } } };
  // testigos del cuadro: 0 apagado, 1 encendido, 2 parpadeando
  D.testigos = () => { const d = D.d, dos = (x, a, b) => (x >= b ? 2 : x >= a ? 1 : 0), ru = Math.max(d.rueda0, d.rueda1, d.rueda2, d.rueda3); return { temperatura: kart ? dos(D.temp, 66, 72) : dos(D.temp, 104, 116), aceite: dos(d.motor, 0.45, 0.72), motor: dos(d.motor, 0.28, 0.60), bateria: dos(Math.max(d.faroI, d.faroD) * 0.6 + d.capo * 0.4, 0.62, 2), frenos: dos(d.frenos, 0.30, 0.70), direccion: dos(d.direccion, 0.30, 0.70), cambio: dos(d.cambio, 0.30, 0.70), rueda: dos(ru, 0.35, 0.70), puerta: quad ? 0 : dos(Math.max(d.puertaI, d.puertaD, d.capo), 0.45, 0.85), luces: dos(Math.max(d.faroI, d.faroD), 0.35, 2) }; };
  return D;
}
