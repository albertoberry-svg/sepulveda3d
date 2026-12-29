// Calidad gráfica del rally según el equipo: nivel de salida por diagnóstico; si aun así va a tirones, juego.js afloja y apunta un nivel menos.
// Solo cambia lo que se ve (nunca choques ni circuito), así los récords valen igual en todos los niveles.
import { diagnostica, nivelActual } from '../detalle.js?v=2';
import { LIGERO, CAIDA } from './ligero.js?v=2';

export const ORDEN = ['cine', 'alta', 'media', 'baja', 'minima'];
export const NOMBRE = { cine: 'Cine', alta: 'Alta', media: 'Media', baja: 'Baja', minima: 'Mínima' };
// Todos los niveles son el mismo juego (coches, física, pueblo, cielo, sonido...). Cada escalón va quitando lo que más cuesta:
//  px      puntos que se pintan como mucho          muestras  suavizado de bordes          ao       oclusión (muestras por punto; 0 = no)
//  reflejos pasos del reflejo en lo mojado (0 = solo la bruma)   estela  desenfoque al correr   rayos  haces de sol
//  sombra  tamaño del mapa (0 = no)   cada  la sombra se rehace cada N cuadros   lejos  metros de sombra   sombraTodo  también casas y público
//  plantas, publico, lluvia, piedras  cantidad (1 = todo)   alcance  distancia de la hierba   espejos  se repintan cada N cuadros (0 = apagados)
//  vivo    el coche refleja lo que tiene alrededor: una cara del cubo cada N cuadros (0 = solo el cielo)
//  fino    detalle de las casas   detalle  suelos y paredes: 2 completo, 1 sin lo más fino, 0 básico
export const AJUSTES = {
  cine:   { px: 1.8e6, muestras: 4, ao: 12, reflejos: 26, estela: true,  rayos: true,  sombra: 4096, cada: 2, lejos: 95, sombraTodo: true,  plantas: 1,    publico: 1,    lluvia: 1,    piedras: 1,   alcance: 1,    espejos: 3, fino: 48, detalle: 2, vivo: 2 },
  alta:   { px: 1.45e6, muestras: 4, ao: 8,  reflejos: 16, estela: true,  rayos: true,  sombra: 2048, cada: 2, lejos: 80, sombraTodo: true,  plantas: 0.75, publico: 0.85, lluvia: 0.75, piedras: 0.8, alcance: 0.8,  espejos: 4, fino: 32, detalle: 2, vivo: 2 },
  media:  { px: 1.1e6, muestras: 2, ao: 6,  reflejos: 9,  estela: false, rayos: true,  sombra: 2048, cada: 2, lejos: 60, sombraTodo: true,  plantas: 0.5,  publico: 0.65, lluvia: 0.5,  piedras: 0.5, alcance: 0.6,  espejos: 6, fino: 26, detalle: 1, vivo: 3 },
  baja:   { px: 0.8e6, muestras: 2, ao: 0,  reflejos: 0,  estela: false, rayos: false, sombra: 1024, cada: 3, lejos: 40, sombraTodo: false, plantas: 0.28, publico: 0.45, lluvia: 0.3,  piedras: 0.3, alcance: 0.45, espejos: 10, fino: 16, detalle: 0, vivo: 0 },
  minima: { px: 0.5e6, muestras: 2, ao: 0,  reflejos: 0,  estela: false, rayos: false, sombra: 0,    cada: 9, lejos: 40, sombraTodo: false, plantas: 0.12, publico: 0.25, lluvia: 0.15, piedras: 0,   alcance: 0.3,  espejos: 0, fino: 12, detalle: 0, vivo: 0 },
};
// en móviles y tabletas manda la memoria: ningún nivel pasa de estos topes
if (LIGERO) for (const q of Object.values(AJUSTES)) for (const [k, max] of Object.entries({ px: 1.1e6, muestras: 2, sombra: 1024, plantas: 0.5, publico: 0.65, piedras: 0.5, alcance: 0.6, fino: 14, detalle: 1 })) q[k] = Math.min(q[k], max);
export const QUITA = { cine: 'Todo encendido.', alta: 'Casi igual que Cine: algo menos de resolución y vegetación.', media: 'Sin desenfoque al correr y con menos reflejos, público y plantas.', baja: 'Sin reflejos en los charcos ni sombra de las casas; menos público y plantas.', minima: 'Lo imprescindible: sin sombras ni retrovisores y con poca vegetación.' };
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guarda = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sin permiso */ } };

// hasta dónde hubo que bajar la última vez. Caduca a los tres días (una semana en móviles): un mal rato del equipo no lo deja en «Mínima» para siempre
const DIA = 864e5, KA = 'sep3d_juego_calidad_auto4';
const aprendido = () => { try { const o = JSON.parse(lee(KA) || 'null'); if (o && AJUSTES[o.n] && Date.now() - o.t < (LIGERO ? 7 : 3) * DIA) return o.n; } catch (e) { /* nada */ } return null; }, aprende = (n) => guarda(KA, JSON.stringify({ n, t: Date.now() }));
if (LIGERO && !lee(KA) && AJUSTES[lee('sep3d_juego_calidad_auto3')]) aprende(lee('sep3d_juego_calidad_auto3')); guarda('sep3d_juego_calidad_auto3', null); // la apuntada con el formato antiguo
// prueba real de la gráfica: pinta un dibujo pesado unas pocas veces y mide; se recuerda por equipo
export function mideGrafica(gpu) {
  const k = 'sep3d_juego_gpu_v1', g0 = lee(k); let antes = 999; try { const o = JSON.parse(g0 || 'null'); if (o && o.gpu === gpu && o.ms > 0) { if (Date.now() - (o.t || 0) < DIA) return o.ms; antes = o.ms; } } catch (e) { /* se repite */ }
  let ms = 999; try {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('webgl2', { powerPreference: 'high-performance' }), sh = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); return o; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(v, 0.0, 1.0); }'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform float s; out vec4 o; void main(){ vec2 p = gl_FragCoord.xy * 0.01 + s; float a = 0.0; for (int i = 0; i < 160; i++) { p = mat2(0.8, 0.6, -0.6, 0.8) * p * 1.02 + 0.37; a += sin(p.x) * cos(p.y); } o = vec4(fract(a), a * 0.01, 0.0, 1.0); }'));
    g.linkProgram(p); g.useProgram(p); const u = g.getUniformLocation(p, 's'), b = new Uint8Array(4), t00 = performance.now();
    for (let i = 0; i < 6; i++) { const t = performance.now(); for (let q = 0; q < 3; q++) { g.uniform1f(u, i * 3 + q); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); if (i || performance.now() - t > 150) ms = Math.min(ms, (performance.now() - t) / 3); if (performance.now() - t00 > 400) break; }
    g.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (e) { return antes; }
  ms = Math.min(antes, +ms.toFixed(2)); guarda(k, JSON.stringify({ gpu, ms, t: Date.now() })); return ms; // se repite cada día y vale la mejor: si aquel día el equipo estaba ocupado, no se queda mal puntuado
}
const nombreGpu = (g) => { const m = /ANGLE \([^,]*, (.*?)(?:, [^,]*)?\)$/.exec(g || ''); return (m ? m[1] : g || '').replace(/ANGLE Metal Renderer: |\(TM\)|\(R\)|\s*Direct3D.*$|\s*\(0x[0-9a-f]+\)|, Unspecified Version/gi, '').trim(); };

// La gráfica le quitó la imagen al juego (contexto perdido): juego.js apunta aquí la carrera y recarga. La primera vez se carga el mismo nivel
// pero se empieza un escalón por debajo, para poder volver a subir; si se repite, se carga ya con un nivel menos cada vez.
const KP = 'sep3d_juego_perdida', leeS = () => { try { const o = JSON.parse(sessionStorage.getItem(KP) || 'null'); sessionStorage.removeItem(KP); return o; } catch (e) { return null; } };
export const PERDIDA = leeS(); // { n: veces seguidas, nivel, carrera }
export const apuntaPerdida = (o) => { for (const q of [o, { ...o, carrera: o.carrera && { ...o.carrera, liebre: null } }]) try { sessionStorage.setItem(KP, JSON.stringify(q)); return true; } catch (e) { /* no cabe: sin la grabación */ } return false; };

export function crearCalidad() {
  const d = diagnostica(), mapa = nivelActual();
  const gms = mideGrafica(d.gpu), porGrafica = gms <= 0.65 ? 'cine' : gms <= 1.3 ? 'alta' : gms <= 2.3 ? 'media' : gms <= 4.5 ? 'baja' : 'minima'; // medido conduciendo con gms 0,9: Cine pierde un 13 % de los cuadros y Alta ninguno; el resto de gráficas se estima en proporción
  let deSalida = mapa === 'basico' ? 'minima' : mapa === 'liso' ? 'baja' : 'cine';
  if (deSalida === 'cine' && (d.movil || /intel.*(u?hd graphics)/i.test(d.gpu))) deSalida = 'media';
  if (ORDEN.indexOf(porGrafica) > ORDEN.indexOf(deSalida)) deSalida = porGrafica; if (deSalida === 'cine' && d.ms > 60) deSalida = 'alta';
  if (LIGERO && ORDEN.indexOf(deSalida) < 3) deSalida = 'baja'; if (CAIDA) { deSalida = 'minima'; guarda('sep3d_juego_calidad', null); aprende('minima'); } // si la última vez se cerró sola, lo mínimo
  const url = new URLSearchParams(location.search).get('calidad');
  const fija = AJUSTES[url] ? url : AJUSTES[lee('sep3d_juego_calidad')] ? lee('sep3d_juego_calidad') : null; // elegida a mano
  const aprendida = aprendido(); // hasta donde hubo que bajar la última vez
  let nivel = fija || (AJUSTES[aprendida] && ORDEN.indexOf(aprendida) > ORDEN.indexOf(deSalida) ? aprendida : deSalida);
  if (PERDIDA && AJUSTES[PERDIDA.nivel]) nivel = ORDEN[Math.min(ORDEN.length - 1, Math.max(ORDEN.indexOf(nivel), ORDEN.indexOf(PERDIDA.nivel) + (PERDIDA.n > 1 ? 1 : 0)))];
  let manual = !!fija, aplicar = null;
  const api = {
    get nivel() { return nivel; }, get manual() { return manual; }, equipo: { gpu: nombreGpu(d.gpu), gms, nucleos: d.nucleos, memoria: d.memoria, movil: d.movil },
    get recomendado() { const a = aprendido(); return AJUSTES[a] && ORDEN.indexOf(a) > ORDEN.indexOf(deSalida) ? a : deSalida; },
    elige(n) { if (n === api.recomendado) { manual = false; guarda('sep3d_juego_calidad', null); } else { manual = true; guarda('sep3d_juego_calidad', n); } nivel = n; },
    // ni bajando puntos va fluido: si el nivel es automático se queda apuntado el siguiente; devuelve cuál es
    justo() { const n = ORDEN[ORDEN.indexOf(nivel) + 1]; if (!n) return null; const a = aprendido(); if (!a || ORDEN.indexOf(a) < ORDEN.indexOf(n)) aprende(n); return n; },
    aplica() { aplicar?.(AJUSTES[nivel]); }, get ajustes() { return AJUSTES[nivel]; },
    alCambiar(f) { aplicar = f; f(AJUSTES[nivel]); },
  };
  return api;
}
