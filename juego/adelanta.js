// Pide desde el primer momento los archivos grandes que harán falta más adelante, mientras el ordenador va construyendo el trazado (Alberto, 25-12-2026: que cargue antes).
// Antes cada etapa esperaba a la anterior para pedir los suyos. Si se cambia el ?v= de alguno, hay que cambiarlo también aquí: lo comprueba taller_blender/pruebas/adelanta.py
import { LIGERO, MAT } from './ligero.js?v=2';
import { esta } from './almacen.js?v=1';
const G = (n) => [MAT + n, 'fetch'], I = (n) => [MAT + n, 'image'];
export const PRIMERO = ['asfalto_c', 'asfalto_n', 'piedra_c', 'piedra_n', 'hierba_c', 'hierba_n', 'monte_c', 'monte_n', 'revoco_n', 'teja_n', 'grietas', 'cielo'].map((n) => I(n + '.webp'));
export const DESPUES = [G('violeta.glb.gz?v=1'), I('arboles3.webp'), G('piloto.glb.gz?v=11'), G('copiloto.glb.gz?v=11'), I('publico.webp?v=2'), G('box_meca.glb.gz?v=1'), G('equipo.glb.gz?v=2'), G('accidente.glb.gz?v=1'), G('acc_coche.glb.gz?v=1')];
export function adelanta(pueblo, coche, liviano) { // liviano: modelos con menos triángulos (coche3d.js, LIVIANO)
  const L = LIGERO ? [...pueblo.map((u) => [u, 'fetch']), ...DESPUES.slice(0, 2)] : [...pueblo.map((u) => [u, 'fetch']), ...PRIMERO, ...(coche ? [G(coche)] : []), ...DESPUES.filter(([u]) => !/raptor/.test(coche) || !/piloto/.test(u))]; // en el móvil, solo lo justo: guardar de más gasta memoria
  for (const [u0, as] of L) { const u = liviano && !LIGERO ? u0.replace(/\/(piloto|copiloto|equipo)\.glb/, '/$1_l.glb') : u0; const h = new URL(u, import.meta.url).href, pon = () => { const e = document.createElement('link'); e.rel = 'preload'; e.as = as; e.crossOrigin = 'anonymous'; e.href = h; document.head.append(e); }; if (as === 'fetch') esta(h).then((si) => { if (!si) pon(); }); else pon(); } // lo que ya está guardado en el navegador no se pide
}
