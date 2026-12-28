// Mejor vuelta y diferencia en vivo: guarda a qué segundo se pasó por cada punto del circuito. Una vuelta con recorte no vale.
export function crearVuelta(NC) {
  let k = '', B = null, act = [], v = -1, sucia = false; const V = { mejor: 0, dif: null };
  V.carga = (clave) => { k = 'sep3d_kart_vuelta_' + clave; B = null; try { B = JSON.parse(localStorage.getItem(k)); } catch (e) { /* sin almacenamiento */ } if (!Array.isArray(B?.p) || B.p.length !== NC) B = null; V.mejor = B ? B.t : 0; V.dif = null; act = []; v = -1; sucia = false; };
  V.mancha = () => { sucia = true; };
  V.paso = (prog, t) => { if (prog < 0) return; const n = Math.floor(prog / NC), i = prog - n * NC; if (n !== v) { v = n; act = []; } if (act[i] === undefined) act[i] = t; V.dif = B && B.p[i] !== null && t > 0.5 ? t - B.p[i] : null; };
  V.cierra = (t) => { const vale = !sucia && t > 20; sucia = false; if (vale && (!B || t < B.t)) { let u = 0; const p = Array.from({ length: NC }, (_, i) => { if (act[i] !== undefined) u = act[i]; return Math.round(u * 100) / 100; }); B = { t: Math.round(t * 1000) / 1000, p }; V.mejor = B.t; try { localStorage.setItem(k, JSON.stringify(B)); } catch (e) { /* sin sitio */ } return true; } return false; };
  return V;
}
