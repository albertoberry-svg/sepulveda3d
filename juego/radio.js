// Copiloto por la radio del casco: frases grabadas con voz clara (taller_blender/copiloto/) en una sola tira, mat/copiloto.m4a, con sus tiempos en copiloto-datos.js.
// Aquí solo se buscan y se encadenan: chasquido al abrir, frases, chasquido al cerrar. La radio (ligera, para que se entienda) ya va en la grabación.
import { LIGERO } from './ligero.js?v=2';
import { FRASES, MARCA, VERSION } from './copiloto-datos.js?v=20';
export const norma = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const trozos = (t) => t.split(/[.!?¡¿]+/).map(norma).filter(Boolean);
export function crearRadio({ ctx, salida, agacha }) {
  let buf = null, dif = 0, falla = false, sue = [], ini = 0, fin = 0, fijo = false; const R = { dicho: [], falta: new Set(), get lista() { return !!buf; }, get falla() { return falla; } };
  (async () => { const r = await fetch(new URL(`mat/copiloto.m4a?v=${VERSION}`, import.meta.url)); if (!r.ok) throw new Error('copiloto ' + r.status); const a = await r.arrayBuffer(); let c = ctx; try { c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, LIGERO ? 12000 : 16000); } catch (e) { /* navegador antiguo: a la frecuencia del equipo */ } // a 16 kHz ocupa un tercio en memoria
    buf = await new Promise((si, no) => { const p = c.decodeAudioData(a, si, no); if (p && p.catch) p.catch(no); }); const d = buf.getChannelData(0), sr = buf.sampleRate; let i = 0; const L = Math.min(d.length, Math.round(sr * (MARCA + 0.5))); while (i < L && Math.abs(d[i]) < 0.3) i++; dif = i < L ? i / sr - MARCA : 0; // cada navegador deja un hueco distinto al principio
  })().catch((e) => { falla = true; console.warn('radio', e); });
  const pon = (k, t, v) => { const [a, l] = FRASES[k], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = v; s.connect(g); g.connect(salida); s.start(t, Math.max(0, a + dif), l); sue.push(s); return t + l; };
  const calla = () => { for (const s of sue) { try { s.stop(); } catch (e) { /* ya acabado */ } } sue = []; fin = ini = 0; fijo = false; const p = agacha.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, 0.12); };
  return Object.assign(R, { habla: () => ctx.currentTime < fin, calla,
    // fija: averías y tiempos. Una curva manda: corta lo que se esté contando, salvo que acabe de empezar o esté a punto de acabar
    di(texto, fija) { if (!buf || ctx.state !== 'running') return !falla; const L = trozos(texto), K = FRASES[norma(texto)] ? [norma(texto)] : L; if (!K.length || !K.every((k) => FRASES[k])) { K.forEach((k) => FRASES[k] || R.falta.add(k)); return false; }
      const t = ctx.currentTime; let t0 = t + 0.02; if (t < fin) { if (fija ? fijo : fijo && (fin - t < 0.9 || t - ini < 1.1)) t0 = fin + 0.05; else if (fija && fin - t < 2.5) t0 = fin + 0.05; else calla(); } sue = sue.filter((s) => s); if (sue.length > 24) sue.splice(0, sue.length - 24);
      ini = t0; let q = pon('_abre', t0, 0.8) - 0.03; for (const k of K) q = pon(k, q, 1.7) + 0.05; fin = pon('_cierra', q - 0.03, 0.8); fijo = !!fija; const p = agacha.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.2, t0, 0.06); p.setTargetAtTime(1, fin - 0.1, 0.22); R.dicho.push(K.join(' | ')); if (R.dicho.length > 40) R.dicho.shift(); return true; } });
}
