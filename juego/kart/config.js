// KART KZ2 (CIK-FIA) — todos los ajustes en un solo sitio. Se cambia aquí (y se recarga) o en caliente desde la consola: __kart.cfg.frenos.reparto = 0.62
// Unidades: metros, kilos, segundos, Newton. Ángulos en grados.
export const CONFIG = {
  chasis: {
    masa: 97, tripulacion: 78,            // 175 kg con piloto, el mínimo del reglamento KZ2
    repartoDelantero: 0.43, batalla: 1.045, via: 1.16, viaD: 1.13, viaT: 1.19, alturaCG: 0.235,
    inerciaGiro: 0.155,                   // k² (m²): todo el peso está muy junto
    amortiguaGiro: 5.0, rodadura: 0.003,
    balanceoT: 0.52, torsion: 5200,                        // N/m en diagonal: lo que cede el bastidor de tubo al retorcerse. No hay muelles: el chasis es la suspensión
    avance: 30,                           // N por grado de volante y por rueda: al girar, el avance del pivote baja la rueda interior delantera y levanta la trasera interior
    tacto: 14,                            // 1/s: lo que tarda el peso en pasar de un lado a otro
  },
  neumaticos: {                           // slicks de 5 pulgadas: 10 x 4.60-5 delante y 11 x 7.10-5 detrás
    radio: 0.1395, radioD: 0.127, inercia: 0.030, inerciaT: 0.055, sensibilidadCarga: 0.10,
    delante: 1.00, detras: 1.35,
    temperatura: { ideal: 78, ancho: 95, minimo: 0.86, calienta: 0.0052, enfria: 0.055, ambiente: 18, salida: 52 }, // salen ya calientes de la vuelta de formación
    desgaste: { ritmo: 4.6e-7, calor: 2.2, pierde: 0.17 }, // J de goma arrastrada → desgaste; por encima de 105 °C se gasta más deprisa. Gastada del todo pierde el 17 % de agarre
    aguaMenos: 0.34,                      // lisas en mojado
    suelos: { asfalto: { muX: 1.62, muY: 1.70, picoX: 0.115, picoY: 7.5, C: 1.32, rodadura: 0.017, hunde: 0 }, tierra: { muX: 0.66, muY: 0.48, picoX: 0.30, picoY: 17, C: 1.10, rodadura: 0.10, hunde: 0.015 } }, // solo asfalto: fuera patina y pierde mucho tiempo, pero no se queda clavado
  },
  motor: { // 125 cc de dos tiempos, refrigerado por agua, con válvula de láminas y escape de tubarro
    curva: [[1500, 3], [4000, 5.5], [6000, 8.5], [8000, 12], [9000, 15.2], [10000, 18.8], [11000, 21.8], [12000, 24.0], [13000, 24.9], [13600, 24.9], [14200, 24.5], [14800, 22.2], [15500, 17.0], [16500, 6]], // [rpm, Nm]: 49,5 CV a 14.200. Abajo no hay nada: hay que llevarlo alto de vueltas
    escala: 1.0, ralenti: 2600, corte: 15500, sube: 14350, baja: 9700, inercia: 0.0028, frenoMotor: 4.2,
    temperatura: { normal: 52, aviso: 66, limite: 72, gripa: 90, margen: 20, castiga: 0.022, calienta: 0.106, enfria: 0.034, corta: 1.5, pierde: 0.45, ambiente: 20 }, // °C de agua. En el limitador no entra gasolina que refresque: se calienta poco a poco. margen: segundos desde el verde en los que el calor no hace daño; castiga: salud que pierde por segundo pasado de «gripa»
    pasado: { aviso: 15900, rompe: 18200, quita: [0.05, 0.38] }, // rpm: reducir de más lo pasa de vueltas (money shift). quita: salud que cuesta, mínimo y lo que se suma en el peor caso; uno solo no lo gripa
  },
  transmision: { // directa al eje trasero por cadena; seis marchas secuenciales muy juntas
    relaciones: [2.54, 1.81, 1.50, 1.26, 1.10, 0.97], primaria: 3.947, pinon: 17, corona: 24, rendimiento: 0.95, marchaAtras: 2.5,
    tiempoCambio: 0.045,                  // s que se corta el encendido al subir: no hace falta embrague
    tiempoBaja: 0.075, automatica: true,  // automática hasta que se toca E o Q; desde entonces manda el piloto
  },
  embrague: { par: 46, suelta: 0.16, aprieta: 0.05, arrastra: 9800 }, // Nm que transmite, segundos en soltar y en apretar la maneta, y vueltas a las que lo mantiene el ayudante si no se usa
  frenos: { par: 560, reparto: 0.58, minimo: 0.46, maximo: 0.72, paso: 0.02, sube: 0.07, suelta: 0.05, ayuda: 0.72, sinReducir: 8200 }, // Nm en total y parte que va delante. ayuda: dosifica cerca del bloqueo; por debajo de «sinReducir» vueltas en marcha larga ya no puede sujetar el eje trasero
  traccion: { ayuda: 0.45, cruzado: 0.50 },
  direccion: { maximo: 27, rapidez: 4.6, contravolante: 0.70, deriva: 0.42, sujeta: 0.20 },
  aero: { cxA: 0.62 },
  empuja: 1.3,                            // m/s: no hay marcha atrás; los comisarios lo empujan
  rescate: { hasta: 4.5, empuje: 1.6 },   // fuera del asfalto y dando gas, los comisarios ayudan: hasta esa velocidad (m/s) anulan la cuesta y suman ese empuje (m/s²)
  gestos: { hombro: 0.21, latigo: 0.024, contra: 0.0065, muelleTronco: [12, 0.42], muelleCuello: [17, 0.30], muelleMirada: [11, 0.62] }, // el piloto: tronco que cede, casco que da el latigazo y cuello que lo recoge
};
export const desarrollo = (C, m) => (m < 1 ? 0 : C.transmision.relaciones[m - 1]) * C.transmision.primaria * C.transmision.corona / C.transmision.pinon; // vueltas de motor por vuelta de rueda
export const velocidadA = (C, rpm, m) => rpm / desarrollo(C, m) * 2 * Math.PI / 60 * C.neumaticos.radio; // m/s
