// Mandos, volantes y joysticks por USB o Bluetooth. Los que siguen el esquema estándar (Xbox, PlayStation…) van solos; los demás se calibran una vez, desde el menú.
const ZM = 0.07, lim = (v) => Math.max(0, Math.min(1, v));
export function crearMando(H) { // H: { fase, tecla(k), pulsa(k, si), mira(x, y), avisa(txt), menu() }
  const M = { x: 0, g: 0, b: 0, on: false, id: '', cal: null, paso: -1 }, ant = {}; let idx = -1, base = null, rep = 0, espera = 0, mirando = false;
  const clave = (p) => 'sep3d_mando_' + p.id.slice(0, 60), lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lista = () => { try { return [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected); } catch (e) { return []; } };
  const bot = (p, i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
  const curva = (v) => { const a = lim((Math.abs(v) - ZM) / (0.94 - ZM)); return Math.sign(v) * a ** 1.08; }; // casi lineal, y llega al tope un poco antes del final
  const mide = (p, c) => { if (!c) return 0; if (c.t === 'b') return bot(p, c.i); return ((p.axes[c.i] || 0) - c.a) / (c.z - c.a || 1); };
  const una = (k, si, f) => { if (si && !ant[k]) f(); ant[k] = si; };
  const PASOS = [['dir', 'Gira a la DERECHA hasta el tope'], ['gas', 'Pisa o pulsa el ACELERADOR'], ['fre', 'Pisa o pulsa el FRENO'], ['man', 'Pulsa el botón del FRENO DE MANO'], ['cam', 'Pulsa el botón de CAMBIAR CÁMARA']];
  const caja = document.createElement('div'); caja.id = 'mandoley'; caja.hidden = true; document.body.appendChild(caja);
  const ps = (id) => /054c|dualsense|dualshock|playstation|^wireless controller/i.test(id) && !/xbox|045e/i.test(id);
  const letrero = (p) => { const s = ps(p.id), q = s ? ['R2', 'L2', '✕', '△', '□', 'OPTIONS', 'L1 / R1'] : ['RT', 'LT', 'A', 'Y', 'X', 'MENÚ', 'LB / RB'];
    caja.innerHTML = M.cal ? '<b>MANDO CALIBRADO</b><span>Tecla <i>J</i> para calibrarlo otra vez</span>' : `<b>MANDO CONECTADO</b><span><i>◉</i>Girar</span><span><i>${q[0]}</i>Acelerar</span><span><i>${q[1]}</i>Frenar</span><span><i>${q[2]} / ${s ? '○' : 'B'}</i>Freno de mano: toque corto</span><span><i>${q[3]}</i>Cámara</span><span><i>${q[4]}</i>Cuenta atrás · volver a pista (+5 s)</span><span><i>${q[5]}</i>Pausa</span><span><i>◀ ▶</i>Elegir coche</span><span><i>${q[2]}</i>Empezar</span>`; };
  const pide = () => { caja.innerHTML = `<b>CALIBRAR MANDO · ${M.paso + 1} de ${PASOS.length}</b><span class="gr">${PASOS[M.paso][1]}</span><span>Esc para dejarlo</span>`; };
  const foto = (p) => ({ a: [...p.axes], b: p.buttons.map((_, i) => bot(p, i)) });
  M.calibra = () => { const p = lista().find((q) => q.index === idx); if (!p || H.fase() !== 'ready') return false; M.paso = 0; M.cal = {}; base = foto(p); espera = 0.5; pide(); return true; };
  M.deja = () => { if (M.paso < 0) return false; M.paso = -1; const p = lista().find((q) => q.index === idx); M.cal = p ? lee(clave(p)) : null; if (p) letrero(p); return true; };
  const calibrando = (p, dt) => { espera -= dt; if (espera > 0) { base = foto(p); return; }
    let m = null, d = 0.55; p.axes.forEach((v, i) => { const e = Math.abs(v - base.a[i]); if (e > d && !(M.paso && M.cal.dir && M.cal.dir.t === 'a' && M.cal.dir.i === i)) { d = e; m = { t: 'a', i, a: base.a[i], z: v }; } }); if (!m) p.buttons.forEach((_, i) => { if (bot(p, i) > 0.6 && base.b[i] < 0.3) m = { t: 'b', i }; });
    if (!m) return; if (m.t === 'a') m.z = m.a + Math.sign(m.z - m.a) * (Math.abs(m.a) > 0.6 ? 2 * Math.abs(m.a) : 1);
    M.cal[PASOS[M.paso][0]] = m; M.paso++; espera = 1.1; if (M.paso >= PASOS.length) { M.paso = -1; try { localStorage.setItem(clave(p), JSON.stringify(M.cal)); } catch (e) { /* sin almacenamiento */ } letrero(p); H.avisa('Mando calibrado'); } else pide(); };
  M.vibra = (f, ms = 180) => { if (!M.on || f <= 0.02) return; const p = lista().find((q) => q.index === idx), v = p && p.vibrationActuator; try { v && v.playEffect && v.playEffect('dual-rumble', { duration: ms, strongMagnitude: lim(f), weakMagnitude: lim(f * 0.7) })?.catch?.(() => {}); } catch (e) { /* sin vibración */ } };
  M.lee = (dt) => {
    const L = lista(); let p = L.find((q) => q.index === idx); const act = L.find((q) => q !== p && (q.buttons.some((b) => b.pressed) || q.axes.slice(0, 2).some((v) => Math.abs(v) > 0.6 && Math.abs(v) < 0.999)));
    if (!p || act) { const n = act || L[0]; if (!n) { if (M.on) { suelta(); H.avisa('Mando desconectado'); } return; }
      if (n.index !== idx || !M.on) { suelta(); idx = n.index; p = n; M.on = true; M.id = n.id; M.cal = n.mapping === 'standard' ? null : lee(clave(n)); document.body.classList.add('mando'); caja.hidden = false; letrero(n); for (const k of ['a', 'b', 'x', 'y', 's', 'm', 'l', 'r', 'v']) ant[k] = true; if (n.mapping !== 'standard' && !M.cal) { if (!M.calibra()) M.pend = true; } else H.avisa('Mando conectado'); } }
    const fase = H.fase(); if (M.pend && fase === 'ready') { M.pend = false; M.calibra(); }
    if (M.paso >= 0) { M.x = M.g = M.b = 0; if (fase !== 'ready') M.deja(); else calibrando(p, dt); return; }
    if (fase === 'nombre' || fase === 'load') { M.x = M.g = M.b = 0; return; }
    let acepta, atras, cam, vuelta, menu, lx, mano, izq, der, ver = false;
    if (M.cal) { const c = M.cal; lx = mide(p, c.dir); M.g = lim((mide(p, c.gas) - 0.04) / 0.92); M.b = lim((mide(p, c.fre) - 0.04) / 0.92); mano = mide(p, c.man) > 0.5; cam = mide(p, c.cam) > 0.5; acepta = mano; atras = vuelta = menu = izq = der = false; }
    else if (p.mapping === 'standard') { const cr = bot(p, 15) - bot(p, 14); lx = Math.abs(cr) > 0.5 ? cr : p.axes[0] || 0; M.g = lim((bot(p, 7) - 0.03) / 0.95); M.b = lim((bot(p, 6) - 0.03) / 0.95); acepta = bot(p, 0) > 0.5; atras = bot(p, 1) > 0.5; vuelta = bot(p, 2) > 0.5; cam = bot(p, 3) > 0.5; izq = bot(p, 4) > 0.5; der = bot(p, 5) > 0.5; menu = bot(p, 9) > 0.5; ver = bot(p, 8) > 0.5; mano = acepta || atras; }
    else { M.x = M.g = M.b = 0; return; }
    M.x = curva(Math.max(-1, Math.min(1, lx)));
    if (fase === 'ready' || fase === 'otra' || fase === 'top') { M.g = M.b = 0; if (ant.mano) { ant.mano = false; H.pulsa(' ', false); } una('a', acepta || menu, () => H.tecla('Enter')); if (fase !== 'ready') una('b', atras, () => H.tecla('Escape')); else ant.b = atras;
      const s = Math.abs(lx) > 0.6 ? Math.sign(lx) : 0; rep -= dt; if (fase === 'ready' && s && (s !== ant.dir || rep <= 0)) { H.tecla(s < 0 ? 'ArrowLeft' : 'ArrowRight'); rep = s !== ant.dir ? 0.6 : 0.35; } ant.dir = s; una('x', vuelta, () => fase === 'ready' && H.tecla('g')); una('y', cam, () => fase === 'ready' && H.tecla('b')); una('s', menu, () => {}); una('l', izq, () => {}); una('r', der, () => {}); una('v', ver, () => fase === 'ready' && H.tecla('n')); return; }
    ant.a = acepta || menu; ant.b = atras; if (mano !== !!ant.mano) { ant.mano = mano; H.pulsa(' ', mano); }
    una('y', cam, () => H.tecla('c')); una('x', vuelta, () => H.tecla(fase === 'sale' ? 'x' : 't')); if (M.cal && fase === 'sale') una('sa', acepta, () => H.tecla('x')); una('s', menu, () => H.tecla('p')); una('l', izq, () => H.tecla('q')); una('r', der, () => H.tecla('e'));
    if (!M.cal) { const rx = p.axes[2] || 0, ry = p.axes[3] || 0, l = Math.hypot(rx, ry); if (l > 0.18) { mirando = true; H.mira(-Math.sign(rx) * Math.abs(rx) ** 1.5 * 2.6, -ry * 0.5); } else if (mirando) { mirando = false; H.mira(0, 0); } } };
  const suelta = () => { M.on = false; M.x = M.g = M.b = 0; M.paso = -1; if (ant.mano) { ant.mano = false; H.pulsa(' ', false); } document.body.classList.remove('mando'); caja.hidden = true; idx = -1; };
  return M;
}
