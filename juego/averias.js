// Avisos de avería (Alberto, 26-12-2026): cuando algo se estropea sale unos segundos una ficha con su icono, el color del daño y qué se nota en el coche, y la lee el copiloto.
// Los textos dicen lo que de verdad cambia en danos.js: si allí se toca un efecto, hay que cambiarlo aquí.
import { NOMBRE, MECANICA } from './danos.js?v=6';
import { ICO, color } from './panel-danos.js?v=10';
const NIVEL = [0.18, 0.40, 0.70, 0.90], ESTADO = [['tocado', 'tocada', 'tocados'], ['dañado', 'dañada', 'dañados'], ['muy dañado', 'muy dañada', 'muy dañados'], ['roto', 'rota', 'rotos']];
const GENERO = { motor: 0, radiador: 0, cambio: 0, direccion: 1, frenos: 2, rueda0: 1, rueda1: 1, rueda2: 1, rueda3: 1 }, IGUAL = 'Aguanta: de momento va igual';
const EFECTO = {
  motor: [IGUAL, 'Pierde fuerza', 'Poca fuerza y da tirones', 'Está a punto de pararse'],
  radiador: [IGUAL, 'Pierde agua: vigila la temperatura', 'El motor se calienta: levanta el pie en las rectas', 'Sin agua: afloja o romperás el motor'],
  cambio: [IGUAL, 'Las marchas tardan más en entrar', 'Entran tarde y alguna se salta', 'Casi no entran las marchas'],
  direccion: [IGUAL, 'Gira menos y se va hacia la {lado}', 'Se va hacia la {lado}: ve corrigiendo', 'Apenas obedece y tira a la {lado}'],
  frenos: [IGUAL, 'Frena algo menos', 'Frena bastante menos: anticípate', 'Casi sin frenos: frena mucho antes'],
  rueda: [IGUAL, 'Agarra menos en ese lado', 'Pinchazo: agarra poco y el coche tira', 'En la llanta: apenas agarra'],
};
// carrocería: [nombre, icono, a partir de cuánto se avisa, estado, efecto]
const NADA = 'No afecta a la marcha';
const PIEL = {
  capo: [['Capó', 'capo', 0.35, 'suelto', NADA], ['Capó', 'capo', 0.70, 'perdido', NADA]], morro: [['Paragolpes delantero', 'golpe', 0.40, 'colgando', NADA], ['Paragolpes delantero', 'golpe', 0.75, 'perdido', NADA]], zaga: [['Paragolpes trasero', 'golpe', 0.40, 'colgando', NADA], ['Paragolpes trasero', 'golpe', 0.75, 'perdido', NADA]],
  puertaI: [['Puerta izquierda', 'puerta', 0.45, 'abierta', NADA], ['Puerta izquierda', 'puerta', 0.85, 'perdida', NADA]], puertaD: [['Puerta derecha', 'puerta', 0.45, 'abierta', NADA], ['Puerta derecha', 'puerta', 0.85, 'perdida', NADA]],
  aleron: [['Alerón', 'ala', 0.50, 'torcido', NADA], ['Alerón', 'ala', 0.80, 'perdido', 'Agarra menos detrás cuando vas rápido']], lunaP: [['Parabrisas', 'cristal', 0.42, 'agrietado', 'Se ve peor la carretera']], lunaT: [['Luneta trasera', 'cristal', 0.55, 'rota', NADA]], vidI: [['Ventanilla izquierda', 'cristal', 0.50, 'rota', NADA]], vidD: [['Ventanilla derecha', 'cristal', 0.50, 'rota', NADA]],
  retroI: [['Retrovisor izquierdo', 'espejo', 0.35, 'perdido', NADA]], retroD: [['Retrovisor derecho', 'espejo', 0.35, 'perdido', NADA]], faroI: [['Faro izquierdo', 'luces', 0.80, 'roto', NADA]], faroD: [['Faro derecho', 'luces', 0.80, 'roto', NADA]],
};
const QUAD = { morro: 'Aletas delanteras', capo: 'Carenado', zaga: 'Colín', aleron: 'Aletas traseras' };
const DIB = { ...ICO, radiador: ICO.temperatura, capo: 'M2.500 17h19M3.500 17c0-3 1.500-4.500 4-4.500h3L19 5M10.500 12.500h8c1.500 0 2.500 2 2.500 4.500M6 17v2.500M18 17v2.500', golpe: 'M12 2.500l2 5 4.500-2.500-1.500 5 5 1.500-4.500 2.500 2.500 4.500-5-1-2 4.500-2.500-4.500-5 2 2-5-5-2 5-2-2-4.500 5 1.500z', ala: 'M2.500 7l19-1.500v3.500l-19 1.500zM7 10.500V17M17 9.500V17M4.500 17h15', cristal: 'M6 5h12l3.500 14h-19zM12 5l-1.500 5 3.500 2-3 3 1 4M10.500 10L6 12M14 12l4 1.500', espejo: 'M4 6h11c2 0 3.500 2 3.500 4.500S17 15 15 15H4zM8 15l2 4.500h4' };
const CSS = `#averia{position:fixed;left:50%;bottom:26px;z-index:4;transform:translateX(-50%);display:flex;align-items:center;gap:16px;min-width:330px;max-width:min(560px,46vw);box-sizing:border-box;padding:12px 22px 14px 12px;border-radius:12px;background:rgba(12,15,20,.86);color:#fff;pointer-events:none;overflow:hidden;font-family:'Avenir Next Condensed','Arial Narrow',system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45);animation:avin .25s cubic-bezier(.2,.9,.3,1.2)}#averia[hidden]{display:none}@keyframes avin{from{opacity:0;transform:translate(-50%,24px)}}
#averia .ic{flex:none;width:66px;height:66px;border-radius:9px;background:var(--c);display:grid;place-items:center}#averia svg{width:46px;height:46px;fill:none;stroke:#0b0e12;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}#averia.grave .ic{animation:avpar .5s steps(2,jump-none) infinite}@keyframes avpar{to{opacity:.45}}
#averia .n{font-size:24px;font-weight:700;line-height:1.1}#averia .n b{color:var(--c);text-transform:uppercase}#averia .e{margin-top:4px;font-size:19px;font-weight:600;line-height:1.2;color:#dbe3e8}#averia .o{margin-top:3px;font-size:15px;color:#9fb0ba}#averia .o:empty{display:none}#averia i{position:absolute;left:0;bottom:0;height:4px;width:100%;background:var(--c);transform-origin:left;animation:avt linear forwards}@keyframes avt{to{transform:scaleX(0)}}
body.vista #averia,body.pixel #averia,body.accidente #averia{display:none}
@media(max-width:1150px),(max-height:620px){#averia{gap:11px;min-width:0;padding:8px 15px 10px 8px;border-radius:9px;max-width:42vw}#averia .ic{width:44px;height:44px;border-radius:7px}#averia svg{width:32px;height:32px}#averia .n{font-size:17px}#averia .e{font-size:14.5px}#averia .o{display:none}}
@media(max-width:700px) and (orientation:portrait){#averia{left:108px;transform:none;animation:none;bottom:auto;top:236px;max-width:calc(100vw - 118px)}#averia .n{font-size:16px}#averia .e{font-size:13.5px}}
@media(max-height:560px) and (min-width:701px){body.touch #averia{bottom:auto;top:97px;padding:5px 13px 8px 6px}body.touch #averia .ic{width:38px;height:38px}body.touch #averia svg{width:28px;height:28px}}
@media(prefers-reduced-motion:reduce){#averia,#averia.grave .ic{animation:none}}`;
// todo lo que el copiloto puede leer de aquí: con esta lista se graba su voz (taller_blender/copiloto/)
export function frasesAverias() { const F = []; for (const p of MECANICA) for (let n = 0; n < 4; n++) for (const l of ['izquierda', 'derecha']) F.push(`${NOMBRE[p]} ${ESTADO[n][GENERO[p]]}. ${n ? EFECTO[p.startsWith('rueda') ? 'rueda' : p][n].replace('{lado}', l) : 'De momento va igual'}.`); for (const p in PIEL) for (const f of PIEL[p]) { F.push(`${f[0]} ${f[3]}. ${f[4]}. Y más chapa.`); if (QUAD[p]) F.push(`${QUAD[p]} ${p === 'capo' || p === 'zaga' || f[3] === 'colgando' ? f[3] : f[3].replace(/o$/, 'as')}.`); } F.push('Motor roto. Se acabó la carrera.'); return F; }
export function crearAverias(D, { di = () => {}, habla = () => false, suena = () => {} } = {}) {
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); const el = document.createElement('div'); el.id = 'averia'; el.hidden = true; el.setAttribute('role', 'status'); document.body.appendChild(el);
  let cola = [], pila = new Map(), junta = 0, queda = 0, espera = 0, sale = null; const visto = {};
  const V = { el, get cola() { return cola; }, get sale() { return sale; },
    limpia() { cola = []; pila.clear(); queda = espera = 0; sale = null; el.hidden = true; for (const k in visto) delete visto[k]; },
    roto() { V.limpia(); muestra({ p: 'motor', m: true, g: 9, d: 1, ic: 'motor', n: 'Motor', s: 'roto', e: 'Se acabó la carrera', voz: 'Motor roto. Se acabó la carrera.' }); },
    // una pieza ha pasado de a a b: solo interesa si cambia de estado
    apunta(p, a, b) { const m = MECANICA.includes(p), L = m ? NIVEL : (PIEL[p] || []).map((x) => x[2]); let n = -1; L.forEach((u, i) => { if (a < u && b >= u) n = i; }); if (n < 0 || (p === 'motor' && b >= 0.999)) return; pila.set(p, { p, n, m, d: b }); junta = 0.35; },
    paso(dt, quieto) { if (quieto) return; if (pila.size && (junta -= dt) <= 0) { const L = [...pila.values()]; pila.clear(); const M = L.filter((x) => x.m).sort((x, y) => y.n - x.n || y.d - x.d), C = L.filter((x) => !x.m).sort((x, y) => (peso(y) - peso(x)));
        const F = M.filter((x) => x.n > 0).slice(0, 2).map(ficha), t = M.filter((x) => x.n === 0); if (C.length) F.push(chapa(C)); if (t.length && !F.some((x) => x.m)) { const f = ficha(t[0]); if (t.length > 1) f.o = 'También: ' + t.slice(1, 4).map((x) => NOMBRE[x.p].toLowerCase()).join(', '); F.push(f); } for (const f of F) { cola = cola.filter((x) => x.p !== f.p); cola.push(f); } cola.sort((x, y) => y.g - x.g); cola.length = Math.min(3, cola.length); }
      if (queda > 0) { queda -= dt; if (queda <= 0 || (cola[0] && cola[0].g >= 3 && sale && cola[0].g > sale.g && queda < 3.4)) { queda = 0; sale = null; el.hidden = true; } } if (queda <= 0 && cola.length) { espera += dt; if (habla() && espera < 2.6) return; espera = 0; muestra(cola.shift()); } } };
  const peso = (x) => ({ lunaP: 3, aleron: 2.5, capo: 2, puertaI: 2, puertaD: 2 }[x.p] || 1) + x.n;
  const css = (d) => `rgb(${color(d).join(',')})`;
  function ficha({ p, n, d }) { const r = p.startsWith('rueda'), e = EFECTO[r ? 'rueda' : p][n].replace('{lado}', D.sesgo < 0 ? 'izquierda' : 'derecha'), s = ESTADO[n][GENERO[p]]; return { p, m: true, g: n + 1, d, ic: r ? 'rueda' : p, n: NOMBRE[p], s, e, voz: `${NOMBRE[p]} ${s}. ${n ? e : 'De momento va igual'}.` }; }
  function chapa(C) { const q = D.id === 'raptor', t = (x) => { const f = PIEL[x.p][x.n]; return q && QUAD[x.p] ? [QUAD[x.p], f[1], f[2], x.p === 'capo' || x.p === 'zaga' ? f[3] : f[3] === 'colgando' ? f[3] : f[3].replace(/o$/, 'as'), x.p === 'aleron' ? NADA : f[4]] : f; }, f = t(C[0]); return { p: 'chapa', m: false, g: f[4] === NADA ? 1 : 2, d: C[0].d, ic: f[1], n: f[0], s: f[3], e: f[4], o: C.length > 1 ? 'También: ' + C.slice(1, 4).map((x) => { const y = t(x); return `${y[0].toLowerCase()} ${y[3]}`; }).join(', ') : '', voz: `${f[0]} ${f[3]}${C.length > 1 ? '. Y más chapa' : ''}. ${f[4]}.` }; }
  function muestra(f) { sale = f; queda = 4.6 + (f.o ? 0.6 : 0); el.hidden = true; el.style.setProperty('--c', css(Math.max(f.d, 0.24))); el.className = f.g >= 3 && f.m ? 'grave' : ''; el.innerHTML = `<div class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${DIB[f.ic]}"/></svg></div><div><div class="n">${f.n} <b>${f.s}</b></div><div class="e">${f.e}</div><div class="o">${f.o || ''}</div></div><i style="animation-duration:${queda}s"></i>`; void el.offsetWidth; el.hidden = false; suena(f); di(f.voz); }
  return V;
}
