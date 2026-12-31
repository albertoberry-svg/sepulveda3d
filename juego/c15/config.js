// CITROËN C15 1.8 D (fase 2, 1995) · CORREOS — todos los ajustes del coche en un solo sitio.
// En caliente, desde la consola del navegador: __c15.cfg.suspension.estabilizadora[0] = 12000  ·  __c15.modo('GRAVEL')
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados. Las tasas de muelle y amortiguador son EN LA RUEDA (ver fisica/calculo.json para las de la pieza).
export const CONFIG = {
  surfaceMode: 'TARMAC', superficiePrueba: '',
  terrenos: {
    arena:    { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 4, SNOW_ICE_STUDS: 4 }, nota: 'Rueda estrecha y 60 caballos: si se para, se queda.', truco: 'Segunda marcha y que no caiga de 2.000 vueltas.' },
    duna:     { goma: 'GRAVEL', dif: { TARMAC: 4, GRAVEL: 4, SNOW_ICE_STUDS: 4 }, nota: 'Alta, estrecha y con poco motor.', truco: 'Coge carrerilla y sube recto.' },
    pedregal: { goma: 'GRAVEL', dif: { TARMAC: 2, GRAVEL: 2, SNOW_ICE_STUDS: 2 }, nota: 'La suspensión blanda se lo traga todo.', truco: 'Deja que baile y no corrijas de más.' },
  },
  modos: { // 155/80 R13 de furgoneta: agarre justo, para que resbale antes de volcar
    TARMAC: { nombre: 'ASFALTO', altura: 0, neumaticos: {
      asfalto: { muX: 0.84, muY: 0.78, picoX: 0.13, picoY: 9.0, C: 1.32, rodadura: 0 },
      humedo:  { muX: 0.70, muY: 0.66, picoX: 0.14, picoY: 9.5, C: 1.28, rodadura: 0 },
      tierra:  { muX: 0.62, muY: 0.58, picoX: 0.26, picoY: 15, C: 1.18, rodadura: 0.030 },
      barro:   { muX: 0.42, muY: 0.39, picoX: 0.36, picoY: 19, C: 1.10, rodadura: 0.066 },
      nieve:   { muX: 0.30, muY: 0.28, picoX: 0.30, picoY: 15, C: 1.12, rodadura: 0.030 },
      hielo:   { muX: 0.13, muY: 0.12, picoX: 0.12, picoY: 6, C: 1.25, rodadura: 0.004 },
      pedregal: { muX: 0.62, muY: 0.58, picoX: 0.27, picoY: 15, C: 1.16, rodadura: 0.036 },
      arena:   { muX: 0.50, muY: 0.45, picoX: 0.40, picoY: 19, C: 1.08, rodadura: 0.072, hunde: 1.0, flota: 9, cava: 0.12 },
      duna:    { muX: 0.46, muY: 0.41, picoX: 0.46, picoY: 22, C: 1.05, rodadura: 0.088, hunde: 1.1, flota: 10, cava: 0.14 } } },
    GRAVEL: { nombre: 'TIERRA', altura: 0.015, neumaticos: {
      asfalto: { muX: 0.80, muY: 0.76, picoX: 0.14, picoY: 10, C: 1.26, rodadura: 0.004 },
      humedo:  { muX: 0.70, muY: 0.67, picoX: 0.15, picoY: 10.5, C: 1.24, rodadura: 0.004 },
      tierra:  { muX: 0.76, muY: 0.72, picoX: 0.25, picoY: 14.5, C: 1.16, rodadura: 0.026 },
      barro:   { muX: 0.56, muY: 0.53, picoX: 0.34, picoY: 18, C: 1.10, rodadura: 0.056 },
      nieve:   { muX: 0.40, muY: 0.37, picoX: 0.30, picoY: 16, C: 1.10, rodadura: 0.028 },
      hielo:   { muX: 0.15, muY: 0.14, picoX: 0.14, picoY: 7, C: 1.22, rodadura: 0.004 },
      pedregal: { muX: 0.75, muY: 0.71, picoX: 0.26, picoY: 14.5, C: 1.15, rodadura: 0.030 },
      arena:   { muX: 0.66, muY: 0.59, picoX: 0.40, picoY: 18, C: 1.08, rodadura: 0.054, hunde: 0.8, flota: 8, cava: 0.08 },
      duna:    { muX: 0.62, muY: 0.54, picoX: 0.46, picoY: 21, C: 1.05, rodadura: 0.068, hunde: 0.9, flota: 9, cava: 0.10 } } },
    SNOW_ICE_STUDS: { nombre: 'NIEVE Y HIELO (CLAVOS)', altura: 0.010, neumaticos: {
      asfalto: { muX: 0.74, muY: 0.70, picoX: 0.15, picoY: 10, C: 1.28, rodadura: 0.006 },
      humedo:  { muX: 0.68, muY: 0.65, picoX: 0.15, picoY: 10, C: 1.26, rodadura: 0.006 },
      tierra:  { muX: 0.70, muY: 0.66, picoX: 0.23, picoY: 13.5, C: 1.14, rodadura: 0.028 },
      barro:   { muX: 0.62, muY: 0.58, picoX: 0.30, picoY: 17, C: 1.08, rodadura: 0.054 },
      nieve:   { muX: 0.62, muY: 0.58, picoX: 0.24, picoY: 14, C: 1.10, rodadura: 0.026 },
      hielo:   { muX: 0.46, muY: 0.43, picoX: 0.16, picoY: 9, C: 1.16, rodadura: 0.008 },
      pedregal: { muX: 0.70, muY: 0.66, picoX: 0.25, picoY: 14, C: 1.13, rodadura: 0.032 },
      arena:   { muX: 0.62, muY: 0.55, picoX: 0.38, picoY: 18, C: 1.07, rodadura: 0.058, hunde: 0.8, flota: 8, cava: 0.09 },
      duna:    { muX: 0.58, muY: 0.51, picoX: 0.44, picoY: 21, C: 1.05, rodadura: 0.072, hunde: 0.9, flota: 9, cava: 0.11 } } },
  },
  imagen: { dorsal: '15', tripulacion: ['SEBASTIÁN GIL', 'COPILOTO'], luneta: '', aleron: '', emblema: false, modelo: '' },
  // pegatinas de época en los cristales (lámina pegas.webp, hecha con taller_blender/c15/pegas.py). recorte: [x0, y0, x1, y1] en píxeles · sitio: [alto, lado, ancho en metros, giro en grados]; lado negativo = izquierda del coche
  pegatinas: { img: new URL('./pegas.webp?v=676540', import.meta.url).href, lado: 1024, grupos: [
    { cara: 'atras', lista: [ // cristal izquierdo del portón
      [[0, 0, 228, 330], [1.135, -0.505, 0.140, 3]], [[236, 0, 656, 124], [1.062, -0.285, 0.228, -2]], [[664, 0, 914, 250], [1.166, -0.232, 0.124, 4]], [[840, 270, 1016, 390], [1.402, -0.440, 0.104, -3]] ] },
    { cara: 'atras', lista: [ // cristal derecho
      [[0, 412, 236, 648], [1.176, 0.500, 0.150, 2]], [[236, 134, 536, 330], [1.130, 0.246, 0.156, -4]], [[244, 412, 544, 562], [1.118, 0.386, 0.116, 3]], [[0, 340, 620, 402], [1.052, 0.375, 0.330, 0]], [[556, 412, 746, 674], [1.352, 0.222, 0.098, -5]] ] },
    { cara: 'delante', dentro: true, lista: [ // ITV: arriba a la derecha según se mira desde el volante, una de cada año
      [[756, 412, 956, 648], [1.306, 0.462, 0.066, 2]], [[0, 684, 200, 920], [1.303, 0.384, 0.066, -3]] ] },
  ] },
  chasis: {
    masa: 945, tripulacion: 150, repartoDelantero: 0.62, alturaCG: 0.68,
    batalla: 2.740, via: 1.350, viaDelantera: 1.360, viaTrasera: 1.340,   // «via» es la media: la usa el cálculo común de ruedas
    noSuspendida: [64, 52],             // kg por eje (dos ruedas, mangueta, freno y media suspensión)
    centroBalanceo: [0.050, 0.000],     // m sobre el suelo: McPherson bajo delante; brazos tirados, a ras de suelo
    inerciaGiro: 1.55, inerciaCabeceo: 1.35, inerciaBalanceo: 0.33, rodadura: 0.014, // k² (m²)
  },
  motor: { // XUD7: 1.769 cc, 80 × 88 mm, inyección indirecta (precámara Ricardo Comet), atmosférico, 23:1
    curva: [[750, 76], [1000, 88], [1250, 97], [1500, 104], [1750, 108.3], [2000, 110], [2250, 109.7], [2500, 109], [2750, 107.8], [3000, 106.4], [3250, 104.8], [3500, 103], [3750, 100.9], [4000, 98.4], [4250, 95.6], [4500, 92.8], [4600, 91.6], [4750, 87.0], [5000, 52], [5100, 0]],
    escala: 1.0, ralenti: 825, corte: 5100, sube: 4550, baja: 1900,
    frenoMotor: [13, 17],               // Nm: fijo + lo que crece hasta el corte (sin mariposa, retiene por la compresión)
    inercia: 0.165,                     // kg·m²: volante pesado de diésel, sube y baja de vueltas despacio
    embragueSalida: 2100, respuesta: 9, // 1/s: palanca de la bomba
    regulador: 4650,                    // rpm en que la bomba empieza a cortar gasóleo
  },
  transmision: { // caja BE3/5. Grupo 19 × 79 confirmado en manual; las cinco relaciones son las habituales de la BE3 y cuadran con 135 km/h
    relaciones: [3.455, 1.850, 1.280, 0.969, 0.757], grupo: 4.158, marchaAtras: 3.333, rendimiento: 0.92,
    tiempoCambio: 0.42, automatica: true,
    autoblocante: { precarga: 6, gas: 0, retencion: 0 },                   // diferencial libre: solo su propio roce
  },
  // humo y petardeo del escape, progresivos: a «desde» km/h asoman y a «lleno» van a tope. inicio: fuerza con que asoman (0-1)
  // racha: explosiones seguidas, como mucho, al empezar y a tope · pausa: segundos entre rachas al empezar y a tope
  escape: { desde: 70, lleno: 105, inicio: 0.10, racha: [1, 6], pausa: [4.8, 0.55] },
  frenos: { delanteros: 'discos macizos de 247 mm', traseros: 'tambores de 228 mm con limitador según carga', par: 3050, reparto: 0.77, agarre: 0.30, ayuda: 0.85, pedal: 17, freno_mano: 1350 },
  frenadaPieIzquierdo: { activo: false, velMin: 3.5, pedal: 0.35, reparto: 0.45, giro: 0, angulo: 18 },
  traccion: { ayuda: 0.55, patinaje: 1.5, cruzado: 0.4 },
  direccion: { maximo: 35, rapidez: 4.0, contravolante: 0.80 },            // cremallera lenta: 3,7 vueltas
  derrape: { angulo: 24, frenaGiro: 3.0 },
  aero: { cxA: 0.99 },                  // Cx 0,40 × 2,48 m²
  suspension: { // [delante, detrás], por rueda y medido en la rueda
    muelle: [15000, 18000],             // N/m → 15,0 y 18,0 N/mm
    compresion: [1000, 950], extension: [2200, 2100], // Ns/m (25-29 % y 56-63 % del crítico): mucho rebote para que la caja no se sacuda y vuelque en el eslalon
    estabilizadora: [7100, 0],          // N/m por rueda en balanceo puro: barra de 17 mm delante, nada detrás
    compresionMax: [0.098, 0.125], extensionMax: [0.105, 0.072], // m: el tope de estirada corto detrás es el que despega la rueda interior
    tope: [62000, 52000], topeProgresivo: 0.045, topeDevuelve: 0.45, // la goma del tope solo devuelve parte del golpe
    retencion: 160000,
    recorrido: 0.200, balanceoMax: 0.30,
  },
  neumaticos: { radio: 0.283, inercia: 0.62, sensibilidadCarga: 0.09, temperatura: { ideal: 60, ancho: 80, minimo: 0.93, calienta: 0.0016, enfria: 0.055, ambiente: 14 }, bordeTierra: 3.2 },
};
