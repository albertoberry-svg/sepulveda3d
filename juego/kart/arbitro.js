// Comisario del kart: doce controles por vuelta que hay que pasar en orden y por el asfalto, y castigo si se ataja. Vale igual en los dos sentidos, porque cuenta sobre el avance de la vuelta y no sobre el dibujo.
export const CONTROLES = 12;
export function crearArbitro(NC, metros = (p) => p * 4) { // NC: puntos por vuelta; metros(prog): lo que se ha avanzado de verdad (los dos espolones del trazado, por los que no se entra, cuentan cero)
  let pro = 0, max = 0, hechos = new Set(), fuera = null, recorrido = 0, ult = null; const A = { cortes: 0, castigo: 0, faltan: 0, limpia: true, vueltas: [], vistos: () => `${hechos.size}/${CONTROLES}` };
  A.empieza = (prog) => { pro = max = prog; hechos = new Set(); fuera = null; ult = null; Object.assign(A, { cortes: 0, castigo: 0, faltan: 0, limpia: true, vueltas: [] }); };
  // cada paso: prog (puntos avanzados), x, z, asfalto; rescate: acaba de volver a la pista por ayuda. Devuelve { corte, metros, segundos } si acaba de atajar
  A.paso = (prog, x, z, asfalto, rescate = false) => { let r = null; if (ult) recorrido += Math.hypot(x - ult[0], z - ult[1]); ult = [x, z];
    if (rescate) { fuera = null; pro = prog; return null; }
    if (asfalto) { if (fuera) { const gana = metros(prog) - metros(fuera.p), hizo = recorrido - fuera.r; if (gana > hizo + 12) { const s = Math.min(15, 3 + Math.round((gana - hizo) / 20)); A.cortes++; A.castigo += s; A.limpia = false; r = { metros: Math.round(gana - hizo), segundos: s }; } fuera = null; } else if (prog - pro > 14 && metros(prog) - metros(pro) > 56) { A.cortes++; A.castigo += 5; A.limpia = false; r = { metros: Math.round(metros(prog) - metros(pro)), segundos: 5 }; } // salto de más de 56 m en un paso
      if (prog > 0) { const v = Math.floor(prog / NC), c = Math.floor((prog - v * NC) / NC * CONTROLES); if (v === Math.floor(Math.max(0, pro) / NC)) hechos.add(c); else cierra(v, c); } }
    else if (!fuera) fuera = { p: prog, r: recorrido };
    pro = prog; max = Math.max(max, prog); return r; };
  function cierra(v, c) { const f = CONTROLES - hechos.size; A.vueltas.push(f === 0); if (f > 0) { A.faltan += f; A.limpia = false; } hechos = new Set([c]); }
  A.valida = (LAPS) => A.limpia && A.vueltas.every(Boolean) && (A.vueltas.length >= LAPS || (A.vueltas.length === LAPS - 1 && CONTROLES - hechos.size <= 1)); // el último control se cierra con la meta
  return A;
}
