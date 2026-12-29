// Sonido sintetizado (sin archivos): motor por marchas, derrape, viento, gravilla y golpes. M silencia.
import { crearMusica } from './musica.js?v=1';
export function crearSonido() {
  let enMenu = false, coche = null, musica = null;
  let ctx = null, ok = false, eng, eng2, gEng, gTire, gWind, gGrav, noise, lp, volumen = 1;
  let muted = false; try { muted = localStorage.getItem('sep3d_juego_mute') === '1'; } catch (e) { /* sin almacenamiento */ }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); const out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ctx.destination); ctx.out = out; coche = ctx.createGain(); coche.gain.value = enMenu ? 0 : 1; coche.connect(out); musica = crearMusica(ctx, out);
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; gEng = ctx.createGain(); gEng.gain.value = 0.0; eng = ctx.createOscillator(); eng.type = 'sawtooth'; eng2 = ctx.createOscillator(); eng2.type = 'square'; eng.connect(lp); eng2.connect(lp); lp.connect(gEng); gEng.connect(coche); eng.start(); eng2.start();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noise = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
      const mkN = (type, f, q) => { const n = noise(), b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 1; const g = ctx.createGain(); g.gain.value = 0; n.connect(b); b.connect(g); g.connect(coche); return g; };
      gTire = mkN('bandpass', 1700, 4); gWind = mkN('highpass', 1400, 0.7); gGrav = mkN('lowpass', 900, 0.8); ok = true;
    } catch (e) { ok = false; }
  }
  function thump(f) { if (!ok || muted) return; const n = ctx.createOscillator(), g = ctx.createGain(); n.type = 'triangle'; n.frequency.setValueAtTime(110, ctx.currentTime); n.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.25); g.gain.setValueAtTime(Math.min(0.9, 0.2 + f * 0.05), ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3); n.connect(g); g.connect(ctx.out); n.start(); n.stop(ctx.currentTime + 0.32); }
  function beep(f, d) { if (!ok || muted) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.12, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d); o.connect(g); g.connect(ctx.out); o.start(); o.stop(ctx.currentTime + d + 0.02); }
  function boom(v = 0.25) { if (!ok || muted || !ctx) return; const b = ctx.createBufferSource(), n = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2); b.buffer = n; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520 + Math.random() * 300; const g = ctx.createGain(); g.gain.value = v; b.connect(f); f.connect(g); g.connect(ctx.out); b.start(); }
  function update(sp, thr, slip, off, racing, rpm) {
    if (!ok) return; const t = ctx.currentTime, base = 42 + (rpm || 0.2) * 120 + thr * 6;
    eng.frequency.setTargetAtTime(base, t, 0.05); eng2.frequency.setTargetAtTime(base * 0.5, t, 0.05); lp.frequency.setTargetAtTime(380 + base * 5 + thr * 350, t, 0.08);
    gEng.gain.setTargetAtTime(racing ? 0.05 + thr * 0.07 : 0.035, t, 0.08);
    gTire.gain.setTargetAtTime(!off && slip > 3.5 && sp > 5 ? Math.min(0.11, (slip - 3.5) * 0.018) : 0, t, 0.05);
    gWind.gain.setTargetAtTime(Math.min(0.05, sp / 38 * 0.05), t, 0.1);
    gGrav.gain.setTargetAtTime(off && sp > 3 ? Math.min(0.12, sp * 0.006) : 0, t, 0.1);
  }
  function menu(si, con = true, hablan = false) { if (si !== enMenu) { enMenu = si; if (ok) coche.gain.setTargetAtTime(si ? 0 : 1, ctx.currentTime, 0.1); } if (ok) { musica.paso(si && con && !muted); musica.baja(hablan); } } // en el menú, musiquilla en vez de motor
  return { menu, get musica() { return musica; }, get ctx() { return ctx; }, start, update, thump, beep, boom, get muted() { return muted; }, toggle() { muted = !muted; try { localStorage.setItem('sep3d_juego_mute', muted ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } if (ctx) ctx.out.gain.value = muted ? 0 : 0.8; if (!muted) start(); return muted; } };
}
