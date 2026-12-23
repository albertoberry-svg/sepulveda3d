// Casas del pueblo que desde cada tramo del circuito quedan tapadas por el monte o por otras casas: no se mandan dibujar. Se ve igual y la gráfica trabaja menos.
// Los datos (ocultas-datos.js) se calculan aparte con taller_blender/rendimiento/calcula.js. SI CAMBIAN EL TERRENO, LAS CASAS O EL TRAZADO HAY QUE REHACERLOS.
import { DATOS } from './ocultas-datos.js?v=4';
export const firma = (C) => { let a = 0; for (let i = 0; i < C.length; i++) a = (a * 31 + Math.round(C[i] * 10)) | 0; return a; };
// huella de las casas: si se cambia alguna y no se rehacen los datos, se dibuja todo (nunca falta una casa)
export const huella = (objetos) => { let a = 0, n = 0, v = 0; for (const o of objetos) { if (o.userData.mini) continue; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; n++; v += g.attributes.position.count; a += Math.round((b.min.x + b.max.x) * 3) + Math.round((b.min.y + b.max.y) * 5) + Math.round((b.min.z + b.max.z) * 7); } return [n, v, a]; };
export function crearOcultas(objetos, CIR, NC, ground) {
  const D = DATOS; if (!D || D.firma !== firma(CIR)) { console.warn('ocultas: los datos no son de este trazado; se dibuja todo'); return null; }
  const H = huella(objetos); if (D.casas && !D.casas.some((c) => c[0] === H[0] && c[1] === H[1] && Math.abs(c[2] - H[2]) < 13)) { console.warn('ocultas: las casas han cambiado (' + H + '); se dibuja todo hasta rehacer los datos'); return null; }
  const bin = Uint8Array.from(atob(D.bits), (c) => c.charCodeAt(0)), ancho = Math.ceil(D.ids.length / 8), sitio = new Map(D.ids.map((c, i) => [c, i]));
  const P = objetos.map((o) => { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld), L = [];
    for (let i = Math.floor(b.min.x / D.cel); i <= Math.floor(b.max.x / D.cel); i++) for (let k = Math.floor(b.min.z / D.cel); k <= Math.floor(b.max.z / D.cel); k++) { const q = sitio.get(i - D.x0 + (k - D.z0) * D.nx); if (q !== undefined) L.push(q); }
    return { o, L }; });
  if (!D.casas) console.warn('ocultas: huella ' + H);
  let act = -1, cerca = 0; const mide = (k, x, z) => Math.hypot(CIR[k * 2] - x, CIR[k * 2 + 1] - z);
  return { huella: H, get tramo() { return act; }, get tapadas() { return P.filter((p) => p.o.userData.tapada).length; },
    // la cámara tiene que estar cerca del eje y a poca altura (que es desde donde se calculó); si no, se dibuja todo
    mira(x, y, z, idx, todo) {
      let s = -1; if (!todo) { let d = 1e9; for (let i = -14; i <= 14; i++) { const k = (idx + i + NC) % NC, q = mide(k, x, z); if (q < d) { d = q; cerca = k; } } if (d < 9 && y - ground(x, z) < 8.5) s = Math.floor(cerca / D.paso); }
      if (s === act) return; act = s; const b = s * ancho;
      for (const { o, L } of P) { const t = s >= 0 && !L.some((q) => bin[b + (q >> 3)] & (1 << (q & 7))); o.userData.tapada = t; if (!o.userData.mini) o.visible = !t; }
    } };
}
