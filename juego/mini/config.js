// MINI COOPER S 1275 (Montecarlo, 1964-67) — todos los ajustes del coche en un solo sitio.
// Se cambia aquí (y se recarga) o en caliente desde la consola del navegador: __mini.cfg.frenadaPieIzquierdo.pedal = 0.5  ·  __mini.modo('SNOW_ICE_STUDS')
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  surfaceMode: 'TARMAC',          // neumático: 'TARMAC' | 'GRAVEL' | 'SNOW_ICE_STUDS' (clavos). También con la tecla G en la ficha del coche
  superficiePrueba: '',           // '' = la del tramo; 'arena', 'duna' o 'pedregal' cubren toda la carretera (botón del terreno, tecla T). 'nieve' o 'hielo' solo cambian el agarre, para probar la física
  terrenos: { // goma: neumático que se monta solo al elegirlo · dif: 1 fácil … 4 muy difícil con cada neumático
    arena:    { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 3, SNOW_ICE_STUDS: 3 }, nota: 'Pesa poco y casi no se hunde, pero le falta motor.', truco: 'No pierdas velocidad: cuesta mucho recuperarla.' },
    duna:     { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 3, SNOW_ICE_STUDS: 4 }, nota: 'Rueda pequeña en arena honda, con montones que hacen saltar.', truco: 'Toma carrerilla antes de los montones y llega recto.' },
    pedregal: { goma: 'GRAVEL', dif: { TARMAC: 3, GRAVEL: 2, SNOW_ICE_STUDS: 2 }, nota: 'Bota sobre la piedra y el morro se abre.', truco: 'Gas y freno a la vez en la curva para que gire la zaga.' },
  },
  modos: { // goma estrecha de época. El coche pesa tan poco que en mojado, barro y nieve conserva mucho más agarre que los demás
    TARMAC: {
      nombre: 'ASFALTO', altura: 0,
      neumaticos: {
        asfalto: { muX: 1.19, muY: 1.15, picoX: 0.11, picoY: 7.2, C: 1.30, rodadura: 0 },
        humedo:  { muX: 1.05, muY: 1.02, picoX: 0.12, picoY: 7.8, C: 1.28, rodadura: 0 },
        tierra:  { muX: 0.76, muY: 0.72, picoX: 0.25, picoY: 14, C: 1.18, rodadura: 0.030 },
        barro:   { muX: 0.52, muY: 0.49, picoX: 0.36, picoY: 19, C: 1.10, rodadura: 0.066 },
        nieve:   { muX: 0.34, muY: 0.32, picoX: 0.30, picoY: 15, C: 1.12, rodadura: 0.030 },
        hielo:   { muX: 0.15, muY: 0.14, picoX: 0.12, picoY: 6, C: 1.25, rodadura: 0.004 },
        pedregal: { muX: 0.74, muY: 0.70, picoX: 0.26, picoY: 15, C: 1.16, rodadura: 0.036 },
        arena:    { muX: 0.60, muY: 0.55, picoX: 0.40, picoY: 19, C: 1.08, rodadura: 0.070, hunde: 0.9, flota: 9, cava: 0.10 },
        duna:     { muX: 0.55, muY: 0.50, picoX: 0.46, picoY: 22, C: 1.05, rodadura: 0.085, hunde: 1.0, flota: 10, cava: 0.12 },
      },
    },
    GRAVEL: {
      nombre: 'TIERRA', altura: 0.020,
      neumaticos: {
        asfalto: { muX: 1.02, muY: 0.98, picoX: 0.13, picoY: 9.0, C: 1.26, rodadura: 0.004 },
        humedo:  { muX: 0.96, muY: 0.93, picoX: 0.14, picoY: 9.5, C: 1.24, rodadura: 0.004 },
        tierra:  { muX: 0.92, muY: 0.88, picoX: 0.24, picoY: 14, C: 1.16, rodadura: 0.026 },
        barro:   { muX: 0.68, muY: 0.65, picoX: 0.34, picoY: 18, C: 1.10, rodadura: 0.056 },
        nieve:   { muX: 0.46, muY: 0.43, picoX: 0.30, picoY: 16, C: 1.10, rodadura: 0.028 },
        hielo:   { muX: 0.18, muY: 0.17, picoX: 0.14, picoY: 7, C: 1.22, rodadura: 0.004 },
        pedregal: { muX: 0.90, muY: 0.85, picoX: 0.25, picoY: 14.5, C: 1.15, rodadura: 0.030 },
        arena:    { muX: 0.80, muY: 0.72, picoX: 0.40, picoY: 18, C: 1.08, rodadura: 0.050, hunde: 0.6, flota: 8, cava: 0.06 },
        duna:     { muX: 0.75, muY: 0.66, picoX: 0.46, picoY: 21, C: 1.05, rodadura: 0.062, hunde: 0.7, flota: 9, cava: 0.08 },
      },
    },
    SNOW_ICE_STUDS: {
      nombre: 'NIEVE Y HIELO (CLAVOS)', altura: 0.012,
      neumaticos: { // el clavo muerde en blando y resbala sobre el asfalto
        asfalto: { muX: 0.90, muY: 0.86, picoX: 0.14, picoY: 9.0, C: 1.28, rodadura: 0.006 },
        humedo:  { muX: 0.88, muY: 0.85, picoX: 0.14, picoY: 9.0, C: 1.26, rodadura: 0.006 },
        tierra:  { muX: 0.86, muY: 0.82, picoX: 0.22, picoY: 13, C: 1.14, rodadura: 0.028 },
        barro:   { muX: 0.76, muY: 0.72, picoX: 0.30, picoY: 17, C: 1.08, rodadura: 0.054 },
        nieve:   { muX: 0.70, muY: 0.66, picoX: 0.24, picoY: 14, C: 1.10, rodadura: 0.026 },
        hielo:   { muX: 0.52, muY: 0.48, picoX: 0.16, picoY: 9, C: 1.16, rodadura: 0.008 },
        pedregal: { muX: 0.84, muY: 0.79, picoX: 0.24, picoY: 14, C: 1.13, rodadura: 0.032 },
        arena:    { muX: 0.74, muY: 0.67, picoX: 0.38, picoY: 18, C: 1.07, rodadura: 0.056, hunde: 0.7, flota: 8, cava: 0.07 },
        duna:     { muX: 0.69, muY: 0.61, picoX: 0.44, picoY: 21, C: 1.05, rodadura: 0.068, hunde: 0.8, flota: 9, cava: 0.09 },
      },
    },
  },
  imagen: {
    dorsal: '64', tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], // nombres en los cristales
    luneta: 'RALLYSEPULVEDA.COM', aleron: 'RALLY SEPÚLVEDA',
    escudo: 'escudo_sepulveda.png',     // archivo en mini/patrocinador/ ('' = sin escudo)
    goloso: 'CHUCHERÍAS EL GOLOSO',     // rótulo del patrocinador del caramelo ('' = sin él)
    baca: true,                         // portaequipajes con la rueda de repuesto
    emblema: true, modelo: 'COOPER S',  // insignias (false y '' = sin marca)
  },
  chasis: {
    masa: 650, tripulacion: 150,        // kg; piloto, copiloto y equipo
    repartoDelantero: 0.62,             // 62 % delante / 38 % detrás (motor transversal delantero)
    alturaCG: 0.38, batalla: 2.036, via: 1.24,
    inerciaGiro: 0.80,                  // k² (m²): muy bajo, cambia de dirección como un kart
    inerciaCabeceo: 0.62, inerciaBalanceo: 0.24, rodadura: 0.016,
  },
  motor: { // BMC serie A de 1.275 cc con dos carburadores SU, atmosférico, sin electrónica
    // [rpm, Nm]: 115 Nm a 4.500 y 95 CV a 6.800
    curva: [[900, 62], [1500, 82], [2500, 101], [3500, 111], [4500, 115], [5000, 114], [5500, 111], [6000, 106.4], [6400, 102.3], [6800, 98.1], [7200, 90.5], [7600, 74]],
    escala: 1.0, ralenti: 950, corte: 7200, sube: 7000, baja: 4000,
    frenoMotor: 27, inercia: 0.028, embragueSalida: 4600,
    respuesta: 30,                      // 1/s: la mariposa abre casi al instante
    corteEncendido: 0.055,              // s que se apaga la chispa al llegar al corte
    petardeo: 2.2, petardeoRpm: 3600,   // «pops» de carburador por segundo al cortar gas
  },
  transmision: { // cuatro marchas cerradas de dientes rectos, tracción delantera
    relaciones: [2.57, 1.78, 1.24, 1.00], grupo: 4.00, marchaAtras: 2.57, rendimiento: 0.91,
    tiempoCambio: 0.17, automatica: true, // false = E sube y Q baja
    autoblocante: { precarga: 45, gas: 0.60, retencion: 0.30 }, // delantero mecánico, 60 % acelerando
  },
  frenos: { // sin servo ni ABS
    delanteros: 'discos de 190 mm', traseros: 'tambores',
    par: 3450, reparto: 0.78, agarre: 0.42, // Nm en total a fondo; 78 % delante
    ayuda: 0.80,                        // 0-1: dosifica el pedal del teclado cerca del bloqueo. 0 = bloquea
    pedal: 15,                          // 1/s: lo que tarda en hacer fuerza (sin servo, algo más lento)
    freno_mano: 1250,                   // mecánico, eje trasero
  },
  frenadaPieIzquierdo: { // gas a fondo + freno a la vez: las delanteras siguen tirando y la zaga desliza
    activo: true, velMin: 3.5,          // m/s
    pedal: 0.42,                        // fuerza del pie izquierdo (0-1)
    reparto: 0.40,                      // parte que frena delante: el motor la compensa
    giro: 0.55,                         // ayuda al giro con el teclado (0 = solo física)
    angulo: 24,                         // grados de derrape desde los que el piloto afloja el freno
  },
  traccion: { ayuda: 0.45, patinaje: 1.5, cruzado: 0.85 }, // dosifica el gas del teclado cuando patinan las delanteras · cruzado: 0-1, cuánto se retira esa ayuda yendo de lado, para salir con fuerza de los derrapes
  direccion: { maximo: 37, rapidez: 7.5, contravolante: 0.85 },
  derrape: { angulo: 28, frenaGiro: 2.6 }, // freno al trompo (0 = ninguno)
  aero: { cxA: 0.80 },                  // Cx·S en m², con faros y baca
  suspension: { // Hydrolastic: caucho y líquido; cada rueda delantera está unida por un tubo con la trasera de su lado. [delante, detrás]
    muelle: [22000, 15000],             // N/m del caucho de cada unidad
    liquido: 15000,                     // N/m del circuito que une delante y detrás: endurece el rebote y el balanceo, no el cabeceo
    compresion: [1750, 1250], extension: [2500, 1800], estabilizadora: [6000, 9000],
    recorrido: 0.140, tope: 190000, topeProgresivo: 0.022,
  },
  neumaticos: {
    radio: 0.243, inercia: 0.34, sensibilidadCarga: 0.05,
    temperatura: { ideal: 66, ancho: 74, minimo: 0.93, calienta: 0.0020, enfria: 0.055, ambiente: 14 },
    bordeTierra: 3.2,                   // m junto a la calzada que son tierra; más lejos, barro
  },
};
