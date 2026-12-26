// PEUGEOT 205 T16 GRAND RAID (París-Dakar 1987-1988) — todos los ajustes del coche en un solo sitio.
// Se cambia aquí (y se recarga) o en caliente desde la consola: __raid.cfg.motor.curva…  ·  __raid.modo('DUNAS')  ·  __raid.combustible(50)
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  fuelLoadPercent: 100,           // 0..100: carga de los depósitos. Cambia el peso, el reparto, la altura del centro de gravedad y la inercia. También con la tecla B en la ficha
  surfaceMode: 'PISTA',           // presión de los neumáticos: 'PISTA' (alta) o 'DUNAS' (baja). También con la tecla G en la ficha
  superficiePrueba: '',           // '' = la del tramo; 'arena', 'duna' o 'pedregal' cubren toda la carretera (botón del terreno, tecla T)
  terrenos: { // goma: presión que se pone sola al elegirlo · dif: 1 fácil … 4 muy difícil con cada presión
    arena:    { goma: 'DUNAS', dif: { PISTA: 3, DUNAS: 2 }, nota: 'Es su terreno, pero con el depósito lleno pesa y se hunde.', truco: 'Lleva menos combustible y mantén el gas.' },
    duna:     { goma: 'DUNAS', dif: { PISTA: 4, DUNAS: 3 }, nota: 'Arena honda con montones que hacen saltar.', truco: 'Llega recto a los montones, con inercia, y no pares en lo blando.' },
    pedregal: { goma: 'PISTA', dif: { PISTA: 2, DUNAS: 2 }, nota: 'La suspensión larga se traga la piedra.', truco: 'Frena recto: con tanto peso se va largo.' },
  },
  modos: { // neumático de desierto de perfil alto. hunde: cuánto se clava yendo despacio (multiplica la rodadura) · flota: m/s a partir de los que va por encima · cava: rodadura extra si patina
    PISTA: {
      nombre: 'PISTA RÁPIDA', altura: 0,
      neumaticos: {
        asfalto:  { muX: 1.06, muY: 0.97, picoX: 0.13, picoY: 9.0, C: 1.34, rodadura: 0.006 },
        tierra:   { muX: 0.99, muY: 0.91, picoX: 0.22, picoY: 13.5, C: 1.20, rodadura: 0.022 },
        pedregal: { muX: 0.97, muY: 0.92, picoX: 0.22, picoY: 12, C: 1.24, rodadura: 0.030 },
        barro:    { muX: 0.70, muY: 0.65, picoX: 0.34, picoY: 18, C: 1.12, rodadura: 0.066 },
        arena:    { muX: 0.86, muY: 0.80, picoX: 0.32, picoY: 14, C: 1.18, rodadura: 0.070, hunde: 1.1, flota: 12, cava: 0.10 },
        duna:     { muX: 0.80, muY: 0.74, picoX: 0.38, picoY: 16, C: 1.15, rodadura: 0.090, hunde: 1.3, flota: 14, cava: 0.13 },
      },
    },
    DUNAS: {
      nombre: 'DUNAS (BAJA PRESIÓN)', altura: 0,
      neumaticos: {
        asfalto:  { muX: 0.96, muY: 0.86, picoX: 0.16, picoY: 11, C: 1.28, rodadura: 0.018 },
        tierra:   { muX: 0.95, muY: 0.86, picoX: 0.25, picoY: 15, C: 1.17, rodadura: 0.034 },
        pedregal: { muX: 0.95, muY: 0.90, picoX: 0.22, picoY: 12, C: 1.24, rodadura: 0.040 },
        barro:    { muX: 0.74, muY: 0.68, picoX: 0.36, picoY: 19, C: 1.11, rodadura: 0.060 },
        arena:    { muX: 0.94, muY: 0.90, picoX: 0.30, picoY: 11.5, C: 1.17, rodadura: 0.050, hunde: 0.7, flota: 9, cava: 0.06 },
        duna:     { muX: 0.92, muY: 0.85, picoX: 0.34, picoY: 12, C: 1.15, rodadura: 0.066, hunde: 0.8, flota: 10, cava: 0.08 },
      },
    },
  },
  imagen: {
    dorsal: '205', tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], // nombres en los cristales
    luneta: '', aleron: 'RALLYSEPULVEDA.COM',
    escudo: 'escudo_sepulveda.png',     // archivo en raid/patrocinador/ ('' = sin escudo)
    epoca: true,                        // rótulos técnicos del coche real (MICHELIN, Shell, BILSTEIN…). false = sin ellos
    emblema: true, modelo: '205 TURBO 16', // marca e insignia (false y '' = sin marca)
  },
  chasis: { // batalla alargada 32 cm. Los datos son con el depósito LLENO; el resto se calcula
    masaLlena: 1350, tripulacion: 150,  // kg; piloto, copiloto y equipo
    repartoDelantero: 0.46,             // 46 % delante / 54 % detrás (motor central-trasero)
    alturaCG: 0.56, batalla: 2.86, via: 1.56, alturaLibre: 0.35,
    inerciaGiro: 1.32,                  // k² (m²): motor y depósitos en el centro
    inerciaCabeceo: 1.35, inerciaBalanceo: 0.36, rodadura: 0.015,
  },
  combustible: { litros: 400, densidad: 0.75, // depósitos tras los asientos
    detras: 0.30, altura: 0.50,         // m por detrás del centro de gravedad y sobre el suelo
    consumo: 0.105,                     // g por kJ de motor: se va gastando al correr
  },
  motor: { // XU8T 1.8 16v turbo, ajustado para aguantar el desierto
    // [rpm, Nm]: 450 Nm a 4.500 y 390 CV a 7.000
    curva: [[1000, 120], [2000, 190], [3000, 305], [3500, 375], [4000, 428], [4500, 450], [5000, 448], [5500, 441], [6000, 429], [6500, 411], [7000, 391.3], [7500, 352], [8000, 285]],
    escala: 1.0, parSinTurbo: 0.36,
    ralenti: 1100, corte: 7600, sube: 7250, baja: 3900, frenoMotor: 62, inercia: 0.075, embragueSalida: 5000,
    presionMax: 1.8,                    // bar
    turboLag: 0.30, turboCae: 0.22,     // turbo grande sin anti-lag: tarda en cargar y se vacía al levantar
    temperatura: { normal: 88, ventilador: 94, limite: 108, calienta: 0.0125, enfria: 0.0112, ventila: 0.115, pierde: 0.18 }, // °C. Pasado el límite pierde hasta un 18 % de par
  },
  transmision: { // 4x4 permanente: central epicicloidal 35/65 con acoplamiento viscoso
    relaciones: [2.92, 2.00, 1.50, 1.20, 1.00], grupo: 4.80, marchaAtras: 3.10, rendimiento: 0.90,
    tiempoCambio: 0.14, automatica: true, // manual de cinco marchas; false = E sube y Q baja
    repartoDelantero: 0.35,
    viscoso: 95, viscosoMax: 1500,      // Nm por rad/s de diferencia entre ejes, y tope
    precarga: [60, 110],                // Nm, autoblocantes delantero y trasero
    rampaGas: [0.28, 0.48], rampaRetencion: [0.18, 0.34],
  },
  frenos: { // discos ventilados de 300 mm, sin ABS
    par: 7700, reparto: 0.66, agarre: 0.36, // 66 % delante / 34 % detrás
    ayuda: 0.62,                        // 0-1: dosifica el pedal del teclado cerca del bloqueo. 0 = bloquea
    freno_mano: 4000,                   // hidráulico
  },
  traccion: { ayuda: 0.45, cruzado: 0.85 },            // 0-1: dosifica el gas del teclado cuando patina · cruzado: 0-1, cuánto se retira esa ayuda yendo de lado, para salir con fuerza de los derrapes
  direccion: { maximo: 36, rapidez: 4.8, contravolante: 0.90 },
  aero: { cxA: 0.98, morro: 0.05, aleron: 0.42 }, // m²
  suspension: { // doble horquilla y dos amortiguadores por rueda. [delante, detrás]
    recorrido: 0.320, comprime: 0.200,  // m en total, y los que quedan por comprimir en reposo
    muelle: [23500, 26500], progresion: 1.1, // N/m; al fondo del recorrido el muelle es 1 + progresion veces más duro
    amortiguadores: 2,                  // por rueda
    compresion: { lenta: [1650, 1800], rapida: [1050, 1150] }, // N·s/m de CADA amortiguador
    extension:  { lenta: [2300, 2500], rapida: [1550, 1650] },
    codo: 0.18,                         // m/s: de lenta a rápida
    estabilizadora: [7000, 6500],
    tope: { zona: 0.070, hidraulico: 26000, goma: 130000 }, // bump stop hidráulico: frena según la velocidad en los últimos 7 cm, y goma al final
  },
  neumaticos: {
    radio: 0.360, inercia: 1.7, sensibilidadCarga: 0.06,
    temperatura: { ideal: 70, ancho: 80, minimo: 0.94, calienta: 0.0009, enfria: 0.05, ambiente: 18 },
    bordeTierra: 3.2,                   // m junto a la calzada que son tierra; más lejos, barro
    aguaMenos: 0.14,                    // agarre que se pierde en un charco a velocidad alta
  },
};
