// YAMAHA RAPTOR 700R · especificación Rally Raid / Dakar — todos los ajustes del quad en un solo sitio.
// Se cambia aquí (y se recarga) o en caliente desde la consola: __raptor.cfg.transmision.corona = 36  ·  __raptor.cfg.piloto.alcance = 0
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  fuelLoadPercent: 100,           // 0..100: carga de los depósitos
  superficiePrueba: '',           // '' = la del tramo. 'arena', 'duna' o 'pedregal' fuerza ese suelo. Se cambia con __raptor.terreno('duna'), que monta también sus ruedas
  // Montaje de cada terreno, como en una asistencia del Dakar: ruedas, presión y corona. «suelo» es lo que esas ruedas mejoran respecto a las mixtas (neumaticos.suelos)
  montajes: {
    // dif, goma, nota y truco: lo que se cuenta en la pantalla de elegir. Medido con el mismo conductor y el relieve que se ve (firme.js): 75 km/h de media a tope en el tramo, 70 en pedregal, 65 en arena y 56-59 en dunas; entrando despacio en las curvas, 71, 70, 69 y 64
    '':       { ruedas: 'mixta',  presion: 0.45, corona: 38, delante: 0.98, detras: 1.18, dif: 1, goma: 'mixtas de tacos', nota: 'El suelo real de Sepúlveda. Agarra bien y responde enseguida.', truco: 'Puedes ir a tope.' },
    arena:    { ruedas: 'palas',  presion: 0.30, corona: 41, delante: 1.06, detras: 1.16, dif: 3, goma: 'palas detrás, lisas delante', nota: 'Si vas despacio se hunde y le cuesta salir. En las curvas se va de lado.', truco: 'Frena antes de la curva y sal con gas. No te pares.', suelo: { muX: 0.98, muY: 0.76, picoX: 0.36, picoY: 18, hunde: 0.80, flota: 9, cava: 0.07 } },
    duna:     { ruedas: 'palas',  presion: 0.22, corona: 43, delante: 1.05, detras: 1.16, dif: 4, goma: 'palas, casi sin aire', nota: 'Lo más blando: arranca lento, corre menos y el motor se calienta.', truco: 'Gas seguido en las rectas y frena mucho antes de cada curva.', suelo: { muX: 0.92, muY: 0.68, picoX: 0.42, picoY: 21, hunde: 1.0, flota: 11, cava: 0.10 } },
    pedregal: { ruedas: 'piedra', presion: 0.65, corona: 39, delante: 1.00, detras: 1.17, dif: 2, goma: 'reforzadas, a más presión', nota: 'Corre casi como en el tramo, pero resbala si entras fuerte.', truco: 'Suelta gas un poco antes de girar.', suelo: { muX: 0.97, muY: 0.86, rodadura: 0.040 } },
  },
  neumaticos: {                   // 22 x 7-10 delante y 22 x 10-9 detrás, seis lonas y mousse (no pinchan). Taco de desierto: en asfalto agarra menos que un coche
    radio: 0.279,                 // 22 pulgadas. Con 0.267 son de 21: gana salida y pierde punta
    inercia: 0.30, sensibilidadCarga: 0.04,
    detras: 1.18, delante: 0.98,  // agarre lateral de cada eje: la rueda trasera es 7,5 cm más ancha
    temperatura: { ideal: 60, ancho: 90, minimo: 0.95, calienta: 0.0030, enfria: 0.06, ambiente: 18 },
    bordeTierra: 3.2, aguaMenos: 0.16,
    suelos: { // hunde: cuánto se clava yendo despacio · flota: m/s a partir de los que va por encima · cava: rodadura extra si patina
      asfalto:  { muX: 1.12, muY: 0.90, picoX: 0.17, picoY: 11, C: 1.24, rodadura: 0.016 },
      tierra:   { muX: 1.09, muY: 0.85, picoX: 0.24, picoY: 15, C: 1.15, rodadura: 0.026 },
      pedregal: { muX: 0.92, muY: 0.80, picoX: 0.26, picoY: 16, C: 1.14, rodadura: 0.036 },
      barro:    { muX: 0.76, muY: 0.68, picoX: 0.36, picoY: 19, C: 1.10, rodadura: 0.058 },
      arena:    { muX: 0.80, muY: 0.66, picoX: 0.44, picoY: 21, C: 1.06, rodadura: 0.056, hunde: 1.0, flota: 10, cava: 0.10 },
      duna:     { muX: 0.74, muY: 0.60, picoX: 0.52, picoY: 24, C: 1.04, rodadura: 0.080, hunde: 1.2, flota: 12, cava: 0.13 },
    },
  },
  chasis: { // híbrido de acero y aluminio. Los datos son con los depósitos LLENOS
    masaLlena: 235, tripulacion: 84,    // kg; piloto con equipación, mochila de agua y protecciones
    repartoDelantero: 0.487,            // con depósitos vacíos queda en 48 / 52
    alturaCG: 0.60, batalla: 1.28, via: 1.024, alturaLibre: 0.285, // vía media (1.082 delante, 0.966 detrás)
    inerciaGiro: 0.30, inerciaCabeceo: 0.24, inerciaBalanceo: 0.13, // k² (m²)
    amortiguaGiro: 6.0,                 // 1/s: neumáticos anchos y eje rígido, que se resisten a girar sobre sí mismos
    rodadura: 0.004,
  },
  combustible: { litros: 28, densidad: 0.75, detras: -0.12, altura: 0.78, consumo: 0.095 }, // depósitos auxiliares, por delante del centro de gravedad
  motor: { // monocilíndrico 686 cc SOHC 4V: admisión directa, línea de titanio y centralita de carreras
    curva: [[1500, 40], [2500, 52], [3500, 59.5], [4500, 65.5], [5000, 67.4], [5500, 68], [6000, 66.8], [6500, 64.6], [7000, 61.6], [7400, 58.9], [8000, 51], [8600, 38]], // [rpm, Nm]: 68 Nm a 5.500 y 62 CV a 7.400
    escala: 1.0, ralenti: 1500, corte: 8500, sube: 7950, baja: 4300, inercia: 0.011, embragueSalida: 5900,
    frenoMotor: 21,                     // Nm de retención a 6.000 rpm: un mono grande frena mucho al cortar gas
    temperatura: { normal: 86, ventilador: 95, limite: 110, calienta: 0.060, enfria: 0.0120, ventila: 0.115, pierde: 0.20, tapa: { arena: 0.50, duna: 0.22 } }, // °C. En arena blanda y despacio se calienta; pasado el límite pierde hasta un 20 % de par. tapa: aire que deja pasar el radiador con arena
  },
  transmision: { // 4x2 por cadena, eje trasero rígido y sin diferencial
    relaciones: [2.53, 1.79, 1.39, 1.14, 0.96], primaria: 2.088, marchaAtras: 2.40, rendimiento: 0.96,
    pinon: 15, corona: 38,              // dientes. De serie 14 / 38. Más piñón o menos corona = más punta y menos salida
    tiempoCambio: 0.06, automatica: true, // secuencial de cinco marchas; false = E sube y Q baja
  },
  frenos: { // dos circuitos independientes, sin ABS (raptor/frenos.js)
    maneta: { par: 650, sube: 0.09, suelta: 0.07 },   // freno delantero: Nm entre las dos ruedas, y segundos en llegar a fondo y en soltar
    pedal: { par: 560, sube: 0.12, suelta: 0.09, acompana: 0.26 }, // freno trasero: un disco en el eje rígido. acompana: cuánto pedal da el piloto al frenar normal
    agarre: 0.42, ayuda: 0.75,          // 0-1: dosifica el freno normal cerca del bloqueo, cada eje por su lado. El pedal a fondo siempre bloquea
    encoge: 0.45,                       // 0-1: la pinza trasera tira del basculante y agacha la zaga: con el pedal el morro se hunde menos
    cruzar: { giro: 2.75, lento: 14, fuerza: 6.5, tope: 7.5, recoge: 7.5 }, // giro (rad/s) que busca el piloto con el eje bloqueado; por encima de «lento» (m/s) baja, porque hay más inercia
  },
  traccion: { ayuda: 0.38,              // 0-1: dosifica el gas del teclado cuando patina
    cruzado: 0.20 },                    // 0-1: cuánto afloja el piloto el gas si el quad se cruza de más. con 0,80 se ahogaba al salir de los derrapes
  direccion: { maximo: 40, rapidez: 4.2, contravolante: 0.85,
    deriva: 0.30,                       // 0-1: cuánto deslizamiento de las ruedas delanteras se busca con el manillar a tope
    sujeta: 0.30,                       // s: lo que corrige el piloto con los brazos cuando el quad gira más deprisa de lo que pide. Batalla corta = muy nervioso con 0
   
    amortiguador: 0.75,                 // 0-1: amortiguador de dirección. Con 0 el manillar da sacudidas en baches y roderas a alta velocidad
    sacudida: 0.030 },                  // rad por m/s de diferencia entre las dos ruedas delanteras, sin amortiguador
  aero: { cxA: 0.82 },                  // m², con piloto y cúpula
  suspension: { // [delante, detrás] por rueda
    recorrido: [0.270, 0.285], comprime: [0.165, 0.175], // m en total, y los que quedan por comprimir en reposo
    muelle: [7600, 8400], progresion: [0.7, 1.1],        // N/m; las bieletas traseras endurecen más al final
    compresion: { lenta: [720, 780], rapida: [430, 460] }, extension: { lenta: [980, 1080], rapida: [650, 700] }, codo: 0.22, // N·s/m; botella separada
    estabilizadora: [1200, 21000],      // detrás no la hay: el eje rígido no deja balancear más que lo que ceden las ruedas
    tope: { zona: 0.060, hidraulico: 5200, goma: 52000 },
  },
  piloto: { // el piloto es la barra estabilizadora: se descuelga al interior, se adelanta al acelerar y se echa atrás en frenadas y saltos
    masa: 84, alcance: 0.26, delante: 0.12, atras: 0.20, // m que mueve su peso
    rapidez: 7.5,                       // 1/s
    sujeta: 5.5,                        // 1/s: lo que sujeta el piloto con el cuerpo cuando el derrape se pasa de unos 25°
    vuelco: 0.10,                       // rad de balanceo a partir de los que abre la dirección para no volcar
  },
  gestos: { // lo que se ve moverse; no cambia cómo corre. Cada muelle: [frecuencia en rad/s, amortiguación]. Menos amortiguación = más rebote
    cabeceo: 0.0120, muelleCabeceo: [10.0, 0.26],  // rad por m/s²: morro arriba al acelerar y abajo al frenar, además de lo que da la suspensión
    balanceo: 0.0030, muelleBalanceo: [9.5, 0.40],
    tronco: 0.030, muelleTronco: [8.5, 0.36], recupera: 0.9, // el tirón echa el cuerpo atrás (o adelante al frenar) y a los «recupera» segundos el piloto se recoloca
    cabeza: 0.022, muelleCabeza: [12.5, 0.28],
    cuelga: 0.225, inclina: 0.72, hombros: 0.32, muelleCurva: [8.0, 0.55], // en curva: m que saca la cadera, rad que inclina el tronco y que gira los hombros hacia dentro
    camara: 0.055,                      // m por m/s² que la cámara de persecución se queda atrás
  },
  imagen: { dorsal: '198', tripulacion: ['IVÁN'] },
};
export const desarrollo = (C, marcha) => (marcha < 0 ? -C.transmision.marchaAtras : C.transmision.relaciones[marcha - 1]) * C.transmision.primaria * C.transmision.corona / C.transmision.pinon; // vueltas de motor por vuelta de rueda
export const velocidadA = (C, rpm, marcha) => rpm / desarrollo(C, marcha) * 2 * Math.PI / 60 * C.neumaticos.radio; // m/s a unas vueltas, según piñón, corona y rueda
