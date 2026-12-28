// Lo que comparten la física, el modelo y el marcador del kart. X: la física (kart/fisica.js); tv: tiempos de la vuelta, que pone juego.js en cada cuadro.
export const VIVO = { X: null, apice: 0, fase: '', tv: { vuelta: 0, total: 0, t: 0, mejor: 0, dif: null } };
export const tiempo = (s) => { if (!(s > 0)) return '--:--.--'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(2).padStart(5, '0')}`; };
