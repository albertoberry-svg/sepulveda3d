// Colores de los tiempos: morado, bates el récord de vuelta de ese coche; verde, mejoras tu mejor vuelta de esta carrera; naranja, no mejoras.
// Guarda en este navegador la mejor vuelta de cada coche, con el tiempo de paso por cada punto, para comparar en directo.
export const MORADO = '#c98bff', VERDE = '#4be07a', NARANJA = '#ff9a35';
export function crearTiempos(NC) {
  let clave = '', ref = null, mia = null, P = [], pMax = 0; // ref: récord de vuelta; mia: tu mejor vuelta de esta carrera
  const difCon = (r, t) => (!r || r.p[pMax] === undefined ? null : t - r.p[pMax] / 100);
  const T = {
    dif: null, // segundos respecto al récord de vuelta en este mismo punto (null: aún sin referencia)
    difMia: null, // y respecto a tu mejor vuelta de esta carrera
    cols: [], // color de cada vuelta cerrada
    get mejor() { return ref ? ref.t : 0; },
    carga(k) { clave = k; ref = mia = null; T.cols = []; try { const d = JSON.parse(localStorage.getItem('sep3d_mejorvuelta_v1_' + k) || 'null'); if (d && d.t > 0 && Array.isArray(d.p)) ref = d; } catch (e) { ref = null; } },
    empieza() { P = []; pMax = 0; T.dif = T.difMia = null; },
    paso(t, prog) { while (pMax <= prog && pMax < NC) { P[pMax] = Math.round(t * 100); if (ref) T.dif = difCon(ref, t); if (mia) T.difMia = difCon(mia, t); pMax++; } }, // t y prog, desde el inicio de la vuelta
    estado: () => ({ P, pMax, mia, cols: T.cols }), retoma(e) { P = e.P; pMax = e.pMax; mia = e.mia; T.cols = e.cols; }, // para seguir la carrera tras recargar
    cierra(t) { // la primera vuelta que no es récord queda en blanco: aún no hay tiempo tuyo que mejorar
      const nueva = !ref || t < ref.t, mejora = !mia || t < mia.t; T.cols.push(nueva ? MORADO : !mia ? '#ffffff' : mejora ? VERDE : NARANJA);
      if (nueva) { ref = { t, p: P }; try { localStorage.setItem('sep3d_mejorvuelta_v1_' + clave, JSON.stringify(ref)); } catch (e) { console.warn('mejor vuelta sin guardar', e); } }
      if (mejora) mia = { t, p: P }; T.empieza(); return T.cols[T.cols.length - 1]; },
    // tiempo total: morado si es el récord; verde si mejora tu mejor carrera con este coche en este navegador
    total(t, record) { let a = 0; const k = 'sep3d_mitotal_v1_' + clave; try { a = +localStorage.getItem(k) || 0; if (!a || t < a) localStorage.setItem(k, t.toFixed(3)); } catch (e) { /* sin almacenamiento */ } return record ? MORADO : !a ? '#ffffff' : t < a ? VERDE : NARANJA; },
    get enVivo() { return T.dif !== null && T.dif <= 0 ? MORADO : T.difMia !== null && T.difMia <= 0 ? VERDE : T.dif === null && T.difMia === null ? '' : NARANJA; },
    vivo(d) { return d === null || d === undefined ? '' : d <= 0 ? MORADO : NARANJA; }, // contra la liebre, que es el récord
  };
  return T;
}
