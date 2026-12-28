// Modelos comprimidos con gzip (mat/*.glb.gz): pesan un tercio y se descomprimen al cargar, sin pérdida. Los .glb originales están en taller_blender/glb/
import { MAT } from './ligero.js?v=2';
import { bytes, olvida } from './almacen.js?v=1';
const infla = async (b) => {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('../vendor/fflate.js'), r = gunzipSync(new Uint8Array(b)); return r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength); // navegadores antiguos
};
export async function leeGlb(L, url) {
  const u = url.replace('/mat/', '/' + MAT).replace('.glb?', '.glb.gz?'), abre = async (b) => { const m = new Uint8Array(b, 0, 2); if (m[0] === 0x1f && m[1] === 0x8b) b = await infla(b); return L.parseAsync(b, u.slice(0, u.lastIndexOf('/') + 1)); }; // por si el servidor ya lo entrega descomprimido
  const q = await bytes(u, 'modelo'); let g; try { g = await abre(q.b); } catch (e) { if (!q.guardado) throw e; await olvida(u); g = await abre((await bytes(u, 'modelo')).b); } // si lo guardado está estropeado, se baja otra vez
  q.b = null; const p = g.parser; p.cache?.removeAll?.(); p.extensions = {}; return g; // el archivo leído ya no hace falta: sin esto se quedaba en memoria
}
