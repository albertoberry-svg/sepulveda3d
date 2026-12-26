// TOYOTA GR YARIS RALLY1 (WRC 2026, térmico puro) — todos los ajustes del coche en un solo sitio.
// Se cambia aquí (y se recarga) o en caliente desde la consola del navegador: __yaris.cfg.motor.parMax…  ·  __yaris.modo('GRAVEL')
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  superficiePrueba: '',           // '' = la del tramo; 'arena', 'duna' o 'pedregal' cubren toda la carretera (botón del terreno, tecla T)
  terrenos: { // goma: neumático que se monta solo al elegirlo · dif: 1 fácil … 4 muy difícil con cada neumático
    arena:    { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 3 }, nota: 'Se hunde si vas despacio y tarda en girar.', truco: 'No sueltes el gas del todo: la tracción 4x4 te saca.' },
    duna:     { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 4 }, nota: 'Lo más blando, con montones que hacen saltar.', truco: 'Llega recto a los montones y frena mucho antes de la curva.' },
    pedregal: { goma: 'GRAVEL', dif: { TARMAC: 3, GRAVEL: 2 }, nota: 'Piedra suelta: corre bien, pero se va largo.', truco: 'Tira el coche a la curva un poco antes y abre gas pronto.' },
  },
  surfaceMode: 'TARMAC',          // 'TARMAC' (asfalto) o 'GRAVEL' (tierra). También se cambia en la ficha del coche antes de salir
  modos: { // lo que cambia cada preajuste: altura al suelo, recorrido, muelles, discos, llanta y agarre
    TARMAC: {
      nombre: 'ASFALTO', altura: 0, recorrido: 0.190, disco: 370, llanta: 18,
      muelle: [54000, 50000], estabilizadora: [21000, 26000],
      neumaticos: {
        asfalto: { muX: 1.52, muY: 1.38, picoX: 0.11, picoY: 7.4, C: 1.36, rodadura: 0 },
        tierra:  { muX: 0.78, muY: 0.74, picoX: 0.25, picoY: 14, C: 1.18, rodadura: 0.036 },
        barro:   { muX: 0.44, muY: 0.41, picoX: 0.38, picoY: 20, C: 1.10, rodadura: 0.090 },
        pedregal: { muX: 0.68, muY: 0.64, picoX: 0.26, picoY: 15, C: 1.18, rodadura: 0.045 },
        arena:    { muX: 0.62, muY: 0.58, picoX: 0.34, picoY: 16, C: 1.14, rodadura: 0.080, hunde: 1.1, flota: 12, cava: 0.10 },
        duna:     { muX: 0.58, muY: 0.53, picoX: 0.40, picoY: 18, C: 1.12, rodadura: 0.095, hunde: 1.2, flota: 13, cava: 0.12 },
      },
    },
    GRAVEL: {
      nombre: 'TIERRA', altura: 0.055, recorrido: 0.270, disco: 300, llanta: 15,
      muelle: [38000, 35000], estabilizadora: [11000, 15000],
      neumaticos: {
        asfalto: { muX: 1.19, muY: 1.10, picoX: 0.13, picoY: 9.4, C: 1.30, rodadura: 0.004 },
        tierra:  { muX: 1.00, muY: 0.95, picoX: 0.24, picoY: 14, C: 1.16, rodadura: 0.030 },
        barro:   { muX: 0.62, muY: 0.58, picoX: 0.36, picoY: 19, C: 1.10, rodadura: 0.078 },
        pedregal: { muX: 0.96, muY: 0.91, picoX: 0.22, picoY: 13, C: 1.20, rodadura: 0.032 },
        arena:    { muX: 0.86, muY: 0.80, picoX: 0.32, picoY: 15, C: 1.15, rodadura: 0.058, hunde: 0.8, flota: 10, cava: 0.07 },
        duna:     { muX: 0.81, muY: 0.75, picoX: 0.36, picoY: 17, C: 1.13, rodadura: 0.074, hunde: 1.0, flota: 11, cava: 0.09 },
      },
    },
  },
  imagen: {
    web: 'RALLYSEPULVEDA.COM', dorsal: '17', tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], // nombres en los cristales
    aleron: 'RALLY SEPÚLVEDA',          // rótulo de la barra frontal
    luneta: 'RALLY SEPÚLVEDA', escudo: 'escudo_sepulveda.png', // archivo en yaris/patrocinador/ ('' = sin escudo)
    taberna: 'La Taberna del Peri',     // pegatinas negras con calavera ('' = sin ellas)
    emblema: true, modelo: 'GR YARIS',  // emblema de la marca e insignia trasera (false y '' = sin marca)
  },
  chasis: { // jaula tubular
    masa: 1180, tripulacion: 160,       // kg; piloto, copiloto y equipo
    repartoDelantero: 0.52,             // 52 % delante / 48 % detrás
    alturaCG: 0.39, batalla: 2.63, via: 1.60,
    inerciaGiro: 1.26,                  // k² (m²): más bajo = cambia antes de dirección
    inerciaCabeceo: 1.00, inerciaBalanceo: 0.30, rodadura: 0.015,
  },
  motor: { // 1.6 turbo, brida de 35 mm
    // [rpm, Nm]: meseta de 430 Nm entre 3.500 y 5.500 y 380 CV a 6.500
    curva: [[1000, 130], [1800, 215], [2500, 330], [3000, 405], [3500, 430], [5500, 430], [6000, 421], [6500, 410.6], [7000, 362], [7500, 308], [8000, 240]],
    escala: 1.0, parSinTurbo: 0.38,
    ralenti: 2000, corte: 7900, sube: 7250, baja: 4300, frenoMotor: 55, inercia: 0.045, embragueSalida: 5200,
    presionMax: 1.5,                    // bar
    turboLag: 0.16, turboCae: 0.45,     // s en cargar a 3.500 rpm y en vaciarse si no actúa el ALS
    als: { activo: true, presion: 0.92, minRpm: 3000, petardeo: 15, empuje: 14 }, // Anti-Lag: presión que mantiene sin gas (0-1), desde qué régimen, petardeos por segundo y Nm que sigue empujando
  },
  transmision: { // 4x4 permanente 50:50, secuencial mecánica, SIN diferencial central
    relaciones: [2.74, 1.95, 1.505, 1.225, 1.03], grupo: 4.62, marchaAtras: 2.90, rendimiento: 0.94,
    tiempoCambio: 0.045, automatica: true, // false = E sube y Q baja
    precarga: [70, 90],                 // Nm, autoblocantes mecánicos delantero y trasero
    rampaGas: [0.40, 0.60], rampaRetencion: [0.25, 0.40],
    unionEjes: 170,                     // rigidez con la que giran juntos los dos ejes (0 = sueltos)
  },
  frenos: { // ventilados, sin ABS; el diámetro del disco lo pone el preajuste
    par: 8900, discoRef: 370, reparto: 0.60, // 60 % delante / 40 % detrás
    ayuda: 0.70,                        // 0-1: dosifica el pedal del teclado cerca del bloqueo. 0 = bloquea
    freno_mano: 4300,                   // hidráulico; además desacopla el eje trasero
  },
  traccion: { ayuda: 0.62, cruzado: 0.70 },            // 0-1: dosifica el gas del teclado cuando patina · cruzado: 0-1, cuánto se retira esa ayuda yendo de lado, para salir con fuerza de los derrapes
  direccion: { maximo: 35, rapidez: 6.0, contravolante: 0.90 },
  aero: { // Cz·S y Cx·S en m². La carga crece con el cuadrado de la velocidad
    cxA: 0.90, difusor: 0.62, faldones: 0.38, morro: 0.50, alerones: 1.15, // suma: 2,65 m² (unos 320 kg a 160 km/h)
    efectoSuelo: 5.0,                   // cuánto gana el difusor por cada metro que baja el coche
    pierdeDerrapando: 0.40,             // parte de la carga que se pierde yendo de lado
  },
  suspension: { // McPherson de gran recorrido en las cuatro. [delante, detrás]
    compresion: { lenta: [4600, 4300], rapida: [2500, 2300] }, // N·s/m
    extension:  { lenta: [6800, 6400], rapida: [4100, 3900] },
    codo: 0.13,                         // m/s: de lenta a rápida
    tope: 210000, topeProgresivo: 0.030, // N/m del tope de goma y m antes del final en que empieza
  },
  neumaticos: {
    radio: 0.325, inercia: 1.0, sensibilidadCarga: 0.06,
    temperatura: { ideal: 76, ancho: 76, minimo: 0.95, calienta: 0.0011, enfria: 0.055, ambiente: 14 },
    bordeTierra: 3.2,                   // m junto a la calzada que son tierra; más lejos, barro
    aguaMenos: 0.20,                    // agarre que se pierde en un charco a velocidad alta
  },
};
