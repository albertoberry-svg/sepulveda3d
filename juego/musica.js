// Musiquilla del menú: tema propio de juego de carreras, tocado en directo con los osciladores del navegador (no hay archivo que bajar ni que tener en memoria).
// Cada nota es «nota:semicorcheas»; «-» es silencio. Un compás son 16 semicorcheas.
const BPM = 144, S = 60 / BPM / 4, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (+m[3] - 4) * 12 - 9) / 12); };
const ACO = { F: ['F2', 'A3', 'C4', 'E4'], G: ['G2', 'B3', 'D4', 'G4'], Em: ['E2', 'G3', 'B3', 'E4'], Am: ['A2', 'A3', 'C4', 'E4'], C: ['C3', 'G3', 'C4', 'E4'], Dm: ['D3', 'A3', 'D4', 'F4'], E: ['E2', 'G#3', 'B3', 'E4'] };
// partes: acordes, melodía y segunda voz (una entrada por compás)
const P = {
  entrada: { a: 'F G Am Am', m: ['', '', '', '-:8 E5:2 G5:2 A5:2 B5:2'], bat: 1 },
  tema: { a: 'F G Em Am F G C E', bat: 2, m: ['A4:3 C5:3 E5:4 D5:2 C5:2 D5:2', 'B4:3 D5:3 G5:6 F5:2 E5:2', 'E5:3 D5:3 B4:4 G4:2 B4:2 D5:2', 'C5:6 B4:2 A4:5 -:3', 'A4:3 C5:3 E5:4 D5:2 C5:2 D5:2', 'B4:3 D5:3 G5:4 A5:2 G5:2 D5:2', 'E5:3 G5:3 C6:6 B5:2 G5:2', 'G#5:6 E5:2 B4:2 E5:2 G#5:2 B5:2'] },
  tema2: { a: 'F G Em Am F G C C', bat: 2, m: ['A4:3 C5:3 E5:4 D5:2 C5:2 D5:2', 'B4:3 D5:3 G5:6 F5:2 E5:2', 'E5:3 D5:3 B4:4 G4:2 B4:2 D5:2', 'C5:6 B4:2 A4:5 -:3', 'A4:3 C5:3 E5:4 D5:2 C5:2 D5:2', 'B4:3 D5:3 G5:4 A5:2 G5:2 D5:2', 'E5:3 D5:3 C5:9 -:1', '-:8 C5:2 D5:2 E5:2 G5:2'],
    s: ['F4:3 A4:3 C5:4 A4:2 A4:2 A4:2', 'G4:3 B4:3 D5:6 D5:2 B4:2', 'B4:3 B4:3 G4:4 E4:2 G4:2 B4:2', 'A4:6 G4:2 E4:5 -:3', 'F4:3 A4:3 C5:4 A4:2 A4:2 A4:2', 'G4:3 B4:3 D5:4 D5:2 D5:2 B4:2', 'C5:3 B4:3 G4:9 -:1', ''] },
  puente: { a: 'Dm G C Am Dm E Am Am', bat: 3, m: ['F5:4 E5:2 D5:4 A4:2 D5:2 F5:2', 'G5:6 F5:2 D5:4 B4:4', 'E5:4 D5:2 C5:4 G4:2 C5:2 E5:2', 'A5:8 G5:2 E5:2 C5:4', 'F5:2 F5:2 A5:4 G5:2 F5:2 E5:2 D5:2', 'E5:2 G#5:2 B5:6 A5:2 G#5:2 E5:2', 'A5:12 -:4', '-:16'] },
  suelta: { a: 'F G Am E', bat: 1, m: ['', '', '', '-:8 B4:2 E5:2 G#5:2 B5:2'] },
}, ORDEN = ['entrada', 'tema', 'tema2', 'puente', 'tema2', 'suelta'];
const lee = (t) => { const L = []; let p = 0; for (const q of (t || '').split(' ').filter(Boolean)) { const [n, d] = q.split(':'); if (n !== '-') L.push([p, +d, hz(n)]); p += +d; } return L; };
const COMP = ORDEN.flatMap((k) => { const q = P[k], A = q.a.split(' '); return A.map((a, i) => ({ a: ACO[a].map(hz), m: lee(q.m[i]), s: lee(q.s?.[i]), bat: q.bat, ini: i === 0, fin: i === A.length - 1 })); });
export const PASOS = COMP.length * 16, DURA = PASOS * S;
export function crearMusica(ctx, salida, vol = 0.42) {
  const vivos = new Set(); let bus = null, B = null, n = 0, sig = 0, ruido = null, flojo = false;
  const gan = (v, a) => { const g = ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }, filt = (t, f, q, a) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; if (a) b.connect(a); return b; };
  const pan = (p, a) => { if (!ctx.createStereoPanner) return a; const q = ctx.createStereoPanner(); q.pan.value = p; q.connect(a); return q; };
  function monta() {
    if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    bus = gan(vol, salida); flojo = false; const eco = ctx.createDelay(1), vuelve = gan(0.30, eco), ecoF = filt('lowpass', 2600, 0.5, gan(0.26, pan(0.35, bus))); eco.delayTime.value = S * 3; eco.connect(vuelve); eco.connect(ecoF); // eco de corchea con puntillo
    const voz = filt('lowpass', 5200, 0.5, bus); voz.connect(eco); const arp = filt('lowpass', 3400, 0.6, pan(-0.35, bus)); arp.connect(gan(0.5, eco));
    B = { voz, arp, aco: filt('lowpass', 2600, 0.6, pan(0.22, bus)), bajo: filt('lowpass', 1500, 0.6, bus), bat: gan(1, bus), plato: pan(0.28, bus) };
  }
  const nace = (s, t, fin, ...L) => { s.start(t); s.stop(fin); vivos.add(s); s.onended = () => { vivos.delete(s); for (const q of L) q.disconnect(); }; };
  function nota(t, f, dur, v, dst, onda, { de = 0, baja = 0.6, vib = 0, cola = 0.05, ataque = 0.006 } = {}) { // una nota: ataque corto, se posa y se apaga sin chasquido
    const g = gan(0, dst), fin = t + dur + cola * 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.setTargetAtTime(v * baja, t + ataque, 0.09); g.gain.setTargetAtTime(0, t + dur, cola);
    let lf = null; if (vib && dur > 0.35) { lf = ctx.createOscillator(); lf.frequency.value = 5.6; }
    for (const c of de ? [-de, de] : [0]) { const o = ctx.createOscillator(); o.type = onda; o.frequency.value = f; o.detune.value = c; o.connect(g); if (lf) { const p = gan(0, o.detune); p.gain.setValueAtTime(0, t + 0.18); p.gain.linearRampToValueAtTime(vib, t + 0.42); lf.connect(p); } nace(o, t, fin, o, g); }
    if (lf) nace(lf, t, fin, lf);
  }
  function siseo(t, dur, v, tipo, f, q, dst) { const s = ctx.createBufferSource(), g = gan(0, dst), b = filt(tipo, f, q, g); s.buffer = ruido; s.loop = true; s.connect(b); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); nace(s, t, t + dur + 0.02, s, b, g); }
  function parche(t, f0, f1, dur, v) { const o = ctx.createOscillator(), g = gan(0, B.bat); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.55); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); nace(o, t, t + dur + 0.02, o, g); }
  const bombo = (t, v = 0.62) => { parche(t, 165, 47, 0.24, v); siseo(t, 0.018, v * 0.30, 'highpass', 2200, 0.5, B.bat); }, caja = (t, v = 0.34) => { parche(t, 260, 165, 0.12, v * 0.75); siseo(t, 0.17, v, 'bandpass', 2300, 0.45, B.bat); siseo(t, 0.09, v * 0.35, 'highpass', 5200, 0.5, B.bat); };
  function paso16(p, t) { // lo que suena en una semicorchea
    const c = COMP[Math.floor(p / 16) % COMP.length], i = p % 16, [ba, x, y, z] = c.a, b = c.bat;
    for (const [q, d, f] of c.m) if (q === i) { nota(t, f, d * S * 0.90, 0.125, B.voz, 'square', { de: 5, vib: 13 }); nota(t, f, d * S * 0.90, 0.10, B.voz, 'sawtooth', { vib: 13 }); }
    for (const [q, d, f] of c.s) if (q === i) nota(t, f, d * S * 0.88, 0.075, B.voz, 'square', { de: 4 });
    if (i % 2 === 0) { const oct = [0, 0, 1, 0, 0, 1, 0, 1][i / 2]; nota(t, ba * (oct ? 2 : 1) * (ba > 120 ? 0.5 : 1), S * 1.55, 0.25, B.bajo, 'sawtooth', { baja: 0.45, cola: 0.02 }); nota(t, ba * (ba > 120 ? 0.5 : 1), S * 1.5, 0.20, B.bajo, 'triangle', { baja: 0.8, cola: 0.02 }); }
    if ([0, 3, 6, 10, 12].includes(i) && b > 1) for (const f of [x, y, z]) nota(t, f, S * (i === 12 ? 2.6 : 1.5), 0.045, B.aco, 'sawtooth', { de: 7, baja: 0.5, cola: 0.04 });
    { const e = [x, y, z, x * 2, z, y, z, x * 2][i % 8] * 2; if (b === 1 || i % 2 === 0) nota(t, e, S * 0.8, b === 1 ? 0.085 : 0.034, B.arp, 'triangle', { baja: 0.4, cola: 0.05 }); }
    // batería
    if (c.ini) { if (!i) siseo(t, 1.3, 0.15, 'highpass', 4200, 0.4, B.plato); }
    if (c.fin && i >= 12) caja(t, 0.18 + (i - 12) * 0.055); else if (b === 1) { if (i % 4 === 0) bombo(t, 0.5); } else { if (b === 2 ? [0, 6, 8, 14].includes(i) : i % 4 === 0) bombo(t); if (i === 4 || i === 12) caja(t); }
    if (c.fin && i >= 8 && i < 12 && i % 2 === 0) parche(t, 230 - i * 9, 120 - i * 4, 0.2, 0.34);
    if (i % 4 === 2) siseo(t, 0.12, 0.085, 'highpass', 7600, 0.6, B.plato); else if (b > 1 || i % 2 === 0) siseo(t, 0.035, i % 2 ? 0.030 : 0.050, 'highpass', 8200, 0.6, B.plato);
  }
  function apaga(tau = 0.13) { if (!bus) return; const t = ctx.currentTime, b = bus, L = [...vivos]; bus = B = null; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, tau); for (const s of L) { try { s.stop(t + tau * 6); } catch (e) { /* ya acabada */ } } vivos.clear(); setTimeout(() => b.disconnect(), tau * 7000 + 100); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && bus) { apaga(0.03); n -= n % 16; } }); // con la pestaña tapada no suena; al volver sigue por el mismo compás
  return { PASOS, paso16(p, t) { if (!bus) monta(); paso16(p, t); }, get suena() { return !!bus; }, get n() { return n; }, get vivos() { return vivos.size; },
    baja(si) { if (bus && si !== flojo) { flojo = si; bus.gain.setTargetAtTime(vol * (si ? 0.22 : 1), ctx.currentTime, 0.25); } }, // alguien habla por el micrófono en la sala: se aparta
    paso(si) { // en cada fotograma: deja escritas las notas de los próximos segundos, para que un tirón al cargar un coche no la corte
      if (!si || document.hidden) { if (!si && bus) { apaga(); n = 0; } return; } if (ctx.state !== 'running') return; const t = ctx.currentTime; if (!bus) { monta(); sig = t + 0.12; } if (sig < t) sig = t + 0.05;
      for (let k = 0; k < 4 && sig < t + 2.6; k++) { paso16(n, sig); n = (n + 1) % PASOS; sig += S; } } };
}
