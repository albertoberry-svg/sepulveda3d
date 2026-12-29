// Mesas, sillas, taburetes, sombrillas y vasos de las terrazas (Alberto, 26-12-2026: «las mesas que salgan volando»). Cada mueble es una pieza suelta con la misma física que los cacharros
// de las tiendas (enseres.js): todo el bar sigue siendo una sola malla, así que quieto no cuesta más que antes. Ya no son topes: el coche se los lleva por delante.
import { tienda, sueloPlazuela } from './enseres.js?v=5';
import { vaso } from './fiesta.js?v=16';
export function sueltos() {
  const L = []; let A = null;
  return { L, get destino() { return A; },
    // pieza: el origen, en la base; base: la pieza sobre la que está; toca: radio con el que la roza el coche
    pieza(x, y, z, f, o = {}) { const a = { p: [], n: [], c: [], i: [], x, y, z, brillo: 0.5, peso: 1, ...o }, b = A; A = a; f(); A = b; let r = 0, h = 0; for (let i = 0; i < a.p.length; i += 3) { r = Math.max(r, Math.hypot(a.p[i], a.p[i + 2])); h = Math.max(h, a.p[i + 1]); } a.t = { p: a.p, n: a.n, c: a.c, b: new Array(a.p.length / 3).fill(a.brillo), i: a.i, r, h, peso: a.peso, toca: a.toca, barro: a.barro, fijo: true }; L.push(a); return L.length - 1; },
    mete(Q, geo, C) { const [ox, oy, oz] = A ? [A.x, A.y, A.z] : [0, 0, 0], D = A || Q, b = D.p.length / 3, p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { D.p.push(p.getX(i) - ox, p.getY(i) - oy, p.getZ(i) - oz); D.n.push(n.getX(i), n.getY(i), n.getZ(i)); D.c.push(C.r, C.g, C.b); } if (geo.index) for (let i = 0; i < geo.index.count; i++) D.i.push(b + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) D.i.push(b + i); geo.dispose(); },
    vasos(junta, x, y, z, LL, base) { for (const [a, b, q] of LL) this.pieza(x + a, y, z + b, () => { for (const [g, c, h] of vaso(q)) junta(g, c, x + a, y + h, z + b); }, { base, brillo: 0.18, peso: 0, barro: 3 }); },
    crea({ scene, ground, dSeg, onRoad, mesas }, nombre, acera, plazuela) { const calle = plazuela ? sueloPlazuela(ground) : (x, z) => (onRoad(x, z) ? ground(x, z) + 0.03 : acera(x, z)), t = tienda(scene, nombre, (pon) => L.forEach((a) => pon(a.t, a.x, a.y, a.z, { base: a.base ?? -1 })), { ground, suelo: calle, dSeg, cascos: 36, vidrio: true }); mesas?.push(t); return t; } };
}
