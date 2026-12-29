// Megafonía de la pantalla gigante: la sintonía de la retransmisión (original, taller_blender/pantalla/musica_tv.py) y el speaker, grabado (taller_blender/pantalla/speaker/). Más fuerte y más clara cuanto más cerca.
// El speaker son archivos cortos en mat/voz/ que salen por los altavoces con su eco; no usa la voz del aparato. Si el copiloto está cantando una curva, espera.
const ALCANCE = 330, SOLAPE = 0.4, COMPASES = 64 * 60 / 132; // metros; la sintonía lleva 0,4 s de más a cada lado para que el bucle no se note
const uno = (l) => l[Math.floor(Math.random() * l.length)], lim = (v, a, b) => Math.max(a, Math.min(b, v)), u = (n) => new URL(n, import.meta.url);

export function crearMegafonia({ snd, centro }) {
  let buf = null, pide = null, N = null, src = null, fuerza = 0, dAnt = null, voz = null, fin = 0, cola = null, hechas = new Set(), calla = 0;
  const VOZ = new Map(), M = { vol: 0, dist: 0, dicho: [], musica: true };
  const abre = async (ctx, n) => { const r = await fetch(u(n)); if (!r.ok) throw new Error(n + ' ' + r.status); const a = await r.arrayBuffer(); return new Promise((ok, mal) => { const p = ctx.decodeAudioData(a, ok, mal); if (p && p.catch) p.catch(mal); }); };
  const trae = (ctx, n) => { if (!VOZ.has(n)) { VOZ.set(n, null); abre(ctx, `mat/voz/${n}.m4a?v=2`).then((b) => VOZ.set(n, b)).catch((e) => console.warn('speaker', e)); } return VOZ.get(n); };
  function monta(ctx) { // altavoces de recinto: sin graves profundos, medios marcados, el aire se come los agudos y la ladera devuelve el eco
    const f = (t, fr, q, g) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = fr; b.Q.value = q; if (g) b.gain.value = g; return b; }, G = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : G(1); pan.connect(snd.salida);
    const linea = (grave, medio, sube, tardo, vuelve) => { const L = { vol: G(0), alto: f('highpass', grave, 0.7), cuerpo: f('peaking', medio, 0.8, sube), aire: f('lowpass', 1200, 0.5), eco: ctx.createDelay(1), vuelta: G(vuelve), mez: G(0.3) }; L.eco.delayTime.value = tardo; L.vol.connect(L.alto); L.alto.connect(L.cuerpo); L.cuerpo.connect(L.aire); L.aire.connect(pan); L.aire.connect(L.eco); L.eco.connect(L.vuelta); L.vuelta.connect(L.eco); L.eco.connect(L.mez); L.mez.connect(pan); return L; };
    N = { pan, mus: linea(130, 1500, 4, 0.21, 0.22), voz: linea(240, 2300, 3, 0.27, 0.30), agacha: G(1) }; N.agacha.connect(N.mus.vol);
  }
  const para = () => { if (src) { try { src.stop(); } catch (e) { /* ya parada */ } src.disconnect(); src = null; } };
  const callaVoz = () => { if (voz) { try { voz.stop(); } catch (e) { /* ya acabada */ } voz = null; } cola = null; fin = 0; };
  function suena(ctx) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = SOLAPE; src.loopEnd = SOLAPE + COMPASES; src.connect(N.agacha); src.start(0, SOLAPE + Math.floor(Math.random() * 4) * COMPASES / 4); }

  // ---- speaker
  const copiloto = () => !!snd.habla?.();
  function habla(ctx, id, l) { // id: momento; l: frases posibles. Espera a que esté descargada y a que acabe la anterior
    if (hechas.has(id) || ctx.currentTime < fin) return; const c = cola && cola.id === id ? cola : (cola = { id, n: uno(l), t: ctx.currentTime }), b = trae(ctx, c.n); if (!b || (copiloto() && ctx.currentTime - c.t < 1.2)) return; // al copiloto se le espera como mucho 1,2 s: hay navegadores que dejan «hablando» encendido
    hechas.add(id); cola = null; voz = ctx.createBufferSource(); voz.buffer = b; voz.connect(N.voz.vol); voz.start(); fin = ctx.currentTime + b.duration + 0.25; M.dicho.push(c.n); if (M.dicho.length > 20) M.dicho.shift();
  }
  // Aitor va en el Hyundai (lo pone en el cristal): casi en la mitad de las pasadas el speaker lo nombra, una vez por pasada y sin repetir frase en la misma carrera
  const AITOR = { llega: ['aitor_llega1', 'aitor_llega2'], vuelve: ['aitor_vuelve1', 'aitor_vuelve2'], frena: ['aitor_frena'], sale: ['aitor_sale1', 'aitor_sale2'] }; let plan = {}, dichas = new Set();
  function deAitor(id, lap, donde) { if (id !== 'utilitario') return null; if (!(lap in plan)) { const q = Math.random() < 0.45 ? uno(['llega', 'llega', 'frena', 'sale']) : '', L = q ? AITOR[q === 'llega' && lap > 1 ? 'vuelve' : q].filter((n) => !dichas.has(n)) : []; plan[lap] = L.length ? [q, uno(L)] : ['', '']; if (L.length) dichas.add(plan[lap][1]); } return plan[lap][0] === donde ? plan[lap][1] : null; }
  const llega = (id, lap) => deAitor(id, lap, 'llega') || (lap === 1 ? 'llega_' + id : lap === 2 ? 'vuelta2' : 'vuelta3');
  function guion(ctx, { k, v, lap, id, difer: d, modo, parado }) {
    const km = v * 3.6, L = lap + ':';
    if (modo === 'repite') return habla(ctx, L + 'rep', ['repe1', 'repe2']);
    if (modo === 'anuncio') return habla(ctx, L + 'anu', ['peri']);
    if (parado > 14) return habla(ctx, L + 'para', ['parado1', 'parado2']);
    if (v < 6) return;
    if (k >= 252 && k < 270 && !(id === 'kart' && lap === 1)) return habla(ctx, L + 'llega', [llega(id, lap)]);
    if (k >= 282 && k < 300) return habla(ctx, L + 'vel', [km < 97 ? 'aplauso' : 'v' + Math.min(160, Math.round(km / 10) * 10)]);
    if (k >= 319 && k < 336) { const a = deAitor(id, lap, 'frena'); return habla(ctx, L + 'frena', a ? [a] : ['horquilla1', 'horquilla2', 'horquilla3']); }
    if (k >= 341 && k < 366 && deAitor(id, lap, 'sale')) return habla(ctx, L + 'sale', [deAitor(id, lap, 'sale')]);
    if (k >= 341 && k < 366) return habla(ctx, L + 'sale', d === null || d === undefined ? ['sale1', 'sale2'] : d < -0.6 ? ['delante1', 'delante2'] : d < 0.6 ? ['cerca'] : d < 8 ? ['detras1', 'detras2'] : ['lejos']);
  }

  return { M, para, get nodos() { return N; }, get suena() { return !!src; }, get hablando() { return !!snd.ctx && snd.ctx.currentTime < fin; },
    paso({ cam, dentro, corre, carrera, k, v, lap, id, difer, modo, parado, dt }) {
      const ctx = snd.ctx, d = cam.position.distanceTo(centro); M.dist = d; if (!ctx || !snd.salida) return; const t = ctx.currentTime;
      if (!carrera && (hechas.size || voz)) { hechas = new Set(); plan = {}; dichas = new Set(); callaVoz(); } // carrera nueva, frases nuevas
      if (carrera && d < 700) { if (!pide) pide = abre(ctx, 'mat/tele_musica.m4a?v=1').then((b) => { buf = b; }).catch((e) => console.warn('megafonía', e)); if (d > ALCANCE && !(id === 'kart' && lap === 1)) trae(ctx, llega(id, lap)); } // se descarga un poco antes de llegar
      if (d > ALCANCE + 40 || !carrera) { if (N) { N.mus.vol.gain.setTargetAtTime(0, t, 0.15); N.voz.vol.gain.setTargetAtTime(0, t, 0.15); } fuerza = 0; M.vol = 0; if (src && (calla += dt) > 1.5) para(); dAnt = null; return; }
      calla = 0; if (!N) monta(ctx); if (buf && !src && M.musica) suena(ctx);
      const q = lim(1 - (d - 18) / (ALCANCE - 18), 0, 1); fuerza = q ** 1.35; const e = cam.matrixWorld.elements, lado = ((centro.x - cam.position.x) * e[0] + (centro.y - cam.position.y) * e[1] + (centro.z - cam.position.z) * e[2]) / d;
      const habla = t < fin, vol = corre ? fuerza * (dentro ? 0.62 : 0.8) : 0, vv = corre ? (0.55 + 0.75 * fuerza) * (dentro ? 0.8 : 1) * (habla && copiloto() ? 0.45 : 1) : 0; M.vol = vol; N.mus.vol.gain.setTargetAtTime(vol, t, 0.08); N.voz.vol.gain.setTargetAtTime(vv, t, 0.08); N.agacha.gain.setTargetAtTime(habla ? 0.26 : 1, t, 0.12);
      N.mus.aire.frequency.setTargetAtTime((dentro ? 700 : 900) + (dentro ? 3300 : 8000) * q * q, t, 0.1); N.voz.aire.frequency.setTargetAtTime((dentro ? 2400 : 2800) + (dentro ? 2600 : 6000) * q, t, 0.1); N.mus.mez.gain.setTargetAtTime(0.42 - 0.26 * q, t, 0.2); N.voz.mez.gain.setTargetAtTime(0.50 - 0.26 * q, t, 0.2);
      if (N.pan.pan) N.pan.pan.setTargetAtTime(lim(lado * 0.75, -0.75, 0.75), t, 0.08);
      if (src && dt > 0) { const vr = dAnt === null ? 0 : lim((dAnt - d) / dt, -60, 60); dAnt = d; src.playbackRate.setTargetAtTime(1 + vr / 343 * 0.45, t, 0.25); } // el tono sube al acercarte y baja al alejarte
      if (corre) guion(ctx, { k, v, lap, id, difer, modo, parado });
    } };
}
