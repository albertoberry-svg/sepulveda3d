// Sonido de un 125 de dos tiempos: una explosión por vuelta que excita la cámara de expansión del escape. Bucles calculados aquí a seis regímenes, con gas y sin él, y mezclados según las vueltas.
// Sin gas un dos tiempos «ratea»: falla una explosión de cada pocas, y eso es lo que se oye al soltar.
const RPM = [2600, 4600, 7000, 9600, 12200, 14800];
export function bucle2T(sr, rpm, carga, azar = Math.random) {
  const per = 60 / rpm, nc = Math.max(24, Math.round(1.15 / per)), len = Math.round(nc * per * sr), e = new Float32Array(len), y = new Float32Array(len), alto = Math.min(1, rpm / 12000); let falla = 0;
  for (let c = 0; c < nc; c++) { const j0 = (azar() - 0.5) * (carga ? 0.012 : 0.05) * per; let a = 1 + (azar() - 0.5) * (carga ? 0.22 : 0.5); if (!carga) { falla = azar() < 0.45 && !falla ? 1 : 0; a *= falla ? 0.12 : 1; }
    const t0 = Math.round((c * per + j0) * sr), sube = sr * 0.00012, d1 = sr * (0.00085 - 0.00035 * alto), d2 = sr * (carga ? 0.0016 : 0.0010), n = Math.round(sr * 0.009);
    for (let i = 0; i < n; i++) { const k = (t0 + i + len * 2) % len, s = 1 - Math.exp(-i / sube); e[k] += a * s * (Math.exp(-i / d1) - 0.55 * Math.exp(-i / (d1 * 2.6))) + a * (azar() * 2 - 1) * Math.exp(-i / d2) * (carga ? 0.34 : 0.16); }
    const eco = Math.round((c * per + j0 + 0.0031) * sr); for (let i = 0; i < n >> 1; i++) e[(eco + i + len * 2) % len] -= a * 0.32 * Math.exp(-i / (d1 * 1.5)); } // onda que vuelve del contracono
  const R = carga ? [[190, 3.5, 0.55], [345, 4, 0.85], [610, 4.5, 1.0], [985, 5, 0.95], [1560, 5, 0.70], [2450, 4, 0.46], [3900, 3.5, 0.24], [6200, 3, 0.10]] : [[170, 4, 0.8], [330, 4.5, 0.9], [590, 5, 0.65], [960, 5, 0.40], [1500, 4, 0.20], [2500, 3, 0.09]];
  for (const [f, q, g] of R) { const w = 2 * Math.PI * f / sr, r = Math.exp(-w / (2 * q)), a1 = 2 * r * Math.cos(w), a2 = -r * r, gg = g * (1 - r) * 5; let p = 0, pp = 0; for (let v = 0; v < 2; v++) for (let i = 0; i < len; i++) { const s = e[i] * gg + a1 * p + a2 * pp; pp = p; p = s; if (v) y[i] += s; } }
  let m = 0; for (let i = 0; i < len; i++) m += y[i] * y[i]; m = 1 / (Math.sqrt(m / len) + 1e-9); for (let i = 0; i < len; i++) y[i] = Math.tanh(y[i] * m * (carga ? 0.95 : 0.6)) * 0.5; return y;
}
export function crear2T({ ctx, destino, ruido }) {
  const va = (p, v, t = 0.03) => p.setTargetAtTime(v, ctx.currentTime, t), gan = (v, a) => { const g = ctx.createGain(); g.gain.value = v; g.connect(a); return g; }, filt = (t, f, q, a) => { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; };
  const buf = RPM.map((r) => [0, 1].map((c) => { const y = bucle2T(ctx.sampleRate, r, c), b = ctx.createBuffer(1, y.length, ctx.sampleRate); b.getChannelData(0).set(y); return b; }));
  const lp = filt('lowpass', 7000, 0.4, destino), sal = gan(0, lp), V = buf.map((p) => p.map((b) => { const s = ctx.createBufferSource(), g = gan(0, sal); s.buffer = b; s.loop = true; s.connect(g); s.start(0, Math.random()); return [s, g]; }));
  const adm = gan(0, lp), fA = filt('bandpass', 1100, 1.6, adm); { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.connect(fA); s.start(); } // aspiración por las láminas
  const mezcla = (r) => RPM.map((q, i) => { const a = RPM[i - 1] || 0, b = RPM[i + 1] || 1e5; let k = r <= q ? (i ? (r - a) / (q - a) : 1) : i === RPM.length - 1 ? 1 : (b - r) / (b - q); return Math.sin(Math.max(0, Math.min(1, k)) * Math.PI / 2); });
  let c = 0, vivo = false; const RIV = [];
  return {
    update({ rpm, gas, corte, vol = 1, muerto = false, tapa = false }) { vivo = vol > 0; const r = Math.max(1500, rpm), k = mezcla(r), ob = corte ? 0 : gas; c += (ob - c) * (corte ? 0.75 : 0.45); V.forEach((p, i) => p.forEach(([s, g], q) => { va(g.gain, k[i] * (q ? c : (1 - c) * 0.72), 0.014); va(s.playbackRate, Math.max(0.4, Math.min(1.7, r / RPM[i])), 0.014); }));
      va(sal.gain, muerto ? 0 : vol * (0.17 + 0.19 * Math.min(1, r / 14000)), 0.05); va(lp.frequency, tapa ? 2600 : 3800 + r * 0.42, 0.06); va(adm.gain, muerto ? 0 : vol * c * 0.05 * Math.min(1, r / 11000)); va(fA.frequency, 500 + r * 0.09); },
    calla() { if (!vivo) return; vivo = false; va(sal.gain, 0, 0.05); va(adm.gain, 0, 0.05); },
    // los karts de los demás: dos bucles por kart, a su lado y apagados con la distancia
    rival(i, e) { let r = RIV[i]; if (!e) { if (r) { va(r.g.gain, 0, 0.12); r.s.forEach(([s]) => { try { s.stop(ctx.currentTime + 0.6); } catch (q) { /* ya parado */ } }); RIV[i] = null; } return; }
      if (!r) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gan(1, destino); if (ctx.createStereoPanner) p.connect(destino); const f = filt('lowpass', 2400, 0.4, p), g = gan(0, f); r = RIV[i] = { p, f, g, s: [2, 4].map((k) => { const s = ctx.createBufferSource(), q = gan(0, g); s.buffer = buf[k][1]; s.loop = true; s.connect(q); s.start(0, Math.random()); return [s, q]; }) }; }
      const rp = Math.max(2500, e.rpm * 15500), m = Math.max(0, Math.min(1, (rp - 7000) / 5200)); [2, 4].forEach((k, q) => { va(r.s[q][0].playbackRate, Math.max(0.35, Math.min(2, rp / RPM[k])), 0.04); va(r.s[q][1].gain, Math.sin((q ? m : 1 - m) * Math.PI / 2), 0.05); }); const l = Math.max(0, 1 - e.d / 150); va(r.g.gain, 0.34 * l * l * (e.gas ? 1 : 0.55) / (1 + e.d * 0.05), 0.08); va(r.f.frequency, 800 + 5200 * l * l, 0.1); if (r.p.pan) va(r.p.pan, Math.max(-0.85, Math.min(0.85, e.pan)), 0.08); },
  };
}
