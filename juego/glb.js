// Modelos comprimidos con gzip (mat/*.glb.gz): pesan un tercio y se descomprimen al cargar, sin pérdida. Los .glb originales están en taller_blender/glb/
import { MAT } from './ligero.js?v=2';
const infla = async (b) => {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('../vendor/fflate.js'), r = gunzipSync(new Uint8Array(b)); return r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength); // navegadores antiguos
};
export async function leeGlb(L, url) {
  const u = url.replace('/mat/', '/' + MAT).replace('.glb?', '.glb.gz?'), r = await fetch(u); if (!r.ok) throw new Error('modelo ' + r.status + ' ' + u);
  let b = await r.arrayBuffer(); const m = new Uint8Array(b, 0, 2); if (m[0] === 0x1f && m[1] === 0x8b) b = await infla(b); // por si el servidor ya lo entrega descomprimido
  const g = await L.parseAsync(b, u.slice(0, u.lastIndexOf('/') + 1)), p = g.parser; p.cache?.removeAll?.(); p.extensions = {}; return g; // el archivo leído ya no hace falta: sin esto se quedaba en memoria
}
