// Panel de pruebas del quad (tecla F): velocidad, marcha, temperatura, peso del piloto, superficie, compresión de cada rueda y detector de vuelo.
import { crearTelemetria as panel } from '../raid/telemetria.js?v=3';
export function crearTelemetria(X) {
  const C = X.cfg, V = Object.create(X, { ajuste: { value: { nombre: 'DAKAR' } }, cfg: { value: Object.create(C, { suspension: { value: { recorrido: (C.suspension.recorrido[0] + C.suspension.recorrido[1]) / 2 } } }) } }); // aprovecha el panel del Grand Raid y cambia lo que no tiene un monocilíndrico 4x2
  const T = panel(V), d = document.body.lastElementChild; d.id = 'telemG'; const A = d.children[0], p0 = T.pinta; let ult = 0;
  T.pinta = (t, sp) => { p0(t, sp); if (d.hidden || t - ult < 80) return; ult = t; const P = X.piloto, h = A.querySelector('h4'); if (!h) return; h.innerHTML = 'RAPTOR 700R <b>DAKAR</b>'; const F = [...A.querySelectorAll('.f')], cm = (x, a, b) => Math.abs(x) < 0.01 ? 'centrado' : Math.round(Math.abs(x) * 100) + ' cm ' + (x > 0 ? a : b);
    F.forEach((f) => { const n = f.firstElementChild.textContent; if (n.startsWith('Presión')) { f.innerHTML = `<span>Peso del piloto</span><b>${cm(P.lat, 'dcha.', 'izq.')} · ${cm(P.lon, 'delante', 'atrás')}</b>`; f.nextElementSibling?.classList.contains('t') && (f.nextElementSibling.style.display = 'none'); } else if (n.startsWith('Peso del coche')) f.innerHTML = `<span>Quad + piloto</span><b>${Math.round(C.chasis.masa)} + ${C.chasis.tripulacion} kg</b>`; else if (n.startsWith('Par del')) f.innerHTML = `<span>Peso del. / tras.</span><b>${X.reparto[0]} / ${X.reparto[1]} %</b>`; });
    const b = [...d.children[1].querySelectorAll('.f')].find((f) => f.firstElementChild.textContent.startsWith('Freno')), H = X.frenos; if (b && H) { b.innerHTML = `<span>Maneta del. / pedal tras.</span><b>${Math.round(H.maneta * 100)} / ${Math.round(H.pedal * 100)} %${H.bloqueo > 0.5 ? ' · eje bloqueado' : ''}</b>`; } };
  return T;
}
