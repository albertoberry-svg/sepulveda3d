// HYUNDAI i20 N RALLY2 — todos los ajustes del coche en un solo sitio.
// Se puede cambiar aquí (y recargar) o en caliente desde la consola del navegador: __rally2.cfg.motor.parMax = 450
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados donde se indica.
export const CONFIG = {
  imagen: {
    aleron: 'RALLY SEPÚLVEDA', luneta: 'RALLYSEPULVEDA.COM', dorsal: '06',
    tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], // nombres en los cristales laterales
    escudo: 'escudo_sepulveda.png', // cantos del alerón, archivo en rally2/patrocinador/ ('' = sin escudo)
    emblema: true,          // emblema de la marca en capó y portón (false = sin marca)
    modelo: 'i20 N',        // insignia trasera ('' = sin insignia)
    epoca: true,            // rótulos de marca: N, HYUNDAI MOTORSPORT, PIRELLI… (false = sin ellos)
  },
  chasis: {
    masa: 1230,            // kg en vacío (mínimo FIA Rally2)
    tripulacion: 160,      // kg de piloto, copiloto y equipo (con ellos el mínimo FIA es 1390)
    repartoDelantero: 0.56,// 56 % delante / 44 % detrás
    alturaCG: 0.42,        // m sobre el suelo
    batalla: 2.56, via: 1.60,
    inerciaGiro: 1.30,     // k² (m²): inercia de guiñada / masa. Más bajo = más nervioso
    inerciaCabeceo: 1.05, inerciaBalanceo: 0.32,
    cxA: 0.78,             // resistencia al aire, Cx·superficie (m²)
    apoyoAero: [0.35, 0.60], // carga del alerón, Cz·superficie: delante, detrás
    rodadura: 0.016,
  },
  motor: {
    // curva a plena carga con brida de 32 mm: [rpm, Nm]
    curva: [[1000, 120], [1800, 190], [2500, 300], [3000, 385], [3500, 420], [5000, 420], [5500, 376], [6000, 341], [6500, 313], [7000, 268], [7500, 215]],
    escala: 1.0,           // multiplica todo el par (1.05 = un 5 % más)
    parSinTurbo: 0.42,     // fracción del par que hay sin presión de turbo
    ralenti: 1800, corte: 7500, sube: 7050, baja: 3700, // rpm
    frenoMotor: 62,        // Nm de retención al soltar gas
    inercia: 0.055,        // kg·m² del motor y embrague
    turboLag: 0.42,        // s que tarda en cargar a 3.500 rpm (más arriba, menos)
    als: true, alsPresion: 0.78, alsMinRpm: 3200, alsPetardeo: 9, // anti-lag: presión que mantiene al soltar gas y petardeos por segundo
    embragueSalida: 4900,  // rpm a las que patina el embrague al salir
  },
  transmision: {
    relaciones: [3.12, 2.20, 1.67, 1.335, 1.105], // cinco marchas, relación cerrada
    grupo: 4.20, marchaAtras: 3.10, rendimiento: 0.95,
    tiempoCambio: 0.05,    // s sin par en cada cambio secuencial
    automatica: true,      // false = se cambia a mano con E (subir) y Q (bajar)
    precarga: [60, 80],    // Nm de los autoblocantes delantero y trasero
    rampaGas: [0.35, 0.50], rampaRetencion: [0.20, 0.35], // bloqueo según el par: acelerando / reteniendo
    // sin diferencial central: los dos ejes giran unidos (50:50) salvo con el freno de mano
  },
  frenos: {
    discos: { asfalto: 355, tierra: 300 }, // mm
    par: 7900,             // Nm totales a fondo con disco de 355 mm
    reparto: 0.62,         // 62 % delante / 38 % detrás
    ayuda: 0.80,           // 0-1: el teclado frena a fondo; esto dosifica el pedal cerca del bloqueo. 0 = bloquea ruedas
    freno_mano: 3600,      // Nm en el eje trasero; además lo desacopla de la transmisión
  },
  traccion: { ayuda: 0.55, cruzado: 0.85 }, // 0-1: dosifica el gas del teclado cuando patina. 0 = sin ayuda · cruzado: 0-1, cuánto se retira esa ayuda yendo de lado, para salir con fuerza de los derrapes
  direccion: { maximo: 33, rapidez: 5.4, contravolante: 0.90 }, // grados, rad/s, y cuánto corrige solo el derrape
  suspension: { // McPherson en las cuatro. [delante, detrás]
    muelle: [46000, 38000],      // N/m en rueda
    compresion: [3900, 3400], extension: [5600, 4900], // N·s/m
    estabilizadora: [15000, 21000], // N/m
    recorrido: { asfalto: 0.18, tierra: 0.27 }, // m
    tope: 260000,                // N/m al llegar al final
    montaje: 'asfalto',          // 'asfalto' o 'tierra': cambia recorrido y discos
  },
  neumaticos: { // Pacejka simplificado: F = mu·Fz·sen(C·atan(B·s)); el máximo está en "pico" y luego cae según C
    radio: 0.325, inercia: 1.0,
    sensibilidadCarga: 0.09,     // pierde agarre relativo al cargarla
    temperatura: { ideal: 75, ancho: 70, minimo: 0.90, calienta: 0.0011, enfria: 0.055, ambiente: 14 },
    asfalto: { muX: 1.22, muY: 1.13, picoX: 0.10, picoY: 7.0, C: 1.42, rodadura: 0 },
    tierra:  { muX: 0.74, muY: 0.70, picoX: 0.24, picoY: 14, C: 1.20, rodadura: 0.035 },
    barro:   { muX: 0.48, muY: 0.44, picoX: 0.36, picoY: 19, C: 1.10, rodadura: 0.085 },
    bordeTierra: 3.2,            // m junto a la calzada que son tierra; más lejos, barro
    aguaMenos: 0.20,             // agarre que se pierde en un charco a velocidad alta
  },
};
