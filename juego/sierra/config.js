// FORD SIERRA RS COSWORTH GRUPO A (1987) — todos los ajustes del coche en un solo sitio.
// Se cambia aquí (y se recarga) o en caliente desde la consola del navegador: __sierra.cfg.motor.presionMax = 1.8
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  isSapphire4x4Version: false, // true = evolución Sierra Cosworth 4x4 de 1990 (34 % delante / 66 % detrás, 1.220 kg)
  imagen: {
    dorsal: '87', tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], // nombres en los cristales
    aleron: 'RALLY SEPÚLVEDA', luneta: 'RALLYSEPULVEDA.COM',
    escudo: 'escudo_sepulveda.png', // costados del alerón y aletas, archivo en sierra/patrocinador/ ('' = sin escudo)
    emblema: true, modelo: 'RS COSWORTH', // óvalo de la marca e insignia trasera (false y '' = sin marca)
  },
  chasis: {
    masa: 1120, tripulacion: 160, // kg: homologado Grupo A, más piloto, copiloto y equipo
    repartoDelantero: 0.54,       // 54 % delante / 46 % detrás
    alturaCG: 0.45, batalla: 2.608, via: 1.47,
    inerciaGiro: 1.62,            // k² (m²): más alto = derrapes más lentos y progresivos
    inerciaCabeceo: 1.20, inerciaBalanceo: 0.33, rodadura: 0.016,
    apoyoAero: [0, 0],            // lo calcula aero.js en cada paso
  },
  motor: { // Cosworth YB 2.0 16v con Garrett T3
    // par a plena carga y soplado completo [rpm, Nm]: 410 Nm a 4.500 y 325 Nm a 6.800 (= 315 CV)
    curva: [[1000, 120], [2000, 205], [3000, 305], [3500, 355], [4000, 396], [4500, 410], [5000, 405], [5500, 385], [6000, 358], [6400, 341], [6800, 325.4], [7100, 303], [7400, 262], [7700, 180]],
    escala: 1.0, parSinTurbo: 0.40,
    ralenti: 1100, corte: 7400, sube: 7050, baja: 3900, frenoMotor: 58, inercia: 0.075, embragueSalida: 5200,
    presionMax: 1.5,              // bar
    turboEntra: 2300, turboLleno: 4000, // rpm: empieza a soplar y sopla del todo
    turboLag: 0.55, turboCae: 0.22,     // s que tarda en cargar y en vaciarse al soltar gas
    llamas: 11, llamasRpm: 3800,  // petardeos por segundo al cortar gas, y desde qué régimen
  },
  transmision: { // Borg-Warner T5 de garras
    relaciones: [2.80, 1.93, 1.46, 1.18, 1.00], marchaAtras: 2.90, rendimiento: 0.92,
    grupo: 4.10,                  // desarrollo de tramo: ~210 km/h
    grupoLargo: 3.58, desarrolloLargo: false, // true = ~240 km/h
    tiempoCambio: 0.11, automatica: true, // false = E sube y Q baja
    autoblocante: { precarga: 90, gas: 0.75, retencion: 0.35 }, // diferencial trasero de discos: 75 % acelerando
    delantero4x4: { precarga: 40, gas: 0.25, retencion: 0.15 }, viscoso4x4: 26, // solo en la versión 4x4
  },
  frenos: { // AP Racing ventilados, sin ABS
    discos: [330, 280], par: 7700, agarre: 0.42, reparto: 0.75,
    ayuda: 0.80,                  // 0-1: dosifica el pedal del teclado cerca del bloqueo. 0 = bloquea
    freno_mano: 3600,             // hidráulico, solo eje trasero
  },
  traccion: { ayuda: 0.42, patinaje: 1.9 }, // cuánto dosifica el gas del teclado y a partir de qué patinaje (1 = agarre máximo)
  derrape: { angulo: 30, sujeta: 0.10, anticipa: 0.16, frenaGiro: 3.2 }, // ayudas contra el trompo (0 = ninguna): grados desde los que levanta el pie y cuánto, contravolante anticipado y freno al giro
  direccion: { maximo: 38, rapidez: 5.6, contravolante: 0.95 },
  aero: { cxA: 0.72, apoyoDelantero: 0.10, apoyoAleron: 0.78, resistenciaAleron: 0.10, pierdeDerrapando: 0.45 }, // Cz·S y Cx·S en m²
  suspension: { // delante McPherson, detrás brazos semiarrastrados. [delante, detrás]
    muelle: [44000, 40000], compresion: [3700, 3500], extension: [5400, 5100], estabilizadora: [24000, 11000],
    recorrido: { asfalto: 0.18, tierra: 0.24 }, tope: 260000, montaje: 'asfalto',
  },
  neumaticos: { // F = mu·Fz·sen(C·atan(B·s)); el máximo está en "pico" y después cae según C
    radio: 0.318, inercia: 1.05, sensibilidadCarga: 0.08,
    firme: 'seco',                // asfalto del tramo: 'seco' o 'humedo'. En los charcos siempre es húmedo
    temperatura: { ideal: 78, ancho: 72, minimo: 0.90, calienta: 0.0011, enfria: 0.055, ambiente: 14 },
    seco:   { muX: 1.24, muY: 1.12, picoX: 0.11, picoY: 7.5, C: 1.34, rodadura: 0 },
    humedo: { muX: 0.93, muY: 0.86, picoX: 0.13, picoY: 8.5, C: 1.36, rodadura: 0 },
    tierra: { muX: 0.70, muY: 0.65, picoX: 0.26, picoY: 15, C: 1.20, rodadura: 0.035 },
    barro:  { muX: 0.44, muY: 0.41, picoX: 0.38, picoY: 20, C: 1.10, rodadura: 0.085 },
    bordeTierra: 3.2,             // m junto a la calzada que son tierra; más lejos, barro
  },
};
export const V4X4 = { masa: 1220, reparto: [0.34, 0.66], inerciaGiro: 1.55 };
